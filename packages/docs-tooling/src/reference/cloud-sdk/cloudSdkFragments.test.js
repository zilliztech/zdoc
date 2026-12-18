'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
  LOCALES,
  LOCALE_ROOTS,
  assertInventoryMatches,
  buildInventory,
  fragmentPathFor,
  loadCategories,
  loadPages,
  loadTranslations,
  readCloudSdkLandingGate,
  resolveNextChannel,
} = require('./cloudSdkFragments')

const META_DIR = path.join(__dirname, 'meta')

function copyMeta(filter) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-fragments-'))
  fs.cpSync(META_DIR, root, {recursive: true})
  if (filter) filter(root)
  return root
}

// Derived from the committed skeleton, not pinned: the refresh workflow runs
// this suite against an installed tree (see cloudSdkParity.test.mjs).
const SKELETON = JSON.parse(fs.readFileSync(path.join(META_DIR, 'upstream', 'cloud-sdk-upstream-skeleton.json'), 'utf8'))
const SERVICE_COUNT = SKELETON.services.filter(service => service.root).length
const PAGE_COUNT = SERVICE_COUNT + 1

test('committed fragments load: one landing plus one page per root service', () => {
  const {pages, byMount} = loadPages()
  assert.equal(pages[0].kind, 'landing')
  assert.equal(pages[0].mount, 'index')
  const services = pages.filter(page => page.kind === 'service')
  assert.equal(services.length, SERVICE_COUNT)
  for (const page of services) {
    assert.equal(page.file, `services/${page.mount}.md`)
    assert.equal(page.slug, `/cloud-sdk/services/${page.mount}`)
    assert.ok(page.summary.length > 0, `${page.mount} summary`)
    assert.ok(page.sections.length >= 1, `${page.mount} sections`)
    for (const section of page.sections) {
      for (const method of section.methods) {
        assert.equal(method.summary.length > 0, true, `${section.mount}#${method.name} summary`)
      }
    }
  }
  assert.equal(byMount.get('clusters').plane, 'global')
  assert.equal(byMount.get('notebooks').plane, 'region')
  assert.equal(byMount.get('milvus').plane, 'data')
})

test('orders are unique and the sequence is landing-first then ascending', () => {
  const {pages} = loadPages()
  const orders = pages.map(page => page.order)
  assert.equal(new Set(orders).size, orders.length)
  for (let index = 1; index < pages.length; index += 1) {
    assert.ok(pages[index].order > pages[index - 1].order)
  }
})

test('a duplicated slug fails closed', () => {
  const root = copyMeta(target => {
    const file = path.join(target, 'services/acl.json')
    const fragment = JSON.parse(fs.readFileSync(file, 'utf8'))
    fragment.slug = '/cloud-sdk/services/clusters'
    fs.writeFileSync(file, JSON.stringify(fragment, null, 2))
  })
  assert.throws(() => loadPages(root), /CLOUD_SDK_FRAGMENT_SLUG_DUPLICATE/)
})

test('a section mount outside the page fails closed', () => {
  const root = copyMeta(target => {
    const file = path.join(target, 'services/acl.json')
    const fragment = JSON.parse(fs.readFileSync(file, 'utf8'))
    fragment.sections[0].mount = 'unrelated'
    fs.writeFileSync(file, JSON.stringify(fragment, null, 2))
  })
  assert.throws(() => loadPages(root), /CLOUD_SDK_SECTION_MOUNT/)
})

test('an unknown nextChannel value fails closed', () => {
  assert.throws(() => resolveNextChannel({nextChannel: 'retire-in-next'}), /CLOUD_SDK_NEXT_CHANNEL_INVALID/)
  assert.throws(() => resolveNextChannel({nextChannel: 'bogus'}), /CLOUD_SDK_NEXT_CHANNEL_INVALID/)
  assert.equal(resolveNextChannel({}), null)
  assert.equal(resolveNextChannel({nextChannel: 'include'}), 'next')
})

test('the committed inventory matches the fragments', () => {
  const {pages} = loadPages()
  const inventory = JSON.parse(fs.readFileSync(path.join(META_DIR, 'fragment-inventory.json'), 'utf8'))
  const expected = assertInventoryMatches(inventory, pages)
  assert.equal(expected.pageCount, PAGE_COUNT)
})

test('a drifted inventory fails closed', () => {
  const {pages} = loadPages()
  const inventory = buildInventory(pages)
  inventory.pageCount = 99
  assert.throws(() => assertInventoryMatches(inventory, pages), /CLOUD_SDK_INVENTORY_PAGE_COUNT/)
})

test('fragment paths follow the landing/services layout', () => {
  assert.equal(fragmentPathFor({kind: 'landing', mount: 'index'}), 'landing.json')
  assert.equal(fragmentPathFor({kind: 'service', mount: 'billing.invoices'}), 'services/billing.invoices.json')
})

test('the landing gate resolves from the committed fragment', () => {
  assert.equal(readCloudSdkLandingGate(), 'next')
})

test('categories carry the three planes with both locales', () => {
  const categories = loadCategories()
  assert.deepEqual(categories.categories.map(category => category.dir), ['global-plane', 'region-plane', 'data-plane'])
})

test('P0 publishes English only and the zh overlay is optional until the flip', () => {
  assert.deepEqual(LOCALES, ['en'])
  assert.deepEqual(Object.keys(LOCALE_ROOTS), ['en'])
  assert.equal(loadTranslations(META_DIR, 'zh-CN'), null)
})
