// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { createHash, generateKeyPairSync, sign } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { createFeatureRun, type Producer, type PriorPublication } from '../../adapters/handoff/feature-artifact.ts'
import { prepareFeatureCache } from '../../adapters/handoff/feature-cache.ts'
import { buildCloudFetchPage, type CloudFetchBuildInput } from '../../adapters/handoff/fetch-build.ts'
import { computePinnedCloudInputs } from '../../adapters/handoff/routing.ts'

function fixture(mixed = false) {
  const repositoryRoot = mkdtempSync(join(tmpdir(), 'cloud-feature-cache-'))
  onTestFinished(() => rmSync(repositoryRoot, { recursive: true, force: true }))
  const git = (...args: string[]) => execFileSync('git', args, { cwd: repositoryRoot, encoding: 'utf8' }).trim()
  function put(file: string, contents: string) {
    mkdirSync(dirname(join(repositoryRoot, file)), { recursive: true })
    writeFileSync(join(repositoryRoot, file), contents)
  }
  function commit(stage: string) {
    put('releases/features/a.yaml', 'id: a\nstage: ' + stage + '\nsummary: A\nsites: [en]')
    git('add', '.')
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', stage)
    return git('rev-parse', 'HEAD')
  }
  git('init', '-q')
  put('config/guides/en/Variables.json', '{}')
  for (const site of ['en', 'zh-CN']) {
    put('toc/' + site + '/guides/index.yaml', 'sections: [{group: Test, file: test.yaml}]')
    put('toc/' + site + '/guides/test.yaml', 'pages: [accounts, backup]')
  }
  put('releases/features/b.yaml', 'id: b\nstage: next\nsummary: B\nsites: [en]\ndepends_on: [c]')
  put('releases/features/c.yaml', 'id: c\nstage: next\nsummary: C\nsites: [zh-CN]')
  for (const [page, id] of [['accounts', 'a'], ['backup', 'b']]) {
    const root = 'cloud-docs/guides/pages/' + page
    put(root + '/page.yaml', 'schema_version: 1\npublish: [{manual: guides, path: tutorials/' + page + '}, {manual: guides-byoc, path: tutorials/' + page + '}]')
    put(root + '/source.md', '# Guide\n\nStable.\n\n<Feature id="' + id + '">Preview.</Feature>\n')
  }
  const base = commit('next')
  if (mixed) put('extra.md', 'other input')
  const head = commit('current')
  const dev = 'd'.repeat(40)
  const plan = { repositoryRoot, base, head, dev }
  const siteIndex = { routes: new Map([['/docs', { route: '/docs', anchors: new Set(['old']) }]]), redirects: new Map<string, string>() }
  function input(masterSha: string): CloudFetchBuildInput {
    const pageId = 'backup'
    const pinned = computePinnedCloudInputs({ repositoryRoot, masterCommit: masterSha, pages: [pageId] })
    return {
      repositoryRoot, pageId, masterSha, devCommit: dev, pageUrl: 'tutorials/backup',
      pinnedInput: pinned.byPageId.get(pageId)!, configTexts: pinned.configTexts, siteIndex,
    }
  }
  async function warm(build: typeof buildCloudFetchPage) {
    const result = await build(input(base))
    if ('message' in result) throw new Error(result.message)
    const sha256 = createHash('sha256').update(JSON.stringify(result.receipt, null, 2) + '\n').digest('hex')
    result.outputs[0].mdx = 'mutated by caller'
    return {
      master_sha: base, dev_baseline_commit: dev, cache_eligible: true,
      outcomes: [{ page: 'backup', status: 'success', receipt: { sha256 } }],
    }
  }
  return { plan, warm, candidate: input(head), siteIndex, input }
}

it('accepts a cross-site prerequisite of B and regenerates the exact full receipt without sharing mutable output', async () => {
  const { plan, warm, candidate } = fixture()
  const cache = await prepareFeatureCache(plan, warm)
  const full = await buildCloudFetchPage(candidate)
  const actual = await cache.buildPageFn(candidate)
  expect(actual).toEqual(full)
  expect(cache.audit[0]).toMatchObject({
    reason: 'hit', compiled: { master: plan.base }, published: { master: plan.head, dev: plan.dev },
  })
  expect(cache.audit[0].compiled?.receipt).not.toEqual(cache.audit[0].published?.receipt)
  candidate.siteIndex!.routes.get('/docs')!.anchors = new Set(['after-hit'])
  await cache.buildPageFn(candidate)
  expect(cache.audit[1].reason).toBe('inputs-changed')
  await expect(cache.buildPageFn({ ...candidate, devCommit: plan.base })).rejects.toThrow('revision mismatch')
  await expect(cache.buildPageFn({ ...candidate, masterSha: plan.base })).rejects.toThrow('revision mismatch')
})

it('compiles mixed changes without even opening the warm cache', async () => {
  const { plan, candidate } = fixture(true)
  const cache = await prepareFeatureCache(plan, async () => { throw new Error('unexpected warm-up') })
  expect((await cache.buildPageFn(candidate)).ok).toBe(true)
  expect(cache.audit[0].reason).toBe('full')
})

it('does not seal a partial, failed or inconsistent baseline', async () => {
  const { plan, warm } = fixture()
  await expect(prepareFeatureCache(plan, async build => {
    const bundle = await warm(build)
    bundle.outcomes.push({ page: 'accounts', status: 'fallback', receipt: { sha256: '' } })
    return bundle
  })).rejects.toThrow('inconsistent')
  await expect(prepareFeatureCache(plan, async build => {
    const bundle = await warm(build)
    bundle.outcomes[0].receipt.sha256 = '0'.repeat(64)
    return bundle
  })).rejects.toThrow('inconsistent')
})

it('rejects an unfinished warm-up even if its reported subset is consistent', async () => {
  const { plan, warm, input } = fixture()
  let pending: ReturnType<typeof buildCloudFetchPage> | undefined
  await expect(prepareFeatureCache(plan, async build => {
    const bundle = await warm(build)
    const other = input(plan.base)
    const pinned = computePinnedCloudInputs({ repositoryRoot: plan.repositoryRoot, masterCommit: plan.base, pages: ['accounts'] })
    pending = build({ ...other, pageId: 'accounts', pageUrl: 'tutorials/accounts', pinnedInput: pinned.byPageId.get('accounts')! })
    return bundle
  })).rejects.toThrow('inconsistent')
  expect((await pending!)?.ok).toBe(true)
})

it.each(['anchors', 'redirects', 'navigation', 'fragments', 'channel', 'dependency', 'source', 'beta', 'index', 'manuals', 'yaml', 'variables', 'tree'])(
  'invalidates a page when %s changes even if its declared page id stays the same', async change => {
    const { plan, warm, candidate, siteIndex } = fixture()
    const cache = await prepareFeatureCache(plan, warm)
    if (change === 'anchors') siteIndex.routes.get('/docs')!.anchors.add('new')
    if (change === 'redirects') siteIndex.redirects.set('/old', '/docs')
    if (change === 'navigation') candidate.navigation = { sidebar_position: 3 }
    if (change === 'fragments') candidate.configTexts.fragments.set('added.md', 'Changed')
    if (change === 'channel') candidate.channel = 'next'
    if (change === 'dependency') candidate.configTexts.features!.get('c')!.stage = 'current'
    if (change === 'source') candidate.pinnedInput.sourceMdText += '\nMore text.\n'
    if (change === 'beta') candidate.betaValues = ['test']
    if (change === 'index') delete candidate.siteIndex
    if (change === 'manuals') candidate.pinnedInput.publish.pop()
    if (change === 'yaml') candidate.pinnedInput.pageYamlText += '\n# edited'
    if (change === 'variables') candidate.configTexts.variablesJsonText = '{"VAR": "different"}'
    if (change === 'tree') candidate.pinnedInput.treeFiles.push('notes.txt')
    expect((await cache.buildPageFn(candidate)).ok).toBe(true)
    expect(cache.audit[0].reason).toBe('inputs-changed')
  },
)

async function retainedFixture() {
  const { plan, input } = fixture()
  const { repositoryRoot, base, head } = plan
  const expected: Producer = {
    repository: 'zilliztech/zdoc', workflow: '.github/workflows/sync-master-tooling-to-dev.yml',
    ref: 'refs/heads/master', run: '100', attempt: 1, master: base, dev: base,
  }
  const producer = { ...expected, run: '101', master: head, dev: head }
  const cold = createFeatureRun({ repositoryRoot, producer: expected })
  const source = { ...input(base), devCommit: base }
  const candidate = { ...input(head), devCommit: head }
  const result = await cold.buildPageFn(source)
  if ('message' in result) throw new Error(result.message)
  const sha = createHash('sha256').update(JSON.stringify(result.receipt, null, 2) + '\n').digest('hex')
  const receipts = new Map([['backup', sha]])
  const published = head
  const bytes = cold.finish(receipts, published)
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  const signed = (body: Buffer) => ({ bytes: body, signature: sign(null, body, privateKey) })
  const detached = signed(bytes)
  const prior: PriorPublication = { expected, receipts, published, compiled: receipts, publicKey, conclusion: 'success', read: () => detached }
  const restore = (overrides: Partial<PriorPublication>) =>
    createFeatureRun({ repositoryRoot, producer, base, prior: { ...prior, ...overrides } })
  return { restore, prior, candidate, signed, detached, cold, source }
}

it('verifies a separate producer, isolates restored bytes and renews dev provenance', async () => {
  const { restore, candidate, detached, cold, source } = await retainedFixture()
  const cache = restore({})
  expect(cache.status).toBe('verified')
  detached.bytes.fill(0)
  expect(await cache.buildPageFn(candidate)).toEqual(await buildCloudFetchPage(candidate))
  expect(cache.audit[0]).toMatchObject({
    reason: 'hit', compiled: { master: source.masterSha, dev: source.devCommit },
    published: { master: candidate.masterSha, dev: candidate.devCommit },
  })
  expect(() => cold.finish(new Map(), candidate.masterSha)).toThrow('Incomplete')
  await expect(cold.buildPageFn(source)).rejects.toThrow('Unexpected')
})

it('rejects untrusted or incomplete runs before reuse and compiles the exact full result', async () => {
  const { restore, prior, candidate, signed, detached } = await retainedFixture()
  const full = await buildCloudFetchPage(candidate)
  const modified = Buffer.from(detached.bytes)
  modified[0] ^= 1
  const malformed = JSON.parse(detached.bytes.toString())
  malformed.entries[0].outputs[0].mdx += 'unverified'
  const wrongOrigin = JSON.parse(detached.bytes.toString())
  wrongOrigin.entries[0].compiled.master_sha = candidate.masterSha
  const incompatible = JSON.parse(detached.bytes.toString())
  incompatible.compiler = 'a'.repeat(64)
  const duplicate = JSON.parse(detached.bytes.toString())
  duplicate.entries.push(duplicate.entries[0])
  const incomplete = new Map([...prior.receipts, ['missing', '0'.repeat(64)] as const])
  // Same tree and parent, different sibling. Sign it to exercise the ancestry gate.
  const git = (...args: string[]) => execFileSync('git', args, { cwd: candidate.repositoryRoot, encoding: 'utf8' }).trim()
  const sibling = git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
    'commit-tree', git('rev-parse', 'HEAD^{tree}'), '-p', prior.expected.dev, '-m', 'sibling')
  const branch = { ...JSON.parse(detached.bytes.toString()), published: sibling }
  const invalid: Record<string, Partial<PriorPublication>> = {
    sibling: { published: sibling, read: () => signed(Buffer.from(JSON.stringify(branch))) },
    missing: { read: () => { throw new Error('missing') } },
    bytes: { read: () => ({ ...detached, bytes: modified }) },
    unsigned: { read: () => ({ ...detached, signature: Buffer.alloc(0) }) },
    issuer: { publicKey: generateKeyPairSync('ed25519').publicKey },
    origin: { read: () => signed(Buffer.from(JSON.stringify(wrongOrigin))) },
    workflow: { expected: { ...prior.expected, workflow: 'unrelated' as Producer['workflow'] } },
    attempt: { expected: { ...prior.expected, attempt: 2 } },
    run: { expected: { ...prior.expected, run: '99' } },
    failed: { conclusion: 'failure' },
    master: { expected: { ...prior.expected, master: candidate.masterSha } },
    receipt: { receipts: new Map([['backup', '0'.repeat(64)]]) },
    partial: { receipts: incomplete, compiled: incomplete },
    duplicate: { receipts: incomplete, compiled: incomplete, read: () => signed(Buffer.from(JSON.stringify(duplicate))) },
    output: { read: () => signed(Buffer.from(JSON.stringify(malformed))) },
    compiler: { read: () => signed(Buffer.from(JSON.stringify(incompatible))) },
    malformed: { read: () => signed(Buffer.from('{')) },
  }
  for (const [reason, evidence] of Object.entries(invalid)) {
    const cache = restore(evidence)
    expect(cache.status, reason).toBe('rejected')
    expect(await cache.buildPageFn(candidate), reason).toEqual(full)
    expect(cache.audit.map(a => a.reason), reason).toEqual(['rejected'])
  }
}, 30000)
