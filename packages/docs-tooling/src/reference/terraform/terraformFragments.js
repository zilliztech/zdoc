'use strict'

// Fragment loading and publication-contract checks for the Terraform reference.
//
// One fragment file is the source of truth for one published page:
// meta/provider.json for the provider landing page and
// meta/{resources,data-sources}/<name>.json for the rest. The structural fields
// (attribute names, types, nesting, required/optional/computed/sensitive/
// deprecated) are mechanically derived from the pinned release's
// `terraform providers schema -json` output; the schema-parity gate compares
// them against meta/upstream/terraform-upstream-skeleton.json.
//
// Terraform is simpler than REST and CLI in two ways:
//  - No titles.json: the page name is the slug for every locale.
//  - No dual-target / plane / release-track metadata: one provider, one track.
//
// The zh-CN prose lives in meta/i18n/zh-CN.json, keyed by the English string
// (schema descriptions repeat across pages, so a path-keyed overlay would store
// the same translation many times). Completeness is fail-closed before
// generation: every page summary and every non-empty description must have a
// translation when the locale is generated.

const fs = require('node:fs')
const path = require('node:path')
const Ajv2020 = require('ajv/dist/2020')

const CONTRACTS_DIR = path.join(__dirname, 'contracts')
const META_DIR = path.join(__dirname, 'meta')

const pageSchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'terraform-page-fragment.schema.json'), 'utf8'))
const inventorySchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'terraform-fragment-inventory.schema.json'), 'utf8'))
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
        // The generator falls back to `en` for a missing locale label, so
        // `zh-CN` (P3) and `ja-JP` (PR-11) stay optional properties; the
        // committed file carries both.
        labels: {
          type: 'object',
          additionalProperties: false,
          required: ['en', 'zh-CN'],
          properties: {
            en: {type: 'string', minLength: 1},
            'zh-CN': {type: 'string', minLength: 1},
            'ja-JP': {type: 'string', minLength: 1},
          },
        },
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
          dir: {enum: ['resources', 'data-sources']},
          labels: {
            type: 'object',
            additionalProperties: false,
            required: ['en', 'zh-CN'],
            properties: {
              en: {type: 'string', minLength: 1},
              'zh-CN': {type: 'string', minLength: 1},
              'ja-JP': {type: 'string', minLength: 1},
            },
          },
        },
      },
    },
  },
}

// Locales generate from the same fragments: English from the fragments' own
// prose, zh-CN and ja-JP from meta/i18n/<locale>.json (fail-closed
// completeness + the derivation-manifest hash). zh-CN is the committed
// default; ja-JP (H14, PR-11) is wired through every publication surface but
// stays dormant until the lane config adds `ja-JP` to `translation.locales`
// together with a complete ja overlay — the same fail-closed gate as zh-CN.
// Like the CLI/cloud-sdk lanes, the ja pages ride the Docusaurus i18n tree
// (`EXTRA_LOCALE_ROOTS`) rather than `content/<site>`; `LOCALE_ROOTS` keeps
// only the content-tree locales so the committed fragment inventory and every
// disabled-path output stay byte-identical.
const LOCALE_ROOTS = Object.freeze({
  en: 'content/en/reference/terraform',
  'zh-CN': 'content/zh-CN/reference/terraform',
})
const EXTRA_LOCALE_ROOTS = Object.freeze({
  'ja-JP': 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/terraform',
})
const LOCALES = Object.freeze(['en', 'zh-CN'])
const SUPPORTED_LOCALES = Object.freeze(['en', 'zh-CN', 'ja-JP'])
const TRANSLATED_LOCALES = Object.freeze(['zh-CN', 'ja-JP'])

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
  if (!validatePage(page)) fail('TERRAFORM_FRAGMENT_SCHEMA_INVALID', `${label}: ${formatAjvErrors(validatePage)}`)
}

function assertInventoryShape(inventory, label = 'fragment-inventory.json') {
  if (!validateInventory(inventory)) fail('TERRAFORM_INVENTORY_SCHEMA_INVALID', `${label}: ${formatAjvErrors(validateInventory)}`)
}

function fragmentPathFor(page) {
  if (page.kind === 'provider') return 'provider.json'
  return `${page.kind === 'resource' ? 'resources' : 'data-sources'}/${page.name}.json`
}

function outputPathFor(page) {
  return page.file
}

function walkAttributes(attributes, visit, prefix = '') {
  for (const attribute of attributes) {
    const attributePath = prefix ? `${prefix}.${attribute.name}` : attribute.name
    visit(attribute, attributePath)
    if (attribute.attributes) walkAttributes(attribute.attributes, visit, attributePath)
    if (attribute.blocks) walkAttributes(attribute.blocks, visit, attributePath)
  }
}

function examplePathFor(page) {
  return page.example ? page.example.file : null
}

function loadPages(fragmentRoot = META_DIR) {
  if (!fs.existsSync(fragmentRoot)) fail('TERRAFORM_FRAGMENT_ROOT_MISSING', fragmentRoot)
  const providerPath = path.join(fragmentRoot, 'provider.json')
  if (!fs.existsSync(providerPath)) fail('TERRAFORM_PROVIDER_FRAGMENT_MISSING', providerPath)
  const files = [providerPath]
  for (const directory of ['resources', 'data-sources']) {
    const root = path.join(fragmentRoot, directory)
    if (!fs.existsSync(root)) continue
    for (const name of fs.readdirSync(root).sort()) {
      if (name.endsWith('.json')) files.push(path.join(root, name))
    }
  }
  const pages = []
  const names = new Map()
  const slugs = new Map()
  const orders = new Map()
  for (const file of files) {
    const relative = path.relative(fragmentRoot, file).split(path.sep).join('/')
    const page = JSON.parse(fs.readFileSync(file, 'utf8'))
    assertPageShape(page, relative)
    if (fragmentPathFor(page) !== relative) {
      fail('TERRAFORM_FRAGMENT_FILE_NAME', `${relative}: expected ${fragmentPathFor(page)}`)
    }
    const expectedDirectory = page.kind === 'provider' ? 'provider.json' : page.kind === 'resource' ? 'resources' : 'data-sources'
    if (expectedDirectory !== 'provider.json' && !relative.startsWith(`${expectedDirectory}/`)) {
      fail('TERRAFORM_FRAGMENT_KIND_MISMATCH', `${relative}: ${page.kind} fragment outside ${expectedDirectory}/`)
    }
    const identity = `${page.kind}:${page.name}`
    if (names.has(identity)) fail('TERRAFORM_FRAGMENT_NAME_DUPLICATE', `${identity} (${names.get(identity)} and ${relative})`)
    names.set(identity, relative)
    if (slugs.has(page.slug)) fail('TERRAFORM_FRAGMENT_SLUG_DUPLICATE', `${page.slug} (${slugs.get(page.slug)} and ${relative})`)
    slugs.set(page.slug, relative)
    const orderKey = page.kind === 'provider' ? 'provider' : page.kind
    const seen = orders.get(orderKey) ?? new Set()
    if (seen.has(page.order)) fail('TERRAFORM_FRAGMENT_ORDER_DUPLICATE', `${orderKey}: ${page.order} is used twice`)
    seen.add(page.order)
    orders.set(orderKey, seen)
    let example
    if (page.example) {
      const examplePath = path.join(fragmentRoot, page.example.file)
      if (!fs.existsSync(examplePath) || !fs.statSync(examplePath).isFile()) {
        fail('TERRAFORM_FRAGMENT_EXAMPLE_MISSING', `${relative}: ${page.example.file}`)
      }
      example = fs.readFileSync(examplePath, 'utf8').replace(/\s+$/, '')
    }
    pages.push({...page, exampleCode: example})
  }
  const providerPages = pages.filter(page => page.kind === 'provider')
  if (providerPages.length !== 1) fail('TERRAFORM_PROVIDER_FRAGMENT_COUNT', String(providerPages.length))
  pages.sort((left, right) => {
    const rank = page => (page.kind === 'provider' ? 0 : page.kind === 'resource' ? 1 : 2)
    return rank(left) - rank(right) || left.order - right.order
  })
  return {pages, byName: new Map(pages.map(page => [`${page.kind}:${page.name}`, page]))}
}

function loadCategories(categoriesPath = path.join(META_DIR, 'categories.json')) {
  let categories
  try {
    categories = JSON.parse(fs.readFileSync(categoriesPath, 'utf8'))
  } catch (error) {
    fail('TERRAFORM_CATEGORIES_INVALID', `${categoriesPath}: ${error.message}`)
  }
  if (!validateCategories(categories)) fail('TERRAFORM_CATEGORIES_INVALID', formatAjvErrors(validateCategories))
  return categories
}

function translationsPath(fragmentRoot, locale) {
  return path.join(fragmentRoot, 'i18n', `${locale}.json`)
}

function loadTranslations(fragmentRoot, locale) {
  const file = translationsPath(fragmentRoot, locale)
  if (!fs.existsSync(file)) return null
  const value = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (value.locale !== locale) fail('TERRAFORM_TRANSLATION_LOCALE', `${file}: ${value.locale}`)
  if (!value.summaries || typeof value.summaries !== 'object' || Array.isArray(value.summaries)) {
    fail('TERRAFORM_TRANSLATION_SUMMARIES', file)
  }
  if (value.descriptions !== undefined && (typeof value.descriptions !== 'object' || Array.isArray(value.descriptions))) {
    fail('TERRAFORM_TRANSLATION_DESCRIPTIONS', file)
  }
  if (value.identityDescriptions !== undefined && typeof value.identityDescriptions !== 'boolean') {
    fail('TERRAFORM_TRANSLATION_DESCRIPTIONS', `${file}: identityDescriptions must be a boolean`)
  }
  return value
}

// PR-9 (H13): attribute descriptions are keyed by the stable
// `<page-slug>#<attribute-path>` identity instead of the English source
// string. Overlays without `identityDescriptions` keep the legacy
// English-string keying and stay readable (the next stage/apply run migrates
// them into the identity format).
function isIdentityDescriptions(translations) {
  return translations?.identityDescriptions === true
}

function descriptionIdentityKey(pageSlug, attributePath) {
  return `${pageSlug}#${attributePath}`
}

function assertTranslationsComplete(pages, translations, locale) {
  if (!translations) fail('TERRAFORM_TRANSLATION_MISSING', locale)
  const identity = isIdentityDescriptions(translations)
  const summaries = translations.summaries ?? {}
  const descriptions = translations.descriptions ?? {}
  const missing = []
  for (const page of pages) {
    if (typeof summaries[page.slug] !== 'string' || summaries[page.slug].trim() === '') {
      missing.push(`${page.slug} summary`)
    }
    walkAttributes([...(page.attributes ?? []), ...(page.blocks ?? [])], (attribute, attributePath) => {
      if (!attribute.description) return
      const key = identity ? descriptionIdentityKey(page.slug, attributePath) : attribute.description
      if (typeof descriptions[key] !== 'string') {
        missing.push(identity ? `${page.name}.${attributePath} description` : `${page.name}.${attribute.name} description`)
      }
    })
  }
  if (missing.length > 0) {
    fail('TERRAFORM_TRANSLATION_INCOMPLETE', `${locale}: ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? ` (+${missing.length - 5})` : ''}`)
  }
}

function pageSummary(page, locale, translations) {
  if (locale === 'en') return page.summary
  return translations.summaries[page.slug]
}

function attributeDescription(attribute, locale, translations, identity = null) {
  if (locale === 'en') return attribute.description
  if (!attribute.description) return ''
  if (identity !== null) return translations.descriptions[identity] ?? ''
  return translations.descriptions[attribute.description] ?? ''
}

// Release-channel vocabulary for the per-page gate (fragment `nextChannel`),
// shared with terraformGen.js and the manuals/derive presentation layer.
// `include` stages the page on the NEXT release channel only; promotion is a
// reviewed master PR that deletes the fragment field and regenerates.
const NEXT_CHANNEL_VOCABULARY = Object.freeze({
  include: 'next',
})

function resolveNextChannel(page) {
  if (page.nextChannel === undefined) return null
  const channel = NEXT_CHANNEL_VOCABULARY[page.nextChannel]
  if (channel === undefined) {
    fail(
      'TERRAFORM_NEXT_CHANNEL_INVALID',
      `${page.name}: nextChannel ${JSON.stringify(page.nextChannel)}; vocabulary is ${Object.keys(NEXT_CHANNEL_VOCABULARY).join(', ')}`,
    )
  }
  return channel
}

/** Release channel of the manual's landing page (the provider fragment), the
 * signal the reference navigation derives its `landingChannel` entry flag
 * from. Loads and schema-validates only provider.json. */
function readTerraformLandingGate(fragmentRoot = META_DIR) {
  const providerPath = path.join(fragmentRoot, 'provider.json')
  if (!fs.existsSync(providerPath)) fail('TERRAFORM_PROVIDER_FRAGMENT_MISSING', providerPath)
  const page = JSON.parse(fs.readFileSync(providerPath, 'utf8'))
  assertPageShape(page, 'provider.json')
  return resolveNextChannel(page)
}

function buildInventory(pages, localeRoots = LOCALE_ROOTS) {
  return {
    schemaVersion: '1.0',
    pageCount: pages.length,
    locales: Object.fromEntries(Object.entries(localeRoots).map(([locale, root]) => [locale, {root}])),
    pages: pages.map(page => ({
      filePath: outputPathFor(page),
      kind: page.kind,
      name: page.name,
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
    fail('TERRAFORM_INVENTORY_LOCALE_ROOTS', JSON.stringify(actualRoots))
  }
  for (const [locale, root] of Object.entries(expectedRoots)) {
    if (actualRoots[locale]?.root !== root.root) fail('TERRAFORM_INVENTORY_LOCALE_ROOT', `${locale}: ${actualRoots[locale]?.root}`)
  }
  const bySlug = new Map(inventory.pages.map(page => [page.slug, page]))
  if (bySlug.size !== inventory.pages.length) fail('TERRAFORM_INVENTORY_PAGE_DUPLICATE', 'inventory pages must be slug-unique')
  for (const page of expected.pages) {
    const recorded = bySlug.get(page.slug)
    if (!recorded) fail('TERRAFORM_INVENTORY_ORPHAN', `${page.slug} is generated but not inventoried`)
    if (JSON.stringify(recorded) !== JSON.stringify(page)) {
      fail('TERRAFORM_INVENTORY_MISMATCH', `${page.slug}: inventory entry differs from fragments`)
    }
    bySlug.delete(page.slug)
  }
  if (bySlug.size > 0) fail('TERRAFORM_INVENTORY_ORPHAN', `inventory lists unknown pages: ${[...bySlug.keys()].join(', ')}`)
  if (inventory.pageCount !== expected.pageCount || inventory.pageCount !== inventory.pages.length) {
    fail('TERRAFORM_INVENTORY_PAGE_COUNT', `inventory declares ${inventory.pageCount}, fragments define ${expected.pageCount}`)
  }
  return expected
}

module.exports = {
  EXTRA_LOCALE_ROOTS,
  LOCALES,
  LOCALE_ROOTS,
  META_DIR,
  NEXT_CHANNEL_VOCABULARY,
  SUPPORTED_LOCALES,
  TRANSLATED_LOCALES,
  assertInventoryMatches,
  assertInventoryShape,
  assertTranslationsComplete,
  attributeDescription,
  buildInventory,
  descriptionIdentityKey,
  fragmentPathFor,
  isIdentityDescriptions,
  loadCategories,
  loadPages,
  loadTranslations,
  outputPathFor,
  pageSummary,
  readTerraformLandingGate,
  resolveNextChannel,
  walkAttributes,
}