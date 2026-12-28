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
// []` in the manual registry; zh-CN is the P3 flip). The zh-CN prose lives
// in meta/i18n/zh-CN.json as an overlay keyed by page slug — the loader
// already accepts it so the P3 flip is a data change, but a missing overlay
// fails closed at generation time. A reviewed English prose overlay may live
// beside it in meta/i18n/en.json; it is optional, strictly validated, and only
// replaces rendered narrative prose without changing any fragment mechanics.
// P3b extends the localized overlays beyond summaries to curated docstrings,
// per-parameter descriptions and the shared transport prose for zh-CN and
// ja-JP; the legacy summary-only shape stays the default until the lane scope
// flips, and ja-JP publication activation stays separate from this contract.

const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const Ajv2020 = require('ajv/dist/2020')

const CONTRACTS_DIR = path.join(__dirname, 'contracts')
const META_DIR = path.join(__dirname, 'meta')

const pageSchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cloud-sdk-page-fragment.schema.json'), 'utf8'))
const inventorySchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cloud-sdk-fragment-inventory.schema.json'), 'utf8'))
const englishOverlaySchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cloud-sdk-english-overlay.schema.json'), 'utf8'))
const translationOverlaySchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cloud-sdk-translation-overlay.schema.json'), 'utf8'))
const translationProvenanceSchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cloud-sdk-translation-provenance.schema.json'), 'utf8'))
const englishProvenanceSchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cloud-sdk-english-provenance.schema.json'), 'utf8'))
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

// P3: zh-CN rides the same fragment set with `meta/i18n/zh-CN.json` as the
// prose overlay. H.13/H.14 make ja-JP a same-batch locale too: P3b supports
// both translated locales through the same overlay contract, while the
// committed default locale set/inventory stays en + zh-CN until publication
// activation flips it (so existing output remains byte-identical).
const LOCALE_ROOTS = Object.freeze({
  en: 'content/en/reference/cloud-sdk',
  'zh-CN': 'content/zh-CN/reference/cloud-sdk',
})
const EXTRA_LOCALE_ROOTS = Object.freeze({
  // The docusaurus-i18n mirror of the English reference content root:
  // `current/<path relative to content/en/reference>`, matching the REST/CLI
  // ja output convention (current/api/..., current/cli/...).
  'ja-JP': 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cloud-sdk',
})
const LOCALES = Object.freeze(['en', 'zh-CN'])
const SUPPORTED_LOCALES = Object.freeze(['en', 'zh-CN', 'ja-JP'])
const TRANSLATED_LOCALES = Object.freeze(['zh-CN', 'ja-JP'])
const TRANSLATION_SCOPES = Object.freeze(['summaries', 'full'])

// P3b pilot scope (PR-8 production enablement): a pilot declares the
// deterministic in-scope subset of the P3b field universe for an authorized
// backfill run — `sections` (allowlist of the four overlay sections) and
// `pageSlugs` (page-slug prefix allowlist). An empty/absent pilot is the full
// universe and every consumer keeps its default behavior byte-identical.
// Every P3b consumer shares this one filter — the translation stage
// (planning + pending), the refresh gate, the generator completeness gate and
// the render-time resolver — so a pilot-authorized build is fail-closed
// inside its declared scope while out-of-scope fields keep their English
// source bytes until a later batch covers them.
const P3B_PILOT_SECTIONS = Object.freeze(['summaries', 'docstrings', 'paramDescriptions', 'transportParameters'])

function normalizeP3bPilot(pilot) {
  if (pilot === undefined || pilot === null) return null
  if (typeof pilot !== 'object' || Array.isArray(pilot)) {
    fail('CLOUD_SDK_TRANSLATION_PILOT_INVALID', 'pilot must be an object')
  }
  const unknown = Object.keys(pilot).filter(key => key !== 'sections' && key !== 'pageSlugs' && key !== 'page_slugs')
  if (unknown.length > 0) {
    fail('CLOUD_SDK_TRANSLATION_PILOT_INVALID', `pilot has unknown fields: ${unknown.sort().join(', ')}`)
  }
  const rawSections = pilot.sections
  const rawPageSlugs = pilot.pageSlugs ?? pilot.page_slugs
  const sections = Array.isArray(rawSections) ? [...rawSections] : []
  for (const section of sections) {
    if (!P3B_PILOT_SECTIONS.includes(section)) {
      fail('CLOUD_SDK_TRANSLATION_PILOT_INVALID', `pilot section ${JSON.stringify(String(section))} must be one of ${P3B_PILOT_SECTIONS.join(', ')}`)
    }
  }
  const pageSlugs = Array.isArray(rawPageSlugs) ? [...rawPageSlugs] : []
  for (const slug of pageSlugs) {
    if (typeof slug !== 'string' || slug.trim().length === 0) {
      fail('CLOUD_SDK_TRANSLATION_PILOT_INVALID', 'pilot pageSlugs must be non-empty strings')
    }
  }
  if (new Set(sections).size !== sections.length) {
    fail('CLOUD_SDK_TRANSLATION_PILOT_INVALID', 'pilot sections must be unique')
  }
  if (new Set(pageSlugs).size !== pageSlugs.length) {
    fail('CLOUD_SDK_TRANSLATION_PILOT_INVALID', 'pilot pageSlugs must be unique')
  }
  if (sections.length === 0 && pageSlugs.length === 0) return null
  return {
    sections: [...sections].sort(),
    pageSlugs: [...pageSlugs].sort(),
  }
}

function pageSlugInPilotScope(pageSlug, pilot) {
  if (!pilot || pilot.pageSlugs.length === 0) return true
  return pilot.pageSlugs.some(prefix => pageSlug === prefix || pageSlug.startsWith(prefix))
}

/** Page+section level pilot check used by the render-time resolver. The
 * shared transport prose is global: only the sections allowlist governs it. */
function pageInPilotScope(page, section, pilot) {
  if (!pilot) return true
  if (section === 'transportParameters') return pilot.sections.length === 0 || pilot.sections.includes(section)
  if (pilot.sections.length > 0 && !pilot.sections.includes(section)) return false
  return pageSlugInPilotScope(page.slug, pilot)
}

/** Deterministic pilot filter over collected P3b field descriptors (order
 * preserved). Field descriptors carry `section` and `pageSlug`. */
function applyP3bPilotFilter(fields, pilot) {
  const normalized = normalizeP3bPilot(pilot)
  if (!normalized) return fields
  return fields.filter(field => {
    if (normalized.sections.length > 0 && !normalized.sections.includes(field.section)) return false
    if (normalized.pageSlugs.length > 0) {
      if (field.section === 'transportParameters') return true
      const pageSlug = field.pageSlug ?? field.sectionKey ?? null
      if (pageSlug === null) return true
      return normalized.pageSlugs.some(prefix => pageSlug === prefix || pageSlug.startsWith(prefix))
    }
    return true
  })
}

const PLANE_CATEGORIES = Object.freeze({
  global: 'global-plane',
  region: 'region-plane',
  data: 'data-plane',
})

const validatePage = new Ajv2020({allErrors: true, strict: false}).compile(pageSchema)
const validateInventory = new Ajv2020({allErrors: true, strict: false}).compile(inventorySchema)
const validateCategories = new Ajv2020({allErrors: true, strict: false}).compile(categoriesSchema)
const validateEnglishOverlay = new Ajv2020({allErrors: true, strict: false}).compile(englishOverlaySchema)
const validateTranslationOverlay = new Ajv2020({allErrors: true, strict: false}).compile(translationOverlaySchema)
const validateTranslationProvenance = new Ajv2020({allErrors: true, strict: false}).compile(translationProvenanceSchema)
const validateEnglishProvenance = new Ajv2020({allErrors: true, strict: false}).compile(englishProvenanceSchema)

const ENGLISH_OVERLAY_FILE = 'i18n/en.json'
const ENGLISH_PROVENANCE_FILE = 'i18n/en.provenance.json'

function fail(code, message) {
  throw new Error(`${code}: ${message}`)
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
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
  return normalizeInlineCode(rest) || null
}

// SDK docstrings are reStructuredText, whose inline literal is ``x``; the
// published pages are MDX, whose inline code span uses single backticks.
// Convert paired double backticks to single ones so seeds match the curated
// prose convention instead of shipping RST markers. Fenced code blocks (and
// their content) pass through untouched — replacing inside them would corrupt
// the fence. Unbalanced pairs fail closed later through the prose MDX-safety
// check (unbalanced-code-span). Shared by the bootstrap seed writer and the
// parity check so both sides of the committed-vs-derived comparison see the
// same normalized text.
function normalizeInlineCode(text) {
  if (!text || !text.includes('``')) return text
  let fence = null
  const normalized = text.split('\n').map(line => {
    if (fence === null) {
      const open = line.match(/^[ \t]*(`{3,}|~{3,})/u)
      if (open) {
        fence = open[1]
        return line
      }
      return line.replaceAll('``', '`')
    }
    const close = line.match(/^[ \t]*(`{3,}|~{3,})[ \t]*$/u)
    if (close && close[1][0] === fence[0] && close[1].length >= fence.length) fence = null
    return line
  })
  return normalized.join('\n')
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

// Localized overlay: `summaries` keyed by page slug is the single source for
// every page, method pages included (D8: the legacy `methodSummaries` section
// is retired and any leftover copy in an old overlay is ignored). P3b adds
// `docstrings` (stable page identity), `paramDescriptions` (method + visible
// param identity) and `transportParameters` (shared fragment prose); the
// legacy summary-only shape stays readable and the schema stays closed on
// unknown fields. Completeness is asserted by the generator when the locale
// is actually generated.
function translationsPath(fragmentRoot, locale) {
  return path.join(fragmentRoot, 'i18n', `${locale}.json`)
}

function formatTranslationOverlayErrors() {
  return validateTranslationOverlay.errors
    .map(error => `${error.instancePath || '/'} ${error.message}${error.params?.additionalProperty ? ` (${error.params.additionalProperty})` : ''}`)
    .join('; ')
}

function assertTranslationOverlaySemantics(value, fragmentRoot, {pages} = {}) {
  const hasP3bSections = value.docstrings !== undefined || value.paramDescriptions !== undefined || value.transportParameters !== undefined
  // Stale summary keys are tolerated on read: a refresh staging tree can
  // still carry a removed page's summary until the translation write-back
  // prunes it, and the legacy summary-only path only requires every current
  // page to be present. P3b section keys are validated strictly below because
  // their identities are method/param-scoped.
  if (!hasP3bSections) return
  const loadedPages = pages ?? loadPages(fragmentRoot).pages
  const byIdentity = new Map(loadedPages.map(page => [pageIdentity(page), page]))
  for (const identity of Object.keys(value.docstrings ?? {})) {
    const page = byIdentity.get(identity)
    if (!page || (page.kind !== 'method' && page.kind !== 'service')) {
      fail('CLOUD_SDK_TRANSLATION_UNKNOWN_KEY', `docstrings[${identity}]`)
    }
  }
  for (const [identity, params] of Object.entries(value.paramDescriptions ?? {})) {
    const page = byIdentity.get(identity)
    if (!page || page.kind !== 'method') fail('CLOUD_SDK_TRANSLATION_UNKNOWN_KEY', `paramDescriptions[${identity}]`)
    for (const name of Object.keys(params ?? {})) {
      const param = page.params.find(candidate => candidate.name === name)
      if (!param) fail('CLOUD_SDK_TRANSLATION_UNKNOWN_KEY', `paramDescriptions[${identity}].${name}`)
      if (param.plumbing) fail('CLOUD_SDK_TRANSLATION_PLUMBING_PARAM', `paramDescriptions[${identity}].${name}`)
    }
  }
}

function loadTranslations(fragmentRoot, locale, {pages} = {}) {
  if (!TRANSLATED_LOCALES.includes(locale)) {
    fail('CLOUD_SDK_TRANSLATION_LOCALE', `${locale}: expected one of ${TRANSLATED_LOCALES.join(', ')}`)
  }
  const file = translationsPath(fragmentRoot, locale)
  if (!fs.existsSync(file)) return null
  let value
  try {
    value = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    fail('CLOUD_SDK_TRANSLATION_INVALID', `${file}: ${error.message}`)
  }
  if (value.locale !== locale) fail('CLOUD_SDK_TRANSLATION_LOCALE', `${file}: ${value.locale}`)
  if (!validateTranslationOverlay(value)) {
    fail('CLOUD_SDK_TRANSLATION_SCHEMA_INVALID', `${file}: ${formatTranslationOverlayErrors()}`)
  }
  assertTranslationOverlaySemantics(value, fragmentRoot, {pages})
  return value
}

function sha256Text(text) {
  return crypto.createHash('sha256').update(String(text ?? ''), 'utf8').digest('hex')
}

// Source hash rule for curated method docstring bodies: the exact mechanical
// fragment `docstring` body bytes; the SHA-256 of the empty string when the
// upstream docstring is single-line and the body is null, so a method with no
// mechanical body can still carry curated prose.
function docstringSourceSha256(docstring) {
  return sha256Text(docstring ?? '')
}

function overlayDocstringSourceHash(page) {
  return page.kind === 'method' ? docstringSourceSha256(page.docstring) : sha256Text(page.summary)
}

function formatEnglishOverlayErrors() {
  return validateEnglishOverlay.errors
    .map(error => `${error.instancePath || '/'} ${error.message}${error.params?.additionalProperty ? ` (${error.params.additionalProperty})` : ''}`)
    .join('; ')
}

// Shared MDX prose hazard detector. Curated and translated prose is rendered
// through the generator's mdxSafeText sanitizer, so braces are escaped; a raw
// JSX/HTML tag, an MDX ESM statement, a control character or an unbalanced
// code span/fence is not made safe by that sanitizer and fails closed instead
// of reaching the MDX build. Returns a stable issue code (or null).
function proseMdxIssue(text) {
  if (typeof text !== 'string') return 'empty-text'
  if (text.trim().length === 0) return 'empty-text'
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(text)) return 'control-character'
  const lines = text.split(/\r?\n/u)
  let fence = null
  const proseLines = []
  for (const line of lines) {
    if (fence) {
      const close = line.match(/^[ \t]*(`{3,}|~{3,})[ \t]*$/u)
      if (close && close[1][0] === fence[0] && close[1].length >= fence.length) fence = null
      continue
    }
    const open = line.match(/^[ \t]*(`{3,}|~{3,})/u)
    if (open) {
      fence = open[1]
      continue
    }
    proseLines.push(line)
  }
  if (fence) return 'unterminated-code-fence'
  let remaining = ''
  const prose = proseLines.join('\n')
  let index = 0
  while (index < prose.length) {
    if (prose[index] !== '`') {
      remaining += prose[index]
      index += 1
      continue
    }
    let open = index
    while (prose[open] === '`') open += 1
    const delimiter = prose.slice(index, open)
    const close = prose.indexOf(delimiter, open)
    if (close === -1) return 'unbalanced-code-span'
    index = close + delimiter.length
  }
  if (/<[A-Za-z/!?]/u.test(remaining)) return 'raw-jsx-html'
  if (/^\s*(?:import|export)\b/mu.test(remaining)) return 'mdx-esm'
  return null
}

function assertCuratedProse(text, label) {
  const issue = proseMdxIssue(text)
  if (issue === 'empty-text') fail('CLOUD_SDK_EN_OVERLAY_PROSE_INVALID', `${label}: text must be a non-empty string`)
  if (issue === 'control-character') fail('CLOUD_SDK_EN_OVERLAY_PROSE_INVALID', `${label}: control character`)
  if (issue === 'unterminated-code-fence') fail('CLOUD_SDK_EN_OVERLAY_PROSE_INVALID', `${label}: unterminated code fence`)
  if (issue === 'unbalanced-code-span') fail('CLOUD_SDK_EN_OVERLAY_PROSE_INVALID', `${label}: unbalanced inline code span`)
  if (issue === 'raw-jsx-html') fail('CLOUD_SDK_EN_OVERLAY_PROSE_INVALID', `${label}: raw JSX or HTML tag is not MDX-safe`)
  if (issue === 'mdx-esm') fail('CLOUD_SDK_EN_OVERLAY_PROSE_INVALID', `${label}: MDX ESM statement is not allowed`)
}

function pageDocstringIdentity(page) {
  if (page.kind === 'method') return `${page.mount}#${page.name}`
  if (page.kind === 'service') return page.mount
  return null
}

function englishOverlayPath(fragmentRoot = META_DIR) {
  return path.join(fragmentRoot, ENGLISH_OVERLAY_FILE)
}

function englishProvenancePath(fragmentRoot = META_DIR) {
  return path.join(fragmentRoot, ENGLISH_PROVENANCE_FILE)
}

// Reviewed English prose overlay (H.10/H.11, design follow-up PR-1):
// `meta/i18n/en.json` overrides narrative prose for the English render only.
// It is optional (an absent file keeps every existing byte identical); when
// present it is validated fail-closed against the overlay schema, the loaded
// pages (known slugs/method identities/visible parameters) and the source text
// each reviewed entry curates (source hashes). The mechanical fragment fields,
// examples, titles and static labels are never read from or changed by it.
function loadEnglishOverlay(fragmentRoot = META_DIR, {pages} = {}) {
  const file = englishOverlayPath(fragmentRoot)
  if (!fs.existsSync(file)) return null
  let value
  try {
    value = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    fail('CLOUD_SDK_EN_OVERLAY_INVALID', `${file}: ${error.message}`)
  }
  if (!validateEnglishOverlay(value)) {
    fail('CLOUD_SDK_EN_OVERLAY_SCHEMA_INVALID', `${file}: ${formatEnglishOverlayErrors()}`)
  }
  const loadedPages = pages ?? loadPages(fragmentRoot).pages
  const bySlug = new Map(loadedPages.map(page => [page.slug, page]))
  const byIdentity = new Map(loadedPages.map(page => [pageIdentity(page), page]))
  const summaries = value.summaries ?? {}
  const docstrings = value.docstrings ?? {}
  const paramDescriptions = value.paramDescriptions ?? {}
  for (const [slug, entry] of Object.entries(summaries)) {
    const page = bySlug.get(slug)
    if (!page) fail('CLOUD_SDK_EN_OVERLAY_UNKNOWN_SLUG', slug)
    assertCuratedProse(entry.text, `summaries[${slug}]`)
    if (entry.sourceHash !== sha256Text(page.summary)) {
      fail('CLOUD_SDK_EN_OVERLAY_STALE', `summaries[${slug}]: sourceHash does not match the fragment summary`)
    }
  }
  for (const [identity, entry] of Object.entries(docstrings)) {
    const page = byIdentity.get(identity)
    if (!page || (page.kind !== 'method' && page.kind !== 'service')) {
      fail('CLOUD_SDK_EN_OVERLAY_UNKNOWN_DOCSTRING', identity)
    }
    assertCuratedProse(entry.text, `docstrings[${identity}]`)
    if (entry.sourceDocstringSha256 !== overlayDocstringSourceHash(page)) {
      fail(
        'CLOUD_SDK_EN_OVERLAY_STALE',
        `docstrings[${identity}]: sourceDocstringSha256 does not match the ${page.kind === 'method' ? 'mechanical fragment docstring body' : 'hub summary seed'}`,
      )
    }
  }
  for (const [identity, params] of Object.entries(paramDescriptions)) {
    const page = byIdentity.get(identity)
    if (!page || page.kind !== 'method') {
      fail('CLOUD_SDK_EN_OVERLAY_UNKNOWN_PARAM', `${identity}: unknown method`)
    }
    for (const [name, entry] of Object.entries(params)) {
      const param = page.params.find(candidate => candidate.name === name)
      if (!param) fail('CLOUD_SDK_EN_OVERLAY_UNKNOWN_PARAM', `${identity}.${name}`)
      if (param.plumbing) fail('CLOUD_SDK_EN_OVERLAY_PLUMBING_PARAM', `${identity}.${name}`)
      assertCuratedProse(entry.text, `paramDescriptions[${identity}].${name}`)
      if (entry.sourceHash !== sha256Text(param.description ?? '')) {
        fail('CLOUD_SDK_EN_OVERLAY_STALE', `paramDescriptions[${identity}].${name}: sourceHash does not match the fragment description`)
      }
    }
  }
  return {
    schemaVersion: value.schemaVersion,
    locale: value.locale,
    summaries,
    docstrings,
    paramDescriptions,
  }
}

// Optional English source provenance sidecar (H.11): lets a later curation /
// agent proposal stage record that an entry is still `agent_proposed` or
// `seed` instead of reviewed. Absent sidecar means every en.json entry is
// reviewed (the PR-1 contract). Only `reviewed` entries are eligible P3b
// translation sources.
function formatEnglishProvenanceErrors() {
  return validateEnglishProvenance.errors
    .map(error => `${error.instancePath || '/'} ${error.message}${error.params?.additionalProperty ? ` (${error.params.additionalProperty})` : ''}`)
    .join('; ')
}

function loadEnglishProvenance(fragmentRoot = META_DIR, {pages} = {}) {
  const file = englishProvenancePath(fragmentRoot)
  if (!fs.existsSync(file)) return null
  let value
  try {
    value = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    fail('CLOUD_SDK_EN_PROVENANCE_INVALID', `${file}: ${error.message}`)
  }
  if (!validateEnglishProvenance(value)) {
    fail('CLOUD_SDK_EN_PROVENANCE_SCHEMA_INVALID', `${file}: ${formatEnglishProvenanceErrors()}`)
  }
  const loadedPages = pages ?? loadPages(fragmentRoot).pages
  const bySlug = new Map(loadedPages.map(page => [page.slug, page]))
  const byIdentity = new Map(loadedPages.map(page => [pageIdentity(page), page]))
  const entries = {}
  for (const [key, entry] of Object.entries(value.entries)) {
    if (key.startsWith('summary:')) {
      const slug = key.slice('summary:'.length)
      if (!bySlug.has(slug)) fail('CLOUD_SDK_EN_PROVENANCE_UNKNOWN_KEY', key)
    } else if (key.startsWith('docstring:')) {
      const identity = key.slice('docstring:'.length)
      const page = byIdentity.get(identity)
      if (!page || (page.kind !== 'method' && page.kind !== 'service')) fail('CLOUD_SDK_EN_PROVENANCE_UNKNOWN_KEY', key)
    } else if (key.startsWith('param:')) {
      const body = key.slice('param:'.length)
      const separator = body.lastIndexOf('#')
      const identity = separator === -1 ? body : body.slice(0, separator)
      const paramName = separator === -1 ? '' : body.slice(separator + 1)
      const page = byIdentity.get(identity)
      if (!page || page.kind !== 'method') fail('CLOUD_SDK_EN_PROVENANCE_UNKNOWN_KEY', key)
      const param = page.params.find(candidate => candidate.name === paramName)
      if (!param || param.plumbing) fail('CLOUD_SDK_EN_PROVENANCE_UNKNOWN_KEY', key)
    } else {
      fail('CLOUD_SDK_EN_PROVENANCE_UNKNOWN_KEY', key)
    }
    entries[key] = {
      provenance: entry.provenance,
      ...(entry.sourceHash !== undefined ? {sourceHash: entry.sourceHash} : {}),
      ...(entry.origin !== undefined ? {origin: entry.origin} : {}),
    }
  }
  return {schemaVersion: value.schemaVersion, locale: value.locale, entries}
}

function translationProvenancePath(fragmentRoot, locale) {
  return path.join(fragmentRoot, 'i18n', `${locale}.provenance.json`)
}

function formatTranslationProvenanceErrors() {
  return validateTranslationProvenance.errors
    .map(error => `${error.instancePath || '/'} ${error.message}${error.params?.additionalProperty ? ` (${error.params.additionalProperty})` : ''}`)
    .join('; ')
}

// Optional per-locale translation provenance sidecar. Missing file is the
// legacy compatible state (summary-only overlays without a sidecar); a
// malformed document fails closed.
function loadTranslationProvenance(fragmentRoot, locale, {pages} = {}) {
  if (!TRANSLATED_LOCALES.includes(locale)) {
    fail('CLOUD_SDK_TRANSLATION_LOCALE', `${locale}: expected one of ${TRANSLATED_LOCALES.join(', ')}`)
  }
  const file = translationProvenancePath(fragmentRoot, locale)
  if (!fs.existsSync(file)) return {exists: false, entries: {}}
  let document
  try {
    document = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    fail('CLOUD_SDK_TRANSLATION_PROVENANCE_INVALID', `${file}: ${error.message}`)
  }
  if (!isPlainObject(document) || document.schemaVersion !== '1.0' ||
      document.locale !== locale || !isPlainObject(document.entries)) {
    fail('CLOUD_SDK_TRANSLATION_PROVENANCE_INVALID', `${file}: expected schemaVersion 1.0, locale ${locale} and an entries map`)
  }
  if (!validateTranslationProvenance(document)) {
    fail('CLOUD_SDK_TRANSLATION_PROVENANCE_INVALID', `${file}: ${formatTranslationProvenanceErrors()}`)
  }
  if (pages) {
    const bySlug = new Map(pages.map(page => [page.slug, page]))
    const byIdentity = new Map(pages.map(page => [pageIdentity(page), page]))
    for (const key of Object.keys(document.entries)) {
      if (key.startsWith('summary:')) {
        if (!bySlug.has(key.slice('summary:'.length))) fail('CLOUD_SDK_TRANSLATION_PROVENANCE_INVALID', `${file}: unknown key ${key}`)
      } else if (key.startsWith('docstring:')) {
        const page = byIdentity.get(key.slice('docstring:'.length))
        if (!page || (page.kind !== 'method' && page.kind !== 'service')) fail('CLOUD_SDK_TRANSLATION_PROVENANCE_INVALID', `${file}: unknown key ${key}`)
      } else if (key.startsWith('param:')) {
        const body = key.slice('param:'.length)
        const separator = body.lastIndexOf('#')
        const identity = separator === -1 ? body : body.slice(0, separator)
        const paramName = separator === -1 ? '' : body.slice(separator + 1)
        const page = byIdentity.get(identity)
        const param = page?.kind === 'method' ? page.params.find(candidate => candidate.name === paramName) : null
        if (!param || param.plumbing) fail('CLOUD_SDK_TRANSLATION_PROVENANCE_INVALID', `${file}: unknown key ${key}`)
      } else if (key === 'transportParameters') {
        // Shared fragment key.
      } else if (bySlug.has(key)) {
        // Legacy summary-only sidecar keyed by bare page slug.
      } else {
        fail('CLOUD_SDK_TRANSLATION_PROVENANCE_INVALID', `${file}: unknown key ${key}`)
      }
    }
  }
  return {exists: true, entries: document.entries}
}

function normalizeTranslationScope(translationScope) {
  const scope = translationScope ?? 'summaries'
  if (!TRANSLATION_SCOPES.includes(scope)) {
    fail('CLOUD_SDK_TRANSLATION_SCOPE_INVALID', `${translationScope}: expected one of ${TRANSLATION_SCOPES.join(', ')}`)
  }
  return scope
}

// Single render-time prose resolver. English prefers a validated reviewed
// overlay entry and otherwise falls back to the fragment/upstream value. For a
// translated locale the legacy `summaries` scope renders the summary overlay
// and keeps every other field on the fragment fallback (byte-identical to P3);
// the P3b `full` scope renders localized docstrings, per-parameter
// descriptions and the shared transport prose and fails closed
// (`CLOUD_SDK_TRANSLATION_MISSING`) when a covered field is absent.
function resolvePageProse(page, locale, {translations = null, englishOverlay = null, translationScope = 'summaries', pilot = undefined} = {}) {
  const scope = normalizeTranslationScope(translationScope)
  if (locale === 'en') {
    const summaryEntry = englishOverlay?.summaries?.[page.slug] ?? null
    const docstringKey = pageDocstringIdentity(page)
    const docstringEntry = docstringKey ? englishOverlay?.docstrings?.[docstringKey] ?? null : null
    const paramEntries = page.kind === 'method'
      ? englishOverlay?.paramDescriptions?.[`${page.mount}#${page.name}`] ?? {}
      : {}
    const paramDescriptions = Object.fromEntries(Object.entries(paramEntries).map(([name, entry]) => [name, entry.text]))
    return {
      summary: summaryEntry ? summaryEntry.text : page.summary,
      docstring: docstringEntry ? docstringEntry.text : page.kind === 'method' ? page.docstring ?? null : null,
      paramDescriptions,
      sources: {
        summary: summaryEntry ? 'reviewed' : 'seed',
        docstring: docstringEntry ? 'reviewed' : 'upstream',
      },
    }
  }
  if (!TRANSLATED_LOCALES.includes(locale)) fail('CLOUD_SDK_GEN_LOCALE_INVALID', locale)
  if (!translations) fail('CLOUD_SDK_TRANSLATION_MISSING', `${locale}: i18n/${locale}.json`)
  // P3b pilot scope (PR-8): out-of-pilot fields are not REQUIRED in the
  // localized overlay yet — the completeness gate uses the same filter — but
  // an existing translation always keeps rendering (a narrowed pilot never
  // regresses already-published localized bytes). Fields with no translation
  // yet fall back to their English source bytes (curated overlay text when
  // reviewed curation exists, otherwise the fragment seed) until an
  // authorized batch covers them.
  const normalizedPilot = normalizeP3bPilot(pilot)
  const summaryInScope = normalizedPilot === null
    ? true
    : pageInPilotScope(page, 'summaries', normalizedPilot)
  const summary = translations.summaries?.[page.slug]
    ?? (summaryInScope
      ? undefined
      : englishOverlay?.summaries?.[page.slug]?.text ?? page.summary)
  if (scope !== 'full') {
    return {
      summary,
      docstring: page.kind === 'method' ? page.docstring ?? null : null,
      paramDescriptions: {},
      sources: {
        summary: 'translation',
        docstring: 'upstream',
      },
    }
  }
  if (typeof summary !== 'string' || summary.trim().length === 0) {
    fail('CLOUD_SDK_TRANSLATION_MISSING', `${locale}: summaries[${page.slug}]`)
  }
  const docstringIdentity = pageDocstringIdentity(page)
  const docstringInScope = normalizedPilot === null
    ? true
    : docstringIdentity === null
      ? false
      : pageInPilotScope(page, 'docstrings', normalizedPilot)
  const curatedDocstring = docstringIdentity ? englishOverlay?.docstrings?.[docstringIdentity] ?? null : null
  const sourceHasDocstring = Boolean(docstringIdentity) && (
    (page.kind === 'method' && typeof page.docstring === 'string' && page.docstring.trim().length > 0) ||
    Boolean(curatedDocstring)
  )
  const localizedDocstring = sourceHasDocstring ? translations.docstrings?.[docstringIdentity] ?? null : null
  let docstring = null
  let docstringSource = 'upstream'
  if (localizedDocstring !== null && localizedDocstring.trim().length > 0) {
    docstring = localizedDocstring
    docstringSource = 'translation'
  } else if (docstringInScope && sourceHasDocstring) {
    // In-pilot fields must be localized: a missing overlay entry fails closed.
    fail('CLOUD_SDK_TRANSLATION_MISSING', `${locale}: docstrings[${docstringIdentity}]`)
  } else if (sourceHasDocstring) {
    docstring = page.kind === 'method'
      ? curatedDocstring ? curatedDocstring.text : page.docstring ?? null
      : curatedDocstring ? curatedDocstring.text : null
    docstringSource = curatedDocstring ? 'pilot-english-fallback' : 'upstream'
  }
  const paramDescriptions = {}
  const paramSources = {}
  if (page.kind === 'method') {
    const identity = `${page.mount}#${page.name}`
    for (const param of page.params.filter(candidate => !candidate.plumbing)) {
      const localized = translations.paramDescriptions?.[identity]?.[param.name]
      if (typeof localized === 'string' && localized.trim().length > 0) {
        paramDescriptions[param.name] = localized
        paramSources[param.name] = 'translation'
        continue
      }
      const inScope = normalizedPilot === null || pageInPilotScope(page, 'paramDescriptions', normalizedPilot)
      if (inScope) {
        fail('CLOUD_SDK_TRANSLATION_MISSING', `${locale}: paramDescriptions[${identity}][${param.name}]`)
      }
      const curated = englishOverlay?.paramDescriptions?.[identity]?.[param.name] ?? null
      paramDescriptions[param.name] = curated ? curated.text : param.description ?? ''
      paramSources[param.name] = curated ? 'pilot-english-fallback' : 'seed'
    }
  }
  return {
    summary,
    docstring,
    paramDescriptions,
    paramSources,
    sources: {
      summary: summaryInScope ? 'translation' : normalizedPilot ? 'pilot-english-fallback' : 'translation',
      docstring: docstringSource,
      paramDescriptions: paramSources,
    },
  }
}

// Shared transport-parameter prose is single-sourced in the curated markdown
// fragment meta/fragments/transport-parameters.md (a derivation input); it is
// deliberately not duplicated into en.json. The legacy `summaries` scope keeps
// every locale on that fragment; P3b `full` renders the localized overlay
// section for translated locales and fails closed when it is missing.
function resolveTransportParameters({fragments = null, locale = 'en', translations = null, translationScope = 'summaries', pilot = undefined} = {}) {
  const scope = normalizeTranslationScope(translationScope)
  const content = fragments?.transportParameters
  if (typeof content !== 'string' || content.trim().length === 0) {
    fail('CLOUD_SDK_GEN_FRAGMENT_MISSING', `${locale}: fragments/transport-parameters.md`)
  }
  if (locale === 'en' || scope !== 'full') return content
  if (!TRANSLATED_LOCALES.includes(locale)) fail('CLOUD_SDK_GEN_LOCALE_INVALID', locale)
  const localized = translations?.transportParameters
  if (typeof localized === 'string' && localized.trim().length > 0) return localized
  // Out-of-pilot transport prose keeps the English fragment bytes until an
  // authorized batch covers it; an in-pilot locale fails closed on the
  // missing overlay section (same rule as the per-page resolver).
  const normalizedPilot = normalizeP3bPilot(pilot)
  if (normalizedPilot && !pageInPilotScope(null, 'transportParameters', normalizedPilot)) return content
  fail('CLOUD_SDK_TRANSLATION_MISSING', `${locale}: transportParameters`)
}

function pageSummary(page, locale, translations, englishOverlay = null, translationScope = 'summaries') {
  return resolvePageProse(page, locale, {translations, englishOverlay, translationScope}).summary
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
  ENGLISH_OVERLAY_FILE,
  ENGLISH_PROVENANCE_FILE,
  EXTRA_LOCALE_ROOTS,
  LOCALES,
  LOCALE_ROOTS,
  META_DIR,
  NEXT_CHANNEL_VOCABULARY,
  P3B_PILOT_SECTIONS,
  PLANE_CATEGORIES,
  SUPPORTED_LOCALES,
  TRANSLATED_LOCALES,
  TRANSLATION_SCOPES,
  applyP3bPilotFilter,
  assertCuratedProse,
  assertInventoryMatches,
  assertInventoryShape,
  buildInventory,
  collectServiceFragments,
  docstringBody,
  normalizeInlineCode,
  docstringSourceSha256,
  englishOverlayPath,
  englishProvenancePath,
  fragmentPathFor,
  loadCategories,
  loadEnglishOverlay,
  loadEnglishProvenance,
  loadPages,
  loadTranslationProvenance,
  loadTranslations,
  mountPath,
  normalizeP3bPilot,
  normalizeTranslationScope,
  outputPathFor,
  overlayDocstringSourceHash,
  pageDocstringIdentity,
  pageIdentity,
  pageInPilotScope,
  pageSummary,
  proseMdxIssue,
  readCloudSdkLandingGate,
  resolveNextChannel,
  resolvePageProse,
  resolveTransportParameters,
  sha256Text,
  translationProvenancePath,
  translationsPath,
}
