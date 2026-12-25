import {randomBytes} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdtempSync, readdirSync, rmSync, writeFileSync} from 'node:fs'
import {recordBatchDecision, sampleProblems, type ProblemLocation} from './batch-decision'
import {runBatchPagePipeline} from './batch-page-pipeline'
import {fileURLToPath} from 'node:url'
import {canonicalBytes} from '../../core/updates/canonical'
import {immutable} from '../../core/updates/types'
import {createPageBlobRetainer, writeOwnedBlob, initializeEvidence, type EvidenceStore} from './evidence'
import {BatchConfigSchema, BatchNamespaceSchema, BatchRenderRequestSchema, BatchShardManifestSchema, batchDigest, batchRef, batchSha256, batchSorted, decodeBatchBlob, isIsolatedBatchCandidateOrigin, validateBatchMaterial, validateBatchWire,
  type BatchRenderRequest, type BatchBase, type BatchOrigin, type RetainedPage, type BatchBlobRef, type BatchShardManifest, type PortableToolsetSections} from './batch-collection-contract'
import {captureTrustedToolset, describeTrustedToolset, prepareTrustedLauncher, takeMeasuredBatchContent, batchContentLauncher, type BatchMeasuredChild,
  type TrustedToolsetCapture} from './toolset'
import {observeBatchDiscovery, observeBatchDiscoveryAtPins, listBatchRegistryPages, replayBatchDiscovery, readBatchDiscoveryCapture, type BatchDiscoveryCapture} from './batch-discovery'
import {BATCH_DEPENDENCY_PAGE_BYTES, buildBatchDependencyIndex} from './batch-dependency-index'
import {localMergeRewrite, orderBatchGroups} from './batch-scope'
import {closedMdxInputs, oldBranchAbsence} from './batch-history-evidence'
import {restoreEdgeMatches, stepMatches} from './batch-restore-proof'
import {copyEdgeMatches} from './batch-import-proof'
import type {BatchGitHubTestSeam} from './batch-github'
import {tocBaseAppToken} from '../toc-guides'

const toolingRoot = fileURLToPath(new URL('../../../../../../', import.meta.url))
const invalid = (): never => {throw Error('BATCH_LAUNCH_BINDING_INVALID')}
declare const contentTicketBrand: unique symbol
export type BatchContentTicket = {readonly [contentTicketBrand]: true}
interface Operation {
  active: boolean; capture: TrustedToolsetCapture; store: EvidenceStore; base: BatchBase;
  sourceRepository: string; devRepository: string; discovery: BatchDiscoveryCapture | null;
  shardAllowedPages?: ReadonlySet<string>;
  replayFixtureBytes?: Uint8Array;
  pages: Map<string, RetainedPage>; issued: Set<string>; outstanding: Set<BatchContentTicket>
}
type MaterialPhase = 'discovery-retention' | 'launcher' | 'allocation' | 'worker' | 'page-retention' | 'shard-import' | 'projection' | 'closure'
type ProgressPhase = MaterialPhase | 'launch-authentication' | 'render-worker' | 'capture' | 'discovery' | 'qualification' | 'candidate'
interface OperationMeasurement {
  observation: 'observed' | 'replay'
  started: number
  totalPages: number | null
  pages: {pageId: string; elapsedMs: number; responseBytes: number; materialBytes: number; authenticationMs?: number}[]
  materialFailure?: {phase: MaterialPhase; pageId: string | null; completedPages: number; phaseElapsedMs: number}
}
const operationMeasurements = new WeakMap<EvidenceStore, OperationMeasurement>()
const progressWrites = new WeakMap<EvidenceStore, Promise<void>>()
const PROGRESS_ECHO_PHASES = new Set<ProgressPhase>(['capture', 'discovery', 'launcher', 'shard-import', 'closure', 'qualification', 'candidate'])
function emitBatchProgressLine(observation: 'observed' | 'replay', line: string) {
  if (observation !== 'observed') return
  try { process.stderr.write(`[batch-progress] ${line}\n`) } catch { /* best-effort operator telemetry */ }
}
// An interrupted sampler cannot produce terminal measurements. Keep a small
// last-known snapshot in a separate owned journal that never grants authority.
async function checkpointBatchProgress(store: EvidenceStore, phase: ProgressPhase, pageId: string | null = null, authenticationMs?: number) {
  const measurement = operationMeasurements.get(store)
  if (!measurement) return
  const {observation, started, pages, totalPages} = measurement
  const elapsedMs = Math.ceil(performance.now() - started)
  if (PROGRESS_ECHO_PHASES.has(phase)) {
    emitBatchProgressLine(observation,
      `phase=${phase} elapsed=${(elapsedMs / 1000).toFixed(1)}s done=${pages.length} total=${totalPages ?? 'pending'}`)
  }
  try {
    const bytes = canonicalBytes({kind: 'guides-batch-progress-v1', observation, phase, pageId, totalPages,
      elapsedMs, pages, ...(authenticationMs === undefined ? {} : {authenticationMs})})
    if (bytes.length > 65536) return
    // Freeze the snapshot at the notification. Different children may report
    // concurrently, but the owned journal has exactly one writer at a time.
    const previous = progressWrites.get(store) ?? Promise.resolve()
    const write = previous.then(() => store.writeJournal('progress.json', bytes))
    progressWrites.set(store, write.catch(() => {}))
    await write
  } catch {
    // Preserve the last complete atomic snapshot on a deadline or I/O failure.
    // Allocation, collection and final admission retain their own checks.
  }
}
// Only the active private finalizer can create this state; public records and
// retained descriptors never restore it or authorize completion.
const completionValidity = new WeakMap<EvidenceStore, {deadline: number; scanStartMs: number; origin: BatchOrigin}>()
function assertCompletionValidity(store: EvidenceStore) {
  currentBatchLifetime()?.check()
  const validity = completionValidity.get(store)
  if (!validity) invalid()
  const now = collectionClock(validity.origin)
  if (performance.now() >= validity.deadline || now - validity.scanStartMs > 36 * 3600_000 || validity.scanStartMs - now > 5 * 60_000) throw Error('BATCH_FRESHNESS_EXPIRED')
}

interface Launch {operation: Operation; request: BatchRenderRequest; state: 'issued' | 'running' | 'settled'; authenticationMs?: number}
export type BatchContentPair = readonly [BatchContentTicket, BatchContentTicket]
const observedPairs = new WeakMap<BatchContentPair, Operation>()
const pairOnly = new WeakSet<BatchContentTicket>()
const observedLaunches = new WeakMap<object, Launch>(), replayLaunches = new WeakMap<object, Launch>()
function issueContent(operation: Operation, pageId: string) {
  const allowed = operation.discovery
    ? readBatchDiscoveryCapture(operation.discovery).report.pages.some(p => p.pageId === pageId)
    : Boolean(operation.shardAllowedPages?.has(pageId))
  if (!operation.active || operation.issued.has(pageId) || !allowed) invalid()
  const request = immutable(BatchRenderRequestSchema.parse({kind: 'guides-batch-render-v1', origin: operation.base.origin, session: operation.base.session,
    pageId, pins: operation.base.pins, sourceRepository: operation.sourceRepository, devRepository: operation.devRepository}))
  const ticket = Object.freeze({}) as BatchContentTicket
  ;(operation.base.origin.kind === 'observed' ? observedLaunches : replayLaunches).set(ticket, {operation, request, state: 'issued'})
  operation.issued.add(pageId); operation.outstanding.add(ticket); return ticket
}
function issueObservedContentPair(operation: Operation, first: string, second: string): BatchContentPair {
  if (operation.base.origin.kind !== 'observed' || first === second) return invalid()
  const tickets = Object.freeze([issueContent(operation, first), issueContent(operation, second)] as const)
  for (const ticket of tickets) pairOnly.add(ticket)
  observedPairs.set(tickets, operation)
  return tickets
}
function checkedContent(ticket: BatchContentTicket, capture: TrustedToolsetCapture, store: EvidenceStore, kind: BatchOrigin['kind']) {
  const launch = (kind === 'observed' ? observedLaunches : replayLaunches).get(ticket)
  if (!launch || !launch.operation.active || launch.operation.capture !== capture || launch.operation.store !== store || launch.state !== 'issued') return invalid()
  return launch
}
function claimContent(launch: Launch) {
  const {store} = launch.operation
  launch.state = 'running'
  // These private notifications can record timings for this page only. They
  // never alter the ticket state, the authenticated material or any receipt.
  return {
    request: launch.request,
    authenticating: () => checkpointBatchProgress(store, 'launch-authentication', launch.request.pageId),
    renderWorkerStarted: (authenticationMs: number) => {
      launch.authenticationMs = authenticationMs
      return checkpointBatchProgress(store, 'render-worker', launch.request.pageId, authenticationMs)
    },
  }
}
/** Bind one claim to one issuance. A pair cannot be split, copied, rebuilt or replayed. */
export function consumeBatchContentLaunch(ticket: BatchContentTicket, capture: TrustedToolsetCapture, store: EvidenceStore, kind: BatchOrigin['kind']) {
  if (pairOnly.has(ticket)) return invalid()
  return claimContent(checkedContent(ticket, capture, store, kind))
}
export function consumeObservedContentPair(pair: BatchContentPair, capture: TrustedToolsetCapture, store: EvidenceStore) {
  const operation = observedPairs.get(pair)
  if (!operation || !operation.active || operation.capture !== capture || operation.store !== store) return invalid()
  const first = checkedContent(pair[0], capture, store, 'observed'), second = checkedContent(pair[1], capture, store, 'observed')
  if (first.operation !== operation || second.operation !== operation || first.request.pageId === second.request.pageId) return invalid()
  observedPairs.delete(pair)
  return [claimContent(first), claimContent(second)] as const
}
export function replayBatchContentData(ticket: BatchContentTicket, capture: TrustedToolsetCapture, store: EvidenceStore): Uint8Array | undefined {
  const launch = replayLaunches.get(ticket)
  if (!launch || !launch.operation.active || launch.operation.capture !== capture || launch.operation.store !== store || launch.state !== 'running') invalid()
  return launch.operation.replayFixtureBytes && Uint8Array.from(launch.operation.replayFixtureBytes)
}
/** Retain only bytes delivered by the exact successfully settled child; the whole wire is never a CAS blob. */
async function retainPage(operation: Operation, ticket: BatchContentTicket, child: BatchMeasuredChild, retainBlob: ReturnType<typeof createPageBlobRetainer>) {
  const launch = (operation.base.origin.kind === 'observed' ? observedLaunches : replayLaunches).get(ticket)
  if (!launch || launch.operation !== operation || launch.state !== 'running' || !operation.active) invalid()
  batchCasCategory(operation.store, 'page')
  const receipt = takeMeasuredBatchContent(child, ticket, operation.capture, operation.store)
  const requestBytes = canonicalBytes(launch.request)
  if (requestBytes.length !== receipt.requestBytes || batchSha256(requestBytes) !== receipt.requestSha256) invalid()
  const wire = child.value
  const checked = validateBatchWire(wire, launch.request)
  // No response-supplied filesystem path is opened. Existing deduplicated CAS bytes are re-read too.
  await retainBlob.retainPage(wire.blobs, payload => decodeBatchBlob(payload.ref, payload.base64),
    () => { if (!operation.active) invalid() })
  const materialBytes = canonicalBytes(checked.header), materialRef = await writeOwnedBlob(operation.store, materialBytes)
  if (!operation.active) invalid()
  const reread = await operation.store.readBlob(materialRef)
  if (!operation.active || !Buffer.from(reread).equals(Buffer.from(materialBytes))) invalid()
  const retained: RetainedPage = immutable({pageId: launch.request.pageId, ...receipt, materialRef, materialDigest: batchDigest('material', checked.header)})
  if (operation.pages.has(retained.pageId)) invalid()
  operation.pages.set(retained.pageId, retained); launch.state = 'settled'; operation.outstanding.delete(ticket)
  return {retained, checked, authenticationMs: launch.authenticationMs, blobRefs: [...wire.blobs.map(b => b.ref), materialRef]}
}

/** Unexported constructors keep replay captures in a separate nominal family. */
function observedOperation(input: Omit<Operation, 'base' | 'active' | 'pages' | 'issued' | 'outstanding' | 'discovery'> & {discovery: BatchDiscoveryCapture}, candidateRequested = false, fixedSession?: string): Operation {
  const discovery = readBatchDiscoveryCapture(input.discovery)
  if (discovery.origin.kind !== 'observed') invalid()
  // Candidate intent comes from the coordinator entry, not discovery or public input.
  return operation(input, candidateRequested ? {kind: 'observed', purpose: 'isolated-candidate'} : {kind: 'observed'}, fixedSession)
}
function replayOperation(input: Omit<Operation, 'base' | 'active' | 'pages' | 'issued' | 'outstanding' | 'discovery'> & {discovery: BatchDiscoveryCapture}): Operation {
  const discovery = readBatchDiscoveryCapture(input.discovery)
  if (discovery.origin.kind !== 'replay') invalid()
  return operation(input, discovery.origin)
}
function operation(input: Omit<Operation, 'base' | 'active' | 'pages' | 'issued' | 'outstanding' | 'discovery'> & {discovery: BatchDiscoveryCapture}, origin: BatchOrigin, fixedSession?: string): Operation {
  const discovery = readBatchDiscoveryCapture(input.discovery), provenance = describeTrustedToolset(input.capture)
  const session = fixedSession ?? randomBytes(32).toString('hex')
  if (!/^[a-f0-9]{64}$/.test(session)) invalid()
  return {...input, active: true, pages: new Map(), issued: new Set(), outstanding: new Set(),
    base: immutable({origin: structuredClone(origin), session,
      pins: {...discovery.report.pins, trustedTools: provenance.commit, toolsetSha256: input.capture.toolsetSha256}})}
}

import {parseStrictJson, compareUtf8} from '../../core/updates/canonical'
import {collectExplicitAnchors, collectHeadings, collectReferences} from '../../core/links'
import {analyzeAnchorRelations} from '../../core/updates/anchors'
import {confirmedAdoptionDependencies, computeUpdateUnits} from '../../core/updates/units'
import {validateCloudSnapshotRecord} from '../../../cloud-docs/core/handoff/source-state'
import {validateActiveState, validateSharedSnapshotRecord} from '../../core/handoff/source-state'
import {parseLock} from '../../core/lock'
import {guidesNextOutputPaths, validateGuidesPage, validateGuidesSource, guidesVariantNames} from './guides-batch-registry'
import {resolveManualPublication} from '../../../manuals/registry'
import {BatchDiagnosticsSchema, BatchManualSchema, BatchRawTreeSchema, BatchImagesSchema, BatchPageMaterialHeaderSchema, BatchClosureSchema, BatchMaterialsSchema,
  BatchDiscoveryCommitmentSchema, BatchEdgeSchema, BatchAtLockProofSchema, BatchCopyProofSchema, BatchRestoreProofSchema, BatchAdoptionCommitmentSchema, BatchEffectiveNamespaceSchema, BatchDispositionsSchema, BatchObligationSchema, BatchIntervalsSchema, parseBatchCanonical, type BatchMaterialWire, type BatchPageMaterialHeader, type BatchProjection, type BatchEdge, type BatchAtLockProof, type BatchRestoreProof, type BatchCopyProof} from './batch-collection-contract'
import type {BatchDiscoveryReport, BatchDependencyClue} from '../../core/updates/batch-discovery'
import type {AdoptionDependency, AnchorRelation, HeadingObservation, ReferenceObservation} from '../../core/updates/types'

const sorted = (values: Iterable<string>) => [...new Set(values)].sort(compareUtf8)
const same = (a: unknown, b: unknown) => Buffer.from(canonicalBytes(a)).equals(Buffer.from(canonicalBytes(b)))
const utf8 = (b: Uint8Array) => new TextDecoder('utf8', {fatal: true}).decode(b)
const blobOid = (b: Uint8Array) => createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
import {createHash} from 'node:crypto'
type Role = 'current' | 'oldNext' | 'target'
interface CompactManual {manual: string; path: string; ref: BatchBlobRef; headings: readonly HeadingObservation[]; explicitAnchors?: readonly string[]; references: readonly ReferenceObservation[]}
const POST_PREPROCESS_RENDER_ERRORS = new Set([
  'PRODUCT_NAME_FOUND',
  'ANCHOR_NOT_FOUND',
  'LINK_UNRESOLVED',
  'LINK_UNKNOWN_FORM',
  'TABS_REQUIRED_MISSING',
  'TABS_UNKNOWN_LANGUAGE',
  'IMAGE_FETCH_FAILED',
])
const COLLATERAL_RENDER_ERRORS = new Set([...POST_PREPROCESS_RENDER_ERRORS, 'TRANSFORM_TARGET_NOT_FOUND'])
// Shared-docs reads Variables.json exclusively from zdoc (shared-docs/guides/Variables.json),
// never from upstream milvus-docs (site/en/Variables.json, which is also ignored by Milvus discovery).
// Upstream root scripts, manifests, and editor/agent config directories are never consumed by page builds.
const nonConsumableRepoPath = (path: string) =>
  path.startsWith('.github/') || path.startsWith('.skills/') || path.startsWith('.agents/') ||
  path.startsWith('.claude/') || path.startsWith('.codex/') || path.startsWith('.opencode/') ||
  path.startsWith('scripts/') ||
  path.startsWith('site/zh-CN/') || path.startsWith('site/en/menuStructure/') ||
  path === 'site/en/Variables.json' ||
  ['.gitignore', 'AGENTS.md', 'CONTRIBUTING.md', 'LICENSE', 'README.md',
    'check-link.js', 'package.json', 'package-lock.json', 'replace-image-paths.js', 'replace-paths.sh', 'version.json'].includes(path)

export interface BatchCompactPage {
  header: BatchPageMaterialHeader; materialDigest: string; sourceFile: string; consumedPaths: string[];
  rawTrees: {commit: string; entries: {path: string; sha256: string; bytes: number}[]}[];
  observations: {role: Role; commit: string; manuals: CompactManual[]}[];
  ownershipReasons: string[]; promotionAnchors: AnchorRelation[]; history: {oid: string; parents: string[]}[]; reasons: string[];
  problemLocations?: ProblemLocation[]
  collateralReasons?: string[];
  targetRendered?: boolean;
  existing: {manual: string; path: string; route: string | null; ref: BatchBlobRef; headings: string[]; references: ReferenceObservation[]}[];
  sourceSnapshots: {commit: string; consumed: {path: string; oid: string; ref: BatchBlobRef}[]}[];
  absenceJoins?: string[]
  historyWarnings?: {commit: string; code: string}[]
  deferredHistory: {commit: string; reasons: string[]; preOldNext?: boolean}[]
  registryIds: string[]
}
function existingOutput(bytes: Uint8Array, manual: string, path: string, ref: BatchBlobRef) {
  const text = utf8(bytes), slugs = [...text.matchAll(/^slug:\s*([^\r\n]+)\s*$/gm)]
  const route = slugs.length === 1 ? slugs[0][1].trim().replace(/^['"]|['"]$/g, '').replace(/^\//, '') : null
  const lines = text.split(/\r\n|\r|\n/)
  // Explicit post-transform IDs and HTML anchor/disclosure IDs (<a id="...">, <details id="...">)
  // are valid effective fragment targets in published Cloud MDX.
  const headings = [
    ...collectHeadings(text.replace(/\\?\{#[^\s{}]+\}[ \t]*$/gm, m => ' '.repeat(m.length)))
      .filter(h => h.level !== 1).map(h => /\\?\{#([^\s{}]+)\}[ \t]*$/.exec(lines[h.line - 1])?.[1] ?? h.cloud),
    ...collectExplicitAnchors(text).map(a => a.id),
  ]
  return {manual, path, route, ref, headings, references: collectReferences(text).links}
}
/** Shared projection is data only. Production calls it only after actual child settlement and CAS re-read. */
function compactMaterial(read: (ref: BatchBlobRef) => Buffer, checked: ReturnType<typeof validateBatchMaterial>, verifiedOutputs?: BatchCompactPage['existing']): BatchCompactPage {
  const {header, config, projection, namespace, trees, inventories, inventoriesByRef, history: historyBody} = checked
  const body = <T>(ref: BatchBlobRef, schema: import('zod').z.ZodType<T>) => parseBatchCanonical(read(ref), schema)
  const reasons = new Set<string>(), collateralReasons = new Set<string>(), ownershipReasons = new Set<string>(), add = (v: string) => reasons.add(v)
  const configBytes = new Map(config.files.map(file => {
    const bytes = read(file.ref)
    if (blobOid(bytes) !== file.oid) throw Error('BATCH_CONFIG_OID_INVALID')
    return [file.path, bytes]
  }))
  const pagePrefix = `shared-docs/guides/pages/${header.pageId}/`
  const localTransformUsesFragment = [...configBytes.entries()].some(([path, bytes]) =>
    path.startsWith(pagePrefix) && !path.endsWith('/page.yaml') && !path.endsWith('/lock.yaml') &&
    utf8(bytes).includes('{{fragments/'))
  const sourceYaml = configBytes.get('shared-docs/guides/source.yaml')
  if (!sourceYaml) invalid()
  validateGuidesSource(utf8(sourceYaml))
  const destinations = new Set<string>()
  for (const p of config.registry) {
    const prefix = `shared-docs/guides/pages/${p.pageId}/`, pageYaml = configBytes.get(prefix + 'page.yaml'), lockYaml = configBytes.get(prefix + 'lock.yaml')
    if (!pageYaml || !lockYaml) invalid()
    const parsed = validateGuidesPage(p.pageId, utf8(pageYaml), destinations), lock = parseLock(utf8(lockYaml))
    if ('errors' in lock || parsed.sourceFile !== p.sourceFile || !same(batchSorted(parsed.publish, t => t.manual), p.targets) || lock.lock.current !== p.current || lock.lock.next !== p.oldNext) invalid()
    if (p.pageId === header.pageId && guidesVariantNames.some(name => configBytes.has(prefix + name))) add('ADOPTED_VARIANT_UNSUPPORTED')
  }
  const expected = config.registry.find(p => p.pageId === header.pageId)
  if (!expected || expected.sourceFile !== config.sourceFile || !same(expected.targets, header.targets) || expected.current !== header.current || expected.oldNext !== header.oldNext) invalid()
  const lock = parseLock(utf8(read(header.lockRef)))
  if ('errors' in lock || lock.lock.current !== header.current || lock.lock.next !== header.oldNext ||
      !same(header.lockRef, config.files.find(f => f.path === `shared-docs/guides/pages/${header.pageId}/lock.yaml`)?.ref)) invalid()
  const diagnostics = body(header.diagnosticsRef, BatchDiagnosticsSchema)
  const samples = new Map<string, ProblemLocation>()
  sampleProblems(samples, [...diagnostics.errors, ...diagnostics.rawErrors], header.diagnosticsRef, header.current, header.base.pins.source)
  const targetMissing = !!historyBody.inventoryProofRef && !!historyBody.commitProofRef &&
    inventories[2].absentPaths.includes(config.sourceFile) && !inventories[2].oidOf(config.sourceFile) &&
    !trees[2].entries.length && projection.observations[2].outputStatus === 'error' &&
    diagnostics.errors.some(e => e.code === 'CONFIG_SOURCE_NOT_FOUND')
  const endpointCollateralRender = !localTransformUsesFragment && !diagnostics.rawErrors.length && !diagnostics.reasons.length &&
    diagnostics.errors.length > 0 && diagnostics.errors.every(error =>
      COLLATERAL_RENDER_ERRORS.has(error.code) || targetMissing && error.code === 'CONFIG_SOURCE_NOT_FOUND') &&
    projection.observations.every((o, i) => (trees[i].entries.some(entry => entry.path === config.sourceFile) || i === 2 && targetMissing) &&
      o.dependencies.every(d => d.state === 'resolved') &&
      (o.outputStatus === 'observed' || o.outputStatus === 'error' && o.imageStatus === 'unavailable' &&
        o.manuals.length === header.targets.length && header.targets.every(target => {
          const m = o.manuals.find(entry => entry.manual === target.manual && entry.path === target.path)
          if (!m) return false
          const leaf = body(m.ref, BatchManualSchema)
          return leaf.output === null && leaf.markdown === '' && !leaf.headings.length && !leaf.references.length
        })))
  const endpointHasImageFetchFailed = endpointCollateralRender && diagnostics.errors.some(error => error.code === 'IMAGE_FETCH_FAILED')
  if (endpointCollateralRender) {
    for (const error of diagnostics.errors) collateralReasons.add(error.code)
  } else {
    for (const error of [...diagnostics.errors, ...diagnostics.rawErrors]) add(error.code)
    for (const reason of diagnostics.reasons) add(reason)
  }
  const history = historyBody.commits, commits = new Map(history.map(c => [c.oid, c.parents]))
  const ancestor = (from: string, to: string) => {
    const pending = [to], seen = new Set<string>()
    while (pending.length) {
      const oid = pending.pop()!; if (oid === from && commits.has(oid)) return true
      if (seen.has(oid)) continue; seen.add(oid)
      const parents = commits.get(oid); if (!parents) return false
      pending.push(...parents)
    }
    return false
  }
  if (!ancestor(header.current, header.oldNext) || !ancestor(header.oldNext, header.base.pins.source)) add('SOURCE_HISTORY_UNPROVEN')
  const observations = projection.observations.map((o, i) => {
    if (o.outputStatus !== 'observed' || o.imageStatus !== 'observed' || o.dependencies.some(d => d.state !== 'resolved')) {
      if (endpointCollateralRender && o.dependencies.every(d => d.state === 'resolved')) collateralReasons.add('CONTENT_OBSERVATION_INCOMPLETE')
      else add('CONTENT_OBSERVATION_INCOMPLETE')
    }
    if (o.manuals.length !== header.targets.length || header.targets.some(t => o.manuals.filter(m => m.manual === t.manual && m.path === t.path).length !== 1)) add('MANUAL_COVERAGE_INCOMPLETE')
    const union = sorted(trees.flatMap(tree => tree.entries.map(e => e.path)))
    for (const path of union) if (!inventories[i].oidOf(path) && !inventories[i].absentPaths.includes(path)) add('SOURCE_ABSENCE_UNPROVEN')
    if (!trees[i].entries.some(e => e.path === config.sourceFile)) {
      if (endpointCollateralRender && targetMissing && i === 2) collateralReasons.add('SOURCE_ROOT_ABSENT')
      else add('SOURCE_ROOT_ABSENT')
    }
    for (const dependency of o.dependencies.filter(d => d.kind === 'fragment')) {
      const entry = trees[i].entries.find(e => e.path === dependency.identity)
      if (!entry || entry.ref.sha256 !== dependency.sha256) add('CONSUMED_FRAGMENT_UNAVAILABLE')
    }
    return {role: o.role, commit: o.commit, manuals: o.manuals.map(m => {
      const material = body(m.ref, BatchManualSchema)
      if (material.output === null) {
        if (endpointCollateralRender && o.outputStatus === 'error') collateralReasons.add('MANUAL_RENDER_UNAVAILABLE')
        else add('MANUAL_RENDER_UNAVAILABLE')
      }
      if (material.output !== null && !new RegExp('^slug: [\"\']?/' + header.pageId + '[\"\']?$','m').test(material.output)) add('MANUAL_ROUTE_UNAVAILABLE')
      const explicitAnchors = material.output === null ? [] : collectExplicitAnchors(material.output).map(a => a.id)
      return {manual: m.manual, path: m.path, ref: m.ref, headings: material.headings, explicitAnchors, references: material.references}
    })}
  })
  const manualObservation = (m: CompactManual) => ({manual: m.manual, path: m.path, markdown: '', headings: m.headings, references: m.references})
  const recomputeAnchors = (from: number) => projection.observations[from].outputStatus !== 'observed' || projection.observations[2].outputStatus !== 'observed' ? [] : batchSorted(observations[from].manuals, m => JSON.stringify([m.manual, m.path])).flatMap(before => {
    const after = observations[2].manuals.find(m => m.manual === before.manual && m.path === before.path)
    return after ? analyzeAnchorRelations({axis: from === 0 ? 'current-to-candidate-next' : 'old-next-to-target', before: manualObservation(before), after: manualObservation(after)}) : []
  })
  if (!same(recomputeAnchors(0), projection.promotionAnchors) || !same(recomputeAnchors(1), projection.sourceAnchors)) add('ADOPTION_PROJECTION_INVALID')
  for (const group of checked.images) for (const image of group.images) {
    if (endpointHasImageFetchFailed && image.origin.kind === 'external' && !image.ref && !image.observed) continue
    if (!image.ref || !image.observed || image.ref.sha256 !== image.observed.sha256) add('REQUIRED_IMAGE_UNAVAILABLE')
  }
  const active = validateActiveState(parseStrictJson(read(namespace.activeRef)))
  // Original producer snapshots retain ordinary JSON numbers and formatting.
  // Their raw digest/OID is checked separately from new canonical batch records.
  const snapshot = JSON.parse(utf8(read(namespace.snapshotRef)), (_key, value) => {
    if (typeof value === 'number' && !Number.isFinite(value)) throw Error('PUBLISHED_SNAPSHOT_INVALID')
    return value
  }) as Record<string, any>
  if (snapshot.schema_version !== 3 || snapshot.build_env !== 'uat' || snapshot.manual !== 'guides' || snapshot.source_branch !== 'dev' || !Array.isArray(snapshot.records) || !Array.isArray(snapshot.targets_built)) invalid()
  const namespaceIsGitToc = namespace.controlPlaneSource === 'git-toc'
  const snapshotIsGitToc = snapshot.control_plane_source === 'git-toc'
  if (namespaceIsGitToc !== snapshotIsGitToc) invalid()
  if (namespaceIsGitToc && snapshot.base_app_token !== tocBaseAppToken('en')) invalid()
  const ids = new Set<string>(), records: Record<string, any>[] = []
  const outputOwners = new Map<string, Set<string>>()
  for (const record of snapshot.records) {
    if (typeof record.record_id !== 'string' || ids.has(record.record_id)) invalid()
    ids.add(record.record_id)
    if (record.source_kind === 'cloud-page') {
      if (record.shared_page !== undefined ||
          (typeof record.doc_link === 'string' && record.doc_link.startsWith('https://github.com/zilliztech/zdoc/tree/master/shared-docs/'))) invalid()
      validateCloudSnapshotRecord(record)
    } else if (record.source_kind !== undefined) {
      validateSharedSnapshotRecord(record)
    }
    if (record.release_channel === 'current') for (const path of record.output_paths ?? []) {
      const owners = outputOwners.get(path) ?? new Set<string>(); owners.add(record.record_id); outputOwners.set(path, owners)
    }
    if (record.source_kind === 'shared-page' && record.shared_page?.group === 'guides' && record.shared_page.page === header.pageId) records.push(record)
  }
  const activeRow = active.pages.find(p => p.page === header.pageId), row = records.length === 1 ? records[0] : undefined
  if (!activeRow) ownershipReasons.add('INACTIVE_NECESSARY_PAGE')
  const nextOutputs = row && guidesNextOutputPaths(header.pageId, activeRow?.record, header.targets, {
    release_channel: row.release_channel, record_id: row.record_id, slug: row.slug,
    output_paths: row.output_paths, publish_targets: row.publish_targets,
  }, snapshot.targets_built, snapshot.records)
  if (nextOutputs?.every((path, index) => namespace.outputs.some(o => o.path === path && o.manual === header.targets[index].manual))) {
    ownershipReasons.add('UNPUBLISHED_NECESSARY_PAGE')
  } else {
    if (!row || row.release_channel !== 'current' || row.record_id !== activeRow?.record || row.slug !== header.pageId) ownershipReasons.add('PUBLISHED_RECORD_MISMATCH')
    if (row) {
      if (row.output_paths.length !== header.targets.length || row.publish_targets.length !== header.targets.length) ownershipReasons.add('PUBLISHED_RECORD_MISMATCH')
      for (const target of header.targets) {
        const publication = resolveManualPublication(target.manual, 'en').publication, stem = publication.contentRoot + '/' + target.path
        const paths = row.output_paths.filter((path: string) => path === stem + '.md' || path === stem + '.mdx')
        if (paths.length !== 1 || outputOwners.get(paths[0])?.size !== 1 || !namespace.outputs.some(o => o.path === paths[0] && o.manual === target.manual) ||
            !row.publish_targets.map((t: string) => t.toLowerCase()).includes(publication.generatorTarget) || !snapshot.targets_built.includes(publication.generatorTarget)) ownershipReasons.add('PUBLISHED_OUTPUT_OWNERSHIP_INVALID')
      }
    }
  }
  const existing = verifiedOutputs ?? namespace.outputs.map(o => {
    const bytes = read(o.ref)
    if (blobOid(bytes) !== o.oid) invalid()
    return existingOutput(bytes, o.manual, o.path, o.ref)
  })
  const rawTrees = trees.map((tree, i) => ({commit: tree.commit, entries: tree.entries.filter(e => e.path === config.sourceFile ||
    projection.observations[i].dependencies.some(d => d.kind === 'fragment' && d.identity === e.path)).map(e => ({path: e.path, sha256: e.ref.sha256, bytes: e.ref.bytes}))}))
  const sourceSnapshots = [...new Map(trees.map(t => [t.commit, {commit: t.commit, consumed: t.entries}])).values()]
  const rawByCommit = new Map<string, readonly {path: string; oid: string}[]>(trees.map(t => [t.commit, t.entries.map(e => ({path: e.path, oid: e.oid}))]))
  const intervalEntries = historyBody.interval.map(o => {
    const tree = body(o.rawRef, BatchRawTreeSchema)
    rawByCommit.set(o.commit, tree.entries.map(e => ({path: e.path, oid: e.oid})))
    return {o, tree}
  })
  const allTrees = [...trees], allInventories = [...inventories]
  const deferredHistory: BatchCompactPage['deferredHistory'] = []
  const diagnosticsForEndpoints = diagnostics
  const historyWarnings: NonNullable<BatchCompactPage['historyWarnings']> = []
  const missing = new Set(intervalEntries.filter(({o}) => o.inputProof?.kind === 'absent-root-v1').map(({o}) => o.commit))
  const oldBranch = missing.size > 0 && oldBranchAbsence(commits, header.oldNext,
    new Map([...rawByCommit].map(([commit, entries]) => [commit, entries.find(e => e.path === config.sourceFile)?.oid])), missing)
  const absenceJoins = oldBranch ? history.filter(c => c.parents.some(p => missing.has(p)) &&
    !missing.has(c.oid) && !ancestor(c.oid, header.oldNext)).map(c => c.oid) : []
  for (const {o, tree} of intervalEntries) {
    const inventory = inventoriesByRef.get(o.inventoryRef.sha256)!, diagnostics = body(o.diagnosticsRef, BatchDiagnosticsSchema)
    allTrees.push(tree); allInventories.push(inventory); sourceSnapshots.push({commit: o.commit, consumed: tree.entries})
    const errors = [...diagnostics.errors, ...diagnostics.rawErrors]
    // Only known page-local render/transform failures with an authenticated raw root can be isolated.
    const nativePlaceholder = o.outputStatus === 'error' && o.imageStatus === 'unavailable' && o.manuals.length === header.targets.length && header.targets.every(target => {
      const m = o.manuals.find(m => m.manual === target.manual && m.path === target.path)
      if (!m) return false
      const leaf = body(m.ref, BatchManualSchema)
      return leaf.output === null && leaf.markdown === '' && !leaf.headings.length && !leaf.references.length
    })
    const intervalImages = body(o.imagesRef, BatchImagesSchema)
    const emptyImages = intervalImages.every(group => !group.images.length)
    if (o.inputProof) {
      const absent = o.inputProof.kind === 'absent-root-v1'
      const code = absent ? 'CONFIG_SOURCE_NOT_FOUND' : 'ADAPT_MDX_INVALID'
      if (!historyBody.commitProofRef || !historyBody.inventoryProofRef || o.historicalView || o.equivalentTo ||
          !nativePlaceholder || !emptyImages || o.sourceFile !== config.sourceFile ||
          diagnostics.rawErrors.length || diagnostics.reasons.length || !diagnostics.errors.length ||
          diagnostics.errors.some(e => e.code !== code) || (absent && o.inputProof.reads.length) ||
          !tree.entries.every(e => o.inputProof!.reads.some(r => same(e, r))))
        throw Error('BATCH_HISTORY_INPUT_INVALID')
      if (absent) {
        if (tree.entries.length || o.dependencies.length || !inventory.absentPaths.includes(config.sourceFile) ||
            inventory.oidOf(config.sourceFile)) throw Error('BATCH_HISTORY_INPUT_INVALID')
        // Deletion and restoration remain distinct obligations. Only an
        // authenticated earlier fork can be cleared by the incident edges.
        deferredHistory.push({commit: o.commit, reasons: [code, 'INTERMEDIATE_OBSERVATION_INCOMPLETE'], preOldNext: oldBranch})
        sampleProblems(samples, errors, o.diagnosticsRef, header.current, header.base.pins.source, o.commit)
        continue
      } else {
        const variables = configBytes.get('config/guides/en/Variables.json') ?? configBytes.get('shared-docs/guides/Variables.json')
        if (!closedMdxInputs(config.sourceFile, tree.entries, o.dependencies,
            path => utf8(read(tree.entries.find(e => e.path === path)!.ref)), variables,
            [...configBytes].filter(([path]) => path.startsWith(pagePrefix)).map(([, data]) => utf8(data))))
          throw Error('BATCH_HISTORY_INPUT_INVALID')
        if (trees.every(t => t.entries.some(e => e.path === config.sourceFile)) &&
            !diagnosticsForEndpoints.errors.some(e => e.code === code) &&
            !diagnosticsForEndpoints.rawErrors.length && !diagnosticsForEndpoints.reasons.length &&
            projection.observations.every(endpoint => endpoint.dependencies.every(d => d.state === 'resolved'))) {
          historyWarnings.push({commit: o.commit, code})
          continue
        }
      }
    }
    const hasImageFetchFailed = diagnostics.errors.some(e => e.code === 'IMAGE_FETCH_FAILED')
    const collateralImagesValid = emptyImages || hasImageFetchFailed && intervalImages.every(group => group.images.every(image =>
      image.origin.kind === 'external' && !image.ref && !image.observed ||
      !!image.ref && !!image.observed && image.ref.sha256 === image.observed.sha256 && image.ref.bytes === image.observed.bytes && image.ref.sha256 === image.emitted.sha256))
    const collateralInterval = o.sourceFile === config.sourceFile && tree.entries.some(entry => entry.path === config.sourceFile) &&
      !diagnostics.rawErrors.length && !diagnostics.reasons.length && diagnostics.errors.length > 0 &&
      diagnostics.errors.every(e => COLLATERAL_RENDER_ERRORS.has(e.code)) &&
      o.dependencies.every(d => d.state === 'resolved') &&
      (nativePlaceholder && emptyImages || hasImageFetchFailed && collateralImagesValid && (nativePlaceholder || o.outputStatus === 'observed'))
    const preOldNext = collateralInterval && !ancestor(header.oldNext, o.commit)
    if (!preOldNext && errors.length) sampleProblems(samples, errors, o.diagnosticsRef, header.current, header.base.pins.source, o.commit)
    if (collateralInterval) {
      const firstParent = commits.get(o.commit)?.[0]
      const sameRawAsFirstParent = !localTransformUsesFragment && !!firstParent && rawByCommit.has(firstParent) &&
        same(rawByCommit.get(firstParent), tree.entries.map(e => ({path: e.path, oid: e.oid})))
      if (preOldNext) {
        // A pre-oldNext or off-oldNext side-branch commit (e.g. a branch rooted before
        // oldNext and merged later) only holds this page if an authenticated ledger edge
        // incident to it could actually touch this page's source or a fragment.
        deferredHistory.push({commit: o.commit, reasons: sorted(['INTERMEDIATE_OBSERVATION_INCOMPLETE', ...diagnostics.errors.map(e => e.code)]), preOldNext: true})
      } else if (sameRawAsFirstParent) {
        collateralReasons.add('INTERMEDIATE_OBSERVATION_INCOMPLETE')
        for (const e of diagnostics.errors) collateralReasons.add(e.code)
      } else {
        deferredHistory.push({commit: o.commit, reasons: sorted(['INTERMEDIATE_OBSERVATION_INCOMPLETE', ...diagnostics.errors.map(e => e.code)])})
      }
      continue
    }
    if (o.sourceFile !== config.sourceFile || o.outputStatus !== 'observed' || o.imageStatus !== 'observed' || o.dependencies.some(d => d.state !== 'resolved') ||
        o.manuals.length !== header.targets.length || header.targets.some(t => o.manuals.filter(m => m.manual === t.manual && m.path === t.path).length !== 1)) add('INTERMEDIATE_OBSERVATION_INCOMPLETE')
    for (const error of errors) add(error.code)
    for (const group of intervalImages) for (const image of group.images) if (!image.ref || !image.observed || image.ref.sha256 !== image.observed.sha256 || image.ref.bytes !== image.observed.bytes || image.ref.sha256 !== image.emitted.sha256) add('REQUIRED_IMAGE_UNAVAILABLE')
  }
  const inventoriesByCommit = new Map<string, (typeof allInventories)[number]>()
  for (const inventory of allInventories) {
    const prior = inventoriesByCommit.get(inventory.commit)
    if (prior && (prior.entriesDigest !== inventory.entriesDigest || prior.treeOid !== inventory.treeOid)) add('SOURCE_SAME_SHA_BYTES_MISMATCH')
    inventoriesByCommit.set(inventory.commit, inventory)
  }
  const fullUnion = sorted(allTrees.flatMap(t => t.entries.map(e => e.path)))
  for (const inventory of allInventories) for (const path of fullUnion) if (!inventory.oidOf(path) && !inventory.absentPaths.includes(path)) add('SOURCE_ABSENCE_UNPROVEN')
  if (header.oldNext === header.base.pins.source && !same(rawTrees[1].entries, rawTrees[2].entries)) add('SOURCE_SAME_SHA_BYTES_MISMATCH')
  return immutable({header, materialDigest: batchDigest('material', header), sourceFile: config.sourceFile, consumedPaths: fullUnion, sourceSnapshots, historyWarnings, absenceJoins,
    rawTrees, observations, ownershipReasons: sorted(ownershipReasons), promotionAnchors: projection.promotionAnchors, history, reasons: sorted(reasons),
    problemLocations: [...samples.values()], collateralReasons: sorted(collateralReasons), targetRendered: projection.observations[2].outputStatus === 'observed', existing, deferredHistory,
    registryIds: config.registry.map(p => p.pageId)})
}
/** Explicitly non-authoritative projection for pure semantic fixture tests. */
export function projectBatchMaterialFixture(wire: BatchMaterialWire, request: BatchRenderRequest) {
  if (request.origin.kind !== 'replay') throw Error('BATCH_REPLAY_ORIGIN_REQUIRED')
  const bySha = new Map(wire.blobs.map(b => [b.ref.sha256, b]))
  const readWireBlob = (ref: BatchBlobRef) => {const b = bySha.get(ref.sha256); if (!b) invalid(); return decodeBatchBlob(ref, b.base64)}
  return compactMaterial(readWireBlob, validateBatchWire(wire, request))
}

export interface BatchObligation {pageId: string; range: {from: string; to: string}; edge: string; seedKey: string | null;
  status: 'consumed' | 'irrelevant' | 'held'; consumedPaths: string[]; supportRefs: BatchBlobRef[]; reason: string}
interface Disposition {pageId: string; disposition: 'advance' | 'noop' | 'held'; beforeSha256: string; targetSha256: string; reasons: string[]}
export interface BatchClosureAnalysis {
  warnings: {pageId: string; code: string; commit: string; evidence: string}[]
  isolatedPaths: BatchDependencyClue[]
  globalReasons: string[]
  unresolvedPaths: BatchDependencyClue[]
  groups: {memberIds: string[]; seedKeys: string[]; componentIds: string[]; adoption: AdoptionDependency[]; dispositions: Disposition[]}[];
  selected: BatchClosureAnalysis['groups'][number] | null; obligations: BatchObligation[]; reasons: string[]; namespace: {pageId: string; manual: string; path: string; role: 'oldNext' | 'target' | 'existing'; ref: BatchBlobRef}[]}
/** Pure semantics over compact, already observed projections; this function cannot issue execution authority. */
export function analyzeBatchClosure(input: {report: BatchDiscoveryReport; ledger: readonly BatchEdge[]; history: readonly {oid: string; parents: string[]}[];
  pages: readonly BatchCompactPage[]; atLocks?: ReadonlyMap<string, BatchAtLockProof>; restorations?: ReadonlyMap<string, BatchRestoreProof>; copies?: ReadonlyMap<string, BatchCopyProof>}): BatchClosureAnalysis {
  const {report, pages, ledger} = input, reasons = new Set<string>(), add = (reason: string) => reasons.add(reason)
  const byPage = new Map(pages.map(p => [p.header.pageId, p])), registry = report.pages.map(p => p.pageId).sort(compareUtf8)
  if (byPage.size !== pages.length || pages.some(p => !registry.includes(p.header.pageId))) add('BATCH_MATERIAL_PAGE_SET_INVALID')
  if (registry.some(id => !byPage.has(id))) add('COLLATERAL_OBSERVATION_UNAVAILABLE')
  for (const page of pages) {
    if (pages.length && !same(page.header.base, pages[0].header.base)) add('BATCH_MATERIAL_BASE_MISMATCH')
    if (!same(page.registryIds, registry) || !same(page.header.base.pins.master, report.pins.master) || page.header.base.pins.dev !== report.pins.dev || page.header.base.pins.source !== report.pins.source) add('BATCH_REGISTRY_BINDING_INVALID')
    for (const reason of page.reasons) add(reason)
  }
  const uncertainCommits = new Map(pages.map(page => [page.header.pageId, new Set(page.deferredHistory.map(o => o.commit))]))
  const parent = new Map(registry.map(id => [id, id])), root = (id: string): string => parent.get(id) === id ? id : root(parent.get(id)!)
  const union = (a: string, b: string) => {if (!parent.has(a) || !parent.has(b)) {add('UNKNOWN_CLOSURE_PAGE'); return}; const [x, y] = [root(a), root(b)].sort(compareUtf8); parent.set(y, x)}
  const membership = new Map<string, Set<string>>(registry.map(id => [id, new Set<string>()]))
  const verifiedRestores = new Set<string>()
  for (const edge of ledger) {
    const ref = edge.restorationRef, proof = ref && input.restorations?.get(ref.sha256)
    if (!ref || !proof || verifiedRestores.has(ref.sha256)) continue
    const bytes = canonicalBytes(proof)
    const rows = ledger.filter(r => r.restorationRef?.sha256 === ref.sha256)
    const count = proof.kind === 'guides-merged-restore-v2' ? proof.steps.filter(s => s.rangeIds.length).length : 2
    if (bytes.length === ref.bytes && batchSha256(bytes) === ref.sha256 && rows.length === count &&
        new Set(rows.map(row => row.commit)).size === count && rows.every(row => restoreEdgeMatches(proof, row)))
      verifiedRestores.add(ref.sha256)
  }
  const verifiedRestoration = (edge: BatchEdge) => {
    const proof = edge.restorationRef && input.restorations?.get(edge.restorationRef.sha256)
    return edge.associationResult === 'restored' && proof !== undefined && verifiedRestores.has(edge.restorationRef!.sha256) && restoreEdgeMatches(proof, edge)
  }
  const prPathReason = 'PR_PATH_REQUIRES_COLLECTOR'
  const prPaths = report.dependencies.filter(clue => clue.reasons.includes(prPathReason))
  const history = new Map(input.history.map(c => [c.oid, c.parents]))
  const verifiedSplits = new Set<string>()
  const provedClues = new Set<typeof prPaths[number]>()
  for (const edge of ledger) {
    const ref = edge.atLockRef, proof = ref && input.atLocks?.get(ref.sha256)
    if (!ref || !proof || edge.associationResult !== 'complete' || edge.introductionOid !== edge.commit || !edge.parent ||
        !edge.seedKey?.startsWith('pr:') || !edge.newPath || edge.newPath !== edge.oldPath || !edge.newOid || !edge.oldOid ||
        !edge.rangeIds.includes(proof.pageId) || report.pages.find(p => p.pageId === proof.pageId)?.sourceFile !== edge.newPath) continue
    const certificate = canonicalBytes(proof)
    if (certificate.length !== ref.bytes || batchSha256(certificate) !== ref.sha256) continue
    const split = 'kind' in proof
    if (split && (proof.merge !== edge.commit || proof.base !== edge.parent || proof.path !== edge.newPath ||
        proof.steps[0].before !== edge.oldOid || proof.steps.at(-1)?.after !== edge.newOid ||
        proof.steps.some(step => !step.rangeIds.includes(proof.pageId) ||
          ledger.filter(r => r.commit === step.commit && r.associationResult === 'complete' && stepMatches(proof, r)).length !== 1))) continue
    const evidence = sorted([(split ? 'pr-path:' : 'at-lock:') + ref.sha256, 'pr-file:' + edge.seedKey.slice(3) + ':modified:' + edge.newOid])
    const matches = prPaths.filter(clue => same(clue.pageIds, [proof.pageId]) && same(clue.seedKeys, [edge.seedKey]) &&
      same(clue.paths, [edge.newPath]) && same(clue.evidence, evidence))
    if (matches.length === 1) {
      provedClues.add(matches[0])
      if (split) verifiedSplits.add(edge.seedKey)
    }
  }
  const isolated = prPaths.filter(c => !provedClues.has(c) &&
    localMergeRewrite(c, report, byPage, ledger, verifiedSplits, history))
  const isolatedPages = new Set(isolated.flatMap(c => c.pageIds))
  const resolvedPaths = (pageId?: string) => {
    const clues = pageId === undefined ? prPaths : prPaths.filter(clue => clue.pageIds.includes(pageId))
    return clues.length > 0 && clues.every(clue => provedClues.has(clue) || isolated.includes(clue))
  }
  if (prPaths.length && !resolvedPaths()) add(prPathReason)
  // A missing or invalid certificate must never become a local exception.
  if (ledger.some(e => e.atLockRef && ![...provedClues].some(c =>
    c.evidence.includes('at-lock:' + e.atLockRef!.sha256) || c.evidence.includes('pr-path:' + e.atLockRef!.sha256)))) add(prPathReason)
  // Provisional fragment hints are examined above selection; only actual consumed edge/seed evidence creates source connectivity.
  const obligations: BatchObligation[] = []
  const touchedDeferredCommits = new Map<string, Set<string>>()
  const markTouchedDeferred = (pageId: string, commit: string | null) => {
    if (!commit) return
    let set = touchedDeferredCommits.get(pageId)
    if (!set) { set = new Set(); touchedDeferredCommits.set(pageId, set) }
    set.add(commit)
  }
  for (const [index, edge] of ledger.entries()) {
    const sourcePath = edge.newPath ?? edge.oldPath!
    const pathsToCheck = [edge.oldPath, edge.newPath].filter((p): p is string => p !== null)
    // The first-parent merge delta is not incident on the missing
    // second parent. Check it too, including possible non-document inputs.
    for (const id of edge.rangeIds) {
      const page = byPage.get(id)
      if (page?.absenceJoins?.includes(edge.commit) && pathsToCheck.some(path =>
          path === page.sourceFile || path.startsWith('site/en/fragments/') ||
          !(path.startsWith('site/en/') && /\.mdx?$/.test(path)) && !nonConsumableRepoPath(path)))
        add('OLD_BRANCH_MERGE_INPUT_UNPROVEN')
    }
    const documentPath = (path: string) => path.startsWith('site/en/') &&
      (/\.mdx?$/.test(path) || path.startsWith('site/en/fragments/') || report.pages.some(p => p.sourceFile === path))
    // The source gate's doc/fragment model does not authenticate arbitrary
    // Variables.json, image or other potentially consumable input at a stopped render.
    if (pathsToCheck.some(path => !documentPath(path) && !nonConsumableRepoPath(path)) && edge.rangeIds.some(id => {
      const stopped = uncertainCommits.get(id)
      return stopped?.has(edge.commit) || edge.parent !== null && stopped?.has(edge.parent)
    })) add('COLLATERAL_INPUT_UNPROVEN')
    if (!pathsToCheck.some(documentPath)) continue
    const copy = edge.copyRef && input.copies?.get(edge.copyRef.sha256)
    const verifiedCopy = edge.associationResult === 'copied' && copy !== undefined && copyEdgeMatches(copy, edge)
    for (const rangeId of edge.rangeIds) {
      const configured = report.pages.find(p => p.pageId === rangeId)
      if (!configured) {add('UNKNOWN_EDGE_INTERVAL'); continue}
      const page = byPage.get(rangeId)
      const before = edge.parent === null ? null : page?.sourceSnapshots.find(s => s.commit === edge.parent)
      const after = page?.sourceSnapshots.find(s => s.commit === edge.commit)
      const paths = sorted([...(before?.consumed.some(e => e.path === edge.oldPath) && edge.oldPath ? [edge.oldPath] : []),
        ...(after?.consumed.some(e => e.path === edge.newPath) && edge.newPath ? [edge.newPath] : [])])
      let status: BatchObligation['status'] = page && after && (before || edge.parent === null) ? paths.length ? 'consumed' : 'irrelevant' : 'held'
      if (status === 'held') add('INTERMEDIATE_OBSERVATION_INCOMPLETE')
      if (paths.length) {
        const old = before?.consumed.find(e => e.path === edge.oldPath), next = after?.consumed.find(e => e.path === edge.newPath)
        if (old && old.oid !== edge.oldOid || next && next.oid !== edge.newOid) {status = 'held'; add('SOURCE_EDGE_BYTES_MISMATCH')}
      }
      if (edge.associationResult === 'unknown' || edge.associationResult === 'restored' && !verifiedRestoration(edge) ||
          edge.associationResult === 'copied' && !verifiedCopy) {
        status = 'held'; for (const reason of edge.reasons) add(reason); add('SOURCE_ASSOCIATION_UNPROVEN')
      }
      if (status !== 'held' && verifiedCopy) status = 'irrelevant'
      const partialTrace = uncertainCommits.get(rangeId)
      const mayConsumeStopped = [edge.oldPath, edge.newPath].some(p => p !== null && (p === configured.sourceFile || p.startsWith('site/en/fragments/')))
      const uncertain = mayConsumeStopped && !!partialTrace && (partialTrace.has(edge.commit) || (edge.parent !== null && partialTrace.has(edge.parent)))
      if (uncertain && status !== 'held' && !verifiedCopy) {
        // Even an empty read set could hide a consumer. Connect this page to
        // every possible owner before taking the transitive component closure.
        if (!edge.seedKey || !edge.evidence.length || !edge.evidenceRefs.length) add('SOURCE_ASSOCIATION_UNPROVEN')
        else membership.get(rangeId)!.add(edge.seedKey)
        status = 'held'
      }
      if (status === 'consumed') {
        if (!edge.seedKey || !edge.evidence.length || !edge.evidenceRefs.length) {status = 'held'; add('SOURCE_ASSOCIATION_UNPROVEN')}
        else membership.get(rangeId)!.add(edge.seedKey)
      }
      if (status !== 'irrelevant') {
        markTouchedDeferred(rangeId, edge.commit)
        markTouchedDeferred(rangeId, edge.parent)
      }
      const subtype = edge.restorationRef ?? edge.copyRef ?? edge.atLockRef
      obligations.push({pageId: rangeId, range: {from: configured.oldNext, to: configured.target}, edge: `${index}:${edge.parent ?? 'root'}:${edge.commit}:${sourcePath}`,
        seedKey: edge.seedKey, status, consumedPaths: sorted(paths),
        supportRefs: subtype ? batchSorted([...edge.evidenceRefs, subtype], r => r.sha256) : edge.evidenceRefs,
        reason: status === 'held' && uncertain ? 'INCOMPLETE_HISTORICAL_READS' : status === 'held' ? 'SOURCE_OBLIGATION_UNPROVEN' : verifiedCopy ? 'EXACT_UPSTREAM_COPY' :
          status === 'consumed' ? 'ACTUAL_CONSUMED_PATH' : 'COMPLETE_CONSUMPTION_ABSENCE'})
    }
  }
  for (const clue of isolated) {
    if (!membership.get(clue.pageIds[0])?.has(clue.seedKeys[0])) add(prPathReason)
  }
  const seedPeers = new Map<string, string[]>()
  for (const [id, seeds] of membership) for (const seed of seeds) {const peers = seedPeers.get(seed) ?? []; peers.push(id); seedPeers.set(seed, peers)}
  for (const peers of seedPeers.values()) for (const peer of peers.slice(1)) union(peers[0], peer)
  const projected = pages.map(page => ({pageId: page.header.pageId, promotionAnchors: page.promotionAnchors,
    manuals: page.observations.find(o => o.role === 'target')?.manuals ?? []}))
  const adoption = confirmedAdoptionDependencies(projected)
  // computeUpdateUnits validates destinations, identities and the exact pair evidence again.
  const units = computeUpdateUnits({pages: pages.flatMap(p => p.header.targets.map(t => ({pageId: p.header.pageId, ...t}))), dependencies: adoption})
  for (const unit of units) for (const page of unit.pages.slice(1)) union(unit.pages[0].pageId, page.pageId)
  const holdsHistory = (page: BatchCompactPage, row: BatchCompactPage['deferredHistory'][number]) =>
    !row.preOldNext || touchedDeferredCommits.get(page.header.pageId)?.has(row.commit)
  const required = new Set<string>([...membership].filter(([, seeds]) => seeds.size).map(([id]) => root(id)))
  for (const obligation of obligations) if (obligation.status === 'held' && obligation.consumedPaths.length) required.add(root(obligation.pageId))
  for (const page of pages) {
    if (registry.includes(page.header.pageId) && (page.collateralReasons?.length ||
        page.deferredHistory.some(row => holdsHistory(page, row)))) required.add(root(page.header.pageId))
  }
  const groups: BatchClosureAnalysis['groups'] = []
  const ignorable = new Set(['NO_DIRECT_SOURCE_CHANGE', 'FRAGMENT_REQUIRES_COLLECTOR', 'UNMAPPED_SOURCE_CHANGE', 'REPLAY_ONLY'])
  const localOwnership = new Set(['INACTIVE_NECESSARY_PAGE', 'UNPUBLISHED_NECESSARY_PAGE'])
  for (const reason of report.reasons) {
    // Discovery aggregates page and seed diagnostics. Only a positive lifecycle
    // fact attributed to a known page can be scoped to that page's component.
    if (reason === 'SOURCE_ROOT_ABSENT' && report.pages.some(p => p.reasons.includes(reason)) &&
        report.pages.filter(p => p.reasons.includes(reason)).every(p =>
          byPage.get(p.pageId)?.collateralReasons?.includes(reason) &&
          p.intervals.some(i => i.evidence.includes('root:' + p.target + ':absent'))) &&
        ![...report.seeds, ...report.dependencies].some(entry => entry.reasons.includes(reason))) continue
    if (localOwnership.has(reason) && report.pages.some(p => p.reasons.includes(reason) &&
        (reason === 'INACTIVE_NECESSARY_PAGE' ? p.active === false : p.published === false)) &&
        ![...report.seeds, ...report.dependencies].some(entry => entry.reasons.includes(reason))) continue
    if (ignorable.has(reason) || reason === 'UNKNOWN_COMMIT_ASSOCIATION' || reason === prPathReason && resolvedPaths()) continue
    add(reason)
  }
  for (const key of sorted(required)) {
    const memberIds = registry.filter(id => root(id) === key), seedKeys = sorted(memberIds.flatMap(id => [...membership.get(id)!]))
    const dispositions: Disposition[] = []
    for (const id of memberIds) {
      const configured = report.pages.find(p => p.pageId === id)!, page = byPage.get(id)
      const localCollateral = new Set(page?.collateralReasons ?? [])
      const held = new Set(page ? [...page.reasons, ...page.ownershipReasons, ...localCollateral] : ['REQUIRED_MATERIAL_UNAVAILABLE'])
      if (configured.active !== true) held.add(configured.active === false ? 'INACTIVE_NECESSARY_PAGE' : 'ACTIVE_STATE_UNKNOWN')
      if (configured.published !== true) held.add(configured.published === false ? 'UNPUBLISHED_NECESSARY_PAGE' : 'PUBLISHED_STATE_UNKNOWN')
      for (const reason of configured.reasons) {
        if (ignorable.has(reason) || reason === prPathReason && resolvedPaths(id)) continue
        if (reason === 'UNKNOWN_COMMIT_ASSOCIATION' && obligations.filter(o => o.pageId === id && o.status === 'consumed').length &&
            !obligations.some(o => o.pageId === id && o.status === 'held')) continue
        held.add(reason)
      }
      if (configured.oldNext !== configured.target && !configured.intervals.some(i => i.from === configured.oldNext && i.to === configured.target && i.evidence.length && i.association === 'complete')) held.add('SOURCE_INTERVAL_UNPROVEN')
      // Unknown discovery/ownership evidence remains global. Positively known
      // inactive/unpublished or collateral-render failures wait with their connected component.
      for (const reason of held) if (!localOwnership.has(reason) && !localCollateral.has(reason)) add(reason)
      if (isolatedPages.has(id)) held.add(prPathReason)
      for (const row of page?.deferredHistory ?? []) {
        if (!holdsHistory(page!, row)) continue
        for (const reason of row.reasons) held.add(reason)
      }
      const before = page?.rawTrees[1].entries ?? [], target = page?.rawTrees[2].entries ?? []
      dispositions.push({pageId: id, beforeSha256: batchSha256(canonicalBytes(before)), targetSha256: batchSha256(canonicalBytes(target)), reasons: sorted(held),
        disposition: held.size ? 'held' : configured.oldNext !== configured.target && !same(before, target) ? 'advance' : 'noop'})
    }
    groups.push({memberIds, seedKeys, componentIds: sorted(report.groups.filter(g => g.pageIds.some(id => memberIds.includes(id))).map(g => g.id)),
      adoption: adoption.filter(d => memberIds.includes(d.from.pageId)), dispositions})
  }
  const groupNamespaces = new Map<typeof groups[number], BatchClosureAnalysis['namespace']>()
  let outsideRouteUnknown = false
  for (const group of groups) {
    const groupNamespace: BatchClosureAnalysis['namespace'] = []
    const namespaceReasons = new Set<string>()
    const namespaceAdd = (reason: string, local = false) => {namespaceReasons.add(reason); if (!local) add(reason)}
    const selected = new Set(group.memberIds), destinations = new Map<string, {pageId: string; manual: string; path: string; ref: BatchBlobRef; headings: string[]; references: readonly ReferenceObservation[]; role: 'oldNext' | 'target' | 'existing'}[]>()
    const append = (route: string, target: typeof destinations extends Map<string, (infer D)[]> ? D : never) => {const key = `${target.manual}:${route}`, all = destinations.get(key) ?? []; all.push(target); destinations.set(key, all)}
    for (const page of pages) if (selected.has(page.header.pageId)) {
      const disposition = group.dispositions.find(d => d.pageId === page.header.pageId)!, role: 'target' | 'oldNext' = disposition.disposition === 'advance' ? 'target' : 'oldNext'
      for (const manual of page.observations.find(o => o.role === role)?.manuals ?? []) {
        const target = {pageId: page.header.pageId, manual: manual.manual, path: manual.path, ref: manual.ref,
          headings: [...manual.headings.map(h => h.anchor), ...(manual.explicitAnchors ?? [])], references: manual.references, role}
        append(page.header.pageId, target); groupNamespace.push({pageId: target.pageId, manual: target.manual, path: target.path, role, ref: target.ref})
      }
    }
    // One independently pinned D inventory is shared by all probes. Replacements exclude exact configured outputs, by physical path and manual.
    const existing = pages[0]?.existing ?? [], replaced = new Set(group.memberIds.flatMap(id => byPage.get(id)?.header.targets.map(t => `${t.manual}:${resolveManualPublication(t.manual, 'en').publication.contentRoot}/${t.path}`) ?? []))
    const outside = existing.filter(output => !replaced.has(`${output.manual}:${output.path.replace(/\.mdx?$/, '')}`) && output.route)
    for (const output of outside) append(output.route!, {...output, pageId: output.route!, role: 'existing'})
    const memberRoutes = new Set(group.memberIds.flatMap(id => byPage.get(id)?.header.targets.map(target => `${target.manual}:${id}`) ?? []))
    for (const pageId of group.memberIds) {
      const page = byPage.get(pageId), disposition = group.dispositions.find(d => d.pageId === pageId)!, role: 'target' | 'oldNext' = disposition.disposition === 'advance' ? 'target' : 'oldNext'
      for (const manual of page?.observations.find(o => o.role === role)?.manuals ?? []) for (const reference of manual.references) {
        if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(reference.url)) continue
        let route: string, anchor: string | undefined
        try {const parts = reference.url.split('#'); if (parts.length > 2 || parts[0].includes('?')) throw Error(); route = decodeURIComponent(parts[0]).replace(/^\.\//, '').replace(/^\//, '') || pageId; anchor = parts.length === 2 ? decodeURIComponent(parts[1]) : undefined}
        catch {namespaceAdd('EFFECTIVE_REFERENCE_INVALID'); continue}
        if (route.split('/').some(part => part === '.' || part === '..') || route.includes('\\')) {namespaceAdd('EFFECTIVE_REFERENCE_INVALID'); continue}
        const matches = destinations.get(`${manual.manual}:${route}`) ?? []
        if (matches.length !== 1) {namespaceAdd(matches.length ? 'EFFECTIVE_NAMESPACE_AMBIGUOUS' : 'EFFECTIVE_DESTINATION_UNAVAILABLE'); continue}
        const target = matches[0]
        if (anchor !== undefined && (!anchor || target.headings.filter(h => h === anchor).length !== 1)) namespaceAdd('EFFECTIVE_ANCHOR_UNRESOLVED', true)
        if (target.role === 'existing') groupNamespace.push({pageId: target.pageId, manual: target.manual, path: target.path, role: 'existing', ref: target.ref})
      }
    }
    // Outside pages remain their actual pinned D output. Check only incoming links
    // whose route in that manual is replaced by this group; unrelated old links
    // do not become group failures. This supplies no adoption evidence.
    const localOrigin = 'https://guides-batch.invalid'
    for (const output of outside) for (const reference of output.references) {
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(reference.url)) continue
      let resolved: URL, route: string
      try {
        resolved = new URL(reference.url, `${localOrigin}/${output.route}`)
        if (resolved.origin !== localOrigin) continue
        route = decodeURIComponent(resolved.pathname).replace(/^\//, '')
      } catch { outsideRouteUnknown = true; continue }
      const key = `${output.manual}:${route}`
      if (!memberRoutes.has(key)) continue
      groupNamespace.push({pageId: output.route!, manual: output.manual, path: output.path, role: 'existing', ref: output.ref})
      const matches = destinations.get(key) ?? []
      if (matches.length !== 1) {namespaceAdd(matches.length ? 'EFFECTIVE_NAMESPACE_AMBIGUOUS' : 'EFFECTIVE_DESTINATION_UNAVAILABLE'); continue}
      if (reference.url.includes('#')) {
        let anchor: string
        try { anchor = decodeURIComponent(resolved.hash.slice(1)) }
        catch { namespaceAdd('EFFECTIVE_REFERENCE_INVALID'); continue }
        if (!anchor || matches[0].headings.filter(heading => heading === anchor).length !== 1) namespaceAdd('EFFECTIVE_ANCHOR_UNRESOLVED', true)
      }
    }
    if (namespaceReasons.size) for (const disposition of group.dispositions) {disposition.disposition = 'held'; disposition.reasons = sorted([...disposition.reasons, ...namespaceReasons])}
    groupNamespaces.set(group, groupNamespace)
  }
  const unrenderedCollateral = new Set(pages.filter(p => p.targetRendered === false).map(p => p.header.pageId))
  for (const group of groups) {
    if (group.memberIds.length === pages.length || group.dispositions.some(d => d.disposition === 'held')) continue
    const members = new Set(group.memberIds)
    const holdGroupAdoption = () => {
      for (const disposition of group.dispositions) {
        disposition.disposition = 'held'
        disposition.reasons = sorted([...disposition.reasons, 'ADOPTION_DEPENDENCY_UNPROVEN'])
      }
    }
    const unknownManuals = new Set<string>(pages.filter(p => p.targetRendered === false && !members.has(p.header.pageId))
      .flatMap(p => p.header.targets.map(t => t.manual)))
    if (group.memberIds.some(id => byPage.get(id)?.promotionAnchors.some(a =>
        unknownManuals.has(a.manual) && (a.status !== 'confirmed' || a.kind !== 'unchanged')))) {
      holdGroupAdoption()
      continue
    }
    for (const page of projected) {
      if (unrenderedCollateral.has(page.pageId)) continue
      for (const manual of page.manuals) for (const ref of manual.references) {
        if (!ref.url.includes('#') || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(ref.url)) continue
        let route: string, anchor: string
        try {
          const url = new URL(ref.url, 'https://batch.invalid/' + page.pageId)
          route = decodeURIComponent(url.pathname).slice(1)
          anchor = decodeURIComponent(url.hash.slice(1))
        } catch { add('COLLATERAL_ROUTE_UNPROVEN'); continue }
        if (members.has(page.pageId) === members.has(route)) continue
        if (unrenderedCollateral.has(route)) { holdGroupAdoption(); continue }
        // The exact pair matcher uses the literal fragment. A URL-encoded rename
        // or an advisory relation can still represent an unresolved adoption edge.
        if (byPage.get(route)?.promotionAnchors.some(a => a.manual === manual.manual &&
            (a.status !== 'confirmed' || a.kind === 'renamed' && a.after?.anchor === anchor))) {
          holdGroupAdoption()
        }
      }
    }
  }
  const bypassingHeld = groups.some(g => g.dispositions.some(d => d.disposition === 'held'))
  const orderedGroups = orderBatchGroups(groups, ledger, history,
    e => e.associationResult === 'complete' || verifiedRestoration(e) ||
      e.associationResult === 'copied' && !!e.copyRef && !!input.copies?.get(e.copyRef.sha256) &&
      copyEdgeMatches(input.copies.get(e.copyRef.sha256)!, e), add)
  // Unclassified published routes cannot prove the absence of an incoming
  // link for a batch that would bypass a held component.
  if (bypassingHeld && (outsideRouteUnknown || pages[0]?.existing.some(output => !output.route))) add('COLLATERAL_ROUTE_UNPROVEN')
  const ready = orderedGroups.filter(group => group.dispositions.every(d => d.disposition !== 'held'))
  const advances = ready.filter(g => g.dispositions.some(d => d.disposition === 'advance'))
  const multiEdit = advances.find(g => g.dispositions.filter(d => d.disposition === 'advance').length >= 2)
  // After selection the public reasons also include collateral and group
  // failures. Preserve the actual vetoes before that fallback aggregation.
  const globalReasons = sorted(reasons)
  const selected = reasons.size ? null : multiEdit ?? advances.find(g => g.memberIds.length > 1) ?? advances[0] ?? (bypassingHeld ? null : ready[0] ?? null)
  if (!selected) {
    for (const page of pages) {
      const touched = touchedDeferredCommits.get(page.header.pageId)
      for (const reason of page.collateralReasons ?? []) add(reason)
      for (const row of page.deferredHistory) {
        if (row.preOldNext && !touched?.has(row.commit)) continue
        for (const reason of row.reasons) add(reason)
      }
    }
    for (const group of orderedGroups) for (const d of group.dispositions) for (const reason of d.reasons) add(reason)
  }
  const warnings = pages.flatMap(page => [
    ...(page.historyWarnings ?? []),
    ...page.deferredHistory.filter(row => !holdsHistory(page, row)).flatMap(row =>
      row.reasons.filter(code => code !== 'INTERMEDIATE_OBSERVATION_INCOMPLETE').map(code => ({code, commit: row.commit}))),
  ].map(row => ({...row, pageId: page.header.pageId, evidence: page.header.historyRef.sha256})))
  const unresolvedPaths = report.dependencies.filter(clue => (clue.reasons.includes(prPathReason) && !provedClues.has(clue)) ||
    clue.reasons.includes('PR_CHANGED_PATH_UNVERIFIED')).map(clue => structuredClone(clue))
  return immutable({groups: orderedGroups, selected, obligations, globalReasons, warnings, isolatedPaths: isolated.map(c => structuredClone(c)), unresolvedPaths, reasons: sorted(reasons),
    namespace: selected ? groupNamespaces.get(selected) ?? [] : [...groupNamespaces.values()].flat()})
}

declare const materialClosureBrand: unique symbol
export type BatchMaterialClosureTicket = {readonly [materialClosureBrand]: true}
interface SealedMaterialClosure {
  base: BatchBase; discoveryRef: BatchBlobRef; discoveryDigest: string; materialRoot: BatchBlobRef; materialDigest: string;
  closureRef: BatchBlobRef; groupSha256: string; pages: readonly {pageId: string; materialSha256: string}[];
  settledPages: readonly RetainedPage[]; sourceRepository: string; devRepository: string; capture: TrustedToolsetCapture; store: EvidenceStore; replayFixtureBytes?: Uint8Array
}
// Task 3 attaches its independently acquired run lease here. There is no scope/run setter or qualifier in Task 2.
const observedMaterialClosures = new WeakMap<object, SealedMaterialClosure>()
const replayMaterialClosures = new WeakMap<object, SealedMaterialClosure>()
export type BatchMaterialCollection = {status: 'held'; reasons: readonly string[]} | {status: 'no-group'; reasons: readonly []}
  | {status: 'material-complete'; ticket: BatchMaterialClosureTicket; memberIds: readonly string[]; origin: BatchOrigin}
type DependencyExport = {
  bytes: number
  entries: {pageId: string; path: string; bytes: number; sha256: string; namespaceSha256: string; materialDigest: string}[]
  unavailable: string[]
}
async function retainStructured(operation: Operation, value: unknown) {
  if (!operation.active) invalid()
  const bytes = canonicalBytes(value), ref = await writeOwnedBlob(operation.store, bytes)
  if (!operation.active) invalid()
  const observed = await operation.store.readBlob(ref)
  if (!operation.active || !Buffer.from(observed).equals(Buffer.from(bytes))) invalid()
  return ref
}
export interface ShardedBatchImport {
  readonly session: string
  readonly devSha: string
  readonly sourceSha: string
  readonly shardCount: number
  readonly shardTars: readonly string[]
}

const PYTHON_TAR_ENV = {PATH: '/usr/bin:/bin', LC_ALL: 'C', PYTHONNOUSERSITE: '1'}
const EXTRACT_SHARD_TAR_PY = `
import os, re, sys, tarfile

tar_path, dest_dir = sys.argv[1], sys.argv[2]
blob_re = re.compile(r'\\Ablobs/[a-f0-9]{64}\\Z')
max_manifest = 16 * 1024 * 1024
max_member = 64 * 1024 * 1024
max_total = 512 * 1024 * 1024
max_members = 50000
seen = set()
blobs = []
saw_manifest = False
total = 0
count = 0

with tarfile.open(tar_path, 'r:') as tf:
    for m in tf.getmembers():
        count += 1
        if count > max_members:
            sys.exit(2)
        name = m.name
        if name in seen or name.startswith('/') or name.startswith('./') or '..' in name.split('/'):
            sys.exit(2)
        seen.add(name)
        if name in ('blobs', 'blobs/'):
            if not m.isdir():
                sys.exit(2)
            continue
        if not m.isfile() or m.issym() or m.islnk():
            sys.exit(2)
        if name == 'shard-manifest.json':
            saw_manifest = True
            if m.size <= 0 or m.size > max_manifest:
                sys.exit(2)
        elif blob_re.fullmatch(name):
            blobs.append(name)
            if m.size < 0 or m.size > max_member:
                sys.exit(2)
        else:
            sys.exit(2)
        total += m.size
        if total > max_total:
            sys.exit(2)
        target = os.path.join(dest_dir, name)
        parent = os.path.dirname(target)
        if parent != dest_dir:
            os.makedirs(parent, mode=0o700, exist_ok=True)
        src = tf.extractfile(m)
        if src is None:
            sys.exit(2)
        fd = os.open(target, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
        written = 0
        with os.fdopen(fd, 'wb') as dst:
            while True:
                chunk = src.read(1024 * 1024)
                if not chunk:
                    break
                written += len(chunk)
                if written > m.size:
                    sys.exit(2)
                dst.write(chunk)
        if written != m.size:
            sys.exit(2)

if not saw_manifest:
    sys.exit(2)
sys.stdout.write('\\n'.join(sorted(blobs)))
`.trim()

export function extractValidatedShardTar(tarPath: string, tempParent: string) {
  const extractDir = mkdtempSync(join(tempParent, 'shard-extract-'))
  try {
    let stdout: string
    try {
      stdout = execFileSync('/usr/bin/python3', ['-B', '-c', EXTRACT_SHARD_TAR_PY, tarPath, extractDir], {
        encoding: 'utf8', env: PYTHON_TAR_ENV, timeout: 120_000, maxBuffer: 16 * 1024 * 1024,
      })
    } catch {
      throw Error('BATCH_SHARD_ARCHIVE_INVALID')
    }
    const blobPaths = stdout ? stdout.split('\n').filter(Boolean) : []
    const topEntries = readdirSync(extractDir).sort()
    const allowedTop = blobPaths.length ? ['blobs', 'shard-manifest.json'] : ['shard-manifest.json']
    if (topEntries.length !== allowedTop.length || topEntries.some((entry, idx) => entry !== allowedTop[idx])) {
      throw Error('BATCH_SHARD_ARCHIVE_INVALID')
    }
    if (blobPaths.length) {
      const blobsDir = join(extractDir, 'blobs')
      const dirStat = lstatSync(blobsDir)
      if (!dirStat.isDirectory() || dirStat.isSymbolicLink()) throw Error('BATCH_SHARD_ARCHIVE_INVALID')
      const actualBlobs = readdirSync(blobsDir).map(name => `blobs/${name}`).sort()
      const expectedBlobs = [...blobPaths].sort()
      if (actualBlobs.length !== expectedBlobs.length || actualBlobs.some((p, idx) => p !== expectedBlobs[idx])) {
        throw Error('BATCH_SHARD_ARCHIVE_INVALID')
      }
    }
    return {extractDir, blobPaths}
  } catch (error) {
    rmSync(extractDir, {recursive: true, force: true})
    throw error
  }
}

const HOST_NON_PORTABLE_CLOSURE_PATHS = new Set([
  // Per-host pnpm/OpenDirectory bookkeeping files embedding wall-clock timestamps or VM UUIDs.
  'runtime/lookup-scopes/repo/.modules.yaml',
  'runtime/lookup-scopes/repo/.pnpm-workspace-state-v1.json',
  'runtime/identity-profile',
  'runtime/identity-profile/Search.plist',
  // Host-OS, Homebrew, and Xcode/CLT helper binaries that rotate across GitHub-hosted
  // macOS runner image rollouts (e.g. macos-15-arm64 20261130 -> 20261207). Each shard
  // still locally captures and authenticates all of these before executing.
  'runtime/gh',
  'runtime/access-inspector',
  'runtime/identity-resolver',
  'runtime/shell',
  'runtime/git',
  'runtime/git-resolver',
  'runtime/git-shim',
  'runtime/python3',
  'runtime/python3-shim',
  'runtime/python-core',
  'runtime/python-stdlib',
  'runtime/python-stdlib.zip',
])

const PORTABLE_TOOLSET_SECTION_KEYS = ['runtime', 'repo', 'deps', 'lookupScopes', 'resolutions'] as const

function isHostNonPortablePath(path: string): boolean {
  return HOST_NON_PORTABLE_CLOSURE_PATHS.has(path) || path.startsWith('runtime/python-stdlib/')
}

function isGeneratedBinPath(path: string): boolean {
  return (path.startsWith('deps/') || path.startsWith('runtime/lookup-scopes/')) && /(?:^|\/)\.bin(?:\/|$)/.test(path)
}

function computePortableToolsetSha256FromSections(sections: PortableToolsetSections): string {
  return batchSha256(canonicalBytes({kind: 'guides-batch-portable-toolset-v2', sections}))
}

/** Portable toolset section digests across hosted macOS runners: pins the pinned
 * Node.js runtime + launch guards + Node/deps-reachable native libraries, every
 * tracked repo file, every installed dependency byte/locator, non-volatile lookup
 * scopes, and portable module/loader resolutions while excluding per-host
 * bookkeeping files, weekly host-image OS/Xcode/Homebrew helper binaries, and
 * pnpm-generated .bin shell shims. */
export function computePortableToolsetSections(
  capture: Pick<TrustedToolsetCapture, 'closure' | 'material'>,
): PortableToolsetSections {
  const {closure, material} = capture
  const adjacency = new Map<string, string[]>()
  for (const edge of closure.resolutions) {
    let targets = adjacency.get(edge.from)
    if (!targets) {
      targets = []
      adjacency.set(edge.from, targets)
    }
    targets.push(edge.target)
  }
  const reachableLibs = new Set<string>()
  const queue = ['runtime/node', ...closure.entries.filter(e => e.path.startsWith('deps/')).map(e => e.path)]
  const visited = new Set<string>(queue)
  while (queue.length > 0) {
    const current = queue.shift()!
    for (const next of adjacency.get(current) ?? []) {
      if (visited.has(next)) continue
      visited.add(next)
      if (next.startsWith('runtime/libraries/')) {
        reachableLibs.add(next)
        queue.push(next)
      }
    }
  }

  const depsWithNonBinNodeModules = new Set<string>()
  for (const entry of closure.entries) {
    const match = /^(deps\/[^/]+)\/node_modules\/([^/]+)/.exec(entry.path)
    if (match && match[2] !== '.bin') depsWithNonBinNodeModules.add(match[1])
  }

  const keptEntries = closure.entries.filter(entry => {
    const p = entry.path
    if (isHostNonPortablePath(p)) return false
    if (p === 'runtime/libraries') return reachableLibs.size > 0
    if (p.startsWith('runtime/libraries/')) return reachableLibs.has(p)
    if (isGeneratedBinPath(p)) return false
    const depModules = /^(deps\/[^/]+)\/node_modules$/.exec(p)
    if (depModules && !depsWithNonBinNodeModules.has(depModules[1])) return false
    const bundledScope = /^runtime\/lookup-scopes\/bundled\/([^/]+)(?:\/node_modules)?$/.exec(p)
    if (bundledScope && !depsWithNonBinNodeModules.has(`deps/${bundledScope[1]}`)) return false
    return true
  })

  const hasBundledScopeChildren = keptEntries.some(e => e.path.startsWith('runtime/lookup-scopes/bundled/'))
  const filteredEntries = hasBundledScopeChildren
    ? keptEntries
    : keptEntries.filter(e => e.path !== 'runtime/lookup-scopes/bundled')

  const repoEntries: typeof filteredEntries = []
  const depsEntries: typeof filteredEntries = []
  const lookupScopeEntries: typeof filteredEntries = []
  const runtimeEntries: typeof filteredEntries = []
  for (const entry of filteredEntries) {
    const p = entry.path
    if (p === 'repo' || p.startsWith('repo/')) repoEntries.push(entry)
    else if (p.startsWith('deps/')) depsEntries.push(entry)
    else if (p === 'runtime/lookup-scopes' || p.startsWith('runtime/lookup-scopes/')) lookupScopeEntries.push(entry)
    else runtimeEntries.push(entry)
  }

  const portableResolutions = closure.resolutions.filter(edge => {
    if (edge.kind === 'binary' && (edge.specifier.startsWith('.bin/') || isGeneratedBinPath(edge.target))) return false
    if (edge.from === 'runtime/launch/python3') return false
    if (isHostNonPortablePath(edge.from) || isHostNonPortablePath(edge.target)) return false
    if (edge.from.startsWith('runtime/libraries/') && !reachableLibs.has(edge.from)) return false
    if (edge.target.startsWith('runtime/libraries/') && !reachableLibs.has(edge.target)) return false
    return true
  })

  return {
    runtime: batchSha256(canonicalBytes({
      runtime: material.runtime,
      flags: material.flags,
      environment: material.environment,
      hostTcb: {
        kind: closure.hostTcb.kind,
        schemaVersion: closure.hostTcb.schemaVersion,
        policy: closure.hostTcb.policy,
        platform: closure.hostTcb.platform,
        architecture: closure.hostTcb.architecture,
        systemLibraries: closure.hostTcb.systemLibraries,
      },
      entries: runtimeEntries,
    })),
    repo: batchSha256(canonicalBytes({entries: repoEntries})),
    deps: batchSha256(canonicalBytes({
      dependencies: material.dependencies,
      packageLocators: closure.packageLocators,
      entries: depsEntries,
    })),
    lookupScopes: batchSha256(canonicalBytes({entries: lookupScopeEntries})),
    resolutions: batchSha256(canonicalBytes({resolutions: portableResolutions})),
  }
}

export function computePortableToolsetSha256(capture: Pick<TrustedToolsetCapture, 'closure' | 'material'>): string {
  return computePortableToolsetSha256FromSections(computePortableToolsetSections(capture))
}

async function importValidatedBatchShards(
  operation: Operation,
  registry: readonly {pageId: string}[],
  sharded: ShardedBatchImport,
  retainBlob: ReturnType<typeof createPageBlobRetainer>,
  compactPages: BatchCompactPage[],
  measurement: OperationMeasurement | undefined,
  onNamespace: (ref: BatchBlobRef) => void,
) {
  if (!Number.isSafeInteger(sharded.shardCount) || sharded.shardCount < 1 || sharded.shardCount > 32 ||
      sharded.shardTars.length !== sharded.shardCount) throw Error('BATCH_SHARD_PLAN_INVALID')
  const tempParent = dirname(sharded.shardTars[0])
  const expectedPortableSections = computePortableToolsetSections(operation.capture)
  const expectedPortableToolset = computePortableToolsetSha256FromSections(expectedPortableSections)
  batchCasCategory(operation.store, 'page')
  for (let shardIndex = 0; shardIndex < sharded.shardCount; shardIndex++) {
    currentBatchLifetime()?.check()
    const {extractDir, blobPaths} = extractValidatedShardTar(sharded.shardTars[shardIndex], tempParent)
    try {
      const manifestBytes = await readRegularBytes(join(extractDir, 'shard-manifest.json'), 16 * 1024 * 1024)
      const manifest = parseBatchCanonical(manifestBytes, BatchShardManifestSchema)
      if (manifest.shardIndex !== shardIndex || manifest.shardCount !== sharded.shardCount) throw Error('BATCH_SHARD_INDEX_INVALID')
      if (manifest.portableToolsetSha256 !== expectedPortableToolset ||
          !same(manifest.portableToolsetSections, expectedPortableSections)) {
        const mismatched = PORTABLE_TOOLSET_SECTION_KEYS.filter(
          key => manifest.portableToolsetSections[key] !== expectedPortableSections[key],
        )
        emitBatchProgressLine(operation.base.origin.kind,
          `shard=${shardIndex + 1} of=${sharded.shardCount} toolset-mismatch sections=${mismatched.length ? mismatched.join(',') : 'digest'}`)
        throw Error('BATCH_SHARD_TOOLSET_MISMATCH')
      }
      const expectedShardBase = {
        ...operation.base,
        pins: {...operation.base.pins, toolsetSha256: manifest.base.pins.toolsetSha256},
      }
      if (!same(manifest.base, expectedShardBase)) throw Error('BATCH_SHARD_BASE_MISMATCH')
      const expectedSlice = registry.filter((_, idx) => idx % sharded.shardCount === shardIndex).map(p => p.pageId)
      const actualSlice = manifest.pages.map(p => p.pageId)
      if (actualSlice.length !== expectedSlice.length || actualSlice.some((id, idx) => id !== expectedSlice[idx])) {
        throw Error('BATCH_SHARD_SLICE_MISMATCH')
      }
      if (manifest.measurements.length !== manifest.pages.length) throw Error('BATCH_SHARD_MEASUREMENTS_INVALID')
      const measurementsById = new Map<string, BatchShardManifest['measurements'][number]>()
      for (const m of manifest.measurements) {
        if (measurementsById.has(m.pageId)) throw Error('BATCH_SHARD_MEASUREMENTS_INVALID')
        measurementsById.set(m.pageId, m)
      }
      if (manifest.pages.some(p => !measurementsById.has(p.pageId))) throw Error('BATCH_SHARD_MEASUREMENTS_INVALID')
      const expectedBlobPaths = manifest.blobs.map(ref => ref.path).sort()
      const sortedTarBlobs = [...blobPaths].sort()
      if (expectedBlobPaths.length !== sortedTarBlobs.length || expectedBlobPaths.some((p, idx) => p !== sortedTarBlobs[idx])) {
        throw Error('BATCH_SHARD_ARCHIVE_INVALID')
      }
      const shardBytes = new Map<string, Buffer>()
      for (const ref of manifest.blobs) {
        const raw = Buffer.from(await readRegularBytes(join(extractDir, ref.path), 64 * 1024 * 1024))
        if (raw.length !== ref.bytes || batchSha256(raw) !== ref.sha256) throw Error('BATCH_BLOB_BINDING_INVALID')
        shardBytes.set(ref.sha256, raw)
      }
      const readShardBlob = (ref: BatchBlobRef) => {
        const raw = shardBytes.get(ref.sha256)
        if (!raw || raw.length !== ref.bytes) throw Error('BATCH_MATERIAL_GRAPH_INCOMPLETE')
        return raw
      }
      const needsHeaderRebind = manifest.base.pins.toolsetSha256 !== operation.base.pins.toolsetSha256
      const shardReached = new Set<string>()
      const replacedHeaderShas = new Set<string>()
      const reboundHeaders = new Map<string, {ref: BatchBlobRef; bytes: Buffer}>()
      const validatedPages: {retained: RetainedPage; projected: BatchCompactPage; measurement: BatchShardManifest['measurements'][number]; namespaceRef: BatchBlobRef}[] = []
      let baseExisting = compactPages[0]?.existing
      for (const retained of manifest.pages) {
        if (!operation.active || operation.pages.has(retained.pageId)) invalid()
        if (retained.requestBytes < 1 || retained.responseBytes < 1) throw Error('BATCH_SHARD_MEASUREMENTS_INVALID')
        const m = measurementsById.get(retained.pageId)!
        if (m.responseBytes !== retained.responseBytes || m.materialBytes !== retained.materialRef.bytes ||
            m.responseBytes < 1 || m.materialBytes < 1 ||
            (m.authenticationMs !== undefined && m.authenticationMs > m.elapsedMs)) {
          throw Error('BATCH_SHARD_MEASUREMENTS_INVALID')
        }
        const materialBytes = readShardBlob(retained.materialRef)
        shardReached.add(retained.materialRef.sha256)
        const header = parseBatchCanonical(materialBytes, BatchPageMaterialHeaderSchema)
        if (batchDigest('material', header) !== retained.materialDigest) throw Error('BATCH_SHARD_MATERIAL_DIGEST_INVALID')
        const expectedShardRequest = BatchRenderRequestSchema.parse({
          kind: 'guides-batch-render-v1', origin: manifest.base.origin, session: manifest.base.session,
          pageId: retained.pageId, pins: manifest.base.pins,
          sourceRepository: operation.sourceRepository, devRepository: operation.devRepository,
        })
        const checked = validateBatchMaterial(header, expectedShardRequest, readShardBlob)
        for (const sha of checked.reached) shardReached.add(sha)
        let finalRetained: RetainedPage = retained
        let finalMeasurement = m
        let finalChecked = checked
        if (needsHeaderRebind) {
          const reboundHeader = BatchPageMaterialHeaderSchema.parse({...header, base: operation.base})
          const reboundBytes = Buffer.from(canonicalBytes(reboundHeader))
          const reboundRef = batchRef(reboundBytes)
          const reboundDigest = batchDigest('material', reboundHeader)
          const expectedAggregatorRequest = BatchRenderRequestSchema.parse({
            kind: 'guides-batch-render-v1', origin: operation.base.origin, session: operation.base.session,
            pageId: retained.pageId, pins: operation.base.pins,
            sourceRepository: operation.sourceRepository, devRepository: operation.devRepository,
          })
          finalChecked = validateBatchMaterial(reboundHeader, expectedAggregatorRequest, readShardBlob)
          replacedHeaderShas.add(retained.materialRef.sha256)
          reboundHeaders.set(reboundRef.sha256, {ref: reboundRef, bytes: reboundBytes})
          finalRetained = immutable({...retained, materialRef: reboundRef, materialDigest: reboundDigest})
          finalMeasurement = {...m, materialBytes: reboundRef.bytes}
        }
        const projected = compactMaterial(readShardBlob, finalChecked, baseExisting)
        baseExisting ??= projected.existing
        validatedPages.push({retained: finalRetained, projected, measurement: finalMeasurement, namespaceRef: finalChecked.config.namespaceRef})
      }
      if (shardReached.size !== manifest.blobs.length) throw Error('BATCH_SHARD_ORPHAN_BLOB')
      for (const item of validatedPages) onNamespace(item.namespaceRef)
      // Retain into EvidenceStore only after the entire shard graph passes validation with zero orphans.
      const retainedBlobs = new Map<string, {ref: BatchBlobRef; bytes: Buffer}>()
      for (const ref of manifest.blobs) {
        if (!replacedHeaderShas.has(ref.sha256)) retainedBlobs.set(ref.sha256, {ref, bytes: shardBytes.get(ref.sha256)!})
      }
      for (const [sha, entry] of reboundHeaders) retainedBlobs.set(sha, entry)
      const orderedBlobs = batchSorted([...retainedBlobs.values()], item => item.ref.sha256)
      await retainBlob.retainPage(orderedBlobs, item => item.bytes,
        () => { if (!operation.active) invalid() })
      for (const item of validatedPages) {
        compactPages.push(item.projected)
        operation.pages.set(item.retained.pageId, immutable(item.retained))
        measurement?.pages.push({...item.measurement})
      }
      if (measurement) {
        const wallMin = ((performance.now() - measurement.started) / 60_000).toFixed(1)
        emitBatchProgressLine(measurement.observation,
          `shard=${shardIndex + 1} of=${sharded.shardCount} done=${operation.pages.size} total=${registry.length} wall=${wallMin}m`)
      }
    } finally {
      rmSync(extractDir, {recursive: true, force: true})
    }
  }
}

async function collectOperation(operation: Operation, dependencyExport?: DependencyExport, sharded?: ShardedBatchImport): Promise<BatchMaterialCollection> {
  if (!operation.discovery) invalid()
  const compactPages: BatchCompactPage[] = []
  let verifiedNamespace: BatchBlobRef | undefined
  const measurement = operationMeasurements.get(operation.store)
  let phase: MaterialPhase = 'discovery-retention'
  let phaseStart = performance.now()
  let pageId: string | null = null
  const begin = async (next: MaterialPhase) => {
    phase = next
    phaseStart = performance.now()
    await checkpointBatchProgress(operation.store, phase, pageId)
  }
  try {
    await begin('discovery-retention')
    const discovery = readBatchDiscoveryCapture(operation.discovery)
    // The captured, ref-checked registry is authoritative for its locks. With no
    // interval to advance there can be no lock.next candidate or writer handoff.
    // An explicit dependency export still needs the per-page observations.
    const {report, ledger} = discovery
    if (!dependencyExport && report.status === 'provisional' && report.pages.length > 0 &&
        report.pages.every(page => page.oldNext === report.pins.source) &&
        ledger.length === 0 && report.seeds.length === 0 && report.changes.length === 0 &&
        report.dependencies.length === 0 && report.groups.length === 0) {
      return {status: 'no-group', reasons: []}
    }
    for (const evidence of discovery.evidence) {
      const stored = await writeOwnedBlob(operation.store, evidence.bytes)
      if (!operation.active || !same(stored, evidence.ref)) invalid()
      const reread = await operation.store.readBlob(stored)
      if (!operation.active || batchSha256(reread) !== stored.sha256 || reread.length !== stored.bytes) invalid()
    }
    const reportRef = await retainStructured(operation, discovery.report)
    const edgeLedgerRef = await retainStructured(operation, discovery.ledger.map(e => BatchEdgeSchema.parse(e)))
    const introductionOrderRef = await retainStructured(operation, discovery.introductionOrder)
    const discoveryObject = BatchDiscoveryCommitmentSchema.parse({base: operation.base, reportRef, edgeLedgerRef, introductionOrderRef})
    const discoveryDigest = batchDigest('discovery', discoveryObject), discoveryRef = await retainStructured(operation, discoveryObject)
    // Until a checked dependency index exists, every M registry page is a potentially joining probe.
    const registry = batchSorted(discovery.report.pages, p => p.pageId)
    const retainBlob = createPageBlobRetainer(operation.store)
    let workerFailure: {pageId: string; started: number} | undefined
    if (sharded) {
      await begin('shard-import')
      await importValidatedBatchShards(operation, registry, sharded, retainBlob, compactPages, measurement, namespaceRef => {
        if (verifiedNamespace && !same(verifiedNamespace, namespaceRef)) invalid()
        verifiedNamespace ??= namespaceRef
      })
    } else {
      await begin('launcher')
      const launcher = batchContentLauncher(await prepareTrustedLauncher(operation.capture, operation.store))
      try {
        await runBatchPagePipeline(registry, {
        signal: currentBatchLifetime()?.signal,
        async preflight(window) {
          pageId = window[0].pageId
          await begin('allocation')
          if (!operation.active) invalid()
          const lifetime = currentBatchLifetime()
          if (lifetime) {
            lifetime.check()
            await reserveBatchContentWindow(operation.store, {
              masterRepository: operation.capture.root, master: operation.base.pins.master,
              devRepository: operation.devRepository, dev: operation.base.pins.dev,
              sourceRepository: operation.sourceRepository,
            }, window.map(page => [page.current, page.oldNext, operation.base.pins.source]))
          }
          await begin('worker')
        },
        launchPair: operation.base.origin.kind === 'observed' && currentBatchLifetime() ? async ([first, second], signal) => {
          signal.throwIfAborted()
          const started = performance.now()
          const tickets = issueObservedContentPair(operation, first.pageId, second.pageId)
          try {
            const jobs = await launcher.runObservedBatchContentPair(tickets, signal)
            const measured = async (pageId: string, ticket: BatchContentTicket, job: Promise<BatchMeasuredChild>) => {
              try { return {ticket, child: await job, started} }
              catch (error) {
                if (!signal.aborted) workerFailure ??= {pageId, started}
                throw error
              }
            }
            return [measured(first.pageId, tickets[0], jobs[0]), measured(second.pageId, tickets[1], jobs[1])] as const
          } catch (error) {
            if (!signal.aborted) workerFailure ??= {pageId: first.pageId, started}
            throw error
          }
        } : undefined,
        async launch(page, signal) {
          const started = performance.now()
          try {
            signal.throwIfAborted()
            const ticket = issueContent(operation, page.pageId)
            const child = operation.base.origin.kind === 'observed'
              ? await launcher.runObservedBatchContent(ticket, signal)
              : await launcher.runReplayBatchContent(ticket, signal)
            return {ticket, child, started}
          } catch (error) {
            if (!signal.aborted) workerFailure ??= {pageId: page.pageId, started}
            throw error
          }
        },
        async retain(page, {ticket, child, started}) {
          pageId = page.pageId
          if (!operation.active) invalid()
          await begin('page-retention')
          const {retained, checked, authenticationMs} = await retainPage(operation, ticket, child, retainBlob)
          if (!operation.active) invalid()
          await begin('projection')
          if (verifiedNamespace && !same(verifiedNamespace, checked.config.namespaceRef)) invalid()
          const bySha = new Map(child.value.blobs.map(b => [b.ref.sha256, b]))
          const readWireBlob = (ref: BatchBlobRef) => {const b = bySha.get(ref.sha256); if (!b) invalid(); return decodeBatchBlob(ref, b.base64)}
          const projected = compactMaterial(readWireBlob, checked, compactPages[0]?.existing)
          verifiedNamespace ??= checked.config.namespaceRef
          compactPages.push(projected)
          const pageElapsedMs = Math.ceil(performance.now() - started)
          measurement?.pages.push({pageId: page.pageId, elapsedMs: pageElapsedMs,
            responseBytes: retained.responseBytes, materialBytes: retained.materialRef.bytes,
            ...(authenticationMs === undefined ? {} : {authenticationMs})})
          if (measurement) {
            const wallMin = ((performance.now() - measurement.started) / 60_000).toFixed(1)
            emitBatchProgressLine(measurement.observation,
              `page=${measurement.pages.length} total=${measurement.totalPages ?? registry.length} id=${page.pageId} elapsed=${(pageElapsedMs / 1000).toFixed(1)}s wall=${wallMin}m`)
          }
          if (dependencyExport) {
            try {
              const namespaceRef = checked.config.namespaceRef
              const bytes = canonicalBytes(buildBatchDependencyIndex(projected, {materialRef: retained.materialRef, namespaceRef}))
              if (bytes.length > BATCH_DEPENDENCY_PAGE_BYTES || dependencyExport.bytes + bytes.length > 8 * 1024 * 1024) throw Error('DEPENDENCY_EXPORT_LIMIT')
              const sha256 = batchSha256(bytes), path = `dependency-index-${sha256}.json`
              await operation.store.writeJournal(path, bytes)
              const reread = await operation.store.readJournal({path, sha256, bytes: bytes.length})
              if (!operation.active || !Buffer.from(reread).equals(Buffer.from(bytes))) invalid()
              dependencyExport.bytes += bytes.length
              dependencyExport.entries.push({pageId: page.pageId, path, sha256, bytes: bytes.length, namespaceSha256: namespaceRef.sha256, materialDigest: projected.materialDigest})
            } catch {
              dependencyExport.unavailable.push(page.pageId)
            }
          }
        },
      })
      } catch (error) {
        if (workerFailure) {
          phase = 'worker'
          pageId = workerFailure.pageId
          phaseStart = workerFailure.started
        } else if (measurement?.pages.some(page => page.pageId === pageId)) {
          pageId = null
        }
        throw error
      }
    }
    pageId = null
    await begin('closure')
    batchCasCategory(operation.store, 'other')
    if (operation.outstanding.size || operation.pages.size !== discovery.report.pages.length) invalid()
    const restorations = new Map<string, BatchRestoreProof>()
    const copies = new Map<string, BatchCopyProof>()
    const atLocks = new Map<string, BatchAtLockProof>()
    for (const edge of discovery.ledger) {
      const ref = edge.restorationRef
      if (ref && !restorations.has(ref.sha256)) restorations.set(ref.sha256,
        parseBatchCanonical(await operation.store.readBlob(ref), BatchRestoreProofSchema))
      const copy = edge.copyRef
      if (copy && !copies.has(copy.sha256)) copies.set(copy.sha256,
        parseBatchCanonical(await operation.store.readBlob(copy), BatchCopyProofSchema))
      const atLock = edge.atLockRef
      if (atLock && !atLocks.has(atLock.sha256)) atLocks.set(atLock.sha256,
        parseBatchCanonical(await operation.store.readBlob(atLock), BatchAtLockProofSchema))
    }
    const analysis = analyzeBatchClosure({report: discovery.report, ledger: discovery.ledger, history: discovery.introductionOrder, pages: compactPages, restorations, copies, atLocks})
    if (currentBatchLifetime()) {
      await writeBatchGroupsDiagnostics(operation.store, {kind: 'guides-batch-groups-v1', base: operation.base, selectedMembers: analysis.selected?.memberIds ?? [],
        waitingGroups: analysis.groups.filter(g => g !== analysis.selected).map(g => ({memberIds: g.memberIds,
          componentIds: g.componentIds, seedKeys: g.seedKeys, heldPages: g.dispositions.filter(d => d.disposition === 'held')
            .map(d => ({pageId: d.pageId, reasons: d.reasons}))})),
        consideredMembers: sorted(operation.pages.keys()), unmappedChanges: discovery.report.changes.filter(c => !c.pageIds?.length),
        deletedPaths: sorted(discovery.ledger.filter(e => e.newPath === null).map(e => e.oldPath!)), reasons: analysis.reasons, writeEligible: false, operations: []})
    }
    if (currentBatchLifetime() && isIsolatedBatchCandidateOrigin(operation.base.origin)) {
      await recordBatchDecision(operation.store, operation.base, analysis, compactPages)
    }
    if (analysis.reasons.length) return {status: 'held', reasons: analysis.reasons}
    const group = analysis.selected
    if (!group) return {status: 'no-group', reasons: []}
    const materialObject = BatchMaterialsSchema.parse({base: operation.base, pages: batchSorted([...operation.pages.values()], p => p.pageId)})
    const materialDigest = batchDigest('materials', materialObject), materialRoot = await retainStructured(operation, materialObject)
    const intervalRefs = []
    for (const pageId of group.memberIds) intervalRefs.push(await retainStructured(operation, BatchIntervalsSchema.parse({base: operation.base, pageId,
      intervals: discovery.report.pages.find(p => p.pageId === pageId)!.intervals, historyRef: compactPages.find(p => p.header.pageId === pageId)!.header.historyRef})))
    const obligationRefs = []
    for (const obligation of analysis.obligations) obligationRefs.push(await retainStructured(operation, BatchObligationSchema.parse({base: operation.base, ...obligation})))
    const closure = BatchClosureSchema.parse({base: operation.base, discoveryDigest, allMaterialDigest: materialDigest, memberIds: group.memberIds,
      consideredPageIds: sorted(operation.pages.keys()), componentIds: group.componentIds, seedKeys: group.seedKeys,
      intervalRefs: batchSorted(intervalRefs, r => r.sha256), obligationRefs: batchSorted(obligationRefs, r => r.sha256),
      adoptionRef: await retainStructured(operation, BatchAdoptionCommitmentSchema.parse({base: operation.base, dependencies: batchSorted(group.adoption, d => utf8(canonicalBytes(d)))})),
      namespaceRef: await retainStructured(operation, BatchEffectiveNamespaceSchema.parse({base: operation.base, destinations: batchSorted([...new Map(analysis.namespace.map(n => [utf8(canonicalBytes(n)), n])).values()], n => utf8(canonicalBytes(n)))})),
      dispositionsRef: await retainStructured(operation, BatchDispositionsSchema.parse({base: operation.base, pages: group.dispositions}))})
    const groupSha256 = batchDigest('closure', closure), closureRef = await retainStructured(operation, closure)
    const ticket = Object.freeze({}) as BatchMaterialClosureTicket
    const sealed = {base: operation.base, discoveryRef, discoveryDigest, materialRoot, materialDigest, closureRef, groupSha256,
      pages: immutable(group.memberIds.map(pageId => ({pageId, materialSha256: operation.pages.get(pageId)!.materialDigest}))),
      settledPages: immutable(materialObject.pages), sourceRepository: operation.sourceRepository, devRepository: operation.devRepository, capture: operation.capture, store: operation.store,
      replayFixtureBytes: operation.replayFixtureBytes && Uint8Array.from(operation.replayFixtureBytes)}
    ;(operation.base.origin.kind === 'observed' ? observedMaterialClosures : replayMaterialClosures).set(ticket, Object.freeze(sealed))
    return {status: 'material-complete', ticket, memberIds: immutable([...group.memberIds]), origin: operation.base.origin}
  } catch (error) {
    // No positive pointer or qualification result is produced by this read-only material slice.
    // Report only coordinator-owned phase and registry metadata, never child stderr or exception text.
    if (measurement) measurement.materialFailure = {phase, pageId, completedPages: compactPages.length,
      phaseElapsedMs: Math.ceil(performance.now() - phaseStart)}
    const message = error instanceof Error ? error.message : ''
    return {status: 'held', reasons: [/^[A-Z][A-Z0-9_]*$/.test(message) ? message : 'BATCH_MATERIAL_COLLECTION_FAILED']}
  } finally {
    operation.active = false; operation.outstanding.clear(); operation.pages.clear(); compactPages.length = 0
  }
}
/** Fixed observed factory: no pins, pages, run, mode, API/store or launch function can be supplied. */
export async function collectObservedBatchMaterial(options: {sourceRepository: string; out: string}): Promise<BatchMaterialCollection> {
  if (Object.keys(options).sort().join(',') !== 'out,sourceRepository') invalid()
  const {resolveCommit} = await import('./git')
  const commit = await resolveCommit(toolingRoot)
  const capture = await captureTrustedToolset({root: toolingRoot, commit, cwd: toolingRoot})
  const store = await initializeEvidence({root: options.out, repositories: [toolingRoot, options.sourceRepository], owner: 'guides-batch-material', maxBytes: 64 * 1024 * 1024})
  const discovery = await observeBatchDiscovery({zdocRepository: toolingRoot, sourceRepository: options.sourceRepository, tools: commit})
  return collectOperation(observedOperation({capture, store, discovery, sourceRepository: options.sourceRepository, devRepository: toolingRoot}))
}
/** Replay inputs can choose fixtures, but cannot enter the observed ticket/receipt family. */
export async function collectReplayBatchMaterial(options: {sourceRepository: string; out: string; zdocRepository: string;
  capture: TrustedToolsetCapture; fixtureBytes: Uint8Array; replayClockMs: number}, seam: BatchGitHubTestSeam): Promise<BatchMaterialCollection> {
  const provenance = describeTrustedToolset(options.capture)
  const store = await initializeEvidence({root: options.out, repositories: [options.capture.root, options.zdocRepository, options.sourceRepository], owner: 'guides-batch-replay', maxBytes: 64 * 1024 * 1024})
  const discovery = await replayBatchDiscovery({zdocRepository: options.zdocRepository, sourceRepository: options.sourceRepository, tools: provenance.commit},
    {fixtureBytes: options.fixtureBytes, replayClockMs: options.replayClockMs}, seam)
  return collectOperation(replayOperation({capture: options.capture, store, discovery, sourceRepository: options.sourceRepository, devRepository: options.zdocRepository, replayFixtureBytes: Uint8Array.from(options.fixtureBytes)}))
}

import {constants as fsConstants, lstatSync, type BigIntStats} from 'node:fs'
import {open, lstat} from 'node:fs/promises'
import {join, dirname, basename} from 'node:path'
import {BatchScopeSchema, BatchQualifierRequestSchema, BatchQualificationSchema, BatchReceiptsRootSchema, BatchQualifiedPinsSchema,
  BatchQualifiedReportSchema, BatchCollectionIndexSchema, BatchCollectionPointerSchema, BatchVerifyControlSchema, BatchReplayFixtureSchema,
  type BatchScope, type BatchQualifierRequest, type BatchVerifyControl, type BatchReplayFixture, type BatchQualification} from './batch-collection-contract'
import {acquireBatchRunLease, type BatchRunLease} from './guides-lifecycle-transport'
import {createOwnedDirectory, readRegularBytes} from './evidence'
import {takeMeasuredBatchQualification, type BatchQualifiedChild} from './toolset'
import {BatchGitStore, batchBudget} from './batch-source'
import {resolveCommit} from './git'
import {recheckBatchSourceHead, recheckBatchStoreHeads} from './batch-source'

declare const qualificationTicketBrand: unique symbol
export type BatchQualificationLaunchTicket = {readonly [qualificationTicketBrand]: true}
declare const verifierTicketBrand: unique symbol
export type BatchVerifierLaunchTicket = {readonly [verifierTicketBrand]: true}
interface QualificationOperation {active: boolean; sealed: SealedMaterialClosure; scope: BatchScope; request: BatchQualifierRequest; lease: BatchRunLease; verifyOwned: () => Promise<void>}
const qualifierLaunches = new WeakMap<object, {operation: QualificationOperation; claimed: boolean}>()
const verifierLaunches = new WeakMap<object, {operation: QualificationOperation; claimed: boolean; control: BatchVerifyControl; rootFd: number; blobsFd: number; parentFd?: number; rootName?: string; finalize?: (signal: AbortSignal) => Promise<number>}>()
export function consumeBatchQualifierLaunch(ticket: BatchQualificationLaunchTicket, capture: TrustedToolsetCapture, store: EvidenceStore, kind: BatchOrigin['kind']) {
  const launch = qualifierLaunches.get(ticket)
  if (!launch || launch.claimed || !launch.operation.active || launch.operation.sealed.capture !== capture || launch.operation.sealed.store !== store || launch.operation.scope.base.origin.kind !== kind) {
    if (launch) launch.operation.active = false
    invalid()
  }
  launch.claimed = true
  return {request: launch.operation.request, broker: launch.operation.lease.broker}
}
export function consumeBatchVerifierLaunch(ticket: BatchVerifierLaunchTicket, capture: TrustedToolsetCapture, store: EvidenceStore) {
  const launch = verifierLaunches.get(ticket)
  if (!launch || launch.claimed || !launch.operation.active || launch.operation.sealed.capture !== capture || launch.operation.sealed.store !== store) {
    if (launch) launch.operation.active = false
    invalid()
  }
  launch.claimed = true
  return {control: launch.control, rootFd: launch.rootFd, blobsFd: launch.blobsFd, parentFd: launch.parentFd, rootName: launch.rootName, finalize: launch.finalize}
}
export type BatchQualifiedCollection = {status: 'held'; reasons: readonly string[]} | {status: 'verified'; origin: BatchOrigin;
  indexRef: BatchBlobRef; indexDigest: string; qualifierRef: BatchBlobRef; qualifierDigest: string; controlDigest: string;
  measurement: {qualifier: Omit<RetainedPage, 'pageId' | 'materialRef' | 'materialDigest'>; settlement: BatchQualifiedChild['settlement']; verifierSettlement: BatchQualifiedChild['settlement']}}

declare const candidateLaunchBrand: unique symbol
export type BatchCandidateLaunchTicket = {readonly [candidateLaunchBrand]: true}
type LiveCandidateLaunch = {control: BatchVerifyControl; evidence: EvidenceStore; repository: string;
  git: string; closureBytes: Uint8Array; toolset: TrustedToolsetCapture['material']; budget: () => void; reserve: (bytes?: number, entries?: number) => Promise<void>;
  handoffCollection?: ReturnType<typeof BatchCollectionPointerSchema.parse>}
type CandidatePreparation = 'local' | 'handoff'
type PreparedCandidate = {candidate: import('./batch-candidate').LocalBatchCandidate; handoff?: BatchBlobRef}
const verifiedCompletions = new WeakMap<object, {launch: LiveCandidateLaunch; recheck: (prepared: PreparedCandidate) => Promise<() => void>}>()
const candidateLaunches = new WeakMap<BatchCandidateLaunchTicket, LiveCandidateLaunch>()

export function consumeBatchCandidateLaunch(ticket: BatchCandidateLaunchTicket) {
  const launch = candidateLaunches.get(ticket)
  if (!launch) invalid()
  candidateLaunches.delete(ticket)
  launch.budget()
  return launch
}

async function buildCompletedCandidate(qualified: Extract<BatchQualifiedCollection, {status: 'verified'}>, kind: BatchOrigin['kind'], preparation: CandidatePreparation) {
  const completed = verifiedCompletions.get(qualified)
  if (!completed || completed.launch.control.base.origin.kind !== kind) invalid()
  verifiedCompletions.delete(qualified)
  const {launch} = completed
  launch.budget()
  const ticket = Object.freeze({}) as BatchCandidateLaunchTicket
  const {prepareQualifiedBatchCandidate, prepareQualifiedBatchCandidateHandoff} = await import('./batch-candidate')
  candidateLaunches.set(ticket, launch)
  const prepared: PreparedCandidate = preparation === 'handoff'
    ? await prepareQualifiedBatchCandidateHandoff(ticket)
    : {candidate: await prepareQualifiedBatchCandidate(ticket)}
  const checkPaths = await completed.recheck(prepared)
  launch.budget()
  return {...prepared, checkPaths}
}

function boundedBatchWorkerReason(error: unknown, fallback: string): string {
  if (error instanceof Error && error.name === 'ZodError') return fallback + '_SCHEMA'
  const message = error instanceof Error ? error.message : ''
  if (/^[A-Z][A-Z0-9_]*$/.test(message)) return message
  if (message === 'Guides worker timeout') return 'BATCH_QUALIFICATION_TIMEOUT'
  if (message === 'Guides worker output exceeds byte bound') return 'BATCH_WORKER_OUTPUT_LIMIT'
  if (message === 'Guides worker input exceeds byte bound') return 'BATCH_WORKER_INPUT_LIMIT'
  const firstLine = message.trim().split('\n', 1)[0] ?? ''
  const upperCode = /^Guides worker failed: (?:Error: )?([A-Z][A-Z0-9_]{1,64})$/.exec(firstLine)
  if (upperCode) return upperCode[1]
  const pyExc = /^Guides worker failed: ([A-Za-z][A-Za-z0-9]{0,32}(?:Error|Exception))$/.exec(firstLine)
  if (pyExc) return 'BATCH_VERIFIER_EXC_' + pyExc[1].toUpperCase()
  return fallback
}

async function qualifyMaterialTicket(ticket: BatchMaterialClosureTicket, kind: BatchOrigin['kind'], publish = false, preparation?: CandidatePreparation): Promise<BatchQualifiedCollection> {
  const map = kind === 'observed' ? observedMaterialClosures : replayMaterialClosures, sealed = map.get(ticket)
  // Retire synchronously before lease reads/capture/launch. Failure never permits retry.
  if (!sealed) return {status: 'held', reasons: ['BATCH_LAUNCH_BINDING_INVALID']}
  map.delete(ticket)
  let operation: QualificationOperation | undefined
  const stage = {current: 'LEASE'}
  try {
    const {base, capture, store} = sealed, provenance = describeTrustedToolset(capture)
    if (base.origin.kind !== kind || provenance.commit !== base.pins.master || base.pins.trustedTools !== base.pins.master || provenance.root !== capture.root) invalid()
    if (kind === 'observed' && (preparation !== undefined) !== isIsolatedBatchCandidateOrigin(base.origin)) invalid()
    let replay: BatchReplayFixture | undefined
    if (kind === 'replay') {
      if (!sealed.replayFixtureBytes || base.origin.kind !== 'replay' || batchSha256(sealed.replayFixtureBytes) !== base.origin.fixtureSha256) invalid()
      replay = parseBatchCanonical(sealed.replayFixtureBytes, BatchReplayFixtureSchema)
    }
    const lease = await acquireBatchRunLease(store, replay)
    const {verifyBatchPinsFreshness} = await import('./batch-github')
    await verifyBatchPinsFreshness({master: base.pins.master, dev: base.pins.dev, source: base.pins.source}, replay?.pins, currentBatchLifetime()?.signal)
    if (await resolveCommit(capture.root) !== base.pins.master) throw Error('BATCH_PIN_CHANGED')
    await recheckBatchSourceHead(sealed.sourceRepository, base.pins.source)
    if (replay) await verifyBatchReplayHeads(sealed.devRepository, base.pins)
    const scope = immutable(BatchScopeSchema.parse({base, run: lease.run, discoveryRef: sealed.discoveryRef, discoveryDigest: sealed.discoveryDigest,
      materialRoot: sealed.materialRoot, materialDigest: sealed.materialDigest, closureRef: sealed.closureRef, groupSha256: sealed.groupSha256, pages: sealed.pages}))
    const temporary = await createOwnedDirectory(store)
    const request = immutable(BatchQualifierRequestSchema.parse({kind: 'guides-batch-qualify-v1', scope, sourceRepository: sealed.sourceRepository,
      devRepository: sealed.devRepository, temporaryRoot: temporary.root, archives: lease.archives}))
    operation = {active: true, sealed, scope, request, lease, verifyOwned: temporary.verify}
    // This parameterless closure is the only route from sealed material to a
    // qualifier. Neither scope/run nor child identity is supplied by its caller.
    let started = false
    const qualifier = Object.freeze({async qualify() {
      if (started || !operation!.active) invalid()
      started = true
      return executeQualification(operation!, publish, preparation, stage)
    }})
    return await qualifier.qualify()
  } catch (error) {
    return {status: 'held', reasons: [boundedBatchWorkerReason(error, 'BATCH_QUALIFICATION_FAILED_' + stage.current)]}
  } finally {if (operation) operation.active = false}
}
/** Internal fixed coordinator consumers. Public Task 4 entry never exposes a ticket. */
export const qualifyObservedBatchMaterial = (ticket: BatchMaterialClosureTicket) => qualifyMaterialTicket(ticket, 'observed')
export const qualifyReplayBatchMaterial = (ticket: BatchMaterialClosureTicket) => qualifyMaterialTicket(ticket, 'replay')

async function executeQualification(operation: QualificationOperation, publish: boolean, preparation?: CandidatePreparation, stage = {current: 'QUALIFY'}): Promise<BatchQualifiedCollection> {
  stage.current = 'QUALIFY'
  const {sealed, scope, request, lease} = operation, {store, capture} = sealed
  const check = () => {currentBatchLifetime()?.check(); if (!operation.active) invalid()}
  const retain = async (bytes: Uint8Array) => {
    check(); if (bytes.length > 64 * 1024 * 1024) throw Error('BATCH_CAS_BLOB_LIMIT')
    const ref = await writeOwnedBlob(store, bytes); check()
    const reread = await store.readBlob(ref); check()
    if (!Buffer.from(bytes).equals(Buffer.from(reread))) invalid()
    return ref
  }
  const object = (value: unknown) => retain(canonicalBytes(value))
  const scopeRef = await object(scope), scopeDigest = batchDigest('scope', scope)
  const launcher = batchContentLauncher(await prepareTrustedLauncher(capture, store)); check()
  const ticket = Object.freeze({}) as BatchQualificationLaunchTicket
  qualifierLaunches.set(ticket, {operation, claimed: false})
  // ZIP copy + tar + extraction can coexist. Keep authenticated stricter
  // component limits; reserve metadata for every possible tar entry too.
  await reserveBatchAllocation(store, 256 * 1024 ** 2 + 512 * 1024 ** 2 + 512 * 1024 ** 2 + 1024 ** 2, 20_010)
  const child = scope.base.origin.kind === 'observed' ? await launcher.runObservedBatchQualification(ticket, currentBatchLifetime()?.signal) : await launcher.runReplayBatchQualification(ticket, currentBatchLifetime()?.signal)
  check()
  const measured = takeMeasuredBatchQualification(child, ticket, capture, store), requestBytes = canonicalBytes(request)
  if (measured.requestSha256 !== batchSha256(requestBytes) || measured.requestBytes !== requestBytes.length) invalid()
  const q = BatchQualificationSchema.parse(child.value), raw = canonicalBytes(q)
  if (raw.length !== measured.responseBytes || batchSha256(raw) !== measured.responseSha256 || q.scopeDigest !== scopeDigest ||
    !same(q.base, scope.base) || !same(q.run, scope.run) || !same(q.sourceArtifact, lease.source) || !same(q.publicationArtifact, lease.publication) ||
    !same(q.selectionArtifact ?? null, lease.selection ?? null) ||
    q.method.trustedTools !== scope.base.pins.master || q.method.producer !== scope.run.head || q.rows.length !== scope.pages.length) invalid()
  // Settle the independent stream/profile roots before constructing or reading I.
  batchCasCategory(store, 'qualifier')
  const qualifierRef = await retain(raw), qualifierDigest = batchDigest('qualifier', q), profileDigest = q.method.profileSha256
  stage.current = 'RECEIPTS'
  const dev = await BatchGitStore.open(sealed.devRepository, batchBudget()); check()
  const receipts = []
  const outputPaths = new Set<string>()
  const normalizedRowSources = new Set(q.rows.map(row => row.controlPlaneSource ?? 'feishu-snapshot'))
  const exactRowSources = new Set(q.rows.map(row => row.controlPlaneSource))
  if (normalizedRowSources.size !== 1 || exactRowSources.size !== 1) invalid()
  const batchControlPlaneSource = [...normalizedRowSources][0]
  for (const [i, row] of q.rows.entries()) {
    if (row.pageId !== scope.pages[i].pageId || row.materialDigest !== scope.pages[i].materialSha256 || !same(row.method, q.method) ||
      row.runId !== scope.run.id || row.attempt !== 1 || row.sampledDev !== scope.base.pins.dev || row.target !== scope.base.pins.source || row.observedTrackHead !== scope.base.pins.source) invalid()
    const original = sealed.settledPages.find(p => p.pageId === row.pageId)
    if (!original || original.materialDigest !== row.materialDigest) invalid()
    const header = parseBatchCanonical(await store.readBlob(original.materialRef), BatchPageMaterialHeaderSchema); check()
    if (batchDigest('material', header) !== row.materialDigest || !same(header.base, scope.base) || header.current !== row.current || header.oldNext !== row.oldNext || !same(header.targets, row.configuredTargets)) invalid()
    const pageConfig = parseBatchCanonical(await store.readBlob(header.configRef), BatchConfigSchema); check()
    const pageNamespace = parseBatchCanonical(await store.readBlob(pageConfig.namespaceRef), BatchNamespaceSchema); check()
    if ((pageNamespace.controlPlaneSource ?? 'feishu-snapshot') !== batchControlPlaneSource ||
      pageNamespace.controlPlaneSource !== row.controlPlaneSource) invalid()
    const outputs = []
    const readReceipt = (commit: string) => batchControlPlaneSource === 'git-toc'
      ? dev.guidesReceipt(commit, row.pageId, row.receiptPath)
      : dev.file(commit, row.receiptPath)
    const receipt = await readReceipt(row.sampledDev); check()
    if (receipt.oid !== row.receiptOid || receipt.bytes.length !== row.receiptBytes || batchSha256(receipt.bytes) !== row.receiptSha256) invalid()
    for (const commit of new Set([row.resultSha, ...(row.outcomeKind === 'reused' ? [row.baseline] : [])])) {
      const originalBytes = await readReceipt(commit); check()
      if (originalBytes.oid !== row.receiptOid || !Buffer.from(originalBytes.bytes).equals(Buffer.from(receipt.bytes))) invalid()
    }
    const receiptRef = await retain(receipt.bytes)
    for (const output of row.outputTuples) {
      if (outputPaths.has(output.path)) throw Error('BATCH_DUPLICATE_OUTPUT_PATH')
      outputPaths.add(output.path)
      const file = await dev.file(row.sampledDev, output.path); check()
      if (file.oid !== output.oid || file.bytes.length !== output.bytes || batchSha256(file.bytes) !== output.sha256) invalid()
      for (const commit of new Set([row.resultSha, ...(row.outcomeKind === 'reused' ? [row.baseline] : [])])) {
        const originalBytes = await dev.file(commit, output.path); check()
        if (originalBytes.oid !== output.oid || !Buffer.from(originalBytes.bytes).equals(Buffer.from(file.bytes))) invalid()
      }
      outputs.push({manual: output.manual, path: output.path, ref: await retain(file.bytes)})
    }
    receipts.push({pageId: row.pageId, recordId: row.recordId, receiptPath: row.receiptPath, receiptRef, outputs})
  }
  await dev.verify(); check()
  const receiptsRoot = BatchReceiptsRootSchema.parse({base: scope.base, scopeDigest, qualifierRawSha256: qualifierRef.sha256,
    ...(batchControlPlaneSource === 'git-toc' ? {controlPlaneSource: 'git-toc' as const} : {}), pages: receipts})
  const closure = parseBatchCanonical(await store.readBlob(scope.closureRef), BatchClosureSchema); check()
  if (batchDigest('closure', closure) !== scope.groupSha256 || !same(closure.memberIds, scope.pages.map(p => p.pageId))) invalid()
  const dispositions = parseBatchCanonical(await store.readBlob(closure.dispositionsRef), BatchDispositionsSchema); check()
  batchCasCategory(store, 'other')
  const pages = []
  for (const row of q.rows) {
    const disposition = dispositions.pages.find(p => p.pageId === row.pageId)
    if (!disposition || disposition.disposition === 'held' || disposition.reasons.length) invalid()
    const refs = receiptsRoot.pages.find(p => p.pageId === row.pageId)!, material = sealed.settledPages.find(p => p.pageId === row.pageId)!
    const pinsRef = await object(BatchQualifiedPinsSchema.parse({kind: 'guides-batch-qualified-pins-v1', base: scope.base, pageId: row.pageId,
      materialDigest: row.materialDigest, groupSha256: scope.groupSha256, row, receiptRef: refs.receiptRef, outputRefs: refs.outputs}))
    const reportRef = await object(BatchQualifiedReportSchema.parse({kind: 'guides-batch-qualified-report-v1', base: scope.base, pageId: row.pageId,
      materialDigest: row.materialDigest, groupSha256: scope.groupSha256, targets: row.configuredTargets, pins: scope.base.pins,
      disposition: disposition.disposition, supportRefs: batchSorted([material.materialRef], r => r.sha256)}))
    pages.push({pageId: row.pageId, materialDigest: row.materialDigest, disposition: disposition.disposition, reportRef, pinsRef})
  }
  stage.current = 'INDEX'
  const index = BatchCollectionIndexSchema.parse({kind: 'guides-batch-collection-index-v1', base: scope.base, run: scope.run, discoveryRef: scope.discoveryRef,
    discoveryDigest: scope.discoveryDigest, scopeDigest, closureRef: scope.closureRef, groupSha256: scope.groupSha256, materialRoot: scope.materialRoot,
    materialDigest: scope.materialDigest, qualifierRef, qualifierDigest, method: q.method, receiptsRoot, pages, obligationsRef: closure.obligationRefs, writeEligible: false, operations: []})
  const indexRef = await object(index), indexDigest = batchDigest('index', index)
  await operation.verifyOwned(); check()
  const root = await open(store.root, fsConstants.O_RDONLY | fsConstants.O_DIRECTORY | fsConstants.O_NOFOLLOW)
  const blobs = await open(join(store.root, 'blobs'), fsConstants.O_RDONLY | fsConstants.O_DIRECTORY | fsConstants.O_NOFOLLOW)
  const parent = await open(dirname(store.root), fsConstants.O_RDONLY | fsConstants.O_DIRECTORY | fsConstants.O_NOFOLLOW)
  try {
    const rootStat = await root.stat({bigint: true}), blobsStat = await blobs.stat({bigint: true}); check()
    const identity = (stat: {dev: bigint; ino: bigint}) => ({dev: String(stat.dev), ino: String(stat.ino)})
    if (!rootStat.isDirectory() || !blobsStat.isDirectory()) invalid()
    const control = immutable(BatchVerifyControlSchema.parse({kind: 'guides-batch-verify-control-v1', base: scope.base, run: scope.run,
      discoveryRef: scope.discoveryRef, discoveryDigest: scope.discoveryDigest, closureRef: scope.closureRef, groupSha256: scope.groupSha256,
      materialRoot: scope.materialRoot, materialDigest: scope.materialDigest, scopeRef, scopeDigest,
      qualifierRequestSha256: measured.requestSha256, qualifierRequestBytes: measured.requestBytes, qualifierRef, qualifierDigest, profileDigest,
      receiptsRoot, indexRef, indexDigest, rootIdentity: identity(rootStat), blobsIdentity: identity(blobsStat)}))
    if (canonicalBytes(control).length > 65536) throw Error('BATCH_CONTROL_LIMIT')
    async function verifyFresh(signal?: AbortSignal) {
      const replay = scope.base.origin.kind === 'replay' ? parseBatchCanonical(sealed.replayFixtureBytes!, BatchReplayFixtureSchema) : undefined
      if (replay && !replay.finalPass) throw Error('BATCH_FINAL_REPLAY_MISSING')
      const {verifyBatchFinalFreshness} = await import('./batch-github')
      await verifyBatchFinalFreshness({skipped: q.skipped, gitPublication: q.gitPublication, scanStartMs: q.scanStartMs, sourceJobId: q.rows[0].sourceJobId, run: scope.run,
        sourceArtifact: q.sourceArtifact, publicationArtifact: q.publicationArtifact, selectionArtifact: q.selectionArtifact, pins: scope.base.pins}, collectionClock(scope.base.origin), replay?.finalPass, signal)
      await operation.verifyOwned()
      if (await resolveCommit(capture.root) !== scope.base.pins.master) throw Error('BATCH_PIN_CHANGED')
      await recheckBatchSourceHead(sealed.sourceRepository, scope.base.pins.source)
      if (replay) await verifyBatchReplayHeads(sealed.devRepository, scope.base.pins)
      const decisionTime = collectionClock(scope.base.origin)
      if (decisionTime - q.scanStartMs > 36 * 3600_000 || q.scanStartMs - decisionTime > 5 * 60_000) throw Error('BATCH_FRESHNESS_EXPIRED')
    }
    const verifierTicket = Object.freeze({}) as BatchVerifierLaunchTicket
    verifierLaunches.set(verifierTicket, {operation, claimed: false, control, rootFd: root.fd, blobsFd: blobs.fd,
      ...(publish ? {parentFd: parent.fd, rootName: basename(store.root), finalize: async (signal: AbortSignal) => {
        check(); await operation.verifyOwned(); check()
        await verifyFresh(signal)
        check()
        const sampled = performance.now()
        const remaining = q.scanStartMs + 36 * 3600_000 - collectionClock(scope.base.origin)
        if (!Number.isSafeInteger(remaining) || remaining < 1) throw Error('BATCH_FRESHNESS_EXPIRED')
        if (completionValidity.has(store)) invalid()
        completionValidity.set(store, {deadline: sampled + remaining, scanStartMs: q.scanStartMs, origin: scope.base.origin})
        return remaining
      }} : {})})
    stage.current = 'VERIFY'
    await reserveBatchAllocation(store, 16 * 1024 ** 2 + 65536, 3)
    let verified
    try {
      verified = await launcher.runBatchVerifier(verifierTicket, currentBatchLifetime()?.signal)
      check(); if (publish) assertCompletionValidity(store)
      await operation.verifyOwned(); check()
      if (!same(identity(await lstat(store.root, {bigint: true})), control.rootIdentity) || !same(identity(await lstat(join(store.root, 'blobs'), {bigint: true})), control.blobsIdentity)) invalid()
      if (publish) assertCompletionValidity(store)
    }
    catch (error) {
      // A durable descriptor is never a completed live grant. Unknown terminal
      // outcomes stop here, retain diagnostics and can never resume this root.
      if (completionValidity.has(store) || await lstat(join(store.root, 'index.json')).then(() => true, () => false)) throw Error('PUBLICATION_OUTCOME_UNCONFIRMED', {cause: error})
      throw error
    }
    const result = immutable({status: 'verified' as const, origin: scope.base.origin, indexRef, indexDigest, qualifierRef,
      qualifierDigest, controlDigest: batchDigest('control', control),
      measurement: {qualifier: measured, settlement: child.settlement, verifierSettlement: verified.settlement}})
    if (publish && preparation) {
      stage.current = 'POINTER'
      const budget = () => assertCompletionValidity(store)
      const reread = parseBatchCanonical(await store.readBlob(indexRef), BatchCollectionIndexSchema)
      if (batchDigest('index', reread) !== indexDigest || !same(reread, index)) invalid()
      budget()
      const pointerPath = join(store.root, 'index.json'), archivePath = join(store.root, 'collection.zip')
      const stamp = (stat: BigIntStats) => ({...identity(stat), mode: String(stat.mode), size: String(stat.size),
        links: String(stat.nlink), modified: String(stat.mtimeNs), changed: String(stat.ctimeNs)})
      const sameNamed = (path: string, pinned: BigIntStats) => same(stamp(lstatSync(path, {bigint: true})), stamp(pinned))
      const pointerStat = await lstat(pointerPath, {bigint: true}), archiveStat = await lstat(archivePath, {bigint: true})
      const pointerBytes = await readRegularBytes(pointerPath, 65536)
      const pointer = parseBatchCanonical(pointerBytes, BatchCollectionPointerSchema)
      const archive = await readRegularBytes(archivePath, pointer.archive.bytes)
      if (!same(pointer.origin, scope.base.origin) || pointer.controlDigest !== result.controlDigest ||
        !same(pointer.indexRef, indexRef) || pointer.indexDigest !== indexDigest ||
        !same(pointer.archive.members, ['index.json', 'qualification.json', ...index.pages.flatMap(p =>
          [`pages/${p.pageId}/report.json`, `pages/${p.pageId}/pins.json`])]) ||
        archive.length !== pointer.archive.bytes || batchSha256(archive) !== pointer.archive.sha256 ||
        !sameNamed(pointerPath, pointerStat) || !sameNamed(archivePath, archiveStat)) invalid()
      budget()
      const launch: LiveCandidateLaunch = {control, evidence: store, repository: sealed.devRepository,
        git: describeTrustedToolset(capture).git, closureBytes: capture.bytes, toolset: capture.material,
        budget, reserve: (bytes = 0, entries) => reserveBatchAllocation(store, bytes, entries),
        ...(preparation === 'handoff' ? {handoffCollection: pointer} : {})}
      verifiedCompletions.set(result, {launch, async recheck({candidate, handoff}) {
        budget()
        const signal = currentBatchLifetime()?.signal
        const root = await open(store.root, fsConstants.O_RDONLY | fsConstants.O_DIRECTORY | fsConstants.O_NOFOLLOW)
        try {
          const blobs = await open(join(store.root, 'blobs'), fsConstants.O_RDONLY | fsConstants.O_DIRECTORY | fsConstants.O_NOFOLLOW)
          try {
            if (!same(identity(await root.stat({bigint: true})), control.rootIdentity) ||
              !same(identity(await blobs.stat({bigint: true})), control.blobsIdentity)) invalid()
            const operationForReadback = {...operation, active: true}
            const ticket = Object.freeze({}) as BatchVerifierLaunchTicket
            verifierLaunches.set(ticket, {operation: operationForReadback, claimed: false, control, rootFd: root.fd, blobsFd: blobs.fd})
            try {
              // Re-authenticate the complete retained graph, including unselected material,
              // receipt/output bytes and discovery/closure leaves, after the local work.
              await launcher.runBatchVerifier(ticket, signal)
            } finally {
              operationForReadback.active = false
              verifierLaunches.delete(ticket)
            }
            await verifyFresh(signal)
            const refs = [indexRef, candidate.binding, candidate.plan, ...(candidate.status === 'candidate' ? [candidate.proof, candidate.seal] : []),
            ...(handoff ? [handoff] : [])]
            const retained = []
            for (const ref of refs) {
              const path = join(store.root, ref.path), before = await lstat(path, {bigint: true})
              await store.readBlob(ref)
              if (!sameNamed(path, before)) invalid()
              retained.push({path, before})
            }
            const checkPaths = () => {
              if (!same(identity(lstatSync(store.root, {bigint: true})), control.rootIdentity) ||
                !same(identity(lstatSync(join(store.root, 'blobs'), {bigint: true})), control.blobsIdentity) ||
                !sameNamed(pointerPath, pointerStat) || !sameNamed(archivePath, archiveStat) ||
                retained.some(({path, before}) => !sameNamed(path, before))) invalid()
            }
            checkPaths()
            budget()
            return checkPaths
          } finally {await blobs.close()}
        } finally {await root.close()}
      }})
    }
    return result
  } finally {
    try {
      const closed = await Promise.allSettled([parent.close(), blobs.close(), root.close()])
      const failure = closed.find((item): item is PromiseRejectedResult => item.status === 'rejected')
      if (failure) throw failure.reason
      if (publish && completionValidity.has(store)) assertCompletionValidity(store)
    } catch (cause) {
      if (publish && completionValidity.has(store)) throw Error('PUBLICATION_OUTCOME_UNCONFIRMED', {cause})
      throw cause
    }
  }
}

/** Separate bounded boundary probes, never a new/reset profile transaction.
 * Only these two fixed local refs are permitted; operator refs are not accepted. */
export async function verifyBatchReplayHeads(repository: string, pins: {master: string; dev: string}) {
  await recheckBatchStoreHeads(repository, pins)
}

import {BATCH_OPERATION_LIFETIME_MS, withBatchLifetime, currentBatchLifetime, bindBatchResources, batchCasCategory, reserveBatchAllocation,
  batchResourceMeasurement, batchAllocatedTree, checkBatchAllocation} from './evidence'
import {statfs, realpath} from 'node:fs/promises'
import {resolve, relative, isAbsolute} from 'node:path'
import {Worker} from 'node:worker_threads'
import {reserveBatchContentWindow} from './batch-source'
export type BatchCollectionResult = Readonly<{kind: 'guides-batch-collection-v1'; observation: 'observed' | 'replay';
  status: 'collected' | 'held' | 'no-group'; writeEligible: false; operations: readonly []; reasons: readonly string[]; index: BatchBlobRef | null;
  localCandidate?: import('./batch-candidate').LocalBatchCandidate}>
type BatchHandoffResult = BatchCollectionResult & Readonly<{handoff?: BatchBlobRef}>
/** Samples are explicitly observations, never an OS lifetime maximum. Disk walks
 * do not serialize RSS ticks; each channel records its own gaps and failures. */
function sampleBatchOperation(root: string) {
  // A dedicated thread keeps the sampling clock independent of synchronous
  // canonicalization/hash work in the coordinator. Its only child is fixed ps,
  // with a credential-free environment and a bounded response.
  const worker = new Worker(`
    const {parentPort,workerData}=require('node:worker_threads');
    const {execFile}=require('node:child_process'),{promisify}=require('node:util');
    const {lstatSync,readdirSync}=require('node:fs'),{join}=require('node:path');
    const {setImmediate:yieldTurn}=require('node:timers/promises');
    const exec=promisify(execFile),start=performance.now(),groups=new Set();
    let stopped=false,rssWork,diskWork,lastRss=start,lastDisk=start,rssCount=0,diskCount=0,rssPeak=0,diskPeak=0,rssGap=0,diskGap=0,errors=0;
    // Batch local metadata reads on the sampler's own thread. Yield frequently
    // so disk measurements never monopolize the RSS and stop callbacks.
    async function disk(){
      let size=0,count=0,path=workerData.root,nextYield=performance.now()+4;
      const parents=[];
      while(path!==undefined){
        if(++count>100000)throw Error('entries');
        const st=lstatSync(path);
        size+=st.blocks*512+4096;
        if(st.isDirectory())parents.push({path,names:readdirSync(path)[Symbol.iterator]()});
        path=undefined;
        while(path===undefined&&parents.length){
          const parent=parents.at(-1),next=parent.names.next();
          if(next.done)parents.pop();else path=join(parent.path,next.value);
        }
        if(count%128===0||performance.now()>=nextYield){await yieldTurn();nextYield=performance.now()+4;}
      }
      return size;
    }
    function tick(){if(stopped)return;
      if(!rssWork)rssWork=(async()=>{const {stdout}=await exec('/bin/ps',['-axo','pid=,ppid=,pgid=,rss='],{env:{PATH:'/usr/bin:/bin',LC_ALL:'C'},timeout:1000,maxBuffer:4*1024*1024});
        const now=performance.now();rssGap=Math.max(rssGap,Math.ceil(now-lastRss));lastRss=now;rssCount++;
        const rows=stdout.trim().split('\\n').map(line=>line.trim().split(/\\s+/).map(Number)),included=new Set([workerData.pid]);let added=true;
        while(added){added=false;for(const [pid,parent,group] of rows)if(!included.has(pid)&&(included.has(parent)||groups.has(group))){included.add(pid);added=true;}}
        for(const [pid,,group]of rows)if(included.has(pid)&&pid!==workerData.pid&&pid===group)groups.add(group);
        rssPeak=Math.max(rssPeak,rows.reduce((sum,[pid,,,rss])=>sum+(included.has(pid)?rss*1024:0),0));
      })().catch(()=>errors++).finally(()=>rssWork=undefined);
      if(!diskWork)diskWork=(async()=>{const size=await disk(),now=performance.now();diskGap=Math.max(diskGap,Math.ceil(now-lastDisk));lastDisk=now;diskCount++;diskPeak=Math.max(diskPeak,size);})().catch(()=>errors++).finally(()=>diskWork=undefined);
    }
    const timer=setInterval(tick,100);tick();
    parentPort.once('message',async()=>{stopped=true;clearInterval(timer);await Promise.all([rssWork,diskWork]);const end=performance.now();parentPort.postMessage({elapsedMs:Math.ceil(end-start),intervalMs:100,peakSampledRssBytes:rssPeak,sampledAllocatedDiskHighWaterBytes:diskPeak,rssSamples:rssCount,diskSamples:diskCount,maximumRssGapMs:Math.max(rssGap,Math.ceil(end-lastRss)),maximumDiskGapMs:Math.max(diskGap,Math.ceil(end-lastDisk)),sampleErrors:errors,exactOsLifetimePeak:false});parentPort.close();});
  `, {eval: true, workerData: {root, pid: process.pid}, env: {PATH: '/usr/bin:/bin', LC_ALL: 'C'}})
  let received = false
  const metrics = new Promise<Record<string, number | boolean>>((resolve, reject) => {
    worker.once('message', value => {received = true; resolve(value)})
    worker.once('error', reject)
    worker.once('exit', () => {if (!received) reject(Error('BATCH_SAMPLER_FAILED'))})
  })
  const settled = new Promise<void>((resolve, reject) => worker.once('exit', code => code === 0 ? resolve() : reject(Error('BATCH_SAMPLER_FAILED'))))
  const signal = currentBatchLifetime()?.signal, abort = () => {void worker.terminate().catch(() => {})}
  signal?.addEventListener('abort', abort, {once: true})
  worker.once('exit', () => signal?.removeEventListener('abort', abort))
  if (signal?.aborted) abort()
  // Observe rejection immediately, and always settle the owned thread before
  // a diagnostic failure can change the final live result.
  void metrics.catch(() => {}); void settled.catch(() => {})
  return async () => {
    try {worker.postMessage('stop'); const result = await metrics; await settled; return result}
    catch (error) {await worker.terminate(); await settled.catch(() => {}); throw error}
  }

}
/** Diagnostic groups.json ceiling: accommodates full multi-lock unmapped-change rosters while staying well within transient disk budgets. */
export const BATCH_GROUPS_DIAGNOSTICS_LIMIT = 16 * 1024 * 1024
export async function writeBatchGroupsDiagnostics(store: EvidenceStore, payload: Record<string, unknown>): Promise<Uint8Array> {
  const diagnostics = canonicalBytes(payload)
  if (diagnostics.length > BATCH_GROUPS_DIAGNOSTICS_LIMIT) throw Error('BATCH_SUMMARY_LIMIT')
  await reserveBatchAllocation(store, diagnostics.length)
  await store.writeJournal('groups.json', diagnostics)
  return diagnostics
}
/** Internal diagnostic sequencing only: this helper cannot issue a result,
 * ticket or authority. The entry supplies its original private validity check. */
export async function settleBatchMeasurement(store: EvidenceStore, stopSampling: () => Promise<Record<string, number | boolean>>,
  fields: Record<string, unknown>, validate: () => void): Promise<void> {
  let sampled: Record<string, number | boolean>
  try {sampled = await stopSampling()} catch (cause) {throw Error('BATCH_SAMPLER_FAILED', {cause})}
  try {
    const bytes = canonicalBytes({kind: 'guides-batch-measurement-v1', ...sampled, ...fields})
    if (bytes.length > 65536) throw Error('BATCH_MEASUREMENT_LIMIT')
    await store.writeJournal('measurement.json', bytes)
  } catch (cause) {throw Error('BATCH_MEASUREMENT_FAILED', {cause})}
  validate()
}
async function collectCompleteBatch(options: Readonly<{sourceRepository: string; out: string}>, replay?: {
  zdocRepository: string; capture: TrustedToolsetCapture; fixtureBytes: Uint8Array; replayClockMs: number
}, preparation?: CandidatePreparation, dependencyExport?: DependencyExport, sharded?: ShardedBatchImport): Promise<BatchHandoffResult> {
  const observation = replay ? 'replay' : 'observed'
  const result = (status: BatchCollectionResult['status'], reasons: readonly string[], index: BatchBlobRef | null = null): BatchCollectionResult =>
    immutable({kind: 'guides-batch-collection-v1', observation, status, writeEligible: false, operations: [], reasons, index})
  return withBatchLifetime(async () => {
    let store: EvidenceStore | undefined, stopSampling: ReturnType<typeof sampleBatchOperation> | undefined, publicationConfirmed = false
    let collectedIndex: BatchBlobRef | null = null, checkCandidatePaths: (() => void) | undefined
    try {
      if (Object.keys(options).sort().join(',') !== 'out,sourceRepository' || typeof options.sourceRepository !== 'string' || typeof options.out !== 'string') invalid()
      const repository = replay?.zdocRepository ?? toolingRoot, source = await realpath(options.sourceRepository), out = resolve(options.out)
      for (const root of [repository, source]) {
        const rel = relative(await realpath(root), out), inverse = relative(out, await realpath(root))
        if ((!rel.startsWith('..') && !isAbsolute(rel)) || (!inverse.startsWith('..') && !isAbsolute(inverse))) throw Error('BATCH_OUTPUT_OVERLAP')
      }
      let parent = dirname(out)
      for (;;) {try {await lstat(parent); break} catch (e) {if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e; parent = dirname(parent)}}
      const fs = await statfs(parent, {bigint: true})
      checkBatchAllocation({available: Number(fs.bavail * fs.bsize), blockSize: Number(fs.bsize), existing: 0}, 8192, 4)
      store = await initializeEvidence({root: out, repositories: [repository, source], owner: 'guides-batch-' + observation, maxBytes: 64 * 1024 * 1024})
      const measurement: OperationMeasurement = {observation, started: performance.now(), pages: [], totalPages: null}
      operationMeasurements.set(store, measurement)
      await checkpointBatchProgress(store, 'capture')
      stopSampling = sampleBatchOperation(store.root)
      const commit = await resolveCommit(repository), capture = replay?.capture ?? await captureTrustedToolset({root: repository, commit, cwd: repository})
      currentBatchLifetime()!.check()
      const input = {zdocRepository: repository, sourceRepository: source, tools: describeTrustedToolset(capture).commit}
      let immutableTransport: import('./batch-github').BatchGitHubTestSeam | undefined
      if (replay) {
        const fixture = parseBatchCanonical(replay.fixtureBytes, BatchReplayFixtureSchema)
        if (!fixture.discovery || !fixture.finalPass) throw Error('BATCH_REPLAY_METADATA_INVALID')
        const rows = new Map(fixture.discovery.map(row => [row.path, row]))
        if (rows.size !== fixture.discovery.length) throw Error('BATCH_REPLAY_METADATA_INVALID')
        immutableTransport = {transport: async ({path}) => {
          const row = rows.get(path.slice(1)); if (!row) throw Error('BATCH_REPLAY_METADATA_INVALID')
          const bytes = Buffer.from(row.base64, 'base64')
          if (bytes.length !== row.bytes || bytes.toString('base64') !== row.base64 || batchSha256(bytes) !== row.sha256) throw Error('BATCH_REPLAY_METADATA_INVALID')
          return {status: 200, headers: {}, body: bytes}
        }}
      }
      await checkpointBatchProgress(store, 'discovery')
      const discovery = replay
        ? await replayBatchDiscovery(input, {fixtureBytes: replay.fixtureBytes, replayClockMs: replay.replayClockMs}, immutableTransport!)
        : sharded
          ? await observeBatchDiscoveryAtPins(input, {master: commit, dev: sharded.devSha, source: sharded.sourceSha})
          : await observeBatchDiscovery(input)
      currentBatchLifetime()!.check()
      const pages = readBatchDiscoveryCapture(discovery).report.pages.length
      measurement.totalPages = pages
      bindBatchResources(store, Math.max(1, pages)); await reserveBatchAllocation(store, 0)
      const opInput = {capture, store, discovery, sourceRepository: source, devRepository: repository,
        ...(replay ? {replayFixtureBytes: Uint8Array.from(replay.fixtureBytes)} : {})}
      const material = await collectOperation(
        replay ? replayOperation(opInput) : observedOperation(opInput, preparation !== undefined, sharded?.session),
        dependencyExport,
        sharded,
      )
      currentBatchLifetime()!.check()
      if (material.status !== 'material-complete') return result(material.status, material.reasons)
      await checkpointBatchProgress(store, 'qualification')
      const qualified = await qualifyMaterialTicket(material.ticket, observation, true, preparation)
      if (qualified.status === 'held') return result('held', qualified.reasons)
      try {assertCompletionValidity(store)} catch {return result('held', ['PUBLICATION_OUTCOME_UNCONFIRMED'])}
      publicationConfirmed = true
      collectedIndex = qualified.indexRef
      if (!preparation) return result('collected', [], qualified.indexRef)
      await checkpointBatchProgress(store, 'candidate')
      const {candidate: localCandidate, handoff, checkPaths} = await buildCompletedCandidate(qualified, observation, preparation)
      checkCandidatePaths = checkPaths
      assertCompletionValidity(store)
      checkPaths()
      // The finally path settles measurement and confirms the held paths before
      // issuing this internal reference. Orphaned CAS bytes carry no authority.
      return immutable({...result('collected', [], qualified.indexRef), localCandidate, ...(handoff ? {handoff} : {})})
    } catch (error) {
      return result('held', [boundedBatchWorkerReason(error, 'BATCH_COLLECTION_FAILED')], collectedIndex)
    } finally {
      if (stopSampling && store) {
        const validate = () => {
          currentBatchLifetime()!.check()
          if (publicationConfirmed) assertCompletionValidity(store!)
          checkCandidatePaths?.()
        }
        try {
          const measurement = operationMeasurements.get(store)!
          await settleBatchMeasurement(store, stopSampling, {observation, resources: batchResourceMeasurement(store) ?? null,
            pages: measurement.pages, ...(measurement.materialFailure && {materialFailure: measurement.materialFailure}), signedProducerCapacity: 'deferred'}, validate)
          // Repeat synchronously after the helper's final awaited resolution.
          // No awaited work remains before the live result is issued.
          validate()
        } catch (error) {
          const mayExist = publicationConfirmed || completionValidity.has(store) || await lstat(join(store.root, 'index.json')).then(() => true, () => false)
          // Even the error-path descriptor probe precedes the final time check.
          let failure = error
          try {validate(); if (completionValidity.has(store)) assertCompletionValidity(store)} catch (late) {failure = late}
          const message = failure instanceof Error ? failure.message : ''
          return result('held', [mayExist ? 'PUBLICATION_OUTCOME_UNCONFIRMED' : /^[A-Z][A-Z0-9_]*$/.test(message) ? message : 'BATCH_MEASUREMENT_FAILED'], collectedIndex)
        }
      }
    }
  })
}
export function collectObservedGuidesBatch(options: Readonly<{sourceRepository: string; out: string}>): Promise<BatchCollectionResult> {
  return collectCompleteBatch(options)
}
/** Opt-in evidence export from the same measured pages. Missing rows grant no coverage. */
export async function collectObservedGuidesBatchWithDependencyIndex(options: Parameters<typeof collectObservedGuidesBatch>[0]) {
  const dependencyExport: DependencyExport = {bytes: 0, entries: [], unavailable: []}
  const result = await collectCompleteBatch(options, undefined, undefined, dependencyExport)
  return immutable({schema: 'guides-batch-dependency-export-v1', result,
    entries: batchSorted(dependencyExport.entries, row => row.pageId), unavailable: sorted(dependencyExport.unavailable),
    writeEligible: false, operations: []})
}
/** Internal entry prepares only a local candidate within the live measured collection. */
export function prepareObservedIsolatedBatchCandidate(options: Parameters<typeof collectObservedGuidesBatch>[0]): Promise<BatchCollectionResult> {
  return collectCompleteBatch(options, undefined, 'local')
}
/** Test-only raw immutable replay. There is no mode/ref/run option on the observed entry. */
export function collectReplayGuidesBatch(options: {sourceRepository: string; out: string; zdocRepository: string;
  capture: TrustedToolsetCapture; fixtureBytes: Uint8Array; replayClockMs: number}): Promise<BatchCollectionResult> {
  return collectCompleteBatch({sourceRepository: options.sourceRepository, out: options.out}, {...options, fixtureBytes: Uint8Array.from(options.fixtureBytes)})
}
export function prepareReplayGuidesBatchCandidate(options: Parameters<typeof collectReplayGuidesBatch>[0]): Promise<BatchCollectionResult> {
  return collectCompleteBatch({sourceRepository: options.sourceRepository, out: options.out}, {...options, fixtureBytes: Uint8Array.from(options.fixtureBytes)}, 'local')
}

/** Fixed internal producer path. Its evidence is ready for an authenticated job
 * to retain only after live settlement. The reference itself grants no writes. */
export function prepareObservedBatchHandoff(options: Parameters<typeof collectObservedGuidesBatch>[0]): Promise<BatchHandoffResult> {
  return collectCompleteBatch(options, undefined, 'handoff')
}

/** Sharded internal producer path: imports pre-rendered page materials from
 * authenticated shard archives, re-validates every page graph and runs the
 * exact same closure, qualification, Python verification and handoff pipeline. */
export function prepareObservedShardedBatchHandoff(
  options: Readonly<{sourceRepository: string; out: string}> & ShardedBatchImport,
): Promise<BatchHandoffResult> {
  const {sourceRepository, out, session, devSha, sourceSha, shardCount, shardTars} = options
  return collectCompleteBatch({sourceRepository, out}, undefined, 'handoff', undefined, {session, devSha, sourceSha, shardCount, shardTars})
}

/** Zero-credential shard worker entry: renders a deterministic round-robin slice
 * of Guides pages for the pinned (master, dev, source, session) plan and writes
 * canonical shard-manifest.json alongside deduplicated CAS blobs under out/. */
export async function collectObservedBatchShard(options: Readonly<{
  sourceRepository: string; out: string; shardIndex: number; shardCount: number;
  session: string; devSha: string; sourceSha: string;
}>): Promise<Readonly<{kind: 'guides-batch-shard-result-v1'; shardIndex: number; shardCount: number; pageCount: number; manifestPath: string; blobsDir: string; toolsetSha256: string}>> {
  if (!Number.isSafeInteger(options.shardIndex) || !Number.isSafeInteger(options.shardCount) ||
      options.shardCount < 1 || options.shardCount > 32 || options.shardIndex < 0 || options.shardIndex >= options.shardCount ||
      !/^[a-f0-9]{64}$/.test(options.session) || !/^[a-f0-9]{40}$/.test(options.devSha) || !/^[a-f0-9]{40}$/.test(options.sourceSha)) {
    throw Error('BATCH_SHARD_ARGUMENTS')
  }
  return withBatchLifetime(async () => {
    const repository = toolingRoot, source = await realpath(options.sourceRepository), out = resolve(options.out)
    for (const root of [repository, source]) {
      const rel = relative(await realpath(root), out), inverse = relative(out, await realpath(root))
      if ((!rel.startsWith('..') && !isAbsolute(rel)) || (!inverse.startsWith('..') && !isAbsolute(inverse))) throw Error('BATCH_OUTPUT_OVERLAP')
    }
    let parent = dirname(out)
    for (;;) {try {await lstat(parent); break} catch (e) {if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e; parent = dirname(parent)}}
    const fs = await statfs(parent, {bigint: true})
    checkBatchAllocation({available: Number(fs.bavail * fs.bsize), blockSize: Number(fs.bsize), existing: 0}, 8192, 4)
    const store = await initializeEvidence({root: out, repositories: [repository, source], owner: `guides-batch-shard-${options.shardIndex}`, maxBytes: 64 * 1024 * 1024})
    const started = performance.now()
    const measurement: OperationMeasurement = {observation: 'observed', started, pages: [], totalPages: null}
    operationMeasurements.set(store, measurement)
    await checkpointBatchProgress(store, 'capture')
    const commit = await resolveCommit(repository)
    const capture = await captureTrustedToolset({root: repository, commit, cwd: repository})
    currentBatchLifetime()!.check()
    const allPages = batchSorted(await listBatchRegistryPages(repository, {master: commit, dev: options.devSha, source: options.sourceSha}), p => p.pageId)
    const slice = allPages.filter((_, idx) => idx % options.shardCount === options.shardIndex)
    measurement.totalPages = slice.length
    bindBatchResources(store, Math.max(1, slice.length)); await reserveBatchAllocation(store, 0)
    batchCasCategory(store, 'page')
    const base: BatchBase = immutable({
      origin: {kind: 'observed', purpose: 'isolated-candidate'},
      session: options.session,
      pins: {master: commit, dev: options.devSha, source: options.sourceSha, trustedTools: describeTrustedToolset(capture).commit, toolsetSha256: capture.toolsetSha256},
    })
    const op: Operation = {
      active: true, capture, store, base, sourceRepository: source, devRepository: repository,
      discovery: null, shardAllowedPages: new Set(slice.map(p => p.pageId)),
      pages: new Map(), issued: new Set(), outstanding: new Set(),
    }
    const blobRefsBySha = new Map<string, BatchBlobRef>()
    const retainBlob = createPageBlobRetainer(store)
    if (slice.length > 0) {
      await checkpointBatchProgress(store, 'launcher')
      const launcher = batchContentLauncher(await prepareTrustedLauncher(capture, store))
      await runBatchPagePipeline(slice, {
        signal: currentBatchLifetime()?.signal,
        async preflight(window) {
          const lifetime = currentBatchLifetime()
          if (lifetime) {
            lifetime.check()
            await reserveBatchContentWindow(store, {
              masterRepository: capture.root, master: base.pins.master,
              devRepository: repository, dev: base.pins.dev,
              sourceRepository: source,
            }, window.map(page => [page.current, page.oldNext, base.pins.source]))
          }
        },
        launchPair: async ([first, second], signal) => {
          signal.throwIfAborted()
          const pageStart = performance.now()
          const tickets = issueObservedContentPair(op, first.pageId, second.pageId)
          const jobs = await launcher.runObservedBatchContentPair(tickets, signal)
          return [
            jobs[0].then(child => ({ticket: tickets[0], child, started: pageStart})),
            jobs[1].then(child => ({ticket: tickets[1], child, started: pageStart})),
          ] as const
        },
        async launch(page, signal) {
          signal.throwIfAborted()
          const pageStart = performance.now()
          const ticket = issueContent(op, page.pageId)
          const child = await launcher.runObservedBatchContent(ticket, signal)
          return {ticket, child, started: pageStart}
        },
        async retain(page, {ticket, child, started: pageStart}) {
          const {retained, authenticationMs, blobRefs} = await retainPage(op, ticket, child, retainBlob)
          for (const ref of blobRefs) blobRefsBySha.set(ref.sha256, ref)
          const pageElapsedMs = Math.ceil(performance.now() - pageStart)
          measurement.pages.push({
            pageId: page.pageId, elapsedMs: pageElapsedMs,
            responseBytes: retained.responseBytes, materialBytes: retained.materialRef.bytes,
            ...(authenticationMs === undefined ? {} : {authenticationMs}),
          })
          const wallMin = ((performance.now() - started) / 60_000).toFixed(1)
          emitBatchProgressLine('observed',
            `shard=${options.shardIndex + 1} of=${options.shardCount} page=${measurement.pages.length} total=${slice.length} id=${page.pageId} elapsed=${(pageElapsedMs / 1000).toFixed(1)}s wall=${wallMin}m`)
        },
      })
    }
    const portableToolsetSections = computePortableToolsetSections(capture)
    const manifest: BatchShardManifest = BatchShardManifestSchema.parse({
      kind: 'guides-batch-shard-v1',
      shardIndex: options.shardIndex,
      shardCount: options.shardCount,
      portableToolsetSha256: computePortableToolsetSha256FromSections(portableToolsetSections),
      portableToolsetSections,
      base,
      pages: batchSorted([...op.pages.values()], p => p.pageId),
      measurements: batchSorted(measurement.pages, m => m.pageId),
      blobs: batchSorted([...blobRefsBySha.values()], b => b.sha256),
    })
    const manifestPath = join(out, 'shard-manifest.json')
    writeFileSync(manifestPath, canonicalBytes(manifest), {flag: 'wx', mode: 0o600})
    return immutable({
      kind: 'guides-batch-shard-result-v1',
      shardIndex: options.shardIndex,
      shardCount: options.shardCount,
      pageCount: slice.length,
      manifestPath,
      blobsDir: join(out, 'blobs'),
      toolsetSha256: capture.toolsetSha256,
    })
  })
}

/** Test fixture exercises the same measured handoff with permanent replay provenance. */
export function prepareReplayBatchHandoffFixture(options: Parameters<typeof collectReplayGuidesBatch>[0]): Promise<BatchHandoffResult> {
  return collectCompleteBatch({sourceRepository: options.sourceRepository, out: options.out}, {...options, fixtureBytes: Uint8Array.from(options.fixtureBytes)}, 'handoff')
}

function collectionClock(origin: BatchOrigin) {
  const lifetime = currentBatchLifetime()
  return origin.kind === 'observed' ? Date.now() : origin.replayClockMs + Math.floor(lifetime ? performance.now() - (lifetime.deadline - BATCH_OPERATION_LIFETIME_MS) : 0)
}
