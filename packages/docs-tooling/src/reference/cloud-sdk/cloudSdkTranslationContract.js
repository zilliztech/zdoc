'use strict'

// Deterministic P3b translation contract for the cloud-sdk reference.
//
// P3b covers every narrative field except examples (H.10/H.12/H.13): page
// summaries, curated docstring bodies, per-parameter descriptions keyed by
// stable method+parameter identity and the shared transport-parameters
// fragment prose. Titles/h1/sidebarLabel, examples, synopsis, static UI
// labels, code/signatures/HTTP triples and parameter identities are invariant
// and never part of the overlay.
//
// H.11 source rule: every translated field derives ONLY from merged reviewed
// English (`meta/i18n/en.json` entries plus the committed curated transport
// markdown, with an optional `en.provenance.json` sidecar able to mark a field
// as still seed/agent_proposed). A field without a reviewed English source is
// reported as `pending-english-review` and can never enter stage/apply/publish.
//
// This module is pure/deterministic (no model calls, no writes) and is shared
// by the generator completeness gate and the translation-stage adapter.

const fs = require('node:fs')
const path = require('node:path')

const {
  TRANSLATED_LOCALES,
  applyP3bPilotFilter,
  docstringBody,
  englishOverlayPath,
  loadEnglishOverlay,
  loadEnglishProvenance,
  loadPages,
  normalizeP3bPilot,
  normalizeTranslationScope,
  pageDocstringIdentity,
  proseMdxIssue,
  sha256Text,
} = require('./cloudSdkFragments')
const {validateTranslationDefault} = require('../common/upstream/translation-stage')

const SECTIONS = Object.freeze(['summaries', 'docstrings', 'paramDescriptions', 'transportParameters'])
const SECTION_ORDER = Object.freeze(Object.fromEntries(SECTIONS.map((section, index) => [section, index])))
const TRANSPORT_FRAGMENT = 'fragments/transport-parameters.md'

function fail(code, message) {
  const error = new Error(`${code}: ${message}`)
  error.code = code
  throw error
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function summaryKey(slug) {
  return `summary:${slug}`
}

function docstringKey(identity) {
  return `docstring:${identity}`
}

function paramKey(identity, name) {
  return `param:${identity}#${name}`
}

const TRANSPORT_KEY = 'transportParameters'

function canonicalKeyFor(field) {
  if (field.section === 'summaries') return summaryKey(field.sectionKey)
  if (field.section === 'docstrings') return docstringKey(field.sectionKey)
  if (field.section === 'paramDescriptions') return paramKey(field.identity, field.param)
  if (field.section === 'transportParameters') return TRANSPORT_KEY
  fail('CLOUD_SDK_TRANSLATION_SECTION', String(field.section))
}

function sectionForCanonicalKey(key) {
  if (key.startsWith('summary:') || key.startsWith('/cloud-sdk')) return 'summaries'
  if (key.startsWith('docstring:')) return 'docstrings'
  if (key.startsWith('param:')) return 'paramDescriptions'
  if (key === TRANSPORT_KEY) return 'transportParameters'
  return null
}

function sourceKindLabel(status) {
  if (status === 'agent_proposed') return 'agent_proposed'
  if (status === 'seed') return 'seed_english'
  if (status === 'missing') return 'missing'
  return 'reviewed_english'
}

function englishProvenanceEntry(englishProvenance, key) {
  return englishProvenance?.entries?.[key] ?? null
}

function classifyEnglishSource({overlayText, sidecar, seedText, key}) {
  if (sidecar && sidecar.provenance !== 'reviewed') {
    const status = sidecar.provenance === 'agent_proposed' ? 'agent_proposed' : 'seed'
    return {
      sourceStatus: status,
      sourceText: null,
      sourceHash: null,
      seedText: overlayText ?? seedText ?? null,
      sourceDetail: `english-source-${sidecar.provenance === 'agent_proposed' ? 'agent-proposed' : 'seed'}`,
    }
  }
  if (typeof overlayText === 'string' && overlayText.trim().length > 0) {
    return {
      sourceStatus: 'reviewed',
      sourceText: overlayText,
      sourceHash: sha256Text(overlayText),
      sourceDetail: null,
    }
  }
  return {
    sourceStatus: typeof seedText === 'string' && seedText.trim().length > 0 ? 'seed' : 'missing',
    sourceText: null,
    sourceHash: null,
    seedText: seedText ?? null,
    sourceDetail: typeof seedText === 'string' && seedText.trim().length > 0 ? 'english-source-seed' : 'english-source-missing',
  }
}

// ---------------------------------------------------------------------------
// P3b pilot scope (PR-8 production enablement).
//
// The pilot primitives (`normalizeP3bPilot`, `applyP3bPilotFilter`) live in
// `cloudSdkFragments.js` — this module imports from it, so the primitives
// stay there to avoid a require cycle — and are re-exported below for the
// translation stage and the generator.

function readTransportParameters(fragmentRoot) {
  const file = path.join(fragmentRoot, TRANSPORT_FRAGMENT)
  if (!fs.existsSync(file)) fail('CLOUD_SDK_GEN_FRAGMENT_MISSING', TRANSPORT_FRAGMENT)
  const content = fs.readFileSync(file, 'utf8').trim()
  if (!content) fail('CLOUD_SDK_GEN_FRAGMENT_EMPTY', TRANSPORT_FRAGMENT)
  return content
}

// Collect every P3b-covered field in deterministic section/page order and
// classify its reviewed English source. The returned descriptors carry the
// canonical stable key (`summary:<slug>`, `docstring:<identity>`,
// `param:<identity>#<param>`, `transportParameters`), the overlay destination
// (`section`, `sectionKey`, `identity`, `param`) and the reviewed English
// source text/hash (null + `sourceStatus` when English review is pending).
function collectCloudSdkP3bFields({
  fragmentRoot,
  pages,
  englishOverlay = undefined,
  englishProvenance = undefined,
  transportParameters = undefined,
} = {}) {
  if (!fragmentRoot && !pages) fail('CLOUD_SDK_TRANSLATION_META_REQUIRED', 'fragmentRoot or pages is required')
  const loadedPages = pages ?? loadPages(fragmentRoot).pages
  const overlay = englishOverlay === undefined ? loadEnglishOverlay(fragmentRoot, {pages: loadedPages}) : englishOverlay
  const provenance = englishProvenance === undefined ? loadEnglishProvenance(fragmentRoot, {pages: loadedPages}) : englishProvenance
  const transport = transportParameters ?? readTransportParameters(fragmentRoot)
  const fields = []
  for (const page of loadedPages) {
    const slug = page.slug
    const summarySource = classifyEnglishSource({
      overlayText: overlay?.summaries?.[slug]?.text,
      sidecar: englishProvenanceEntry(provenance, summaryKey(slug)),
      seedText: page.summary,
      key: summaryKey(slug),
    })
    fields.push({
      key: summaryKey(slug),
      section: 'summaries',
      sectionKey: slug,
      pageSlug: slug,
      pageKind: page.kind,
      ...summarySource,
    })
    const identity = pageDocstringIdentity(page)
    if (identity) {
      const mechanicalDocstring = page.kind === 'method' ? page.docstring ?? null : null
      const curatedEntry = overlay?.docstrings?.[identity] ?? null
      const hasSource = Boolean(curatedEntry) || (typeof mechanicalDocstring === 'string' && mechanicalDocstring.trim().length > 0)
      if (hasSource) {
        const docSource = classifyEnglishSource({
          overlayText: curatedEntry?.text,
          sidecar: englishProvenanceEntry(provenance, docstringKey(identity)),
          seedText: mechanicalDocstring,
          key: docstringKey(identity),
        })
        fields.push({
          key: docstringKey(identity),
          section: 'docstrings',
          sectionKey: identity,
          identity,
          pageSlug: slug,
          pageKind: page.kind,
          ...docSource,
        })
      }
    }
    if (page.kind === 'method') {
      const methodIdentity = `${page.mount}#${page.name}`
      for (const param of page.params.filter(candidate => !candidate.plumbing)) {
        const curatedParam = overlay?.paramDescriptions?.[methodIdentity]?.[param.name] ?? null
        const paramSource = classifyEnglishSource({
          overlayText: curatedParam?.text,
          sidecar: englishProvenanceEntry(provenance, paramKey(methodIdentity, param.name)),
          seedText: param.description ?? null,
          key: paramKey(methodIdentity, param.name),
        })
        fields.push({
          key: paramKey(methodIdentity, param.name),
          section: 'paramDescriptions',
          sectionKey: `${methodIdentity}#${param.name}`,
          identity: methodIdentity,
          param: param.name,
          pageSlug: slug,
          pageKind: page.kind,
          ...paramSource,
        })
      }
    }
  }
  fields.push({
    key: TRANSPORT_KEY,
    section: 'transportParameters',
    sectionKey: TRANSPORT_KEY,
    sourceStatus: 'reviewed',
    sourceText: transport,
    sourceHash: sha256Text(transport),
    sourceDetail: null,
  })
  // Stable sort groups by section while preserving page/parameter order
  // inside each section (deterministic grouped sections/keys).
  fields.sort((left, right) => (SECTION_ORDER[left.section] ?? 99) - (SECTION_ORDER[right.section] ?? 99))
  return {fields, pages: loadedPages, englishOverlay: overlay, englishProvenance: provenance, transportParameters: transport}
}

function overlayToTranslationMap(translations) {
  const map = {}
  if (!translations) return map
  for (const [slug, value] of Object.entries(translations.summaries ?? {})) {
    if (typeof value === 'string') map[summaryKey(slug)] = value
  }
  for (const [identity, value] of Object.entries(translations.docstrings ?? {})) {
    if (typeof value === 'string') map[docstringKey(identity)] = value
  }
  for (const [identity, params] of Object.entries(translations.paramDescriptions ?? {})) {
    for (const [name, value] of Object.entries(params ?? {})) {
      if (typeof value === 'string') map[paramKey(identity, name)] = value
    }
  }
  if (typeof translations.transportParameters === 'string') map[TRANSPORT_KEY] = translations.transportParameters
  return map
}

function unknownP3bTranslationKeys(translations, fields) {
  if (!translations) return []
  // Stale summary keys are tolerated on read for the same refresh-staging
  // reason as the loader; P3b section keys are strictly identity-checked.
  const known = new Set(fields.filter(field => field.section !== 'summaries').map(field => field.key))
  const unknown = []
  for (const identity of Object.keys(translations.docstrings ?? {})) {
    const key = docstringKey(identity)
    if (!known.has(key)) unknown.push(key)
  }
  for (const [identity, params] of Object.entries(translations.paramDescriptions ?? {})) {
    for (const name of Object.keys(params ?? {})) {
      const key = paramKey(identity, name)
      if (!known.has(key)) unknown.push(key)
    }
  }
  return unknown.sort()
}

/** Write canonical overlay entries (`summary:<slug>`, `docstring:<identity>`,
 * `param:<identity>#<param>`, `transportParameters`) into an overlay document.
 * Used to preserve out-of-pilot translation bytes when a pilot-scoped apply
 * rewrites the document (PR-8): a narrowed pilot never drops existing
 * translations outside its declared scope. */
function applyCanonicalOverlayEntries(document, entries) {
  for (const [key, value] of Object.entries(entries ?? {})) {
    if (typeof value !== 'string' || value.trim().length === 0) continue
    const section = sectionForCanonicalKey(key)
    if (section === 'summaries') {
      document.summaries[key.slice('summary:'.length)] = value
    } else if (section === 'docstrings') {
      if (!document.docstrings) document.docstrings = {}
      document.docstrings[key.slice('docstring:'.length)] = value
    } else if (section === 'paramDescriptions') {
      const rest = key.slice('param:'.length)
      const separator = rest.lastIndexOf('#')
      if (separator <= 0 || separator === rest.length - 1) continue
      const identity = rest.slice(0, separator)
      const param = rest.slice(separator + 1)
      if (!document.paramDescriptions) document.paramDescriptions = {}
      if (!document.paramDescriptions[identity]) document.paramDescriptions[identity] = {}
      document.paramDescriptions[identity][param] = value
    } else if (section === 'transportParameters') {
      document.transportParameters = value
    }
  }
}

function validateSectionTranslation({section, sourceText, translation}) {
  const base = validateTranslationDefault({sourceText, translation})
  if (!base.ok) return base
  const issue = proseMdxIssue(translation)
  if (issue) return {ok: false, reason: issue}
  if (SECTIONS.includes(section) === false) return {ok: false, reason: 'unknown-section'}
  return {ok: true}
}

/** Evaluate one P3b field against the current translation overlay entry and
 * provenance sidecar entry (deterministic; used by the generator completeness
 * gate and exported for tests). */
function evaluateP3bField({field, translation, provenanceEntry}) {
  if (field.sourceStatus !== 'reviewed') {
    return {
      ok: false,
      reason: 'pending-english-review',
      section: field.section,
      sourceKind: sourceKindLabel(field.sourceStatus),
      detail: field.sourceDetail ?? 'english-source-missing',
    }
  }
  if (typeof translation !== 'string' || translation.trim().length === 0) {
    return {ok: false, reason: 'missing', section: field.section, sourceHash: field.sourceHash}
  }
  const validation = validateSectionTranslation({section: field.section, sourceText: field.sourceText, translation})
  if (!validation.ok) {
    return {
      ok: false,
      reason: 'invalid-translation',
      section: field.section,
      sourceHash: field.sourceHash,
      detail: validation.reason,
    }
  }
  if (!provenanceEntry) {
    return {
      ok: false,
      reason: 'pending-unreviewed',
      section: field.section,
      sourceHash: field.sourceHash,
      detail: 'missing-provenance',
    }
  }
  if (provenanceEntry.provenance === 'seed' || provenanceEntry.provenance === 'pending') {
    return {
      ok: false,
      reason: provenanceEntry.provenance === 'seed' ? 'seed-unreviewed' : 'pending-unreviewed',
      section: field.section,
      sourceHash: field.sourceHash,
      previousProvenance: provenanceEntry.provenance,
    }
  }
  if (!['reviewed', 'translated'].includes(provenanceEntry.provenance)) {
    return {
      ok: false,
      reason: 'pending-unreviewed',
      section: field.section,
      sourceHash: field.sourceHash,
      detail: 'unsupported-provenance',
    }
  }
  if (provenanceEntry.sourceKind !== 'reviewed_english') {
    return {
      ok: false,
      reason: 'changed',
      section: field.section,
      sourceHash: field.sourceHash,
      previousProvenance: provenanceEntry.provenance,
      detail: 'source-kind-not-reviewed-english',
    }
  }
  if (provenanceEntry.sourceHash !== field.sourceHash) {
    return {
      ok: false,
      reason: 'changed',
      section: field.section,
      sourceHash: field.sourceHash,
      previousProvenance: provenanceEntry.provenance,
      detail: 'source-hash-mismatch',
    }
  }
  return {ok: true}
}

/** Deterministic completeness evaluation used by the generator and refresh
 * smoke gate when P3b (`translationScope: 'full'`) is enabled. Every covered
 * field must have a reviewed English source, a valid localized translation
 * and matching reviewed source provenance. An optional pilot (PR-8) restricts
 * the required universe to the same deterministic subset the translation
 * stage planned; out-of-pilot fields are neither required nor reported. */
function evaluateCloudSdkP3bCompleteness({
  fragmentRoot,
  locale,
  translations,
  provenance,
  pages,
  englishOverlay,
  englishProvenance,
  transportParameters,
  translationScope = 'full',
  pilot = undefined,
} = {}) {
  if (!TRANSLATED_LOCALES.includes(locale)) fail('CLOUD_SDK_TRANSLATION_LOCALE', String(locale))
  normalizeTranslationScope(translationScope)
  if (translationScope !== 'full') fail('CLOUD_SDK_TRANSLATION_SCOPE_INVALID', `completeness requires full scope, got ${translationScope}`)
  const normalizedPilot = normalizeP3bPilot(pilot)
  const collected = collectCloudSdkP3bFields({
    fragmentRoot,
    pages,
    ...(englishOverlay !== undefined ? {englishOverlay} : {}),
    ...(englishProvenance !== undefined ? {englishProvenance} : {}),
    ...(transportParameters !== undefined ? {transportParameters} : {}),
  })
  const fields = applyP3bPilotFilter(collected.fields, normalizedPilot)
  // Orphan translation keys are still identity-checked against the full
  // universe so a stale out-of-pilot entry can never hide behind the pilot.
  const translationMap = overlayToTranslationMap(translations)
  if (translations) {
    const unknown = unknownP3bTranslationKeys(translations, collected.fields)
    if (unknown.length > 0) {
      fail('CLOUD_SDK_TRANSLATION_UNKNOWN_KEY', `${locale}: ${unknown[0]}${unknown.length > 1 ? ` (+${unknown.length - 1})` : ''}`)
    }
  }
  const provenanceEntries = provenance?.entries ?? {}
  const pending = []
  for (const field of fields) {
    const provenanceEntry = field.section === 'summaries' && provenanceEntries[field.key] === undefined
      ? provenanceEntries[field.sectionKey] ?? null
      : provenanceEntries[field.key] ?? null
    const state = evaluateP3bField({
      field,
      translation: translationMap[field.key],
      provenanceEntry,
    })
    if (!state.ok) {
      pending.push({
        key: field.key,
        reason: state.reason,
        section: state.section,
        ...(state.sourceKind ? {sourceKind: state.sourceKind} : {}),
        ...(state.sourceHash ? {sourceHash: state.sourceHash} : {}),
        ...(state.previousProvenance ? {previousProvenance: state.previousProvenance} : {}),
        ...(state.detail ? {detail: state.detail} : {}),
      })
    }
  }
  const sections = {}
  for (const section of SECTIONS) {
    const sectionFields = fields.filter(field => field.section === section)
    const sectionPending = pending.filter(entry => entry.section === section)
    const pendingEnglishReview = sectionPending.filter(entry => entry.reason === 'pending-english-review').length
    sections[section] = {
      total: sectionFields.length,
      pending: sectionPending.length,
      missing: sectionPending.filter(entry => entry.reason === 'missing').length,
      changed: sectionPending.filter(entry => entry.reason === 'changed' || entry.reason === 'invalid-translation').length,
      seed: sectionPending.filter(entry => entry.reason === 'seed-unreviewed').length,
      pendingEnglishReview,
      complete: sectionFields.length - sectionPending.length,
    }
  }
  const counts = {
    total: fields.length,
    pending: pending.length,
    missing: pending.filter(entry => entry.reason === 'missing').length,
    changed: pending.filter(entry => entry.reason === 'changed' || entry.reason === 'invalid-translation').length,
    seed: pending.filter(entry => entry.reason === 'seed-unreviewed').length,
    pendingEnglishReview: pending.filter(entry => entry.reason === 'pending-english-review').length,
    complete: fields.length - pending.length,
  }
  return {complete: pending.length === 0, counts, sections, pending, fields, pilot: normalizedPilot}
}

module.exports = {
  SECTIONS,
  TRANSPORT_FRAGMENT,
  TRANSPORT_KEY,
  applyCanonicalOverlayEntries,
  applyP3bPilotFilter,
  canonicalKeyFor,
  collectCloudSdkP3bFields,
  docstringKey,
  evaluateCloudSdkP3bCompleteness,
  evaluateP3bField,
  normalizeP3bPilot,
  overlayToTranslationMap,
  paramKey,
  readTransportParameters,
  sectionForCanonicalKey,
  sourceKindLabel,
  summaryKey,
  unknownP3bTranslationKeys,
  validateSectionTranslation,
}
