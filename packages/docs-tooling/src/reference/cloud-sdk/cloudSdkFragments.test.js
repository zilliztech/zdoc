'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
  ENGLISH_OVERLAY_FILE,
  LOCALES,
  LOCALE_ROOTS,
  assertInventoryMatches,
  buildInventory,
  docstringBody,
  docstringSourceSha256,
  englishOverlayPath,
  fragmentPathFor,
  loadCategories,
  loadEnglishOverlay,
  loadEnglishProvenance,
  loadPages,
  loadTranslations,
  readCloudSdkLandingGate,
  resolveNextChannel,
  resolvePageProse,
  resolveTransportParameters,
  sha256Text,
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
  assert.equal(Object.hasOwn(overlay, 'methodSummaries'), false)
  // A refresh Draft PR may carry a mechanical pin bump before English review
  // and translation finish. Merge and publication keep the completeness gate.
  if (process.env.CLOUD_SDK_ALLOW_PENDING_TRANSLATIONS === '1') return
  assert.equal(Object.keys(overlay.summaries).length, PAGE_COUNT)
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
    // Completeness stays on the merge/publication gate. A refresh Draft PR
    // may install a pin bump whose new pages still lack zh-CN summaries.
    if (process.env.CLOUD_SDK_ALLOW_PENDING_TRANSLATIONS !== '1') {
      assert.equal(Object.keys(overlay.summaries).length, PAGE_COUNT)
    }
    assert.deepEqual(overlay.methodSummaries, {'acl#legacy_only': '旧方法摘要'})
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

function writeEnglishOverlay(root, overlay) {
  fs.mkdirSync(path.dirname(englishOverlayPath(root)), {recursive: true})
  fs.writeFileSync(englishOverlayPath(root), JSON.stringify(overlay, null, 2))
}

function emptyEnglishOverlay(extra = {}) {
  return {schemaVersion: '1.0', locale: 'en', summaries: {}, docstrings: {}, paramDescriptions: {}, ...extra}
}

function reviewedSummary(page, text = 'Curated summary.') {
  return {text, sourceHash: sha256Text(page.summary), provenance: 'reviewed'}
}

function reviewedDocstring(page, text = 'Curated docstring body.') {
  return {
    text,
    sourceDocstringSha256: page.kind === 'method' ? docstringSourceSha256(page.docstring) : sha256Text(page.summary),
    provenance: 'reviewed',
  }
}

function reviewedParam(param, text = 'Curated parameter description.') {
  return {text, sourceHash: sha256Text(param.description ?? ''), provenance: 'reviewed'}
}

test('en.json overlay drives English prose; a copy without it keeps the fragments-only resolver fallback', () => {
  const {pages} = loadPages(META_DIR)
  const landing = pages.find(page => page.kind === 'landing')
  const method = pages.find(page => page.kind === 'method' && page.docstring)
  const param = method.params.find(candidate => !candidate.plumbing && candidate.description)
  // The first reviewed English curation landed meta/i18n/en.json on master;
  // absence semantics stay observable on a copy with the overlay removed.
  const absentCopy = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-fragments-no-en-')), 'meta')
  fs.cpSync(META_DIR, absentCopy, {recursive: true})
  fs.rmSync(path.join(absentCopy, 'i18n', 'en.json'), {force: true})
  assert.equal(fs.existsSync(path.join(absentCopy, 'i18n', 'en.json')), false)
  assert.equal(ENGLISH_OVERLAY_FILE, 'i18n/en.json')
  assert.equal(loadEnglishOverlay(absentCopy), null)
  assert.equal(fs.existsSync(englishOverlayPath(META_DIR)), true)
  assert.ok(loadEnglishOverlay(META_DIR), 'the committed meta carries the reviewed overlay')
  assert.deepEqual(resolvePageProse(landing, 'en', {englishOverlay: null}), {
    summary: landing.summary,
    docstring: null,
    paramDescriptions: {},
    sources: {summary: 'seed', docstring: 'upstream'},
  })
  assert.deepEqual(resolvePageProse(method, 'en'), {
    summary: method.summary,
    docstring: method.docstring,
    paramDescriptions: {},
    sources: {summary: 'seed', docstring: 'upstream'},
  })
  // Parameter descriptions and the shared transport fragment keep their
  // fragment fallback (the transport markdown is the single curated source).
  assert.equal(method.params.find(candidate => candidate.name === param.name).description, param.description)
  const transport = 'Shared transport prose.'
  assert.equal(resolveTransportParameters({fragments: {transportParameters: transport}, locale: 'en'}), transport)
  assert.throws(() => resolveTransportParameters({fragments: {transportParameters: '   '}}), /CLOUD_SDK_GEN_FRAGMENT_MISSING/)
})

test('a reviewed English overlay validates and resolves summary, method/hub docstring and parameter prose', () => {
  const root = copyMeta(target => fs.rmSync(englishOverlayPath(target), {force: true}))
  try {
    const {pages} = loadPages(root)
    const landing = pages.find(page => page.kind === 'landing')
    const hub = pages.find(page => page.kind === 'service')
    const method = pages.find(page => page.kind === 'method' && typeof page.docstring === 'string')
    const singleLine = pages.find(page => page.kind === 'method' && page.docstring === null)
    const paramPage = pages.find(page => page.kind === 'method' && page.params.some(candidate => !candidate.plumbing && candidate.description))
    const param = paramPage.params.find(candidate => !candidate.plumbing && candidate.description)
    const overlay = emptyEnglishOverlay({
      summaries: {
        [landing.slug]: reviewedSummary(landing, 'Curated landing summary.'),
        [hub.slug]: reviewedSummary(hub, 'Curated hub summary.'),
      },
      docstrings: {
        [hub.mount]: reviewedDocstring(hub, 'Curated hub intro prose.'),
        [`${method.mount}#${method.name}`]: reviewedDocstring(method, 'Curated method docstring body.'),
        [`${singleLine.mount}#${singleLine.name}`]: reviewedDocstring(singleLine, 'Curated extra paragraph for a single-line docstring.'),
      },
      paramDescriptions: {
        [`${paramPage.mount}#${paramPage.name}`]: {
          [param.name]: reviewedParam(param, 'Curated parameter description.'),
        },
      },
    })
    writeEnglishOverlay(root, overlay)
    const loaded = loadEnglishOverlay(root, {pages})
    assert.equal(loaded.locale, 'en')
    assert.equal(loaded.summaries[landing.slug].text, 'Curated landing summary.')
    assert.equal(loaded.docstrings[`${method.mount}#${method.name}`].provenance, 'reviewed')
    assert.equal(loaded.paramDescriptions[`${paramPage.mount}#${paramPage.name}`][param.name].text, 'Curated parameter description.')

    assert.deepEqual(resolvePageProse(landing, 'en', {englishOverlay: loaded}), {
      summary: 'Curated landing summary.',
      docstring: null,
      paramDescriptions: {},
      sources: {summary: 'reviewed', docstring: 'upstream'},
    })
    const hubProse = resolvePageProse(hub, 'en', {englishOverlay: loaded})
    assert.equal(hubProse.summary, 'Curated hub summary.')
    assert.equal(hubProse.docstring, 'Curated hub intro prose.')
    assert.equal(hubProse.sources.docstring, 'reviewed')
    const methodProse = resolvePageProse(method, 'en', {englishOverlay: loaded})
    assert.equal(methodProse.summary, method.summary, 'absent summary entry falls back to the fragment')
    assert.equal(methodProse.docstring, 'Curated method docstring body.')
    assert.equal(methodProse.sources.docstring, 'reviewed')
    assert.equal(resolvePageProse(singleLine, 'en', {englishOverlay: loaded}).docstring, 'Curated extra paragraph for a single-line docstring.')
    const paramProse = resolvePageProse(paramPage, 'en', {englishOverlay: loaded})
    assert.equal(paramProse.paramDescriptions[param.name], 'Curated parameter description.')

    // zh-CN is unchanged by PR-1: summary comes from the legacy summary-only
    // overlay, other prose stays on the fragment fallback until P3b.
    const translations = loadTranslations(root, 'zh-CN')
    const zhProse = resolvePageProse(method, 'zh-CN', {translations, englishOverlay: loaded})
    assert.equal(zhProse.summary, translations.summaries[method.slug])
    assert.equal(zhProse.docstring, method.docstring)
    assert.deepEqual(zhProse.paramDescriptions, {})
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('English overlay schema rejects unknown fields, methodSummaries, examples and unreviewed entries', () => {
  const root = copyMeta()
  try {
    const {pages} = loadPages(root)
    const page = pages.find(candidate => candidate.kind === 'service')
    const method = pages.find(candidate => candidate.kind === 'method')
    const variants = [
      ['unknown top-level field', emptyEnglishOverlay({extra: {}}), /CLOUD_SDK_EN_OVERLAY_SCHEMA_INVALID/],
      ['retired methodSummaries section', emptyEnglishOverlay({methodSummaries: {'acl#legacy': {text: 'x', sourceHash: sha256Text('x'), provenance: 'reviewed'}}}), /CLOUD_SDK_EN_OVERLAY_SCHEMA_INVALID/],
      ['examples are outside the prose overlay', emptyEnglishOverlay({examples: {[method.slug]: {text: 'x', sourceHash: sha256Text('x'), provenance: 'reviewed'}}}), /CLOUD_SDK_EN_OVERLAY_SCHEMA_INVALID/],
      ['transport parameters stay single-sourced in markdown', emptyEnglishOverlay({transportParameters: {text: 'x', sourceHash: sha256Text('x'), provenance: 'reviewed'}}), /CLOUD_SDK_EN_OVERLAY_SCHEMA_INVALID/],
      ['unknown entry field', emptyEnglishOverlay({summaries: {[page.slug]: {...reviewedSummary(page), extra: true}}}), /CLOUD_SDK_EN_OVERLAY_SCHEMA_INVALID/],
      ['missing sourceDocstringSha256', emptyEnglishOverlay({docstrings: {[`${method.mount}#${method.name}`]: {text: 'Body.', provenance: 'reviewed'}}}), /CLOUD_SDK_EN_OVERLAY_SCHEMA_INVALID/],
      ['agent_proposed is not a reviewed overlay entry', emptyEnglishOverlay({summaries: {[page.slug]: {...reviewedSummary(page), provenance: 'agent_proposed'}}}), /CLOUD_SDK_EN_OVERLAY_SCHEMA_INVALID/],
      ['wrong locale', emptyEnglishOverlay({locale: 'zh-CN'}), /CLOUD_SDK_EN_OVERLAY_SCHEMA_INVALID/],
    ]
    for (const [label, overlay, pattern] of variants) {
      writeEnglishOverlay(root, overlay)
      assert.throws(() => loadEnglishOverlay(root), pattern, label)
    }
    writeEnglishOverlay(root, {schemaVersion: '1.0', locale: 'en', summaries: {}})
    assert.doesNotThrow(() => loadEnglishOverlay(root))
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('English overlay semantic validation fails closed on unknown identities, plumbing params and stale hashes', () => {
  const root = copyMeta()
  try {
    const {pages} = loadPages(root)
    const hub = pages.find(page => page.kind === 'service')
    const landing = pages.find(page => page.kind === 'landing')
    const method = pages.find(page => page.kind === 'method' && typeof page.docstring === 'string')
    const paramPage = pages.find(page => page.kind === 'method' && page.params.some(candidate => !candidate.plumbing && candidate.description))
    const param = paramPage.params.find(candidate => !candidate.plumbing && candidate.description)
    const plumbingPage = pages.find(page => page.kind === 'method' && page.params.some(candidate => candidate.plumbing))
    const plumbing = plumbingPage.params.find(candidate => candidate.plumbing)
    const validSummary = emptyEnglishOverlay({summaries: {[hub.slug]: reviewedSummary(hub)}})
    writeEnglishOverlay(root, validSummary)
    assert.doesNotThrow(() => loadEnglishOverlay(root))

    const cases = [
      ['unknown summary slug', emptyEnglishOverlay({summaries: {'/cloud-sdk/services/invented': {text: 'x', sourceHash: sha256Text('x'), provenance: 'reviewed'}}}), /CLOUD_SDK_EN_OVERLAY_UNKNOWN_SLUG/],
      ['unknown docstring page identity', emptyEnglishOverlay({docstrings: {'invented#method': {text: 'x', sourceDocstringSha256: sha256Text(''), provenance: 'reviewed'}}}), /CLOUD_SDK_EN_OVERLAY_UNKNOWN_DOCSTRING/],
      ['landing docstring is generator-owned', emptyEnglishOverlay({docstrings: {index: {text: 'x', sourceDocstringSha256: sha256Text(landing.summary), provenance: 'reviewed'}}}), /CLOUD_SDK_EN_OVERLAY_UNKNOWN_DOCSTRING/],
      ['unknown param method identity', emptyEnglishOverlay({paramDescriptions: {'invented#method': {x: {text: 'x', sourceHash: sha256Text(''), provenance: 'reviewed'}}}}), /CLOUD_SDK_EN_OVERLAY_UNKNOWN_PARAM/],
      ['unknown parameter name', emptyEnglishOverlay({paramDescriptions: {[`${paramPage.mount}#${paramPage.name}`]: {invented_param: {text: 'x', sourceHash: sha256Text(''), provenance: 'reviewed'}}}}), /CLOUD_SDK_EN_OVERLAY_UNKNOWN_PARAM/],
      ['plumbing parameter', emptyEnglishOverlay({paramDescriptions: {[`${plumbingPage.mount}#${plumbingPage.name}`]: {[plumbing.name]: {text: 'x', sourceHash: sha256Text(''), provenance: 'reviewed'}}}}), /CLOUD_SDK_EN_OVERLAY_PLUMBING_PARAM/],
      ['stale summary source hash', emptyEnglishOverlay({summaries: {[hub.slug]: {...reviewedSummary(hub), sourceHash: '0'.repeat(64)}}}), /CLOUD_SDK_EN_OVERLAY_STALE/],
      ['stale docstring source hash', emptyEnglishOverlay({docstrings: {[`${method.mount}#${method.name}`]: {...reviewedDocstring(method), sourceDocstringSha256: '0'.repeat(64)}}}), /CLOUD_SDK_EN_OVERLAY_STALE/],
      ['stale param source hash', emptyEnglishOverlay({paramDescriptions: {[`${paramPage.mount}#${paramPage.name}`]: {[param.name]: {...reviewedParam(param), sourceHash: '0'.repeat(64)}}}}), /CLOUD_SDK_EN_OVERLAY_STALE/],
    ]
    for (const [label, overlay, pattern] of cases) {
      writeEnglishOverlay(root, overlay)
      assert.throws(() => loadEnglishOverlay(root), pattern, label)
    }
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('curated prose MDX hazards fail closed while code spans and braces stay allowed', () => {
  const root = copyMeta()
  try {
    const {pages} = loadPages(root)
    const hub = pages.find(page => page.kind === 'service')
    const valid = emptyEnglishOverlay({summaries: {[hub.slug]: reviewedSummary(hub, 'Use `{name}` and ``folder_id`` safely {groupId}.')}})
    writeEnglishOverlay(root, valid)
    assert.doesNotThrow(() => loadEnglishOverlay(root))
    const hazards = [
      'Raw <Tabs> JSX is not prose.',
      'Broken `code span.',
      '```js\nunterminated',
      'import Secret from "./secret"',
      'NUL\u0000character',
      '   ',
    ]
    for (const text of hazards) {
      writeEnglishOverlay(root, emptyEnglishOverlay({summaries: {[hub.slug]: reviewedSummary(hub, text)}}))
      assert.throws(() => loadEnglishOverlay(root), /CLOUD_SDK_EN_OVERLAY_PROSE_INVALID/, text)
    }
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

// ---------------------------------------------------------------------------
// PR-7 translation overlay contract: extended sections, ja-JP, strict schema,
// reviewed-English provenance sidecar and P3b resolver behavior.

const fixturePath = require('node:path').join(__dirname, 'upstream', 'fixtures', 'minimalSdkFixture')
const p3bFixture = require('./upstream/fixtures/minimalSdkP3bFixture')
const FIXTURE_META = require('./upstream/fixtures/minimalSdkFixture').META_DIR

function copyFixtureMeta() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-fragments-p3b-'))
  fs.cpSync(FIXTURE_META, root, {recursive: true})
  return root
}

function writeTranslations(root, locale, value) {
  const file = path.join(root, 'i18n', `${locale}.json`)
  fs.mkdirSync(path.dirname(file), {recursive: true})
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
}

function fixtureLegacyOverlay(root, locale = 'zh-CN') {
  const {pages} = loadPages(root)
  const summaries = {}
  for (const [index, page] of pages.entries()) summaries[page.slug] = `中文摘要 ${index}`
  return {locale, summaries}
}

test('translation overlay schema fails closed on unknown fields, malformed values, unknown P3b identities and plumbing params', () => {
  const root = copyFixtureMeta()
  try {
    const {pages} = loadPages(root)
    const base = fixtureLegacyOverlay(root)
    const method = pages.find(page => page.kind === 'method')
    const plumbingPage = pages.find(page => page.kind === 'method' && page.params.some(param => param.plumbing))
    const plumbing = plumbingPage.params.find(param => param.plumbing)
    const cases = [
      ['unknown top-level field', {...base, extra: {}}, /CLOUD_SDK_TRANSLATION_SCHEMA_INVALID/],
      ['examples are outside the translation overlay', {...base, examples: {[method.slug]: 'x'}}, /CLOUD_SDK_TRANSLATION_SCHEMA_INVALID/],
      ['titles are invariant', {...base, title: 'x'}, /CLOUD_SDK_TRANSLATION_SCHEMA_INVALID/],
      ['sidebar labels are invariant', {...base, sidebarLabel: 'x'}, /CLOUD_SDK_TRANSLATION_SCHEMA_INVALID/],
      ['unknown summary entry field', {locale: 'zh-CN', summaries: {[pages[0].slug]: {text: 'x'}}}, /CLOUD_SDK_TRANSLATION_SCHEMA_INVALID/],
      ['empty transport prose', {...base, transportParameters: ''}, /CLOUD_SDK_TRANSLATION_SCHEMA_INVALID/],
      ['unknown docstring identity', {...base, docstrings: {'invented#method': 'x'}}, /CLOUD_SDK_TRANSLATION_UNKNOWN_KEY/],
      ['landing docstring is generator-owned', {...base, docstrings: {index: 'x'}}, /CLOUD_SDK_TRANSLATION_UNKNOWN_KEY/],
      ['unknown param method', {...base, paramDescriptions: {'invented#method': {x: 'x'}}}, /CLOUD_SDK_TRANSLATION_UNKNOWN_KEY/],
      ['unknown param name', {...base, paramDescriptions: {[`${method.mount}#${method.name}`]: {invented: 'x'}}}, /CLOUD_SDK_TRANSLATION_UNKNOWN_KEY/],
      ['plumbing param', {...base, paramDescriptions: {[`${plumbingPage.mount}#${plumbingPage.name}`]: {[plumbing.name]: 'x'}}}, /CLOUD_SDK_TRANSLATION_PLUMBING_PARAM/],
    ]
    for (const [label, overlay, pattern] of cases) {
      writeTranslations(root, 'zh-CN', overlay)
      assert.throws(() => loadTranslations(root, 'zh-CN'), pattern, label)
    }
    writeTranslations(root, 'zh-CN', {...base, methodSummaries: {'acl#legacy': '旧方法摘要'}})
    assert.doesNotThrow(() => loadTranslations(root, 'zh-CN'), 'retired methodSummaries remains tolerated on read')
    writeTranslations(root, 'zh-CN', {...base, locale: 'ja-JP'})
    assert.throws(() => loadTranslations(root, 'zh-CN'), /CLOUD_SDK_TRANSLATION_LOCALE/)
    assert.throws(() => loadTranslations(root, 'fr-FR'), /CLOUD_SDK_TRANSLATION_LOCALE/)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('translation overlay loader accepts ja-JP and validates P3b sections against stable identities', () => {
  const root = copyFixtureMeta()
  try {
    const {pages} = loadPages(root)
    const method = pages.find(page => page.kind === 'method')
    const param = method.params.find(candidate => !candidate.plumbing)
    const jaOverlay = {
      locale: 'ja-JP',
      summaries: Object.fromEntries(pages.map((page, index) => [page.slug, `日本語概要 ${index}`])),
      docstrings: {[`${method.mount}#${method.name}`]: '日本語の docstring'},
      paramDescriptions: {[`${method.mount}#${method.name}`]: {[param.name]: '日本語のパラメータ説明'}},
      transportParameters: '日本語のトランスポート説明。',
    }
    writeTranslations(root, 'ja-JP', jaOverlay)
    const loaded = loadTranslations(root, 'ja-JP')
    assert.equal(loaded.locale, 'ja-JP')
    assert.equal(loaded.docstrings[`${method.mount}#${method.name}`], '日本語の docstring')
    assert.equal(loaded.paramDescriptions[`${method.mount}#${method.name}`][param.name], '日本語のパラメータ説明')
    assert.equal(loaded.transportParameters, '日本語のトランスポート説明。')
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('English source provenance sidecar is strict and validates identities/plumbing params', () => {
  const root = copyFixtureMeta()
  try {
    const {pages} = loadPages(root)
    const method = pages.find(page => page.kind === 'method')
    const param = method.params.find(candidate => !candidate.plumbing)
    const plumbingPage = pages.find(page => page.kind === 'method' && page.params.some(candidate => candidate.plumbing))
    const plumbing = plumbingPage.params.find(candidate => candidate.plumbing)
    const writeEnglishProvenanceRaw = value => {
      const file = path.join(root, 'i18n', 'en.provenance.json')
      fs.mkdirSync(path.dirname(file), {recursive: true})
      fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
    }
    writeEnglishProvenanceRaw({
      schemaVersion: '1.0',
      locale: 'en',
      entries: {
        [`summary:${pages[0].slug}`]: {provenance: 'reviewed'},
        [`docstring:${method.mount}#${method.name}`]: {provenance: 'agent_proposed', origin: 'polish'},
        [`param:${method.mount}#${method.name}#${param.name}`]: {provenance: 'seed'},
      },
    })
    const loaded = loadEnglishProvenance(root, {pages})
    assert.equal(loaded.entries[`summary:${pages[0].slug}`].provenance, 'reviewed')
    assert.equal(loaded.entries[`docstring:${method.mount}#${method.name}`].provenance, 'agent_proposed')
    assert.equal(loaded.entries[`param:${method.mount}#${method.name}#${param.name}`].provenance, 'seed')
    for (const [label, doc, pattern] of [
      ['unknown schema field', {schemaVersion: '1.0', locale: 'en', entries: {}, extra: 1}, /CLOUD_SDK_EN_PROVENANCE_SCHEMA_INVALID/],
      ['bad provenance value', {schemaVersion: '1.0', locale: 'en', entries: {[`summary:${pages[0].slug}`]: {provenance: 'reviewed!'}}}, /CLOUD_SDK_EN_PROVENANCE_SCHEMA_INVALID/],
      ['unknown identity', {schemaVersion: '1.0', locale: 'en', entries: {'param:invented#method#x': {provenance: 'seed'}}}, /CLOUD_SDK_EN_PROVENANCE_UNKNOWN_KEY/],
      ['plumbing param', {schemaVersion: '1.0', locale: 'en', entries: {[`param:${plumbingPage.mount}#${plumbingPage.name}#${plumbing.name}`]: {provenance: 'seed'}}}, /CLOUD_SDK_EN_PROVENANCE_UNKNOWN_KEY/],
    ]) {
      writeEnglishProvenanceRaw(doc)
      assert.throws(() => loadEnglishProvenance(root, {pages}), pattern, label)
    }
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('P3b resolver renders localized summary/docstring/params/transport for both locales and fails closed on missing fields', () => {
  const root = copyFixtureMeta()
  try {
    const {pages} = loadPages(root)
    p3bFixture.writeReviewedEnglishOverlay(root, p3bFixture.buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: false}))
    const zh = p3bFixture.writeFullTranslations(root, {locale: 'zh-CN', translate: text => `【中文】${text}`})
    const ja = p3bFixture.writeFullTranslations(root, {locale: 'ja-JP', translate: text => `【日本語】${text}`})
    const englishOverlay = loadEnglishOverlay(root, {pages})
    const zhTranslations = loadTranslations(root, 'zh-CN', {pages})
    const jaTranslations = loadTranslations(root, 'ja-JP', {pages})
    const cloneMethod = pages.find(page => page.kind === 'method' && page.name === 'clone')
    const plainMethod = pages.find(page => page.kind === 'method' && page.docstring === null && !englishOverlay.docstrings[`${page.mount}#${page.name}`])
    const hub = pages.find(page => page.kind === 'service')

    for (const [locale, translations, marker, built] of [
      ['zh-CN', zhTranslations, '【中文】', zh],
      ['ja-JP', jaTranslations, '【日本語】', ja],
    ]) {
      const prose = resolvePageProse(cloneMethod, locale, {
        translations,
        englishOverlay,
        translationScope: 'full',
      })
      assert.ok(prose.summary.startsWith(marker))
      assert.equal(prose.docstring, built.overlay.docstrings['notebooks#clone'])
      assert.equal(prose.paramDescriptions.notebook_id, built.overlay.paramDescriptions['notebooks#clone'].notebook_id)
      assert.equal(prose.sources.summary, 'translation')
      assert.equal(prose.sources.docstring, 'translation')
      const plain = resolvePageProse(plainMethod, locale, {translations, englishOverlay, translationScope: 'full'})
      assert.equal(plain.docstring, null, 'methods with no docstring source render none')
      const hubProse = resolvePageProse(hub, locale, {translations, englishOverlay, translationScope: 'full'})
      assert.equal(hubProse.docstring, built.overlay.docstrings[hub.mount])
      const transport = resolveTransportParameters({
        fragments: {transportParameters: 'English transport prose.'},
        locale,
        translations,
        translationScope: 'full',
      })
      assert.equal(transport, built.overlay.transportParameters)
    }

    // Missing translations fail closed with the exact section/key.
    const missing = structuredClone(cloneMethod)
    assert.throws(
      () => resolvePageProse(cloneMethod, 'zh-CN', {
        translations: {...zhTranslations, transportParameters: undefined, docstrings: {}},
        englishOverlay,
        translationScope: 'full',
      }),
      /CLOUD_SDK_TRANSLATION_MISSING: zh-CN: docstrings\[notebooks#clone\]/,
    )
    assert.throws(
      () => resolveTransportParameters({
        fragments: {transportParameters: 'English transport prose.'},
        locale: 'ja-JP',
        translations: {...jaTranslations, transportParameters: undefined},
        translationScope: 'full',
      }),
      /CLOUD_SDK_TRANSLATION_MISSING: ja-JP: transportParameters/,
    )
    assert.equal(missing.name, cloneMethod.name)

    // Legacy summary-only scope keeps the old fallback semantics byte-identical.
    const legacy = resolvePageProse(cloneMethod, 'zh-CN', {
      translations: zhLegacyTranslations(root),
      englishOverlay,
      translationScope: 'summaries',
    })
    assert.equal(legacy.summary, zhLegacyTranslations(root).summaries[cloneMethod.slug])
    assert.equal(legacy.docstring, cloneMethod.docstring)
    assert.deepEqual(legacy.paramDescriptions, {})
    assert.equal(
      resolveTransportParameters({fragments: {transportParameters: 'English transport prose.'}, locale: 'zh-CN', translations: zhTranslations, translationScope: 'summaries'}),
      'English transport prose.',
    )
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

function zhLegacyTranslations(root) {
  const {pages} = loadPages(root)
  const summaries = {}
  for (const [index, page] of pages.entries()) summaries[page.slug] = `中文摘要 ${index}`
  return {locale: 'zh-CN', summaries}
}
