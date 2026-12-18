import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isDeepStrictEqual as equal } from 'node:util'
import * as z from 'zod'
import { DigestSchema, GitShaSchema } from '../../core/updates/envelope'
import { GitLinkInputReader } from '../links-input'
import { MilvusDocsReaderError } from '../reader-errors'
import { isFetchProducerContext, isMeasuredBatchContext, isMeasuredPageGrant, type MeasuredBatchContext, type PageGrant, type FetchProducerContext, type ProducerAuthentication } from './trusted-fetch-producer'
import { gitRead, sha } from './git'
import { isGitRun, sameBatchFetchRun, selectBatchFetchRun, batchSelectionArtifact, exactlyOne, guidesScanWindow, isBatchFetchRun, latestGuidesRun, stepWindow, successfulJob } from './guides-run-metadata'
export { latestGuidesRun } from './guides-run-metadata'
import { boundArtifact, object, type ReadonlyGitHub, retainedMetadata } from './github'
import { assertScopedForwardCompare, isBatchDevProtectedPath } from './batch-github'
import { LifecycleHttpError } from './guides-lifecycle-transport'
import { parseFetchSelectionZip, parseRemoteZip } from './remote-github'
import { parseStrictJson } from '../../core/updates/canonical'
import {immutable} from '../../core/updates/types'
import { sharedReceiptPath, validateSharedReceipt, validateSharedSnapshotRecord } from '../../core/handoff/source-state'
import { englishHistory } from './git-skips'
import { verifyGitPublication } from './git-publication'
import { parseLock } from '../../core/lock'
import { parseYaml } from '../../core/yaml'
import { loadTocGuidesControlPlaneFromGit } from '../../../toc/adapters/control-plane'
import type { TocGuidesControlPlaneView } from '../../../toc/core/control-plane'
import { tocBaseAppToken, tocRecordId } from '../toc-guides'

const require = createRequire(import.meta.url)
const { validatePublicationResults, validatePublicationSelection } = require('../../../../../../scripts/docs-workflow/publication-contracts.js')
const {validateRegenerationEvidence} = require('../../../../../../scripts/docs-workflow/guides-shared-regeneration.js')
const sharedBundle = require('../../../lark/sharedPageBundle.js')
const { validatePublishedReceipt } = require('../../../lark/sharedPagePublication.js')
const renderIdentity = require('../../../lark/sharedPageRenderIdentity.js')
const { validateCandidateSnapshot } = require('../../../lark/sourceSnapshot.js')
const apiRoot = 'repos/zilliztech/zdoc'
const publishedSnapshot = 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'
const sha256 = (bytes: string | Uint8Array) => createHash('sha256').update(bytes).digest('hex')
type Row = Record<string, any>
type Metadata = Awaited<ReturnType<typeof retainedMetadata>>
export type SelectedPage = { page: string; producerRepo: string; devRepo: string; dev: string }
const unknown = (reason: string) => ({ reason } as const)

const policyPath = 'packages/docs-tooling/src/shared-docs/adapters/updates/reviewed-fetch-tree.json'
const reviewed = require('./reviewed-fetch-tree.json') as {
  legacyCensus: { producer: string; runId: number; attempt: number; artifactId: number; zipDigest: string;
    page: string; recordId: string; verifiedAt: string; tableCount: number; recordCount: number; membershipSha256: string }
}

function gitBlobOid(bytes: Uint8Array) {
  return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
}

// A tree OID changes along the entire path to the policy that records its own fingerprint.
// Normalize just those OIDs, after checking the policy blob against the trusted checkout.
// All other paths, types, modes and OIDs (including empty subtrees) enter the fingerprint.
export function producerInventoryDigest(tree: string, policyBytes: Uint8Array) {
  const policyOid = gitBlobOid(policyBytes)
  if (!tree.endsWith('\0') || tree.includes('\uFFFD')) throw new Error('Invalid producer tree listing')
  const digest = createHash('sha256')
  let foundPolicy = false
  for (const entry of tree.slice(0, -1).split('\0')) {
    const separator = entry.indexOf('\t'), path = entry.slice(separator + 1)
    const header = entry.slice(0, separator)
    if (path === policyPath) {
      if (foundPolicy || header !== `100644 blob ${policyOid}`) throw new Error('Producer review policy differs')
      foundPolicy = true
      digest.update(`100644 blob <review-policy>\t${path}\0`)
    } else if (policyPath.startsWith(path + '/')) {
      if (!/^040000 tree [0-9a-f]{40}$/.test(header)) throw new Error('Invalid producer policy directory')
      digest.update(`040000 tree <policy-directory>\t${path}\0`)
    } else {
      digest.update(entry + '\0')
    }
  }
  if (!foundPolicy) throw new Error('Missing producer review policy')
  return digest.digest('hex')
}

const registration = z.strictObject({
  page: z.literal('json-field-overview'), producer: GitShaSchema, policyBlobOid: GitShaSchema, policySha256: DigestSchema,
  producerInventorySha256: DigestSchema, runId: z.number().int().positive(), attempt: z.number().int().positive(),
})
const registry = z.strictObject({ registrations: z.array(registration).max(1) })
const readRegistry = () => readFile(new URL('./reviewed-scheduled-fetch.json', import.meta.url))

export async function reviewedProducerInventory(tree: string, trustedPolicy: Uint8Array, run: Row, page: string,
  readProducerPolicy: () => Promise<Uint8Array>, readRegistrations: () => Promise<Uint8Array> = readRegistry) {
  // Preserve the ordinary policy even when the single-run registration is absent or unusable.
  try {
    const actual = producerInventoryDigest(tree, trustedPolicy)
    if (actual === object(parseStrictJson(trustedPolicy)).strictProducerSha256) return actual
  } catch { /* A previously reviewed producer may have a different policy blob. */ }

  if (page !== 'json-field-overview' || run.repository?.id !== 660446555 || run.head_repository?.id !== 660446555 ||
    run.workflow_id !== 83360731 || run.path !== '.github/workflows/fetch-docs.yml' || run.head_branch !== 'master' ||
    run.event !== 'schedule' || run.status !== 'completed' || run.conclusion !== 'success') return undefined
  try {
    const [entry] = registry.parse(parseStrictJson(await readRegistrations())).registrations
    if (!entry || entry.producer !== run.head_sha || entry.runId !== run.id || entry.attempt !== run.run_attempt) return undefined
    const original = await readProducerPolicy()
    if (gitBlobOid(original) !== entry.policyBlobOid || sha256(original) !== entry.policySha256) return undefined
    const actual = producerInventoryDigest(tree, original)
    return actual === entry.producerInventorySha256 ? actual : undefined
  } catch { return undefined }
}

export function recordMembership(rows: Row[]) {
  const tables = new Map<string, string[]>(), ids = new Set<string>()
  for (const {record_id: id, base_table_id: table} of rows) {
    if (typeof id !== 'string' || !/^[a-zA-Z0-9]+$/.test(id) || typeof table !== 'string' ||
      !/^[a-zA-Z0-9]+$/.test(table) || ids.has(id)) return undefined
    ids.add(id)
    const members = tables.get(table) ?? []
    members.push(id)
    tables.set(table, members)
  }
  const groups = [...tables.keys()].sort().map(table => {
    const members = tables.get(table)!
    return [table, members.length, sha256(members.sort().join('\n'))]
  })
  return {tableCount: tables.size, recordCount: ids.size, membershipSha256: sha256(JSON.stringify(groups))}
}
function during(time: string, window: ReturnType<typeof stepWindow>) {
  const instant = Date.parse(time)
  // Actions reports whole seconds, whereas stage metadata has milliseconds.
  return window !== undefined && instant >= window.start && instant < window.end + 1000
}

function resolveObservedControlPlane(bundle: Row, snapshot: Row): 'git-toc' | 'feishu-snapshot' | null {
  const snapSrc = snapshot?.control_plane_source
  const bundleSrc = bundle?.preparation?.control_plane_source
  if (snapSrc !== undefined && snapSrc !== 'git-toc' && snapSrc !== 'feishu-snapshot') return null
  if (bundleSrc !== undefined && bundleSrc !== 'git-toc' && bundleSrc !== 'feishu-snapshot') return null
  if (snapSrc === 'git-toc' || bundleSrc === 'git-toc') {
    if (snapSrc !== 'git-toc') return null
    if (bundleSrc !== undefined && bundleSrc !== 'git-toc') return null
    if (snapshot?.base_app_token !== tocBaseAppToken('en')) return null
    return 'git-toc'
  }
  return 'feishu-snapshot'
}

export function observedRecord(bundle: Row, snapshot: Row, page: string, options?: { tocView?: TocGuidesControlPlaneView }) {
  const link = `https://github.com/zilliztech/zdoc/tree/master/shared-docs/guides/pages/${page}`
  const controlPlane = resolveObservedControlPlane(bundle, snapshot)
  if (!controlPlane) return undefined
  const isGitToc = controlPlane === 'git-toc'
  if (isGitToc) {
    const record = exactlyOne(snapshot.records, r => r.slug === page || r.shared_page?.page === page)
    if (!record || record.doc_link !== link || record.slug !== page ||
      record.source_kind !== 'shared-page' || record.placement_type !== 'canonical' ||
      record.shared_page?.group !== 'guides' || record.shared_page?.page !== page ||
      !['current', 'next', 'retire-in-next'].includes(record.release_channel) ||
      typeof record.record_id !== 'string' || !/^[a-zA-Z0-9]+$/.test(record.record_id) ||
      typeof record.table_id !== 'string' || !/^[a-zA-Z0-9]+$/.test(record.table_id) ||
      !Array.isArray(record.publish_targets) || record.publish_targets.some((t: unknown) => typeof t !== 'string')) {
      return undefined
    }
    if (options?.tocView) {
      const tocPage = options.tocView.pagesById.get(page)
      if (!tocPage || tocPage.hidden || tocPage.owner !== 'shared-docs' || tocPage.channel !== record.release_channel ||
        tocPage.tableId !== record.table_id ||
        (record.record_id !== tocPage.recordId && record.record_id !== tocRecordId('en', page))) {
        return undefined
      }
      const expectedTargets = [...tocPage.publishTargets].map(t => t.toLowerCase()).sort()
      const actualTargets = record.publish_targets.map((t: string) => t.toLowerCase()).sort()
      if (!equal(expectedTargets, actualTargets)) return undefined
    }
    if (Array.isArray(bundle.preparation?.records) && bundle.preparation.records.length > 0) {
      const rawMatches = bundle.preparation.records.filter((row: Row) =>
        row.record_id === record.record_id || row.fields?.Docs?.link === link || row.fields?.Slug === page)
      if (rawMatches.length > 1) return undefined
      if (rawMatches.length === 1) {
        const raw = rawMatches[0]
        if (raw.record_id !== record.record_id || raw.base_table_id !== record.table_id) return undefined
      }
    }
    const outcome = exactlyOne(bundle.outcomes, row => row.record_id === record.record_id || row.page === page)
    const validStatus = record.release_channel === 'retire-in-next'
      ? ['success', 'reused', 'retired'].includes(outcome?.status)
      : ['success', 'reused'].includes(outcome?.status)
    if (!outcome || outcome.record_id !== record.record_id || outcome.page !== page || !validStatus ||
      (outcome.status !== 'retired' && !equal(outcome.identity, record.shared_page))) return undefined
    return { record, outcome }
  }
  const raw = exactlyOne(bundle.preparation.records, row => row.fields?.Docs?.link === link || row.fields?.Slug === page)
  const record = exactlyOne(snapshot.records, r => r.slug === page || r.shared_page?.page === page)
  if (!raw || !record || raw.fields['Placement Type'] !== 'canonical' || raw.fields.Docs?.link !== link ||
    raw.fields.Slug !== page || !['CURRENT', 'NEXT', 'RETIRE-IN-NEXT'].includes(raw.fields['Release Channel']) ||
    raw.fields['Release Channel'].toLowerCase() !== record.release_channel || !Array.isArray(raw.fields.Targets) ||
    !equal([...raw.fields.Targets].sort(), record.publish_targets) || record.doc_link !== link ||
    raw.record_id !== record.record_id || raw.base_table_id !== record.table_id ||
    record.source_kind !== 'shared-page' || record.placement_type !== 'canonical' || record.shared_page?.page !== page) return undefined
  const outcome = exactlyOne(bundle.outcomes, row => row.record_id === raw.record_id || row.page === page)
  const validStatus = record.release_channel === 'retire-in-next'
    ? ['success', 'reused', 'retired'].includes(outcome?.status)
    : ['success', 'reused'].includes(outcome?.status)
  if (!outcome || outcome.record_id !== raw.record_id || outcome.page !== page || !validStatus ||
    (outcome.status !== 'retired' && !equal(outcome.identity, record.shared_page))) return undefined
  return { record, outcome }
}

const publicationManifestPath = 'generated/en/manifests/shared-pages/guides/_publication.json'
const activeStatePath = 'generated/en/manifests/shared-pages/guides/active.json'

async function readOptionalGitJson(reader: GitLinkInputReader, commit: string, path: string): Promise<
  | { status: 'ok'; bytes: Uint8Array; json: Row }
  | { status: 'missing' }
  | { status: 'invalid' }
> {
  let bytes: Uint8Array
  try {
    bytes = await reader.readBytes(commit, path)
  } catch (error) {
    if (error instanceof MilvusDocsReaderError && error.code === 'MISSING_FILE') {
      return { status: 'missing' }
    }
    return { status: 'invalid' }
  }
  try {
    const parsed = parseStrictJson(bytes)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { status: 'invalid' }
    return { status: 'ok', bytes, json: parsed as Row }
  } catch {
    return { status: 'invalid' }
  }
}

export async function selectedObservation(api: ReadonlyGitHub, facts: Metadata, manifest: Row, snapshot: Row, payload: string, selected: SelectedPage, fetchProducerContext?: FetchProducerContext,
  batch?: {context: MeasuredBatchContext; grant: PageGrant; common: ReviewedCommon}) {
  const { run } = facts
  const isGitTocSnapshot = snapshot.control_plane_source === 'git-toc'
  const validBaseToken = isGitTocSnapshot
    ? snapshot.base_app_token === tocBaseAppToken('en')
    : snapshot.base_app_token === 'Ac7xbs2k1ad7bjsCXr0ccHe9nMh'
  if (!sha(run.head_sha) || run.head_repository?.id !== 660446555 || run.workflow_id !== 83360731 ||
    !validBaseToken) return unknown('BASE_SCAN_PRODUCER_UNPROVEN')
  // Explicit measured v2 branch precedes every historical/pilot lookup. Neither
  // a method JSON object nor a replayed lifecycle identity is a grant.
  if (batch) {
    if (!isMeasuredBatchContext(batch.context) || !isMeasuredPageGrant(batch.grant, batch.context, selected.page) ||
      !isBatchFetchRun(run) || (run.event === 'workflow_dispatch' && !batch.common.selectionArtifact)) return unknown('BASE_SCAN_PRODUCER_UNPROVEN')
    const method = await batch.grant.authenticate(selected.page, {id: run.id, attempt: 1, head: run.head_sha})
    const result = await readReviewedObservation(api, facts, manifest, snapshot, payload, selected, batch.common)
    if ('identity' in result) Object.assign(result.identity, {producerAuthentication: method})
    return result
  }
  const legacy = reviewed.legacyCensus
  const legacyProducer = run.head_sha === legacy.producer
  let producerInventorySha256: string | undefined
  let producerAuthentication: ProducerAuthentication | undefined
  if (legacyProducer) {
    if (run.id !== legacy.runId || run.run_attempt !== legacy.attempt || facts.artifact.id !== legacy.artifactId ||
      facts.artifact.digest !== legacy.zipDigest || selected.page !== legacy.page) return unknown('BASE_SCAN_CENSUS_UNPROVEN')
  } else {
    let tree: string | undefined
    try { tree = await gitRead(selected.producerRepo, ['ls-tree', '-r', '-t', '-z', '--full-tree', run.head_sha]) } catch { /* New path reads only the fixed Git store. */ }
    const bytes = await readFile(new URL('./reviewed-fetch-tree.json', import.meta.url))
    producerInventorySha256 = tree === undefined ? undefined : await reviewedProducerInventory(tree, bytes, run, selected.page,
      () => new GitLinkInputReader(selected.producerRepo).readBytes(run.head_sha, policyPath))
    if (!producerInventorySha256) {
      if (selected.page !== 'json-field-overview' || run.repository?.id !== 660446555 || run.head_repository?.id !== 660446555 ||
        run.workflow_id !== 83360731 || run.path !== '.github/workflows/fetch-docs.yml' || run.head_branch !== 'master' ||
        run.event !== 'schedule' || run.run_attempt !== 1 || run.status !== 'completed' || run.conclusion !== 'success') return unknown('BASE_SCAN_PRODUCER_UNPROVEN')
      if (!isFetchProducerContext(fetchProducerContext)) return unknown('FETCH_PROFILE_CONTEXT_UNAVAILABLE')
      const proof = await fetchProducerContext.authenticate(run.head_sha)
      if ('reason' in proof) return unknown(proof.reason)
      if (proof.kind !== 'fetch-producer-profile-v1' || proof.producer !== run.head_sha || !sha(proof.trustedTools) ||
        !/^[0-9a-f]{64}$/.test(proof.profileSha256)) return unknown('FETCH_PROFILE_CONTEXT_UNAVAILABLE')
      producerAuthentication = proof
    }
  }
  const result = await readReviewedObservation(api, facts, manifest, snapshot, payload, selected)
  if (!('identity' in result)) return result
  if (legacyProducer && (result.recordId !== legacy.recordId || result.identity.membershipSha256 !== legacy.membershipSha256 ||
    result.identity.recordCount !== legacy.recordCount || result.identity.tableCount !== legacy.tableCount)) return unknown('BASE_SCAN_CENSUS_UNPROVEN')
  Object.assign(result.identity, legacyProducer ? {censusVerifiedAt: legacy.verifiedAt} :
    producerAuthentication ? {producerAuthentication} : {producerInventorySha256})
  return result
}

// Called after stage validation and reviewed producer authentication. Reused
// evidence is also fully revalidated here before its archived bytes enter Git checks.
export async function readReviewedObservation(api: ReadonlyGitHub, facts: Metadata, manifest: Row, snapshot: Row, payload: string, selected: SelectedPage, common?: ReviewedCommon) {
  const cached = common && reviewedCommons.get(common)
  if (common && (!cached || cached.api !== api || cached.facts !== facts || cached.dev !== selected.dev || !equal(cached.snapshot, facts))) throw Error('BATCH_COMMON_BINDING_INVALID')
  if (cached) facts = cached.snapshot
  const { run, jobs, artifact } = facts
  if (run.event === 'workflow_dispatch' && !common?.selectionArtifact) return unknown('BATCH_MANUAL_FETCH_UNPROVEN')
  const job = successfulJob(jobs, 'produce_guides_sources / fetch', run)
  const scan = guidesScanWindow(job, snapshot)
  if (!scan || !during(snapshot.generated_at, scan) || !stepWindow(job, 'Generate selected shared Guides sources') ||
    !during(artifact.created_at, stepWindow(job, 'Run actions/upload-artifact@v6'))) return unknown('BASE_SCAN_ATTEMPT_UNPROVEN')

  // validateGuidesStageArtifact has authenticated the bundle, its contents,
  // the outcomes and their bindings to this candidate.
  const bundlePath = 'tmp/docs-tooling/en/shared-pages/guides/bundle.json'
  if (!manifest.files.some((f: Row) => f.path === bundlePath)) return unknown('BASE_SCAN_RECORD_UNPROVEN')
  if (cached?.source && (cached.source.payload !== payload || !equal(cached.source.manifest, manifest) || !equal(cached.source.snapshot, snapshot))) throw Error('BATCH_COMMON_BINDING_INVALID')
  const bundleBytes = cached?.source?.bundleBytes ?? await readFile(join(payload, bundlePath))
  const bundle = cached?.source?.bundle ?? JSON.parse(bundleBytes.toString())
  const controlPlane = resolveObservedControlPlane(bundle, snapshot)
  if (!controlPlane) return unknown('BASE_SCAN_PRODUCER_UNPROVEN')
  const isGitToc = controlPlane === 'git-toc'
  let tocControlPlane: Awaited<ReturnType<typeof loadTocGuidesControlPlaneFromGit>> | undefined
  if (isGitToc) {
    try {
      tocControlPlane = await loadTocGuidesControlPlaneFromGit({
        site: 'en',
        masterRepository: selected.producerRepo,
        masterCommit: run.head_sha,
        devRepository: selected.devRepo,
        devCommit: manifest.devBaselineSha,
        checkOrphans: false,
      })
    } catch {
      return unknown('BASE_SCAN_PRODUCER_UNPROVEN')
    }
    if (typeof snapshot.toc_tree_sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(snapshot.toc_tree_sha256) ||
      snapshot.toc_tree_sha256 !== tocControlPlane.tocTreeSha256) {
      return unknown('BASE_SCAN_PRODUCER_UNPROVEN')
    }
  }
  const membershipRows = Array.isArray(bundle.preparation?.records) && bundle.preparation.records.length > 0
    ? bundle.preparation.records
    : tocControlPlane
      ? tocControlPlane.view.pages.filter(p => !p.hidden).map(p => ({ record_id: p.recordId, base_table_id: p.tableId }))
      : []
  const membership = recordMembership(membershipRows)
  if (!membership) return unknown('BASE_SCAN_CENSUS_UNPROVEN')
  const observation = observedRecord(bundle, snapshot, selected.page, tocControlPlane ? { tocView: tocControlPlane.view } : undefined)
  const link = `https://github.com/zilliztech/zdoc/tree/master/shared-docs/guides/pages/${selected.page}`
  const tocHasActivePage = Boolean(
    tocControlPlane?.view.pagesById.get(selected.page) &&
    !tocControlPlane.view.pagesById.get(selected.page)!.hidden &&
    tocControlPlane.view.pagesById.get(selected.page)!.owner === 'shared-docs',
  )
  const hasAnyActiveRecord =
    tocHasActivePage ||
    (Array.isArray(bundle.preparation?.records) && bundle.preparation.records.some((row: Row) => row.fields?.Docs?.link === link || row.fields?.Slug === selected.page)) ||
    snapshot.records.some((row: Row) => row.slug === selected.page || row.shared_page?.page === selected.page)
  if (!observation && hasAnyActiveRecord) return unknown('BASE_SCAN_RECORD_UNPROVEN')
  const retiredDeletionCandidate = !observation && !hasAnyActiveRecord
  const record = observation?.record
  const outcome = observation?.outcome
  // Reuse the complete bundle validator: descriptors, baseline inventory, receipt
  // recipe, selected manuals/targets and regeneration must agree before reading
  // any archive-controlled paths. This boundary also protects direct callers.
  const reused = outcome?.status === 'reused'
  const retiredOutcome = outcome?.status === 'retired'
  const handoff = reused ? cached?.source?.handoff ?? sharedBundle.loadBundle(join(payload, sharedBundle.ROOT),
    {masterSha: run.head_sha, devBaselineSha: manifest.devBaselineSha}) : null
  const archivedReceipt = reused ? handoff?.files.get(outcome.receipt.file) : null
  if (reused && (!archivedReceipt || outcome.receipt.path !== record.shared_page.record ||
    outcome.receipt.sha256 !== sha256(archivedReceipt) ||
    !JSON.parse(archivedReceipt).inputs.fetch.render_targets || !outcome.regeneration)) return unknown('BASE_SCAN_RECORD_UNPROVEN')
  const acquired = cached?.publication ?? await acquirePublication(api, facts)
  if ('reason' in acquired) return acquired
  const {publication, publishWindow, archive, result} = acquired
  const unit = exactlyOne(result.units, u => u.unitKey === 'source/guides-en')
  const assemble = successfulJob(jobs, 'produce_guides / assemble', run)
  if (result.runId !== run.id || result.runAttempt !== run.run_attempt || result.workflow !== 'fetch' ||
    result.repository !== 'zilliztech/zdoc' || result.mode !== 'publish' || result.targetBranch !== 'dev' ||
    result.initialTargetSha !== manifest.devBaselineSha || result.overallStatus !== 'success' || !during(result.completedAt, publishWindow) ||
    !assemble || unit?.producerJobId !== assemble.id || unit?.status !== 'published' ||
    !unit.commitShas.includes(unit.resultSha)) return unknown('GUIDES_PUBLICATION_UNPROVEN')

  const reader = new GitLinkInputReader(selected.devRepo)
  if (!await reader.isAncestor(manifest.devBaselineSha, unit.resultSha) || !await reader.isAncestor(unit.resultSha, selected.dev)) return unknown('PUBLICATION_ANCESTRY_UNPROVEN')
  const readOptionalBytes = async (commit: string, filePath: string): Promise<Uint8Array | null> => {
    try { return await reader.readBytes(commit, filePath) }
    catch (error) {
      if (error instanceof MilvusDocsReaderError && error.code === 'MISSING_FILE') return null
      throw error
    }
  }
  const effectiveBytes = isGitToc
    ? await readOptionalBytes(unit.resultSha, publishedSnapshot)
    : await reader.readBytes(unit.resultSha, publishedSnapshot)
  if (!effectiveBytes && !isGitToc) return unknown('PUBLISHED_RECORD_MISMATCH')
  const devEffectiveBytes = isGitToc
    ? await readOptionalBytes(selected.dev, publishedSnapshot)
    : await reader.readBytes(selected.dev, publishedSnapshot)
  if (Boolean(effectiveBytes) !== Boolean(devEffectiveBytes)) return unknown('PUBLISHED_RECORD_MISMATCH')
  const effective = effectiveBytes
    ? validateCandidateSnapshot(JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(effectiveBytes)), { manual: 'guides', buildEnv: 'uat', baseAppToken: snapshot.base_app_token })
    : null
  const publicationSnapshotSha256 = effectiveBytes ? sha256(effectiveBytes) : tocControlPlane!.tocTreeSha256
  // On a zero-drift replay round, sharedPagePublication.effectiveSnapshot intentionally
  // keeps previous_snapshot.generated_at so the published snapshot stays byte-identical
  // to devBaselineSha. Accept that exact replayed stamp only when the published snapshot
  // at unit.resultSha is byte-for-byte identical to manifest.devBaselineSha.
  const baselineSnapshotEqual = Boolean(effectiveBytes && effective) && (reused || retiredDeletionCandidate || retiredOutcome) &&
    typeof bundle.preparation.previous_snapshot?.generated_at === 'string' &&
    effective.generated_at === bundle.preparation.previous_snapshot.generated_at &&
    equal(effectiveBytes, await reader.readBytes(manifest.devBaselineSha, publishedSnapshot))
  const timestampMatches = !effective || effective.generated_at === snapshot.generated_at || baselineSnapshotEqual

  if (retiredDeletionCandidate || retiredOutcome) {
    if (effective && effectiveBytes) {
      const retiredList = Array.isArray(effective.retired_shared_pages) ? effective.retired_shared_pages : []
      const stillInEffective = effective.records.some((row: Row) => row.slug === selected.page || row.shared_page?.page === selected.page)
      if (!timestampMatches || stillInEffective || !retiredList.includes(selected.page) ||
        !equal(effectiveBytes, devEffectiveBytes)) {
        return unknown(retiredDeletionCandidate ? 'BASE_SCAN_RECORD_UNPROVEN' : 'PUBLISHED_RECORD_MISMATCH')
      }
    } else {
      const receiptAtResult = await readOptionalBytes(unit.resultSha, sharedReceiptPath('guides', selected.page))
      const receiptAtDev = await readOptionalBytes(selected.dev, sharedReceiptPath('guides', selected.page))
      if (receiptAtResult !== null || receiptAtDev !== null) {
        return unknown(retiredDeletionCandidate ? 'BASE_SCAN_RECORD_UNPROVEN' : 'PUBLISHED_RECORD_MISMATCH')
      }
    }
    const pubAtResult = await readOptionalGitJson(reader, unit.resultSha, publicationManifestPath)
    const pubAtDev = await readOptionalGitJson(reader, selected.dev, publicationManifestPath)
    if (pubAtResult.status === 'invalid' || pubAtDev.status === 'invalid' ||
      pubAtResult.status !== pubAtDev.status ||
      (pubAtResult.status === 'ok' && pubAtDev.status === 'ok' && !Buffer.from(pubAtResult.bytes).equals(Buffer.from(pubAtDev.bytes)))) {
      return unknown('PUBLISHED_RECORD_MISMATCH')
    }
    if (pubAtResult.status !== 'ok') {
      return unknown(retiredDeletionCandidate ? 'BASE_SCAN_RECORD_UNPROVEN' : 'PUBLISHED_RECORD_MISMATCH')
    }
    const pubRetired = Array.isArray(pubAtResult.json.retired_pages) ? (pubAtResult.json.retired_pages as Row[]) : []
    const pubEntry = pubRetired.find((entry: Row) =>
      entry && typeof entry === 'object' && entry.page === selected.page &&
      (!retiredOutcome || !record || entry.record === record.record_id),
    )
    const cumulativeRetired = Array.isArray(pubAtResult.json.retired_shared_pages)
      ? (pubAtResult.json.retired_shared_pages as unknown[]).filter((value): value is string => typeof value === 'string' && value.length > 0)
      : []
    const inCumulativeRetired = cumulativeRetired.includes(selected.page)
    if (retiredOutcome ? !pubEntry : (!pubEntry && !inCumulativeRetired)) {
      return unknown(retiredDeletionCandidate ? 'BASE_SCAN_RECORD_UNPROVEN' : 'PUBLISHED_RECORD_MISMATCH')
    }
    const activeAtResult = await readOptionalGitJson(reader, unit.resultSha, activeStatePath)
    const activeAtDev = await readOptionalGitJson(reader, selected.dev, activeStatePath)
    if (activeAtResult.status === 'invalid' || activeAtDev.status === 'invalid') {
      return unknown('PUBLISHED_RECORD_MISMATCH')
    }
    for (const activeState of [activeAtResult, activeAtDev]) {
      if (activeState.status === 'ok') {
        if (!Array.isArray(activeState.json.pages) ||
          activeState.json.pages.some((entry: Row) => entry?.page === selected.page)) {
          return unknown('PUBLISHED_RECORD_MISMATCH')
        }
      }
    }
    let retiredOutputPaths: string[] = []
    if (retiredOutcome) {
      const outcomeOutputs = Array.isArray(outcome.removed_outputs)
        ? [...outcome.removed_outputs].filter((p: unknown): p is string => typeof p === 'string' && p.length > 0).sort()
        : []
      const pubOutputs = pubEntry && Array.isArray(pubEntry.removed_outputs)
        ? [...pubEntry.removed_outputs].filter((p: unknown): p is string => typeof p === 'string' && p.length > 0).sort()
        : []
      if (!outcomeOutputs.length || (pubOutputs.length > 0 && !equal(outcomeOutputs, pubOutputs))) {
        return unknown('PUBLISHED_RECORD_MISMATCH')
      }
      retiredOutputPaths = outcomeOutputs
    }
    if (!cached) {
      if (!await latestGuidesRun(api, run, scan.start)) return unknown('LATEST_OBSERVATION_UNPROVEN')
      if (!await verifyDevTipFresh(api, selected.dev)) return unknown('DEV_TIP_CHANGED')
    }
    return {
      outputPaths: retiredOutputPaths,
      recordId: record?.record_id,
      ...(retiredDeletionCandidate ? { retiredDeletion: true as const } : { retiredInNext: true as const }),
      observedAt: new Date(scan.start).toISOString(),
      identity: {
        observedPage: selected.page,
        ...(record ? { observedRecordId: record.record_id, observedTableId: record.table_id } : {}),
        ...(retiredDeletionCandidate ? { retiredDeletion: true } : { retiredInNext: true }),
        sourceJobId: job!.id,
        ...membership,
        bundleSha256: sha256(bundleBytes),
        publicationArtifactId: publication.id,
        publicationZipSha256: sha256(archive),
        publicationResultSha: unit.resultSha,
        publicationSnapshotSha256,
        latestRunId: run.id,
        sampledDev: selected.dev,
      },
    }
  }

  const outputPaths = outcome.outputs.map((o: Row) => o.path).sort()
  const receiptPath = record.shared_page.record
  const receiptBytes = await reader.readBytes(unit.resultSha, receiptPath)
  const receipt = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(receiptBytes))
  if (effective && effectiveBytes) {
    const published = exactlyOne(effective.records, row => row.record_id === record.record_id || row.slug === selected.page || row.shared_page?.page === selected.page)
    if (!timestampMatches || !equal(published, { ...record, output_paths: outputPaths }) ||
      !equal(effectiveBytes, devEffectiveBytes)) return unknown('PUBLISHED_RECORD_MISMATCH')
    validatePublishedReceipt(receipt, published, {snapshot: effective})
  } else {
    try {
      validateSharedSnapshotRecord(record)
      validateSharedReceipt(receipt, { group: 'guides', page: selected.page })
    } catch {
      return unknown('PUBLICATION_RECEIPT_IDENTITY_MISMATCH')
    }
    const receiptNav = receipt.inputs?.fetch?.navigation
    if (!receiptNav || typeof receiptNav !== 'object' || Array.isArray(receiptNav) ||
      !Array.isArray(receiptNav.navigationRecords) || !receiptNav.tableDigests || typeof receiptNav.tableDigests !== 'object' || Array.isArray(receiptNav.tableDigests)) {
      return unknown('PUBLICATION_RECEIPT_IDENTITY_MISMATCH')
    }
    const navOwners = reused
      ? receiptNav.navigationRecords.filter((row: Row) =>
          row && typeof row === 'object' && row.source_kind === 'shared-page' && row.slug === record.slug &&
          row.shared_page?.group === 'guides' && row.shared_page?.page === selected.page && row.doc_link === record.doc_link)
      : receiptNav.navigationRecords.filter((row: Row) => row && typeof row === 'object' && row.record_id === record.record_id)
    if (navOwners.length !== 1) return unknown('PUBLICATION_RECEIPT_IDENTITY_MISMATCH')
    const navOwner = navOwners[0]
    if (navOwner.source_kind !== 'shared-page' || navOwner.shared_page?.group !== 'guides' || navOwner.shared_page?.page !== selected.page ||
      navOwner.doc_link !== record.doc_link || navOwner.slug !== record.slug ||
      typeof navOwner.record_id !== 'string' || !/^[a-zA-Z0-9]+$/.test(navOwner.record_id) ||
      typeof navOwner.table_id !== 'string' || !/^[a-zA-Z0-9]+$/.test(navOwner.table_id)) {
      return unknown('PUBLICATION_RECEIPT_IDENTITY_MISMATCH')
    }
    if (!reused && (navOwner.record_id !== record.record_id || navOwner.table_id !== record.table_id)) {
      return unknown('PUBLICATION_RECEIPT_IDENTITY_MISMATCH')
    }
    if (reused && navOwner.record_id !== record.record_id && record.record_id !== tocRecordId('en', selected.page)) {
      return unknown('PUBLICATION_RECEIPT_IDENTITY_MISMATCH')
    }
    if (Object.hasOwn(receipt.inputs.fetch, 'active')) {
      const { current, legacy } = renderIdentity.retainedReceiptIdentity(receipt.inputs, selected.page, 'guides')
      if (current !== record.shared_page.inputs_sha256 && legacy !== record.shared_page.inputs_sha256) {
        return unknown('PUBLICATION_RECEIPT_IDENTITY_MISMATCH')
      }
    } else if (renderIdentity.legacyReceiptInputsDigest(receipt) !== record.shared_page.inputs_sha256) {
      return unknown('PUBLICATION_RECEIPT_IDENTITY_MISMATCH')
    }
    const renderTargets = receipt.inputs.fetch.render_targets?.targets
    if (!Array.isArray(renderTargets) || renderTargets.length !== record.publish_targets.length) {
      return unknown('PUBLISHED_RECORD_MISMATCH')
    }
    const expectedTargets = [...record.publish_targets].map((t: string) => t.trim().toLowerCase()).sort()
    const actualTargets = renderTargets
      .map((t: Row) => (t.manual === 'guides' ? 'zilliz.saas' : t.manual === 'guides-byoc' ? 'zilliz.paas' : ''))
      .sort()
    if (!equal(expectedTargets, actualTargets)) {
      return unknown('PUBLISHED_RECORD_MISMATCH')
    }
    if (!equal(receipt.outputs.map((o: Row) => o.path).sort(), [...outputPaths].sort())) {
      return unknown('PUBLISHED_RECORD_MISMATCH')
    }
  }
  const outputs = outcome.outputs.map(({manual, path, sha256}: Row) => ({ manual, path, sha256 }))
  if ((receipt.channel ?? 'current') !== record.release_channel) return unknown('PUBLICATION_RECEIPT_IDENTITY_MISMATCH')
  if (reused) {
    if (!Buffer.from(receiptBytes).equals(archivedReceipt) ||
      !Buffer.from(await reader.readBytes(manifest.devBaselineSha, receiptPath)).equals(archivedReceipt)) return unknown('PUBLICATION_RECEIPT_IDENTITY_MISMATCH')
  } else if (receipt.inputs.zdoc.commit !== run.head_sha || receipt.inputs.tools.zdoc !== run.head_sha ||
    receipt.inputs.dev.commit !== manifest.devBaselineSha) return unknown('PUBLICATION_RECEIPT_IDENTITY_MISMATCH')
  if (!equal(receipt.outputs, outputs) || !equal(receiptBytes, await reader.readBytes(selected.dev, receiptPath))) return unknown('PUBLISHED_OUTPUT_MISMATCH')
  for (const output of outputs) {
    const archived = reused ? handoff.files.get(outcome.outputs.find((row: Row) => row.path === output.path).file) : null
    for (const commit of new Set([...(reused ? [manifest.devBaselineSha] : []), unit.resultSha, selected.dev])) {
      const bytes = await reader.readBytes(commit, output.path)
      if (sha256(bytes) !== output.sha256 || (reused && !Buffer.from(bytes).equals(archived))) return unknown('PUBLISHED_OUTPUT_MISMATCH')
      if (!effective) {
        const front = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(new TextDecoder('utf-8', {fatal: true}).decode(bytes))
        const parsedFront = front ? parseYaml(front[1], 'CONFIG_SYNTAX_INVALID', {file: output.path}) : null
        const frontObj = parsedFront && !('errors' in parsedFront) ? parsedFront.document?.value : null
        const token = frontObj && typeof frontObj === 'object' && !Array.isArray(frontObj) ? (frontObj as Record<string, unknown>).token : undefined
        if (String(token) !== receipt.token || receipt.token !== `shared-${selected.page}`) return unknown('PUBLISHED_OUTPUT_MISMATCH')
      }
    }
  }
  if (!cached) {
    if (!await latestGuidesRun(api, run, scan.start)) return unknown('LATEST_OBSERVATION_UNPROVEN')
    if (!await verifyDevTipFresh(api, selected.dev)) return unknown('DEV_TIP_CHANGED')
  }
  return { outputPaths, recordId: record.record_id, observedAt: new Date(scan.start).toISOString(), identity: {
    observedPage: selected.page, observedRecordId: record.record_id, observedTableId: record.table_id, sourceJobId: job!.id, ...membership,
    bundleSha256: sha256(bundleBytes), publicationArtifactId: publication.id, publicationZipSha256: sha256(archive),
    publicationResultSha: unit.resultSha, publicationSnapshotSha256, publicationReceiptSha256: sha256(receiptBytes),
    latestRunId: run.id, sampledDev: selected.dev, publishedOutputsSha256: sha256(JSON.stringify(outputs)),
  } }
}

async function acquirePublication(api: ReadonlyGitHub, facts: Metadata) {
  const {run, jobs} = facts
  const publication = boundArtifact(facts.artifacts, run, `publication-results-fetch-${run.id}-${run.run_attempt}`)
  const publisher = successfulJob(jobs, 'publish_ready', run)
  const publishWindow = stepWindow(publisher, 'Publish ready Fetch units in producer completion FIFO order')
  if (publication.size_in_bytes > 1024 * 1024) return unknown('PUBLICATION_ARCHIVE_OVERSIZED')
  if (!during(publication.created_at, publishWindow)) return unknown('PUBLICATION_ATTEMPT_UNPROVEN')
  const archive = Uint8Array.from(await api.zip(publication.id, publication.size_in_bytes))
  if (archive.length !== publication.size_in_bytes || `sha256:${sha256(archive)}` !== publication.digest) throw new Error('Publication ZIP digest/size mismatch')
  const files = parseRemoteZip(archive), member = files.get('publication-results.json')
  if (files.size !== 1 || !member) throw new Error('Unexpected publication ZIP members')
  const result = validatePublicationResults(parseStrictJson(member))
  return {publication, publishWindow, archive, result}
}

declare const reviewedCommonBrand: unique symbol
export type ReviewedCommon = {readonly [reviewedCommonBrand]: true;
  readonly selectionArtifact?: Readonly<{id: number; bytes: number; sha256: string}>}
type Publication = Exclude<Awaited<ReturnType<typeof acquirePublication>>, {reason: string}>
const reviewedCommons = new WeakMap<object, {api: ReadonlyGitHub; facts: Metadata; snapshot: Metadata; dev: string; publication: Publication; source?: {payload: string; manifest: Row; snapshot: Row; bundleBytes: Buffer; bundle: Row; handoff: any}}>()
async function verifyDevTipFresh(api: ReadonlyGitHub, expectedDev: string): Promise<boolean> {
  const tip = object(await api.get(`${apiRoot}/branches/dev`))
  if (tip.name !== 'dev' || typeof tip.commit?.sha !== 'string' || !/^[0-9a-f]{40}$/.test(tip.commit.sha)) return false
  if (tip.commit.sha === expectedDev) return true
  let compare: unknown
  try {
    compare = await api.get(`${apiRoot}/compare/${expectedDev}...${tip.commit.sha}?per_page=100`)
  } catch (error) {
    if (error instanceof LifecycleHttpError && (error.status === 404 || error.status === 422)) return false
    throw error
  }
  try {
    assertScopedForwardCompare(compare, expectedDev, tip.commit.sha, isBatchDevProtectedPath, 'DEV_TIP_CHANGED')
    return true
  } catch (error) {
    if (error instanceof Error && error.message === 'DEV_TIP_CHANGED') return false
    throw error
  }
}

async function acquireManualSelection(api: ReadonlyGitHub, {run, jobs, artifacts}: Metadata, publication: Publication, manifest?: Row) {
  if (!manifest) throw Error('BATCH_MANUAL_FETCH_UNPROVEN')
  const artifact = batchSelectionArtifact(run, jobs, artifacts)
  if (!artifact) throw Error('BATCH_MANUAL_FETCH_UNPROVEN')
  const archive = await api.zip(artifact.id, artifact.size_in_bytes)
  if (archive.length !== artifact.size_in_bytes || `sha256:${sha256(archive)}` !== artifact.digest)
    throw Error('BATCH_SELECTION_ARCHIVE_BINDING_INVALID')
  const selection = validatePublicationSelection(parseStrictJson(parseFetchSelectionZip(archive)))
  const unitKeys = selection.units.map((unit: Row) => unit.unitKey)
  const validManualSelection =
    (selection.inputs.selectedGroup === 'guides' && unitKeys.join(',') === 'source/guides-en,source/guides-zh-CN') ||
    (selection.inputs.selectedGroup === 'all' && unitKeys.includes('source/guides-en') && unitKeys.includes('source/guides-zh-CN'))
  if (selection.workflow !== 'fetch' || selection.repository !== 'zilliztech/zdoc' || selection.runId !== run.id ||
      selection.runAttempt !== 1 || selection.toolingSha !== run.head_sha || selection.targetBranch !== 'dev' ||
      selection.initialTargetSha !== manifest.devBaselineSha || selection.sourceBaselineSha !== manifest.devBaselineSha ||
      !validManualSelection || selection.inputs.publish !== true || selection.inputs.runTranslations !== false ||
      publication.result.mode !== 'publish') throw Error('BATCH_MANUAL_FETCH_UNPROVEN')
  // The publisher must have returned terminal results for this exact selection
  // and its complete ordered set of units.
  validatePublicationResults(publication.result, {selection})
  return Object.freeze({id: artifact.id, bytes: artifact.size_in_bytes, sha256: artifact.digest.slice(7)})
}

/** Immutable run-level acquisition only. Per-page observations/receipts are never cached. */
export async function acquireReviewedCommon(api: ReadonlyGitHub, facts: Metadata, dev: string, source?: {payload: string; manifest: Row; snapshot: Row}): Promise<ReviewedCommon> {
  const snapshot = immutable(structuredClone(facts))
  const publication = await acquirePublication(api, snapshot)
  if ('reason' in publication) throw Error(publication.reason)
  const selectionArtifact = snapshot.run.event === 'workflow_dispatch' ? await acquireManualSelection(api, snapshot, publication, source?.manifest) : undefined
  const scan = guidesScanWindow(successfulJob(snapshot.jobs, 'produce_guides_sources / fetch', snapshot.run), source?.snapshot)
  if (!scan || !await latestGuidesRun(api, snapshot.run, scan.start)) throw Error('LATEST_OBSERVATION_UNPROVEN')
  if (!await verifyDevTipFresh(api, dev)) throw Error('DEV_TIP_CHANGED')
  let sourceFacts
  if (source) {
    const bundleBytes = await readFile(join(source.payload, sharedBundle.ROOT, 'bundle.json'))
    sourceFacts = {payload: source.payload, manifest: immutable(structuredClone(source.manifest)), snapshot: immutable(structuredClone(source.snapshot)), bundleBytes,
      bundle: immutable(JSON.parse(bundleBytes.toString())), handoff: sharedBundle.loadBundle(join(source.payload, sharedBundle.ROOT), {masterSha: snapshot.run.head_sha, devBaselineSha: source.manifest.devBaselineSha})}
  }
  const common = Object.freeze(selectionArtifact ? {selectionArtifact} : {}) as ReviewedCommon
  reviewedCommons.set(common, {api, facts, snapshot, dev, source: sourceFacts, publication: {...publication, result: immutable(structuredClone(publication.result)), publication: immutable(structuredClone(publication.publication))}})
  return common
}

// Promote has no B2 worker. Authenticate the retained Fetch pair and the
// exact English unit before the caller compares its bytes with the UAT build.
async function authenticateFetchPublication(api: ReadonlyGitHub, facts: Metadata, repo: string, dev: string): Promise<string> {
  const {run, jobs, artifact} = facts
  const source = successfulJob(jobs, 'produce_guides_sources / fetch', run)
  const assemble = successfulJob(jobs, 'produce_guides / assemble', run)
  if (!isBatchFetchRun(run) || !assemble || !guidesScanWindow(source) ||
      !stepWindow(source, 'Generate selected shared Guides sources') ||
      !during(artifact.created_at, stepWindow(source, 'Run actions/upload-artifact@v6')) ||
      artifact.size_in_bytes > 256 * 1024 * 1024) throw Error('BASE_SCAN_ATTEMPT_UNPROVEN')
  const acquired = await acquirePublication(api, facts)
  if ('reason' in acquired) throw Error(acquired.reason)
  const {result, publishWindow} = acquired
  const unit = exactlyOne(result.units, row => row.unitKey === 'source/guides-en')
  if (result.runId !== run.id || result.runAttempt !== 1 || result.workflow !== 'fetch' ||
      result.repository !== 'zilliztech/zdoc' || result.mode !== 'publish' || result.targetBranch !== 'dev' ||
      result.overallStatus !== 'success' || !during(result.completedAt, publishWindow) ||
      unit?.producerJobId !== assemble.id || unit?.status !== 'published' || !unit.commitShas.includes(unit.resultSha))
    throw Error('GUIDES_PUBLICATION_UNPROVEN')
  if (run.event === 'workflow_dispatch') await acquireManualSelection(api, facts, acquired, {devBaselineSha: result.initialTargetSha})
  const bytes = await api.zip(artifact.id, artifact.size_in_bytes)
  if (bytes.length !== artifact.size_in_bytes || artifact.digest !== 'sha256:' + sha256(bytes)) throw Error('SOURCE_ARCHIVE_BINDING_INVALID')
  const reader = new GitLinkInputReader(repo)
  if (!await reader.isAncestor(result.initialTargetSha, unit.resultSha) || !await reader.isAncestor(unit.resultSha, dev))
    throw Error('PUBLICATION_ANCESTRY_UNPROVEN')
  const commit = (await gitRead(repo, ['cat-file', 'commit', unit.resultSha])).split('\n')
  if (!['docs(guides): publish fetched content', 'group: guides', 'stage: source', 'masterSha: ' + run.head_sha,
    'devBaselineSha: ' + result.initialTargetSha, 'GITHUB_RUN_ID: ' + run.id].every(line => commit.includes(line)))
    throw Error('PUBLICATION_COMMIT_MISMATCH')
  return unit.resultSha
}

// The v1 ZIP points to committed publication authority. Validate the real
// snapshot and receipt rather than synthesizing a Fetch job, bundle or scan.
export async function acquireGitObservation(api: ReadonlyGitHub, facts: Metadata, devRepo: string, dev: string, bytes: Uint8Array) {
  const verified = await verifyGitPublication(facts, bytes, devRepo, dev)
  const {scan, doc, snapshot} = verified
  const toc = await loadTocGuidesControlPlaneFromGit({site: 'en', masterRepository: devRepo, masterCommit: doc.master_sha,
    devRepository: devRepo, devCommit: doc.dev_baseline_sha, checkOrphans: false})
  if (toc.tocTreeSha256 !== snapshot.toc_tree_sha256) throw Error('BASE_SCAN_PRODUCER_UNPROVEN')
  if (!await latestGuidesRun(api, facts.run, scan.start)) throw Error('LATEST_OBSERVATION_UNPROVEN')
  if (!await verifyDevTipFresh(api, dev)) throw Error('DEV_TIP_CHANGED')
  return {...verified, toc: toc.view, facts, dev}
}

export async function gitPageObservation(common: Awaited<ReturnType<typeof acquireGitObservation>>, page: string,
  batch?: {context: MeasuredBatchContext; grant: PageGrant}) {
  const {doc, facts, job, scan, reader, active, authority, snapshot, toc} = common
  let method
  if (batch) {
    if (!isMeasuredBatchContext(batch.context) || !isMeasuredPageGrant(batch.grant, batch.context, page))
      throw Error('BASE_SCAN_PRODUCER_UNPROVEN')
    method = await batch.grant.authenticate(page, {id: facts.run.id, attempt: 1, head: doc.master_sha})
  }
  const record = exactlyOne(snapshot.records, row => row.slug === page || row.shared_page?.page === page)
  const owner = toc.pagesById.get(page)
  if (!record || !owner || owner.hidden || owner.owner !== 'shared-docs' || owner.channel !== 'current' ||
      record.release_channel !== owner.channel || record.table_id !== owner.tableId || record.slug !== page ||
      (record.record_id !== owner.recordId && record.record_id !== tocRecordId('en', page)) ||
      record.shared_page?.record !== sharedReceiptPath('guides', page) ||
      !active.pages.some(entry => entry.page === page && entry.record === record.record_id) ||
      !equal([...record.publish_targets].sort(), [...owner.publishTargets].map(t => t.toLowerCase()).sort()))
    throw Error('PUBLISHED_CURRENT_OWNER_MISMATCH')
  const receiptPath = record.shared_page.record
  const raw = await reader.readBytes(doc.en_commit_sha, receiptPath)
  const receipt = validatePublishedReceipt(parseStrictJson(raw), record, {snapshot})
  const lock = parseLock(await reader.readFile(doc.master_sha, 'shared-docs/guides/pages/' + page + '/lock.yaml'))
  if ('errors' in lock || receipt.channel !== null || receipt.inputs.milvus_docs.current !== lock.lock.current ||
      receipt.inputs.milvus_docs.next !== lock.lock.next) throw Error('PUBLISHED_CURRENT_OWNER_MISMATCH')
  const reused = receipt.inputs.zdoc.commit !== doc.master_sha || receipt.inputs.dev.commit !== doc.dev_baseline_sha
  if (receipt.inputs.tools.zdoc !== receipt.inputs.zdoc.commit ||
      (reused && !equal(raw, await reader.readBytes(doc.dev_baseline_sha, receiptPath)))) throw Error('PUBLICATION_RECEIPT_IDENTITY_MISMATCH')
  const outputs = []
  for (const output of receipt.outputs) {
    const bytes = Buffer.from(await reader.readBytes(doc.en_commit_sha, output.path))
    if (reused && !bytes.equals(await reader.readBytes(doc.dev_baseline_sha, output.path))) throw Error('PUBLISHED_OUTPUT_MISMATCH')
    outputs.push({...output, bytes})
  }
  validateRegenerationEvidence(authority.regeneration?.[record.record_id], receipt, outputs)
  const archiveDigest = facts.artifact.digest.slice(7)
  return {record, outcome: {status: reused ? 'reused' : 'success', outputs: receipt.outputs},
    outputPaths: record.output_paths, recordId: record.record_id, observedAt: new Date(scan.start).toISOString(),
    identity: {observedPage: page, observedRecordId: record.record_id, observedTableId: record.table_id, sourceJobId: job.id,
      workflowHeadSha: doc.head_sha, masterSha: doc.master_sha, devSha: doc.dev_baseline_sha,
      runId: facts.run.id, latestRunId: facts.run.id, attempt: 1, sampledDev: common.dev,
      artifactId: facts.artifact.id, zipSha256: archiveDigest, publicationArtifactId: facts.artifact.id,
      publicationZipSha256: archiveDigest, publicationResultSha: doc.en_commit_sha, publicationSnapshotSha256: common.snapshotDigest,
      publicationReceiptSha256: sha256(raw), bundleSha256: common.digest, publishedOutputsSha256: sha256(JSON.stringify(receipt.outputs)),
      ...(method && {producerAuthentication: method})}}
}

/** Read-only Promote boundary. The caller additionally authenticates each selected
 * page against the deployment and the independently regenerated UAT views. */
export async function authenticateGuidesPublication(api: ReadonlyGitHub, devRepo: string, devSha: string) {
  const history = englishHistory(api, devRepo, devSha)
  api = history.api
  const selected = await selectBatchFetchRun(api, {skipGit: history.inspect})
  const facts = await retainedMetadata(api, selected.id), {run} = facts
  if (!sameBatchFetchRun(selected, run) || !Number.isSafeInteger(run.actor?.id) || run.actor.id <= 0 ||
      run.actor.id !== run.triggering_actor?.id || run.actor.id !== selected.actor?.id ||
      selected.triggering_actor?.id !== run.actor.id) throw Error('BATCH_RUN_BINDING_INVALID')
  let start: number, enCommitSha: string, masterSha: string
  const git = isGitRun(run)
  if (git) {
    const verified = await verifyGitPublication(facts, await api.zip(facts.artifact.id, 1024 * 1024), devRepo, devSha)
    start = verified.scan.start
    masterSha = verified.doc.master_sha
    enCommitSha = verified.doc.en_commit_sha
  } else {
    const source = successfulJob(facts.jobs, 'produce_guides_sources / fetch', run)
    const scan = guidesScanWindow(source)
    if (!scan) throw Error('BASE_SCAN_ATTEMPT_UNPROVEN')
    start = scan.start
    masterSha = run.head_sha
    enCommitSha = await authenticateFetchPublication(api, facts, devRepo, devSha)
  }
  const now = Date.now()
  if (now - start > 36 * 3600_000 || start - now > 5 * 60_000 || !await latestGuidesRun(api, run, start))
    throw Error('LATEST_OBSERVATION_UNPROVEN')
  const dev = object(await api.get('repos/zilliztech/zdoc/branches/dev'))
  if (dev.name !== 'dev' || dev.commit?.sha !== devSha) throw Error('DEV_TIP_CHANGED')
  const archives = [facts.artifact]
  if (!git) {
    archives.push(boundArtifact(facts.artifacts, run, 'publication-results-fetch-' + run.id + '-1'))
    const selection = batchSelectionArtifact(run, facts.jobs, facts.artifacts)
    if (selection) archives.push(selection)
  }
  const artifacts = archives.map(a => ({id: a.id, name: a.name, sha256: a.digest.slice(7), bytes: a.size_in_bytes}))
  const verified = await history.finish(enCommitSha)
  return {...verified, artifacts, scanStartMs: start, actorId: run.actor.id, event: run.event, headSha: run.head_sha,
    runId: run.id as number, kind: git ? 'git' as const : 'fetch' as const, masterSha, enCommitSha}
}
