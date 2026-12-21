'use strict'

const assert = require('node:assert/strict')
const {spawnSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {generateReference, loadTransportParametersFragment, mdxSafeText, renderSignature, renderSidebar, SECTION_LABELS} = require('./cloudSdkGen')
const {docstringSourceSha256, englishOverlayPath, loadPages, sha256Text} = require('./cloudSdkFragments')

const {META_DIR} = require('./upstream/fixtures/minimalSdkFixture')
const TRANSPORT_FRAGMENT = path.join(META_DIR, 'fragments', 'transport-parameters.md')
// Frozen minimal synthetic SDK metadata fixture (US-11): generation behavior
// is exercised against a small fixture instead of the 495-page committed
// skeleton so upstream mount churn never breaks the generator suite. The real
// committed tree stays gated by the publication-contract parity/fragment
// suites.
const SKELETON = JSON.parse(fs.readFileSync(path.join(META_DIR, 'upstream', 'cloud-sdk-upstream-skeleton.json'), 'utf8'))
const SERVICE_COUNT = SKELETON.services.length
const METHOD_COUNT = SKELETON.services.reduce((sum, service) => sum + service.methods.length, 0)
const PAGE_COUNT = 1 + SERVICE_COUNT + METHOD_COUNT
const TOOLING_SHA = '0'.repeat(40)
const GENERATED_AT = '2026-12-16T00:00:00.000Z'

// The suite reads specific committed fragments (scenario inputs, not claims
// about the world); a missing one must say so instead of ENOENTing.
const requireFragment = relative => {
  const file = path.join(META_DIR, relative)
  if (!fs.existsSync(file)) throw new Error(`the gen fixture scenario assumes the committed meta tree still carries \`${relative}\`; update the scenario mounts in this file when upstream removes it`)
  return file
}

function generateInto() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-gen-'))
  const result = generateReference({locales: ['en'], outputRoot: root, fragmentRoot: META_DIR, toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT})
  return {root, result}
}

function copyMeta() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-gen-meta-'))
  fs.cpSync(META_DIR, root, {recursive: true})
  return root
}

function writeEnglishOverlay(root, overlay) {
  fs.mkdirSync(path.dirname(englishOverlayPath(root)), {recursive: true})
  fs.writeFileSync(englishOverlayPath(root), JSON.stringify(overlay, null, 2))
}

function generateWith(root, outputRoot, locales = ['en']) {
  return generateReference({
    locales,
    outputRoot,
    fragmentRoot: root,
    localeRoots: {'en': 'content/en/reference/cloud-sdk', 'zh-CN': 'content/zh-CN/reference/cloud-sdk'},
    sidebarLocales: locales,
    toolingSha: TOOLING_SHA,
    generatedAt: GENERATED_AT,
  })
}

test('generates the landing, every client hub and every method page for en', () => {
  const {root, result} = generateInto()
  assert.equal(result.files.length, PAGE_COUNT)
  const contentRoot = path.join(root, 'content/en/reference/cloud-sdk')
  assert.ok(fs.existsSync(path.join(contentRoot, 'index.md')))
  assert.ok(fs.existsSync(path.join(contentRoot, 'services/clusters.md')))
  assert.ok(fs.existsSync(path.join(contentRoot, 'services/clusters/list_clusters.md')))
  assert.ok(fs.existsSync(path.join(contentRoot, 'services/notebooks.md')))
  assert.ok(fs.existsSync(path.join(contentRoot, 'services/milvus.md')))
  assert.ok(fs.existsSync(path.join(contentRoot, 'services/milvus/collections.md')))
  assert.ok(fs.existsSync(path.join(contentRoot, 'services/milvus/collections/create.md')))
  assert.ok(fs.existsSync(path.join(root, 'generated/en/sidebars/cloud-sdk.sidebar.js')))
  assert.ok(fs.existsSync(path.join(root, 'generated/en/manifests/cloud-sdk-derivation.json')))
})

test('generation is deterministic for the same inputs', () => {
  const first = generateInto()
  const second = generateInto()
  for (const file of first.result.files) {
    const relative = path.relative(first.root, file)
    assert.equal(
      fs.readFileSync(file, 'utf8'),
      fs.readFileSync(path.join(second.root, relative), 'utf8'),
      relative,
    )
  }
})

test('client hub pages carry the NEXT gate, the class fence and the method index', () => {
  const {root} = generateInto()
  const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/services/clusters.md'), 'utf8')
  assert.match(page, /^title: "clusters \| Cloud"$/m)
  assert.match(page, /^slug: \/cloud-sdk\/services\/clusters$/m)
  assert.match(page, /^channel: next$/m)
  assert.match(page, /^sidebar_class_name: verbatim-label$/m)
  assert.match(page, /^displayed_sidebar: cloudSdkSidebar$/m)
  assert.match(page, /^beta: true$/m)
  // Heading anchors are MDX-escaped (backslash before the brace) so the
  // renderer never parses them as JSX expressions.
  assert.ok(page.includes('## Client\\{#client}'), 'client anchor')
  assert.ok(page.includes('```python\nzilliz_sdk.control.clusters.ClustersClient\n```'), 'class fence')
  assert.ok(page.includes('## Methods\\{#methods}'), 'methods index')
  assert.ok(page.includes('- Client: `ClustersClient` — `client.clusters`'), 'client facts bullet')
  // Method and sub-client links are source-relative `.md` targets — the docs
  // resolver rewrites only `.md` links, and with `trailingSlash: false` a
  // bare `./<name>` from a hub permalink would land on a nonexistent route.
  assert.match(page, /\[`list_clusters\(\)`\]\(\.\/clusters\/list_clusters\.md\)/)
  assert.match(page, /^# clusters$/m)
})

test('method pages follow the pymilvus anatomy: front-matter title, one parameter per line', () => {
  const {root} = generateInto()
  const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/services/clusters/list_clusters.md'), 'utf8')
  assert.match(page, /^title: "list_clusters\(\) \| Cloud"$/m)
  assert.match(page, /^slug: \/cloud-sdk\/services\/clusters\/list_clusters$/m)
  assert.match(page, /^sidebar_label: "list_clusters\(\)"$/m)
  assert.match(page, /^channel: next$/m)
  // The body H1 carries the call parens; the `| Cloud` suffix stays in the
  // front-matter title only.
  assert.match(page, /^# list_clusters\(\)$/m)
  assert.doesNotMatch(page, /^# list_clusters\(\) \| Cloud$/m)
  assert.ok(page.includes('## Request syntax\\{#request-syntax}'), 'request syntax anchor')
  // One parameter per signature line, indent, `-> returns` at the end.
  assert.match(page, /```python\nlist_clusters\(\n    page_size: int \| None = None,\n.*\) -> Any\n```/s)
  // pymilvus parameter bullets with the bold pseudo-heading (kept out of the
  // page TOC), and the transport note on every method page.
  assert.ok(page.includes('**PARAMETERS:**'), 'parameters pseudo-heading')
  assert.match(page, /- \*\*page_size\*\* \(\*int \| None\*\) -/)
  assert.ok(page.includes('**TRANSPORT PARAMETERS:**'), 'transport note')
  assert.ok(page.includes('**RETURN TYPE:**\n\n*Any*'), 'return type')
})

test('required parameters carry the [REQUIRED] marker', t => {
  const scenario = requireFragment('services/notebooks/clone.json')
  const clone = JSON.parse(fs.readFileSync(scenario, 'utf8'))
  if (clone.docstring === null) {
    t.skip('the committed clone docstring is single-line, so the fixture lost its multi-line case')
  }
  const {root} = generateInto()
  const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/services/notebooks/clone.md'), 'utf8')
  assert.match(page, /- \*\*notebook_id\*\* \(\*str\*\) -\n\n    \*\*\[REQUIRED\]\*\*/)
})

test('a curated per-parameter description renders inside its bullet', () => {
  const fragmentRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-gen-desc-'))
  try {
    fs.cpSync(META_DIR, fragmentRoot, {recursive: true})
    const fragment = JSON.parse(fs.readFileSync(path.join(fragmentRoot, 'services/clusters/list_clusters.json'), 'utf8'))
    const param = fragment.params.find(candidate => !candidate.plumbing && !candidate.variadic)
    param.description = 'The number of items per page; the curated prose a reviewer authors.'
    fs.writeFileSync(path.join(fragmentRoot, 'services/clusters/list_clusters.json'), JSON.stringify(fragment, null, 2))
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-gen-'))
    generateReference({locales: ['en'], outputRoot: root, fragmentRoot, toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT})
    const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/services/clusters/list_clusters.md'), 'utf8')
    assert.match(page, /- \*\*page_size\*\* \(\*int \| None\*\) -\n\n\s+The number of items per page/)
  } finally {
    fs.rmSync(fragmentRoot, {recursive: true, force: true})
  }
})

test('method pages render the REST cross-reference and the pagination line', () => {
  const {root} = generateInto()
  const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/services/clusters/list_clusters.md'), 'utf8')
  assert.match(page, /\*\*RESTFUL API:\*\* Same operation in the RESTful API reference: \[RESTful API\]\(\/reference\/restful\) — `GET \/v2\/clusters`/)
  assert.match(page, /\*\*PAGINATION:\*\* Paged with mode `page_number`/)
  assert.match(page, /\*\*ITERATION:\*\* `iter_clusters\(\.\.\.\)` walks every page of this operation — see \[`iter_clusters\(\)`\]\(\.\/iter_clusters\.md\)/)
})

test('multi-line docstrings render their body as intro prose', t => {
  const cloneFragment = JSON.parse(fs.readFileSync(requireFragment('services/notebooks/clone.json'), 'utf8'))
  if (cloneFragment.docstring === null) {
    t.skip('the committed clone docstring is single-line, so the fixture lost its multi-line case')
  }
  const {root} = generateInto()
  // The notebooks clone docstring is one of the upstream multi-line ones.
  const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/services/notebooks/clone.md'), 'utf8')
  assert.match(page, /Omit ``folder_id`` \(and leave ``to_root=False``\) to keep the source Notebook's folder\./)
})

test('parameter annotations with pipes render verbatim outside tables', () => {
  const {root} = generateInto()
  const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/services/clusters/list_clusters.md'), 'utf8')
  assert.match(page, /\(\*str \| None\*\)/)
})

test('sub-client hubs render as their own pages and the parent links them', () => {
  const {root} = generateInto()
  // Follow the committed tree: the sub-client hubs come from whatever the
  // committed billing fragment actually has, so a release that removes one
  // does not fail this file.
  const billingHub = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/services/billing.md'), 'utf8')
  const children = fs.readdirSync(path.join(META_DIR, 'services/billing'), {withFileTypes: true})
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
  assert.ok(children.length > 0, 'the committed billing client has sub-clients to render')
  for (const child of children) {
    const childHub = fs.readFileSync(path.join(root, `content/en/reference/cloud-sdk/services/billing/${child}.md`), 'utf8')
    assert.match(childHub, new RegExp(`^slug: /cloud-sdk/services/billing/${child}$`, 'm'))
    assert.ok(fs.existsSync(path.join(root, `content/en/reference/cloud-sdk/services/billing/${child}`)), `${child} method pages`)
    assert.match(billingHub, new RegExp(`\\[\`${child}\`\\]\\(\\./billing/${child}\\.md\\)`))
  }
  assert.ok(billingHub.includes('## Sub-clients\\{#sub-clients}'), 'sub-client section')
})

test('the landing page renders install, construction and the extras install commands', () => {
  const {root} = generateInto()
  const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/index.md'), 'utf8')
  assert.match(page, /pip install zilliz-sdk/)
  assert.match(page, /from zilliz_sdk import ZillizCloudClient/)
  assert.match(page, /## Extras-gated clients/)
  assert.match(page, /```bash\npip install "zilliz-sdk\[milvus\]"/)
  assert.ok(page.includes('pip install "zilliz-sdk[milvus]"'), 'milvus extra install command')
  assert.ok(page.includes('pip install "zilliz-sdk[spark]"'), 'spark extra install command')
  assert.ok(page.includes('pip install "zilliz-sdk[ray]"'), 'ray extra install command')
  assert.ok(page.includes('pip install "zilliz-sdk[milvus,spark,ray]"'), 'combined extras install command')
})

test('the transport section is a shared markdown fragment included on every method page', () => {
  const fragment = fs.readFileSync(TRANSPORT_FRAGMENT, 'utf8').trim()
  assert.ok(fragment.length > 0)
  assert.equal(loadTransportParametersFragment(META_DIR), fragment)
  const {root, result} = generateInto()
  const methodPages = result.pages.filter(page => page.kind === 'method')
  assert.ok(methodPages.length > 0)
  for (const page of methodPages) {
    const content = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk', page.file), 'utf8')
    assert.ok(content.includes('**TRANSPORT PARAMETERS:**'), `${page.file} transport label`)
    assert.ok(content.includes(fragment), `${page.file} includes the shared transport fragment`)
    assert.match(content, /- \*\*extra_query\*\* \(\*Mapping\[str, Any\] \| None\*\) -\n\n    Additional query-string parameters/)
  }
  // Editing the single fragment updates every page without touching the
  // generator or the page fragments.
  const fragmentRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-gen-fragment-'))
  try {
    fs.cpSync(META_DIR, fragmentRoot, {recursive: true})
    fs.writeFileSync(path.join(fragmentRoot, 'fragments', 'transport-parameters.md'), 'SHARED TRANSPORT FRAGMENT MARKER.\n')
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-gen-'))
    generateReference({locales: ['en'], outputRoot: out, fragmentRoot, toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT})
    for (const page of methodPages) {
      const content = fs.readFileSync(path.join(out, 'content/en/reference/cloud-sdk', page.file), 'utf8')
      assert.ok(content.includes('SHARED TRANSPORT FRAGMENT MARKER.'), `${page.file} uses the updated fragment`)
    }
  } finally {
    fs.rmSync(fragmentRoot, {recursive: true, force: true})
  }
})

test('a missing or empty transport fragment fails closed', () => {
  const missingRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-gen-fragment-missing-'))
  const emptyRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-gen-fragment-empty-'))
  try {
    fs.cpSync(META_DIR, missingRoot, {recursive: true})
    fs.rmSync(path.join(missingRoot, 'fragments', 'transport-parameters.md'))
    assert.throws(
      () => generateReference({locales: ['en'], outputRoot: path.join(missingRoot, 'out'), fragmentRoot: missingRoot, toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT}),
      /CLOUD_SDK_GEN_FRAGMENT_MISSING: fragments\/transport-parameters\.md/,
    )
    fs.cpSync(META_DIR, emptyRoot, {recursive: true})
    fs.writeFileSync(path.join(emptyRoot, 'fragments', 'transport-parameters.md'), '   \n')
    assert.throws(
      () => generateReference({locales: ['en'], outputRoot: path.join(emptyRoot, 'out'), fragmentRoot: emptyRoot, toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT}),
      /CLOUD_SDK_GEN_FRAGMENT_EMPTY: fragments\/transport-parameters\.md/,
    )
  } finally {
    fs.rmSync(missingRoot, {recursive: true, force: true})
    fs.rmSync(emptyRoot, {recursive: true, force: true})
  }
})

test('every committed method page carries a curated example and descriptions for every visible parameter', () => {
  const {pages} = require('./cloudSdkFragments').loadPages(META_DIR)
  const methodPages = pages.filter(page => page.kind === 'method')
  assert.ok(methodPages.length > 0)
  for (const page of methodPages) {
    assert.equal(typeof page.example, 'string', `${page.mount}#${page.name} example`)
    assert.ok(page.example.trim().length > 0, `${page.mount}#${page.name} example is not empty`)
    for (const param of page.params.filter(candidate => !candidate.plumbing)) {
      assert.equal(typeof param.description, 'string', `${page.mount}#${page.name}.${param.name} description`)
      assert.ok(param.description.trim().length > 0, `${page.mount}#${page.name}.${param.name} description is not empty`)
    }
  }
  const {root} = generateInto()
  const sample = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/services/clusters/list_clusters.md'), 'utf8')
  assert.ok(sample.includes('## Example\\{#example}'), 'example heading')
  assert.ok(sample.includes('```python\nfrom zilliz_sdk import ZillizCloudClient'), 'example code fence')
  assert.match(sample, /- \*\*page_size\*\* \(\*int \| None\*\) -\n\n\s+Number of items to return per page\./)
})

test('every committed method example is valid Python and only passes declared parameters', () => {
  const skeleton = SKELETON
  const methods = new Map()
  for (const service of skeleton.services) {
    for (const method of service.methods) methods.set(`${service.mount}#${method.name}`, method)
  }
  const {pages} = require('./cloudSdkFragments').loadPages(META_DIR)
  const payload = []
  for (const page of pages.filter(candidate => candidate.kind === 'method')) {
    const method = methods.get(`${page.mount}#${page.name}`)
    payload.push({
      key: `${page.mount}#${page.name}`,
      example: page.example,
      allowed: method.params.map(param => param.name),
      hasKwargs: method.params.some(param => param.variadic),
    })
  }
  // The checker lives in cloudSdkExamples so the agent describe+triage stage
  // reuses the exact same source (its strict addendum is a separate script).
  const result = require('./cloudSdkExamples').checkExamples({cases: payload, pythonBin: 'python3'})
  assert.equal(result.status, 0, result.stdout || result.stderr || 'python3 example check failed')
})

test('the sidebar nests plane → client → method with explicit keys and parens labels', () => {
  const {root, result} = generateInto()
  const sidebar = fs.readFileSync(result.sidebars.en, 'utf8')
  const items = JSON.parse(sidebar.replace(/^module\.exports = /, ''))
  assert.equal(items[0].key, 'doc:cloud-sdk/index')
  assert.deepEqual(items.slice(1).map(item => item.key), [
    'category:cloud-sdk/global-plane',
    'category:cloud-sdk/region-plane',
    'category:cloud-sdk/data-plane',
  ])
  const global = items[1]
  assert.ok(global.items.length >= 5)
  for (const client of global.items) {
    assert.equal(client.type, 'category')
    assert.match(client.key, /^category:cloud-sdk\/services\//)
    // First item of a client category is its hub doc, then the method pages.
    assert.equal(client.items[0].type, 'doc')
    assert.doesNotMatch(client.items[0].label, /\(\)$/)
    for (const item of client.items.slice(1)) {
      if (item.type === 'doc') {
        assert.match(item.label, /\(\)$/, `${item.label} carries the call parens`)
        assert.equal(item.customProps.channel, 'next')
      }
    }
  }
  const milvus = items[3].items.find(item => item.key === 'category:cloud-sdk/services/milvus')
  assert.ok(milvus, 'the milvus client category')
  const collections = milvus.items.find(item => item.key === 'category:cloud-sdk/services/milvus/collections')
  assert.ok(collections, 'the milvus.collections sub-client nests under its parent')
})

test('renderSidebar rejects unknown locales', () => {
  assert.throws(() => renderSidebar({landing: {}, categories: []}, [], 'fr-FR'), /CLOUD_SDK_GEN_SIDEBAR_LOCALE/)
})

test('renderSignature puts one parameter per line and keeps **kwargs', () => {
  const signature = renderSignature({
    name: 'create',
    returns: 'Any',
    params: [
      {name: 'collection_name', variadic: false, annotation: 'str', default: null, required: true, plumbing: false},
      {name: 'dimension', variadic: false, annotation: 'int | None', default: {literal: null}, required: false, plumbing: false},
      {name: 'options', variadic: true, annotation: null, default: null, plumbing: false},
    ],
  })
  assert.equal(
    signature,
    'create(\n    collection_name: str,\n    dimension: int | None = None,\n    **options,\n) -> Any',
  )
  assert.equal(renderSignature({name: 'noop', params: []}), 'noop()')
})

test('mdxSafeText escapes bare braces and preserves code spans', () => {
  assert.equal(mdxSafeText('a {b} c'), 'a \\{b\\} c')
  assert.equal(mdxSafeText('use `{code}` here'), 'use `{code}` here')
  assert.equal(mdxSafeText('multi\n`line\nspan`'), 'multi\n\n```text\nline\nspan\n```')
})

test('section labels exist for both locales even though P0 generates en only', () => {
  for (const locale of ['en', 'zh-CN']) {
    for (const key of ['client', 'methods', 'requestSyntax', 'parameters', 'returnType', 'example', 'install', 'extras', 'extrasIntro', 'extrasInstall', 'extrasNote', 'planeLabels']) {
      assert.ok(SECTION_LABELS[locale][key], `${locale}.${key}`)
    }
  }
})

function writeZhOverlay(fragmentRoot, extra = {}) {
  const {pages} = require('./cloudSdkFragments').loadPages(fragmentRoot)
  const summaries = {}
  for (const [index, page] of pages.entries()) {
    summaries[page.slug] = `中文摘要 ${index}`
  }
  fs.mkdirSync(path.join(fragmentRoot, 'i18n'), {recursive: true})
  fs.writeFileSync(path.join(fragmentRoot, 'i18n', 'zh-CN.json'),
    JSON.stringify({locale: 'zh-CN', summaries, ...extra}, null, 2))
  return {pages, summaries}
}

test('a missing zh-CN overlay fails closed instead of crashing on undefined summaries', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-zh-missing-'))
  try {
    fs.cpSync(META_DIR, root, {recursive: true})
    fs.rmSync(path.join(root, 'i18n', 'zh-CN.json'))
    assert.throws(
      () => generateReference({
        outputRoot: path.join(root, 'out'),
        fragmentRoot: root,
        locales: ['zh-CN'],
        localeRoots: {'zh-CN': 'content/zh-CN/reference/cloud-sdk'},
        sidebarLocales: ['zh-CN'],
        toolingSha: TOOLING_SHA,
        generatedAt: GENERATED_AT,
      }),
      /CLOUD_SDK_TRANSLATION_MISSING: zh-CN/,
    )
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('an incomplete zh-CN overlay fails closed with CLOUD_SDK_TRANSLATION_INCOMPLETE', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-zh-incomplete-'))
  try {
    fs.cpSync(META_DIR, root, {recursive: true})
    const overlay = writeZhOverlay(root)
    const firstSlug = Object.keys(overlay.summaries)[0]
    delete overlay.summaries[firstSlug]
    fs.writeFileSync(path.join(root, 'i18n', 'zh-CN.json'),
      JSON.stringify({locale: 'zh-CN', summaries: overlay.summaries}, null, 2))
    assert.throws(
      () => generateReference({
        outputRoot: path.join(root, 'out'),
        fragmentRoot: root,
        locales: ['zh-CN'],
        localeRoots: {'zh-CN': 'content/zh-CN/reference/cloud-sdk'},
        sidebarLocales: ['zh-CN'],
        toolingSha: TOOLING_SHA,
        generatedAt: GENERATED_AT,
      }),
      /CLOUD_SDK_TRANSLATION_INCOMPLETE: zh-CN/,
    )
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('a missing summary for a method page still fails closed (summaries is the single source)', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-zh-method-missing-'))
  try {
    fs.cpSync(META_DIR, root, {recursive: true})
    const overlay = writeZhOverlay(root)
    const methodSlug = overlay.pages.find(page => page.kind === 'method').slug
    delete overlay.summaries[methodSlug]
    fs.writeFileSync(path.join(root, 'i18n', 'zh-CN.json'),
      JSON.stringify({locale: 'zh-CN', summaries: overlay.summaries}, null, 2))
    assert.throws(
      () => generateReference({
        outputRoot: path.join(root, 'out'),
        fragmentRoot: root,
        locales: ['zh-CN'],
        localeRoots: {'zh-CN': 'content/zh-CN/reference/cloud-sdk'},
        sidebarLocales: ['zh-CN'],
        toolingSha: TOOLING_SHA,
        generatedAt: GENERATED_AT,
      }),
      new RegExp(`CLOUD_SDK_TRANSLATION_INCOMPLETE: zh-CN: ${methodSlug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} summary`),
    )
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('a legacy methodSummaries entry cannot satisfy a missing summaries[slug]', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-zh-legacy-substitute-'))
  try {
    fs.cpSync(META_DIR, root, {recursive: true})
    const overlay = writeZhOverlay(root)
    const methodPage = overlay.pages.find(page => page.kind === 'method')
    delete overlay.summaries[methodPage.slug]
    fs.writeFileSync(path.join(root, 'i18n', 'zh-CN.json'),
      JSON.stringify({
        locale: 'zh-CN',
        summaries: overlay.summaries,
        methodSummaries: {[`${methodPage.mount}#${methodPage.name}`]: '旧方法摘要'},
      }, null, 2))
    assert.throws(
      () => generateReference({
        outputRoot: path.join(root, 'out'),
        fragmentRoot: root,
        locales: ['zh-CN'],
        localeRoots: {'zh-CN': 'content/zh-CN/reference/cloud-sdk'},
        sidebarLocales: ['zh-CN'],
        toolingSha: TOOLING_SHA,
        generatedAt: GENERATED_AT,
      }),
      new RegExp(`CLOUD_SDK_TRANSLATION_INCOMPLETE: zh-CN: ${methodPage.slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} summary`),
    )
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('an empty summary string fails the zh-CN completeness gate', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-zh-empty-summary-'))
  try {
    fs.cpSync(META_DIR, root, {recursive: true})
    const overlay = writeZhOverlay(root)
    const page = overlay.pages.find(candidate => candidate.kind === 'service')
    overlay.summaries[page.slug] = '   '
    fs.writeFileSync(path.join(root, 'i18n', 'zh-CN.json'),
      JSON.stringify({locale: 'zh-CN', summaries: overlay.summaries}, null, 2))
    assert.throws(
      () => generateReference({
        outputRoot: path.join(root, 'out'),
        fragmentRoot: root,
        locales: ['zh-CN'],
        localeRoots: {'zh-CN': 'content/zh-CN/reference/cloud-sdk'},
        sidebarLocales: ['zh-CN'],
        toolingSha: TOOLING_SHA,
        generatedAt: GENERATED_AT,
      }),
      new RegExp(`CLOUD_SDK_TRANSLATION_INCOMPLETE: zh-CN: ${page.slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} summary`),
    )
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('a legacy methodSummaries section is tolerated and ignored', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-zh-legacy-'))
  try {
    fs.cpSync(META_DIR, root, {recursive: true})
    // Deliberately incomplete/garbage legacy section: completeness must only
    // require summaries[slug], and generation must not read methodSummaries.
    const overlay = writeZhOverlay(root, {methodSummaries: {'legacy#only': '旧字段'}})
    const out = path.join(root, 'out')
    const result = generateReference({
      outputRoot: out,
      fragmentRoot: root,
      locales: ['zh-CN'],
      localeRoots: {'zh-CN': 'content/zh-CN/reference/cloud-sdk'},
      sidebarLocales: ['zh-CN'],
      toolingSha: TOOLING_SHA,
      generatedAt: GENERATED_AT,
    })
    assert.equal(result.files.length, PAGE_COUNT)
    const methodPage = overlay.pages.find(page => page.kind === 'method')
    const method = fs.readFileSync(path.join(out, 'content/zh-CN/reference/cloud-sdk', methodPage.file), 'utf8')
    assert.ok(method.includes(`中文摘要 ${overlay.pages.indexOf(methodPage)}`))
    assert.ok(!method.includes('旧字段'))
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('an empty reviewed English overlay renders pages and sidebar byte-identically and enters the derivation manifest', () => {
  const root = copyMeta()
  try {
    const outAbsent = path.join(root, 'out-absent')
    const absent = generateWith(root, outAbsent, ['en', 'zh-CN'])
    assert.equal(fs.existsSync(englishOverlayPath(root)), false)
    assert.equal(absent.files.length, PAGE_COUNT * 2)
    writeEnglishOverlay(root, {schemaVersion: '1.0', locale: 'en', summaries: {}, docstrings: {}, paramDescriptions: {}})
    const outEmpty = path.join(root, 'out-empty')
    const empty = generateWith(root, outEmpty, ['en', 'zh-CN'])
    for (const file of absent.files) {
      const relative = path.relative(outAbsent, file)
      assert.equal(
        fs.readFileSync(path.join(outEmpty, relative), 'utf8'),
        fs.readFileSync(file, 'utf8'),
        `${relative} stays byte-identical with an empty overlay`,
      )
    }
    for (const locale of ['en', 'zh-CN']) {
      assert.equal(
        fs.readFileSync(empty.sidebars[locale], 'utf8'),
        fs.readFileSync(absent.sidebars[locale], 'utf8'),
        `${locale} sidebar stays byte-identical`,
      )
    }
    const absentEnManifest = JSON.parse(fs.readFileSync(absent.manifests.en, 'utf8'))
    const emptyEnManifest = JSON.parse(fs.readFileSync(empty.manifests.en, 'utf8'))
    assert.equal(Object.hasOwn(absentEnManifest.fragmentHashes, 'i18n/en.json'), false)
    assert.ok(emptyEnManifest.fragmentHashes['i18n/en.json'], 'curated English overlay is a derivation input when present')
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('a reviewed English overlay renders curated summaries, hub/method docstrings and parameter descriptions without touching mechanics or examples', () => {
  const root = copyMeta()
  try {
    const {pages} = loadPages(root)
    const landing = pages.find(page => page.kind === 'landing')
    const hub = pages.find(page => page.kind === 'service' && page.mount === 'clusters')
    const docstringMethod = pages.find(page => page.kind === 'method' && page.mount === 'notebooks' && page.name === 'clone')
    const paramMethod = pages.find(page => page.kind === 'method' && page.mount === 'clusters' && page.name === 'list_clusters')
    const param = paramMethod.params.find(candidate => candidate.name === 'page_size')
    assert.ok(hub && docstringMethod && param)
    writeEnglishOverlay(root, {
      schemaVersion: '1.0',
      locale: 'en',
      summaries: {
        [landing.slug]: {text: 'Curated landing summary for the Python SDK.', sourceHash: sha256Text(landing.summary), provenance: 'reviewed'},
        [hub.slug]: {text: 'Curated cluster hub summary.', sourceHash: sha256Text(hub.summary), provenance: 'reviewed'},
        [docstringMethod.slug]: {text: 'Curated clone summary.', sourceHash: sha256Text(docstringMethod.summary), provenance: 'reviewed'},
      },
      docstrings: {
        [hub.mount]: {text: 'Curated hub intro prose before the client fence.', sourceDocstringSha256: sha256Text(hub.summary), provenance: 'reviewed'},
        [`${docstringMethod.mount}#${docstringMethod.name}`]: {
          text: 'Curated clone docstring body explaining folder behaviour.',
          sourceDocstringSha256: docstringSourceSha256(docstringMethod.docstring),
          provenance: 'reviewed',
        },
      },
      paramDescriptions: {
        [`${paramMethod.mount}#${paramMethod.name}`]: {
          [param.name]: {text: 'Curated page_size description.', sourceHash: sha256Text(param.description), provenance: 'reviewed'},
        },
      },
    })
    const out = path.join(root, 'out')
    generateWith(root, out, ['en'])
    const contentRoot = path.join(out, 'content/en/reference/cloud-sdk')
    const landingPage = fs.readFileSync(path.join(contentRoot, 'index.md'), 'utf8')
    assert.ok(landingPage.includes('\nCurated landing summary for the Python SDK.\n'))
    assert.match(landingPage, /^description: "Curated landing summary for the Python SDK\. \| Cloud"$/m)
    assert.match(landingPage, /^# Zilliz SDK \(Python\)$/m, 'h1 stays the generator title')

    const hubPage = fs.readFileSync(path.join(contentRoot, 'services/clusters.md'), 'utf8')
    assert.ok(hubPage.includes('\nCurated cluster hub summary.\n'))
    assert.match(hubPage, /^description: "Curated cluster hub summary\. \| Cloud"$/m)
    assert.match(hubPage, /^title: "clusters \| Cloud"$/m)
    assert.match(hubPage, /^sidebar_label: "clusters"$/m)
    assert.ok(hubPage.includes('Curated hub intro prose before the client fence.\n\n## Client\\{#client}'))

    const methodPage = fs.readFileSync(path.join(contentRoot, 'services/notebooks/clone.md'), 'utf8')
    assert.ok(methodPage.includes('\nCurated clone summary.\n'))
    assert.ok(methodPage.includes('Curated clone docstring body explaining folder behaviour.'))
    assert.ok(!methodPage.includes("Omit ``folder_id``"), 'curated docstring replaces the rendered mechanical body')
    assert.match(methodPage, /^title: "clone\(\) \| Cloud"$/m, 'method title is a name, not curated prose')
    assert.match(methodPage, /^sidebar_label: "clone\(\)"$/m)
    assert.match(methodPage, /^# clone\(\)$/m)
    assert.match(methodPage, /```python\nclone\(\n    notebook_id: str,\n    name: str,/)
    assert.ok(methodPage.includes('from zilliz_sdk import ZillizCloudClient'), 'example stays the fragment code asset')
    const methodFragment = JSON.parse(fs.readFileSync(path.join(root, 'services/notebooks/clone.json'), 'utf8'))
    assert.equal(methodFragment.docstring, docstringMethod.docstring, 'mechanical fragment docstring is never rewritten')

    const paramPage = fs.readFileSync(path.join(contentRoot, 'services/clusters/list_clusters.md'), 'utf8')
    assert.match(paramPage, /- \*\*page_size\*\* \(\*int \| None\*\) -\n\n\s+Curated page_size description\./)
    assert.ok(!paramPage.includes('Number of items to return per page.'), 'curated param description replaces the rendered fragment description')
    assert.match(paramPage, /\*\*RESTFUL API:\*\* Same operation in the RESTful API reference: \[RESTful API\]\(\/reference\/restful\) — `GET \/v2\/clusters`/)
    assert.ok(paramPage.includes('**TRANSPORT PARAMETERS:**'))
    assert.ok(paramPage.includes(fs.readFileSync(path.join(root, 'fragments/transport-parameters.md'), 'utf8').trim()), 'shared transport fragment stays single-sourced in markdown')
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('zh-CN pages stay byte-identical when a reviewed English overlay is present', () => {
  const root = copyMeta()
  try {
    const {pages} = loadPages(root)
    const landing = pages.find(page => page.kind === 'landing')
    const hub = pages.find(page => page.kind === 'service')
    const method = pages.find(page => page.kind === 'method' && typeof page.docstring === 'string')
    const outBefore = path.join(root, 'out-before')
    const before = generateWith(root, outBefore, ['zh-CN'])
    writeEnglishOverlay(root, {
      schemaVersion: '1.0',
      locale: 'en',
      summaries: {[landing.slug]: {text: 'Curated English landing summary.', sourceHash: sha256Text(landing.summary), provenance: 'reviewed'}},
      docstrings: {
        [`${method.mount}#${method.name}`]: {
          text: 'Curated English method body.',
          sourceDocstringSha256: docstringSourceSha256(method.docstring),
          provenance: 'reviewed',
        },
      },
      paramDescriptions: {},
    })
    const outAfter = path.join(root, 'out-after')
    const after = generateWith(root, outAfter, ['zh-CN'])
    for (const file of before.files) {
      const relative = path.relative(outBefore, file)
      assert.equal(fs.readFileSync(path.join(outAfter, relative), 'utf8'), fs.readFileSync(file, 'utf8'), `${relative} is unaffected`)
    }
    assert.equal(fs.readFileSync(after.sidebars['zh-CN'], 'utf8'), fs.readFileSync(before.sidebars['zh-CN'], 'utf8'))
    const methodPage = fs.readFileSync(path.join(outAfter, 'content/zh-CN/reference/cloud-sdk', method.file), 'utf8')
    assert.ok(!methodPage.includes('Curated English method body.'), 'P3b translation is not enabled in PR-1')
    assert.ok(hub && fs.existsSync(path.join(outAfter, 'content/zh-CN/reference/cloud-sdk', hub.file)))
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('an invalid reviewed English overlay fails generation closed', () => {
  const root = copyMeta()
  try {
    const {pages} = loadPages(root)
    const hub = pages.find(page => page.kind === 'service')
    const good = {text: 'Curated hub summary.', sourceHash: sha256Text(hub.summary), provenance: 'reviewed'}
    const out = path.join(root, 'out')
    writeEnglishOverlay(root, {schemaVersion: '1.0', locale: 'en', summaries: {[hub.slug]: {text: good.text, provenance: 'reviewed'}}})
    assert.throws(() => generateWith(root, out, ['en']), /CLOUD_SDK_EN_OVERLAY_SCHEMA_INVALID/)
    writeEnglishOverlay(root, {schemaVersion: '1.0', locale: 'en', summaries: {[hub.slug]: {...good, sourceHash: '0'.repeat(64)}}})
    assert.throws(() => generateWith(root, out, ['en']), /CLOUD_SDK_EN_OVERLAY_STALE/)
    writeEnglishOverlay(root, {schemaVersion: '1.0', locale: 'en', summaries: {[hub.slug]: {...good, text: 'Broken </Tabs> tag.'}}})
    assert.throws(() => generateWith(root, out, ['en']), /CLOUD_SDK_EN_OVERLAY_PROSE_INVALID/)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('a complete zh-CN overlay generates every page, sidebar and manifest', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-zh-complete-'))
  try {
    fs.cpSync(META_DIR, root, {recursive: true})
    const overlay = writeZhOverlay(root)
    const out = path.join(root, 'out')
    const result = generateReference({
      outputRoot: out,
      fragmentRoot: root,
      locales: ['zh-CN'],
      localeRoots: {'zh-CN': 'content/zh-CN/reference/cloud-sdk'},
      sidebarLocales: ['zh-CN'],
      toolingSha: TOOLING_SHA,
      generatedAt: GENERATED_AT,
    })
    assert.equal(result.files.length, PAGE_COUNT)
    const contentRoot = path.join(out, 'content/zh-CN/reference/cloud-sdk')
    assert.ok(fs.existsSync(path.join(contentRoot, 'index.md')))
    assert.ok(fs.existsSync(path.join(contentRoot, 'services/clusters.md')))
    assert.ok(fs.existsSync(path.join(out, 'generated/zh-CN/sidebars/cloud-sdk.sidebar.js')))
    assert.ok(fs.existsSync(path.join(out, 'generated/zh-CN/manifests/cloud-sdk-derivation.json')))
    const landing = fs.readFileSync(path.join(contentRoot, 'index.md'), 'utf8')
    assert.match(landing, /中文摘要 0/)
    assert.ok(overlay.pages.some(page => page.slug === '/cloud-sdk'))
    const method = fs.readFileSync(path.join(contentRoot, 'services/acl/add_acl_group_role.md'), 'utf8')
    assert.match(method, /\[RESTful API\]\(\/reference\/restful\)/)
    assert.doesNotMatch(method, /\/zh-CN\/reference\/restful/)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

// ---------------------------------------------------------------------------
// PR-7 P3b full-scope generation (both locales, reviewed-English-only source,
// fail-closed completeness, invariant fields untouched).

const {
  buildReviewedEnglishOverlay,
  writeFullTranslations,
  writeJson,
  writeReviewedEnglishOverlay,
} = require('./upstream/fixtures/minimalSdkP3bFixture')
const {translationProvenancePath, translationsPath} = require('./cloudSdkFragments')

function generateP3bWith(root, outputRoot, locales = ['en', 'zh-CN', 'ja-JP'], translationScope = 'full') {
  // No localeRoots override: the generator's built-in locale roots map en and
  // zh-CN under content/ and ja-JP under the Docusaurus i18n reference tree.
  return generateReference({
    locales,
    outputRoot,
    fragmentRoot: root,
    sidebarLocales: locales,
    translationScope,
    toolingSha: TOOLING_SHA,
    generatedAt: GENERATED_AT,
  })
}

test('P3b full generation fails closed when reviewed English, provenance or translations are missing or stale', () => {
  const root = copyMeta()
  try {
    const {pages} = loadPages(root)
    const out = path.join(root, 'out')
    // Legacy summary-only overlay is not enough when P3b is enabled.
    assert.throws(
      () => generateP3bWith(root, out, ['zh-CN']),
      /CLOUD_SDK_TRANSLATION_INCOMPLETE: zh-CN:.*pending-english-review/,
    )

    // Missing curated English entry (seed fallback) is pending-english-review.
    const hubSlug = '/cloud-sdk/services/clusters'
    const {
      buildFullTranslations,
    } = require('./upstream/fixtures/minimalSdkP3bFixture')
    writeEnglishOverlay(root, buildReviewedEnglishOverlay(pages, {
      includeSingleLineDocstrings: false,
      omitKeys: [`summary:${hubSlug}`, 'param:clusters#list_clusters#page_size'],
    }))
    const partial = buildFullTranslations(root, {locale: 'zh-CN'})
    writeJson(translationsPath(root, 'zh-CN'), partial.overlay)
    writeJson(translationProvenancePath(root, 'zh-CN'), partial.provenance)
    assert.throws(
      () => generateP3bWith(root, out, ['zh-CN']),
      /CLOUD_SDK_TRANSLATION_INCOMPLETE: zh-CN:.*summary:.*pending-english-review/,
    )
    // Missing ja-JP overlay file fails closed rather than crashing.
    const completeEnglish = buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: false})
    completeEnglish.paramDescriptions['clusters#list_clusters'].page_size.text = 'Number of `page_size` items to return.'
    writeEnglishOverlay(root, completeEnglish)
    writeFullTranslations(root, {locale: 'zh-CN'})
    assert.throws(
      () => generateP3bWith(root, out, ['ja-JP']),
      /CLOUD_SDK_TRANSLATION_MISSING: ja-JP/,
    )

    // Complete reviewed English + translations, then corrupt provenance/translation.
    assert.doesNotThrow(() => generateP3bWith(root, path.join(root, 'out-ok'), ['zh-CN']))
    const provenanceFile = translationProvenancePath(root, 'zh-CN')
    const provenance = JSON.parse(fs.readFileSync(provenanceFile, 'utf8'))
    const savedProvenance = JSON.stringify(provenance, null, 2)
    delete provenance.entries['summary:/cloud-sdk']
    fs.writeFileSync(provenanceFile, `${JSON.stringify(provenance, null, 2)}\n`)
    assert.throws(
      () => generateP3bWith(root, path.join(root, 'out-prov'), ['zh-CN']),
      /CLOUD_SDK_TRANSLATION_INCOMPLETE: zh-CN:.*pending-unreviewed/,
    )
    const stale = JSON.parse(savedProvenance)
    stale.entries['summary:/cloud-sdk'].sourceHash = '0'.repeat(64)
    fs.writeFileSync(provenanceFile, `${JSON.stringify(stale, null, 2)}\n`)
    assert.throws(
      () => generateP3bWith(root, path.join(root, 'out-stale'), ['zh-CN']),
      /CLOUD_SDK_TRANSLATION_INCOMPLETE: zh-CN:.*changed/,
    )
    fs.writeFileSync(provenanceFile, `${savedProvenance}\n`)
    const overlayFile = translationsPath(root, 'zh-CN')
    const overlay = JSON.parse(fs.readFileSync(overlayFile, 'utf8'))
    const savedOverlay = JSON.stringify(overlay, null, 2)
    overlay.summaries['/cloud-sdk'] = 'Raw <Tabs>JSX</Tabs> is not safe.'
    fs.writeFileSync(overlayFile, `${JSON.stringify(overlay, null, 2)}\n`)
    assert.throws(
      () => generateP3bWith(root, path.join(root, 'out-invalid'), ['zh-CN']),
      /CLOUD_SDK_TRANSLATION_INCOMPLETE: zh-CN:.*invalid-translation/,
    )
    const broken = JSON.parse(savedOverlay)
    broken.paramDescriptions['clusters#list_clusters'].page_size = '没有代码 token 的描述'
    fs.writeFileSync(overlayFile, `${JSON.stringify(broken, null, 2)}\n`)
    assert.throws(
      () => generateP3bWith(root, path.join(root, 'out-token'), ['zh-CN']),
      /CLOUD_SDK_TRANSLATION_INCOMPLETE: zh-CN:.*invalid-translation/,
    )
    fs.writeFileSync(overlayFile, `${savedOverlay}\n`)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('P3b full generation renders localized prose for zh-CN and ja-JP while titles, labels, examples and signatures stay invariant', () => {
  const root = copyMeta()
  try {
    const {pages} = loadPages(root)
    writeEnglishOverlay(root, buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: true}))
    const zh = writeFullTranslations(root, {locale: 'zh-CN', translate: text => `【中文】${text}`})
    const ja = writeFullTranslations(root, {locale: 'ja-JP', translate: text => `【日本語】${text}`})
    const out = path.join(root, 'out')
    const result = generateP3bWith(root, out, ['en', 'zh-CN', 'ja-JP'])

    const zhMethod = fs.readFileSync(path.join(out, 'content/zh-CN/reference/cloud-sdk/services/notebooks/clone.md'), 'utf8')
    assert.ok(zhMethod.includes('【中文】'))
    assert.ok(zhMethod.includes(zh.overlay.docstrings['notebooks#clone']))
    assert.ok(zhMethod.includes(zh.overlay.paramDescriptions['notebooks#clone'].notebook_id))
    assert.ok(zhMethod.includes(zh.overlay.transportParameters))
    assert.match(zhMethod, /^title: "clone\(\) \| Cloud"$/m)
    assert.match(zhMethod, /^sidebar_label: "clone\(\)"$/m)
    assert.match(zhMethod, /^# clone\(\)$/m)
    assert.match(zhMethod, /```python\nclone\(\n    notebook_id: str,\n    name: str,/)
    assert.ok(zhMethod.includes('from zilliz_sdk import ZillizCloudClient'), 'example code stays invariant')
    assert.ok(!zhMethod.includes('【中文】from zilliz_sdk'), 'examples are never translated')

    const jaRoot = 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cloud-sdk'
    const jaMethod = fs.readFileSync(path.join(out, jaRoot, 'services/notebooks/clone.md'), 'utf8')
    assert.ok(jaMethod.includes('【日本語】'))
    assert.ok(jaMethod.includes(ja.overlay.docstrings['notebooks#clone']))
    assert.ok(jaMethod.includes(ja.overlay.paramDescriptions['notebooks#clone'].notebook_id))
    assert.ok(jaMethod.includes(ja.overlay.transportParameters))
    assert.match(jaMethod, /^title: "clone\(\) \| Cloud"$/m)
    assert.match(jaMethod, /^# clone\(\)$/m)
    assert.match(jaMethod, /^sidebar_label: "clone\(\)"$/m)
    // H.16: static section labels are not translated; ja-JP falls back to en.
    assert.ok(jaMethod.includes('**PARAMETERS:**'))
    assert.ok(jaMethod.includes('**TRANSPORT PARAMETERS:**'))
    assert.ok(jaMethod.includes('from zilliz_sdk import ZillizCloudClient'))

    const zhHub = fs.readFileSync(path.join(out, 'content/zh-CN/reference/cloud-sdk/services/clusters.md'), 'utf8')
    assert.ok(zhHub.includes(zh.overlay.docstrings.clusters))
    assert.match(zhHub, /^title: "clusters \| Cloud"$/m)
    assert.match(zhHub, /^sidebar_label: "clusters"$/m)
    assert.match(zhHub, /^# clusters$/m)
    const jaHub = fs.readFileSync(path.join(out, jaRoot, 'services/clusters.md'), 'utf8')
    assert.ok(jaHub.includes(ja.overlay.docstrings.clusters))
    const zhLanding = fs.readFileSync(path.join(out, 'content/zh-CN/reference/cloud-sdk/index.md'), 'utf8')
    assert.ok(zhLanding.includes(zh.overlay.summaries['/cloud-sdk']))
    assert.ok(zhLanding.includes('pip install zilliz-sdk'), 'landing install commands stay invariant')
    assert.ok(fs.existsSync(path.join(out, 'generated/ja-JP/manifests/cloud-sdk-derivation.json')))
    assert.ok(fs.existsSync(path.join(out, 'generated/ja-JP/sidebars/cloud-sdk.sidebar.js')))
    assert.equal(result.files.length, pages.length * 3)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('P3b full generation rejects orphan translation overlay keys fail-closed', () => {
  const root = copyMeta()
  try {
    const {pages} = loadPages(root)
    writeEnglishOverlay(root, buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: false}))
    writeFullTranslations(root, {locale: 'zh-CN'})
    const file = translationsPath(root, 'zh-CN')
    const overlay = JSON.parse(fs.readFileSync(file, 'utf8'))
    overlay.docstrings['clusters#list_clusters'] = '孤立译文'
    fs.writeFileSync(file, `${JSON.stringify(overlay, null, 2)}\n`)
    assert.throws(
      () => generateP3bWith(root, path.join(root, 'out'), ['zh-CN']),
      /CLOUD_SDK_TRANSLATION_UNKNOWN_KEY: zh-CN: docstring:clusters#list_clusters/,
    )
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

// ---------------------------------------------------------------------------
// PR-8 P3b pilot scope: the generator completeness gate and the render-time
// resolver share the translation stage's deterministic pilot filter, so a
// pilot-authorized build is fail-closed inside its declared subset while
// out-of-scope fields keep their already-published localized bytes (or fall
// back to English when no translation exists yet).

function generatePilotWith(root, outputRoot, locales, translationPilot) {
  return generateReference({
    locales,
    outputRoot,
    fragmentRoot: root,
    sidebarLocales: locales,
    translationScope: 'full',
    ...(translationPilot !== undefined ? {translationPilot} : {}),
    toolingSha: TOOLING_SHA,
    generatedAt: GENERATED_AT,
  })
}

test('P3b pilot sections gate requires exactly the declared subset and renders it localized', () => {
  const root = copyMeta()
  try {
    const {pages} = loadPages(root)
    writeReviewedEnglishOverlay(root, buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: true}))
    // Only the transport section is declared in scope; zh-CN keeps its
    // committed summaries and gains the localized transport prose, while no
    // docstring/param translation is required.
    writeJson(translationsPath(root, 'zh-CN'), {
      locale: 'zh-CN',
      summaries: Object.fromEntries(loadPages(root).pages.map(page => [page.slug, `中文摘要 ${page.slug}`])),
      transportParameters: `中文：${loadTransportParametersFragment(root)}`,
    })
    writeJson(translationProvenancePath(root, 'zh-CN'), {
      schemaVersion: '1.0',
      locale: 'zh-CN',
      entries: {
        transportParameters: {
          sourceHash: sha256Text(loadTransportParametersFragment(root)),
          provenance: 'translated',
          sourceKind: 'reviewed_english',
          section: 'transportParameters',
          key: 'transportParameters',
        },
      },
    })
    const out = path.join(root, 'out')
    const result = generatePilotWith(root, out, ['zh-CN'], {sections: ['transportParameters']})
    assert.equal(result.files.length, PAGE_COUNT)
    const method = fs.readFileSync(path.join(out, 'content/zh-CN/reference/cloud-sdk/services/clusters/list_clusters.md'), 'utf8')
    assert.match(method, /中文：/, 'the in-scope transport section renders localized')
    assert.match(method, /中文摘要 \/cloud-sdk\/services\/clusters\/list_clusters/, 'the committed zh summary keeps rendering (pilot never regresses published bytes)')
    assert.match(method, /Reviewed English description for clusters#list_clusters page_size/, 'out-of-scope params fall back to their reviewed English source bytes, never a partial translation')
    assert.doesNotMatch(method, /中文Reviewed English description for clusters/, 'out-of-scope params are not partially translated')
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('P3b pilot gate fails closed when an in-scope key lacks its translation or provenance binding', () => {
  const root = copyMeta()
  try {
    const {pages} = loadPages(root)
    writeReviewedEnglishOverlay(root, buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: true}))
    writeJson(translationsPath(root, 'zh-CN'), {
      locale: 'zh-CN',
      summaries: Object.fromEntries(loadPages(root).pages.map(page => [page.slug, `中文摘要 ${page.slug}`])),
      transportParameters: `中文：${loadTransportParametersFragment(root)}`,
    })
    // No provenance at all: the in-scope transport key is pending-unreviewed.
    assert.throws(
      () => generatePilotWith(root, path.join(root, 'out'), ['zh-CN'], {sections: ['transportParameters']}),
      /CLOUD_SDK_TRANSLATION_INCOMPLETE: zh-CN: transportParameters/,
    )
    // The same tree still fails closed without the pilot (full universe),
    // naming the out-of-scope fields first — the pilot genuinely narrows the
    // gate instead of silently passing a partial overlay.
    assert.throws(
      () => generatePilotWith(root, path.join(root, 'out'), ['zh-CN']),
      /CLOUD_SDK_TRANSLATION_INCOMPLETE: zh-CN: summary:\/cloud-sdk \(pending-unreviewed: missing-provenance\)/,
    )
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('P3b pilot page subset requires only those pages and renders uncovered pages in English fallback', () => {
  const root = copyMeta()
  try {
    const {pages} = loadPages(root)
    writeReviewedEnglishOverlay(root, buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: true}))
    const alerts = '/cloud-sdk/services/alerts'
    const fields = {}
    const collected = require('./cloudSdkTranslationContract').collectCloudSdkP3bFields({fragmentRoot: root, pages})
    for (const field of collected.fields.filter(entry => entry.sourceStatus === 'reviewed')) {
      const pageSlug = field.pageSlug ?? ''
      if (pageSlug !== alerts && pageSlug !== '/cloud-sdk/services/alerts/create_alert_rule' && pageSlug !== '/cloud-sdk/services/alerts/list_alert_rules') continue
      if (field.section === 'summaries') fields[`${field.key}`] = `中文${field.sourceText}`
      else if (field.section === 'transportParameters') continue
      else if (field.section === 'docstrings') fields[`${field.key}`] = `中文${field.sourceText}`
      else fields[`${field.key}`] = `中文${field.sourceText}`
    }
    // Seed from the committed zh overlay (the real backfill flow preserves
    // out-of-scope entries; nothing rewrites them), then add the alerts-page
    // translations the pilot authorized.
    const committedZh = JSON.parse(fs.readFileSync(translationsPath(root, 'zh-CN'), 'utf8'))
    const overlay = {locale: 'zh-CN', summaries: {...committedZh.summaries}}
    const provenance = {schemaVersion: '1.0', locale: 'zh-CN', entries: {}}
    for (const page of pages) {
      provenance.entries[`summary:${page.slug}`] = {
        sourceHash: collected.fields.find(entry => entry.key === `summary:${page.slug}`).sourceHash,
        provenance: 'translated',
        sourceKind: 'reviewed_english',
        section: 'summaries',
        key: page.slug,
      }
    }
    for (const [key, value] of Object.entries(fields)) {
      const section = require('./cloudSdkTranslationContract').sectionForCanonicalKey(key)
      if (section === 'summaries') overlay.summaries[key.slice('summary:'.length)] = value
      else if (section === 'docstrings') {
        overlay.docstrings = overlay.docstrings ?? {}
        overlay.docstrings[key.slice('docstring:'.length)] = value
      } else if (section === 'paramDescriptions') {
        const rest = key.slice('param:'.length)
        const sep = rest.lastIndexOf('#')
        overlay.paramDescriptions = overlay.paramDescriptions ?? {}
        overlay.paramDescriptions[rest.slice(0, sep)] = overlay.paramDescriptions[rest.slice(0, sep)] ?? {}
        overlay.paramDescriptions[rest.slice(0, sep)][rest.slice(sep + 1)] = value
      }
      provenance.entries[key] = {
        sourceHash: collected.fields.find(entry => entry.key === key).sourceHash,
        provenance: 'translated',
        sourceKind: 'reviewed_english',
        section,
        key,
      }
    }
    // The shared transport prose is in every pilot universe (the sections
    // allowlist governs it), so the fixture translates it too.
    overlay.transportParameters = `中文：${loadTransportParametersFragment(root)}`
    provenance.entries.transportParameters = {
      sourceHash: collected.fields.find(entry => entry.key === 'transportParameters').sourceHash,
      provenance: 'translated',
      sourceKind: 'reviewed_english',
      section: 'transportParameters',
      key: 'transportParameters',
    }
    writeJson(translationsPath(root, 'zh-CN'), overlay)
    writeJson(translationProvenancePath(root, 'zh-CN'), provenance)
    const out = path.join(root, 'out')
    const result = generatePilotWith(root, out, ['zh-CN'], {pageSlugs: ['/cloud-sdk/services/alerts']})
    assert.equal(result.files.length, PAGE_COUNT, 'every page still generates; the pilot only narrows the required subset')
    const covered = fs.readFileSync(path.join(out, 'content/zh-CN/reference/cloud-sdk/services/alerts/create_alert_rule.md'), 'utf8')
    assert.match(covered, /中文Reviewed English description for alerts#create_alert_rule rule_name/, 'the covered page renders its localized params')
    const uncovered = fs.readFileSync(path.join(out, 'content/zh-CN/reference/cloud-sdk/services/clusters/list_clusters.md'), 'utf8')
    assert.match(uncovered, /中文摘要 /, 'committed summaries keep rendering outside the pilot')
    assert.doesNotMatch(uncovered, /中文Reviewed English description for clusters/, 'uncovered params render their English source, not a partial translation')
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})
