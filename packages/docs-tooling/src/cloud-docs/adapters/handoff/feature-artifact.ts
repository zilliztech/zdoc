// Offline cross-run handoff. Only the independent controller holds a signing
// key. Never resolve a producer, public key or inventory from the download.
import { execFileSync } from 'node:child_process'
import { createHash, verify, type KeyObject } from 'node:crypto'
import { lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import * as z from 'zod'
import { featureImpact } from '../../../features/impact.ts'
import { validateCloudHandoffReceipt } from '../../core/handoff/receipt.ts'
import type { CloudPageReceipt } from '../../core/types.ts'
import { buildCloudFetchPage } from './fetch-build.ts'
import { pageIdentity, receiptDigest, reissue, type Success } from './feature-cache.ts'

const format = 'zdoc-cloud-compiler-v1'
export const maxArtifactBytes = 32 * 1024 * 1024
const sha = z.string().regex(/^[a-f0-9]{40}$/)
const digest = z.string().regex(/^[a-f0-9]{64}$/)
const producerSchema = z.strictObject({
  repository: z.literal('zilliztech/zdoc'),
  workflow: z.literal('.github/workflows/sync-master-tooling-to-dev.yml'),
  ref: z.literal('refs/heads/master'),
  run: z.string().regex(/^[1-9][0-9]*$/),
  attempt: z.number().int().positive(),
  master: sha,
  dev: sha,
})
export type Producer = z.infer<typeof producerSchema>
type Inventory = ReadonlyMap<string, string>
type Entry = {
  key: string
  compiled: CloudPageReceipt
  receipt: CloudPageReceipt
  outputs: Success['outputs']
}

export type PriorPublication = {
  // Supplied by a trusted controller after authenticating a completed run.
  expected: Producer
  conclusion: string
  published: string
  receipts: Inventory
  compiled: Inventory
  publicKey: KeyObject
  read: (limit: number) => { bytes: Buffer; signature: Buffer }
}

const git = (root: string, args: string[]) => execFileSync('git', ['--no-replace-objects', '-C', root, ...args], {
  encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  env: {
    ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_'))),
    GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0',
  },
})

// Compute this once per run from the executing checkout, not the candidate.
// The controlled runner installs the frozen lockfile before loading tooling.
function compilerFingerprint() {
  const root = fileURLToPath(new URL('../../../../../../', import.meta.url))
  const paths = git(root, ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--',
    'package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', '.pnpmfile.cjs', 'patches',
    'apps/docs/package.json', 'packages/docs-tooling', 'packages/docs-ui/src',
    'packages/docs-ui/package.json', 'packages/site-config', 'scripts/lib',
    'scripts/docs-workflow/guides-cloud-sources.js',
  ]).split('\0').filter(file => file && !file.startsWith('packages/docs-tooling/src/lark/meta/')).sort()
  if (!paths.includes('pnpm-lock.yaml') || !paths.some(file => file.endsWith('/feature-artifact.ts'))) {
    throw new Error('Missing compiler inventory')
  }
  const hash = createHash('sha256').update(JSON.stringify([format, process.version, process.platform, process.arch]))
  for (const file of paths) {
    const absolute = join(root, file)
    if (!lstatSync(absolute).isFile()) throw new Error('Unexpected compiler input: ' + file)
    const bytes = readFileSync(absolute)
    hash.update(JSON.stringify([file, bytes.length])).update(bytes)
  }
  return hash.digest('hex')
}

const retained = z.strictObject({
  key: digest,
  receipt: z.unknown(), compiled: z.unknown(),
  outputs: z.array(z.strictObject({
    manual: z.enum(['guides', 'guides-byoc']), publishPath: z.string().min(1),
    devOutputPath: z.string(), mdx: z.string(), sha256: digest,
  })).min(1).max(2),
})
const envelope = z.strictObject({
  format: z.literal(format), published: sha, producer: producerSchema, compiler: digest, entries: z.array(retained).min(1),
})

function checkedEntry(row: z.infer<typeof retained>, producer: Producer, inventory: Inventory): Entry {
  const targets = row.outputs.map(out => ({ manual: out.manual, path: out.publishPath }))
  const receipt = validateCloudHandoffReceipt(row.receipt, undefined, targets)
  const compiled = validateCloudHandoffReceipt(row.compiled, receipt.page_id, targets)
  if (receipt.master_sha !== producer.master || receipt.dev_commit !== producer.dev ||
      !compiled.master_sha || !compiled.dev_commit || receiptDigest(receipt) !== inventory.get(receipt.page_id) ||
      !isDeepStrictEqual({ ...compiled, master_sha: producer.master, dev_commit: producer.dev,
        shared_config_sha256: receipt.shared_config_sha256 }, receipt)) {
    throw new Error('Unbound Cloud receipt')
  }
  for (const [i, out] of row.outputs.entries()) {
    const expected = receipt.outputs[i]
    if (expected.manual !== out.manual || expected.path !== out.devOutputPath || expected.sha256 !== out.sha256 ||
        createHash('sha256').update(out.mdx).digest('hex') !== out.sha256) throw new Error('Cloud output mismatch')
  }
  return { ...row, receipt, compiled }
}

function restore(root: string, prior: PriorPublication, base: string, dev: string, compiler: string) {
  const expected = producerSchema.parse(prior.expected)
  if (prior.conclusion !== 'success' || expected.master !== base ||
      prior.publicKey.type !== 'public' || prior.publicKey.asymmetricKeyType !== 'ed25519') {
    throw new Error('Untrusted producer')
  }
  const published = sha.parse(prior.published)
  git(root, ['merge-base', '--is-ancestor', expected.dev, published])
  git(root, ['merge-base', '--is-ancestor', published, dev])
  const raw = prior.read(maxArtifactBytes)
  if (!Buffer.isBuffer(raw.bytes) || raw.bytes.length > maxArtifactBytes ||
      !Buffer.isBuffer(raw.signature) || raw.signature.length !== 64) throw new Error('Invalid cache size')
  const bytes = Buffer.from(raw.bytes)
  if (!verify(null, bytes, prior.publicKey, raw.signature)) throw new Error('Invalid signature')
  const payload = envelope.parse(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)))
  if (payload.published !== published || payload.compiler !== compiler || !isDeepStrictEqual(payload.producer, expected) ||
      payload.entries.length !== prior.receipts.size || prior.compiled.size !== prior.receipts.size) throw new Error('Incompatible cache')
  const entries = new Map<string, Entry>()
  for (const rawEntry of payload.entries) {
    const entry = checkedEntry(rawEntry, expected, prior.receipts)
    if (receiptDigest(entry.compiled) !== prior.compiled.get(entry.receipt.page_id)) {
      throw new Error('Unbound original compiler receipt')
    }
    if (entries.has(entry.receipt.page_id)) throw new Error('Duplicate cached page')
    entries.set(entry.receipt.page_id, entry)
  }
  return entries
}

function origin(receipt: CloudPageReceipt) {
  return { master: receipt.master_sha, dev: receipt.dev_commit, receipt: receiptDigest(receipt) }
}

type Audit = { page: string; reason: string; compiled: ReturnType<typeof origin>; published: ReturnType<typeof origin> }

// The stage planner stays authoritative. A cache rejection never suppresses
// source validation or a failure of the real compiler.
export function createFeatureRun(options: {
  repositoryRoot: string; producer: Producer; base?: string; prior?: PriorPublication
}) {
  const { repositoryRoot, base, prior } = options
  const producer = producerSchema.parse(options.producer)
  const impact = base ? featureImpact(repositoryRoot, base, producer.master) : null
  const compiler = compilerFingerprint()
  const affected = new Set(impact?.bodies)
  let previous = new Map<string, Entry>()
  let status = 'cold'
  if (base && impact?.experiment !== 'english-body-only') status = 'full'
  else if (base && prior) {
    try {
      previous = restore(repositoryRoot, prior, base, producer.dev, compiler)
      status = 'verified'
    } catch {
      status = 'rejected'
    }
  }
  const audit: Audit[] = []
  const next = new Map<string, Entry>()
  const started = new Set<string>()
  let sealed = false
  const buildPageFn: typeof buildCloudFetchPage = async input => {
    const page = input.pageId
    if (input.masterSha !== producer.master || input.devCommit !== producer.dev ||
        sealed || started.has(page)) throw new Error('Unexpected feature build input')
    started.add(page)
    const identity = pageIdentity(input)
    const old = previous.get(page)
    const changed = affected.has('cloud-docs/guides/pages/' + page + '/source.md')
    const hit = old && identity && identity.key === old.key && !changed
    const result = hit
      ? reissue(input, identity, old)
      : await buildCloudFetchPage(input)
    if (result.ok) {
      const compiled = hit ? old.compiled : result.receipt
      const reason = hit ? 'hit' : !old ? status : changed ? 'affected' : 'inputs-changed'
      audit.push({ page, reason, compiled: origin(compiled), published: origin(result.receipt) })
      if (identity && !sealed) next.set(page, structuredClone({
        key: identity.key, compiled, receipt: result.receipt, outputs: result.outputs,
      }))
    }
    return result
  }
  // Return unsigned bytes. A separate controller must authorize retention
  // after checking the whole publication and pin its own inventory.
  function finish(receipts: Inventory, published: string): Buffer {
    sha.parse(published)
    git(repositoryRoot, ['merge-base', '--is-ancestor', producer.dev, published])
    if (sealed || !next.size || started.size !== next.size || next.size !== receipts.size) {
      throw new Error('Incomplete feature publication')
    }
    sealed = true
    for (const entry of next.values()) checkedEntry(entry, producer, receipts)
    const bytes = Buffer.from(JSON.stringify({ format, published, producer, compiler, entries: [...next.values()] }))
    if (bytes.length > maxArtifactBytes) throw new Error('Oversized feature artifact')
    return bytes
  }
  return { status, impact, audit, buildPageFn, finish }
}
