import {createHash} from 'node:crypto'
import * as z from 'zod'
import {parseStrictJson} from '../../core/updates/canonical'
import {object, retainedMetadata, type ReadonlyGitHub} from './github'
import type {SkippedPublication} from './batch-collection-contract'
import {sameBatchFetchRun} from './guides-run-metadata'
import {publishStep, stepWindow, syncDisposition, syncPath, uploadStep} from './guides-run-metadata'
import {parseGitPublicationZip} from './remote-github'

type Facts = Awaited<ReturnType<typeof retainedMetadata>>
const oid = z.string().regex(/^(?!0{40}$)[0-9a-f]{40}$/)
const publication = z.strictObject({
  schema_version: z.literal(1), repository: z.literal('zilliztech/zdoc'), workflow_path: z.literal(syncPath),
  event: z.enum(['push', 'schedule']), run_id: z.string().regex(/^[1-9][0-9]*$/), run_attempt: z.literal('1'),
  head_sha: oid, master_sha: oid, dev_baseline_sha: oid, result_sha: oid, en_commit_sha: oid.nullable(),
  zh_commit_sha: oid.nullable(), mode: z.literal('git'), toc_source: z.literal('git'), status: z.literal('published'),
})
const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

export function gitPublicationWindow({run, jobs, artifact}: Facts) {
  if (syncDisposition(run, jobs) !== 'candidate') throw Error('GUIDES_SYNC_UNPROVEN')
  const job = jobs[0], scan = stepWindow(job, publishStep), upload = stepWindow(job, uploadStep)
  const created = Date.parse(artifact.created_at)
  if (!scan || !upload || scan.end > upload.start || !(created >= upload.start && created < upload.end + 1000) ||
      artifact.size_in_bytes > 1024 * 1024) throw Error('PUBLICATION_ATTEMPT_UNPROVEN')
  return {job, scan}
}

// Both archive slots bind the one v1 artifact. There is no Fetch source tar in this lane.
export function inspectGitPublication(facts: Facts, bytes: Uint8Array) {
  const {run, artifact} = facts
  const {job, scan} = gitPublicationWindow(facts)
  if (bytes.length !== artifact.size_in_bytes || artifact.digest !== 'sha256:' + sha256(bytes))
    throw Error('PUBLICATION_ARCHIVE_BINDING_INVALID')
  const raw = parseGitPublicationZip(bytes)
  const doc = publication.parse(parseStrictJson(raw))
  if (doc.run_id !== String(run.id) || doc.head_sha !== run.head_sha || doc.event !== run.event ||
    doc.result_sha === doc.dev_baseline_sha ||
    ((doc.zh_commit_sha || doc.en_commit_sha) && doc.result_sha !== (doc.zh_commit_sha ?? doc.en_commit_sha))) throw Error('GUIDES_PUBLICATION_UNPROVEN')
  return {doc, job, scan, digest: sha256(raw)}
}


export type NonEnglishPublication = Omit<z.infer<typeof publication>, 'en_commit_sha'> & {en_commit_sha: null}

export function decodeGitPublication(facts: Facts, bytes: Uint8Array) {
  const inspected = inspectGitPublication(facts, bytes)
  const en = inspected.doc.en_commit_sha
  if (!en) throw Error('GUIDES_ENGLISH_PUBLICATION_REQUIRED')
  return {...inspected, doc: {...inspected.doc, en_commit_sha: en}}
}

// This is the fixed metadata sequence shared by the broker, the worker and the
// final writer. Only the worker and the initial reader can authorize a skip.
export async function gitCandidate(api: ReadonlyGitHub, row: Record<string, any>) {
  const facts = await retainedMetadata(api, row.id)
  if (!sameBatchFetchRun(row, facts.run)) throw Error('BATCH_RUN_BINDING_INVALID')
  const master = object(await api.get('repos/zilliztech/zdoc/branches/master'))
  if (master.name !== 'master' || master.protected !== true) throw Error('GUIDES_UNPROTECTED_MASTER')
  gitPublicationWindow(facts)
  const {run, artifact} = facts
  const binding: SkippedPublication = {runId: run.id, headSha: run.head_sha, event: run.event, actorId: run.actor.id,
    artifact: {id: artifact.id, name: artifact.name, bytes: artifact.size_in_bytes, sha256: artifact.digest.slice(7)}}
  return {facts, binding}
}

// Selection may stage a null-English ZIP. It never grants permission to ignore
// that run. The isolated reader authenticates its Git objects again from dev.
export async function readGitCandidate(api: ReadonlyGitHub, row: Record<string, any>) {
  const {facts, binding} = await gitCandidate(api, row)
  const bytes = await api.zip(binding.artifact.id, binding.artifact.bytes)
  return {binding, bytes, ...inspectGitPublication(facts, bytes)}
}
