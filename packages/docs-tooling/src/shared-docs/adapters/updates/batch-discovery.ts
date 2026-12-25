import { createHash } from 'node:crypto'
import * as z from 'zod'
import { resolveManualPublication } from '../../../manuals/registry'
import { validateCloudSnapshotRecord } from '../../../cloud-docs/core/handoff/source-state'
import { validateActiveState, validateSharedReceipt, validateSharedSnapshotRecord } from '../../core/handoff/source-state'
import { parseLock } from '../../core/lock'
import { canonicalBytes, parseStrictJson, compareUtf8 } from '../../core/updates/canonical'
import { discoverBatches, type BatchDiscoveryInput, type BatchPageObservation, type BatchInterval, type BatchPathChange,
  type BatchSeedObservation } from '../../core/updates/batch-discovery'
import { GitShaSchema, RepoPathSchema } from '../../core/updates/envelope'
import { guidesSnapshotPath } from '../guides-snapshot'
import { detectGuidesControlPlaneSource, GUIDES_TOC_INDEX_PATH, loadTocGuidesControlPlaneFromStore } from '../toc-guides-store'
import { BATCH_ASSOCIATION_WINDOW, createBatchGitHub, type BatchGitHubReply, type BatchGitHubTestSeam, type BatchPullFile } from './batch-github'
import { guidesNextOutputPaths, guidesVariantNames, validateGuidesPage, validateGuidesSource, type AuthenticatedRegistryPage } from './guides-batch-registry'
import { BatchGitStore, batchDiscoveryBudget, safeReason, stop, type BatchBudget, type BatchHistory, type RawChange } from './batch-source'
import {BatchAtLockProofSchema, BatchCopyProofSchema, BatchRestoreProofSchema, batchRef, batchSha256, type BatchEdge, type BatchOrigin, type BatchBlobRef, type BatchLinearPath} from './batch-collection-contract'
import { linearPathFacts, stepMatches } from './batch-restore-proof'
import { importedCopyFacts } from './batch-import-proof'
import {immutable} from '../../core/updates/types'

type Pins = BatchDiscoveryInput['pins']
type API = ReturnType<typeof createBatchGitHub>
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
const group = 'shared-docs/guides', activePath = 'generated/en/manifests/shared-pages/guides/active.json'
const edgeLookaheadLimit = 32
const unique = <T>(rows: T[]) => [...new Set(rows)]
const add = (values: string[], value: string) => { if (!values.includes(value)) values.push(value) }
const digest = (value: unknown) => createHash('sha256').update(canonicalBytes(value)).digest('hex')
const gitRef = (oid: string) => 'git:' + oid
export function batchDiscoveryFailureCode(error: unknown) { return safeReason(error, 'BATCH_DISCOVERY_FAILED') }
export interface BatchDiscoveryOptions { zdocRepository: string; sourceRepository: string; tools: string }

async function registry(store: BatchGitStore, pins: Pins, budget: BatchBudget) {
  const source = await store.file(pins.master, group + '/source.yaml')
  try { validateGuidesSource(utf8.decode(source.bytes)) } catch { stop('MASTER_SOURCE_INVALID') }
  const pages: BatchPageObservation[] = [], destinations = new Set<string>()
  for (const [pageId, entry] of await store.directory(pins.master, group + '/pages')) {
    budget.remaining()
    if (entry.mode !== '40000' || pageId === 'active') stop('MASTER_REGISTRY_INVALID')
    const dir = group + '/pages/' + pageId
    const config = await store.file(pins.master, dir + '/page.yaml'), lock = await store.file(pins.master, dir + '/lock.yaml')
    let page: AuthenticatedRegistryPage
    try { page = validateGuidesPage(pageId, utf8.decode(config.bytes), destinations) } catch { stop('MASTER_REGISTRY_INVALID') }
    const state = parseLock(utf8.decode(lock.bytes))
    if ('errors' in state) stop('MASTER_REGISTRY_INVALID')
    const reasons: string[] = [], evidence = ['source-config:' + source.oid, 'page-config:' + config.oid, 'lock:' + lock.oid]
    const files = await store.directory(pins.master, dir)
    for (const name of guidesVariantNames) {
      const variant = files.get(name)
      if (variant) { add(reasons, 'ADOPTED_VARIANT_UNSUPPORTED'); evidence.push('variant:' + name + ':' + variant.oid) }
    }
    pages.push({ pageId, sourceFile: page.sourceFile, publish: page.publish.map(target => ({...target})), current: state.lock.current, oldNext: state.lock.next,
      target: pins.source, active: null, published: null, intervals: [], seedKeys: [], reasons, evidence })
  }
  if (!pages.length) stop('MASTER_REGISTRY_INVALID')
  return pages
}

const snapshotShape = z.object({ schema_version: z.literal(3), build_env: z.literal('uat'), manual: z.literal('guides'),
  source_branch: z.literal('dev'), targets_built: z.array(z.string()), records: z.array(z.object({
    record_id: z.string().min(1), slug: z.string().min(1), placement_type: z.string().min(1),
  }).passthrough()).min(1) })
const publishedRecord = z.object({ shared_page: z.object({ group: z.literal('guides'), page: z.string() }), record_id: z.string(), slug: z.string(),
  release_channel: z.string(), output_paths: z.array(RepoPathSchema), publish_targets: z.array(z.string()) })
export type BatchPublishedOutput = {path: string; oid: string}
export async function readBatchPublicationInventory(store: BatchGitStore, input: Pick<BatchDiscoveryInput, 'pins' | 'pages' | 'reasons'>,
  outputs?: Map<string, BatchPublishedOutput[]>) {
  const { dev, master } = input.pins, byPage = new Map(input.pages.map(p => [p.pageId, p]))
  const devSnapshotProbe = await store.optionalFile(dev, guidesSnapshotPath).catch(() => null)
  const masterTocProbe = devSnapshotProbe === null
    ? await store.optionalFile(master, GUIDES_TOC_INDEX_PATH).catch(() => null)
    : null
  const controlPlaneSource = detectGuidesControlPlaneSource({
    hasDevSnapshot: devSnapshotProbe !== null,
    hasMasterTocIndex: masterTocProbe !== null,
  })
  if (controlPlaneSource === 'git-toc') {
    let loaded: Awaited<ReturnType<typeof loadTocGuidesControlPlaneFromStore>>
    try {
      loaded = await loadTocGuidesControlPlaneFromStore({
        store,
        masterCommit: master,
        devCommit: dev,
        checkOrphans: false,
      })
    } catch {
      input.reasons.push('PUBLISHED_INVENTORY_UNAVAILABLE')
      return
    }
    for (const p of input.pages) p.evidence.push('toc:' + loaded.tocTreeSha256)
    if (loaded.baselineActive) {
      for (const row of loaded.baselineActive.pages) {
        if (!byPage.has(row.page)) add(input.reasons, 'UNCONFIGURED_ACTIVE_PAGE')
      }
    }
    const currentStemOwners = new Map<string, Set<string>>()
    const allStemOwners = new Map<string, Set<string>>()
    for (const tocPage of loaded.view.pages) {
      if (tocPage.hidden) continue
      if (tocPage.owner === 'shared-docs' && !byPage.has(tocPage.pageId)) {
        add(input.reasons, 'UNCONFIGURED_PUBLISHED_PAGE')
      }
      for (const pub of tocPage.publish) {
        const stem = resolveManualPublication(pub.manual, 'en').publication.contentRoot + '/' + pub.path
        const allOwners = allStemOwners.get(stem) ?? new Set<string>()
        allOwners.add(tocPage.pageId); allStemOwners.set(stem, allOwners)
        if (tocPage.channel === 'current') {
          const owners = currentStemOwners.get(stem) ?? new Set<string>()
          owners.add(tocPage.pageId); currentStemOwners.set(stem, owners)
        }
      }
    }
    for (const p of input.pages) {
      const tocPage = loaded.view.pagesById.get(p.pageId)
      if (!tocPage || tocPage.hidden || tocPage.owner !== 'shared-docs') {
        p.active = false
        p.published = false
        continue
      }
      const receiptBlob = await store.optionalGuidesReceipt(dev, p.pageId)
      if (!receiptBlob) {
        p.active = false
        p.published = false
        continue
      }
      p.active = true
      p.evidence.push('receipt:' + receiptBlob.oid)
      let receipt: ReturnType<typeof validateSharedReceipt>
      try {
        receipt = validateSharedReceipt(parseStrictJson(receiptBlob.bytes), { group: 'guides', page: p.pageId })
      } catch {
        p.published = false
        add(p.reasons, 'PUBLISHED_RECORD_MISMATCH')
        continue
      }
      const expected = p.publish.map(t => ({ target: t, publication: resolveManualPublication(t.manual, 'en').publication }))
      const tocTargets = tocPage.publishTargets.map(t => t.toLowerCase())
      const targetSet = expected.map(t => t.publication.generatorTarget)
      const tocPublishMatches = tocPage.publish.length === expected.length && expected.every(({ target, publication }) =>
        tocTargets.includes(publication.generatorTarget) &&
        tocPage.publish.some(entry => entry.manual === target.manual && entry.path === target.path))
      const receiptOutputsMatch = receipt.outputs.length === expected.length && expected.every(({ target, publication }) => {
        const stem = publication.contentRoot + '/' + target.path
        return receipt.outputs.filter(o => o.manual === target.manual && (o.path === stem + '.md' || o.path === stem + '.mdx')).length === 1
      })
      if (!tocPublishMatches || !receiptOutputsMatch || new Set(targetSet).size !== expected.length) {
        p.published = false
        add(p.reasons, 'PUBLISHED_RECORD_MISMATCH')
        continue
      }
      if (tocPage.channel === 'next') {
        const duplicateNext = expected.some(({ target, publication }) => {
          const stem = publication.contentRoot + '/' + target.path
          return allStemOwners.get(stem)?.size !== 1
        })
        if (receipt.channel !== 'next' || duplicateNext) {
          p.published = false
          add(p.reasons, 'PUBLISHED_RECORD_MISMATCH')
          continue
        }
        try {
          const verified: BatchPublishedOutput[] = []
          for (const { target, publication } of expected) {
            const stem = publication.contentRoot + '/' + target.path
            const output = receipt.outputs.find(o => o.manual === target.manual && (o.path === stem + '.md' || o.path === stem + '.mdx'))!
            verified.push({ path: output.path, oid: await store.regularOid(dev, output.path) })
          }
          outputs?.set(p.pageId, verified)
          p.published = false
        } catch { p.published = null; add(p.reasons, 'PUBLISHED_OUTPUT_UNAVAILABLE') }
        continue
      }
      if (tocPage.channel !== 'current' || receipt.channel !== null) {
        p.published = false
        add(p.reasons, 'PUBLISHED_RECORD_MISMATCH')
        continue
      }
      if (expected.some(({ target, publication }) => currentStemOwners.get(publication.contentRoot + '/' + target.path)?.size !== 1)) {
        p.published = null
        add(p.reasons, 'PUBLISHED_OUTPUT_OWNERSHIP_AMBIGUOUS')
        continue
      }
      try {
        const verified: BatchPublishedOutput[] = []
        for (const { target, publication } of expected) {
          const stem = publication.contentRoot + '/' + target.path
          const output = receipt.outputs.find(o => o.manual === target.manual && (o.path === stem + '.md' || o.path === stem + '.mdx'))!
          const oid = await store.regularOid(dev, output.path)
          p.evidence.push(['output', target.manual, output.path.slice(stem.length + 1), oid].join(':'))
          verified.push({ path: output.path, oid })
        }
        outputs?.set(p.pageId, verified)
        p.published = true
      } catch { p.published = null; p.reasons.push('PUBLISHED_OUTPUT_UNAVAILABLE') }
    }
    return
  }
  const activeIds = new Map<string, string>()
  try {
    const blob = await store.file(dev, activePath)
    for (const p of input.pages) p.evidence.push('active:' + blob.oid)
    const active = validateActiveState(parseStrictJson(blob.bytes))
    for (const row of active.pages) {
      if (!byPage.has(row.page)) add(input.reasons, 'UNCONFIGURED_ACTIVE_PAGE')
      activeIds.set(row.page, row.record)
    }
    for (const p of input.pages) p.active = activeIds.has(p.pageId)
  } catch { input.reasons.push('ACTIVE_INVENTORY_UNAVAILABLE') }
  try {
    const blob = await store.file(dev, guidesSnapshotPath)
    for (const p of input.pages) p.evidence.push('snapshot:' + blob.oid)
    // This is original producer JSON; batch canonical number rules apply only
    // to new records. Retain ordinary finite snapshot numbers and raw Git bytes.
    const snapshot = snapshotShape.parse(JSON.parse(utf8.decode(blob.bytes), (_key, value) => {
      if (typeof value === 'number' && !Number.isFinite(value)) stop('PUBLISHED_SNAPSHOT_INVALID')
      return value
    }))
    const rows = new Map<string, z.infer<typeof publishedRecord>>(), ids = new Set<string>()
    const currentOwners = new Map<string, Set<string>>()
    for (const record of snapshot.records) {
      if (ids.has(record.record_id)) stop('DUPLICATE_SNAPSHOT_RECORD')
      ids.add(record.record_id)
      if (record.release_channel === 'current') {
        for (const path of z.array(RepoPathSchema).parse(record.output_paths ?? [])) {
          const owners = currentOwners.get(path) ?? new Set<string>()
          owners.add(record.record_id); currentOwners.set(path, owners)
        }
      }
      if (record.source_kind === undefined) {
        if (record.shared_page !== undefined || typeof record.doc_token !== 'string' || !record.doc_token ||
            typeof record.doc_link === 'string' && record.doc_link.startsWith('https://github.com/zilliztech/zdoc/tree/master/shared-docs/')) stop('SNAPSHOT_IDENTITY_INVALID')
        continue
      }
      if (record.source_kind === 'cloud-page') {
        if (record.shared_page !== undefined ||
            typeof record.doc_link === 'string' && record.doc_link.startsWith('https://github.com/zilliztech/zdoc/tree/master/shared-docs/')) stop('SNAPSHOT_IDENTITY_INVALID')
        validateCloudSnapshotRecord(record)
        continue
      }
      validateSharedSnapshotRecord(record)
      const row = publishedRecord.parse(record), id = row.shared_page.page
      if (rows.has(id) || row.slug !== id) stop('SNAPSHOT_IDENTITY_INVALID')
      if (!byPage.has(id)) add(input.reasons, 'UNCONFIGURED_PUBLISHED_PAGE')
      rows.set(id, row)
    }
    // Published means committed current-channel inventory at D. Fetch run qualification belongs to the collector.
    for (const p of input.pages) {
      const row = rows.get(p.pageId)
      if (!row) { p.published = false; continue }
      if (p.active === null) continue
      const nextOutputs = guidesNextOutputPaths(p.pageId, activeIds.get(p.pageId), p.publish, row, snapshot.targets_built, snapshot.records)
      if (nextOutputs) {
        try {
          const verified: BatchPublishedOutput[] = []
          for (const path of nextOutputs) verified.push({path, oid: await store.regularOid(dev, path)})
          outputs?.set(p.pageId, verified)
          p.published = false
        } catch { p.published = null; add(p.reasons, 'PUBLISHED_OUTPUT_UNAVAILABLE') }
        continue
      }
      const expected = p.publish.map(t => ({ target: t, publication: resolveManualPublication(t.manual, 'en').publication }))
      const targets = row.publish_targets.map(t => t.toLowerCase())
      const targetSet = expected.map(t => t.publication.generatorTarget)
      if (row.release_channel !== 'current' || activeIds.get(p.pageId) !== row.record_id ||
          row.output_paths.length !== expected.length || targets.length !== expected.length ||
          expected.some(({ target, publication }) => !targets.includes(publication.generatorTarget) ||
            !snapshot.targets_built.includes(publication.generatorTarget) ||
            row.output_paths.filter(path => path === publication.contentRoot + '/' + target.path + '.md' ||
              path === publication.contentRoot + '/' + target.path + '.mdx').length !== 1) || new Set(targetSet).size !== expected.length) {
        p.published = false; add(p.reasons, 'PUBLISHED_RECORD_MISMATCH'); continue
      }
      if (row.output_paths.some(path => currentOwners.get(path)?.size !== 1)) {
        p.published = null; add(p.reasons, 'PUBLISHED_OUTPUT_OWNERSHIP_AMBIGUOUS'); continue
      }
      try {
        const verified: BatchPublishedOutput[] = []
        for (const { target, publication } of expected) {
          const stem = publication.contentRoot + '/' + target.path
          const path = row.output_paths.find(path => path === stem + '.md' || path === stem + '.mdx')!
          const oid = await store.regularOid(dev, path)
          p.evidence.push(['output', target.manual, path.slice(stem.length + 1), oid].join(':'))
          verified.push({path, oid})
        }
        outputs?.set(p.pageId, verified)
        p.published = true
      } catch { p.published = null; p.reasons.push('PUBLISHED_OUTPUT_UNAVAILABLE') }
    }
  } catch { input.reasons.push('PUBLISHED_INVENTORY_UNAVAILABLE') }
}

interface PageRange { page: BatchPageObservation; members: Set<string>; fragments: Set<string>; interval: BatchInterval }
// This proves a repeated PR-file clue across the pre-merge lock interval without discharging the ordinary merge edge.
async function provePathAtLock(store: BatchGitStore, history: BatchHistory, range: PageRange, merge: BatchEdge, ledger: BatchEdge[]) {
  const {page, members} = range
  if (!merge.parent || !members.has(merge.commit)) return false
  const preMerge = new Set(history.range(page.oldNext, merge.commit))
  if (!preMerge.size || preMerge.size > 128) return false
  const entries = new Map<string, Awaited<ReturnType<BatchGitStore['regularIdentity']>>>()
  async function entry(commit: string) {
    if (!entries.has(commit)) entries.set(commit, await store.regularIdentity(commit, page.sourceFile))
    return entries.get(commit)
  }
  const pinned = await entry(page.oldNext), merged = await entry(merge.commit), base = await entry(merge.parent)
  if (!pinned || pinned.oid !== merge.newOid || pinned.mode !== merge.newMode ||
      !merged || merged.oid !== pinned.oid || merged.mode !== pinned.mode ||
      !base || base.oid !== merge.oldOid || base.mode !== merge.oldMode) return false
  for (const commit of preMerge) {
    const after = await entry(commit)
    if (!after) return false
    const parents = history.parents(commit)
    if (!parents.length) return false
    for (const parent of parents) {
      const before = await entry(parent)
      if (!before) return false
      if (before.oid === after.oid && before.mode === after.mode) continue
      if (commit === merge.commit && parent === merge.parent) continue
      const copies = ledger.filter(row => row.commit === commit && row.parent === parent && row.oldPath === page.sourceFile && row.newPath === page.sourceFile)
      if (copies.length !== 1 || copies[0].associationResult !== 'copied' || !copies[0].copyRef || !copies[0].rangeIds.includes(page.pageId) ||
          copies[0].oldMode !== before.mode || copies[0].oldOid !== before.oid || copies[0].newMode !== after.mode || copies[0].newOid !== after.oid) return false
    }
  }
  return true
}

async function observeSource(store: BatchGitStore, input: BatchDiscoveryInput, api: API, budget: BatchBudget, ledger?: BatchEdge[],
  retain?: (bytes: Uint8Array) => BatchBlobRef, registryStore?: BatchGitStore) {
  const target = input.pins.source, history = await store.history(target)
  const ranges: PageRange[] = [], activeCommits = new Set<string>(), memberships = new Map<string, Set<string>>()
  const ordered = new Set<string>(), unresolved = new Map<BatchPageObservation, string>()
  for (const page of input.pages) {
    try {
      let members = memberships.get(page.oldNext)
      if (!members) { members = new Set(history.range(page.oldNext, target)); memberships.set(page.oldNext, members) }
      const lock = page.current + ':' + page.oldNext
      if (!ordered.has(lock)) { history.range(page.current, page.oldNext); ordered.add(lock) }
      if (ledger || page.active !== false) for (const oid of members) activeCommits.add(oid)
      const fragments = new Set<string>(), evidence = ['range:' + digest([...members].sort())]
      for (const tip of unique([page.oldNext, target])) {
        const blob = await store.optionalFile(tip, page.sourceFile)
        evidence.push('root:' + tip + ':' + (blob?.oid ?? 'absent'))
        if (!blob) { if (page.active !== false) add(page.reasons, 'SOURCE_ROOT_ABSENT'); continue }
        // Literal includes are dependency clues only. The actual preprocessing closure is deferred.
        for (const match of utf8.decode(blob.bytes).matchAll(/\{\{\s*(fragments\/[^\s{}]+)\s*\}\}/g)) {
          if (RepoPathSchema.safeParse(match[1]).success) fragments.add('site/en/' + match[1])
        }
      }
      const interval: BatchInterval = { from: page.oldNext, to: target, association: 'complete', commits: [], changePaths: [], evidence }
      ranges.push({ page, members, fragments, interval })
      if (page.active !== false) page.intervals.push(interval)
    } catch (error) {
      const reason = safeReason(error, 'SOURCE_INTERVAL_UNAVAILABLE')
      unresolved.set(page, reason)
      if (page.active !== false) add(page.reasons, reason)
    }
  }

  const changes = new Map<string, BatchPathChange>(), seeds = new Map<string, BatchSeedObservation>()
  type Association = Awaited<ReturnType<API['association']>>
  const observed = new Map<string, Association>()
  const omitted = new Map<string, {pull: NonNullable<Association['pull']>; path: string}>()
  const potentialCopies: {row: BatchEdge; pull: NonNullable<Awaited<ReturnType<API['association']>>['pull']>;
    observation: NonNullable<Awaited<ReturnType<API['association']>>['singlePage']>; lockRanges?: PageRange[]}[] = []
  const intervalTouches: {range: PageRange; commit: string; path: string; row?: BatchEdge}[] = []
  const uncertainties: {range: PageRange; key: string; oid: string; paths: string[]; rows: BatchEdge[]}[] = []
  const lockSideUncertainties: {oid: string; parent: string; touches: typeof intervalTouches}[] = []
  const pendingPrPaths = new Map<string, {range: PageRange; key: string; file: BatchPullFile; ref: string}>()
  const mergePaths = new Map<string, {row: BatchEdge; detail: BatchGitHubReply; files: BatchGitHubReply; association: BatchGitHubReply}>()
  const clueKeys = new Set<string>()
  function clue(pageIds: string[], seedKeys: string[], paths: string[], evidence: string[], reasons: string[]) {
    const value = { pageIds: unique(pageIds).sort(), seedKeys: unique(seedKeys).sort(), paths: unique(paths).sort(), evidence: unique(evidence).sort(), reasons }
    const key = digest(value)
    if (!clueKeys.has(key)) { clueKeys.add(key); input.dependencies.push(value) }
  }
  function change(path: string, status: BatchPathChange['status'], previousPath: string | null, evidence: string, pageIds: string[]) {
    let item = changes.get(path)
    if (!item) {
      item = { path, status, previousPath, evidence: [], pageIds: [], kind: path.startsWith('site/en/fragments/') ? 'fragment' : 'other' }
      changes.set(path, item); input.changes.push(item)
    } else if (previousPath) {
      // A path may be renamed more than once across independent PRs. Individual pairs remain in clues.
      if (item.previousPath && (item.previousPath !== previousPath || item.status !== status)) {
        add(item.evidence, evidence); add(input.reasons, 'MULTIPLE_PREVIOUS_PATHS'); return
      }
      item.previousPath = previousPath; item.status = status
    } else if (!item.previousPath && item.status !== status) item.status = 'changed'
    add(item.evidence, evidence)
    for (const id of pageIds) add(item.pageIds, id)
    if (item.pageIds.length && item.kind !== 'fragment') item.kind = 'source'
  }

  const extraByLock = new Map<string, Map<string, string>>()
  const edges = [...activeCommits].map(oid => ({
    oid, parent: history.parents(oid)[0] ?? null, relevant: ranges.filter(r => r.members.has(oid)), lockSide: false,
  }))
  const extraEdges = new Map<string, typeof edges[number]>()
  for (const r of ranges) {
    let extra = extraByLock.get(r.page.oldNext)
    if (!extra) {
      extra = history.lockSideParents(r.page.oldNext, target, r.members)
      extraByLock.set(r.page.oldNext, extra)
    }
    for (const [oid, parent] of extra) {
      if (!activeCommits.has(oid)) continue
      const key = parent + ':' + oid
      let edge = extraEdges.get(key)
      if (!edge) { edge = { oid, parent, relevant: [], lockSide: true }; extraEdges.set(key, edge) }
      edge.relevant.push(r)
    }
  }
  const lockSideMerges = new Set([...extraEdges.values()].map(edge => edge.oid))
  const knownAssociations = new Map<string, Awaited<ReturnType<API['associations']>>[number]>()
  const firstParentLine = new Set<string>()
  for (let oid: string | undefined = target; oid && activeCommits.has(oid); oid = history.parents(oid)[0]) firstParentLine.add(oid)
  async function prepareEdge(edge: typeof edges[number]) {
    budget.remaining()
    let raw: RawChange[]
    try { raw = await store.delta(edge.parent, edge.oid) }
    catch (error) {
      return {...edge, failure: safeReason(error, 'SOURCE_DELTA_UNAVAILABLE'), raw: null, classified: null, affected: false}
    }
    const removed = new Map<string, string[]>(), added = new Map<string, number>()
    for (const delta of raw) {
      if (delta.before && !delta.after) removed.set(delta.before, [...removed.get(delta.before) ?? [], delta.path])
      if (delta.after && !delta.before) added.set(delta.after, (added.get(delta.after) ?? 0) + 1)
    }
    const unresolvedPages = [...unresolved.keys()]
    const classified = raw.map(delta => {
      const sources = delta.after && !delta.before ? removed.get(delta.after) : undefined
      const previous = sources?.length === 1 && added.get(delta.after!) === 1 ? sources[0] : null
      const direct = edge.relevant.filter(r => r.page.sourceFile === delta.path || r.page.sourceFile === previous)
      const unresolved = unresolvedPages.filter(page => page.sourceFile === delta.path || page.sourceFile === previous)
      const consumers = edge.relevant.filter(r => r.fragments.has(delta.path))
      return {delta, previous, direct, unresolved, consumers, fragment: delta.path.startsWith('site/en/fragments/')}
    })
    // Only these authenticated paths need PR metadata. Unrelated edits still retain raw evidence.
    const affected = classified.some(({delta, direct, unresolved, consumers, fragment}) =>
      direct.length || unresolved.length || consumers.length || fragment || ledger && delta.path.startsWith('site/en/') && /\.mdx?$/.test(delta.path))
    return {...edge, raw, classified, affected, failure: null}
  }
  async function* observeEdges() {
    const allEdges = [...edges, ...extraEdges.values()]
    let offset = 0
    while (offset < allEdges.length) {
      const window: Awaited<ReturnType<typeof prepareEdge>>[] = [], commits: string[] = []
      while (offset < allEdges.length && window.length < edgeLookaheadLimit && commits.length < BATCH_ASSOCIATION_WINDOW) {
        const prepared = await prepareEdge(allEdges[offset++])
        window.push(prepared)
        if (prepared.affected && !prepared.lockSide) commits.push(prepared.oid)
      }
      const associations = await api.associations(commits)
      let index = 0
      for (const edge of window) yield {edge, association: edge.affected && !edge.lockSide ? associations[index++] : undefined}
    }
  }
  for await (const {edge: prepared, association} of observeEdges()) {
    budget.remaining()
    const {oid, parent, relevant, lockSide, failure, raw, classified, affected} = prepared
    if (!lockSide && association && lockSideMerges.has(oid)) knownAssociations.set(oid, association)
    if (failure !== null) {
      add(input.reasons, failure)
      for (const r of relevant) { r.interval.association = 'unknown'; if (r.page.active !== false) add(r.page.reasons, failure) }
      continue
    }
    const ledgerRows: BatchEdge[] = []
    const edgeTouches: typeof intervalTouches = []
    const touched = new Set<PageRange>(), fragmentHits = new Map<string, PageRange[]>()
    const unresolvedHits = new Set<BatchPageObservation>(), hitPaths = new Set<string>()
    for (const {delta, previous, direct, unresolved, consumers, fragment} of classified) {
      let row: BatchEdge | undefined
      if (ledger) {
        const prior = previous ? raw.find(d => d.path === previous && d.before && !d.after) : undefined
        row = {commit: oid, parent, oldPath: previous ?? (delta.before ? delta.path : null), newPath: delta.after ? delta.path : null,
          oldOid: prior?.before ?? delta.before, newOid: delta.after, oldMode: (prior?.beforeMode ?? delta.beforeMode) as BatchEdge['oldMode'], newMode: delta.afterMode as BatchEdge['newMode'],
          rangeIds: relevant.map(r => r.page.pageId).sort(compareUtf8), associationResult: 'irrelevant', introductionOid: null, seedKey: null, evidenceRefs: [],
          evidence: [], reasons: []}
        ledger.push(row); ledgerRows.push(row)
      }
      for (const page of unresolved) unresolvedHits.add(page)
      const edge = ['edge', parent ?? 'root', oid, delta.beforeMode ?? 'absent', delta.before ?? 'absent', delta.afterMode ?? 'absent', delta.after ?? 'absent'].join(':')
      change(delta.path, previous ? 'renamed' : !delta.before ? 'added' : !delta.after ? 'removed' : 'modified', previous, edge, direct.map(r => r.page.pageId))
      if (previous) clue([], [], [previous, delta.path], [edge], [])
      for (const r of [...direct, ...consumers]) {
        const touch = {range: r, commit: oid, path: delta.path, row}
        intervalTouches.push(touch)
        if (lockSide) edgeTouches.push(touch)
        touched.add(r); hitPaths.add(delta.path)
      }
      if (fragment) fragmentHits.set(delta.path, consumers)
    }
    if (!affected) continue
    for (const row of ledgerRows) {row.associationResult = 'unknown'; row.reasons = ['ASSOCIATION_UNVERIFIED']}
    const touchedIds = [...touched].map(r => r.page.pageId)
    if (lockSide) {
      // This edge proves a transition on the lock's lineage. First-parent/PR evidence is assessed separately.
      for (const row of ledgerRows) row.reasons = ['LOCK_SIDE_MERGE_REQUIRES_COLLECTOR']
      lockSideUncertainties.push({oid, parent: parent!, touches: edgeTouches})
      if (retain && firstParentLine.has(oid)) {
        let verified = knownAssociations.get(oid)
        if (!verified) {
          const [result] = await api.associations([oid])
          verified = result
          knownAssociations.set(oid, verified)
        }
        if (verified.status === 'fulfilled') {
          const {pull, evidence, singlePage} = verified.value
          if (pull?.singlePageProof && singlePage && pull.identity.head === parent && pull.identity.mergeCommit === oid) {
            const reportedPaths = new Set(pull.files.flatMap(file => file.previousPath ? [file.path, file.previousPath] : [file.path]))
            for (const row of ledgerRows) if (row.oldPath === row.newPath && row.newPath && !reportedPaths.has(row.newPath)) {
              row.evidence = [...new Set([...evidence, ...pull.evidence])].sort(compareUtf8)
              potentialCopies.push({row, pull, observation: singlePage, lockRanges: relevant})
            }
          }
        }
      }
      continue
    }
    let key: string | undefined
    try {
      if (!association) stop('METADATA_READ_FAILED')
      if (association.status === 'rejected') throw association.reason
      const { pull, evidence, singlePage } = association.value
      if (retain && pull && singlePage) observed.set(oid, association.value)
      const intro = pull?.identity.mergeCommit
      if (pull && (!intro || !history.introduces(oid, intro, pull.identity.base, pull.identity.head, pull.commits))) stop('PR_INTRODUCTION_UNVERIFIED')
      key = pull ? 'pr:' + pull.identity.number : 'commit:' + oid
      for (const row of ledgerRows) {
        row.associationResult = 'complete'; row.introductionOid = intro ?? oid; row.seedKey = key
        row.evidence = [...new Set([...evidence, ...(pull?.evidence ?? [])])].sort(compareUtf8); row.reasons = []
      }
      let seed = seeds.get(key)
      if (!seed) {
        seed = { key, kind: pull ? 'pr' : 'commit', pr: pull?.identity ?? null, commits: [], reasons: [], evidence: [] }
        seeds.set(key, seed); input.seeds.push(seed)
      }
      for (const e of [...evidence, ...(pull?.evidence ?? [])]) add(seed.evidence, e)
      if (intro) add(seed.commits, intro)
      add(seed.commits, oid)
      if (pull) for (const file of pull.files) {
        const matches = (p: BatchPageObservation) => p.sourceFile === file.path || file.status === 'renamed' && p.sourceFile === file.previousPath
        const ids = relevant.filter(r => matches(r.page))
        for (const p of unresolved.keys()) if (matches(p)) unresolvedHits.add(p)
        const ref = 'pr-file:' + pull.identity.number + ':' + file.status + ':' + file.sha
        if (file.previousPath) clue([], [key], [file.previousPath, file.path], [ref], [])
        if (file.path.startsWith('site/en/fragments/') && !fragmentHits.has(file.path)) {
          const consumers = relevant.filter(r => r.fragments.has(file.path))
          clue(consumers.map(r => r.page.pageId), [key], [file.path], [ref], ['FRAGMENT_REQUIRES_COLLECTOR'])
        }
        // A PR file can be absent from the resulting merge, or from this page's remaining range.
        // It supplies a clue, but only actual raw Git transitions create a direct interval commit.
        const sameEdge = ids.filter(r => raw.some(d => d.path === r.page.sourceFile))
        change(file.path, file.status, file.previousPath, ref, sameEdge.map(r => r.page.pageId))
        const pending = ids.filter(r => !sameEdge.includes(r))
        if (retain && pending.length === 1 && file.status === 'modified') {
          const [range] = pending
          pendingPrPaths.set(key + ':' + range.page.pageId + ':' + file.path, {range, key, file, ref})
        } else if (pending.length) clue(pending.map(r => r.page.pageId), [key], [file.path], [ref], ['PR_PATH_REQUIRES_COLLECTOR'])
        const metadata = pull.singlePageProof
        const parents = history.parents(oid)
        if (retain && metadata && singlePage && file.status === 'modified' && oid === intro && parents.length === 2 &&
            history.isAncestor(pull.identity.base, parents[0]) && parents[1] === pull.identity.head) {
          const row = ledgerRows.find(row => row.oldPath === file.path && row.newPath === file.path && row.oldOid !== file.sha && row.newOid === file.sha)
          if (row) mergePaths.set(key + ':' + file.path, {row, detail: metadata.detail, files: metadata.files, association: singlePage})
        }
      }
      const prPaths = pull && new Set(pull.files.flatMap(f => f.previousPath ? [f.previousPath, f.path] : [f.path]))
      // A real edit-then-restore range can have no net PR file entry. Only
      // authenticated equal endpoint trees excuse that omission; its nonempty
      // raw interval remains in the ledger and still creates required members.
      const restoredRange = pull && pull.identity.head === intro && history.range(pull.identity.base, pull.identity.head).includes(oid)
      const netPaths = restoredRange ? new Set((await store.delta(pull!.identity.base, pull!.identity.head)).map(d => d.path)) : undefined
      const importedParents = pull ? history.importedBaseParents(oid, intro!, pull.identity.base) : []
      const unverified = new Set<string>()
      for (const delta of raw.filter(d => ledger || hitPaths.has(d.path))) {
        if (prPaths && !prPaths.has(delta.path) && (!netPaths || netPaths.has(delta.path))) {
          const ledgerRow = ledgerRows.find(row => row.newPath === delta.path && row.oldPath === delta.path)
          const metadata = pull?.singlePageProof
          if (retain && ledgerRow && pull && metadata && singlePage) {
            omitted.set(pull.identity.number + ':' + delta.path, {pull, path: delta.path})
            if (importedParents.length === 1 && delta.beforeMode === delta.afterMode) {
              potentialCopies.push({row: ledgerRow, pull, observation: singlePage})
            }
          }
          unverified.add(delta.path); continue
        }
        for (const baseParent of importedParents) {
          if (((await store.optionalFile(baseParent, delta.path))?.oid ?? null) === delta.after) {
            unverified.add(delta.path); break
          }
        }
      }
      for (const row of ledgerRows) if (unverified.has(row.newPath ?? row.oldPath!)) {row.associationResult = 'unknown'; row.reasons = ['PR_CHANGED_PATH_UNVERIFIED']}
      for (const r of touched) {
        const uncertain = [...unverified].filter(path => r.page.sourceFile === path || r.fragments.has(path))
        if (uncertain.length) {
          uncertainties.push({range: r, key, oid, paths: uncertain, rows: ledgerRows})
        }
        // Fragments use dependency clues. Direct membership requires the configured root's own transition.
        if (hitPaths.has(r.page.sourceFile) && !unverified.has(r.page.sourceFile)) add(r.page.seedKeys, key)
      }
    } catch (error) {
      const reason = safeReason(error, 'METADATA_READ_FAILED')
      add(input.reasons, reason)
      for (const row of ledgerRows) {row.associationResult = 'unknown'; row.reasons = [reason]}
      if (touched.size) clue(touchedIds, [], [...hitPaths], [gitRef(oid)], [reason])
      for (const r of touched) { r.interval.association = 'unknown'; add(r.page.reasons, reason) }
    }
    if (unresolvedHits.size) {
      for (const p of unresolvedHits) add(p.reasons, unresolved.get(p)!)
      clue([...unresolvedHits, ...[...touched].map(r => r.page)].map(p => p.pageId), key ? [key] : [], raw.map(d => d.path), [gitRef(oid)], ['INCOMPLETE_SOURCE_INTERVAL'])
    }
    for (const [path, consumers] of fragmentHits) clue(consumers.map(r => r.page.pageId), key ? [key] : [], [path], [gitRef(oid)], ['FRAGMENT_REQUIRES_COLLECTOR'])
    if ([...touched].some(r => r.page.active !== false) && [...touched].some(r => r.page.active === false)) {
      clue([...touched].map(r => r.page.pageId), key ? [key] : [], raw.map(d => d.path), [gitRef(oid)], [])
    }
  }
  // A pull's file list describes its net result. Wait for all ordinary
  // edges before certifying either a restored path or a split edit.
  async function proveLinear(pull: NonNullable<Association['pull']>, path: string, expected?: string) {
    const metadata = pull.singlePageProof
    if (!ledger || !retain || !metadata) return
    const facts = await linearPathFacts(store, history, pull.identity, path, ranges, expected)
    if (!facts) return
    const rows: BatchEdge[] = [], steps: BatchLinearPath['steps'] = [], earlier: string[] = []
    for (const step of facts.steps) {
      let observation = observed.get(step.commit)
      if (!step.rangeIds.length && !observation) {
        // An edit already incorporated by every lock has no ledger row.
        // Still require the same unique PR association before using it.
        observation = await api.association(step.commit)
        observed.set(step.commit, observation)
      }
      if (observation?.pull?.identity.number !== pull.identity.number || !observation.singlePage ||
          observation.pull.singlePageProof?.detail.digest !== metadata.detail.digest ||
          observation.pull.singlePageProof.files.digest !== metadata.files.digest) return
      steps.push({...step, associationRef: retain(observation.singlePage.body)})
      if (!step.rangeIds.length) { earlier.push(observation.singlePage.digest); continue }
      const matching = ledger.filter(row => row.commit === step.commit && row.parent === step.parent &&
        (row.newPath === path || row.oldPath === path))
      if (matching.length !== 1) return
      const [row] = matching
      if (expected ? row.associationResult !== 'complete' : row.reasons.join() !== 'PR_CHANGED_PATH_UNVERIFIED') return
      rows.push(row)
    }
    const proof = {...facts, steps, detailRef: retain(metadata.detail.body), filesRef: retain(metadata.files.body)}
    if (!rows.length || !rows.every(row => stepMatches(proof, row))) return
    return {proof, rows, earlier}
  }
  if (ledger && retain) for (const {pull, path} of omitted.values()) {
    const result = await proveLinear(pull, path)
    if (!result) continue
    const ref = retain(canonicalBytes(BatchRestoreProofSchema.parse({...result.proof, kind: 'guides-merged-restore-v2'})))
    for (const row of result.rows) {
      row.associationResult = 'restored'; row.restorationRef = ref; row.reasons = []
      row.evidence = unique([...row.evidence, ...result.earlier]).sort(compareUtf8)
    }
  }
  if (ledger && retain) for (const {row, pull, observation, lockRanges} of potentialCopies) {
    const expectedReason = lockRanges ? 'LOCK_SIDE_MERGE_REQUIRES_COLLECTOR' : 'PR_CHANGED_PATH_UNVERIFIED'
    if (row.associationResult !== 'unknown' || row.reasons.join() !== expectedReason || !pull.singlePageProof) continue
    const facts = await importedCopyFacts(store, history, pull.identity, row, ledger, lockRanges ?? ranges, !!lockRanges)
    if (!facts) continue
    const proof = BatchCopyProofSchema.parse({...facts, detailRef: retain(pull.singlePageProof.detail.body),
      filesRef: retain(pull.singlePageProof.files.body), associationRef: retain(observation.body)})
    row.associationResult = 'copied'; row.seedKey = null; row.introductionOid = null
    row.copyRef = retain(canonicalBytes(proof)); row.reasons = []
  }
  for (const {range, key, file, ref} of pendingPrPaths.values()) {
    const merge = mergePaths.get(key + ':' + file.path), {page} = range
    let certificate: BatchBlobRef | undefined
    if (merge && retain && ledger && registryStore && file.path === page.sourceFile &&
        observed.get(merge.row.commit)?.pull?.identity.base === merge.row.parent &&
        file.sha === merge.row.newOid && !merge.row.atLockRef && merge.row.associationResult === 'complete' &&
        merge.row.seedKey === key && merge.row.rangeIds.includes(page.pageId) && range.members.has(merge.row.commit) &&
        range.members.has(history.parents(merge.row.commit)[1]) &&
        history.introduces(page.oldNext, merge.row.commit, merge.row.parent!, history.parents(merge.row.commit)[1], 0)) {
      // A proven carry must already be present on the feature side at the consumed lock.
      const head = history.parents(merge.row.commit)[1]
      const lockPath = group + '/pages/' + page.pageId + '/lock.yaml'
      const lock = utf8.decode((await registryStore.file(input.pins.master, lockPath)).bytes)
      const feature = await store.regularIdentity(head, file.path)
      if (lock === `schema_version: 1
current: ${page.current}
next: ${page.oldNext}
` &&
          feature?.oid === file.sha && feature.mode === merge.row.newMode &&
          await provePathAtLock(store, history, range, merge.row, ledger)) {
        certificate = retain(canonicalBytes(BatchAtLockProofSchema.parse({pageId: page.pageId, detailRef: retain(merge.detail.body),
          filesRef: retain(merge.files.body), associationRef: retain(merge.association.body)})))
        merge.row.atLockRef = certificate
      }
    }
    let marker = 'at-lock:'
    if (!certificate && merge && retain && registryStore && file.path === page.sourceFile && !merge.row.atLockRef &&
        merge.row.associationResult === 'complete' && merge.row.seedKey === key && merge.row.rangeIds.includes(page.pageId) &&
        history.isAncestor(page.oldNext, merge.row.parent!)) {
      const pull = observed.get(merge.row.commit)?.pull
      const result = pull && await proveLinear(pull, file.path, file.sha)
      if (result && result.proof.steps.every(step => step.rangeIds.includes(page.pageId))) {
        marker = 'pr-path:'
        certificate = retain(canonicalBytes(BatchAtLockProofSchema.parse({...result.proof, kind: 'guides-pr-path-v1',
          pageId: page.pageId, associationRef: retain(merge.association.body)})))
        merge.row.atLockRef = certificate
      }
    }
    clue([page.pageId], [key], [file.path], certificate ? [ref, marker + certificate.sha256] : [ref],
      ['PR_PATH_REQUIRES_COLLECTOR'])
  }
  const survivingTouches = new Map<PageRange, Set<string>>()
  for (const {range, commit, path, row} of intervalTouches) {
    if (row?.associationResult === 'copied') continue
    add(range.interval.commits, commit); add(range.interval.changePaths, path)
    const paths = survivingTouches.get(range) ?? new Set<string>()
    paths.add(path); survivingTouches.set(range, paths)
  }
  for (const {range, path, row} of intervalTouches) {
    if (row?.associationResult !== 'copied' || survivingTouches.get(range)?.has(path) || path !== range.page.sourceFile) continue
    const change = changes.get(path)
    if (!change) continue
    change.pageIds = change.pageIds?.filter(id => id !== range.page.pageId)
    if (change.kind === 'source' && !change.pageIds?.length) change.kind = 'other'
  }
  for (const {range, key, oid, paths, rows} of uncertainties) {
    const unproven = paths.filter(path => !rows.some(row => (row.associationResult === 'copied' || row.associationResult === 'restored') && row.newPath === path && row.oldPath === path))
    if (!unproven.length) {
      if (rows.some(row => row.associationResult === 'restored' && row.newPath === range.page.sourceFile)) add(range.page.seedKeys, key)
      continue
    }
    range.interval.association = 'unknown'; add(range.page.reasons, 'PR_CHANGED_PATH_UNVERIFIED')
    clue([range.page.pageId], [key], unproven, [gitRef(oid)], ['PR_CHANGED_PATH_UNVERIFIED'])
  }
  for (const {oid, parent, touches} of lockSideUncertainties) {
    const unproven = touches.filter(touch => touch.row?.associationResult !== 'copied')
    const affected = new Set(unproven.map(touch => touch.range))
    if (!affected.size) continue
    for (const r of affected) { r.interval.association = 'unknown'; add(r.page.reasons, 'LOCK_SIDE_MERGE_REQUIRES_COLLECTOR') }
    clue([...affected].map(r => r.page.pageId), [], unproven.map(touch => touch.path), [gitRef(oid), 'parent:' + parent], ['LOCK_SIDE_MERGE_REQUIRES_COLLECTOR'])
  }
  for (const r of ranges) if (r.page.active === false && r.interval.commits.length) {
    r.page.intervals.push(r.interval)
    if ([...r.members].some(oid => !activeCommits.has(oid))) r.interval.association = 'unknown'
  }
  return history.records()
}

/** Observe three independent fixed refs. No caller pin, network address, repository identity or mode can select an observed result. */
export async function collectBatchDiscovery(options: BatchDiscoveryOptions, testSeam?: BatchGitHubTestSeam) {
  const budget = batchDiscoveryBudget(), api = createBatchGitHub(budget, testSeam, 'discovery')
  try {
    if (Object.keys(options).sort().join(',') !== 'sourceRepository,tools,zdocRepository') stop('BATCH_OPTIONS_INVALID')
    if (!GitShaSchema.safeParse(options.tools).success) stop('TOOLS_IDENTITY_INVALID')
    const pins = await api.pins(), zdoc = await BatchGitStore.open(options.zdocRepository, budget)
    const pages = await registry(zdoc, pins, budget)
    const input: BatchDiscoveryInput = { observation: 'observed', tools: options.tools, pins, pages, seeds: [], changes: [], dependencies: [], reasons: [] }
    await readBatchPublicationInventory(zdoc, input)
    try {
      const source = await BatchGitStore.open(options.sourceRepository, budget)
      await observeSource(source, input, api, budget)
      await source.verify()
    } catch (error) {
      const reason = safeReason(error, 'SOURCE_INSPECTION_UNAVAILABLE')
      add(input.reasons, reason)
      for (const page of pages) if (page.active !== false) {
        add(page.reasons, reason)
        for (const range of page.intervals) range.association = 'unknown'
      }
    }
    try { await zdoc.verify() } catch { add(input.reasons, 'ZDOC_METADATA_UNVERIFIED') }
    try {
      const final = await api.pins()
      if (pins.master !== final.master || pins.dev !== final.dev || pins.source !== final.source) add(input.reasons, 'OBSERVED_REF_MOVED')
    } catch { add(input.reasons, 'FINAL_REFS_UNVERIFIED') }
    return discoverBatches(input)
  } catch (error) { stop(safeReason(error, 'BATCH_INVENTORY_UNAVAILABLE')) }
  finally { api.close() }
}


declare const discoveryBrand: unique symbol
export type BatchDiscoveryCapture = {readonly [discoveryBrand]: true}
interface CapturedDiscovery {
  origin: BatchOrigin; report: ReturnType<typeof discoverBatches>; ledger: BatchEdge[];
  introductionOrder: {oid: string; parents: string[]}[]; evidence: {ref: BatchBlobRef; bytes: Uint8Array}[]
}
const observedDiscoveries = new WeakMap<object, CapturedDiscovery>()
const replayDiscoveries = new WeakMap<object, CapturedDiscovery>()
export function readBatchDiscoveryCapture(capture: BatchDiscoveryCapture): Readonly<CapturedDiscovery> {
  const found = observedDiscoveries.get(capture) ?? replayDiscoveries.get(capture)
  if (!found) stop('BATCH_DISCOVERY_CAPTURE_INVALID')
  return found
}
async function captureDiscovery(options: BatchDiscoveryOptions, origin: BatchOrigin, seam?: BatchGitHubTestSeam, pinnedPins?: Pins): Promise<BatchDiscoveryCapture> {
  if (Object.keys(options).sort().join(',') !== 'sourceRepository,tools,zdocRepository') stop('BATCH_OPTIONS_INVALID')
  GitShaSchema.parse(options.tools)
  const budget = batchDiscoveryBudget(), api = createBatchGitHub(budget, seam, 'discovery')
  try {
    let pins: Pins
    if (pinnedPins) {
      if (origin.kind !== 'observed') stop('BATCH_OPTIONS_INVALID')
      GitShaSchema.parse(pinnedPins.master); GitShaSchema.parse(pinnedPins.dev); GitShaSchema.parse(pinnedPins.source)
      if (pinnedPins.master !== options.tools) stop('OBSERVED_REF_MOVED')
      const exactPins: Pins = {master: pinnedPins.master, dev: pinnedPins.dev, source: pinnedPins.source}
      const [{verifyBatchPinsFreshness}, {currentBatchLifetime}] = await Promise.all([
        import('./batch-github'),
        import('./evidence'),
      ])
      await verifyBatchPinsFreshness(exactPins, undefined, currentBatchLifetime()?.signal)
      pins = exactPins
    } else {
      pins = await api.pins()
      if (origin.kind === 'observed' && pins.master !== options.tools) stop('OBSERVED_REF_MOVED')
    }
    const zdoc = await BatchGitStore.open(options.zdocRepository, budget), pages = await registry(zdoc, pins, budget)
    const input: BatchDiscoveryInput = {observation: origin.kind, tools: options.tools, pins, pages, seeds: [], changes: [], dependencies: [], reasons: []}
    const ledger: BatchEdge[] = [], evidence: CapturedDiscovery['evidence'] = []
    await readBatchPublicationInventory(zdoc, input)
    const source = await BatchGitStore.open(options.sourceRepository, budget)
    const retained = new Map<string, BatchBlobRef>()
    const retain = (bytes: Uint8Array) => {
      const ref = batchRef(bytes)
      if (!retained.has(ref.sha256)) { retained.set(ref.sha256, ref); evidence.push({ref, bytes}) }
      return ref
    }
    const introductionOrder = await observeSource(source, input, api, budget, ledger, retain, zdoc)
    await source.verify(); await zdoc.verify()
    if (pinnedPins) {
      const [{verifyBatchPinsFreshness}, {currentBatchLifetime}] = await Promise.all([
        import('./batch-github'),
        import('./evidence'),
      ])
      await verifyBatchPinsFreshness(pins, undefined, currentBatchLifetime()?.signal)
    } else {
      const final = await api.pins()
      if (Object.keys(pins).some(k => pins[k as keyof Pins] !== final[k as keyof Pins])) stop('OBSERVED_REF_MOVED')
    }
    const objects = [...source.evidenceObjects(), ...zdoc.evidenceObjects()].map(object => {
      const ref = batchRef(object.bytes); evidence.push({ref, bytes: object.bytes}); return {oid: object.oid, kind: object.kind, ref}
    }).sort((a, b) => compareUtf8(a.oid, b.oid))
    const proofBytes = canonicalBytes({objects: [...new Map(objects.map(o => [o.oid, o])).values()]}), proofRef = batchRef(proofBytes)
    evidence.push({ref: proofRef, bytes: proofBytes})
    for (const row of ledger) row.evidenceRefs = [proofRef]
    const capture = Object.freeze({}) as BatchDiscoveryCapture
    // Do not freeze typed arrays; only private refs/values leave this module.
    const value = Object.freeze({origin: immutable(structuredClone(origin)), report: immutable(discoverBatches(input)), ledger: immutable(ledger), introductionOrder: immutable(introductionOrder),
      evidence: Object.freeze(evidence.map(e => Object.freeze({ref: immutable(e.ref), bytes: e.bytes}))) as unknown as CapturedDiscovery['evidence']})
    budget.remaining()
    ;(origin.kind === 'observed' ? observedDiscoveries : replayDiscoveries).set(capture, value)
    return capture
  } finally { api.close() }
}
/** Internal observed acquisition, with no caller pins or fixture transport. */
export function observeBatchDiscovery(options: BatchDiscoveryOptions) {return captureDiscovery(options, {kind: 'observed'})}
/** Internal observed acquisition pinned to shard-plan commits, gated by scoped forward freshness. */
export function observeBatchDiscoveryAtPins(options: BatchDiscoveryOptions, pins: Pins) {
  return captureDiscovery(options, {kind: 'observed'}, undefined, pins)
}
/** Enumerate UTF-8 sorted Guides page IDs from the local zdoc master commit (zero network calls). */
export async function listBatchRegistryPages(zdocRepository: string, pins: Pins): Promise<readonly {pageId: string; current: string; oldNext: string}[]> {
  const budget = batchDiscoveryBudget()
  const zdoc = await BatchGitStore.open(zdocRepository, budget)
  const pages = await registry(zdoc, pins, budget)
  await zdoc.verify()
  return pages.map(p => ({pageId: p.pageId, current: p.current, oldNext: p.oldNext}))
}
/** Fixture acquisition remains nominally and digest-bound replay evidence. */
export function replayBatchDiscovery(options: BatchDiscoveryOptions, replay: {fixtureBytes: Uint8Array; replayClockMs: number}, seam: BatchGitHubTestSeam) {
  return captureDiscovery(options, {kind: 'replay', fixtureSha256: batchSha256(replay.fixtureBytes), replayClockMs: replay.replayClockMs}, seam)
}
