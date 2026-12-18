'use strict'

// Fragment loading and publication-contract checks for the cloud-sdk reference
// (the zilliz-sdk Python lane, design/13 §5 + design/15).
//
// One fragment file is the source of truth for one published page:
// meta/landing.json for the manual landing page,
// meta/services/<mount-path>.json for each client hub page (one per client,
// root or nested — the pymilvus class-page analog), and
// meta/services/<mount-path>/<method>.json for each method page (one per
// skeleton method, the pymilvus method-page analog; <mount-path> is the
// dotted mount with dots turned into slashes). The mechanical fields (params,
// HTTP triples, pagination, iter pairing, returns, the method page's
// docstring body) are copied from the pinned skeleton by
// scripts/bootstrap-from-skeleton.mjs; the parity suite compares them against
// meta/upstream/cloud-sdk-upstream-skeleton.json and computes the rest
// anchors against the REST fragment universe.
//
// The lane is narrower than REST/CLI on purpose (design/15 §5.1): no
// titles.json (the mount/name is the slug for every locale), no dual-target
// or release-track metadata, and P0 publishes English only (`localizedSites:
// []` in the manual registry; zh-CN is the P3 flip). The zh-CN prose will
// live in meta/i18n/zh-CN.json as an overlay keyed by the English summary
// string — the loader already accepts it so the P3 flip is a data change,
// but a missing overlay fails closed at generation time.

const fs = require('node:fs')
const path = require('node:path')
const Ajv2020 = require('ajv/dist/2020')

const CONTRACTS_DIR = path.join(__dirname, 'contracts')
const META_DIR = path.join(__dirname, 'meta')

const pageSchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cloud-sdk-page-fragment.schema.json'), 'utf8'))
const inventorySchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cloud-sdk-fragment-inventory.schema.json'), 'utf8'))
const categoriesSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['schemaVersion', 'landing', 'categories'],
  properties: {
    schemaVersion: {const: '1.0'},
    landing: {
      type: 'object',
      additionalProperties: false,
      required: ['documentId', 'labels'],
      properties: {
        documentId: {type: 'string', minLength: 1},
        labels: {type: 'object', additionalProperties: false, required: ['en', 'zh-CN'], properties: {en: {type: 'string', minLength: 1}, 'zh-CN': {type: 'string', minLength: 1}}},
      },
    },
    categories: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['dir', 'labels'],
        properties: {
          dir: {enum: ['global-plane', 'region-plane', 'data-plane']},
          labels: {type: 'object', additionalProperties: false, required: ['en', 'zh-CN'], properties: {en: {type: 'string', minLength: 1}, 'zh-CN': {type: 'string', minLength: 1}}},
        },
      },
    },
  },
}

// P0 publishes English only (D8 defers ja-JP; `localizedSites: []` in the
// registry keeps cloud-sdk out of translation units and landing reconciliation
// until the P3 zh flip adds the zh-CN root here).
const LOCALE_ROOTS = Object.freeze({
  en: 'content/en/reference/cloud-sdk',
})
const LOCALES = Object.freeze(['en'])
const SUPPORTED_LOCALES = Object.freeze(['en'])
const TRANSLATED_LOCALES = Object.freeze([])

const PLANE_CATEGORIES = Object.freeze({
  global: 'global-plane',
  region: 'region-plane',
  data: 'data-plane',
})

const validatePage = new Ajv2020({allErrors: true, strict: false}).compile(pageSchema)
const validateInventory = new Ajv2020({allErrors: true, strict: false}).compile(inventorySchema)
const validateCategories = new Ajv2020({allErrors: true, strict: false}).compile(categoriesSchema)

function fail(code, message) {
  throw new Error(`${code}: ${message}`)
}

function formatAjvErrors(validate) {
  return validate.errors.map(error => `${error.instancePath || '/'} ${error.message}`).join('; ')
}

function assertPageShape(page, label) {
  if (!validatePage(page)) fail('CLOUD_SDK_FRAGMENT_SCHEMA_INVALID', `${label}: ${formatAjvErrors(validatePage)}`)
}

function assertInventoryShape(inventory, label = 'fragment-inventory.json') {
  if (!validateInventory(inventory)) fail('CLOUD_SDK_INVENTORY_SCHEMA_INVALID', `${label}: ${formatAjvErrors(validateInventory)}`)
}

function mountPath(mount) {
  return mount.replace(/\./g, '/')
}

function pageIdentity(page) {
  return page.kind === 'method' ? `${page.mount}#${page.name}` : page.mount
}

function fragmentPathFor(page) {
  if (page.kind === 'landing') return 'landing.json'
  if (page.kind === 'method') return `services/${mountPath(page.mount)}/${page.name}.json`
  return `services/${mountPath(page.mount)}.json`
}

function outputPathFor(page) {
  return page.file
}

// The upstream docstring body after its first non-empty line (mechanical:
// parity byte-compares a method page's `docstring` against this, so the
// bootstrap and parity must agree on the exact rule). Null when the
// docstring is single-line.
function docstringBody(docstring) {
  if (!docstring) return null
  const lines = docstring.split('\n')
  const first = lines.findIndex(line => line.trim() !== '')
  if (first === -1) return null
  const rest = lines.slice(first + 1).join('\n').trim()
  return rest || null
}

function loadCategories(categoriesPath = path.join(META_DIR, 'categories.json')) {
  let categories
  try {
    categories = JSON.parse(fs.readFileSync(categoriesPath, 'utf8'))
  } catch (error) {
    fail('CLOUD_SDK_CATEGORIES_INVALID', `${categoriesPath}: ${error.message}`)
  }
  if (!validateCategories(categories)) fail('CLOUD_SDK_CATEGORIES_INVALID', formatAjvErrors(validateCategories))
  const dirs = categories.categories.map(category => category.dir)
  if (new Set(dirs).size !== dirs.length) fail('CLOUD_SDK_CATEGORIES_DUPLICATE', dirs.join(', '))
  return categories
}

// Recursively collects the JSON fragments under `services/` (hub pages and
// method pages live side by side with client subdirectories) as paths
// relative to `servicesRoot`, in POSIX form.
function collectServiceFragments(servicesRoot) {
  const files = []
  const walk = (directory, prefix = '') => {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true}).sort((left, right) => left.name.localeCompare(right.name, 'en'))) {
      if (entry.isDirectory()) walk(path.join(directory, entry.name), prefix ? `${prefix}/${entry.name}` : entry.name)
      else if (entry.name.endsWith('.json')) files.push(prefix ? `${prefix}/${entry.name}` : entry.name)
    }
  }
  walk(servicesRoot)
  return files
}

function loadPages(fragmentRoot = META_DIR) {
  if (!fs.existsSync(fragmentRoot)) fail('CLOUD_SDK_FRAGMENT_ROOT_MISSING', fragmentRoot)
  const landingPath = path.join(fragmentRoot, 'landing.json')
  if (!fs.existsSync(landingPath)) fail('CLOUD_SDK_LANDING_FRAGMENT_MISSING', landingPath)
  const files = [landingPath]
  const servicesRoot = path.join(fragmentRoot, 'services')
  if (!fs.existsSync(servicesRoot)) fail('CLOUD_SDK_SERVICES_ROOT_MISSING', servicesRoot)
  files.push(...collectServiceFragments(servicesRoot).map(relative => path.join(servicesRoot, relative)))
  const pages = []
  const identities = new Map()
  const identityPages = new Map()
  const slugs = new Map()
  const orders = new Set()
  for (const file of files) {
    const relative = path.relative(fragmentRoot, file).split(path.sep).join('/')
    const page = JSON.parse(fs.readFileSync(file, 'utf8'))
    assertPageShape(page, relative)
    if (fragmentPathFor(page) !== relative) {
      fail('CLOUD_SDK_FRAGMENT_FILE_NAME', `${relative}: expected ${fragmentPathFor(page)}`)
    }
    if (page.kind === 'landing' && page.mount !== 'index') {
      fail('CLOUD_SDK_LANDING_MOUNT', `${relative}: landing mount must be index`)
    }
    if (page.kind === 'service' && page.file !== `services/${mountPath(page.mount)}.md`) {
      fail('CLOUD_SDK_FRAGMENT_FILE_NAME', `${relative}: service file must be services/${mountPath(page.mount)}.md`)
    }
    if (page.kind === 'method' && page.file !== `services/${mountPath(page.mount)}/${page.name}.md`) {
      fail('CLOUD_SDK_FRAGMENT_FILE_NAME', `${relative}: method file must be services/${mountPath(page.mount)}/${page.name}.md`)
    }
    const identity = pageIdentity(page)
    if (identities.has(identity)) fail('CLOUD_SDK_FRAGMENT_IDENTITY_DUPLICATE', `${identity} (${identities.get(identity)} and ${relative})`)
    identities.set(identity, relative)
    identityPages.set(identity, page)
    if (slugs.has(page.slug)) fail('CLOUD_SDK_FRAGMENT_SLUG_DUPLICATE', `${page.slug} (${slugs.get(page.slug)} and ${relative})`)
    slugs.set(page.slug, relative)
    if (orders.has(page.order)) fail('CLOUD_SDK_FRAGMENT_ORDER_DUPLICATE', `${page.order} is used twice`)
    orders.add(page.order)
    pages.push(page)
  }
  const landingPages = pages.filter(page => page.kind === 'landing')
  if (landingPages.length !== 1) fail('CLOUD_SDK_LANDING_FRAGMENT_COUNT', String(landingPages.length))
  // Hub integrity: a method page without its client hub, or a nested hub
  // without its parent, would generate a page the sidebar silently drops
  // (parity catches it on master, but the refresh's generation smoke gate
  // and the dev build never run parity) — fail closed here.
  const hubMounts = new Set(pages.filter(page => page.kind === 'service').map(page => page.mount))
  for (const page of pages) {
    if (page.kind === 'method' && !hubMounts.has(page.mount)) {
      fail('CLOUD_SDK_FRAGMENT_HUB_MISSING', `${pageIdentity(page)}: no hub fragment for ${page.mount}`)
    }
    if (page.kind === 'service' && page.mount.includes('.')) {
      const parent = page.mount.split('.').slice(0, -1).join('.')
      if (!hubMounts.has(parent)) fail('CLOUD_SDK_FRAGMENT_HUB_MISSING', `${page.mount}: no hub fragment for parent ${parent}`)
    }
  }
  pages.sort((left, right) => (left.kind === 'landing' ? 0 : 1) - (right.kind === 'landing' ? 0 : 1) || left.order - right.order)
  return {pages, byIdentity: identityPages}
}

// Release-channel vocabulary for the per-page gate (fragment `nextChannel`),
// shared with cloudSdkGen.js and the manuals/derive presentation layer.
// Greenfield references stage whole-manual on NEXT (terraform P0 precedent);
// promotion is a reviewed master PR that deletes the fragment fields.
const NEXT_CHANNEL_VOCABULARY = Object.freeze({
  include: 'next',
})

function resolveNextChannel(page) {
  if (page.nextChannel === undefined) return null
  const channel = NEXT_CHANNEL_VOCABULARY[page.nextChannel]
  if (channel === undefined) {
    fail(
      'CLOUD_SDK_NEXT_CHANNEL_INVALID',
      `${page.mount}: nextChannel ${JSON.stringify(page.nextChannel)}; vocabulary is ${Object.keys(NEXT_CHANNEL_VOCABULARY).join(', ')}`,
    )
  }
  return channel
}

/** Release channel of the manual's landing page, the signal the reference
 * navigation derives its `landingChannel` entry flag from. */
function readCloudSdkLandingGate(fragmentRoot = META_DIR) {
  const landingPath = path.join(fragmentRoot, 'landing.json')
  if (!fs.existsSync(landingPath)) fail('CLOUD_SDK_LANDING_FRAGMENT_MISSING', landingPath)
  const page = JSON.parse(fs.readFileSync(landingPath, 'utf8'))
  assertPageShape(page, 'landing.json')
  return resolveNextChannel(page)
}

// zh-CN overlay (P3): summaries keyed by page slug, method summaries keyed by
// `<mount>#<method>` (docstrings repeat across services far less than schema
// descriptions do, so path keys stay readable). Loading here keeps the P3
// flip a data change; completeness is asserted by the generator when the
// locale is actually generated.
function translationsPath(fragmentRoot, locale) {
  return path.join(fragmentRoot, 'i18n', `${locale}.json`)
}

function loadTranslations(fragmentRoot, locale) {
  const file = translationsPath(fragmentRoot, locale)
  if (!fs.existsSync(file)) return null
  const value = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (value.locale !== locale) fail('CLOUD_SDK_TRANSLATION_LOCALE', `${file}: ${value.locale}`)
  for (const key of ['summaries', 'methodSummaries']) {
    if (value[key] !== undefined && (typeof value[key] !== 'object' || Array.isArray(value[key]))) {
      fail('CLOUD_SDK_TRANSLATION_SECTION', `${file}: ${key}`)
    }
  }
  return value
}

function pageSummary(page, locale, translations) {
  if (locale === 'en') return page.summary
  return translations.summaries[page.slug]
}

function methodSummary(page, locale, translations) {
  if (locale === 'en') return page.summary
  return translations.methodSummaries[`${page.mount}#${page.name}`]
}

function buildInventory(pages, localeRoots = LOCALE_ROOTS) {
  return {
    schemaVersion: '1.0',
    pageCount: pages.length,
    locales: Object.fromEntries(Object.entries(localeRoots).map(([locale, root]) => [locale, {root}])),
    pages: pages.map(page => ({
      filePath: outputPathFor(page),
      kind: page.kind,
      mount: page.mount,
      slug: page.slug,
      fragment: fragmentPathFor(page),
      order: page.order,
    })),
  }
}

function assertInventoryMatches(inventory, pages, localeRoots = LOCALE_ROOTS) {
  assertInventoryShape(inventory)
  const expected = buildInventory(pages, localeRoots)
  const expectedRoots = expected.locales
  const actualRoots = inventory.locales
  if (Object.keys(actualRoots).length !== Object.keys(expectedRoots).length) {
    fail('CLOUD_SDK_INVENTORY_LOCALE_ROOTS', JSON.stringify(actualRoots))
  }
  for (const [locale, root] of Object.entries(expectedRoots)) {
    if (actualRoots[locale]?.root !== root.root) fail('CLOUD_SDK_INVENTORY_LOCALE_ROOT', `${locale}: ${actualRoots[locale]?.root}`)
  }
  const bySlug = new Map(inventory.pages.map(page => [page.slug, page]))
  if (bySlug.size !== inventory.pages.length) fail('CLOUD_SDK_INVENTORY_PAGE_DUPLICATE', 'inventory pages must be slug-unique')
  for (const page of expected.pages) {
    const recorded = bySlug.get(page.slug)
    if (!recorded) fail('CLOUD_SDK_INVENTORY_ORPHAN', `${page.slug} is generated but not inventoried`)
    if (JSON.stringify(recorded) !== JSON.stringify(page)) {
      fail('CLOUD_SDK_INVENTORY_MISMATCH', `${page.slug}: inventory entry differs from fragments`)
    }
    bySlug.delete(page.slug)
  }
  if (bySlug.size > 0) fail('CLOUD_SDK_INVENTORY_ORPHAN', `inventory lists unknown pages: ${[...bySlug.keys()].join(', ')}`)
  if (inventory.pageCount !== expected.pageCount || inventory.pageCount !== inventory.pages.length) {
    fail('CLOUD_SDK_INVENTORY_PAGE_COUNT', `inventory declares ${inventory.pageCount}, fragments define ${expected.pageCount}`)
  }
  return expected
}

module.exports = {
  LOCALES,
  LOCALE_ROOTS,
  META_DIR,
  NEXT_CHANNEL_VOCABULARY,
  PLANE_CATEGORIES,
  SUPPORTED_LOCALES,
  TRANSLATED_LOCALES,
  assertInventoryMatches,
  assertInventoryShape,
  buildInventory,
  collectServiceFragments,
  docstringBody,
  fragmentPathFor,
  loadCategories,
  loadPages,
  loadTranslations,
  methodSummary,
  mountPath,
  outputPathFor,
  pageIdentity,
  pageSummary,
  readCloudSdkLandingGate,
  resolveNextChannel,
}
