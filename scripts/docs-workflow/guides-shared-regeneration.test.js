'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {fixture, regenerate, image} = require('./replay-shared-pages')
const {digest} = require('../../packages/docs-tooling/src/lark/sharedPageFetch')
const regeneration = require('./guides-shared-regeneration')

async function candidate(t) {
  const options = await fixture(t, {pages: ['sample'], imageSource: true})
  options.imageBaseUrl = 'https://images.example.test'; options.sequence = 0
  const bundle = await regenerate(options)
  assert.equal(bundle.outcomes[0].status, 'success', JSON.stringify(bundle.outcomes))
  const outcome = bundle.outcomes[0]
  const receipt = JSON.parse(fs.readFileSync(path.join(options.out, outcome.receipt)))
  const outputs = outcome.outputs.map(row => ({...row, bytes: fs.readFileSync(path.join(options.out, row.file))}))
  return {options, bundle, outcome, receipt, outputs}
}
function replay(value, readAcceptedImage = async () => image) {
  return regeneration.regenerateReceipt({receipt: value.receipt, navigation: value.bundle.navigation,
    repositoryRoot: value.options.repositoryRoot, baselineRoot: value.options.baselineRoot, repo: value.options.repo,
    scratch: value.options.scratch, outputs: value.outputs,
    readAcceptedImage}, {assertToolIdentity: () => {}})
}
for (const mutation of ['digest', 'bytes', 'missing', 'extra', 'inventory']) test(`[PUBLISH_REGEN_MISMATCH] independent replay rejects ${mutation} with file evidence`, async t => {
  const value = await candidate(t)
  if (mutation === 'digest') value.receipt.outputs[0].sha256 = '0'.repeat(64)
  if (mutation === 'bytes') value.outputs[0].bytes = Buffer.from('tampered')
  if (mutation === 'missing') value.outputs.pop()
  if (mutation === 'extra') value.outputs.push({...value.outputs[0], path: 'content/en/guides/tutorials/manage-data/extra.md'})
  if (mutation === 'inventory') value.receipt.inputs.zdoc.files[0].sha256 = '0'.repeat(64)
  await assert.rejects(replay(value), error => {
    assert.equal(error.code, 'PUBLISH_REGEN_MISMATCH')
    assert.ok(error.detail.length)
    assert.ok(error.detail.every(row => row.page === 'sample' && row.file && 'expected' in row && 'actual' in row))
    return true
  })
})
test('[PUBLISH_REGEN_MISMATCH] structured destinations exclude inline and fenced code', () => {
  const address = `shared/${digest(image)}.png`, base = 'https://images.example.test'
  const source = `![real](${address})\n<img src="${address}" />\n\`${address}\`\n\`\`\`md\n![code](${address})\nhttps://origin.test/a.png\n\`\`\`\n`
  assert.equal(regeneration.rewriteImageDestinations(source, [{object: address}], base), source.replace(`](${address})`, `](${base}/${address})`).replace(`src="${address}"`, `src="${base}/${address}"`))
})
test('bounded replay proof binds draft and permanent navigation plus actual output set', async t => {
  const value = await candidate(t)
  const proof = await replay(value)
  regeneration.validateRegenerationEvidence(proof, value.receipt, value.outputs)
  const final = structuredClone(value.receipt); final.inputs.fetch.navigation = value.bundle.navigation
  regeneration.validateRegenerationEvidence(proof, final, value.outputs)
  assert.throws(() => regeneration.validateRegenerationEvidence({...proof, inputs_sha256: '0'.repeat(64)}, final, value.outputs), /PUBLISH_REGEN_MISMATCH/)
  assert.throws(() => regeneration.validateRegenerationEvidence({passed: true}, final, value.outputs), /PUBLISH_REGEN_MISMATCH/)
})

const {prepare} = require('./replay-shared-pages')
const {git, gitBlobs, gitInventory, snapshotPath} = require('../../packages/docs-tooling/src/lark/sharedPageFetch')
const {loadBundle} = require('../../packages/docs-tooling/src/lark/sharedPageBundle')
const publication = require('../../packages/docs-tooling/src/lark/sharedPagePublication')
function commit(root, message) {git(root, ['add', '.']); git(root, ['-c', 'user.name=Replay', '-c', 'user.email=replay@example.test', 'commit', '--quiet', '-m', message]); return git(root, ['rev-parse', 'HEAD']).toString().trim()}
function put(root, file, bytes) {fs.mkdirSync(path.dirname(path.join(root, file)), {recursive: true}); fs.writeFileSync(path.join(root, file), bytes)}
function finalize(options, bundle) {
  const handoff = loadBundle(options.out)
  for (const outcome of bundle.outcomes) for (const output of outcome.status === 'success' ? outcome.outputs : outcome.baseline.outputs) put(options.baselineRoot, output.path, handoff.files.get(output.file))
  const result = publication.finalizePublication({workspace: options.baselineRoot, handoff, candidate: options.candidate})
  put(options.baselineRoot, snapshotPath, JSON.stringify(result.snapshot))
  return result
}
function draftFromSharedBodies(options, inherited, previous, outputs) {
  const {receiptDraft} = require('./guides-shared-sources')
  const {ENGINE_PATHS, engineDigest} = require('../../packages/docs-tooling/src/lark/sharedPageRenderIdentity')
  const {page, record_id, targets} = inherited
  return receiptDraft({
    page, input: options.preparation.inputs[record_id], upstream: inherited.input_context.upstream,
    lock: {current: options.upstreamCommit, next: options.upstreamCommit},
    outputs: outputs.map(({manual, path, bytes}) => ({manual, path, sha256: digest(bytes)})),
    images: previous.inputs.images.map(({source, object, sha256}) => ({original: source, address: object, sha256})),
    channel: targets[0].channel, imageBaseUrl: options.imageBaseUrl, renderTargets: targets, variants: {},
    active: options.preparation.active.pages.find(entry => entry.record === record_id),
    engineSha256: engineDigest(gitInventory(options.repositoryRoot, options.masterCommit, ENGINE_PATHS)),
  })
}

async function activatedSample(t, images) {
  const {options, bundle} = await candidate(t)
  // Activation changes the planning identity once. Publish that stable baseline first.
  finalize(options, bundle)
  options.devCommit = commit(options.baselineRoot, 'Activate sample')
  await prepare(options)
  const stable = await regenerate(options, images)
  assert.equal(stable.outcomes[0].status, 'success')
  finalize(options, stable)
  options.devCommit = commit(options.baselineRoot, 'Retain active sample')
  const previousFile = path.join(options.baselineRoot, publication.MANIFEST, 'sample.json')
  const previousBytes = fs.readFileSync(previousFile)
  const previous = JSON.parse(previousBytes)
  assert.equal(previous.outputs.length, 2)
  assert.ok(previous.inputs.images.length)
  return {options, previousFile, previousBytes, previous}
}

test('eligible Shared bodies can be independently verified under new release inputs', async t => {
  const {inspectSharedReuse} = require('./guides-shared-sources')
  const images = {readAcceptedImage: async () => image, fetcher: {fetch: async () => image}}
  const {options, previousFile, previousBytes, previous} = await activatedSample(t, images)
  put(options.repositoryRoot, 'unrelated.md', 'Content outside the render inputs')
  options.masterCommit = commit(options.repositoryRoot, 'Advance the tooling commit')
  await prepare(options)
  const inspected = await inspectSharedReuse({...options, forceRebuild: true})
  assert.equal(inspected.results[0].reason, 'eligible')
  const reused = await regenerate(options)
  const inherited = reused.outcomes[0]
  assert.equal(inherited.status, 'reused')
  const handoff = loadBundle(options.out)
  const outputs = inherited.outputs.map(row => ({...row, bytes: handoff.files.get(row.file)}))
  regeneration.validateRegenerationEvidence(inherited.regeneration, previous, outputs)

  const receipt = draftFromSharedBodies(options, inherited, previous, outputs)
  assert.notEqual(receipt.inputs.dev.commit, previous.inputs.dev.commit)
  assert.notEqual(receipt.inputs.zdoc.commit, previous.inputs.zdoc.commit)
  assert.throws(() => regeneration.validateRegenerationEvidence(inherited.regeneration, receipt, outputs), /PUBLISH_REGEN_MISMATCH/)
  const replayInput = {options, bundle: reused, receipt, outputs}
  const proof = await replay(replayInput)
  await assert.rejects(replay(replayInput, async () => { throw Error('Missing accepted image') }), /Missing accepted image/)
  await assert.rejects(replay(replayInput, async () => Buffer.from('changed')), /PUBLISH_REGEN_MISMATCH/)
  const changed = [{...outputs[0], bytes: Buffer.from('changed')}, ...outputs.slice(1)]
  assert.throws(() => regeneration.validateRegenerationEvidence(proof, receipt, changed), /PUBLISH_REGEN_MISMATCH/)

  const wrongNavigation = {...reused.navigation, navigationRecords: []}
  await assert.rejects(replay({...replayInput, bundle: {navigation: wrongNavigation}}), /Navigation digest mismatch/)

  // The forced path must independently reach the same draft and proof.
  await prepare(options)
  options.forceRebuild = true
  const full = await regenerate(options, images)
  const rebuilt = full.outcomes[0]
  assert.equal(rebuilt.status, 'success')
  assert.deepEqual(proof, rebuilt.regeneration)
  assert.deepEqual(receipt, JSON.parse(fs.readFileSync(path.join(options.out, rebuilt.receipt))))
  for (const output of outputs) {
    const forced = rebuilt.outputs.find(row => row.manual === output.manual)
    assert.deepEqual(output.bytes, fs.readFileSync(path.join(options.out, forced.file)))
  }
  assert.deepEqual(fs.readFileSync(previousFile), previousBytes)
  assert.equal(git(options.baselineRoot, ['rev-parse', 'HEAD']).toString().trim(), options.devCommit)
  assert.equal(git(options.baselineRoot, ['status', '--porcelain', '--untracked-files=all']).length, 0)
  finalize(options, full)
  receipt.inputs.fetch.navigation = reused.navigation
  assert.deepEqual(JSON.parse(fs.readFileSync(previousFile)), receipt)
  regeneration.validateRegenerationEvidence(proof, receipt, outputs)
})

for (const baseline of ['legacy', 'new', 'active']) test(`[PUBLISH_REGEN_MISMATCH] real broad image replacement falls back ${baseline} page and preserves successful sibling`, async t => {
  const options = await fixture(t, {pages: ['sample', 'sibling'], old: baseline !== 'new'})
  options.imageBaseUrl = 'https://images.example.test'; options.sequence = 0
  if (baseline === 'active') {
    const first = await regenerate(options)
    assert.ok(first.outcomes.every(row => row.status === 'success'), JSON.stringify(first.outcomes))
    finalize(options, first)
    options.devCommit = commit(options.baselineRoot, 'Accepted shared baseline')
  }
  const oldReceipt = baseline === 'active' ? fs.readFileSync(path.join(options.baselineRoot, `${publication.MANIFEST}/sample.json`)) : null
  const address = `shared/${digest(image)}.png`
  const sourceFile = path.join(options.repo, 'site/en/sample.md')
  fs.writeFileSync(sourceFile, fs.readFileSync(sourceFile, 'utf8').replace('![Diagram](assets/diagram.png)', '![Diagram](https://origin.test/diagram.png)'))
  fs.appendFileSync(sourceFile, `\n\`${address}\` and \`https://origin.test/diagram.png\`\n\n\`\`\`md\n![code](${address})\nhttps://origin.test/diagram.png\n\`\`\`\n`)
  const next = commit(options.repo, 'Literal image addresses inside code')
  for (const page of ['sample', 'sibling']) put(options.repositoryRoot, `shared-docs/guides/pages/${page}/lock.yaml`, JSON.stringify({schema_version: 1, current: next, next}))
  options.masterCommit = commit(options.repositoryRoot, 'Pin code regression fixture')
  await prepare(options)
  const before = structuredClone(options.preparation)
  const bundle = await regenerate(options, {fetcher: {async fetch() {return image}}})
  const failed = bundle.outcomes.find(row => row.page === 'sample'), sibling = bundle.outcomes.find(row => row.page === 'sibling')
  assert.equal(failed.status, 'fallback', JSON.stringify(failed)); assert.equal(failed.code, 'PUBLISH_REGEN_MISMATCH')
  assert.equal(failed.detail.length, 2); assert.ok(failed.detail.every(row => row.file.includes('sample') && row.expected !== row.actual))
  assert.equal(sibling.status, 'success', JSON.stringify(sibling))
  assert.ok(!fs.existsSync(path.join(options.out, 'pages/sample')))
  if (baseline === 'new') assert.equal(failed.baseline.outputs.length, 0)
  else for (const output of failed.baseline.outputs) assert.deepEqual(fs.readFileSync(path.join(options.out, output.file)), fs.readFileSync(path.join(options.baselineRoot, output.path)))
  if (oldReceipt) assert.deepEqual(fs.readFileSync(path.join(options.out, failed.baseline.receipt.file)), oldReceipt)
  assert.deepEqual(failed.baseline.active, before.active.pages.find(row => row.page === 'sample') || null)
  const result = finalize(options, bundle)
  assert.equal(result.publication.cache_eligible, false)
  assert.deepEqual(result.snapshot.navigation_records.find(row => row.record_id === 'rec0'), before.previous_snapshot.navigation_records.find(row => row.record_id === 'rec0'))
  publication.publishedEvidence(options.baselineRoot, result.snapshot)
})
test('adopted variants flow into receipts, replay from the pinned tree and fail closed when dropped', async t => {
  const options = await fixture(t, {pages: ['sample'], imageSource: true, variants: 'next'})
  options.imageBaseUrl = 'https://images.example.test'; options.sequence = 0
  const bundle = await regenerate(options)
  assert.equal(bundle.outcomes[0].status, 'success', JSON.stringify(bundle.outcomes))
  const outcome = bundle.outcomes[0]
  const receipt = JSON.parse(fs.readFileSync(path.join(options.out, outcome.receipt)))
  assert.deepEqual(receipt.inputs.variants.map(row => ({channel: row.channel, pull: row.pull, adopted_via: row.adopted_via})),
    [{channel: 'next', pull: 42, adopted_via: 'adopt-variant'}])
  const output = fs.readFileSync(path.join(options.out, outcome.outputs[0].file), 'utf8')
  assert.ok(output.includes('Variant body text.'), 'variant content must reach the merged output')
  const replayWith = () => regeneration.regenerateReceipt({receipt, navigation: bundle.navigation,
    repositoryRoot: options.repositoryRoot, baselineRoot: options.baselineRoot, repo: options.repo,
    scratch: options.scratch, outputs: outcome.outputs.map(row => ({...row, bytes: fs.readFileSync(path.join(options.out, row.file))})),
    readAcceptedImage: async () => image}, {assertToolIdentity: () => {}})
  await replayWith()
  const dropped = structuredClone(receipt); delete dropped.inputs.variants
  await assert.rejects(regeneration.regenerateReceipt({receipt: dropped, navigation: bundle.navigation,
    repositoryRoot: options.repositoryRoot, baselineRoot: options.baselineRoot, repo: options.repo,
    scratch: options.scratch, outputs: outcome.outputs.map(row => ({...row, bytes: fs.readFileSync(path.join(options.out, row.file))})),
    readAcceptedImage: async () => image}, {assertToolIdentity: () => {}}), /Variant identity differs/)
})
test('[PUBLISH_REGEN_MISMATCH] checkpoint CLI validates bound proof offline and rejects proof and output tampering', async t => {
  const value = await candidate(t), result = finalize(value.options, value.bundle)
  fs.rmSync(value.options.out, {recursive: true}); fs.rmSync(value.options.scratch, {recursive: true}); fs.rmSync(value.options.repo, {recursive: true})
  const validate = () => require('./guides-shared-publication').main(['--operation', 'validate', '--workspace', value.options.baselineRoot, '--snapshot', snapshotPath])
  validate()
  const file = `${publication.MANIFEST}/_publication.json`, original = fs.readFileSync(path.join(value.options.baselineRoot, file))
  const proof = JSON.parse(original); proof.regeneration.rec0.inputs_sha256 = '0'.repeat(64)
  put(value.options.baselineRoot, file, JSON.stringify(proof))
  assert.throws(validate, /PUBLISH_REGEN_MISMATCH/)
  put(value.options.baselineRoot, file, original)
  const output = result.snapshot.records.find(row => row.record_id === 'rec0').output_paths[0]
  fs.appendFileSync(path.join(value.options.baselineRoot, output), 'tamper')
  assert.throws(validate, /output digest mismatch/)
})
test('production tool identity rejects a synthetic configuration commit', async t => {
  const value = await candidate(t)
  assert.throws(() => regeneration.assertToolIdentity(value.receipt.inputs.tools), /Executing tooling identity/)
})
test('fresh replay restores Git bytes despite dirty live configuration, upstream and dev files', async t => {
  const value = await candidate(t)
  fs.writeFileSync(path.join(value.options.repositoryRoot, 'config/guides/en/Variables.json'), '{}')
  fs.writeFileSync(path.join(value.options.repo, 'site/en/sample.md'), 'dirty upstream')
  fs.writeFileSync(path.join(value.options.baselineRoot, 'content/en/guides/existing.md'), 'dirty dev')
  const proof = await replay(value)
  // The proof binds the whole receipt inputs; the render identity is the separate
  // page-local recipe, so the two digests are intentionally distinct spaces.
  const draft = structuredClone(value.receipt.inputs)
  if (typeof draft.fetch.navigation !== 'string') draft.fetch.navigation = digest(JSON.stringify(draft.fetch.navigation))
  assert.equal(proof.inputs_sha256, digest(JSON.stringify(draft)))
  assert.notEqual(proof.inputs_sha256, value.outcome.identity.inputs_sha256)
  assert.ok(fs.readdirSync(value.options.scratch).every(file => !file.startsWith('receipt-replay-')))
})
test('new render targets validate exact version, paired manuals, path, position and channel; legacy receipts remain readable', async t => {
  const value = await candidate(t)
  const {validateSharedReceipt} = require('../../packages/docs-tooling/src/lark/sharedPageRouting')
  const validate = receipt => validateSharedReceipt(receipt, {group: 'guides', page: receipt.page})
  for (const mutate of [r => {r.inputs.fetch.render_targets.schema_version = 2}, r => {r.inputs.fetch.render_targets.targets[0].path = '../escape'},
    r => {r.inputs.fetch.render_targets.targets[0].navigation.sidebar_position = 0}, r => {r.inputs.fetch.render_targets.targets[0].channel = 'current'},
    r => {r.inputs.fetch.render_targets.targets[0].manual = 'other'}]) {
    const receipt = structuredClone(value.receipt); mutate(receipt); assert.throws(() => validate(receipt))
  }
  const legacy = structuredClone(value.receipt); delete legacy.inputs.fetch.render_targets
  validate(legacy)
  assert.throws(() => regeneration.validateRegenerationEvidence(value.outcome.regeneration, legacy, value.outputs), /PUBLISH_REGEN_MISMATCH/)
})
test('bundle rejects missing proof, unbound passed flag, target drift and a changed receipt digest', async t => {
  const value = await candidate(t), handoff = loadBundle(value.options.out)
  for (const mutate of [b => {delete b.outcomes[0].regeneration}, b => {b.outcomes[0].regeneration = {passed: true}},
    b => {b.outcomes[0].targets[0].navigation.sidebar_position++}, b => {b.outcomes[0].regeneration.outputs[0].sha256 = '0'.repeat(64)}]) {
    const bundle = structuredClone(value.bundle); mutate(bundle)
    const files = new Map(handoff.files); files.set('bundle.json', Buffer.from(JSON.stringify(bundle)))
    assert.throws(() => require('../../packages/docs-tooling/src/lark/sharedPageBundle').validateBundle(files), /PUBLISH_REGEN_MISMATCH|frozen render targets/)
  }
})
test('[PUBLISH_REGEN_MISMATCH] frozen sidebar position is replayed, never inferred from navigation sort keys or output front matter', async t => {
  const value = await candidate(t)
  for (const target of value.receipt.inputs.fetch.render_targets.targets) target.navigation.sidebar_position = 2
  await assert.rejects(replay(value), error => error.code === 'PUBLISH_REGEN_MISMATCH' && error.detail.length === 2 && error.detail.every(row => row.expected !== row.actual))
})
test('[PUBLISH_REGEN_MISMATCH] accepted image bytes are verified without origin requests', async t => {
  const value = await candidate(t)
  await assert.rejects(regeneration.regenerateReceipt({receipt: value.receipt, navigation: value.bundle.navigation,
    repositoryRoot: value.options.repositoryRoot, baselineRoot: value.options.baselineRoot, repo: value.options.repo,
    scratch: value.options.scratch, outputs: value.outputs, readAcceptedImage: async () => Buffer.from('corrupt')},
  {assertToolIdentity: () => {}}), error => error.code === 'PUBLISH_REGEN_MISMATCH' && error.detail[0].file.startsWith('shared/'))
})
test('executing tool identity rejects drift in its consumed docHeadingTags dependency', async t => {
  const value = await candidate(t)
  const root = path.join(value.options.root, 'synthetic-tooling')
  const dependency = 'packages/docs-ui/src/shared/utils/docHeadingTags.ts'
  put(root, dependency, 'export const DOC_HEADING_TAGS = ["main"]\n')
  git(root, ['init', '--quiet', '--initial-branch=master', '--template='])
  const tools = {...value.receipt.inputs.tools, zdoc: commit(root, 'Pinned consumed heading tags')}
  assert.doesNotThrow(() => regeneration.assertToolIdentity(tools, {root}))
  put(root, dependency, 'export const DOC_HEADING_TAGS = ["changed"]\n')
  assert.throws(() => regeneration.assertToolIdentity(tools, {root}), error => error.message === `Executing tooling drift: ${dependency}`)
})
test('executing tool identity rejects drift in its consumed accidental-math-span dependency', async t => {
  const value = await candidate(t)
  const root = path.join(value.options.root, 'synthetic-tooling')
  const dependency = 'packages/docs-tooling/src/markdown/accidentalMathSpans.js'
  put(root, dependency, 'module.exports = {repairAccidentalMathSpans: async () => ({markdown: "", repaired: [], remaining: []})}\n')
  git(root, ['init', '--quiet', '--initial-branch=master', '--template='])
  const tools = {...value.receipt.inputs.tools, zdoc: commit(root, 'Pinned consumed math-span repair')}
  assert.doesNotThrow(() => regeneration.assertToolIdentity(tools, {root}))
  put(root, dependency, 'module.exports = {repairAccidentalMathSpans: async () => ({markdown: "drifted", repaired: [], remaining: []})}\n')
  assert.throws(() => regeneration.assertToolIdentity(tools, {root}), error => error.message === `Executing tooling drift: ${dependency}`)
})
function hydrateFixture(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'hydrate-repo-')))
  t.after(() => fs.rmSync(root, {recursive: true, force: true}))
  git(root, ['init', '--quiet', '--initial-branch=master', '--template='])
  const files = {'shared-docs/guides/source.yaml': 'track: docs/shared-docs-onboard\n',
    'config/guides/en/Variables.json': '{"x": 1}\n',
    'shared-docs/guides/pages/sample/page.yaml': 'publish:\n  - manual: guides\n    path: tutorials/sample\n',
    'shared-docs/guides/pages/sample/lock.yaml': 'schema_version: 1\n',
    'shared-docs/guides/pages/sample/deep/nested.md': 'utf8 \u2713 \u5185\u5bb9\nline two\n'}
  for (const [file, bytes] of Object.entries(files)) put(root, file, Buffer.from(bytes))
  return {root, pinned: commit(root, 'Pinned hydrate fixture')}
}
function hydrateDestination(t) {
  const destination = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'hydrate-out-')))
  t.after(() => fs.rmSync(destination, {recursive: true, force: true}))
  return destination
}
const writtenFiles = destination => {
  const written = []
  const visit = current => { for (const entry of fs.readdirSync(current, {withFileTypes: true})) entry.isDirectory() ? visit(path.join(current, entry.name)) : written.push(path.relative(destination, path.join(current, entry.name))) }
  visit(destination); return written.sort()
}
test('hydrate materializes the pinned tree byte-identically through one batched Git read', t => {
  const {root, pinned} = hydrateFixture(t)
  const inventory = gitInventory(root, pinned, ['shared-docs/guides', 'config/guides/en'])
  const destination = hydrateDestination(t)
  regeneration.hydrate(root, pinned, inventory, destination, {page: 'sample'})
  assert.deepEqual(writtenFiles(destination), inventory.map(file => file.path).sort())
  for (const file of inventory) assert.deepEqual(fs.readFileSync(path.join(destination, file.path)), git(root, ['show', `${pinned}:${file.path}`]))
})
test('[PUBLISH_REGEN_MISMATCH] hydrate rejects pinned digest drift with receipt evidence', t => {
  const {root, pinned} = hydrateFixture(t)
  const inventory = gitInventory(root, pinned, ['shared-docs/guides', 'config/guides/en'])
  const destination = hydrateDestination(t)
  const tampered = structuredClone(inventory)
  tampered.find(row => row.path.endsWith('Variables.json')).sha256 = '0'.repeat(64)
  assert.throws(() => regeneration.hydrate(root, pinned, tampered, destination, {page: 'sample'}), error => {
    assert.equal(error.code, 'PUBLISH_REGEN_MISMATCH')
    assert.equal(error.detail[0].page, 'sample')
    assert.equal(error.detail[0].file, 'config/guides/en/Variables.json')
    assert.equal(error.detail[0].expected, '0'.repeat(64))
    assert.ok(error.detail[0].actual && error.detail[0].actual !== error.detail[0].expected)
    return true
  })
})
test('hydrate rejects an inventory path absent from the pinned commit before writing any file', t => {
  const {root, pinned} = hydrateFixture(t)
  const inventory = gitInventory(root, pinned, ['shared-docs/guides'])
  const destination = hydrateDestination(t)
  const absent = 'shared-docs/guides/pages/absent/page.yaml'
  assert.throws(() => regeneration.hydrate(root, pinned, [...inventory, {path: absent, sha256: digest(Buffer.from('absent'))}], destination, {page: 'sample'}),
    new RegExp(`Invalid pinned blob: ${absent.replaceAll('.', '\\.')}`))
  assert.deepEqual(fs.readdirSync(destination), [])
})
test('pinned blob batches memoize per immutable (root, commit, paths) and recompute new commits', t => {
  const {root, pinned} = hydrateFixture(t)
  const paths = gitInventory(root, pinned, ['shared-docs/guides']).map(file => file.path)
  const first = gitBlobs(root, pinned, paths)
  assert.equal(gitBlobs(root, pinned, paths), first)
  put(root, 'shared-docs/guides/pages/sample/lock.yaml', 'schema_version: 2\n')
  const next = commit(root, 'Recomputed pinned fixture')
  assert.notEqual(gitBlobs(root, next, paths), first)
  assert.equal(gitBlobs(root, next, ['shared-docs/guides/pages/sample/lock.yaml'])[0].toString(), 'schema_version: 2\n')
  assert.equal(gitBlobs(root, pinned, ['shared-docs/guides/pages/sample/lock.yaml'])[0].toString(), 'schema_version: 1\n')
})
test('executing tool identity rejects drift in a loaded lark module between identical calls', async t => {
  const value = await candidate(t)
  const {root} = hydrateFixture(t)
  const probe = 'packages/docs-tooling/src/lark/probe.js'
  put(root, probe, 'module.exports = 1\n')
  const pinnedProbe = commit(root, 'Pin loaded lark probe')
  const absolute = path.join(root, probe)
  require.cache[absolute] = {id: absolute, filename: absolute, loaded: true}
  t.after(() => delete require.cache[absolute])
  const tools = {...value.receipt.inputs.tools, zdoc: pinnedProbe}
  assert.doesNotThrow(() => regeneration.assertToolIdentity(tools, {root}))
  put(root, probe, 'module.exports = 2\n')
  assert.throws(() => regeneration.assertToolIdentity(tools, {root}), error => error.message === `Executing tooling drift: ${probe}`)
})
test('failed pinned reads are never cached; a later valid state at the same root succeeds', t => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'hydrate-cache-')))
  t.after(() => fs.rmSync(root, {recursive: true, force: true}))
  assert.throws(() => gitInventory(root, 'f'.repeat(40), ['.']))
  assert.throws(() => gitBlobs(root, 'f'.repeat(40), ['a.txt']))
  git(root, ['init', '--quiet', '--initial-branch=master', '--template='])
  put(root, 'a.txt', 'one\n')
  const pinned = commit(root, 'Retry after failure')
  const inventory = gitInventory(root, pinned, ['.'])
  assert.equal(gitInventory(root, pinned, ['.']), inventory)
  const blobs = gitBlobs(root, pinned, ['a.txt'])
  assert.equal(gitBlobs(root, pinned, ['a.txt']), blobs)
  assert.equal(blobs[0].toString(), 'one\n')
})
test('dual-period receipts authenticate both pre-migration legacy commits and post-migration canonical commits', async t => {
  const value = await candidate(t)
  // Post-migration canonical receipt carries config/guides/en/*
  assert.ok(value.receipt.inputs.zdoc.files.some(f => f.path === 'config/guides/en/Variables.json'))
  assert.ok(value.receipt.inputs.zdoc.files.some(f => f.path === 'config/guides/en/product-names.yaml'))
  const canonicalRecovery = await regeneration.recoverSharedPage({
    receipt: value.receipt,
    navigation: value.bundle.navigation,
    repositoryRoot: value.options.repositoryRoot,
    baselineRoot: value.options.baselineRoot,
    repo: value.options.repo,
    scratch: value.options.scratch,
    readAcceptedImage: async () => image,
  }, {assertToolIdentity: () => {}})
  assert.equal(canonicalRecovery.page, 'sample')

  // Pre-migration legacy commit + receipt (Variables.json & product-names.yaml at shared-docs/guides/)
  const masterRepo = value.options.repositoryRoot
  git(masterRepo, ['mv', 'config/guides/en/Variables.json', 'shared-docs/guides/Variables.json'])
  git(masterRepo, ['mv', 'config/guides/en/product-names.yaml', 'shared-docs/guides/product-names.yaml'])
  const legacyCommit = commit(masterRepo, 'Pre-migration layout commit')

  const legacyReceipt = structuredClone(value.receipt)
  legacyReceipt.inputs.zdoc.commit = legacyCommit
  legacyReceipt.inputs.zdoc.files = legacyReceipt.inputs.zdoc.files.map(file =>
    file.path.startsWith('config/guides/en/')
      ? {...file, path: `shared-docs/guides/${file.path.slice('config/guides/en/'.length)}`}
      : file,
  )

  const legacyProof = await regeneration.regenerateReceipt({
    receipt: legacyReceipt,
    navigation: value.bundle.navigation,
    repositoryRoot: masterRepo,
    baselineRoot: value.options.baselineRoot,
    repo: value.options.repo,
    scratch: value.options.scratch,
    outputs: value.outputs,
    readAcceptedImage: async () => image,
  }, {assertToolIdentity: () => {}})
  assert.equal(legacyProof.page, 'sample')

  const legacyRecovery = await regeneration.recoverSharedPage({
    receipt: legacyReceipt,
    navigation: value.bundle.navigation,
    repositoryRoot: masterRepo,
    baselineRoot: value.options.baselineRoot,
    repo: value.options.repo,
    scratch: value.options.scratch,
    readAcceptedImage: async () => image,
  }, {assertToolIdentity: () => {}})
  assert.equal(legacyRecovery.page, 'sample')
})
