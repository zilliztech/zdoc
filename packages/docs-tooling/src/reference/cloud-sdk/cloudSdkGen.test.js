'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {generateReference, mdxSafeText, renderSidebar, SECTION_LABELS} = require('./cloudSdkGen')

const META_DIR = path.join(__dirname, 'meta')
// Derived from the committed skeleton, not pinned: the refresh workflow runs
// this suite against an installed tree, so a release that adds or removes a
// page would fail a stale literal (see cloudSdkParity.test.mjs).
const SKELETON = JSON.parse(fs.readFileSync(path.join(META_DIR, 'upstream', 'cloud-sdk-upstream-skeleton.json'), 'utf8'))
const PAGE_COUNT = SKELETON.services.filter(service => service.root).length + 1
const TOOLING_SHA = '0'.repeat(40)
const GENERATED_AT = '2026-12-16T00:00:00.000Z'

function generateInto() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-gen-'))
  const result = generateReference({outputRoot: root, toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT})
  return {root, result}
}

test('generates the landing plus every service page for en', () => {
  const {root, result} = generateInto()
  assert.equal(result.files.length, PAGE_COUNT)
  const contentRoot = path.join(root, 'content/en/reference/cloud-sdk')
  assert.ok(fs.existsSync(path.join(contentRoot, 'index.md')))
  assert.ok(fs.existsSync(path.join(contentRoot, 'services/clusters.md')))
  assert.ok(fs.existsSync(path.join(contentRoot, 'services/notebooks.md')))
  assert.ok(fs.existsSync(path.join(contentRoot, 'services/milvus.md')))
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

test('service pages carry the NEXT gate and the verbatim-label sidebar class', () => {
  const {root} = generateInto()
  const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/services/clusters.md'), 'utf8')
  assert.match(page, /^title: "clusters \| Cloud"$/m)
  assert.match(page, /^slug: \/cloud-sdk\/services\/clusters$/m)
  assert.match(page, /^channel: next$/m)
  assert.match(page, /^sidebar_class_name: verbatim-label$/m)
  assert.match(page, /^displayed_sidebar: cloudSdkSidebar$/m)
  assert.match(page, /^beta: true$/m)
  // Heading anchors are MDX-escaped (backslash before the brace) so the
  // renderer never parses them as JSX expressions. Multi-section pages put
  // methods under a section heading (####); single-section pages use ###.
  assert.ok(page.includes('## Client\\{#client}'), 'client anchor')
  assert.ok(page.includes('#### `list_clusters`\\{#clusters-list_clusters}'), 'method anchor')
})

test('method sections render the REST cross-reference and iter pairing', () => {
  const {root} = generateInto()
  const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/services/clusters.md'), 'utf8')
  assert.match(page, /Same operation in the RESTful API reference: \[RESTful API\]\(\/reference\/restful\) — `GET \/v2\/clusters`/)
  assert.match(page, /\[\`iter_clusters\`\]\(#clusters-iter_clusters\)/)
  assert.match(page, /Paged with mode `page_number`/)
})

test('parameter tables escape pipes inside annotations', () => {
  const {root} = generateInto()
  const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/services/clusters.md'), 'utf8')
  assert.match(page, /`int \\| None`/)
  // A broken table row would contain an unescaped annotation pipe.
  assert.doesNotMatch(page, /\| int \| None \|/)
})

test('a nested sub-client renders as a section of its parent page', () => {
  const {root} = generateInto()
  // Follow the committed tree: the section headings come from whatever
  // nested sub-clients the committed billing fragment actually has, so a
  // release that removes one does not fail this file.
  const billing = JSON.parse(fs.readFileSync(path.join(META_DIR, 'services/billing.json'), 'utf8'))
  const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/services/billing.md'), 'utf8')
  assert.ok(billing.sections.length > 1, 'the committed billing fragment has nested sub-clients to render')
  for (const section of billing.sections) {
    assert.match(page, new RegExp(`### \`${section.mount}\` — \`${section.clientClass}\``))
  }
})

test('the landing page renders install, construction and the extras note', () => {
  const {root} = generateInto()
  const page = fs.readFileSync(path.join(root, 'content/en/reference/cloud-sdk/index.md'), 'utf8')
  assert.match(page, /pip install zilliz-sdk/)
  assert.match(page, /from zilliz_sdk import ZillizCloudClient/)
  assert.match(page, /## Extras-gated clients/)
})

test('the sidebar lists the landing plus three plane categories with explicit keys', () => {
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
  for (const item of global.items) {
    assert.match(item.key, /^doc:cloud-sdk\/services\//)
    assert.equal(item.customProps.channel, 'next')
  }
})

test('renderSidebar rejects unknown locales', () => {
  assert.throws(() => renderSidebar({landing: {}, categories: []}, [], 'ja-JP'), /CLOUD_SDK_GEN_SIDEBAR_LOCALE/)
})

test('mdxSafeText escapes bare braces and preserves code spans', () => {
  assert.equal(mdxSafeText('a {b} c'), 'a \\{b\\} c')
  assert.equal(mdxSafeText('use `{code}` here'), 'use `{code}` here')
  assert.equal(mdxSafeText('multi\n`line\nspan`'), 'multi\n\n```text\nline\nspan\n```')
})

test('section labels exist for both locales even though P0 generates en only', () => {
  for (const locale of ['en', 'zh-CN']) {
    for (const key of ['client', 'methods', 'install', 'extras', 'planeLabels']) {
      assert.ok(SECTION_LABELS[locale][key], `${locale}.${key}`)
    }
  }
})
