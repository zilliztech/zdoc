'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {generateReference, mdxSafeText, renderSignature, renderSidebar, SECTION_LABELS} = require('./cloudSdkGen')

const META_DIR = path.join(__dirname, 'meta')
// Derived from the committed skeleton, not pinned: the refresh workflow runs
// this suite against an installed tree, so a release that adds or removes a
// client, a method or a page would fail a stale literal (see
// cloudSdkParity.test.mjs).
const SKELETON = JSON.parse(fs.readFileSync(path.join(META_DIR, 'upstream', 'cloud-sdk-upstream-skeleton.json'), 'utf8'))
const SERVICE_COUNT = SKELETON.services.length
const METHOD_COUNT = SKELETON.services.reduce((sum, service) => sum + service.methods.length, 0)
const PAGE_COUNT = 1 + SERVICE_COUNT + METHOD_COUNT
const TOOLING_SHA = '0'.repeat(40)
const GENERATED_AT = '2026-12-16T00:00:00.000Z'

function generateInto() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-gen-'))
  const result = generateReference({outputRoot: root, toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT})
  return {root, result}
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
  assert.match(page, /\[`list_clusters\(\)`\]\(\.\/list_clusters\)/)
  // Hub pages keep the template's H1 and summary; method pages do not
  // (pymilvus anatomy: the front-matter title is the page heading).
  assert.match(page, /^# clusters$/m)
})

test('method pages follow the pymilvus anatomy: front-matter title, one parameter per line', () => {
  const {root} = generateInto()
  const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/services/clusters/list_clusters.md'), 'utf8')
  assert.match(page, /^title: "list_clusters\(\) \| Cloud"$/m)
  assert.match(page, /^slug: \/cloud-sdk\/services\/clusters\/list_clusters$/m)
  assert.match(page, /^sidebar_label: "list_clusters\(\)"$/m)
  assert.match(page, /^channel: next$/m)
  // No body H1 on method pages: the front-matter title is the heading.
  assert.doesNotMatch(page, /^# /m)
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

test('required parameters carry the [REQUIRED] marker', () => {
  const {root} = generateInto()
  const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/services/notebooks/clone.md'), 'utf8')
  assert.match(page, /- \*\*notebook_id\*\* \(\*str\*\) -\n\n    \*\*\[REQUIRED\]\*\*/)
})

test('method pages render the REST cross-reference and the pagination line', () => {
  const {root} = generateInto()
  const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/services/clusters/list_clusters.md'), 'utf8')
  assert.match(page, /\*\*RESTFUL API:\*\* Same operation in the RESTful API reference: \[RESTful API\]\(\/reference\/restful\) — `GET \/v2\/clusters`/)
  assert.match(page, /\*\*PAGINATION:\*\* Paged with mode `page_number`/)
})

test('multi-line docstrings render their body as intro prose', () => {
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
    assert.match(billingHub, new RegExp(`\\[\`${child}\`\\]\\(\\./${child}\\)`))
  }
})

test('the landing page renders install, construction and the extras note', () => {
  const {root} = generateInto()
  const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/index.md'), 'utf8')
  assert.match(page, /pip install zilliz-sdk/)
  assert.match(page, /from zilliz_sdk import ZillizCloudClient/)
  assert.match(page, /## Extras-gated clients/)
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
  assert.ok(global.items.length >= 10)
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
  assert.throws(() => renderSidebar({landing: {}, categories: []}, [], 'ja-JP'), /CLOUD_SDK_GEN_SIDEBAR_LOCALE/)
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
    for (const key of ['client', 'methods', 'requestSyntax', 'parameters', 'returnType', 'install', 'extras', 'planeLabels']) {
      assert.ok(SECTION_LABELS[locale][key], `${locale}.${key}`)
    }
  }
})
