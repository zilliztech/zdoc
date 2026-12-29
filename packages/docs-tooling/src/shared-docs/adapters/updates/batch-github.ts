import { createHash } from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import { Agent, request as httpsRequest, type RequestOptions } from 'node:https'
import * as z from 'zod'
import type { BatchPullIdentity, BatchPathChange } from '../../core/updates/batch-discovery'
import { parseStrictJson } from '../../core/updates/canonical'
import { GitShaSchema, RepoPathSchema } from '../../core/updates/envelope'
import { REMOTE_IO_LIMITS as IO } from '../../core/updates/remote'
import { createRemoteTransport, type RemoteTransport } from './remote-github'
import { BatchReadError, stop, type BatchBudget } from './batch-source'
import { currentBatchLifetime } from './evidence'

const zdoc = 'zilliztech/zdoc', milvus = 'milvus-io/milvus-docs'
const githubOrigin = 'https://api.github.com'
export const BATCH_ASSOCIATION_WINDOW = 8
export const BATCH_DISCOVERY_IO_CALLS = 2048
export const BATCH_DISCOVERY_IO_BYTES = 64 * 1024 * 1024
const retryableDiscoveryStatuses = new Set([429, 502, 503, 504])
const discoveryRetryDelaysMs = [500, 1500]
const repoIds = { [zdoc]: 660446555, [milvus]: 267273319 }
const positive = z.number().int().positive().max(Number.MAX_SAFE_INTEGER)
const repository = z.object({ id: positive, full_name: z.string() })
const reference = z.object({ ref: z.string(), object: z.object({ type: z.literal('commit'), sha: GitShaSchema }) })
const summary = z.object({ id: positive, number: positive, state: z.enum(['open', 'closed']), merged_at: z.iso.datetime().nullable(),
  base: z.object({ ref: z.string(), sha: GitShaSchema, repo: repository }), head: z.object({ sha: GitShaSchema }) })
const detail = summary.extend({ merged: z.boolean(), merge_commit_sha: GitShaSchema.nullable(), commits: positive,
  changed_files: z.number().int().nonnegative() })
const file = z.object({ filename: RepoPathSchema, previous_filename: RepoPathSchema.optional(), sha: GitShaSchema,
  status: z.enum(['added', 'modified', 'removed', 'renamed', 'copied', 'changed', 'unchanged']) })
export interface BatchPullFile { path: string; previousPath: string | null; status: BatchPathChange['status']; sha: string }
export interface BatchGitHubReply {body: Uint8Array; link: string | undefined; digest: string}
interface ObservedPull {
  identity: BatchPullIdentity; commits: number; files: BatchPullFile[]; evidence: string[];
  singlePageProof: {detail: BatchGitHubReply; files: BatchGitHubReply} | null;
}

function hasNext(link: string | undefined, endpoint: string, current: number) {
  if (link === undefined) return false
  if (!link || link.length > 8192) stop('METADATA_PAGINATION_INVALID')
  const relations = new Set<string>()
  let last: number | undefined
  for (const part of link.split(',')) {
    const match = /^\s*<([^<>\s]+)>;\s*rel="(next|last|first|prev)"\s*$/.exec(part)
    if (!match || relations.has(match[2])) stop('METADATA_PAGINATION_INVALID')
    const [, href, rel] = match
    if (!URL.canParse(href)) stop('METADATA_PAGINATION_INVALID')
    const url = new URL(href)
    // GitHub may canonicalize owner/name to the fixed numeric repository in Link headers.
    if (url.origin !== githubOrigin || url.username || url.password || url.hash ||
        ![endpoint, endpoint.replace('/repos/' + milvus, '/repositories/' + repoIds[milvus])].includes(url.pathname) ||
        [...url.searchParams.keys()].sort().join(',') !== 'page,per_page' || url.searchParams.get('per_page') !== '100') stop('METADATA_PAGINATION_INVALID')
    const page = url.searchParams.get('page')!
    if (!/^[1-9][0-9]*$/.test(page) || Number(page) > IO.pages) stop('METADATA_PAGE_LIMIT')
    if (rel === 'next' && Number(page) !== current + 1 || rel === 'prev' && Number(page) !== current - 1 ||
        rel === 'last' && Number(page) < current || rel === 'first' && page !== '1') stop('METADATA_PAGINATION_INVALID')
    if (rel === 'last') last = Number(page)
    relations.add(rel)
  }
  if (last !== undefined && (last > current) !== relations.has('next')) stop('METADATA_PAGINATION_INVALID')
  return relations.has('next')
}

export type BatchGitHubTestSeam = Pick<Parameters<typeof createRemoteTransport>[0], 'socketRequest' | 'token'> & { transport?: RemoteTransport }
export function createBatchGitHub(budget: BatchBudget, seam: BatchGitHubTestSeam = {}, mode?: 'discovery') {
  // Only discovery owns this private pool. The underlying transport still owns
  // the URL allowlist, authentication, TLS options and response decoding.
  const agent = mode === 'discovery' && !seam.transport ? new Agent({keepAlive: true, maxSockets: BATCH_ASSOCIATION_WINDOW,
    maxTotalSockets: BATCH_ASSOCIATION_WINDOW, maxFreeSockets: BATCH_ASSOCIATION_WINDOW}) : undefined
  const socket = seam.socketRequest ?? httpsRequest
  const socketRequest = agent ? ((url: URL, options: RequestOptions, callback: (message: IncomingMessage) => void) => {
    if (url.origin !== githubOrigin || url.username || url.password || options.method !== 'GET') stop('METADATA_QUERY_INVALID')
    return socket(url, {...options, agent}, callback)
  }) as typeof httpsRequest : seam.socketRequest
  const client = (repositoryFullName: string) => seam.transport ?? createRemoteTransport({ repositoryFullName, token: seam.token, socketRequest })
  const clients = { [milvus]: client(milvus), [zdoc]: client(zdoc) }
  const inFlight = new Set<Promise<void>>()
  let reserved = 0
  let admissionClosed = false
  const callLimit = mode === 'discovery' ? BATCH_DISCOVERY_IO_CALLS : IO.calls
  const byteLimit = mode === 'discovery' ? BATCH_DISCOVERY_IO_BYTES : IO.expandedBytes
  // Dispatch shares the same limits as pins and pagination. Near a limit a concurrent
  // read can spend the last allowance, leaving another edge unresolved.
  async function getOnce(repo: keyof typeof clients, suffix: string, allowTransientRetry: boolean) {
    let available: number
    for (;;) {
      budget.remaining()
      if (admissionClosed) stop('METADATA_READ_FAILED')
      if (budget.calls >= callLimit) stop('METADATA_CALL_LIMIT')
      if (budget.apiBytes >= byteLimit) stop('METADATA_BYTE_LIMIT')
      available = byteLimit - budget.apiBytes - reserved
      // A partial allowance should reflect bytes already spent, not temporary reservations.
      if (inFlight.size < BATCH_ASSOCIATION_WINDOW && (available >= IO.jsonBytes || !inFlight.size)) break
      await Promise.race(inFlight)
    }
    const maximum = Math.min(IO.jsonBytes, available)
    const controller = new AbortController(), timeout = budget.remaining()
    const lifetimeSignal = currentBatchLifetime()?.signal
    const signal = lifetimeSignal ? AbortSignal.any([controller.signal, lifetimeSignal]) : controller.signal
    if (signal.aborted) {
      admissionClosed = true
      stop('METADATA_READ_FAILED')
    }
    let settle!: () => void
    const done = new Promise<void>(resolve => { settle = resolve })
    inFlight.add(done); reserved += maximum; budget.calls++
    const deadline = performance.now() + timeout
    const timer = setTimeout(() => controller.abort(), timeout)
    let onAbort!: () => void
    const aborted = new Promise<never>((_, reject) => {
      onAbort = () => {
        // A timed-out transport may not have released its physical slot yet.
        admissionClosed = true
        reject(new BatchReadError('METADATA_READ_FAILED'))
      }
    })
    signal.addEventListener('abort', onAbort, {once: true})
    // Failed/oversized streams may have used their whole allowance.
    let charge = maximum
    try {
      const response = await Promise.race([aborted, clients[repo]({ method: 'GET', path: '/repos/' + repo + suffix, signal, maximum })])
      if (signal.aborted || performance.now() >= deadline) {
        admissionClosed = true
        stop('METADATA_READ_FAILED')
      }
      if (response.body.byteLength > maximum) stop('METADATA_BYTE_LIMIT')
      charge = response.body.byteLength
      if (response.status !== 200) {
        if (allowTransientRetry && retryableDiscoveryStatuses.has(response.status)) return { retryable: true as const }
        stop('METADATA_READ_FAILED')
      }
      const value = parseStrictJson(response.body)
      budget.remaining()
      const requestHash = createHash('sha256').update('GET /repos/' + repo + suffix + '\n200\n' + (response.headers.link ?? '')).digest('hex')
      return { value, body: response.body, link: response.headers.link,
        digest: 'api:' + requestHash + ':' + createHash('sha256').update(response.body).digest('hex') }
    } catch (error) {
      if (error instanceof BatchReadError) throw error
      stop('METADATA_READ_FAILED')
    }
    finally {
      clearTimeout(timer); signal.removeEventListener('abort', onAbort)
      budget.apiBytes += charge; reserved -= maximum
      inFlight.delete(done); settle()
    }
  }
  async function get(repo: keyof typeof clients, suffix = '') {
    for (let attempt = 0; ; attempt++) {
      const outcome = await getOnce(repo, suffix, mode === 'discovery' && attempt < discoveryRetryDelaysMs.length)
      if (!('retryable' in outcome)) return outcome
      const waitMs = Math.min(discoveryRetryDelaysMs[attempt], Math.max(1, budget.remaining() - 1))
      await new Promise<void>((resolve, reject) => {
        const lifetimeSignal = currentBatchLifetime()?.signal
        if (admissionClosed || lifetimeSignal?.aborted) { reject(new BatchReadError('METADATA_READ_FAILED')); return }
        const onAbort = () => { clearTimeout(timer); reject(new BatchReadError('METADATA_READ_FAILED')) }
        const timer = setTimeout(() => { lifetimeSignal?.removeEventListener('abort', onAbort); resolve() }, waitMs)
        lifetimeSignal?.addEventListener('abort', onAbort, {once: true})
      })
    }
  }
  async function pages<T>(suffix: string, schema: z.ZodType<T>, key: (entry: T) => string | number, count?: number) {
    const rows: T[] = [], seen = new Set<string | number>(), evidence: string[] = []
    for (let page = 1; page <= IO.pages; page++) {
      const response = await get(milvus, suffix + '?per_page=100&page=' + page)
      const entries = z.array(schema).max(IO.pageSize).safeParse(response.value)
      if (!entries.success) stop('METADATA_SHAPE_INVALID')
      const next = hasNext(response.link, '/repos/' + milvus + suffix, page)
      for (const row of entries.data) {
        const id = key(row)
        if (seen.has(id)) stop('METADATA_DUPLICATE')
        seen.add(id); rows.push(row)
      }
      evidence.push(response.digest)
      if (count !== undefined && rows.length > count) stop('PR_FILES_INCOMPLETE')
      if (!next) {
        if (count !== undefined ? rows.length !== count : entries.data.length === IO.pageSize) stop('METADATA_TRUNCATED')
        return { rows, evidence, singlePage: page === 1 && response.link === undefined ? response as BatchGitHubReply : null }
      }
      if (entries.data.length !== IO.pageSize || count !== undefined && rows.length >= count) stop('METADATA_TRUNCATED')
    }
    return stop('METADATA_PAGE_LIMIT')
  }
  type PullSummary = z.infer<typeof summary>
  const pulls = new Map<number, { summary: PullSummary; pull: Promise<ObservedPull> }>()
  async function listAssociation(oid: string) {
    if (!GitShaSchema.safeParse(oid).success) stop('METADATA_QUERY_INVALID')
    const listed = await pages('/commits/' + oid + '/pulls', summary, row => row.number)
    if (!listed.rows.length) return { candidate: null, evidence: listed.evidence, singlePage: null }
    if (listed.rows.some(row => row.base.repo.id !== repoIds[milvus] || row.base.repo.full_name !== milvus)) stop('PR_BASE_MISMATCH')
    const inTrack = listed.rows.filter(row => row.base.ref === 'v3.0.x')
    if (!inTrack.length) stop('PR_BASE_MISMATCH')
    const eligible = inTrack.filter(row => row.state === 'closed' && row.merged_at)
    if (!eligible.length) stop('UPSTREAM_UNMERGED')
    if (eligible.length !== 1) stop('AMBIGUOUS_COMMIT_ASSOCIATION')
    return { candidate: eligible[0], evidence: listed.evidence, singlePage: listed.singlePage }
  }
  async function readPull(candidate: PullSummary): Promise<ObservedPull> {
    const response = await get(milvus, '/pulls/' + candidate.number), parsed = detail.safeParse(response.value)
    if (!parsed.success) stop('METADATA_SHAPE_INVALID')
    const pr = parsed.data
    if (JSON.stringify(summary.parse(pr)) !== JSON.stringify(candidate) || !pr.merged || !pr.merge_commit_sha) stop('PR_IDENTITY_CHANGED')
    if (pr.changed_files > IO.pages * IO.pageSize) stop('METADATA_PAGE_LIMIT')
    const files = await pages('/pulls/' + pr.number + '/files', file, row => row.filename, pr.changed_files)
    return { identity: { number: pr.number, repository: milvus, baseBranch: pr.base.ref, base: pr.base.sha,
      head: pr.head.sha, mergeCommit: pr.merge_commit_sha, merged: true }, commits: pr.commits, evidence: [response.digest, ...files.evidence],
      singlePageProof: response.link === undefined && files.singlePage && files.rows.length < IO.pageSize
        ? {detail: response, files: files.singlePage} : null,
      files: files.rows.map(row => {
        if ((row.status === 'renamed' || row.status === 'copied') !== (row.previous_filename !== undefined) ||
            row.previous_filename === row.filename) stop('PR_FILES_INVALID')
        return { path: row.filename, previousPath: row.previous_filename ?? null, status: row.status, sha: row.sha }
      }) }
  }
  async function associations(oids: readonly string[]) {
    if (oids.length > BATCH_ASSOCIATION_WINDOW || new Set(oids).size !== oids.length) stop('METADATA_QUERY_INVALID')
    const failures = new Map<number, Promise<ObservedPull>>()
    let previous = Promise.resolve()
    const pending = oids.map(oid => {
      const listing = listAssociation(oid)
      // Observe a rejection while the earlier listings are still being registered.
      void listing.catch(() => {})
      const registered = previous.then(async () => {
        const {candidate, evidence, singlePage} = await listing
        if (!candidate) return {pull: null, evidence, singlePage}
        let cached = pulls.get(candidate.number)
        if (cached) {
          if (JSON.stringify(candidate) !== JSON.stringify(cached.summary)) stop('PR_IDENTITY_CHANGED')
        } else {
          const pull = readPull(candidate).catch(error => { failures.set(candidate.number, pull); throw error })
          cached = {summary: candidate, pull}
          pulls.set(candidate.number, cached)
        }
        return {pull: cached.pull, evidence, singlePage}
      })
      // Input order owns the PR reservation. Its detail/files can finish independently.
      previous = registered.then(() => {}, () => {})
      return registered.then(async ({pull, evidence, singlePage}) => ({pull: await pull, evidence, singlePage}))
    })
    const settled = await Promise.allSettled(pending)
    // This window shares each PR failure. Only a later window can re-observe it.
    for (const [number, pull] of failures) if (pulls.get(number)?.pull === pull) pulls.delete(number)
    return settled
  }
  async function association(oid: string) {
    const [result] = await associations([oid])
    if (result.status === 'rejected') throw result.reason
    return result.value
  }
  async function fixedReads<T>(reads: (() => Promise<T>)[]) {
    if (mode === 'discovery') {
      const outcomes = await Promise.allSettled(reads.map(read => read()))
      return outcomes.map(outcome => {
        if (outcome.status === 'rejected') throw outcome.reason
        return outcome.value
      })
    }
    const values: T[] = []
    for (const read of reads) values.push(await read())
    return values
  }
  async function pins() {
    async function identify(repo: keyof typeof clients) {
      const result = repository.safeParse((await get(repo)).value)
      if (!result.success || result.data.id !== repoIds[repo] || result.data.full_name !== repo) stop('GITHUB_REPOSITORY_MISMATCH')
    }
    async function ref(repo: keyof typeof clients, branch: string) {
      const result = reference.safeParse((await get(repo, '/git/ref/heads/' + branch)).value)
      if (!result.success || result.data.ref !== 'refs/heads/' + branch) stop('GITHUB_REF_MISMATCH')
      return result.data.object.sha
    }
    await fixedReads([() => identify(zdoc), () => identify(milvus)])
    const [master, dev, source] = await fixedReads([() => ref(zdoc, 'master'), () => ref(zdoc, 'dev'), () => ref(milvus, 'v3.0.x')])
    return { master, dev, source }
  }
  async function mergedSeed(number: number) {
    if (!positive.safeParse(number).success) stop('METADATA_QUERY_INVALID')
    const response = await get(milvus, '/pulls/' + number)
    const parsed = detail.safeParse(response.value)
    if (!parsed.success) stop('METADATA_SHAPE_INVALID')
    const pr = parsed.data
    if (pr.number !== number || pr.base.repo.id !== repoIds[milvus] || pr.base.repo.full_name !== milvus ||
        pr.base.ref !== 'v3.0.x') stop('PR_BASE_MISMATCH')
    if (!pr.merged || pr.state !== 'closed' || !pr.merged_at || !pr.merge_commit_sha) stop('UPSTREAM_UNMERGED')
    return {number, head: pr.head.sha, mergeCommit: pr.merge_commit_sha, commits: pr.commits, digest: response.digest}
  }
  function close() { admissionClosed = true; agent?.destroy() }
  return { pins, association, associations, mergedSeed, close }
}

import {retainedMetadata, boundArtifact, object, type ReadonlyGitHub} from './github'
import {isDeepStrictEqual} from 'node:util'
import {BATCH_METADATA_READ_LIMIT, type SkippedPublication} from './batch-collection-contract'
import {gitCandidate, gitPublicationWindow} from './git-publication-binding'
import {latestBatchFetchRunPath, isGitRun, batchSelectionArtifact, latestGuidesRun, sameBatchFetchRun, selectBatchFetchRun, guidesScanWindow, successfulJob} from './guides-run-metadata'
import {coordinatorBodyReader, LifecycleHttpError} from './guides-lifecycle-transport'
import {historyReadBudget, replayMetadataReader, type ReplayMetadataRow} from './guides-metadata-broker'

const batchPinSha = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value) && !/^0+$/.test(value)
const batchMasterProtectedExact = new Set([
  '.github/workflows/shared-guides-update.yml',
  '.github/workflows/sync-master-tooling-to-dev.yml',
  'scripts/docs-workflow/master-tooling-sync-guides.js',
  'scripts/docs-workflow/master-tooling-sync-guides-state.js',
  'scripts/docs-workflow/pure-git-guides-publish.js',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
])
const batchMasterProtectedPrefixes = [
  'shared-docs/guides/',
  'config/guides/en/',
  'toc/en/guides/',
  'releases/features/',
  'packages/docs-tooling/src/features/',
  'packages/docs-tooling/src/shared-docs/',
  'packages/docs-tooling/src/toc/',
  'scripts/docs-workflow/shared-guides-update/',
]
// Non-Guides / non-runtime files under packages/docs-tooling/src/shared-docs/
// (manual/cloud-pages lane, tests, fixtures, specs, docs) never affect Guides
// batch runtime. Any other path under shared-docs/ stays protected by default.
// Must stay in lockstep with scripts/docs-workflow/shared-guides-update/discover.mjs.
const batchMasterExcludedExact = new Set([
  'packages/docs-tooling/src/shared-docs/README.md',
  'packages/docs-tooling/src/shared-docs/AGENTS.md',
  'packages/docs-tooling/src/shared-docs/core/code-tokens.ts',
  'packages/docs-tooling/src/shared-docs/core/path-glob.ts',
  'packages/docs-tooling/src/shared-docs/adapters/manual-sidebar.ts',
  'packages/docs-tooling/src/shared-docs/commands/fetch-manual.ts',
])
const batchMasterExcludedPrefixes = [
  'packages/docs-tooling/src/shared-docs/testing/',
  'packages/docs-tooling/src/shared-docs/fixtures/',
  'packages/docs-tooling/src/shared-docs/spec/',
  'packages/docs-tooling/src/shared-docs/adapters/contract/',
  'packages/docs-tooling/src/shared-docs/core/cloud-',
  'packages/docs-tooling/src/shared-docs/adapters/cloud-',
]
const batchDevProtectedExact = new Set([
  'generated/guides-publish-state.json',
  'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json',
])
const batchDevProtectedPrefixes = [
  'generated/en/manifests/shared-pages/guides/',
  'content/en/guides/',
  'content/en/byoc/',
  'generated/en/sidebars/guides',
]

export function isBatchMasterProtectedPath(path: string): boolean {
  if (batchMasterExcludedExact.has(path) || batchMasterExcludedPrefixes.some(prefix => path.startsWith(prefix))) {
    return false
  }
  return batchMasterProtectedExact.has(path) || batchMasterProtectedPrefixes.some(prefix => path.startsWith(prefix))
}
export function isBatchDevProtectedPath(path: string): boolean {
  return batchDevProtectedExact.has(path) || batchDevProtectedPrefixes.some(prefix => path.startsWith(prefix))
}

/** Validates that a moved branch tip is a strict forward descendant of expected, and when
 * protectedPath is provided, proves no protected file changed (fail-closed on truncation). */
export function assertScopedForwardCompare(
  rawCompare: unknown,
  expected: string,
  live: string,
  protectedPath?: (path: string) => boolean,
  errorCode = 'BATCH_PIN_CHANGED',
): void {
  if (!batchPinSha(expected) || !batchPinSha(live)) throw Error(errorCode)
  if (expected === live) return
  let compare: Record<string, any>
  try { compare = object(rawCompare) } catch { throw Error(errorCode) }
  if (
    compare.status !== 'ahead' ||
    !Number.isSafeInteger(compare.ahead_by) || compare.ahead_by < 1 ||
    compare.behind_by !== 0 ||
    compare.base_commit?.sha !== expected ||
    compare.merge_base_commit?.sha !== expected
  ) throw Error(errorCode)
  if (!protectedPath) return
  if (
    !Number.isSafeInteger(compare.total_commits) || compare.total_commits < 1 || compare.total_commits > 100 ||
    !Array.isArray(compare.files) || compare.files.length >= 300
  ) throw Error(errorCode)
  for (const entry of compare.files) {
    if (!entry || typeof entry !== 'object' || typeof entry.filename !== 'string' || !entry.filename) throw Error(errorCode)
    if (protectedPath(entry.filename)) throw Error(errorCode)
    if (entry.status === 'renamed' && (typeof entry.previous_filename !== 'string' || !entry.previous_filename)) throw Error(errorCode)
    if (entry.previous_filename !== undefined) {
      if (typeof entry.previous_filename !== 'string' || !entry.previous_filename || protectedPath(entry.previous_filename)) {
        throw Error(errorCode)
      }
    }
  }
}

async function checkBatchPinsForwardFreshness(
  api: ReadonlyGitHub,
  expectedPins: {master: string; dev: string; source: string},
  replay?: readonly ReplayMetadataRow[],
) {
  for (const [repo, id] of [['zilliztech/zdoc', 660446555], ['milvus-io/milvus-docs', 267273319]] as const) {
    const value = object(await api.get('repos/' + repo))
    if (value.id !== id || value.full_name !== repo) throw Error('GITHUB_REPOSITORY_MISMATCH')
  }
  const pinChecks: readonly [string, string, string, ((path: string) => boolean) | undefined][] = [
    ['zilliztech/zdoc', 'master', expectedPins.master, isBatchMasterProtectedPath],
    ['zilliztech/zdoc', 'dev', expectedPins.dev, isBatchDevProtectedPath],
    ['milvus-io/milvus-docs', 'v3.0.x', expectedPins.source, undefined],
  ]
  for (const [repo, branch, sha, protectedPath] of pinChecks) {
    const value = object(await api.get(`repos/${repo}/git/ref/heads/${branch}`))
    const liveSha = value.object?.sha
    if (value.ref !== 'refs/heads/' + branch || value.object?.type !== 'commit' || !batchPinSha(liveSha)) throw Error('BATCH_PIN_CHANGED')
    if (liveSha !== sha) {
      const comparePath = `repos/${repo}/compare/${sha}...${liveSha}?per_page=${protectedPath ? 100 : 1}`
      if (replay !== undefined && !replay.some(row => row.path === comparePath)) throw Error('BATCH_PIN_CHANGED')
      let compare: unknown
      try {
        compare = await api.get(comparePath)
      } catch (error) {
        if (error instanceof LifecycleHttpError && (error.status === 404 || error.status === 422)) throw Error('BATCH_PIN_CHANGED')
        throw error
      }
      assertScopedForwardCompare(compare, sha, liveSha, protectedPath, 'BATCH_PIN_CHANGED')
    }
  }
}

/** Independently bounded attachment-time pin freshness check. Allows forward advances on
 * milvus-docs v3.0.x and non-protected paths on zdoc master/dev (e.g., i18n translations),
 * failing closed on protected paths, history divergence, or truncated diffs. */
export async function verifyBatchPinsFreshness(
  expectedPins: {master: string; dev: string; source: string},
  replay?: readonly ReplayMetadataRow[],
  signal?: AbortSignal,
) {
  const raw = replay === undefined ? undefined : replayMetadataReader(replay)
  const read = coordinatorBodyReader(process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '', signal, {includeMilvusPins: true})
  let count = 0, total = 0
  const api: ReadonlyGitHub = {async get(path) {
    signal?.throwIfAborted()
    if (++count > 12) throw Error('BATCH_FINAL_METADATA_LIMIT')
    const bytes = raw ? await raw.read(path) : await read(path, 16 * 1024 * 1024, 30_000)
    total += bytes.length
    if (total > 32 * 1024 * 1024) throw Error('BATCH_FINAL_METADATA_LIMIT')
    signal?.throwIfAborted(); return parseStrictJson(bytes)
  }, async zip() {throw Error('BATCH_FINAL_ARCHIVE_REQUEST_INVALID')}}
  await checkBatchPinsForwardFreshness(api, expectedPins, replay)
  raw?.finish(); signal?.throwIfAborted()
}

/** A separate fixed GET sequence, after Python has finished reading. No broker
 * channels, archive grant or caller-supplied positive classification is reused. */
export async function verifyBatchFinalFreshness(expected: {scanStartMs: number; sourceJobId: number; run: {id: number; attempt: 1; head: string};
  sourceArtifact: {id: number; bytes: number; sha256: string}; publicationArtifact: {id: number; bytes: number; sha256: string};
  skipped?: SkippedPublication[]; gitPublication?: {masterSha: string; headSha: string}; selectionArtifact?: {id: number; bytes: number; sha256: string};
  pins: {master: string; dev: string; source: string}}, now: number, replay?: readonly ReplayMetadataRow[], signal?: AbortSignal) {
  const raw = replay === undefined ? undefined : replayMetadataReader(replay, 'final')
  const read = coordinatorBodyReader(process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN ?? '', signal, {includeMilvusPins: true})
  let count = 0, total = 0
  let history: ReturnType<typeof historyReadBudget> | undefined
  const api: ReadonlyGitHub = {async get(path) {
    signal?.throwIfAborted()
    if (history ? !history(path) : ++count > BATCH_METADATA_READ_LIMIT) throw Error('BATCH_FINAL_METADATA_LIMIT')
    const bytes = raw ? await raw.read(path) : await read(path, 16 * 1024 * 1024, 30_000)
    total += bytes.length
    if (total > 64 * 1024 * 1024) throw Error('BATCH_FINAL_METADATA_LIMIT')
    signal?.throwIfAborted(); return parseStrictJson(bytes)
  }, async zip() {throw Error('BATCH_FINAL_ARCHIVE_REQUEST_INVALID')}}
  const pending = new Map((expected.skipped ?? []).map(item => [item.runId, item]))
  const seen = new Set<number>()
  async function recheck(row: Record<string, any>) {
    const original = pending.get(row.id)
    if (!original) return false
    const {binding} = await gitCandidate(api, row)
    if (!isDeepStrictEqual(binding, original)) throw Error('BATCH_FINAL_ARTIFACT_CHANGED')
    seen.add(row.id)
    return true
  }
  const selected = await selectBatchFetchRun(api, {skipGit: recheck, replay: replay?.[0]?.path === latestBatchFetchRunPath})
  if (seen.size !== pending.size || seen.size !== (expected.skipped?.length ?? 0)) throw Error('BATCH_FINAL_HISTORY_CHANGED')
  seen.clear()
  api.nonEnglish = recheck
  if (selected.id !== expected.run.id || selected.head_sha !== (expected.gitPublication?.headSha ?? expected.run.head) ||
    isGitRun(selected) !== Boolean(expected.gitPublication) || (expected.gitPublication && expected.gitPublication.masterSha !== expected.run.head)) throw Error('BATCH_FINAL_RUN_CHANGED')
  const facts = await retainedMetadata(api, expected.run.id), {run} = facts
  if (!sameBatchFetchRun(selected, run)) throw Error('BATCH_FINAL_RUN_CHANGED')
  const selection = batchSelectionArtifact(run, facts.jobs, facts.artifacts)
  if (Boolean(selection) !== Boolean(expected.selectionArtifact)) throw Error('BATCH_FINAL_ARTIFACT_CHANGED')
  function checkArtifact(artifact: Record<string, any>, binding: NonNullable<typeof expected.selectionArtifact>) {
    if (artifact.id !== binding.id || artifact.size_in_bytes !== binding.bytes || artifact.digest !== 'sha256:' + binding.sha256)
      throw Error('BATCH_FINAL_ARTIFACT_CHANGED')
  }
  checkArtifact(facts.artifact, expected.sourceArtifact)
  checkArtifact(expected.gitPublication ? facts.artifact : boundArtifact(facts.artifacts, run, `publication-results-fetch-${run.id}-1`), expected.publicationArtifact)
  if (selection && expected.selectionArtifact) checkArtifact(selection, expected.selectionArtifact)
  const git = expected.gitPublication && gitPublicationWindow(facts)
  const sourceJob = git?.job ?? successfulJob(facts.jobs, 'produce_guides_sources / fetch', run)
  const scan = git?.scan ?? guidesScanWindow(sourceJob)
  if (!scan || scan.start !== expected.scanStartMs || sourceJob?.id !== expected.sourceJobId) throw Error('BATCH_FINAL_SCAN_CHANGED')
  if (!scan || !Number.isSafeInteger(now) || now - scan.start > 36 * 3600_000 || scan.start - now > 5 * 60_000) throw Error('BATCH_FRESHNESS_EXPIRED')
  // The independent history scan re-reads jobs already seen during selection.
  // Bound each pass separately and keep the same cumulative byte limit and deadline.
  history = historyReadBudget()
  if (!await latestGuidesRun(api, run, scan.start) || seen.size !== pending.size) throw Error('BATCH_FINAL_HISTORY_CHANGED')
  await checkBatchPinsForwardFreshness(api, expected.pins, replay)
  raw?.finish(); signal?.throwIfAborted()
}
