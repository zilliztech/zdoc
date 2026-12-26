'use strict'

// Shared translation stage wiring for the cloud-sdk refresh lane.
//
// US-08B / PR-8a (D1 + D8) wired the zh-CN `summaries` overlay through
// `common/upstream/translation-stage.js`; PR-7 extends the same adapter to the
// offline P3b contract:
//
//   - locales: zh-CN (legacy default) and ja-JP (H.13/H.14 same-batch locale)
//   - scopes: `summaries` (byte-identical legacy behavior) and `full` (P3b:
//     summaries + curated docstrings + per-parameter descriptions keyed by
//     stable method/param identity + shared transport-parameters prose)
//   - source rule (H.11): every translated field derives ONLY from merged
//     reviewed English (`meta/i18n/en.json`, optionally annotated by
//     `en.provenance.json`, plus the committed curated transport markdown).
//     Fields missing reviewed English curation are reported as
//     `pending-english-review` and block stage/publish; apply still opens a
//     Draft PR. No model call is made for them.
//   - grouped pending artifact: `translation-pending.json` entries carry their
//     section and the artifact carries per-section counts; provenance sidecars
//     are section-keyed (`summary:`, `docstring:`, `param:`, `transportParameters`)
//     and bind each translation to the SHA-256 of the reviewed English source.
//
// The module is pure with respect to the repository: it writes only inside the
// staged meta tree handed in and (when asked) the run `outDir` artifact. Model
// execution is injected (`client` / `createClient`) or resolved by the shared
// runtime from the D6 provider chain. Tests and report/off modes make zero
// network/model calls.

const fs = require('node:fs')
const path = require('node:path')

const {
  buildTranslationPendingArtifact,
  createTranslationCache,
  evaluateTranslationGate,
  planPendingTranslations,
  runTranslationStage,
  sha256Hex,
  validateTranslationDefault,
} = require('../../common/upstream/translation-stage')
const {
  validateTranslationPendingArtifact,
} = require('../../common/upstream/production-schemas')
const {
  TRANSLATED_LOCALES,
  loadEnglishOverlay,
  loadEnglishProvenance,
  loadPages,
  loadTranslationProvenance,
  loadTranslations,
  normalizeTranslationScope,
  translationProvenancePath,
  translationsPath,
} = require('../cloudSdkFragments')
const {
  SECTIONS,
  applyCanonicalOverlayEntries,
  applyP3bPilotFilter,
  collectCloudSdkP3bFields,
  evaluateP3bField,
  normalizeP3bPilot,
  overlayToTranslationMap,
  unknownP3bTranslationKeys,
  validateSectionTranslation,
} = require('../cloudSdkTranslationContract')

const TRANSLATION_LOCALE = 'zh-CN'
const TRANSLATION_LOCALES = Object.freeze([...TRANSLATED_LOCALES])
const TRANSLATION_SCOPE = 'summaries'
const FULL_SCOPE = 'full'
const STAGE_ID = 'translate-zh'
const PROVENANCE_FILE = 'zh-CN.provenance.json'
const PROVENANCE_SCHEMA_VERSION = '1.0'
const PROVENANCE_VALUES = Object.freeze(['reviewed', 'translated', 'seed', 'pending'])
const SHA256_HEX = /^[0-9a-f]{64}$/u
const PENDING_ARTIFACT = 'translation-pending.json'

function fail(code, message) {
  const error = new Error(`${code}: ${message}`)
  error.code = code
  throw error
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function writeJsonAtomic(filePath, value) {
  const directory = path.dirname(filePath)
  const temp = path.join(directory, `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`)
  try {
    fs.mkdirSync(directory, {recursive: true})
    fs.writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`)
    fs.renameSync(temp, filePath)
  } catch (error) {
    try {
      fs.rmSync(temp, {force: true})
    } catch {
      // Best effort temp cleanup.
    }
    throw error
  }
}

function normalizeLocale(locale) {
  const effective = locale ?? TRANSLATION_LOCALE
  if (!TRANSLATION_LOCALES.includes(effective)) {
    fail('CLOUD_SDK_TRANSLATION_LOCALE', `${effective}: expected one of ${TRANSLATION_LOCALES.join(', ')}`)
  }
  return effective
}

function overlayPath(metaDir, locale = TRANSLATION_LOCALE) {
  return translationsPath(metaDir, normalizeLocale(locale))
}

function provenancePath(metaDir, locale = TRANSLATION_LOCALE) {
  return translationProvenancePath(metaDir, normalizeLocale(locale))
}

/** Read the staged overlay, failing closed like the generator when the file is
 * absent (`CLOUD_SDK_TRANSLATION_MISSING`). Legacy `methodSummaries` sections
 * are tolerated on read and ignored (D8); they are never written back. */
function readTranslationOverlay(metaDir, locale = TRANSLATION_LOCALE) {
  const effectiveLocale = normalizeLocale(locale)
  const file = overlayPath(metaDir, effectiveLocale)
  if (!fs.existsSync(file)) {
    fail('CLOUD_SDK_TRANSLATION_MISSING', `${effectiveLocale}: i18n/${effectiveLocale}.json`)
  }
  const overlay = loadTranslations(metaDir, effectiveLocale)
  if (!overlay || typeof overlay !== 'object' || Array.isArray(overlay)) {
    fail('CLOUD_SDK_TRANSLATION_SECTION', `${file}: overlay must be an object`)
  }
  if (overlay.summaries !== undefined && !isPlainObject(overlay.summaries)) {
    fail('CLOUD_SDK_TRANSLATION_SECTION', `${file}: summaries`)
  }
  return {overlay, summaries: overlay.summaries ?? {}}
}

/** Source entries: one `summaries[slug]` key per page, method pages included. */
function summarySourceEntries(metaDir) {
  const {pages} = loadPages(metaDir)
  return pages.map(page => ({key: page.slug, text: page.summary}))
}

/** Optional provenance sidecar:
 * `{schemaVersion, locale, entries: {<key>: {sourceHash, provenance, ...}}}`.
 * Missing sidecar is the legacy compatible state (every overlay string counts
 * as reviewed). A malformed sidecar fails closed. Legacy summary-only entries
 * are keyed by page slug; P3b entries use section-qualified canonical keys. */
function readTranslationProvenance(metaDir, locale = TRANSLATION_LOCALE) {
  const effectiveLocale = normalizeLocale(locale)
  const file = provenancePath(metaDir, effectiveLocale)
  if (!fs.existsSync(file)) return {exists: false, entries: {}}
  const loaded = loadTranslationProvenance(metaDir, effectiveLocale)
  return {exists: loaded.exists, entries: loaded.entries}
}

/** Build the shared translation-stage inputs for a staged meta tree. Existing
 * overlay entries are passed through untouched (strings stay reviewed legacy
 * values); provenance seed/pending marks are pending inputs; a source-hash
 * mismatch (or an explicit lane `changedKeys` entry) marks a key changed. */
function planCloudSdkSummaryTranslation({metaDir, changedKeys = [], locale = TRANSLATION_LOCALE} = {}) {
  if (!nonEmptyString(metaDir)) fail('CLOUD_SDK_TRANSLATION_META_REQUIRED', 'metaDir is required')
  if (!Array.isArray(changedKeys)) fail('CLOUD_SDK_TRANSLATION_CHANGED_KEYS_INVALID', 'changedKeys must be an array of page slugs')
  const effectiveLocale = normalizeLocale(locale)
  const sourceEntries = summarySourceEntries(metaDir)
  const {summaries} = readTranslationOverlay(metaDir, effectiveLocale)
  const provenance = readTranslationProvenance(metaDir, effectiveLocale)
  const provenanceByKey = {}
  const pendingChanged = new Set()
  for (const key of changedKeys) {
    if (typeof key !== 'string' || key.length === 0) {
      fail('CLOUD_SDK_TRANSLATION_CHANGED_KEYS_INVALID', 'changedKeys must contain non-empty page slugs')
    }
    pendingChanged.add(key)
  }
  for (const source of sourceEntries) {
    const recorded = provenance.entries[source.key]
    if (!recorded) continue
    if (recorded.provenance === 'seed' || recorded.provenance === 'pending') {
      provenanceByKey[source.key] = recorded.provenance
    }
    if (recorded.sourceHash !== sha256Hex(source.text)) pendingChanged.add(source.key)
  }
  return {
    locale: effectiveLocale,
    sourceEntries,
    existingTranslations: summaries,
    provenanceByKey,
    changedKeys: [...pendingChanged].sort(),
    provenance,
  }
}

/** Cloud-sdk summary validator hook layered over the shared default
 * (placeholder/code-token/reference/structure parity). */
function validateSummaryTranslation({sourceText, translation}) {
  const result = validateTranslationDefault({sourceText, translation})
  if (!result.ok) return result
  if (typeof translation !== 'string' || translation.trim().length === 0) {
    return {ok: false, reason: 'empty-translation'}
  }
  return {ok: true}
}

function writeOverlay(metaDir, summaries, locale = TRANSLATION_LOCALE) {
  // Canonical legacy shape: `{locale, summaries}` only. A legacy
  // `methodSummaries` section is neither read nor re-introduced (D8).
  const document = {locale, summaries}
  writeJsonAtomic(overlayPath(metaDir, locale), document)
  return document
}

function buildProvenanceDocument({sourceEntries, summaries, appliedEntries, previousProvenance, locale = TRANSLATION_LOCALE}) {
  const appliedByKey = new Map(appliedEntries.map(entry => [entry.key, entry]))
  const entries = {}
  for (const source of sourceEntries) {
    const prior = previousProvenance.entries[source.key] ?? null
    const applied = appliedByKey.get(source.key) ?? null
    const currentText = summaries[source.key]
    if (applied) {
      entries[source.key] = {
        sourceHash: sha256Hex(source.text),
        provenance: applied.provenance === 'reviewed' ? 'reviewed' : 'translated',
      }
    } else if (typeof currentText === 'string' && currentText.trim().length > 0) {
      if (prior) {
        // Never advance a pending/changed key's recorded hash without a
        // freshly accepted translation; report mode and fail-closed runs rely
        // on the previous hash to keep flagging it.
        entries[source.key] = prior
      } else {
        entries[source.key] = {sourceHash: sha256Hex(source.text), provenance: 'reviewed'}
      }
    } else if (prior) {
      entries[source.key] = prior
    }
  }
  return {
    schemaVersion: PROVENANCE_SCHEMA_VERSION,
    locale,
    entries,
  }
}

/** Execute the shared translation stage for cloud-sdk `summaries`.
 *
 * `mode` is the shared stage mode (`report` | `proposals` | `apply`). `report`
 * makes no model calls and writes nothing; `apply` writes accepted values back
 * into the staged `i18n/zh-CN.json` (preserving reviewed entries for unchanged
 * pages) and refreshes the provenance sidecar. Remaining missing/changed keys
 * are returned in the validated `translation-pending.json` document. */
async function runCloudSdkSummaryTranslation({
  metaDir,
  mode = 'report',
  changedKeys = [],
  locale = TRANSLATION_LOCALE,
  client,
  createClient,
  env,
  limits,
  cache,
  provider,
  providerOptions,
  account,
  pricing,
  totalBudgetUsd,
  scopeBudgetsUsd,
  now,
  sleep,
  hooks,
  model,
  missingKey = 'degrade',
  stageId = STAGE_ID,
} = {}) {
  if (!nonEmptyString(metaDir)) fail('CLOUD_SDK_TRANSLATION_META_REQUIRED', 'metaDir is required')
  const effectiveLocale = normalizeLocale(locale)
  const plan = planCloudSdkSummaryTranslation({metaDir, changedKeys, locale: effectiveLocale})
  const written = {done: false}
  let stagedSummariesAfter = plan.existingTranslations
  let appliedEntries = []

  const writeBack = ({accepted}) => {
    const merged = {...plan.existingTranslations}
    for (const entry of accepted) merged[entry.key] = entry.translation
    writeOverlay(metaDir, merged, effectiveLocale)
    stagedSummariesAfter = merged
    written.done = true
  }

  const result = await runTranslationStage({
    lane: 'cloud-sdk',
    scope: TRANSLATION_SCOPE,
    stageId,
    locale: effectiveLocale,
    mode,
    sourceEntries: plan.sourceEntries,
    existingTranslations: plan.existingTranslations,
    provenanceByKey: plan.provenanceByKey,
    changedKeys: plan.changedKeys,
    missingKey,
    validateTranslation: validateSummaryTranslation,
    writeBack,
    ...(client !== undefined ? {client} : {}),
    ...(createClient !== undefined ? {createClient} : {}),
    ...(env !== undefined ? {env} : {}),
    ...(limits !== undefined ? {limits} : {}),
    ...(cache !== undefined ? {cache} : {}),
    ...(provider !== undefined ? {provider} : {}),
    ...(providerOptions !== undefined ? {providerOptions} : {}),
    ...(account !== undefined ? {account} : {}),
    ...(pricing !== undefined ? {pricing} : {}),
    ...(totalBudgetUsd !== undefined ? {totalBudgetUsd} : {}),
    ...(scopeBudgetsUsd !== undefined ? {scopeBudgetsUsd} : {}),
    ...(now !== undefined ? {now} : {}),
    ...(sleep !== undefined ? {sleep} : {}),
    ...(hooks !== undefined ? {hooks} : {}),
    ...(model !== undefined ? {model} : {}),
  })

  if (mode === 'apply') {
    appliedEntries = result.applied ?? []
    // writeBack may not have run (no accepted entries): the staged overlay
    // still exists and its existing entries need provenance tracked.
    const {summaries} = readTranslationOverlay(metaDir, effectiveLocale)
    stagedSummariesAfter = summaries
    const provenance = buildProvenanceDocument({
      sourceEntries: plan.sourceEntries,
      summaries: stagedSummariesAfter,
      appliedEntries,
      previousProvenance: plan.provenance,
      locale: effectiveLocale,
    })
    writeJsonAtomic(provenancePath(metaDir, effectiveLocale), provenance)
  }

  // The shared stage returns `pending: null` in `off` mode; the lane gate is
  // still fail-closed, so compute the exact pending artifact from the current
  // overlay inputs instead of treating off as complete.
  const pending = result.mode === 'off'
    ? buildTranslationPendingArtifact({
        lane: 'cloud-sdk',
        plan: planPendingTranslations({
          sourceEntries: plan.sourceEntries,
          existingTranslations: plan.existingTranslations,
          provenanceByKey: plan.provenanceByKey,
          changedKeys: plan.changedKeys,
          locale: effectiveLocale,
          scope: TRANSLATION_SCOPE,
        }),
      })
    : validateTranslationPendingArtifact(result.pending)
  return {
    result,
    pending,
    cache: result.cache,
    changedKeys: plan.changedKeys,
    sourceEntries: plan.sourceEntries,
    overlayPath: overlayPath(metaDir, effectiveLocale),
    provenancePath: provenancePath(metaDir, effectiveLocale),
    wroteOverlay: written.done,
    locale: effectiveLocale,
    translationScope: TRANSLATION_SCOPE,
  }
}

// ---------------------------------------------------------------------------
// P3b section-aware planning/execution (H.11 reviewed-English-only source).

function fieldMapFor(fields) {
  return new Map(fields.map(field => [field.key, field]))
}

function p3bProvenanceEntry(provenance, field) {
  if (!provenance?.entries) return null
  if (provenance.entries[field.key] !== undefined) return provenance.entries[field.key]
  // Legacy summary-only sidecars keyed summaries by bare page slug.
  if (field.section === 'summaries' && provenance.entries[field.sectionKey] !== undefined) {
    return provenance.entries[field.sectionKey]
  }
  return null
}

function canonicalChangedKey(fields, key) {
  if (fields.some(field => field.key === key)) return key
  const summary = fields.find(field => field.section === 'summaries' && field.sectionKey === key)
  return summary ? summary.key : key
}

/** Plan P3b keys for a staged meta tree. Returns the reviewed-English source
 * entries (eligible for model translation), the English-review-blocked keys
 * (`pending-english-review`), stage inputs and the exact field descriptors.
 * An optional `pilot` (PR-8) restricts the planned universe to the
 * deterministic in-scope subset shared with the generator/gates. */
function planCloudSdkP3bTranslation({metaDir, locale = TRANSLATION_LOCALE, changedKeys = [], translationScope = FULL_SCOPE, pilot = undefined} = {}) {
  if (!nonEmptyString(metaDir)) fail('CLOUD_SDK_TRANSLATION_META_REQUIRED', 'metaDir is required')
  const effectiveLocale = normalizeLocale(locale)
  const scope = normalizeTranslationScope(translationScope)
  if (scope !== FULL_SCOPE) fail('CLOUD_SDK_TRANSLATION_SCOPE_INVALID', `P3b planning requires full scope, got ${scope}`)
  if (!Array.isArray(changedKeys)) fail('CLOUD_SDK_TRANSLATION_CHANGED_KEYS_INVALID', 'changedKeys must be an array')
  const normalizedPilot = normalizeP3bPilot(pilot)
  const pages = loadPages(metaDir).pages
  const englishOverlay = loadEnglishOverlay(metaDir, {pages})
  const englishProvenance = loadEnglishProvenance(metaDir, {pages})
  const overlayFile = overlayPath(metaDir, effectiveLocale)
  const overlayExists = fs.existsSync(overlayFile)
  const overlay = overlayExists ? loadTranslations(metaDir, effectiveLocale, {pages}) : null
  const provenance = loadTranslationProvenance(metaDir, effectiveLocale, {pages})
  const collected = collectCloudSdkP3bFields({
    fragmentRoot: metaDir,
    pages,
    englishOverlay,
    englishProvenance,
  })
  const fields = applyP3bPilotFilter(collected.fields, normalizedPilot)
  const translationMap = overlayToTranslationMap(overlay)
  // Unknown P3b keys are tolerated on read; apply prunes them when the overlay
  // is rewritten. The generator full-mode gate fails closed on orphan keys.
  const unknownKeys = unknownP3bTranslationKeys(overlay, collected.fields)
  // Out-of-pilot translation bytes are preserved verbatim when apply rewrites
  // the overlay: a narrowed pilot never drops translations outside its scope.
  const preservedOutOfScope = {}
  if (normalizedPilot) {
    const inScopeKeys = new Set(fields.map(field => field.key))
    for (const [key, value] of Object.entries(translationMap)) {
      if (!inScopeKeys.has(key)) preservedOutOfScope[key] = value
    }
  }
  const blockedEntries = []
  const sourceEntries = []
  const existingTranslations = {}
  const reusableKeys = new Set()
  const provenanceByKey = {}
  const pendingChanged = new Set()
  for (const key of changedKeys) {
    if (typeof key !== 'string' || key.length === 0) {
      fail('CLOUD_SDK_TRANSLATION_CHANGED_KEYS_INVALID', 'changedKeys must contain non-empty keys')
    }
    pendingChanged.add(canonicalChangedKey(fields, key))
  }
  for (const field of fields) {
    if (field.sourceStatus !== 'reviewed') {
      blockedEntries.push({
        key: field.key,
        reason: 'pending-english-review',
        section: field.section,
        sourceKind: field.sourceStatus === 'agent_proposed' ? 'agent_proposed' : field.sourceStatus === 'seed' ? 'seed_english' : 'missing',
        detail: field.sourceDetail ?? 'english-source-missing',
      })
      continue
    }
    sourceEntries.push({key: field.key, text: field.sourceText})
    const translation = translationMap[field.key]
    const provenanceEntry = p3bProvenanceEntry(provenance, field)
    // Explicitly changed keys are always retranslated, even if the overlay and
    // provenance still look complete.
    if (pendingChanged.has(field.key)) {
      if (typeof translation === 'string' && translation.length > 0) existingTranslations[field.key] = translation
      continue
    }
    const state = evaluateP3bField({field, translation, provenanceEntry})
    if (state.ok) {
      existingTranslations[field.key] = translation
      reusableKeys.add(field.key)
      continue
    }
    if (state.reason === 'missing') {
      // Leave absent so the shared stage reports `missing`.
      continue
    }
    if (typeof translation === 'string' && translation.length > 0) {
      existingTranslations[field.key] = translation
    }
    if (state.reason === 'seed-unreviewed' || state.reason === 'pending-unreviewed') {
      if (provenanceEntry?.provenance === 'seed') provenanceByKey[field.key] = 'seed'
      else provenanceByKey[field.key] = 'pending'
    } else if (state.reason === 'changed' || state.reason === 'invalid-translation') {
      pendingChanged.add(field.key)
    } else if (state.reason === 'pending-english-review') {
      // provenance sourceKind not reviewed_english while current source is
      // reviewed: force retranslation.
      pendingChanged.add(field.key)
    }
  }
  return {
    locale: effectiveLocale,
    scope: FULL_SCOPE,
    pages,
    englishOverlay,
    englishProvenance,
    overlay,
    overlayExists,
    provenance,
    fields,
    pilot: normalizedPilot,
    unknownKeys,
    preservedOutOfScope,
    sourceEntries,
    existingTranslations,
    provenanceByKey,
    changedKeys: [...pendingChanged].sort(),
    blockedEntries,
    reusableKeys,
    translationMap,
  }
}

function buildP3bSectionCounts(fields, entries) {
  const sections = {}
  for (const section of SECTIONS) {
    const sectionFields = fields.filter(field => field.section === section)
    const sectionPending = entries.filter(entry => entry.section === section)
    sections[section] = {
      total: sectionFields.length,
      pending: sectionPending.length,
      missing: sectionPending.filter(entry => entry.reason === 'missing').length,
      changed: sectionPending.filter(entry => entry.reason === 'changed' || entry.reason === 'invalid-translation').length,
      seed: sectionPending.filter(entry => entry.reason === 'seed-unreviewed').length,
      pendingEnglishReview: sectionPending.filter(entry => entry.reason === 'pending-english-review').length,
      complete: sectionFields.length - sectionPending.length,
    }
  }
  return sections
}

function finalizeP3bPending({artifact, fields, blockedEntries, locale}) {
  const fieldsByKey = fieldMapFor(fields)
  const order = new Map(fields.map((field, index) => [field.key, index]))
  const merged = new Map()
  for (const entry of artifact.pending ?? []) {
    const field = fieldsByKey.get(entry.key)
    merged.set(entry.key, {
      ...entry,
      ...(field ? {section: field.section} : {}),
    })
  }
  for (const entry of blockedEntries) {
    merged.set(entry.key, {...entry})
  }
  const pending = [...merged.values()].sort((left, right) => (order.get(left.key) ?? 0) - (order.get(right.key) ?? 0))
  const sections = buildP3bSectionCounts(fields, pending)
  const counts = {
    total: fields.length,
    pending: pending.length,
    missing: pending.filter(entry => entry.reason === 'missing').length,
    changed: pending.filter(entry => entry.reason === 'changed' || entry.reason === 'invalid-translation').length,
    seed: pending.filter(entry => entry.reason === 'seed-unreviewed').length,
    pendingEnglishReview: pending.filter(entry => entry.reason === 'pending-english-review').length,
    complete: fields.length - pending.length,
  }
  const document = {
    schemaVersion: artifact.schemaVersion,
    lane: artifact.lane,
    locale,
    scope: FULL_SCOPE,
    complete: pending.length === 0,
    counts,
    sections,
    pending,
    provenance: artifact.provenance,
  }
  return validateTranslationPendingArtifact(document)
}

function buildP3bOverlayDocument({locale, fields, existingOverlay, acceptedByKey, reusableKeys, preservedOutOfScope = null}) {
  const summaries = {}
  const docstrings = {}
  const paramDescriptions = {}
  let transportParameters
  // Out-of-pilot translations are restored verbatim before the in-scope
  // entries (PR-8 pilot preservation).
  if (preservedOutOfScope && Object.keys(preservedOutOfScope).length > 0) {
    const preserved = {summaries, docstrings, paramDescriptions, transportParameters: undefined}
    applyCanonicalOverlayEntries(preserved, preservedOutOfScope)
    for (const [identity, params] of Object.entries(preserved.paramDescriptions ?? {})) {
      paramDescriptions[identity] = {...params}
    }
    transportParameters = preserved.transportParameters
  }
  for (const field of fields) {
    const accepted = acceptedByKey.get(field.key)
    const existing = reusableKeys && reusableKeys.has(field.key)
      ? field.section === 'summaries'
        ? existingOverlay?.summaries?.[field.sectionKey]
        : field.section === 'docstrings'
          ? existingOverlay?.docstrings?.[field.sectionKey]
          : field.section === 'paramDescriptions'
            ? existingOverlay?.paramDescriptions?.[field.identity]?.[field.param]
            : existingOverlay?.transportParameters
      : undefined
    const value = accepted ?? existing
    if (field.section === 'summaries') {
      if (typeof value === 'string' && value.trim().length > 0) summaries[field.sectionKey] = value
    } else if (field.section === 'docstrings') {
      if (typeof value === 'string' && value.trim().length > 0) docstrings[field.sectionKey] = value
    } else if (field.section === 'paramDescriptions') {
      if (typeof value === 'string' && value.trim().length > 0) {
        if (!paramDescriptions[field.identity]) paramDescriptions[field.identity] = {}
        paramDescriptions[field.identity][field.param] = value
      }
    } else if (field.section === 'transportParameters') {
      if (typeof value === 'string' && value.trim().length > 0) transportParameters = value
    }
  }
  const document = {locale, summaries}
  if (Object.keys(docstrings).length > 0) document.docstrings = docstrings
  if (Object.keys(paramDescriptions).length > 0) document.paramDescriptions = paramDescriptions
  if (transportParameters !== undefined) document.transportParameters = transportParameters
  return document
}

function buildP3bProvenanceDocument({locale, fields, overlayDocument, appliedEntries, previousProvenance, preservedEntries = null}) {
  const appliedByKey = new Map(appliedEntries.map(entry => [entry.key, entry]))
  const previousEntries = previousProvenance?.entries ?? {}
  const overlayMap = overlayToTranslationMap(overlayDocument)
  const entries = {}
  // Out-of-pilot provenance bindings are carried verbatim: a narrowed pilot
  // apply never drops the reviewed source bindings outside its scope (PR-8).
  if (preservedEntries) {
    for (const [key, entry] of Object.entries(preservedEntries)) {
      entries[key] = entry
    }
  }
  for (const field of fields) {
    if (field.sourceStatus !== 'reviewed') continue
    const prior = field.section === 'summaries' && previousEntries[field.key] === undefined
      ? previousEntries[field.sectionKey] ?? null
      : previousEntries[field.key] ?? null
    const applied = appliedByKey.get(field.key) ?? null
    const currentTranslation = overlayMap[field.key]
    if (applied) {
      entries[field.key] = {
        sourceHash: field.sourceHash,
        provenance: applied.provenance === 'reviewed' ? 'reviewed' : 'translated',
        sourceKind: 'reviewed_english',
        section: field.section,
        key: field.sectionKey,
      }
    } else if (prior) {
      // Legacy summary-only sidecars recorded no sourceKind; normalize the
      // carried entry into the P3b shape as non-reviewed seed provenance so
      // schema validation stays strict and completeness still reports it.
      entries[field.key] = prior.sourceKind === undefined
        ? {...prior, sourceKind: 'seed_english'}
        : prior
    } else if (typeof currentTranslation === 'string' && currentTranslation.trim().length > 0) {
      // No provenance entry existed for a pre-existing translation: do not
      // invent reviewed provenance in P3b; the planner flags it
      // `pending-unreviewed` until a fresh accepted translation records it.
    }
  }
  return {
    schemaVersion: PROVENANCE_SCHEMA_VERSION,
    locale,
    entries,
  }
}

function buildP3bStageValidator(fieldsByKey) {
  return ({key, sourceText, translation}) => {
    const field = fieldsByKey.get(key)
    if (!field) return {ok: false, reason: 'unknown-key'}
    return validateSectionTranslation({
      section: field.section,
      sourceText: field.sourceText ?? sourceText,
      translation,
    })
  }
}

function emptyStageResult({locale, mode, stageId, status = 'off', reason = null, pending = null, counts = {}}) {
  return {
    schemaVersion: '1.0',
    lane: 'cloud-sdk',
    locale,
    scope: FULL_SCOPE,
    stageId,
    mode,
    status,
    reason,
    complete: pending ? pending.complete : null,
    counts: {
      sourceKeys: counts.sourceKeys ?? 0,
      pendingBefore: counts.pendingBefore ?? 0,
      cached: counts.cached ?? 0,
      modelItems: counts.modelItems ?? 0,
      batches: counts.batches ?? 0,
      calls: counts.calls ?? 0,
      accepted: counts.accepted ?? 0,
      applied: counts.applied ?? 0,
      proposals: counts.proposals ?? 0,
      rejected: counts.rejected ?? 0,
      unresolved: counts.unresolved ?? 0,
      pending: counts.pending ?? (pending ? pending.pending.length : 0),
    },
    pending,
    accepted: [],
    applied: [],
    proposals: [],
    unresolved: [],
    cache: createTranslationCache(),
    runtime: null,
  }
}

/** Execute the P3b section-aware translation stage for one locale. Report/off
 * make zero model calls and zero writes to the meta tree; stage/apply with any
 * pending-english-review field make zero model calls and fail closed through
 * the returned pending document; apply writes only accepted translations into
 * the staged meta tree plus the canonical section-keyed provenance sidecar. */
async function runCloudSdkP3bTranslation({
  metaDir,
  locale = TRANSLATION_LOCALE,
  translationScope = FULL_SCOPE,
  mode = 'report',
  changedKeys = [],
  pilot = undefined,
  client,
  createClient,
  env,
  limits,
  cache,
  provider,
  providerOptions,
  account,
  pricing,
  totalBudgetUsd,
  scopeBudgetsUsd,
  estimateCostUsd,
  replayContent,
  replayDecisionsPath,
  now,
  sleep,
  hooks,
  model,
  missingKey = 'degrade',
  stageId = STAGE_ID,
} = {}) {
  const plan = planCloudSdkP3bTranslation({metaDir, locale, changedKeys, translationScope, pilot})
  const effectiveLocale = plan.locale
  const fieldsByKey = fieldMapFor(plan.fields)
  let documented = plan.overlay
  const written = {done: false}
  const replayOptions = {
    ...(replayContent !== undefined && replayContent !== null ? {replayContent} : {}),
    ...(replayDecisionsPath !== undefined && replayDecisionsPath !== null ? {replayDecisionsPath} : {}),
  }

  if (mode === 'off') {
    const stageResult = await runTranslationStage({
      lane: 'cloud-sdk',
      scope: FULL_SCOPE,
      stageId,
      locale: effectiveLocale,
      mode: 'off',
    })
    const stagePending = buildTranslationPendingArtifact({
      lane: 'cloud-sdk',
      plan: planPendingTranslations({
        sourceEntries: plan.sourceEntries,
        existingTranslations: plan.existingTranslations,
        provenanceByKey: plan.provenanceByKey,
        changedKeys: plan.changedKeys,
        locale: effectiveLocale,
        scope: FULL_SCOPE,
      }),
    })
    const pending = finalizeP3bPending({
      artifact: stagePending,
      fields: plan.fields,
      blockedEntries: plan.blockedEntries,
      locale: effectiveLocale,
    })
    const result = {
      ...stageResult,
      complete: pending.complete,
      pending,
      counts: {...stageResult.counts, sourceKeys: plan.fields.length, pending: pending.pending.length, pendingEnglishReview: pending.counts.pendingEnglishReview},
    }
    return {
      result,
      pending,
      cache: result.cache,
      changedKeys: plan.changedKeys,
      sourceEntries: plan.sourceEntries,
      pilot: plan.pilot,
      overlayPath: overlayPath(metaDir, effectiveLocale),
      provenancePath: provenancePath(metaDir, effectiveLocale),
      wroteOverlay: false,
      locale: effectiveLocale,
      translationScope: FULL_SCOPE,
    }
  }

  if (mode === 'report') {
    const stageResult = await runTranslationStage({
      lane: 'cloud-sdk',
      scope: FULL_SCOPE,
      stageId,
      locale: effectiveLocale,
      mode: 'report',
      sourceEntries: plan.sourceEntries,
      existingTranslations: plan.existingTranslations,
      provenanceByKey: plan.provenanceByKey,
      changedKeys: plan.changedKeys,
      missingKey,
      validateTranslation: buildP3bStageValidator(fieldsByKey),
    })
    const pending = finalizeP3bPending({
      artifact: validateTranslationPendingArtifact(stageResult.pending),
      fields: plan.fields,
      blockedEntries: plan.blockedEntries,
      locale: effectiveLocale,
    })
    const result = {
      ...stageResult,
      complete: pending.complete,
      pending,
      pilot: plan.pilot,
      counts: {...stageResult.counts, sourceKeys: plan.fields.length, pending: pending.pending.length, pendingEnglishReview: pending.counts.pendingEnglishReview},
    }
    return {
      result,
      pending,
      cache: result.cache,
      changedKeys: plan.changedKeys,
      sourceEntries: plan.sourceEntries,
      pilot: plan.pilot,
      overlayPath: overlayPath(metaDir, effectiveLocale),
      provenancePath: provenancePath(metaDir, effectiveLocale),
      wroteOverlay: false,
      locale: effectiveLocale,
      translationScope: FULL_SCOPE,
    }
  }

  if (plan.blockedEntries.length > 0) {
    // H.11: never call a model or write translations while any required field
    // lacks merged reviewed English curation. The pending artifact names the
    // exact pending-english-review keys and the lane gate fails closed.
    const stagePending = buildTranslationPendingArtifact({
      lane: 'cloud-sdk',
      plan: planPendingTranslations({
        sourceEntries: plan.sourceEntries,
        existingTranslations: plan.existingTranslations,
        provenanceByKey: plan.provenanceByKey,
        changedKeys: plan.changedKeys,
        locale: effectiveLocale,
        scope: FULL_SCOPE,
      }),
    })
    const pending = finalizeP3bPending({
      artifact: stagePending,
      fields: plan.fields,
      blockedEntries: plan.blockedEntries,
      locale: effectiveLocale,
    })
    const result = {
      ...emptyStageResult({
        locale: effectiveLocale,
        mode,
        stageId,
        status: 'blocked-english-review',
        reason: 'pending-english-review',
        pending,
        counts: {
          sourceKeys: plan.fields.length,
          pendingBefore: pending.pending.length,
          pending: pending.pending.length,
          pendingEnglishReview: pending.counts.pendingEnglishReview,
        },
      }),
      pilot: plan.pilot,
    }
    return {
      result,
      pending,
      cache: result.cache,
      changedKeys: plan.changedKeys,
      sourceEntries: plan.sourceEntries,
      pilot: plan.pilot,
      overlayPath: overlayPath(metaDir, effectiveLocale),
      provenancePath: provenancePath(metaDir, effectiveLocale),
      wroteOverlay: false,
      locale: effectiveLocale,
      translationScope: FULL_SCOPE,
    }
  }

  const writeBack = ({accepted}) => {
    const acceptedByKey = new Map(accepted.map(entry => [entry.key, entry.translation]))
    const document = buildP3bOverlayDocument({
      locale: effectiveLocale,
      fields: plan.fields,
      existingOverlay: plan.overlay,
      acceptedByKey,
      reusableKeys: plan.reusableKeys,
      preservedOutOfScope: plan.preservedOutOfScope,
    })
    writeJsonAtomic(overlayPath(metaDir, effectiveLocale), document)
    documented = document
    written.done = true
    return {appliedKeys: accepted.map(entry => entry.key)}
  }

  const stageResult = await runTranslationStage({
    lane: 'cloud-sdk',
    scope: FULL_SCOPE,
    stageId,
    locale: effectiveLocale,
    mode,
    sourceEntries: plan.sourceEntries,
    existingTranslations: plan.existingTranslations,
    provenanceByKey: plan.provenanceByKey,
    changedKeys: plan.changedKeys,
    missingKey,
    validateTranslation: buildP3bStageValidator(fieldsByKey),
    writeBack,
    ...replayOptions,
    ...(client !== undefined ? {client} : {}),
    ...(createClient !== undefined ? {createClient} : {}),
    ...(env !== undefined ? {env} : {}),
    ...(limits !== undefined ? {limits} : {}),
    ...(cache !== undefined ? {cache} : {}),
    ...(provider !== undefined ? {provider} : {}),
    ...(providerOptions !== undefined ? {providerOptions} : {}),
    ...(account !== undefined ? {account} : {}),
    ...(pricing !== undefined ? {pricing} : {}),
    ...(totalBudgetUsd !== undefined ? {totalBudgetUsd} : {}),
    ...(scopeBudgetsUsd !== undefined ? {scopeBudgetsUsd} : {}),
    ...(estimateCostUsd !== undefined ? {estimateCostUsd} : {}),
    ...(now !== undefined ? {now} : {}),
    ...(sleep !== undefined ? {sleep} : {}),
    ...(hooks !== undefined ? {hooks} : {}),
    ...(model !== undefined ? {model} : {}),
  })

  if (mode === 'apply' && (written.done || plan.overlayExists)) {
    const appliedEntries = stageResult.applied ?? []
    const overlayDocument = written.done
      ? documented
      : loadTranslations(metaDir, effectiveLocale, {pages: plan.pages})
    // Provenance keys not owned by an in-scope field (out-of-pilot entries and
    // legacy bare-slug summary keys) are preserved verbatim.
    const inScopeProvenanceKeys = new Set()
    for (const field of plan.fields) {
      inScopeProvenanceKeys.add(field.key)
      if (field.section === 'summaries') inScopeProvenanceKeys.add(field.sectionKey)
    }
    const preservedProvenanceEntries = {}
    for (const [key, entry] of Object.entries(plan.provenance.entries ?? {})) {
      if (!inScopeProvenanceKeys.has(key)) preservedProvenanceEntries[key] = entry
    }
    const provenanceDocument = buildP3bProvenanceDocument({
      locale: effectiveLocale,
      fields: plan.fields,
      overlayDocument: overlayDocument ?? {locale: effectiveLocale, summaries: {}},
      appliedEntries,
      previousProvenance: plan.provenance,
      preservedEntries: plan.pilot ? preservedProvenanceEntries : null,
    })
    writeJsonAtomic(provenancePath(metaDir, effectiveLocale), provenanceDocument)
  }

  const pending = finalizeP3bPending({
    artifact: validateTranslationPendingArtifact(stageResult.pending),
    fields: plan.fields,
    blockedEntries: plan.blockedEntries,
    locale: effectiveLocale,
  })
  const result = {
    ...stageResult,
    complete: pending.complete,
    pending,
    pilot: plan.pilot,
    counts: {...stageResult.counts, sourceKeys: plan.fields.length, pending: pending.pending.length, pendingEnglishReview: pending.counts.pendingEnglishReview},
  }
  return {
    result,
    pending,
    cache: result.cache,
    changedKeys: plan.changedKeys,
    sourceEntries: plan.sourceEntries,
    pilot: plan.pilot,
    overlayPath: overlayPath(metaDir, effectiveLocale),
    provenancePath: provenancePath(metaDir, effectiveLocale),
    wroteOverlay: written.done,
    locale: effectiveLocale,
    translationScope: FULL_SCOPE,
  }
}

/** Unified entrypoint: `translationScope` selects the legacy summary-only
 * adapter or the P3b full-scope adapter; both locales are supported. */
async function runCloudSdkTranslation({
  metaDir,
  locale = TRANSLATION_LOCALE,
  translationScope = TRANSLATION_SCOPE,
  ...options
} = {}) {
  const scope = normalizeTranslationScope(translationScope)
  if (scope === FULL_SCOPE) {
    return runCloudSdkP3bTranslation({metaDir, locale, translationScope: FULL_SCOPE, ...options})
  }
  return runCloudSdkSummaryTranslation({metaDir, locale, ...options})
}

/** Fail-closed gate shared by stage/apply (and publish validation): report may
 * expose the pending list, every write/install mode throws when complete is
 * false. Pending English review entries count as pending and fail closed. */
function assertCloudSdkTranslationComplete({pending, mode = 'apply'} = {}) {
  const gate = evaluateTranslationGate({mode, pending, lane: 'cloud-sdk'})
  if (gate.ok) return gate
  const entries = Array.isArray(pending?.pending) ? pending.pending : []
  const keys = entries.map(entry => entry.key)
  const sample = keys.slice(0, 10).join(', ')
  const locale = pending?.locale ?? TRANSLATION_LOCALE
  const scope = pending?.scope ?? TRANSLATION_SCOPE
  throw fail(
    'CLOUD_SDK_TRANSLATION_PENDING',
    `TRANSLATION_INCOMPLETE: cloud-sdk ${locale} ${scope} has ${gate.pendingCount} pending key(s) in ${mode} mode${sample ? `: ${sample}${keys.length > 10 ? ` (+${keys.length - 10})` : ''}` : ''}`,
  )
}

function writeTranslationPendingArtifact(pending, outDir, {filename = PENDING_ARTIFACT} = {}) {
  const document = validateTranslationPendingArtifact(pending)
  if (!nonEmptyString(outDir)) return null
  const file = path.join(outDir, filename)
  writeJsonAtomic(file, document)
  return file
}

function buildTranslationReport({result, pending, gate = null, gateMode = 'report', artifactPath = null} = {}) {
  const complete = pending?.complete === true
  const evaluated = gate ?? evaluateTranslationGate({mode: gateMode, pending, lane: 'cloud-sdk'})
  return {
    stageId: result?.stageId ?? STAGE_ID,
    mode: result?.mode ?? 'report',
    status: result?.status ?? 'report',
    reason: result?.reason ?? null,
    locale: pending?.locale ?? result?.locale ?? TRANSLATION_LOCALE,
    scope: pending?.scope ?? result?.scope ?? TRANSLATION_SCOPE,
    complete,
    code: complete ? null : 'CLOUD_SDK_TRANSLATION_PENDING',
    gate: evaluated,
    counts: result?.counts ?? null,
    sections: pending?.sections ?? null,
    pilot: result?.pilot ?? null,
    runtime: result?.runtime ?? null,
    pendingEnglishReview: pending?.counts?.pendingEnglishReview ?? 0,
    pending: Array.isArray(pending?.pending) ? pending.pending : [],
    artifact: pending ?? null,
    ...(artifactPath ? {artifacts: {translationPending: artifactPath}} : {}),
  }
}

module.exports = {
  FULL_SCOPE,
  PENDING_ARTIFACT,
  PROVENANCE_FILE,
  PROVENANCE_SCHEMA_VERSION,
  STAGE_ID,
  TRANSLATION_LOCALE,
  TRANSLATION_LOCALES,
  TRANSLATION_SCOPE,
  assertCloudSdkTranslationComplete,
  evaluateTranslationGate,
  buildTranslationReport,
  overlayPath,
  planCloudSdkP3bTranslation,
  planCloudSdkSummaryTranslation,
  provenancePath,
  readTranslationOverlay,
  readTranslationProvenance,
  runCloudSdkP3bTranslation,
  runCloudSdkSummaryTranslation,
  runCloudSdkTranslation,
  summarySourceEntries,
  validateSummaryTranslation,
  writeJsonAtomic,
  writeTranslationPendingArtifact,
}