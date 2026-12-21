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
  docstringBody,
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
const SERVICE_COUNT = SKELETON.services.length
const METHOD_COUNT = SKELETON.services.reduce((sum, service) => sum + service.methods.length, 0)
const PAGE_COUNT = 1 + SERVICE_COUNT + METHOD_COUNT

test('committed fragments load: one landing, one hub per client, one page per method', () => {
  const {pages, byIdentity} = loadPages()
  assert.equal(pages[0].kind, 'landing')
  assert.equal(pages[0].mount, 'index')
  const hubs = pages.filter(page => page.kind === 'service')
  const methods = pages.filter(page => page.kind === 'method')
  assert.equal(hubs.length, SERVICE_COUNT)
  assert.equal(methods.length, METHOD_COUNT)
  assert.equal(hubs.length + methods.length + 1, PAGE_COUNT)
  for (const page of hubs) {
    const mountPath = page.mount.replace(/\./g, '/')
    assert.equal(page.file, `services/${mountPath}.md`)
    assert.equal(page.slug, `/cloud-sdk/services/${mountPath}`)
    assert.ok(page.summary.length > 0, `${page.mount} summary`)
    assert.match(page.module, /^zilliz_sdk\./, `${page.mount} module`)
  }
  for (const page of methods) {
    const mountPath = page.mount.replace(/\./g, '/')
    assert.equal(page.file, `services/${mountPath}/${page.name}.md`)
    assert.equal(page.slug, `/cloud-sdk/services/${mountPath}/${page.name}`)
    assert.ok(page.summary.length > 0, `${page.mount}#${page.name} summary`)
    assert.equal(page.title, page.name)
  }
  // No specific mount is assumed: every hub's plane matches the pinned
  // skeleton and at least one data/region/global hub exists to exercise all
  // three sidebar planes without coupling the fixture to current mounts.
  for (const service of SKELETON.services) {
    assert.equal(byIdentity.get(service.mount).plane, service.plane, `${service.mount} plane matches skeleton`)
  }
  const planes = new Set(hubs.map(hub => hub.plane))
  for (const plane of ['global', 'region', 'data']) assert.equal(planes.has(plane), true, `${plane} plane hub present`)
  const firstMethod = methods[0]
  assert.equal(byIdentity.get(`${firstMethod.mount}#${firstMethod.name}`).name, firstMethod.name)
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
  const {pages} = loadPages()
  const [first, second] = pages.filter(page => page.kind === 'service')
  const root = copyMeta(target => {
    const file = path.join(target, fragmentPathFor(first))
    const fragment = JSON.parse(fs.readFileSync(file, 'utf8'))
    fragment.slug = second.slug
    fs.writeFileSync(file, JSON.stringify(fragment, null, 2))
  })
  assert.throws(() => loadPages(root), /CLOUD_SDK_FRAGMENT_SLUG_DUPLICATE/)
})

test('a fragment in the wrong place fails closed', () => {
  const {pages} = loadPages()
  const hub = pages.find(page => page.kind === 'service' && SKELETON.services.find(service => service.mount === page.mount)?.root)
  const root = copyMeta(target => {
    const file = path.join(target, fragmentPathFor(hub))
    const fragment = JSON.parse(fs.readFileSync(file, 'utf8'))
    fragment.mount = `${fragment.mount}.renamed`
    fs.writeFileSync(file, JSON.stringify(fragment, null, 2))
  })
  assert.throws(() => loadPages(root), /CLOUD_SDK_FRAGMENT_FILE_NAME/)
})

// The fragment path is derived from the page identity (hub `services/<path>.json`,
// method `services/<path>/<name>.json`), so a well-placed duplicate identity
// cannot exist — CLOUD_SDK_FRAGMENT_IDENTITY_DUPLICATE is a defensive check
// behind the file-name check, not a reachable state.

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

test('fragment paths follow the landing/hub/method layout', () => {
  assert.equal(fragmentPathFor({kind: 'landing', mount: 'index'}), 'landing.json')
  assert.equal(fragmentPathFor({kind: 'service', mount: 'acl'}), 'services/acl.json')
  assert.equal(fragmentPathFor({kind: 'service', mount: 'billing.invoices'}), 'services/billing/invoices.json')
  assert.equal(fragmentPathFor({kind: 'method', mount: 'acl', name: 'create_role'}), 'services/acl/create_role.json')
  assert.equal(fragmentPathFor({kind: 'method', mount: 'billing.invoices', name: 'list'}), 'services/billing/invoices/list.json')
})

test('the docstring body splits after the first non-empty line', () => {
  assert.equal(docstringBody(null), null)
  assert.equal(docstringBody(''), null)
  assert.equal(docstringBody('Only one line.'), null)
  assert.equal(docstringBody('Only one line.\n'), null)
  assert.equal(docstringBody('First.\n\nBody paragraph.'), 'Body paragraph.')
  assert.equal(docstringBody('\n\nFirst.\n\nBody line one.\nBody line two.\n'), 'Body line one.\nBody line two.')
})

test('the landing gate resolves from the committed fragment', () => {
  assert.equal(readCloudSdkLandingGate(), 'next')
})

test('categories carry the three planes with both locales', () => {
  const categories = loadCategories()
  assert.deepEqual(categories.categories.map(category => category.dir), ['global-plane', 'region-plane', 'data-plane'])
})

test('P3 locales include zh-CN with the committed zh-CN overlay', () => {
  assert.deepEqual(LOCALES, ['en', 'zh-CN'])
  assert.deepEqual(Object.keys(LOCALE_ROOTS), ['en', 'zh-CN'])
  const overlay = loadTranslations(META_DIR, 'zh-CN')
  assert.ok(overlay && overlay.locale === 'zh-CN')
  assert.equal(Object.keys(overlay.summaries).length, PAGE_COUNT)
  assert.equal(Object.hasOwn(overlay, 'methodSummaries'), false)
  // Publication contract completeness: every page, method pages included, has
  // a non-empty summary under `summaries[slug]` — the single source (D8).
  const {pages} = loadPages(META_DIR)
  for (const page of pages) {
    assert.equal(typeof overlay.summaries[page.slug], 'string', `${page.slug} summary`)
    assert.ok(overlay.summaries[page.slug].trim().length > 0, `${page.slug} summary is not empty`)
  }
})

test('a legacy methodSummaries section in an overlay is tolerated and ignored', () => {
  const root = copyMeta(target => {
    const file = path.join(target, 'i18n', 'zh-CN.json')
    const overlay = JSON.parse(fs.readFileSync(file, 'utf8'))
    overlay.methodSummaries = {'acl#legacy_only': '旧方法摘要'}
    fs.writeFileSync(file, JSON.stringify(overlay, null, 2))
  })
  try {
    const overlay = loadTranslations(root, 'zh-CN')
    assert.equal(Object.keys(overlay.summaries).length, PAGE_COUNT)
    assert.deepEqual(overlay.methodSummaries, {'acl#legacy_only': '旧方法摘要'})
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})
