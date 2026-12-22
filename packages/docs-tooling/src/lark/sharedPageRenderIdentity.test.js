'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const renderIdentity = require('./sharedPageRenderIdentity')

const REPOSITORY_ROOT = path.resolve(__dirname, '../../../..')

const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex')
const overlayFiles = page => [
  {path: 'shared-docs/guides/source.yaml', sha256: sha('source')},
  {path: 'config/guides/en/Variables.json', sha256: sha('variables')},
  {path: 'shared-docs/guides/links.yaml', sha256: sha('links')},
  {path: 'config/guides/en/product-names.yaml', sha256: sha('names')},
  {path: 'shared-docs/guides/presentation/cloud-sdk-tabs.yaml', sha256: sha('tabs')},
  {path: `shared-docs/guides/pages/${page}/page.yaml`, sha256: sha(`page-${page}`)},
  {path: `shared-docs/guides/pages/${page}/lock.yaml`, sha256: sha(`lock-${page}`)},
  {path: 'shared-docs/guides/pages/other-page/page.yaml', sha256: sha('page-other')},
]
const engineFiles = [{path: 'packages/docs-tooling/src/shared-docs/commands/build.ts', sha256: sha('build')},
  {path: 'packages/docs-ui/src/shared/utils/docHeadingTags.ts', sha256: sha('tags')},
  {path: 'packages/docs-tooling/src/markdown/accidentalMathSpans.js', sha256: sha('math')},
  {path: 'packages/docs-tooling/src/manuals/registry.ts', sha256: sha('registry')}]
const targets = (position, label = 'Search') => [{manual: 'guides', path: 'tutorials/search', extension: '.mdx',
  navigation: {sidebar_label: label, sidebar_position: position}, channel: 'current'}]
const planningProjection = () => ({
  page: 'search',
  pins: {current: '1'.repeat(40), next: '2'.repeat(40)},
  overlay: renderIdentity.overlayInventory(overlayFiles('search'), 'search'),
  engine: {inventory_sha256: renderIdentity.engineDigest(engineFiles), md2md: '9.9.9'},
  devPagePaths: ['content/en/byoc/existing.md', 'content/en/guides/a.mdx', 'content/en/guides/b.mdx'],
  renderTargets: targets(3),
  images: [{source: 'https://origin.test/diagram.png', sha256: sha('diagram')}],
  active: {page: 'search', record: 'rec0', feishu_token: 'old', anchors: {'old-heading': 'current-anchor'}, activated_in: '10'},
})
const receiptInputs = () => ({
  milvus_docs: {repository: 'milvus-io/milvus-docs', current: '1'.repeat(40), next: '2'.repeat(40), files: []},
  zdoc: {repository: 'zilliztech/zdoc', commit: '3'.repeat(40), files: overlayFiles('search')},
  dev: {commit: '4'.repeat(40), files: [{path: 'content/en/byoc/existing.md', sha256: sha('existing')}, {path: 'content/en/guides/a.mdx', sha256: sha('a')}, {path: 'content/en/guides/b.mdx', sha256: sha('b')},
    {path: 'generated/en/manifests/shared-pages/guides', sha256: sha('manifest')}]},
  fetch: {navigation: sha('navigation'), image_base_url: 'https://images.example.test',
    render_targets: {schema_version: 1, targets: targets(3)}, active: planningProjection().active},
  tools: {zdoc: '3'.repeat(40), md2md: '9.9.9', engine_sha256: renderIdentity.engineDigest(engineFiles)},
  images: [{source: 'https://origin.test/diagram.png', sha256: sha('diagram'), object: `shared/${sha('diagram')}.png`}],
})

test('zero drift: planning and receipt projections produce one identity', () => {
  const planned = renderIdentity.renderIdentity(planningProjection())
  const published = renderIdentity.renderIdentity(renderIdentity.receiptProjection(receiptInputs(), 'search'))
  assert.equal(published.group, 'guides'); assert.equal(published.page, 'search')
  assert.equal(published.record, 'generated/en/manifests/shared-pages/guides/search.json')
  assert.equal(planned.inputs_sha256, published.inputs_sha256)
})

test('dev content edits keep the identity; adding, removing or renaming dev pages flips it', () => {
  const base = renderIdentity.renderIdentity(planningProjection()).inputs_sha256
  // The recipe consumes only the dev page path set: rewriting a.dev content bytes
  // (different receipt sha, same path) leaves the identity untouched, while any
  // path-set change — an added, removed or renamed page — flips it.
  const rewritten = receiptInputs()
  rewritten.dev.files = rewritten.dev.files.map(file => file.path === 'content/en/guides/a.mdx' ? {...file, sha256: sha('a-rewritten')} : file)
  assert.equal(renderIdentity.renderIdentity(renderIdentity.receiptProjection(rewritten, 'search')).inputs_sha256, base)
  assert.notEqual(renderIdentity.renderIdentity({...planningProjection(), devPagePaths: ['content/en/byoc/existing.md', 'content/en/guides/a.mdx', 'content/en/guides/b.mdx', 'content/en/guides/new.mdx']}).inputs_sha256, base)
  assert.notEqual(renderIdentity.renderIdentity({...planningProjection(), devPagePaths: ['content/en/byoc/existing.md', 'content/en/guides/a.mdx']}).inputs_sha256, base)
})

test('unrelated master tooling commits do not flip identity; engine or lock changes do', () => {
  const base = renderIdentity.renderIdentity(planningProjection())
  // The recipe never sees commits: a master tip move with unchanged subtrees is a
  // no-op, and a lock re-pin (content change at the pins) is the real flip.
  const inputs = receiptInputs()
  inputs.zdoc.commit = 'a'.repeat(40); inputs.dev.commit = 'b'.repeat(40)
  assert.equal(renderIdentity.renderIdentity(renderIdentity.receiptProjection(inputs, 'search')).inputs_sha256, base.inputs_sha256)
  assert.notEqual(renderIdentity.renderIdentity({...planningProjection(), pins: {current: '1'.repeat(40), next: '3'.repeat(40)}}).inputs_sha256, base.inputs_sha256)
  assert.notEqual(renderIdentity.renderIdentity({...planningProjection(), engine: {inventory_sha256: renderIdentity.engineDigest([{path: 'packages/docs-tooling/src/shared-docs/commands/build.ts', sha256: sha('build2')}]) , md2md: '9.9.9'}}).inputs_sha256, base.inputs_sha256)
  assert.notEqual(renderIdentity.renderIdentity({...planningProjection(), engine: {inventory_sha256: renderIdentity.engineDigest(engineFiles), md2md: '10.0.0'}}).inputs_sha256, base.inputs_sha256)
})

test('overlay flips are page-local except the global links.yaml component', () => {
  const base = renderIdentity.renderIdentity(planningProjection()).inputs_sha256
  const files = overlayFiles('search')
  const ownPage = files.map(file => file.path === 'shared-docs/guides/pages/search/page.yaml' ? {...file, sha256: sha('page-search-2')} : file)
  const otherPage = files.map(file => file.path === 'shared-docs/guides/pages/other-page/page.yaml' ? {...file, sha256: sha('page-other-2')} : file)
  const links = files.map(file => file.path === 'shared-docs/guides/links.yaml' ? {...file, sha256: sha('links-2')} : file)
  assert.notEqual(renderIdentity.renderIdentity({...planningProjection(), overlay: renderIdentity.overlayInventory(ownPage, 'search')}).inputs_sha256, base)
  assert.equal(renderIdentity.renderIdentity({...planningProjection(), overlay: renderIdentity.overlayInventory(otherPage, 'search')}).inputs_sha256, base)
  assert.notEqual(renderIdentity.renderIdentity({...planningProjection(), overlay: renderIdentity.overlayInventory(links, 'search')}).inputs_sha256, base)

  const changedVariables = files.map(file => file.path === 'config/guides/en/Variables.json' ? {...file, sha256: sha('variables-2')} : file)
  const changedNames = files.map(file => file.path === 'config/guides/en/product-names.yaml' ? {...file, sha256: sha('names-2')} : file)
  const withFragment = [...files, {path: 'config/guides/en/fragments/tip.md', sha256: sha('frag-1')}]
  assert.notEqual(renderIdentity.renderIdentity({...planningProjection(), overlay: renderIdentity.overlayInventory(changedVariables, 'search')}).inputs_sha256, base)
  assert.notEqual(renderIdentity.renderIdentity({...planningProjection(), overlay: renderIdentity.overlayInventory(changedNames, 'search')}).inputs_sha256, base)
  assert.notEqual(renderIdentity.renderIdentity({...planningProjection(), overlay: renderIdentity.overlayInventory(withFragment, 'search')}).inputs_sha256, base)

  const nodeFiles = [
    {path: 'shared-docs/node/source.yaml', sha256: sha('node-source')},
    {path: 'shared-docs/node/Variables.json', sha256: sha('node-vars')},
    {path: 'shared-docs/node/product-names.yaml', sha256: sha('node-names')},
    {path: 'config/guides/en/Variables.json', sha256: sha('en-vars-1')},
    {path: 'config/guides/en/product-names.yaml', sha256: sha('en-names-1')},
  ]
  const nodeBase = renderIdentity.overlayInventory(nodeFiles, 'overview', 'node')
  const nodeUpdatedEn = renderIdentity.overlayInventory(
    nodeFiles.map(file => file.path.startsWith('config/guides/en/') ? {...file, sha256: sha('en-changed')} : file),
    'overview',
    'node',
  )
  assert.deepEqual(nodeBase, nodeUpdatedEn)
})

test('render targets, images and the consumed active entry flip the identity', () => {
  const base = renderIdentity.renderIdentity(planningProjection()).inputs_sha256
  assert.notEqual(renderIdentity.renderIdentity({...planningProjection(), renderTargets: targets(4)}).inputs_sha256, base)
  assert.notEqual(renderIdentity.renderIdentity({...planningProjection(), renderTargets: targets(3, 'Renamed')}).inputs_sha256, base)
  assert.notEqual(renderIdentity.renderIdentity({...planningProjection(), images: [{source: 'https://origin.test/diagram.png', sha256: sha('diagram2')}]}).inputs_sha256, base)
  assert.notEqual(renderIdentity.renderIdentity({...planningProjection(), active: {...planningProjection().active, feishu_aliases: ['old', 'older']}}).inputs_sha256, base)
  assert.notEqual(renderIdentity.renderIdentity({...planningProjection(), active: null}).inputs_sha256, base)
})

test('first-onboarding shape agrees: absent targets, images and active entry project like their empty forms', () => {
  const planned = renderIdentity.renderIdentity({...planningProjection(), renderTargets: null, images: null, active: null})
  const inputs = receiptInputs()
  delete inputs.fetch.render_targets; inputs.fetch.active = null; inputs.images = []
  assert.equal(planned.inputs_sha256, renderIdentity.renderIdentity(renderIdentity.receiptProjection(inputs, 'search')).inputs_sha256)
})

test('legacy receipts authenticate through the pre-render-identity whole-input digest', () => {
  const {digest} = require('./sharedPageFetch')
  const inputs = receiptInputs()
  delete inputs.fetch.active; delete inputs.tools.engine_sha256
  const receipt = {inputs}
  // Golden form of the recipe this replaces (guides-shared-sources publication digest).
  const expected = digest(JSON.stringify({...inputs, fetch: {...inputs.fetch, navigation: inputs.fetch.navigation}}))
  assert.equal(renderIdentity.legacyReceiptInputsDigest(receipt), expected)
  const objectNavigation = {inputs: structuredClone(inputs), }
  objectNavigation.inputs.fetch.navigation = {navigationRecords: [{record_id: 'rec0'}], tableDigests: {}}
  const normalized = {...objectNavigation.inputs, fetch: {...objectNavigation.inputs.fetch, navigation: sha(JSON.stringify(objectNavigation.inputs.fetch.navigation))}}
  assert.equal(renderIdentity.legacyReceiptInputsDigest(objectNavigation), digest(JSON.stringify(normalized)))
})

test('pre-consolidation receipts authenticate under the superseded overlay projection', () => {
  // Consolidating the shared guides config moved Variables.json/product-names.yaml
  // from the overlay root into config/guides/en, so a retained receipt recording
  // the old location no longer recomputes under the current projection. The
  // superseded digest authenticates it until its page re-renders.
  const inputs = receiptInputs()
  inputs.zdoc.files = [
    {path: 'shared-docs/guides/source.yaml', sha256: sha('source')},
    {path: 'shared-docs/guides/Variables.json', sha256: sha('variables')},
    {path: 'shared-docs/guides/links.yaml', sha256: sha('links')},
    {path: 'shared-docs/guides/product-names.yaml', sha256: sha('names')},
    {path: 'shared-docs/guides/presentation/cloud-sdk-tabs.yaml', sha256: sha('tabs')},
    {path: 'shared-docs/guides/pages/search/page.yaml', sha256: sha('page-search')},
    {path: 'shared-docs/guides/pages/search/lock.yaml', sha256: sha('lock-search')},
    {path: 'shared-docs/guides/pages/other-page/page.yaml', sha256: sha('page-other')},
  ]
  const {current, legacy} = renderIdentity.retainedReceiptIdentity(inputs, 'search')
  assert.ok(legacy); assert.notEqual(legacy, current)
  // Golden form of the projection the consolidated rule replaced: the page
  // directory plus the five overlay-root files, config/guides/en excluded.
  const preConsolidation = ['source.yaml', 'Variables.json', 'links.yaml', 'product-names.yaml', 'presentation/cloud-sdk-tabs.yaml']
  const projection = renderIdentity.receiptProjection(inputs, 'search')
  projection.overlay = inputs.zdoc.files
    .filter(file => file.path.startsWith('shared-docs/guides/pages/search/') || preConsolidation.includes(file.path.slice('shared-docs/guides/'.length)))
    .sort((a, b) => a.path.localeCompare(b.path))
  assert.equal(legacy, renderIdentity.renderIdentity(projection).inputs_sha256)
  // A receipt in the consolidated layout, or any non-guides group, has no
  // superseded fallback: the transition is confined to retained guides receipts.
  assert.equal(renderIdentity.retainedReceiptIdentity(receiptInputs(), 'search').legacy, null)
  assert.equal(renderIdentity.retainedReceiptIdentity(inputs, 'search', 'node').legacy, null)
})

const manualToolFiles = [
  {path: 'packages/docs-tooling/src/shared-docs/core/cloud-adjudication.ts', sha256: sha('manual')},
  {path: 'packages/docs-tooling/src/shared-docs/README.md', sha256: sha('prose')},
]

test('only the two manual tooling files can change or disappear without changing the production engine', () => {
  const base = renderIdentity.engineDigest(engineFiles)
  for (const files of [[manualToolFiles[0]], [manualToolFiles[1]], manualToolFiles]) {
    const inventory = [...engineFiles, ...files]
    assert.deepEqual(renderIdentity.productionEngineFiles(inventory), engineFiles)
    assert.equal(renderIdentity.engineDigest(inventory), base)
    assert.equal(renderIdentity.engineDigest([...engineFiles, ...files.map(file => ({...file, sha256: sha('edited')}))]), base)
  }
  for (const name of ['core/cloud-adjudication.js', 'core/cloud-next.ts', 'core/README.md', 'README.md.bak',
    'adapters/updates/new.ts', 'commands/build.ts']) {
    const file = {path: 'packages/docs-tooling/src/shared-docs/' + name, sha256: sha('production')}
    const inventory = [...manualToolFiles, file]
    assert.deepEqual(renderIdentity.productionEngineFiles(inventory), [file])
    assert.notEqual(renderIdentity.engineDigest(inventory), renderIdentity.engineDigest([{...file, sha256: sha('edited')}]))
  }
})

test('pinned engine integrity still covers the complete inventory including the ignored files', () => {
  const fetch = require('./sharedPageFetch')
  assert.deepEqual(renderIdentity.ENGINE_PATHS, [
    'packages/docs-tooling/src/manuals', 'packages/docs-tooling/src/markdown',
    'packages/docs-tooling/src/shared-docs', 'packages/docs-ui/src/shared/utils/docHeadingTags.ts',
  ])
  const pin = fetch.git(REPOSITORY_ROOT, ['rev-parse', 'HEAD']).toString().trim()
  const inventory = fetch.gitInventory(REPOSITORY_ROOT, pin, renderIdentity.ENGINE_PATHS)
  for (const {path} of manualToolFiles) {
    const pinned = inventory.find(file => file.path === path)
    assert.ok(pinned, path)
    fetch.assertInventory(REPOSITORY_ROOT, [pinned])
    assert.throws(() => fetch.assertInventory(REPOSITORY_ROOT, [{...pinned, sha256: sha('different pin')}]),
      {message: 'Pinned input drift: ' + path})
  }
})

test('a retained engine digest authenticates its own receipt but cannot match the new planning identity', () => {
  const {validatePublishedReceipt} = require('./sharedPagePublication')
  const files = [...engineFiles, ...manualToolFiles]
  // The old recipe included every non-test path. Compute it independently of the new filter.
  const oldDigest = sha(JSON.stringify([...files].sort((a, b) => a.path.localeCompare(b.path))))
  const projection = planningProjection()
  const identityFor = inventory_sha256 => renderIdentity.renderIdentity({
    ...projection, engine: {...projection.engine, inventory_sha256},
  })
  const old = identityFor(oldDigest)
  const currentDigest = renderIdentity.engineDigest(files)
  const fresh = identityFor(currentDigest)
  const nav = {record_id: 'rec0', table_id: 'guides', placement_type: 'canonical', slug: 'search',
    source_kind: 'shared-page', shared_page: {group: 'guides', page: 'search'},
    doc_link: 'https://github.com/zilliztech/zdoc/tree/master/shared-docs/guides/pages/search'}
  const bytes = Buffer.from('---\ntoken: shared-search\n---\n# Search\n')
  const output = {manual: 'guides', path: 'content/en/guides/tutorials/search.mdx', sha256: sha(bytes)}
  const evidence = {workspace: REPOSITORY_ROOT, snapshot: {navigation_records: [nav]}, read: () => bytes}
  const record = {...nav, shared_page: old, doc_token: null, source_file: null, source_hash: null,
    node_metadata: null, outgoing_tokens: [], output_paths: [output.path]}
  const inputs = receiptInputs()
  inputs.fetch.navigation = {navigationRecords: [nav], tableDigests: {}}
  inputs.tools.engine_sha256 = oldDigest
  const retained = {schema_version: 1, page: 'search', token: 'shared-search', inputs, outputs: [output], channel: null, notes: []}
  assert.equal(validatePublishedReceipt(retained, record, evidence), retained)
  assert.throws(() => validatePublishedReceipt(retained, record, {...evidence, read: () => Buffer.from('edited')}),
    /output digest mismatch/)
  assert.notEqual(fresh.inputs_sha256, old.inputs_sha256)
  const next = {...record, shared_page: fresh}
  assert.throws(() => validatePublishedReceipt(retained, next, evidence), /receipt input identity mismatch/)
  const regenerated = structuredClone(retained)
  regenerated.inputs.tools.engine_sha256 = currentDigest
  assert.equal(validatePublishedReceipt(regenerated, next, evidence), regenerated)
  assert.deepEqual(renderIdentity.renderIdentity(renderIdentity.receiptProjection(regenerated.inputs, 'search')), fresh)
})

test('engine digest canonicalizes inventory order', () => {
  const a = renderIdentity.engineDigest(engineFiles)
  const b = renderIdentity.engineDigest([...engineFiles].reverse())
  assert.equal(a, b)
})

test('engine digest ignores test-only engine files; production engine files still flip it', () => {
  // Test suites live both under shared-docs/testing/ and scattered beside the
  // production sources (adapters/contract, manuals/derive, spec, fixtures), so the
  // filter drops the whole testing/ tree plus any *.test.* file name elsewhere.
  const withTests = [...engineFiles,
    {path: 'packages/docs-tooling/src/shared-docs/testing/updates/remote.test.ts', sha256: sha('remote-test')},
    {path: 'packages/docs-tooling/src/shared-docs/testing/merge/render.test.tsx', sha256: sha('render-test')},
    {path: 'packages/docs-tooling/src/shared-docs/testing/golden.ts', sha256: sha('golden')},
    {path: 'packages/docs-tooling/src/shared-docs/adapters/contract/md2md.test.ts', sha256: sha('md2md-test')},
    {path: 'packages/docs-tooling/src/shared-docs/spec/coverage.test.ts', sha256: sha('coverage-test')},
    {path: 'packages/docs-tooling/src/manuals/derive/larkConfig.test.ts', sha256: sha('larkconfig-test')}]
  assert.deepEqual(renderIdentity.productionEngineFiles(withTests), engineFiles)
  assert.equal(renderIdentity.engineDigest(withTests), renderIdentity.engineDigest(engineFiles))
  const flippedTests = withTests.map(file => file.path.endsWith('remote.test.ts') ? {...file, sha256: sha('remote-test-2')}
    : file.path.endsWith('golden.ts') ? {...file, sha256: sha('golden-2')} : file)
  assert.equal(renderIdentity.engineDigest(flippedTests), renderIdentity.engineDigest(engineFiles))
  const productionChange = engineFiles.map(file => file.path === 'packages/docs-tooling/src/shared-docs/commands/build.ts' ? {...file, sha256: sha('build2')} : file)
  assert.notEqual(renderIdentity.engineDigest(productionChange), renderIdentity.engineDigest(engineFiles))
})

test('test-only engine edits do not flip the render identity', () => {
  const withTests = [...engineFiles, {path: 'packages/docs-tooling/src/shared-docs/testing/updates/remote.test.ts', sha256: sha('remote-test')}]
  const base = renderIdentity.renderIdentity({...planningProjection(), engine: {inventory_sha256: renderIdentity.engineDigest(withTests), md2md: '9.9.9'}}).inputs_sha256
  const editedTests = withTests.map(file => file.path.endsWith('remote.test.ts') ? {...file, sha256: sha('remote-test-2')} : file)
  const still = renderIdentity.renderIdentity({...planningProjection(), engine: {inventory_sha256: renderIdentity.engineDigest(editedTests), md2md: '9.9.9'}})
  assert.equal(still.inputs_sha256, base)
})

test('every declared ENGINE_PATHS entry exists in the repository and covers heading tags and math-span repair', () => {
  for (const relative of renderIdentity.ENGINE_PATHS) {
    assert.equal(fs.existsSync(path.join(REPOSITORY_ROOT, relative)), true, `missing ENGINE_PATHS entry: ${relative}`)
  }
  assert.ok(renderIdentity.ENGINE_PATHS.includes('packages/docs-ui/src/shared/utils/docHeadingTags.ts'))
  assert.ok(renderIdentity.ENGINE_PATHS.includes('packages/docs-tooling/src/markdown'))
})
