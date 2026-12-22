'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
  LOCALE_ROOTS,
  assertInventoryMatches,
  assertTranslationsComplete,
  buildInventory,
  loadCategories,
  loadPages,
  loadTranslations,
  walkAttributes,
} = require('./terraformFragments')

const META_DIR = path.join(__dirname, 'meta')

function committedPages() {
  return loadPages(META_DIR)
}

test('committed fragment set covers the pinned provider release', () => {
  const {pages, byName} = committedPages()
  const inventory = JSON.parse(fs.readFileSync(path.join(META_DIR, 'fragment-inventory.json'), 'utf8'))
  assert.equal(pages.length, inventory.pageCount)
  assert.equal(pages.filter(page => page.kind === 'provider').length, 1)
  assert.ok(pages.filter(page => page.kind === 'resource').length > 0)
  assert.ok(pages.filter(page => page.kind === 'data-source').length > 0)
  const provider = pages[0]
  assert.equal(provider.name, 'zillizcloud')
  assert.equal(provider.file, 'index.md')
  assert.equal(provider.slug, '/terraform')
  assert.equal(provider.order, 0)
  // Resource and data source names may collide; identity is kind-qualified.
  assert.ok(byName.has('resource:zillizcloud_cluster'))
  assert.ok(byName.has('data-source:zillizcloud_cluster'))
  const slugs = new Set(pages.map(page => page.slug))
  assert.equal(slugs.size, pages.length)
})

test('every page has an example file that resolves, except upstream pages without one', () => {
  const {pages} = committedPages()
  const withoutExample = pages.filter(page => !page.exampleCode).map(page => page.name).sort()
  assert.ok(withoutExample.includes('zillizcloud_byoc_vpc_endpoint_service'))
  for (const page of pages) {
    if (!page.example) continue
    const file = path.join(META_DIR, page.example.file)
    assert.ok(fs.existsSync(file), `${page.name} example missing: ${page.example.file}`)
    assert.ok(page.exampleCode.length > 0)
  }
})

test('only resources with an upstream import example publish an Import section', () => {
  const {pages} = committedPages()
  for (const name of [
    'zillizcloud_cluster_restore',
    'zillizcloud_customer_managed_encryption_key',
    'zillizcloud_service_account',
    'zillizcloud_service_account_api_key',
  ]) {
    const page = pages.find(candidate => candidate.kind === 'resource' && candidate.name === name)
    if (page) assert.ok(page.import, `${name} keeps its reviewed Import section`)
  }
  for (const page of pages.filter(candidate => candidate.kind !== 'resource')) {
    assert.equal(page.import, undefined, `${page.name} must not publish Import`)
  }
  for (const page of pages.filter(candidate => candidate.import)) {
    assert.ok(page.import.code.length > 0, `${page.name} Import code`)
  }
})

test('inventory matches the committed fragments exactly', () => {
  const {pages} = committedPages()
  const inventory = JSON.parse(fs.readFileSync(path.join(META_DIR, 'fragment-inventory.json'), 'utf8'))
  assertInventoryMatches(inventory, pages)
  const expected = buildInventory(pages)
  assert.deepEqual(inventory.locales, expected.locales)
  assert.deepEqual(Object.keys(inventory.locales), ['en', 'zh-CN'])
  assert.equal(LOCALE_ROOTS.en, 'content/en/reference/terraform')
  assert.equal(LOCALE_ROOTS['zh-CN'], 'content/zh-CN/reference/terraform')
})

test('attributes without an upstream description stay empty and are tolerated', () => {
  const {pages} = committedPages()
  const missing = []
  for (const page of pages) {
    walkAttributes([...(page.attributes ?? []), ...(page.blocks ?? [])], attribute => {
      if (!attribute.description) missing.push(`${page.name}.${attribute.name}`)
    })
  }
  // plugin-framework schema entries may carry no MarkdownDescription. The
  // generator renders the bullet without trailing text; prose never enters the
  // parity gate. Pin only the shape, not a count that a refresh would move.
  assert.ok(missing.length > 0)
  assert.ok(missing.every(value => typeof value === 'string' && value.includes('.')))
})

test('the committed zh-CN overlay is complete, and the completeness gate still fails closed', () => {
  const {pages} = committedPages()
  // The committed overlay (P3) must satisfy the fail-closed gate as-is: any
  // fragment refresh that adds a description breaks zh generation until the
  // overlay gains the translation.
  const committed = loadTranslations(META_DIR, 'zh-CN')
  assert.equal(committed.locale, 'zh-CN')
  assert.doesNotThrow(() => assertTranslationsComplete(pages, committed, 'zh-CN'))
  assert.throws(
    () => assertTranslationsComplete(pages, null, 'zh-CN'),
    /TERRAFORM_TRANSLATION_MISSING: zh-CN/,
  )
  assert.throws(
    () => assertTranslationsComplete(pages, {summaries: {}, descriptions: {}}, 'zh-CN'),
    /TERRAFORM_TRANSLATION_INCOMPLETE: zh-CN/,
  )
  const summaries = Object.fromEntries(pages.map(page => [page.slug, '译文']))
  const descriptions = {}
  for (const page of pages) {
    walkAttributes([...(page.attributes ?? []), ...(page.blocks ?? [])], attribute => {
      if (attribute.description) descriptions[attribute.description] = '译文'
    })
  }
  assert.doesNotThrow(() => assertTranslationsComplete(pages, {summaries, descriptions}, 'zh-CN'))
  delete descriptions[Object.keys(descriptions)[0]]
  assert.throws(
    () => assertTranslationsComplete(pages, {summaries, descriptions}, 'zh-CN'),
    /TERRAFORM_TRANSLATION_INCOMPLETE: zh-CN/,
  )
})

test('every committed zh description preserves the key Markdown byte structure', () => {
  // The overlay is hand-editable data, so the assembly-time preservation
  // checks are pinned as a gate: code spans and fenced blocks survive
  // verbatim (their braces and identifiers must not be translated), and
  // inline placeholders (<x>, {y}) keep their exact sets. A translation that
  // drops or reshapes any of these fails here before generation.
  const committed = loadTranslations(META_DIR, 'zh-CN')
  const failures = []
  for (const [key, value] of Object.entries(committed.descriptions)) {
    const count = (text, pattern) => (text.match(pattern) ?? []).length
    if (count(key, /`/gu) !== count(value, /`/gu)) failures.push(`backticks: ${key.slice(0, 60)}`)
    if (count(key, /```/gu) !== count(value, /```/gu)) failures.push(`fences: ${key.slice(0, 60)}`)
    const spans = text => (text.match(/`[^`\n]+`/gu) ?? []).sort().join('|')
    if (!key.includes('```') && spans(key) !== spans(value)) failures.push(`spans: ${key.slice(0, 60)}`)
    const placeholders = text => ((text.match(/<[^<>\n]+>|\{[^{}\n]+\}/gu) ?? []).sort().join('|'))
    if (placeholders(key) !== placeholders(value)) failures.push(`placeholders: ${key.slice(0, 60)}`)
    if (typeof value !== 'string' || value.trim() === '') failures.push(`empty: ${key.slice(0, 60)}`)
  }
  assert.deepEqual(failures, [])
})

test('ja-JP joins the supported locale surfaces with the Docusaurus i18n root (PR-11)', () => {
  const {EXTRA_LOCALE_ROOTS, SUPPORTED_LOCALES, TRANSLATED_LOCALES} = require('./terraformFragments')
  assert.deepEqual(SUPPORTED_LOCALES, ['en', 'zh-CN', 'ja-JP'])
  assert.deepEqual(TRANSLATED_LOCALES, ['zh-CN', 'ja-JP'])
  assert.deepEqual(EXTRA_LOCALE_ROOTS['ja-JP'], 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/terraform')
  // The content-tree roots stay byte-identical: the committed inventory
  // records exactly en + zh-CN, and ja never joins it (its pages are
  // publication-owned i18n output, not committed inventory state).
  assert.deepEqual(LOCALE_ROOTS, {
    en: 'content/en/reference/terraform',
    'zh-CN': 'content/zh-CN/reference/terraform',
  })
  const {pages} = committedPages()
  const inventory = buildInventory(pages)
  assert.deepEqual(Object.keys(inventory.locales).sort(), ['en', 'zh-CN'])
})

test('the ja locale contract mirrors zh in the loader, and categories carry ja labels', () => {
  const categories = loadCategories()
  assert.equal(categories.landing.labels['ja-JP'], 'zillizcloud Provider')
  assert.equal(categories.categories.find(category => category.dir === 'resources').labels['ja-JP'], 'リソース')
  assert.equal(categories.categories.find(category => category.dir === 'data-sources').labels['ja-JP'], 'データソース')
  // The loader is locale-generic: a document declaring the wrong locale
  // fails closed the same way for ja as it does for zh-CN.
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'terraform-fragments-ja-'))
  fs.mkdirSync(path.join(scratch, 'i18n'), {recursive: true})
  fs.writeFileSync(path.join(scratch, 'i18n', 'ja-JP.json'), JSON.stringify({locale: 'zh-CN', summaries: {}, descriptions: {}}))
  assert.throws(() => loadTranslations(scratch, 'ja-JP'), /TERRAFORM_TRANSLATION_LOCALE/)
  fs.rmSync(scratch, {recursive: true, force: true})
})
test('identity overlays resolve descriptions by <page-slug>#<attribute-path> and fail closed when a key is missing', () => {
  const {attributeDescription, isIdentityDescriptions, descriptionIdentityKey} = require('./terraformFragments')
  const page = {kind: 'resource', name: 'zillizcloud_cluster', slug: '/terraform/resources/zillizcloud_cluster', summary: 'Cluster', attributes: [
    {name: 'name', type: 'string', description: 'The name of the cluster.'},
  ], blocks: []}
  const other = {kind: 'resource', name: 'zillizcloud_byoc', slug: '/terraform/resources/zillizcloud_byoc', summary: 'BYOC', attributes: [
    {name: 'name', type: 'string', description: 'The name of the cluster.'},
  ], blocks: []}
  const pages = [page, other]
  const namePath = descriptionIdentityKey(page.slug, 'name')
  // The same English source string in two contexts resolves independently
  // under its stable <page-slug>#<attribute-path> identity.
  const translations = {
    locale: 'zh-CN',
    identityDescriptions: true,
    summaries: {['/terraform/resources/zillizcloud_cluster']: '集群', ['/terraform/resources/zillizcloud_byoc']: 'BYOC'},
    descriptions: {
      [namePath]: '身份键译文',
      [descriptionIdentityKey(other.slug, 'name')]: '另一个上下文的译文',
    },
  }
  assert.equal(isIdentityDescriptions(translations), true)
  assert.equal(attributeDescription(page.attributes[0], 'zh-CN', translations, namePath), '身份键译文')
  assert.equal(
    attributeDescription(other.attributes[0], 'zh-CN', translations, descriptionIdentityKey(other.slug, 'name')),
    '另一个上下文的译文',
  )
  assert.equal(assertTranslationsCompleteThrows(pages, translations), null, 'a complete identity overlay passes the gate')
  // A missing identity key fails closed with the identity-shaped label.
  const incomplete = {...translations, descriptions: {}}
  assert.match(
    assertTranslationsCompleteThrows(pages, incomplete) ?? '',
    /TERRAFORM_TRANSLATION_INCOMPLETE.*zillizcloud_cluster\.name/,
  )
  // Legacy overlays without the marker keep the English-string keying.
  const legacy = {locale: 'zh-CN', summaries: translations.summaries, descriptions: {'The name of the cluster.': '旧格式译文'}}
  assert.equal(isIdentityDescriptions(legacy), false)
  assert.equal(attributeDescription(page.attributes[0], 'zh-CN', legacy), '旧格式译文')
  assert.equal(assertTranslationsCompleteThrows(pages, legacy), null)
})

function assertTranslationsCompleteThrows(pages, translations) {
  try {
    assertTranslationsComplete(pages, translations, 'zh-CN')
    return null
  } catch (error) {
    return error.message
  }
}
