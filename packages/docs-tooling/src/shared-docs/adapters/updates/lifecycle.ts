import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { lstat, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import type { LifecycleEvidence } from '../../core/updates/lifecycle'
import type { FetchProducerContext } from './trusted-fetch-producer'
import {englishHistory} from './git-skips'
import {isFetchProducerContext} from './trusted-fetch-producer'
import { isGitRun, guidesScanWindow, isBatchFetchRun } from './guides-run-metadata'
import { acquireGitObservation, gitPageObservation, selectedObservation, type SelectedPage } from './selected-lifecycle'
import { retainedMetadata, type ReadonlyGitHub } from './github'
import { tocBaseAppToken } from '../toc-guides'
const require = createRequire(import.meta.url)
const { validateGuidesStageArtifact } = require('../../../../../../scripts/docs-workflow/guides-stage-artifact.js')
const { validateCandidateSnapshot } = require('../../../lark/sourceSnapshot.js')
const exec = promisify(execFile)
export const hash = (bytes: string | Uint8Array) => createHash('sha256').update(bytes).digest('hex')
export const rawSnapshotPath = 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json'
/** Inspect every member before extracting; Python stdlib, no archive-controlled program execution. */
const extract = `import sys,zipfile,tarfile,pathlib,stat,shutil
zpath,root=sys.argv[1:3];root=pathlib.Path(root);batch=sys.argv[3:]==['batch']
with zipfile.ZipFile(zpath) as z:
 items=z.infolist()
 if len(items)!=1 or items[0].filename!='guides-source.tar' or stat.S_ISLNK(items[0].external_attr>>16) or items[0].file_size>536870912: raise ValueError('Unsafe source ZIP')
 with z.open(items[0]) as a,open(root/'source.tar','xb') as b: shutil.copyfileobj(a,b)
with tarfile.open(root/'source.tar') as t:
 items=t.getmembers();seen=set();total=0;materialized=set()
 if len(items)>20000: raise ValueError('Too many archive entries')
 for i in items:
  n=i.name.rstrip('/');parts=n.split('/')
  if not n or n.startswith('/') or any(p in ('','.','..') for p in parts) or any(c in n for c in ('\\\\','\\r','\\n')) or n in seen or not(i.isfile() or i.isdir()): raise ValueError('Unsafe source tar')
  if parts[0]!='guides-source': raise ValueError('Unexpected source tar root')
  if batch:
   for depth in range(1,len(parts)+1):
    materialized.add('/'.join(parts[:depth]))
    if len(materialized)>20000: raise ValueError('BATCH_EXTRACT_ENTRY_LIMIT')
  seen.add(n);total+=i.size
  if total>536870912: raise ValueError('Oversized source tar')
 for i in items:
  dest=root/i.name
  if i.isdir(): dest.mkdir(parents=True,exist_ok=True)
  else:
   dest.parent.mkdir(parents=True,exist_ok=True)
   with t.extractfile(i) as a,open(dest,'xb') as b: shutil.copyfileobj(a,b)
print(len(items))
`
export async function extractSourceZip(bytes: Uint8Array, destination: string, batch = false) {
  if (bytes.length > 256 * 1024 * 1024) throw new Error('Oversized source ZIP')
  const zip = join(destination, 'artifact.zip')
  await writeFile(zip, bytes, { flag: 'wx' })
  return Number((await exec('python3', ['-c', extract, zip, destination, ...(batch ? ['batch'] : [])], { timeout: 60_000, maxBuffer: 1024 * 1024 })).stdout.trim())
}
function resolveExpectedBaseAppToken(parsedSnapshot: Record<string, unknown>, expectedBase?: string | readonly string[]): string | undefined {
  const gitTocToken = tocBaseAppToken('en')
  const isGitToc = parsedSnapshot.control_plane_source === 'git-toc'
  if (Array.isArray(expectedBase)) {
    if (isGitToc) return expectedBase.includes(gitTocToken) ? gitTocToken : undefined
    return expectedBase.find(token => token !== gitTocToken)
  }
  if (isGitToc && expectedBase === 'Ac7xbs2k1ad7bjsCXr0ccHe9nMh' && parsedSnapshot.base_app_token === gitTocToken) {
    return gitTocToken
  }
  return typeof expectedBase === 'string' ? expectedBase : undefined
}

/** One real stage extraction for a complete measured group; no page verdicts. */
export async function acquireLifecycleStage(api: ReadonlyGitHub, facts: Awaited<ReturnType<typeof retainedMetadata>>, directory: string, expectedBase: string | readonly string[]) {
  const {run, artifact} = facts
  if (artifact.size_in_bytes > 256 * 1024 * 1024) throw Error('SOURCE_ARCHIVE_OVERSIZED')
  const bytes = await api.zip(artifact.id, artifact.size_in_bytes)
  if (bytes.length !== artifact.size_in_bytes || artifact.digest !== 'sha256:' + hash(bytes)) throw Error('SOURCE_ARCHIVE_BINDING_INVALID')
  const archiveEntries = await extractSourceZip(bytes, directory, true), stage = join(directory, 'guides-source')
  const manifest = await validateGuidesStageArtifact(stage, {site: 'en', stage: 'source', masterSha: run.head_sha})
  const raw = await readFile(join(stage, 'payload', rawSnapshotPath))
  const parsedRaw = JSON.parse(new TextDecoder('utf8', {fatal: true}).decode(raw)) as Record<string, unknown>
  const resolvedBase = resolveExpectedBaseAppToken(parsedRaw, expectedBase)
  if (!resolvedBase) throw Error('BASE_IDENTITY_UNPROVEN')
  const snapshot = validateCandidateSnapshot(parsedRaw, {manual: 'guides', buildEnv: 'uat', baseAppToken: resolvedBase})
  const reasons = producerReasons(facts, manifest, snapshot, 'batch')
  const navigation = new Map(snapshot.navigation_records.map((r: any) => [r.record_id, r.table_id]))
  if (snapshot.records.some((r: any) => !r.table_id || !Object.hasOwn(snapshot.table_digests, r.table_id) || navigation.get(r.record_id) !== r.table_id)) reasons.push('TABLE_RECORD_BINDING_UNPROVEN')
  if (reasons.length) throw Error(reasons[0])
  return {manifest, snapshot, payload: join(stage, 'payload'), archiveEntries}
}
export async function readLifecycle(api: ReadonlyGitHub, runId: number, directory: string, localZip?: string, expectedBase?: string, selected?: SelectedPage, fetchProducerContext?: FetchProducerContext): Promise<LifecycleEvidence> {
  const history = selected && englishHistory(api, selected.devRepo, selected.dev)
  if (history) api = history.api
  const facts = await retainedMetadata(api, runId)
  const { run, jobs, artifact } = facts
  if (isGitRun(run) && artifact.size_in_bytes > 1024 * 1024) throw Error('PUBLICATION_ARCHIVE_OVERSIZED')
  if (artifact.size_in_bytes > 256 * 1024 * 1024) throw new Error('Source ZIP exceeds 256 MiB')
  if (localZip) {
    const stat = await lstat(localZip)
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 256 * 1024 * 1024) throw new Error('Evidence ZIP must be a bounded regular file')
  }
  const bytes = localZip ? await readFile(localZip) : await api.zip(artifact.id, artifact.size_in_bytes)
  if (`sha256:${hash(bytes)}` !== artifact.digest || bytes.length !== artifact.size_in_bytes) throw new Error('Source ZIP digest/size mismatch')
  if (isGitRun(run)) {
    if (!selected || expectedBase !== tocBaseAppToken('en')) throw Error('BASE_SCAN_PRODUCER_UNPROVEN')
    const common = await acquireGitObservation(api, facts, selected.devRepo, selected.dev, bytes)
    const proof = await gitPageObservation(common, selected.page)
    const evidence: LifecycleEvidence = {reasons: [], generatedAt: proof.observedAt, observedPage: selected.page,
      records: common.snapshot.records, identity: {...proof.identity} as LifecycleEvidence['identity']}
    await history!.finish(common.doc.en_commit_sha)
    if (selected.page === 'json-field-overview' || fetchProducerContext) {
      if (!isFetchProducerContext(fetchProducerContext)) evidence.reasons.push('FETCH_PROFILE_CONTEXT_UNAVAILABLE')
      else {
        const method = await fetchProducerContext.authenticate(common.doc.master_sha)
        if ('reason' in method) evidence.reasons.push(method.reason)
        else if (selected.page !== 'json-field-overview' && method.trustedTools !== common.doc.master_sha)
          evidence.reasons.push('FETCH_PROFILE_MISMATCH')
        else Object.assign(evidence.identity, {producerAuthentication: method})
      }
    }
    return evidence
  }
  const archiveEntries = await extractSourceZip(bytes, directory)
  const stage = join(directory, 'guides-source')
  const manifest = await validateGuidesStageArtifact(stage, { site: 'en', stage: 'source', masterSha: run.head_sha })
  const raw = await readFile(join(stage, 'payload', rawSnapshotPath), 'utf8')
  const parsedRaw = JSON.parse(raw) as Record<string, unknown>
  const resolvedBase = resolveExpectedBaseAppToken(parsedRaw, expectedBase)
  const snapshot = validateCandidateSnapshot(parsedRaw, { manual: 'guides', buildEnv: 'uat', ...(resolvedBase ? { baseAppToken: resolvedBase } : {}) })
  const reasons = producerReasons({ run, jobs, artifact }, manifest, snapshot)
  if (!expectedBase) reasons.push('BASE_IDENTITY_UNPROVEN')
  const navigation = new Map(snapshot.navigation_records.map((r: any) => [r.record_id, r.table_id]))
  if (snapshot.records.some((r: any) => !r.table_id || !Object.hasOwn(snapshot.table_digests, r.table_id) || navigation.get(r.record_id) !== r.table_id)) reasons.push('TABLE_RECORD_BINDING_UNPROVEN')
  const evidence: LifecycleEvidence = { reasons, generatedAt: snapshot.generated_at, records: snapshot.records, identity: { runId, attempt: run.run_attempt,
    artifactId: artifact.id, zipSha256: hash(bytes), payloadSha256: hash(raw), masterSha: manifest.masterSha,
    devSha: manifest.devBaselineSha, archiveEntries, files: manifest.files.length, records: snapshot.records.length,
    sharedRecords: snapshot.records.filter((r: any) => r.source_kind === 'shared-page').length } }
  if (selected && !reasons.length) {
    const proof = await selectedObservation(api, facts, manifest, snapshot, join(stage, 'payload'), selected, fetchProducerContext)
    if ('identity' in proof) {
      if (history?.skipped.length) await history.finish(proof.identity.publicationResultSha)
      evidence.observedPage = selected.page
      evidence.generatedAt = proof.observedAt
      if ('retiredDeletion' in proof && proof.retiredDeletion) {
        evidence.completeCensus = true
      } else if (proof.recordId) {
        evidence.records = evidence.records.map(row => row.record_id === proof.recordId ? {...row, output_paths: proof.outputPaths} : row)
      }
      Object.assign(evidence.identity, proof.identity, {snapshotGeneratedAt: snapshot.generated_at})
      return evidence
    }
    reasons.push(proof.reason)
    return evidence
  }
  reasons.push('RECORD_FRESHNESS_COMPLETENESS_UNPROVEN', 'LATEST_OBSERVATION_UNPROVEN')
  return evidence
}

/** Facts come from the GET response and validated stage, never a CLI authentication flag. */
export function producerReasons({ run, jobs, artifact }: Pick<Awaited<ReturnType<typeof retainedMetadata>>, 'run' | 'jobs' | 'artifact'>, manifest: { files: { path: string }[]; createdAt: string }, snapshot: { generated_at: string; control_plane_source?: unknown }, mode?: 'batch') {
  const reasons: string[] = []
  if (run.path !== '.github/workflows/fetch-docs.yml' || run.head_branch !== 'master' || run.status !== 'completed' || run.conclusion !== 'success') reasons.push('PRODUCER_NOT_SUCCESSFUL')
  if ((mode === 'batch' ? !isBatchFetchRun(run) : run.event !== 'schedule') || manifest.files.some((f: { path: string }) => /guides-requested-fetch/.test(f.path))) reasons.push('COLLECTION_MODE_UNPROVEN')
  const referenced = run.referenced_workflows?.filter((w: any) => w.path === `zilliztech/zdoc/.github/workflows/_fetch-guides-sources.yml@${run.head_sha}` && w.sha === run.head_sha)
  if (referenced?.length !== 1) reasons.push('SOURCE_WORKFLOW_UNPROVEN')
  const source = jobs.filter(j => j.name === 'produce_guides_sources / fetch')
  const job = source.length === 1 ? source[0] : undefined
  if (!job || job.run_id !== run.id || job.run_attempt !== run.run_attempt || job.head_sha !== run.head_sha || job.conclusion !== 'success' ||
    !guidesScanWindow(job, snapshot) || job.steps.filter((s: any) => s.name === 'Create shared source artifact' && s.conclusion === 'success').length !== 1)
    reasons.push('SOURCE_STAGE_UNPROVEN')
  const generated = Date.parse(snapshot.generated_at), created = Date.parse(manifest.createdAt), uploaded = Date.parse(artifact.created_at)
  if (!job || ![generated, created, uploaded, Date.parse(job.started_at), Date.parse(job.completed_at)].every(Number.isFinite) ||
    generated < Date.parse(job.started_at) || generated > created || created > uploaded || uploaded > Date.parse(job.completed_at)) reasons.push('SOURCE_TIME_BINDING_UNPROVEN')
  return reasons
}
