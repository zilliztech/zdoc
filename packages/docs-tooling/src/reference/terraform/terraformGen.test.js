'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {formatAttributeType, generateReference, renderAttributeRows, renderPage, renderSidebar, titleFor, MARKER_LABELS, SECTION_LABELS, TYPE_LABELS} = require('./terraformGen')
const {loadCategories, loadPages} = require('./terraformFragments')

const META_DIR = path.join(__dirname, 'meta')
const TOOLING_SHA = '0'.repeat(40)
const GENERATED_AT = '2026-12-10T00:00:00.000Z'

function tempRoot() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'terraform-gen-'))
}

test('generates one page per committed fragment and the English sidebar', () => {
  const root = tempRoot()
  const result = generateReference({
    outputRoot: root,
    locales: ['en'],
    sidebarLocales: ['en'],
    toolingSha: TOOLING_SHA,
    generatedAt: GENERATED_AT,
    writeManifests: false,
  })
  assert.equal(result.files.length, loadPages(META_DIR).pages.length)
  assert.deepEqual(Object.keys(result.sidebars), ['en'])
  assert.deepEqual(Object.keys(result.manifests), [])
  assert.ok(fs.existsSync(path.join(root, 'content/en/reference/terraform/index.md')))
  assert.ok(fs.existsSync(path.join(root, 'content/en/reference/terraform/resources/zillizcloud_cluster.md')))
  assert.ok(fs.existsSync(path.join(root, 'content/en/reference/terraform/data-sources/zillizcloud_clusters.md')))
  assert.ok(fs.existsSync(path.join(root, 'generated/en/sidebars/terraform.sidebar.js')))
  assert.ok(!fs.existsSync(path.join(root, 'content/zh-CN/reference/terraform')))
})

test('is deterministic for the same fragments and timestamp', () => {
  const first = tempRoot()
  const second = tempRoot()
  for (const root of [first, second]) {
    generateReference({outputRoot: root, locales: ['en'], sidebarLocales: ['en'], toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, writeManifests: false})
  }
  const walk = root => {
    const files = []
    const visit = directory => {
      for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
        const full = path.join(directory, entry.name)
        if (entry.isDirectory()) visit(full)
        else files.push(path.relative(root, full))
      }
    }
    visit(root)
    return files.sort()
  }
  const files = walk(first)
  assert.deepEqual(files, walk(second))
  for (const file of files) {
    assert.equal(fs.readFileSync(path.join(first, file), 'utf8'), fs.readFileSync(path.join(second, file), 'utf8'), file)
  }
})

test('provider page carries the landing contract and optional schema', () => {
  const root = tempRoot()
  generateReference({outputRoot: root, locales: ['en'], sidebarLocales: [], toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, writeManifests: false})
  const page = fs.readFileSync(path.join(root, 'content/en/reference/terraform/index.md'), 'utf8')
  assert.match(page, /^---\ntitle: "zillizcloud Provider \| Cloud"\nslug: \/terraform\n/)
  assert.match(page, /sidebar_label: "zillizcloud"\n/)
  // Provider identifiers must render verbatim in the sidebar: the global
  // capitalize rules turn `zillizcloud` into `Zillizcloud` without this opt-out.
  assert.match(page, /sidebar_class_name: verbatim-label\n/)
  assert.match(page, /added_since: false\n/)
  // Every page is staged on the NEXT release channel until the promote PR
  // deletes the fragments' `nextChannel` field (terraformGen.next-channel.test.js).
  assert.match(page, /channel: next\n/)
  assert.match(page, /sidebar_custom_props:\n  channel: next\n/)
  assert.match(page, /displayed_sidebar: terraformSidebar\n/)
  assert.match(page, /# zillizcloud Provider\n/)
  assert.match(page, /## Example Usage\\\{#example-usage\}/)
  assert.match(page, /## Schema\\\{#schema\}/)
  // The trailing backslash is a hard line break: without it Docusaurus renders
  // the description's first line back into the row as a soft-break space.
  assert.match(page, /- `api_key` \(String\)\\\n    Zilliz Cloud API Key/)
  // Optional is the unmarked default: no marker, no Sensitive/Deprecated tags.
  assert.doesNotMatch(page, /\*\*(Required|Read-only)\*\*/)
  assert.doesNotMatch(page, /Sensitive/)
})

test('resource page renders example, indented schema tree and import sections', () => {
  const root = tempRoot()
  generateReference({outputRoot: root, locales: ['en'], sidebarLocales: [], toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, writeManifests: false})
  const page = fs.readFileSync(path.join(root, 'content/en/reference/terraform/resources/zillizcloud_cluster.md'), 'utf8')
  assert.match(page, /```terraform\nterraform \{/)
  // Single merged list: Required / Read-only inline markers, children indented
  // one level (four spaces) under their parent, no Nested Schema sections.
  // Row = name + type + marker, closed by a hard break; the description is the
  // attribute's child node on its own rendered line; nested attributes indent
  // one level further.
  assert.match(page, /- `cluster_name` \(String\) \*\*Required\*\*\\\n    The name of the cluster to be created\. It is a string of no more than 32 characters\./)
  assert.match(page, /- `connect_address` \(String\) \*\*Read-only\*\*\\\n    The endpoint used to connect to the cluster\./)
  assert.match(page, /- `bucket_info` \(Attributes\)\\\n    Bucket information for the cluster\.[^\n]*\n    - `bucket_name` \(String\) \*\*Required\*\*\\\n        The name of the bucket to be used for the cluster\./)
  assert.match(page, /- `cu_settings` \(Attributes\)\\\n    Query CU \(computing unit\) scaling configuration[^\n]*\n    - `dynamic_scaling` \(Attributes\)\\\n        Dynamic scaling configuration[^\n]*\n        - `max` \(Number\)\\\n            Maximum number of query CUs/)
  assert.match(page, /- `timeouts` \(Block\)/)
  assert.doesNotMatch(page, /### (Required|Optional|Read-Only)/)
  assert.doesNotMatch(page, /Nested Schema for/)
  assert.doesNotMatch(page, /## Import/)
  const restore = fs.readFileSync(path.join(root, 'content/en/reference/terraform/resources/zillizcloud_cluster_restore.md'), 'utf8')
  assert.match(restore, /## Import\\\{#import\}/)
  assert.match(restore, /terraform import zillizcloud_cluster_restore\.from_backup/)
})

test('data sources without an upstream example omit the Example Usage section', () => {
  const root = tempRoot()
  generateReference({outputRoot: root, locales: ['en'], sidebarLocales: [], toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, writeManifests: false})
  const page = fs.readFileSync(path.join(root, 'content/en/reference/terraform/data-sources/zillizcloud_byoc_vpc_endpoint_service.md'), 'utf8')
  assert.doesNotMatch(page, /## Example Usage/)
  assert.match(page, /## Schema\\\{#schema\}/)
})

test('sidebar nests resources and data sources under localized categories', () => {
  const {pages} = loadPages(META_DIR)
  const categories = loadCategories()
  const sidebar = renderSidebar(categories, pages, 'en')
  const sandbox = {exports: {}}
  new Function('module', sidebar)(sandbox)
  const parsed = sandbox.exports
  assert.equal(parsed[0].id, 'terraform/index')
  assert.equal(parsed.length, 3)
  assert.equal(parsed[1].label, 'Resources')
  assert.equal(parsed[1].items.length, pages.filter(page => page.kind === 'resource').length)
  assert.equal(parsed[2].label, 'Data Sources')
  assert.equal(parsed[2].items.length, pages.filter(page => page.kind === 'data-source').length)
  assert.equal(parsed[1].items[0].id, 'terraform/resources/zillizcloud_alias')
  assert.equal(parsed[1].items[0].key, 'doc:terraform/resources/zillizcloud_alias')
  assert.equal(parsed[1].key, 'category:terraform/resources')
  // Resource and data source names collide for six pages; the explicit keys
  // keep Docusaurus translation keys unique while labels stay the type names.
  const keys = [...parsed[1].items, ...parsed[2].items].map(doc => doc.key)
  assert.equal(new Set(keys).size, keys.length)
  const zh = renderSidebar(categories, pages, 'zh-CN')
  assert.match(zh, /"资源"/)
  assert.match(zh, /"数据源"/)
})

test('renders a zh-CN page when the overlay supplies every string', () => {
  const page = loadPages(META_DIR).byName.get('resource:zillizcloud_cluster')
  const attributes = []
  const collect = list => {
    for (const attribute of list) {
      if (attribute.description) attributes.push([attribute.description, '译文'])
      if (attribute.attributes) collect(attribute.attributes)
      if (attribute.blocks) collect(attribute.blocks)
    }
  }
  collect([...(page.attributes ?? []), ...(page.blocks ?? [])])
  const translations = {
    summaries: {[page.slug]: '集群资源。'},
    descriptions: Object.fromEntries(attributes),
  }
  const text = renderPage(page, 'zh-CN', translations)
  assert.match(text, /^---\ntitle: "zillizcloud_cluster（资源） \| Cloud"/)
  assert.match(text, /# zillizcloud_cluster（资源）\n\n集群资源。/)
  assert.match(text, /## 示例\\\{#example-usage\}/)
  assert.match(text, /\*\*必填\*\*/)
  assert.match(text, /译文/)
})

test('zh-CN generation without an overlay fails closed', () => {
  // Copy the committed meta and strip the overlay: the fail-closed contract is
  // about the missing file, so the test keeps exercising it on real fragments.
  const stripped = path.join(os.tmpdir(), `terraform-gen-stripped-${process.pid}-${Date.now()}`)
  fs.cpSync(META_DIR, stripped, {recursive: true})
  fs.rmSync(path.join(stripped, 'i18n'), {recursive: true, force: true})
  const root = tempRoot()
  assert.throws(
    () => generateReference({
      fragmentRoot: stripped,
      outputRoot: root,
      locales: ['zh-CN'],
      localeRoots: {'zh-CN': 'content/zh-CN/reference/terraform'},
      sidebarLocales: [],
      toolingSha: TOOLING_SHA,
      generatedAt: GENERATED_AT,
      writeManifests: false,
    }),
    /TERRAFORM_TRANSLATION_MISSING: zh-CN/,
  )
})

test('ja-JP static labels are natural-language only and keep code/schema invariants', () => {
  // H13/H16: only the generator's section/type/marker dictionaries localize;
  // resource names, attribute paths, code blocks and required flags' invariants
  // stay untouched. `Schema` keeps its zh-CN precedent of staying unlocalized.
  assert.deepEqual(SECTION_LABELS['ja-JP'], {
    example: '使用例',
    schema: 'Schema',
    import: 'インポート',
    importIntro: '次の構文を使用してインポートできます：',
    provider: 'Provider',
    resource: 'リソース',
    dataSource: 'データソース',
  })
  assert.deepEqual(MARKER_LABELS['ja-JP'], {required: '必須', readOnly: '読み取り専用'})
  assert.equal(TYPE_LABELS['ja-JP'].string, '文字列')
  assert.equal(TYPE_LABELS['ja-JP'].list, 'リスト')
  assert.equal(formatAttributeType({type: 'list', elementType: 'string'}, 'ja-JP'), 'リスト of 文字列')
  // English and zh-CN dictionaries keep their committed bytes.
  assert.equal(SECTION_LABELS.en.example, 'Example Usage')
  assert.equal(SECTION_LABELS['zh-CN'].example, '示例')
  assert.equal(MARKER_LABELS['zh-CN'].required, '必填')
})

test('renders a ja-JP page with localized labels while names and code stay invariant', () => {
  const page = loadPages(META_DIR).byName.get('resource:zillizcloud_cluster')
  const attributes = []
  const collect = list => {
    for (const attribute of list) {
      if (attribute.description) attributes.push([attribute.description, '訳文'])
      if (attribute.attributes) collect(attribute.attributes)
      if (attribute.blocks) collect(attribute.blocks)
    }
  }
  collect([...(page.attributes ?? []), ...(page.blocks ?? [])])
  const translations = {
    locale: 'ja-JP',
    identityDescriptions: true,
    summaries: {[page.slug]: 'クラスタリソース。'},
    descriptions: {},
  }
  // Identity-keyed descriptions: bind every referenced identity to a ja value.
  const {descriptionIdentityKey, walkAttributes} = require('./terraformFragments')
  walkAttributes([...(page.attributes ?? []), ...(page.blocks ?? [])], (attribute, attributePath) => {
    if (attribute.description) {
      translations.descriptions[descriptionIdentityKey(page.slug, attributePath)] = '訳文'
    }
  })
  const text = renderPage(page, 'ja-JP', translations)
  assert.match(text, /^---\ntitle: "zillizcloud_cluster（リソース） \| Cloud"/)
  assert.match(text, /# zillizcloud_cluster（リソース）\n\nクラスタリソース。/)
  assert.match(text, /## 使用例\\\{#example-usage\}/)
  assert.match(text, /\*\*必須\*\*/)
  assert.match(text, /訳文/)
  // Resource name and example HCL stay verbatim.
  assert.match(text, /zillizcloud_cluster/)
  assert.match(text, /```terraform/)
})

test('ja-JP sidebar renders ja category labels from categories.json', () => {
  const {pages} = loadPages(META_DIR)
  const categories = loadCategories()
  const sidebar = renderSidebar(categories, pages, 'ja-JP')
  assert.match(sidebar, /"リソース"/)
  assert.match(sidebar, /"データソース"/)
})

test('ja-JP generation without an overlay fails closed with the missing locale', () => {
  const stripped = path.join(os.tmpdir(), `terraform-gen-ja-stripped-${process.pid}-${Date.now()}`)
  fs.cpSync(META_DIR, stripped, {recursive: true})
  fs.rmSync(path.join(stripped, 'i18n', 'ja-JP.json'), {force: true})
  const root = tempRoot()
  assert.throws(
    () => generateReference({
      fragmentRoot: stripped,
      outputRoot: root,
      locales: ['en', 'ja-JP'],
      sidebarLocales: [],
      toolingSha: TOOLING_SHA,
      generatedAt: GENERATED_AT,
      writeManifests: false,
    }),
    /TERRAFORM_TRANSLATION_MISSING: ja-JP/,
  )
})

test('ja-JP generation writes the Docusaurus i18n tree and a ja derivation manifest', () => {
  const ja = {
    locale: 'ja-JP',
    identityDescriptions: true,
    summaries: {},
    descriptions: {},
  }
  const {pages: allPages} = loadPages(META_DIR)
  const {descriptionIdentityKey, walkAttributes} = require('./terraformFragments')
  for (const page of allPages) {
    ja.summaries[page.slug] = '要約。'
    walkAttributes([...(page.attributes ?? []), ...(page.blocks ?? [])], (attribute, attributePath) => {
      if (attribute.description) {
        ja.descriptions[descriptionIdentityKey(page.slug, attributePath)] = '訳文'
      }
    })
  }
  const source = path.join(os.tmpdir(), `terraform-gen-ja-meta-${process.pid}-${Date.now()}`)
  fs.cpSync(META_DIR, source, {recursive: true})
  fs.writeFileSync(path.join(source, 'i18n', 'ja-JP.json'), `${JSON.stringify(ja, null, 2)}\n`)
  const root = tempRoot()
  const result = generateReference({
    fragmentRoot: source,
    outputRoot: root,
    locales: ['en', 'ja-JP'],
    sidebarLocales: ['en'],
    toolingSha: TOOLING_SHA,
    generatedAt: GENERATED_AT,
    writeManifests: true,
  })
  const jaPages = result.files.filter(file => file.includes('docusaurus-plugin-content-docs-reference'))
  assert.equal(jaPages.length, allPages.length, 'one ja page per fragment under the i18n tree')
  assert.ok(jaPages.every(file => file.includes('i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/terraform')))
  assert.ok(fs.existsSync(path.join(root, 'generated/ja-JP/manifests/terraform-derivation.json')))
  // No content/ja-JP tree is ever produced.
  assert.equal(result.files.some(file => file.includes('content/ja-JP')), false)
  // The en+zh committed default keeps its exact locale set.
  const committed = generateReference({
    outputRoot: tempRoot(),
    locales: ['en', 'zh-CN'],
    sidebarLocales: ['en', 'zh-CN'],
    toolingSha: TOOLING_SHA,
    generatedAt: GENERATED_AT,
    writeManifests: false,
  })
  assert.equal(committed.files.some(file => file.includes('ja-JP')), false)
})

test('formats primitive, nested and block types without extra markers', () => {
  assert.equal(formatAttributeType({type: 'string'}, 'en'), 'String')
  assert.equal(formatAttributeType({type: 'bool'}, 'en'), 'Boolean')
  assert.equal(formatAttributeType({type: 'map', elementType: {type: 'set', elementType: 'string'}}, 'en'), 'Map of Set of String')
  assert.equal(formatAttributeType({type: 'object', nesting: 'list'}, 'en'), 'Attributes List')
  assert.equal(formatAttributeType({type: 'object', nesting: 'single', block: true}, 'en'), 'Block')
  assert.equal(formatAttributeType({type: 'string'}, 'zh-CN'), '字符串')
})

test('marks Required and computed-only rows; Optional stays unmarked', () => {
  const {attributeMarker} = require('./terraformGen')
  assert.equal(attributeMarker({required: true}, 'en'), 'Required')
  assert.equal(attributeMarker({optional: true, computed: true}, 'en'), '')
  assert.equal(attributeMarker({computed: true}, 'en'), 'Read-only')
  assert.equal(attributeMarker({computed: true}, 'zh-CN'), '只读')
})

test('renderAttributeRows indents one level per nesting depth', () => {
  const tree = [{
    name: 'parent',
    type: 'object',
    nesting: 'single',
    description: 'Parent prose.',
    attributes: [
      {name: 'child', type: 'string', description: 'Child prose.\nSecond line.'},
      {name: 'deep', type: 'object', nesting: 'single', description: '', attributes: [{name: 'leaf', type: 'string', description: ''}]},
    ],
  }]
  const rows = renderAttributeRows(tree, 'en', null, 0)
  assert.equal(rows, [
    '- `parent` (Attributes)\\',
    '    Parent prose.',
    '    - `child` (String)\\',
    '        Child prose.',
    '        Second line.',
    '    - `deep` (Attributes)',
    '        - `leaf` (String)',
  ].join('\n'))
})

test('convertCalloutBlockquotes maps note blockquotes to admonitions', () => {
  const {convertCalloutBlockquotes} = require('./terraformGen')
  assert.equal(
    convertCalloutBlockquotes('Prose intro.\n\n> **Note:** The address must include the protocol.'),
    'Prose intro.\n\n:::note\nThe address must include the protocol.\n:::',
  )
  // Sensitive callouts keep their label as the admonition title.
  assert.equal(
    convertCalloutBlockquotes('Use a strong password.\n\n> **Sensitive:** This value will not be displayed in logs.'),
    'Use a strong password.\n\n:::caution[Sensitive]\nThis value will not be displayed in logs.\n:::',
  )
  // Continuation lines of the same blockquote stay inside the admonition.
  assert.equal(
    convertCalloutBlockquotes('> **Note:** First line.\n> Second line.'),
    ':::note\nFirst line.\nSecond line.\n:::',
  )
  // Any other blockquote shape passes through untouched.
  assert.equal(
    convertCalloutBlockquotes('> Quoted prose without a callout label.'),
    '> Quoted prose without a callout label.',
  )
  assert.equal(convertCalloutBlockquotes('No blockquotes at all.'), 'No blockquotes at all.')
})

test('mdxSafeText escapes JSX-tag-opening angle brackets but keeps prose otherwise verbatim', () => {
  const {mdxSafeText} = require('./terraformGen')
  // A `<` followed by a letter or `/` would parse as a JSX element and fail
  // the build ("Expected a closing tag for `<key-name>`", sync candidate
  // 2026-12-19); it is backslash-escaped like the braces.
  assert.equal(
    mdxSafeText('key URL (https://<vault-name>.vault.azure.net/keys/<key-name>).'),
    'key URL (https://\\<vault-name>.vault.azure.net/keys/\\<key-name>).',
  )
  assert.equal(mdxSafeText('sets `</close>` tags'), 'sets `</close>` tags')
  // `<` that cannot open a tag stays untouched, as does an already-escaped one.
  assert.equal(mdxSafeText('cu_size < 8'), 'cu_size < 8')
  assert.equal(mdxSafeText('loves it <3'), 'loves it <3')
  assert.equal(mdxSafeText('already \\<escaped'), 'already \\<escaped')
  // Braces keep their existing escaping; code-span contents stay verbatim.
  assert.equal(mdxSafeText('a {b} c'), 'a \\{b\\} c')
  assert.equal(mdxSafeText('keep `{a} <b>` literal'), 'keep `{a} <b>` literal')
})

test('callout blockquotes render as admonitions inside the schema tree', () => {
  const root = tempRoot()
  generateReference({outputRoot: root, locales: ['en'], sidebarLocales: [], toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, writeManifests: false})
  const alias = fs.readFileSync(path.join(root, 'content/en/reference/terraform/resources/zillizcloud_alias.md'), 'utf8')
  assert.match(alias, /- `connect_address` \(String\) \*\*Required\*\*\\\n    The connection address[^\n]*\n[^\n]*\n[^\n]*\n\n    \*\*Example:\*\*\n    `https:\/\/in01-295cd02566647b7\.aws-us-east-2\.vectordb\.zillizcloud\.com:19534`\n\n    :::note\n    The address must include the protocol \(e\.g\., `https:\/\/`\)\.\n    :::/)
  assert.doesNotMatch(alias, /^> \*\*Note:\*\*/m)
  const user = fs.readFileSync(path.join(root, 'content/en/reference/terraform/resources/zillizcloud_user.md'), 'utf8')
  assert.match(user, /:::caution\[Sensitive\]\n    This value will not be displayed in logs or Terraform state files\.\n    :::/)
  // Notes never leak into front matter: summaries stay plain text.
  for (const file of fs.readdirSync(path.join(root, 'content/en/reference/terraform/resources'))) {
    const page = fs.readFileSync(path.join(root, 'content/en/reference/terraform/resources', file), 'utf8')
    assert.doesNotMatch(page.split('\n---\n')[0], /:::/, file)
  }
})

test('titles localize the page kind but keep the resource identifier', () => {
  const {pages} = loadPages(META_DIR)
  const cluster = pages.find(page => page.kind === 'resource' && page.name === 'zillizcloud_cluster')
  const dataSource = pages.find(page => page.kind === 'data-source' && page.name === 'zillizcloud_clusters')
  assert.equal(titleFor(cluster, 'en'), 'zillizcloud_cluster (Resource)')
  assert.equal(titleFor(cluster, 'zh-CN'), 'zillizcloud_cluster（资源）')
  assert.equal(titleFor(dataSource, 'en'), 'zillizcloud_clusters (Data Source)')
  assert.equal(titleFor(dataSource, 'zh-CN'), 'zillizcloud_clusters（数据源）')
})

test('manifest generation writes per-locale derivation files', () => {
  const root = tempRoot()
  const result = generateReference({outputRoot: root, locales: ['en'], sidebarLocales: [], toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, writeManifests: true})
  assert.deepEqual(Object.keys(result.manifests), ['en'])
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'generated/en/manifests/terraform-derivation.json'), 'utf8'))
  assert.equal(manifest.locale, 'en')
  assert.equal(manifest.toolingSha, TOOLING_SHA)
  assert.ok(Object.keys(manifest.fragmentHashes).includes('provider.json'))
  assert.ok(Object.keys(manifest.fragmentHashes).includes('resources/zillizcloud_cluster.json'))
  assert.ok(Object.keys(manifest.fragmentHashes).includes('examples/resources/zillizcloud_cluster.tf'))
  assert.ok(!Object.keys(manifest.fragmentHashes).includes('fragment-inventory.json'))
  assert.ok(!Object.keys(manifest.fragmentHashes).includes('upstream/terraform-upstream-skeleton.json'))
})
