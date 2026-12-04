import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type { CloudSourceAncestry, CloudSourceConfig, CloudSourceHead, CloudSourceLock, CloudSourceTrackKind } from '../core/cloud-source'
import { validateCloudSourceAncestry } from '../core/cloud-source'
import { compareUtf8 } from '../core/updates/canonical'
import { isCommit, isRepositoryPath } from '../core/yaml'

/** Per-call Git output bound; a patch larger than this is a repository-shape problem, not a
 * budget decision — the byte budget governs what a downstream agent is shown. */
const GIT_OUTPUT_LIMIT = 32 * 1024 * 1024
const GIT_TIMEOUT_MS = 30_000
const DEFAULT_MAX_DIFF_BYTES = 256 * 1024

/** Process bounds a caller may override; the defaults suit an SDK checkout, and tests use
 * them to force each bound deterministically instead of generating gigabytes of diff. */
export interface CloudSourceGitLimits {
  maxBufferBytes?: number
  timeoutMs?: number
}

interface ResolvedGitLimits { maxBufferBytes: number; timeoutMs: number }

/** Failure modes a caller must distinguish from "no changes": a missing checkout, an
 * unresolvable track, a deleted track, a broken pin, Git itself failing, and the two
 * operational bounds. "The patch was too large" and "the repository is slow" are different
 * facts about a run, so they must never collapse into one code. */
export type CloudSourceDiffFailure =
  | 'CLOUD_SOURCE_CHECKOUT_MISSING'
  | 'CLOUD_SOURCE_TRACK_MISSING'
  | 'CLOUD_SOURCE_TRACK_DELETED'
  | 'CLOUD_SOURCE_PIN_MISSING'
  | 'CLOUD_SOURCE_LOCK_ANCESTRY'
  | 'CLOUD_SOURCE_REF_MISSING'
  | 'CLOUD_SOURCE_GIT_ERROR'
  | 'CLOUD_SOURCE_GIT_OUTPUT_TOO_LARGE'
  | 'CLOUD_SOURCE_GIT_TIMEOUT'

export class CloudSourceDiffError extends Error {
  constructor(readonly code: CloudSourceDiffFailure, message: string) {
    super(message)
    this.name = 'CloudSourceDiffError'
  }
}

export type CloudSourceChangeStatus = 'added' | 'deleted' | 'modified' | 'renamed' | 'typechanged'

export interface CloudSourceChange {
  /** The path the change lands on; for a rename this is the destination. */
  path: string
  status: CloudSourceChangeStatus
  /** Only set for `renamed`: the path the file had at the pin. */
  previousPath?: string
}

export interface CloudSourceWatcherDiff {
  name: string
  repository: string
  track: string
  /** The pin the diff starts from. */
  from: string
  /** The commit `track` resolved to in this checkout. */
  to: string
  changed: CloudSourceChange[]
  /** Unified diff text for the changed files, cut on a hunk boundary. */
  diffText: string
  /** Paths whose diff text is incomplete or absent because of the byte budget. */
  droppedFiles: string[]
  /** Subset of `droppedFiles` whose earlier hunks are present in `diffText`. */
  partialFiles: string[]
  /** True when the byte budget withheld at least part of one file. */
  truncated: boolean
}

/** Compact, network-free capability summary of one referenced OpenAPI fragment. */
export interface CloudSourceOpenApiSummary {
  /** Repository-relative fragment path. */
  ref: string
  operations: {
    /** `METHOD path` identity, stable for cross-referencing from a proposal. */
    id: string
    method: string
    path: string
    operationId?: string
    summary?: string
    tags: string[]
    parameters: string[]
    /** Component schema names the operation's request/response bodies reference. */
    schemas: string[]
  }[]
  /** Component schemas the fragment declares itself. */
  schemas: string[]
}

export interface CloudSourceDiff {
  /** True only when every watcher produced zero matching changes. */
  upToDate: boolean
  /** True when any watcher's diff text was cut by the byte budget. */
  truncated: boolean
  watchers: CloudSourceWatcherDiff[]
  openApiSummary: CloudSourceOpenApiSummary[]
  /** Resolved heads per watcher, ready for `planCloudSourceLock`. */
  heads: CloudSourceHead[]
}

const STATUS_BY_LETTER: Record<string, CloudSourceChangeStatus> = {
  A: 'added', C: 'added', D: 'deleted', M: 'modified', R: 'renamed', T: 'typechanged',
}

/** Ambient Git configuration must not change the shape of the output the agent reads. */
function gitEnvironment(): NodeJS.ProcessEnv {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
  Object.assign(env, { GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0' })
  return env
}

/** Fixed flags: no external diff, no textconv, no relative prefixes, explicit `a/`/`b/`
 * prefixes, and a stable algorithm, so a user's own Git config cannot reshape the patch.
 *
 * Both rename-detection settings are pinned on purpose:
 *
 * - `diff.renameLimit` is Git's own documented default (1000). A repository-local value such
 *   as 1 makes Git skip the exhaustive portion and emit a delete plus an add where a reviewer
 *   sees one rename, so the agent would read two unrelated changes instead of one move.
 *   Pinning the default keeps that classification stable without asking for an unbounded scan
 *   (`-l0` is "unlimited", which can be quadratic on a huge tree).
 * - `diff.indentHeuristic` is disabled. Git documents it as a presentation heuristic that
 *   shifts hunk boundaries "to make patches easier to read"; shifted boundaries make the
 *   emitted hunks depend on ambient config and Git version, and the extractor's contract is
 *   that a patch corresponds to a stable line range.
 */
const CONFIG_ARGUMENTS = [
  '-c', 'core.quotePath=true', '-c', 'diff.noprefix=false', '-c', 'diff.mnemonicPrefix=false',
  '-c', 'diff.relative=false', '-c', 'diff.renames=true', '-c', 'diff.external=',
  '-c', 'diff.renameLimit=1000', '-c', 'diff.indentHeuristic=false',
]

interface GitOutcome {
  status: number
  stdout: Buffer
  stderr: string
  /** `error.code` from `execFile`; a number means Git's exit status, a string a Node errno. */
  errorCode?: string | number
  signal?: NodeJS.Signals | null
  killed: boolean
}

/** Node reports a maxBuffer overrun as `ENOBUFS` on old versions and as
 * `ERR_CHILD_PROCESS_STDIO_MAXBUFFER` on current ones; both mean the output did not fit. */
const OUTPUT_TOO_LARGE_CODES = new Set(['ENOBUFS', 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER'])

/** Map a process-level failure to its own code, or `undefined` for an ordinary exit.
 * `execFile`'s timeout kills the child and leaves `code` null, so the kill flag and signal
 * are the only evidence; a child we killed before it exited did not finish in time. */
function transportFailure(result: GitOutcome): CloudSourceDiffFailure | undefined {
  if (typeof result.errorCode === 'string' && OUTPUT_TOO_LARGE_CODES.has(result.errorCode)) {
    return 'CLOUD_SOURCE_GIT_OUTPUT_TOO_LARGE'
  }
  if (result.errorCode === 'ETIMEDOUT' || (result.killed && result.signal !== null && result.signal !== undefined)) {
    return 'CLOUD_SOURCE_GIT_TIMEOUT'
  }
  return undefined
}

/** Run Git without throwing; a nonzero status carries its stderr so callers can classify. */
async function gitResult(repository: string, args: string[], limits: ResolvedGitLimits): Promise<GitOutcome> {
  return new Promise(resolvePromise => {
    execFile('git', ['--no-replace-objects', ...CONFIG_ARGUMENTS, '-C', repository, ...args],
      { encoding: 'buffer', env: gitEnvironment(), maxBuffer: limits.maxBufferBytes, timeout: limits.timeoutMs },
      (error, stdout, stderr) => {
        const failure = error as { code?: string | number; signal?: NodeJS.Signals | null; killed?: boolean } | null
        const status = error ? (typeof failure?.code === 'number' ? failure.code : 128) : 0
        resolvePromise({
          status,
          stdout: Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout ?? ''),
          stderr: Buffer.isBuffer(stderr) ? stderr.toString('utf8').trim() : String(stderr ?? error?.message ?? '').trim(),
          errorCode: failure?.code,
          signal: failure?.signal,
          killed: failure?.killed === true,
        })
      })
  })
}

/** Run Git and throw a classified failure: a bound that was hit is not an exit status. */
async function git(repository: string, args: string[], limits: ResolvedGitLimits): Promise<Buffer> {
  const result = await gitResult(repository, args, limits)
  if (result.status !== 0) {
    const failure = transportFailure(result)
    if (failure) throw new CloudSourceDiffError(failure, gitFailureMessage(failure, result, limits))
    throw new CloudSourceDiffError('CLOUD_SOURCE_GIT_ERROR', result.stderr || `Git exited ${result.status}`)
  }
  return result.stdout
}

function gitFailureMessage(failure: CloudSourceDiffFailure, result: GitOutcome, limits: ResolvedGitLimits): string {
  if (failure === 'CLOUD_SOURCE_GIT_OUTPUT_TOO_LARGE') {
    return `Git output exceeded the ${limits.maxBufferBytes}-byte buffer; raise maxBufferBytes or narrow the watch`
  }
  const detail = result.stderr ? `: ${result.stderr}` : ''
  return `Git did not finish within ${limits.timeoutMs} ms${detail}`
}

/** Resolving a ref is a query, not a failure: a missing ref answers `undefined`. A bound that
 * was hit is operational, though, and must not read as "this ref does not exist". */
async function tryResolve(repository: string, revision: string, limits: ResolvedGitLimits): Promise<string | undefined> {
  const result = await gitResult(repository, ['rev-parse', '--verify', '--quiet', '--end-of-options', `${revision}^{commit}`], limits)
  if (result.status !== 0) {
    const failure = transportFailure(result)
    if (failure) throw new CloudSourceDiffError(failure, gitFailureMessage(failure, result, limits))
    return undefined
  }
  const commit = result.stdout.toString('utf8').trim()
  return isCommit(commit) ? commit : undefined
}

/**
 * Resolve `track` according to its declared kind.
 *
 * A bare `track` names a branch. When that branch is gone but a tag of the same name remains,
 * the watcher is failed instead of following the tag: a release tag is frozen, so tracking it
 * would report "up to date" forever and silently stop watching the upstream. A watcher that
 * really follows a tag declares `track_kind: tag`; that declaration is the only way to tell
 * the two apart, because Git ref names alone cannot express intent.
 */
async function resolveTrack(repository: string, track: string, kind: CloudSourceTrackKind, limits: ResolvedGitLimits): Promise<string> {
  if (kind === 'tag') {
    const tag = await tryResolve(repository, `refs/tags/${track}`, limits)
    if (tag) return tag
    throw new CloudSourceDiffError('CLOUD_SOURCE_TRACK_MISSING', `Cannot resolve tag ${track} in the upstream checkout`)
  }
  const branch = await tryResolve(repository, `refs/heads/${track}`, limits)
  if (branch) return branch
  const tag = await tryResolve(repository, `refs/tags/${track}`, limits)
  if (tag) {
    throw new CloudSourceDiffError('CLOUD_SOURCE_TRACK_DELETED',
      `Tracked branch ${track} no longer exists in the upstream checkout; only a tag of that name remains. `
      + 'Restore the branch, or update the watcher configuration (and set track_kind: tag only if this watcher should follow the tag).')
  }
  throw new CloudSourceDiffError('CLOUD_SOURCE_TRACK_MISSING', `Cannot resolve track ${track} in the upstream checkout`)
}

/** A shallow clone answers "no" for real ancestors, so ancestry is never trusted from one.
 * Checked once per extraction: the history shape belongs to the checkout, not the watcher. */
async function assertCompleteHistory(repository: string, limits: ResolvedGitLimits): Promise<void> {
  const shallow = (await git(repository, ['rev-parse', '--is-shallow-repository'], limits)).toString('utf8').trim()
  if (shallow === 'true') throw new CloudSourceDiffError('CLOUD_SOURCE_GIT_ERROR', 'Shallow Git history cannot establish pin ancestry')
}

/** `merge-base --is-ancestor` exits 1 for "no"; anything else is operational. */
async function isAncestor(repository: string, ancestor: string, descendant: string, limits: ResolvedGitLimits): Promise<boolean> {
  const result = await gitResult(repository, ['merge-base', '--is-ancestor', ancestor, descendant], limits)
  if (result.status === 0) return true
  if (result.status === 1) return false
  const failure = transportFailure(result)
  if (failure) throw new CloudSourceDiffError(failure, gitFailureMessage(failure, result, limits))
  throw new CloudSourceDiffError('CLOUD_SOURCE_GIT_ERROR', result.stderr || 'Git ancestry check failed')
}

/** One `-z` token stream: a status token followed by one or two paths. */
function parseNameStatus(output: Buffer): CloudSourceChange[] {
  const tokens = output.toString('utf8').split('\0').filter(Boolean)
  const changes: CloudSourceChange[] = []
  for (let index = 0; index < tokens.length;) {
    const kind = tokens[index][0]
    const status = STATUS_BY_LETTER[kind]
    index++
    if (!status) throw new CloudSourceDiffError('CLOUD_SOURCE_GIT_ERROR', `Unexpected diff status: ${kind}`)
    if (kind === 'R' || kind === 'C') {
      const previousPath = tokens[index++], path = tokens[index++]
      if (path === undefined) throw new CloudSourceDiffError('CLOUD_SOURCE_GIT_ERROR', 'Truncated rename record')
      // The toolchain never asks Git to find copies, so `C` here would come from a
      // repository-local `diff.renames=copies`; it is an addition for the reader's purpose.
      changes.push(kind === 'C' ? { path, status: 'added' } : { path, status, previousPath })
    } else {
      const path = tokens[index++]
      if (path === undefined) throw new CloudSourceDiffError('CLOUD_SOURCE_GIT_ERROR', 'Truncated diff record')
      changes.push({ path, status })
    }
  }
  return changes
}

/** One file's patch, split so the budget can pack whole hunks without re-parsing text. */
interface PatchFile {
  /** Everything before the first hunk: `diff --git`, mode, rename and binary lines. */
  preamble: string
  /** Whole hunks, each starting at its `@@` line. */
  hunks: string[]
}

/**
 * Split one file's patch into its preamble and its hunks.
 *
 * The caller diffs one change at a time, so the output belongs to a known change and this
 * function never parses paths — `diff --git a/x b/y` is genuinely ambiguous when a path
 * contains a space, and guessing there would silently attribute hunks to the wrong file.
 */
function splitFilePatch(patch: string): PatchFile[] {
  const sections: string[][] = []
  let current: string[] = []
  for (const line of patch.split('\n')) {
    if (line.startsWith('diff --git ') && current.length) { sections.push(current); current = [] }
    current.push(line)
  }
  if (current.length) sections.push(current)
  const files: PatchFile[] = []
  for (const lines of sections) {
    if (!lines.length || !lines[0].startsWith('diff --git ')) continue
    let split = lines.length
    for (let index = 1; index < lines.length; index++) {
      if (/^@@ -\d/.test(lines[index])) { split = index; break }
    }
    const hunks: string[] = []
    let hunk: string[] = []
    for (const line of lines.slice(split)) {
      if (/^@@ -\d/.test(line) && hunk.length) { hunks.push(`${hunk.join('\n')}\n`); hunk = [] }
      hunk.push(line)
    }
    // Git ends its patch with a newline, so a trailing empty split element is not a hunk line.
    while (hunk.length && hunk[hunk.length - 1] === '') hunk.pop()
    if (hunk.length) hunks.push(`${hunk.join('\n')}\n`)
    files.push({ preamble: `${lines.slice(0, split).join('\n')}\n`, hunks })
  }
  return files
}

/** A declared path is matched literally, never as a glob (`*` and `?` are ordinary characters). */
const LITERAL = 'literal'
/** Children are pruned so a change describes exactly its own path, never a directory's contents. */
const EXCLUDE_DESCENDANTS = 'exclude,glob'

const byteLength = (text: string) => Buffer.byteLength(text, 'utf8')

/** Per-section budget outcome, aligned with the caller's section list. */
type SectionState = 'full' | 'partial' | 'none'

/**
 * Render one change within the remaining budget, reporting state per section.
 *
 * Whole hunks only: a partial hunk would show a downstream agent a line-level edit that does
 * not exist in the upstream, which is worse than an honest omission. A section that cannot
 * take even one hunk is reported `none` so the caller can name it.
 *
 * Per-section state rather than one flag because the caller needs to tell "some hunks shown"
 * from "nothing shown": after descendant pruning a change normally carries exactly one
 * section, but a rename legitimately carries two, and they can straddle the budget.
 */
function budgetChange(files: readonly PatchFile[], remaining: number): { text: string; states: SectionState[] } {
  const size = files.reduce((total, file) => total + byteLength(file.preamble) + file.hunks.reduce((sum, hunk) => sum + byteLength(hunk), 0), 0)
  if (size <= remaining) return { text: files.flatMap(file => [file.preamble, ...file.hunks]).join(''), states: files.map(() => 'full') }
  const parts: string[] = []
  const states: SectionState[] = []
  let used = 0
  for (const file of files) {
    let emitted = 0
    for (const hunk of file.hunks) {
      const cost = (emitted > 0 ? 0 : byteLength(file.preamble)) + byteLength(hunk)
      if (used + cost > remaining) break
      if (emitted === 0) { parts.push(file.preamble); used += byteLength(file.preamble) }
      parts.push(hunk)
      used += byteLength(hunk)
      emitted++
    }
    states.push(emitted === 0 ? 'none' : emitted === file.hunks.length ? 'full' : 'partial')
  }
  return { text: parts.join(''), states }
}

interface OpenApiDocument {
  paths?: Record<string, unknown>
  components?: { schemas?: Record<string, unknown> }
}

const HTTP_METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace']
function collectSchemaRefs(node: unknown, into: Set<string>, declared: ReadonlySet<string>): void {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) { for (const item of node) collectSchemaRefs(item, into, declared); return }
  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    if (key === '$ref' && typeof value === 'string') {
      const name = /^#\/components\/schemas\/([^/]+)$/.exec(value)?.[1]
      if (name && declared.has(name)) into.add(name)
      continue
    }
    collectSchemaRefs(value, into, declared)
  }
}

function operationParameters(operation: Record<string, unknown>): string[] {
  const named = new Set<string>()
  if (Array.isArray(operation.parameters)) for (const parameter of operation.parameters) {
    const name = (parameter as { name?: unknown } | null)?.name
    if (typeof name === 'string' && name.trim()) named.add(name)
  }
  return [...named].sort(compareUtf8)
}

/**
 * Read the referenced fragments from the local repository. Nothing here touches the
 * network: the fragment files are the reviewed cloud-capability truth this repository
 * already publishes, so the summary stays reproducible and credential-free.
 */
export async function summarizeCloudSourceOpenApi(repositoryRoot: string, refs: readonly string[],
  read: (path: string) => Promise<string> = path => readFile(path, 'utf8')): Promise<CloudSourceOpenApiSummary[]> {
  const summary: CloudSourceOpenApiSummary[] = []
  for (const ref of refs) {
    if (!isRepositoryPath(ref)) throw new CloudSourceDiffError('CLOUD_SOURCE_REF_MISSING', `Invalid OpenAPI ref: ${ref}`)
    let text: string
    try { text = await read(join(repositoryRoot, ref)) }
    catch { throw new CloudSourceDiffError('CLOUD_SOURCE_REF_MISSING', `Cannot read OpenAPI ref: ${ref}`) }
    let document: OpenApiDocument
    try { document = JSON.parse(text) as OpenApiDocument }
    catch { throw new CloudSourceDiffError('CLOUD_SOURCE_REF_MISSING', `OpenAPI ref is not valid JSON: ${ref}`) }
    const declared = new Set(Object.keys(document.components?.schemas ?? {}))
    const operations: CloudSourceOpenApiSummary['operations'] = []
    for (const [path, item] of Object.entries(document.paths ?? {})) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue
      for (const method of HTTP_METHODS) {
        const operation = (item as Record<string, unknown>)[method]
        if (!operation || typeof operation !== 'object' || Array.isArray(operation)) continue
        const record = operation as Record<string, unknown>
        const schemas = new Set<string>()
        collectSchemaRefs(record.requestBody, schemas, declared)
        collectSchemaRefs(record.responses, schemas, declared)
        const tags = Array.isArray(record.tags)
          ? record.tags.filter((tag): tag is string => typeof tag === 'string' && tag.trim() !== '').sort(compareUtf8) : []
        operations.push({
          id: `${method.toUpperCase()} ${path}`,
          method: method.toUpperCase(),
          path,
          ...(typeof record.operationId === 'string' && record.operationId ? { operationId: record.operationId } : {}),
          ...(typeof record.summary === 'string' && record.summary ? { summary: record.summary } : {}),
          tags,
          parameters: operationParameters(record),
          schemas: [...schemas].sort(compareUtf8),
        })
      }
    }
    operations.sort((left, right) => compareUtf8(left.id, right.id))
    summary.push({ ref, operations, schemas: [...declared].sort(compareUtf8) })
  }
  return summary
}

export interface ExtractCloudSourceDiffInput {
  config: CloudSourceConfig
  lock: CloudSourceLock
  /** Absolute path to a checkout holding every watched repository's commits. */
  upstream: string
  /** Byte budget for one watcher's `diffText`; defaults to 256 KiB. */
  maxDiffBytes?: number
  /** Context lines per hunk; defaults to 3, matching `git diff`'s own default. */
  context?: number
  /** Anchor for `rest_openapi_refs`; defaults to the process working directory. */
  repositoryRoot?: string
  /** Process bounds for each Git invocation; the defaults cover a normal SDK checkout. */
  gitLimits?: CloudSourceGitLimits
}

/** A positive-integer bound, or a caller bug: zero would make every read fail. */
function resolveGitLimits(limits: CloudSourceGitLimits | undefined): ResolvedGitLimits {
  const maxBufferBytes = limits?.maxBufferBytes ?? GIT_OUTPUT_LIMIT
  const timeoutMs = limits?.timeoutMs ?? GIT_TIMEOUT_MS
  if (!Number.isInteger(maxBufferBytes) || maxBufferBytes <= 0) {
    throw new CloudSourceDiffError('CLOUD_SOURCE_GIT_ERROR', 'gitLimits.maxBufferBytes must be a positive integer')
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
    throw new CloudSourceDiffError('CLOUD_SOURCE_GIT_ERROR', 'gitLimits.timeoutMs must be a positive integer')
  }
  return { maxBufferBytes, timeoutMs }
}

async function assertCheckout(repository: string, limits: ResolvedGitLimits): Promise<void> {
  const result = await gitResult(repository, ['rev-parse', '--git-dir'], limits)
  if (result.status !== 0) {
    const failure = transportFailure(result)
    if (failure) throw new CloudSourceDiffError(failure, gitFailureMessage(failure, result, limits))
    throw new CloudSourceDiffError('CLOUD_SOURCE_CHECKOUT_MISSING', `Not a Git checkout: ${repository}`)
  }
}

/**
 * Diff every watcher from its locked pin to its tracked head.
 *
 * Read-only with respect to the repository and the workspace: it runs Git, reads the
 * referenced fragments, and returns the facts. Persisting a new pin is the caller's
 * decision through `planCloudSourceLock`; writing here would let a partially successful run
 * advance a pin past changes nobody reviewed.
 *
 * Language-agnostic by construction — the only per-SDK input is `source_globs`, so a new SDK
 * adds configuration rather than code.
 */
export async function extractCloudSourceDiff(input: ExtractCloudSourceDiffInput): Promise<CloudSourceDiff> {
  const { config, lock } = input
  const maxDiffBytes = input.maxDiffBytes ?? DEFAULT_MAX_DIFF_BYTES
  if (!Number.isInteger(maxDiffBytes) || maxDiffBytes <= 0) {
    throw new CloudSourceDiffError('CLOUD_SOURCE_GIT_ERROR', 'maxDiffBytes must be a positive integer')
  }
  const context = input.context ?? 3
  if (!Number.isInteger(context) || context < 0) {
    throw new CloudSourceDiffError('CLOUD_SOURCE_GIT_ERROR', 'context must be a non-negative integer')
  }
  const limits = resolveGitLimits(input.gitLimits)
  const repository = resolve(input.upstream)
  await assertCheckout(repository, limits)
  // One probe for the whole extraction: a shallow checkout cannot answer ancestry for any
  // watcher, so it fails before a single diff can be mistaken for "no changes".
  await assertCompleteHistory(repository, limits)

  const heads: CloudSourceHead[] = []
  const ancestry: CloudSourceAncestry[] = []
  const watchers: CloudSourceWatcherDiff[] = []
  for (const watcher of config.watchers) {
    const pin = lock.watchers[watcher.name]
    if (!pin) throw new CloudSourceDiffError('CLOUD_SOURCE_PIN_MISSING', `Watcher ${watcher.name} has no lock entry`)
    const to = await resolveTrack(repository, watcher.track, watcher.track_kind ?? 'branch', limits)
    const from = await tryResolve(repository, pin.commit, limits)
    if (!from) {
      throw new CloudSourceDiffError('CLOUD_SOURCE_PIN_MISSING',
        `Watcher ${watcher.name} pin ${pin.commit} is not in the upstream checkout`)
    }
    const ancestor = await isAncestor(repository, from, to, limits)
    ancestry.push({ name: watcher.name, from, to, ancestor })
    heads.push({ name: watcher.name, head: to, from: pin.commit })
    if (!ancestor) {
      // Report the watcher as clean and let the caller fail on the ancestry facts: diffing a
      // divergent range would attribute unrelated commits to this watcher's cloud pages.
      watchers.push({ name: watcher.name, repository: watcher.repository, track: watcher.track,
        from, to, changed: [], diffText: '', droppedFiles: [], partialFiles: [], truncated: false })
      continue
    }
    const pathspecs = watcher.source_globs.map(glob => `:(glob)${glob}`)
    const changed = parseNameStatus(await git(repository, ['diff', '--find-renames', '-z', '--name-status', from, to, '--', ...pathspecs], limits))
    if (!changed.length) {
      watchers.push({ name: watcher.name, repository: watcher.repository, track: watcher.track,
        from, to, changed, diffText: '', droppedFiles: [], partialFiles: [], truncated: false })
      continue
    }
    // Diff one change at a time. A single-file diff names its content unambiguously: a batch
    // diff's `diff --git a/x b/y` header is ambiguous when a path contains a space, and
    // misattributing hunks to the wrong file would corrupt the downstream proposal. Renames
    // stay paired because both sides are passed as the literal pathspecs.
    const parts: string[] = []
    const droppedFiles: string[] = []
    const partialFiles: string[] = []
    let remaining = maxDiffBytes
    for (const change of changed) {
      const selection = [...new Set([change.previousPath, change.path].filter((path): path is string => path !== undefined))]
      // A `:(literal)` pathspec also matches the directory a path names, so a file replaced by a
      // directory drags that directory's children into this change's patch — including files
      // outside the watch scope. Each child is its own change if the glob selects it, so they
      // are excluded here; the change then describes exactly its own path.
      const pathspecs = selection.flatMap(path => [`:(${LITERAL})${path}`, `:(${EXCLUDE_DESCENDANTS})${path}/**`])
      const patch = (await git(repository, ['diff', '--no-ext-diff', '--no-textconv', '--no-color', '--no-relative',
        '--src-prefix=a/', '--dst-prefix=b/', '--full-index', '--diff-algorithm=myers', '--inter-hunk-context=0',
        '--find-renames', `-U${context}`, from, to, '--', ...pathspecs], limits)).toString('utf8')
      if (!patch.trim()) throw new CloudSourceDiffError('CLOUD_SOURCE_GIT_ERROR',
        `Diff for ${change.path} came back empty; the name-status record and the diff disagree`)
      const budgetFile = budgetChange(splitFilePatch(patch), Math.max(0, remaining))
      if (budgetFile.states.every(state => state === 'none')) { droppedFiles.push(change.path); continue }
      parts.push(budgetFile.text)
      remaining -= byteLength(budgetFile.text)
      if (budgetFile.states.some(state => state !== 'full')) {
        droppedFiles.push(change.path)
        if (budgetFile.states.some(state => state === 'partial')) partialFiles.push(change.path)
      }
    }
    watchers.push({ name: watcher.name, repository: watcher.repository, track: watcher.track,
      from, to, changed, diffText: parts.join(''), droppedFiles, partialFiles,
      truncated: droppedFiles.length > 0 })
  }

  const ancestryErrors = validateCloudSourceAncestry(ancestry)
  if (ancestryErrors.length) {
    throw new CloudSourceDiffError('CLOUD_SOURCE_LOCK_ANCESTRY',
      ancestryErrors.map(error => error.message).join('; '))
  }
  const openApiSummary = await summarizeCloudSourceOpenApi(input.repositoryRoot ?? process.cwd(), config.rest_openapi_refs ?? [])
  return {
    upToDate: watchers.every(watcher => watcher.changed.length === 0),
    truncated: watchers.some(watcher => watcher.truncated),
    watchers,
    openApiSummary,
    heads,
  }
}
