import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type {
  CloudSourceAncestry, CloudSourceAnchorProbe, CloudSourceConfig, CloudSourceHead, CloudSourceLock, CloudSourceTrackKind,
  ResolvedCloudSourceWatch,
} from '../core/cloud-source'
import {
  effectiveCloudSourcePin, planCloudSourceAnchorProbes, resolveCloudSourceWatches, validateCloudSourceAncestry,
  validateCloudSourceAnchors,
} from '../core/cloud-source'
import type { CloudParamLexicon } from '../core/cloud-param-lexicon'
import { classifyIdentifier, normalizeIdentifier, scoreCloudTendency, semanticAnchorKey } from '../core/cloud-param-lexicon'
import { codeOnlyLines, isCodeShapedIdentifier } from '../core/code-tokens'
import { anyGlobMatches } from '../core/path-glob'
import { compareUtf8 } from '../core/updates/canonical'
import { isCommit, isRepositoryPath } from '../core/yaml'

/** Per-call Git output bound; a patch larger than this is a repository-shape problem, not a
 * budget decision — the byte budget governs what a downstream agent is shown. */
const GIT_OUTPUT_LIMIT = 32 * 1024 * 1024
const GIT_TIMEOUT_MS = 30_000
const DEFAULT_MAX_DIFF_BYTES = 256 * 1024
/** Per-file cap for the word-exact probe, where every hit is already a candidate spelling.
 *
 * The concatenated-form probe deliberately has no cap: a short key such as `cu` appears inside
 * `constructor`/`custom` on dozens of lines, and a cap would stop before the one line that
 * really carries the class (`cuSize`) and report a live anchor as dead. It scans every
 * matching line and relies on `maxBufferBytes` for the hard bound. */
const ANCHOR_GREP_MATCH_LIMIT = 25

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
  | 'CLOUD_SOURCE_SYMBOL_NOT_FOUND'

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

/** One parsed hunk, kept whole so the budget can pack it and attribution can read its lines. */
export interface CloudSourceHunk {
  /** Repository-relative path of the file this hunk belongs to. */
  path: string
  /** The file's `diff --git` preamble, emitted once per file in a rendered subset. */
  preamble: string
  /** `@@ -a,b +c,d @@` header line. */
  header: string
  /** First line number in the new file. */
  line: number
  /** The hunk text, including its header. */
  text: string
}

/** Why a hunk reached a page. Exactly the three tiers of the design (CA-WP9, D10). */
export type CloudSourceAttributionTier = 'semantic' | 'discovered' | 'path-only'

/** A T1 discovery: an identifier the lexicon does not classify, with the score that made it
 * a candidate. It is a proposal for the lexicon, never a configuration or anchor change. */
export interface CloudSourceDiscovery {
  identifier: string
  path: string
  line: number
  score: number
}

/** One attribution edge, with the evidence a reviewer needs to re-derive it. */
export interface CloudSourceAttributionMatch {
  tier: CloudSourceAttributionTier
  /** `semantic:<key>` for T0, the identifier for T1, the matched path for T2. */
  value: string
  /** `path:line` in the pinned tree's diff (new-file line). */
  at: string
}

/** One hunk as a single page sees it. */
export interface CloudSourcePageHunk {
  path: string
  header: string
  line: number
  text: string
  matched_by: CloudSourceAttributionMatch[]
}

/**
 * What one page of one watcher gets from this run.
 *
 * The unit is the page, not the watcher: `hunks` holds *only* the hunks that hit this page.
 * That is the fix for "one changed file turns every page of the group into a candidate".
 */
export interface CloudSourcePageAttribution {
  page: string
  watcher: string
  hunks: CloudSourcePageHunk[]
  /** Distinct files whose hunks reached this page, in diff order. */
  paths: string[]
  /** T0 evidence, e.g. `semantic:cluster @ milvus/MilvusClient.ts:92`. */
  matched_by: string[]
  /** T1 evidence, e.g. `projectId @ milvus/types/Volume.ts:13`. */
  discovered: string[]
  /** The same discoveries as data, for the run artifact's lexicon-proposal queue. */
  discoveries: CloudSourceDiscovery[]
  /** T2 evidence: the paths that hit without a semantic or discovery match. */
  path_only: string[]
  /** The page's hunks rendered as one unified diff, with one file preamble per file. This is
   * the material a writing unit receives; `hunks` is the same content with its evidence. */
  diff_text: string
  /** True when the page's hunks were cut by the byte budget. */
  truncated: boolean
  /** Hunks that would have hit the page but did not fit the budget. */
  dropped_hunks: number
  /** True when no hunk *matched* the page: it is not a candidate this run. A page whose
   * hunks all fell outside the byte budget is still a candidate (`empty: false`,
   * `truncated: true`), because dropping the page would hide the change entirely. */
  empty: boolean
}

export interface CloudSourceWatcherDiff {
  name: string
  repository: string
  track: string
  /** The pin the diff starts from. */
  from: string
  /** The commit `track` resolved to in this checkout. */
  to: string
  /** What the diff was taken over (the source scope in v2, the watcher globs in v1). */
  scopes: string[]
  changed: CloudSourceChange[]
  /** Unified diff text for the changed files, cut on a hunk boundary. */
  diffText: string
  /** Paths whose diff text is incomplete or absent because of the byte budget. */
  droppedFiles: string[]
  /** Subset of `droppedFiles` whose earlier hunks are present in `diffText`. */
  partialFiles: string[]
  /** True when the byte budget withheld at least part of one file. */
  truncated: boolean
  /** Per-page hunks. Exactly one entry per page the watcher declares. */
  attributions: CloudSourcePageAttribution[]
  /** Parsed hunks of the whole scope, for a caller that needs the raw material. */
  hunks: CloudSourceHunk[]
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
  /** Resolved heads per watcher, ready for `planCloudSourceLockAfterStage`/`planCloudSourceLock`. */
  heads: CloudSourceHead[]
  /** Every declared semantic anchor resolved against the pin tree (the existence gate). */
  anchors: CloudSourceAnchorProbe[]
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

/** Every name the OpenAPI summary exposes, for T1's "the REST fragment uses this name" signal. */
function openApiNamesOf(summaries: readonly CloudSourceOpenApiSummary[]): string[] {
  const names = new Set<string>()
  for (const summary of summaries) {
    for (const name of summary.schemas) names.add(name)
    for (const operation of summary.operations) {
      if (operation.operationId) names.add(operation.operationId)
      for (const parameter of operation.parameters) names.add(parameter)
      for (const schema of operation.schemas) names.add(schema)
    }
  }
  return [...names].sort(compareUtf8)
}

// ---------------------------------------------------------------------------------------
// Hunk analysis: identifiers, negative guards, and T1 candidates
// ---------------------------------------------------------------------------------------

/** The new-file line a hunk starts at, from `@@ -a,b +c,d @@`. */
function hunkStartLine(header: string): number {
  const match = /^@@ -\d+(?:,\d+)? \+(\d+)/.exec(header)
  return match ? Number(match[1]) : 0
}

interface HunkLine {
  /** The line's text without its diff marker. */
  text: string
  /** New-file line number, or `undefined` for a removed line. */
  line?: number
}

/** Split a hunk into its content lines with new-file line numbers. */
function hunkLines(text: string): { header: string; lines: HunkLine[] } | undefined {
  const rows = text.split('\n')
  const headerIndex = rows.findIndex(row => /^@@ -\d/.test(row))
  if (headerIndex < 0) return undefined
  const header = rows[headerIndex]
  let line = hunkStartLine(header)
  const lines: HunkLine[] = []
  for (const row of rows.slice(headerIndex + 1)) {
    if (row === '') continue
    const marker = row[0]
    if (marker === '-') { lines.push({ text: row.slice(1) }); continue }
    if (marker === '+') { lines.push({ text: row.slice(1), line }); line++; continue }
    if (marker === '\\') continue   // "\ No newline at end of file"
    lines.push({ text: row.slice(1), line })
    line++
  }
  return { header, lines }
}

const IDENTIFIER_RUN = /[A-Za-z_][A-Za-z0-9_]*/g

interface HunkIdentifier {
  identifier: string
  line: number
  /** The new-file line's text, so a guard is evaluated against the line it occurs on. */
  text: string
}

interface AnalyzedHunk {
  hunk: CloudSourceHunk
  identifiers: HunkIdentifier[]
  /** Distinct semantic classes matched by identifiers in this hunk (guards applied). */
  cloudKeys: string[]
  /** First identifier/line that carried each class, for T0 evidence. */
  classEvidence: Map<string, HunkIdentifier>
  /** T1 candidates among identifiers that match no class. */
  discovered: { identifier: string; line: number; score: number }[]
}

function analyzeHunk(hunk: CloudSourceHunk, lexicon: CloudParamLexicon | undefined,
  openApiNames: readonly string[]): AnalyzedHunk {
  const analyzed: AnalyzedHunk = { hunk, identifiers: [], cloudKeys: [], classEvidence: new Map(), discovered: [] }
  const parsed = hunkLines(hunk.text)
  if (!parsed) return analyzed
  // T1 reads code only: a comment or a string literal is prose, and its words are not
  // parameters. T0 keeps reading the raw line below, because a docstring that names the
  // parameter is part of the hunk and a negative sample lives in a comment.
  const code = new Map<number, string>()
  for (const row of parsed.lines) {
    if (row.line === undefined) continue
    const [codeLine] = codeOnlyLines(row.text, hunk.path)
    code.set(row.line, codeLine.code)
  }
  const identifiers: HunkIdentifier[] = []
  const seen = new Set<string>()
  for (const row of parsed.lines) {
    // Only lines that exist in the new file can be cited: a removed line has no `path:line`
    // in the head tree, and evidence has to point at something a reviewer can open.
    if (row.line === undefined) continue
    for (const match of row.text.matchAll(IDENTIFIER_RUN)) {
      const identifier = match[0]
      if (identifier.length < 2) continue
      const key = `${row.line}\u0000${identifier}`
      if (seen.has(key)) continue
      seen.add(key)
      identifiers.push({ identifier, line: row.line, text: row.text })
    }
  }
  analyzed.identifiers = identifiers
  if (!lexicon) return analyzed
  const known: HunkIdentifier[] = []
  const unknown: HunkIdentifier[] = []
  for (const entry of identifiers) {
    const classified = classifyIdentifier(lexicon, entry.identifier, entry.text)
    // A suppressed hit is a guard firing, not a discovery: the negative sample says this
    // spelling is a different concept, and re-proposing it would undo the guard.
    if (classified.suppressed) continue
    if (classified.matched) {
      const key = classified.matched.classKey
      if (!analyzed.classEvidence.has(key)) analyzed.classEvidence.set(key, entry)
      if (!analyzed.cloudKeys.includes(key)) analyzed.cloudKeys.push(key)
      known.push(entry)
      continue
    }
    // Discovery is limited to identifiers that appear in the hunk's *code* and look like a
    // code name; a comment word or an object-literal key is neither a parameter nor a class.
    if (!isCodeShapedIdentifier(entry.identifier)) continue
    if (!(code.get(entry.line) ?? '').includes(entry.identifier)) continue
    unknown.push(entry)
  }
  for (const entry of unknown) {
    const score = scoreCloudTendency(lexicon, {
      identifier: entry.identifier,
      context: entry.text,
      filePath: hunk.path,
      cooccurringCloudKeys: analyzed.cloudKeys,
      openApiNames,
    })
    if (!score.candidate) continue
    if (analyzed.discovered.some(candidate => candidate.identifier === entry.identifier)) continue
    analyzed.discovered.push({ identifier: entry.identifier, line: entry.line, score: score.score })
  }
  return analyzed
}

/** Render one page's hunks as a valid unified diff, one file preamble per file. */
function renderPageHunks(selected: readonly CloudSourceHunk[], budgetBytes: number):
  { text: string; kept: CloudSourceHunk[]; truncated: boolean; dropped: number } {
  const parts: string[] = []
  const kept: CloudSourceHunk[] = []
  let used = 0
  let currentPath: string | undefined
  for (const hunk of selected) {
    const preambleCost = hunk.path === currentPath ? 0 : byteLength(hunk.preamble)
    const cost = preambleCost + byteLength(hunk.text)
    if (used + cost > budgetBytes) return { text: parts.join(''), kept, truncated: true, dropped: selected.length - kept.length }
    if (hunk.path !== currentPath) { parts.push(hunk.preamble); currentPath = hunk.path }
    parts.push(hunk.text)
    used += cost
    kept.push(hunk)
  }
  return { text: parts.join(''), kept, truncated: false, dropped: 0 }
}

interface PageBinding {
  page: string
  semanticKeys: Set<string>
  paths: string[]
  discovery: boolean
  /** A v1 page inherits the whole watcher diff: no anchors and no narrowing was declared. */
  legacyWholeDiff: boolean
}

/**
 * Attribute one watcher's hunks to its pages.
 *
 * Tiers are checked per hunk and stop at the first that applies:
 *
 *   T0 `semantic`  — the hunk contains an identifier of a class the page declares;
 *   T1 `discovered` — an unknown identifier scored as cloud-tending, in the page's scope;
 *   T2 `path-only` — the hunk is in one of the page's own paths.
 *
 * A page that hits nothing receives nothing. That is the whole point: the previous behaviour
 * handed every page of a watcher the same full diff, so one changed line made eight pages
 * candidates. A v1 binding (`legacyWholeDiff`) keeps that behaviour on purpose — it declared
 * no anchors and no paths, and silently narrowing it would drop drafts that exist today.
 */
export function attributeCloudSourceHunks(input: {
  pages: readonly string[]
  bindings: readonly PageBinding[]
  hunks: readonly AnalyzedHunk[]
  maxPageDiffBytes: number
}): CloudSourcePageAttribution[] {
  const byPage = new Map<string, CloudSourcePageAttribution>()
  for (const page of input.pages) {
    byPage.set(page, {
      page, watcher: '', hunks: [], paths: [], matched_by: [], discovered: [], discoveries: [], path_only: [],
      diff_text: '', truncated: false, dropped_hunks: 0, empty: true,
    })
  }
  for (const binding of input.bindings) {
    const attribution = byPage.get(binding.page)
    if (!attribution) continue
    const selected: CloudSourceHunk[] = []
    const matchesByHunk = new Map<CloudSourceHunk, CloudSourceAttributionMatch[]>()
    for (const analyzed of input.hunks) {
      const { hunk } = analyzed
      const matches: CloudSourceAttributionMatch[] = []
      let tier: CloudSourceAttributionTier | undefined
      if (binding.semanticKeys.size > 0) {
        for (const key of binding.semanticKeys) {
          const evidence = analyzed.classEvidence.get(key)
          if (!evidence) continue
          matches.push({ tier: 'semantic', value: `semantic:${key}`, at: `${hunk.path}:${evidence.line}` })
          if (!attribution.matched_by.includes(`semantic:${key} @ ${hunk.path}:${evidence.line}`)) {
            attribution.matched_by.push(`semantic:${key} @ ${hunk.path}:${evidence.line}`)
          }
        }
        if (matches.length > 0) tier = 'semantic'
      }
      const inPagePaths = binding.paths.length === 0 || anyGlobMatches(binding.paths, hunk.path)
      if (tier === undefined && binding.discovery && inPagePaths) {
        for (const discovery of analyzed.discovered) {
          matches.push({ tier: 'discovered', value: discovery.identifier, at: `${hunk.path}:${discovery.line}` })
          const evidence = `discovered: ${discovery.identifier} @ ${hunk.path}:${discovery.line}`
          if (!attribution.discovered.includes(evidence)) {
            attribution.discovered.push(evidence)
            attribution.discoveries.push({ identifier: discovery.identifier, path: hunk.path, line: discovery.line, score: discovery.score })
          }
        }
        if (matches.length > 0) tier = 'discovered'
      }
      if (tier === undefined && (binding.legacyWholeDiff || (binding.paths.length > 0 && anyGlobMatches(binding.paths, hunk.path)))) {
        matches.push({ tier: 'path-only', value: hunk.path, at: `${hunk.path}:${hunk.line}` })
        if (!attribution.path_only.includes(hunk.path)) attribution.path_only.push(hunk.path)
        tier = 'path-only'
      }
      if (tier === undefined) continue
      selected.push(hunk)
      matchesByHunk.set(hunk, matches)
    }
    if (selected.length === 0) continue
    // `empty` records "nothing matched", not "nothing fitted": a page whose hunks the budget
    // withheld is still a candidate, with an incomplete material and an honest warning.
    attribution.empty = false
    const rendered = renderPageHunks(selected, input.maxPageDiffBytes)
    attribution.hunks = rendered.kept.map(hunk => ({
      path: hunk.path,
      header: hunk.header,
      line: hunk.line,
      text: hunk.text,
      matched_by: matchesByHunk.get(hunk) ?? [],
    }))
    // Paths are the files that *matched*, not the hunks that fitted the budget: evidence
    // grounding and the report need the real change even when the material was cut.
    attribution.paths = [...new Set(selected.map(hunk => hunk.path))]
    attribution.diff_text = rendered.text
    attribution.truncated = rendered.truncated
    attribution.dropped_hunks = rendered.dropped
  }
  return [...byPage.values()]
}

// ---------------------------------------------------------------------------------------
// Anchor existence (T0 gate 1)
// ---------------------------------------------------------------------------------------

/** Every spelling a declared key may take in source code. */
export function anchorSpellings(tokens: readonly string[]): string[] {
  if (tokens.length === 0) return []
  const capitalize = (token: string) => token[0].toUpperCase() + token.slice(1)
  const forms = new Set<string>()
  forms.add(tokens.join('_'))
  forms.add(tokens.join('-'))
  forms.add(tokens.join(''))
  forms.add(tokens.map((_, index) => index === 0 ? tokens[0] : capitalize(tokens[index])).join(''))
  forms.add(tokens.map(capitalize).join(''))
  forms.add(tokens.map(token => token.toUpperCase()).join('_'))
  return [...forms].filter(form => form.length > 1).sort(compareUtf8)
}

/** What an anchor probe needs: a checkout, a pin, the scope to search and the lexicon. */
export interface CloudSourceAnchorProbeInput {
  repository: string
  pin: string
  scopes: readonly string[]
  lexicon: CloudParamLexicon
  anchor: string
  gitLimits?: CloudSourceGitLimits
}

export interface CloudSourceAnchorProbeResult {
  via: 'word' | 'normalized' | 'missing'
  evidence?: string
}

/**
 * Prove that a semantic class really occurs in the pinned tree.
 *
 * Two probes, strongest first:
 *
 *   1. `git grep -w` for every declared spelling of the key — a word-exact occurrence;
 *   2. a case-insensitive `git grep` for the key's first token, then identifier
 *      normalization on the matched lines. This is what finds `projectId` for `project` and
 *      `storageIntegrationId` for `integration`: real SDK code joins the words into one
 *      identifier, and a word-exact probe alone would call those anchors dead.
 *
 * Anything else is `missing`, and the caller fails the run closed with
 * `CLOUD_SOURCE_SYMBOL_NOT_FOUND`. A dead anchor is a silent watch: T0 would stop matching
 * and the page would report "up to date" forever.
 */
export async function probeCloudSourceAnchor(input: CloudSourceAnchorProbeInput):
  Promise<CloudSourceAnchorProbeResult> {
  const key = semanticAnchorKey(input.anchor)
  const cloudClass = input.lexicon.classByKey.get(key)
  if (!cloudClass) return { via: 'missing' }
  const limits = resolveGitLimits(input.gitLimits)
  const pathspecs = input.scopes.map(glob => `:(glob)${glob}`)
  const spellings = anchorSpellings(cloudClass.keyTokens)
  if (spellings.length > 0) {
    const word = await gitResult(input.repository,
      ['grep', '-n', '-w', '-F', '-I', '-m', String(ANCHOR_GREP_MATCH_LIMIT),
        ...spellings.flatMap(form => ['-e', form]), input.pin, '--', ...pathspecs], limits)
    if (word.status === 0 && word.stdout.length > 0) {
      const first = word.stdout.toString('utf8').split('\n')[0]
      const parsed = /^(.*?):(\d+):/.exec(first)
      return { via: 'word', evidence: parsed ? `${parsed[1]}:${parsed[2]}` : undefined }
    }
    if (word.status !== 0 && word.status !== 1) {
      const failure = transportFailure(word)
      if (failure) throw new CloudSourceDiffError(failure, gitFailureMessage(failure, word, limits))
    }
  }
  // The concatenated form probe: every key token plus the longest alias token, scanned in full
  // (no `-m`). A short token matches words that merely contain it, but each matched line's
  // identifiers are normalized, so only a real `cuSize`-style occurrence can satisfy the key.
  const probeTokens = [...cloudClass.keyTokens, ...cloudClass.aliases.flat()].sort((left, right) => right.length - left.length)
  const candidates = new Set([...cloudClass.keyTokens, ...probeTokens.slice(0, 1)])
  for (const token of candidates) {
    const loose = await gitResult(input.repository,
      ['grep', '-n', '-i', '-F', '-I', '-e', token, input.pin, '--', ...pathspecs],
      limits)
    if (loose.status !== 0) {
      const failure = transportFailure(loose)
      if (failure) throw new CloudSourceDiffError(failure, gitFailureMessage(failure, loose, limits))
      continue
    }
    for (const row of loose.stdout.toString('utf8').split('\n')) {
      const parsed = /^(.*?):(\d+):(.*)$/.exec(row)
      if (!parsed) continue
      for (const match of parsed[3].matchAll(IDENTIFIER_RUN)) {
        const classified = classifyIdentifier(input.lexicon, match[0], parsed[3])
        if (classified.matched?.classKey === key) return { via: 'normalized', evidence: `${parsed[1]}:${parsed[2]}` }
      }
    }
  }
  return { via: 'missing' }
}

export interface ExtractCloudSourceDiffInput {
  config: CloudSourceConfig
  lock: CloudSourceLock
  /** Absolute path to a checkout holding every watched repository's commits. */
  upstream: string
  /** The cloud-parameter lexicon. Required as soon as a watcher declares `symbols`: with no
   * lexicon the anchors cannot be resolved, and an unresolved anchor must fail closed. */
  lexicon?: CloudParamLexicon
  /** Byte budget for one watcher's `diffText`; defaults to 256 KiB. */
  maxDiffBytes?: number
  /** Byte budget for one page's attributed hunks; defaults to `maxDiffBytes`. */
  maxPageDiffBytes?: number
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

/** One diffed scope, shared by every watcher pinned to the same commit over the same paths. */
interface ScopeDiff {
  changed: CloudSourceChange[]
  /** One group per change, in `changed` order: a rename legitimately carries two sections. */
  filesByChange: PatchFile[][]
  hunks: CloudSourceHunk[]
}

async function diffScope(input: {
  repository: string
  from: string
  to: string
  scopes: readonly string[]
  context: number
  limits: ResolvedGitLimits
}): Promise<ScopeDiff> {
  const pathspecs = input.scopes.map(glob => `:(glob)${glob}`)
  const changed = parseNameStatus(await git(input.repository,
    ['diff', '--find-renames', '-z', '--name-status', input.from, input.to, '--', ...pathspecs], input.limits))
  if (!changed.length) return { changed, filesByChange: [], hunks: [] }
  const filesByChange: PatchFile[][] = []
  const hunks: CloudSourceHunk[] = []
  for (const change of changed) {
    const selection = [...new Set([change.previousPath, change.path].filter((path): path is string => path !== undefined))]
    // A `:(literal)` pathspec also matches the directory a path names, so a file replaced by a
    // directory drags that directory's children into this change's patch — including files
    // outside the watch scope. Each child is its own change if the glob selects it, so they
    // are excluded here; the change then describes exactly its own path.
    const changePathspecs = selection.flatMap(path => [`:(${LITERAL})${path}`, `:(${EXCLUDE_DESCENDANTS})${path}/**`])
    const patch = (await git(input.repository, ['diff', '--no-ext-diff', '--no-textconv', '--no-color', '--no-relative',
      '--src-prefix=a/', '--dst-prefix=b/', '--full-index', '--diff-algorithm=myers', '--inter-hunk-context=0',
      '--find-renames', `-U${input.context}`, input.from, input.to, '--', ...changePathspecs], input.limits)).toString('utf8')
    if (!patch.trim()) throw new CloudSourceDiffError('CLOUD_SOURCE_GIT_ERROR',
      `Diff for ${change.path} came back empty; the name-status record and the diff disagree`)
    const sections = splitFilePatch(patch)
    filesByChange.push(sections)
    for (const file of sections) {
      for (const hunkText of file.hunks) {
        const parsed = hunkLines(hunkText)
        if (!parsed) continue
        hunks.push({
          path: change.path,
          preamble: file.preamble,
          header: parsed.header,
          line: hunkStartLine(parsed.header),
          text: hunkText,
        })
      }
    }
  }
  return { changed, filesByChange, hunks }
}

/** Render the whole scope under the watcher budget, keeping the v1 `diffText` contract. */
function renderScopeDiff(scope: ScopeDiff, budgetBytes: number):
  { text: string; droppedFiles: string[]; partialFiles: string[] } {
  const parts: string[] = []
  const droppedFiles: string[] = []
  const partialFiles: string[] = []
  let remaining = budgetBytes
  // One change at a time, in name-status order, so the per-file verdicts line up with
  // `changed` the way the single-change loop did before.
  for (const [index, change] of scope.changed.entries()) {
    const sections = scope.filesByChange[index] ?? []
    if (sections.length === 0) continue
    const budget = budgetChange(sections, Math.max(0, remaining))
    if (budget.states.every(state => state === 'none')) { droppedFiles.push(change.path); continue }
    parts.push(budget.text)
    remaining -= byteLength(budget.text)
    if (budget.states.some(state => state !== 'full')) {
      droppedFiles.push(change.path)
      if (budget.states.some(state => state === 'partial')) partialFiles.push(change.path)
    }
  }
  return { text: parts.join(''), droppedFiles, partialFiles }
}

/**
 * Diff every watcher from its locked pin to its tracked head, and attribute the result per page.
 *
 * Read-only with respect to the repository and the workspace: it runs Git, reads the
 * referenced fragments, and returns the facts. Persisting a new pin is the caller's
 * decision through `planCloudSourceLockAfterStage`; writing here would let a partially
 * successful run advance a pin past changes nobody reviewed.
 *
 * Language-agnostic by construction — the only per-SDK input is configuration (a scope plus
 * optional semantic anchors), so a new SDK adds YAML rather than code.
 */
export async function extractCloudSourceDiff(input: ExtractCloudSourceDiffInput): Promise<CloudSourceDiff> {
  const { config, lock } = input
  const maxDiffBytes = input.maxDiffBytes ?? DEFAULT_MAX_DIFF_BYTES
  if (!Number.isInteger(maxDiffBytes) || maxDiffBytes <= 0) {
    throw new CloudSourceDiffError('CLOUD_SOURCE_GIT_ERROR', 'maxDiffBytes must be a positive integer')
  }
  const maxPageDiffBytes = input.maxPageDiffBytes ?? maxDiffBytes
  if (!Number.isInteger(maxPageDiffBytes) || maxPageDiffBytes <= 0) {
    throw new CloudSourceDiffError('CLOUD_SOURCE_GIT_ERROR', 'maxPageDiffBytes must be a positive integer')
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

  const watches = resolveCloudSourceWatches(config)
  const anchorProbes: CloudSourceAnchorProbe[] = []
  if (planCloudSourceAnchorProbes(config).length > 0 && input.lexicon === undefined) {
    throw new CloudSourceDiffError('CLOUD_SOURCE_SYMBOL_NOT_FOUND',
      'The configuration declares semantic anchors, but no lexicon was supplied to resolve them')
  }

  const openApiSummary = await summarizeCloudSourceOpenApi(input.repositoryRoot ?? process.cwd(), config.rest_openapi_refs ?? [])
  const openApiNames = openApiNamesOf(openApiSummary)

  const heads: CloudSourceHead[] = []
  const ancestry: CloudSourceAncestry[] = []
  const watchers: CloudSourceWatcherDiff[] = []
  // Keyed by pin + scopes: two watchers on the same source commit read one diff, while a
  // watcher whose pin is stale still gets the range its own lock describes.
  const scopeCache = new Map<string, ScopeDiff>()
  const anchorCache = new Map<string, { via: 'word' | 'normalized' | 'missing'; evidence?: string }>()

  for (const watch of watches) {
    const pin = lock.watchers[watch.watcher.name]
    if (!pin) throw new CloudSourceDiffError('CLOUD_SOURCE_PIN_MISSING', `Watcher ${watch.watcher.name} has no lock entry`)
    const to = await resolveTrack(repository, watch.track, watch.trackKind, limits)
    // A pending range retries from `pending.from`; `commit` stays at the last reviewed pin
    // until the range is actually installed, so a failed watcher is never silently skipped.
    const effectiveFrom = effectiveCloudSourcePin(pin)
    const from = await tryResolve(repository, effectiveFrom, limits)
    if (!from) {
      throw new CloudSourceDiffError('CLOUD_SOURCE_PIN_MISSING',
        `Watcher ${watch.watcher.name} pin ${effectiveFrom} is not in the upstream checkout`)
    }
    const ancestor = await isAncestor(repository, from, to, limits)
    ancestry.push({ name: watch.watcher.name, from, to, ancestor })
    heads.push({ name: watch.watcher.name, head: to, from: effectiveFrom })
    if (!ancestor) {
      // Report the watcher as clean and let the caller fail on the ancestry facts: diffing a
      // divergent range would attribute unrelated commits to this watcher's cloud pages.
      watchers.push(buildWatcherDiff(watch, from, to, { changed: [], filesByChange: [], hunks: [] },
        maxDiffBytes, maxPageDiffBytes, input.lexicon, openApiNames))
      continue
    }
    // Anchor existence is checked against the pin (the tree the lock asserts was reviewed),
    // once per pin, before any page can be attributed.
    for (const request of planCloudSourceAnchorProbes(config)) {
      if (request.watchers.every(entry => entry.watcher !== watch.watcher.name)) continue
      const cacheKey = `${from}\u0000${request.anchor}\u0000${watch.scopes.join('\n')}`
      let probe = anchorCache.get(cacheKey)
      if (!probe) {
        if (!input.lexicon) throw new CloudSourceDiffError('CLOUD_SOURCE_SYMBOL_NOT_FOUND',
          `${request.anchor} cannot be resolved without the lexicon`)
        probe = await probeCloudSourceAnchor({ repository, pin: from, scopes: watch.scopes, lexicon: input.lexicon, anchor: request.anchor, gitLimits: input.gitLimits })
        anchorCache.set(cacheKey, probe)
      }
      for (const entry of request.watchers) {
        if (entry.watcher !== watch.watcher.name) continue
        anchorProbes.push({
          watcher: entry.watcher, page: entry.page, anchor: request.anchor, classKey: request.classKey,
          via: probe.via, ...(probe.evidence ? { evidence: probe.evidence } : {}),
        })
      }
    }
    const cacheKey = `${from}\u0000${to}\u0000${watch.scopes.join('\n')}`
    let scopeDiff = scopeCache.get(cacheKey)
    if (!scopeDiff) {
      scopeDiff = await diffScope({ repository, from, to, scopes: watch.scopes, context, limits })
      scopeCache.set(cacheKey, scopeDiff)
    }
    watchers.push(buildWatcherDiff(watch, from, to, scopeDiff, maxDiffBytes, maxPageDiffBytes, input.lexicon, openApiNames))
  }

  const anchorErrors = validateCloudSourceAnchors(anchorProbes)
  if (anchorErrors.length) {
    throw new CloudSourceDiffError('CLOUD_SOURCE_SYMBOL_NOT_FOUND', anchorErrors.map(error => error.message).join('; '))
  }
  const ancestryErrors = validateCloudSourceAncestry(ancestry)
  if (ancestryErrors.length) {
    throw new CloudSourceDiffError('CLOUD_SOURCE_LOCK_ANCESTRY',
      ancestryErrors.map(error => error.message).join('; '))
  }
  return {
    upToDate: watchers.every(watcher => watcher.changed.length === 0),
    truncated: watchers.some(watcher => watcher.truncated),
    watchers,
    openApiSummary,
    heads,
    anchors: anchorProbes,
  }
}

function buildWatcherDiff(watch: ResolvedCloudSourceWatch, from: string, to: string, scope: ScopeDiff,
  maxDiffBytes: number, maxPageDiffBytes: number, lexicon: CloudParamLexicon | undefined,
  openApiNames: readonly string[]): CloudSourceWatcherDiff {
  const rendered = renderScopeDiff(scope, maxDiffBytes)
  const analyzed = scope.hunks.map(hunk => analyzeHunk(hunk, lexicon, openApiNames))
  // A page with no anchors, no narrowing and a v1 watcher keeps the whole diff: it declared
  // nothing to attribute by, and narrowing it would silently drop drafts that exist today.
  const legacyWholeDiff = watch.legacy && watch.symbols.length === 0 && watch.paths.length === 0
  const bindings: PageBinding[] = watch.watcher.cloud_pages.map(page => ({
    page,
    semanticKeys: new Set(watch.symbols.map(anchor => semanticAnchorKey(anchor))),
    paths: watch.paths,
    discovery: watch.discovery,
    legacyWholeDiff,
  }))
  const attributions = attributeCloudSourceHunks({
    pages: watch.watcher.cloud_pages,
    bindings,
    hunks: analyzed,
    maxPageDiffBytes,
  }).map(attribution => ({ ...attribution, watcher: watch.watcher.name }))
  return {
    name: watch.watcher.name,
    repository: watch.repository,
    track: watch.track,
    from,
    to,
    scopes: [...watch.scopes],
    changed: scope.changed,
    diffText: rendered.text,
    droppedFiles: rendered.droppedFiles,
    partialFiles: rendered.partialFiles,
    truncated: rendered.droppedFiles.length > 0,
    attributions,
    hunks: scope.hunks,
  }
}
