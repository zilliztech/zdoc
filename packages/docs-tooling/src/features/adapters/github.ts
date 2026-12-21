import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import * as z from 'zod'
import { cloudPublicationPath, cloudReceiptPath, validateCloudHandoffReceipt } from '../../cloud-docs/core/handoff/receipt.ts'
import { GitHubReads, retainedMetadata, type ReadonlyGitHub } from '../../shared-docs/adapters/updates/github.ts'
import { gitPublicationWindow } from '../../shared-docs/adapters/updates/git-publication-binding.ts'
import { verifyGitPublication } from '../../shared-docs/adapters/updates/git-publication.ts'
import { parseStrictJson } from '../../shared-docs/core/updates/canonical.ts'
import { decode, pilotPages, pinned, revision, type Stage } from './pilot.ts'

const sha = z.string().regex(pinned)
const ref = (name: string) => z.object({ name: z.literal(name), commit: z.object({ sha }) })
const publication = z.object({
  schema_version: z.literal(1), locale: z.literal('en'), group: z.literal('guides'),
  master_commit: sha, dev_baseline_commit: sha, cache_eligible: z.literal(true),
  pages: z.array(z.object({ page: z.string(), status: z.string(), record: z.string(), outputs: z.array(z.unknown()) })),
})
const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
type Verified = Awaited<ReturnType<typeof verifyGitPublication>>
type Source = Pick<Verified['doc'], 'master_sha' | 'dev_baseline_sha' | 'en_commit_sha' | 'result_sha'>
type Read = (commit: string, path: string) => Promise<Uint8Array>

export async function featureOutputs(root: string, id: string, stage: Stage, doc: Source, read: Read) {
  const { master_sha: master, dev_baseline_sha: baseline, en_commit_sha: en, result_sha: result } = doc
  const { catalog, files } = revision(root, master)
  const feature = catalog.get(id)
  if (!feature || feature.stage !== stage) {
    throw new Error('Expected the selected English feature at the requested stage')
  }
  const declaration = 'releases/features/' + id + '.yaml'
  if (decode(await read(result, declaration)) !== files.get(declaration)) throw new Error('Published declaration differs')
  const authority = publication.parse(parseStrictJson(await read(en, cloudPublicationPath())))
  if (authority.master_commit !== master || authority.dev_baseline_commit !== baseline) {
    throw new Error('Stale Cloud publication')
  }
  const targets = []
  for (const { page, source, ids, publish, applies } of pilotPages(root, master, catalog, id)) {
    const rows = authority.pages.filter(row => row.page === page)
    const path = cloudReceiptPath(page)
    if (rows.length !== 1 || rows[0].record !== path || rows[0].status !== 'published') {
      throw new Error('Missing or ambiguous Cloud publication')
    }
    const receipt = validateCloudHandoffReceipt(parseStrictJson(await read(en, path)), page, publish)
    const active = { current: ids.filter(key => catalog.get(key)?.stage === 'current'), next: ids }
    // Publication rows commit to the final file. Per-channel projection
    // digests are additional evidence carried only by the page receipt.
    const outputs = receipt.outputs.map(({ manual, path, sha256 }) => ({ manual, path, sha256 }))
    if (receipt.master_sha !== master || receipt.dev_commit !== baseline || receipt.source_sha256 !== digest(source) ||
        !isDeepStrictEqual(receipt.active_features, active) || !isDeepStrictEqual(outputs, rows[0].outputs)) {
      throw new Error('Cloud receipt does not match the selected feature')
    }
    for (const output of receipt.outputs) {
      if (digest(await read(en, output.path)) !== output.sha256 ||
          (en !== result && digest(await read(result, output.path)) !== output.sha256)) {
        throw new Error('Published feature bytes differ')
      }
      targets.push({ page, manual: output.manual, sha256: output.sha256, applies: applies(output.manual) })
    }
  }
  return targets
}

async function tips(api: ReadonlyGitHub) {
  const path = 'repos/zilliztech/zdoc/branches/'
  const master = ref('master').extend({ protected: z.literal(true) }).parse(await api.get(path + 'master'))
  const dev = ref('dev').parse(await api.get(path + 'dev'))
  return { master: master.commit.sha, dev: dev.commit.sha }
}

// Reuse the sync controller's repository, run, job, ZIP, ancestry, inventory
// and site checks. Never accept a local publication.json as authenticated.
export async function readPublication(root: string, run: number, id: string, stage: Stage, api: ReadonlyGitHub = new GitHubReads()) {
  const start = await tips(api)
  const facts = await retainedMetadata(api, run)
  const window = gitPublicationWindow(facts)
  const bytes = await api.zip(facts.artifact.id, facts.artifact.size_in_bytes)
  const { doc, reader } = await verifyGitPublication(facts, bytes, root, start.dev)
  const targets = await featureOutputs(root, id, stage, doc, (commit, path) => reader.readBytes(commit, path))
  const candidate = { id, stage, site: 'en' as const, master: doc.master_sha, sourceSha: doc.result_sha,
    enCommit: doc.en_commit_sha, run, artifact: facts.artifact.id as number, digest: facts.artifact.digest as string, targets }
  async function recheck() {
    const again = await retainedMetadata(api, run)
    if (!isDeepStrictEqual(start, await tips(api)) || !isDeepStrictEqual(window, gitPublicationWindow(again)) ||
        again.run.run_attempt !== facts.run.run_attempt || again.run.head_sha !== facts.run.head_sha ||
        again.artifact.id !== candidate.artifact || again.artifact.digest !== candidate.digest ||
        again.artifact.size_in_bytes !== facts.artifact.size_in_bytes) {
      throw new Error('Publication evidence changed during verification')
    }
  }
  return { candidate, tips: start, recheck }
}
