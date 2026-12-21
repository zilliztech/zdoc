'use strict'

// CLI zh-CN + ja-JP translation adapter on top of the shared translation stage
// (US-08C / PR-8b; PR-9 / H13-H14).
//
// CLI fragments carry zh-CN and ja-JP prose in `x-i18n`. Both locales are
// produced in the same refresh/PR: missing, changed or seed-provenance keys
// are collected from the staged command fragments per locale, translated via
// the shared translation stage, validated and written back to the staged
// `x-i18n[locale]` object. Each locale has its own pending list and its own
// fail-closed completeness gate (`report` lists pending per locale without
// calling a model or writing; `stage`/`apply`/`publish` fail closed while any
// key of that locale is pending).
//
// A per-key provenance sidecar (`meta/upstream/i18n-provenance.json`) records
// `{sourceHash, provenance}` for every translated key, so English prose that
// changes outside a reconciliation run flips its key to `changed` and is
// re-translated instead of silently counting as complete. `title`, `h1`,
// `sidebarLabel`, `synopsis` and `examples` stay locale-invariant (H13/H16):
// they are method/object names or command grammar and are never collected.
// The mechanical English seed written for brand-new commands stays
// provenance=seed and never counts as a reviewed translation in either
// locale — the shared stage re-translates seeds in the same run.

const {
  runLaneTranslation,
} = require('../../common/upstream/lane-translation')
const {planPendingTranslations, buildTranslationPendingArtifact, evaluateTranslationGate, sha256Hex} = require('../../common/upstream/translation-stage')

const CLI_TRANSLATION_LANE = 'cli'
const CLI_TRANSLATION_SCOPE = 'x-i18n'
const CLI_TRANSLATION_LOCALES = Object.freeze(['zh-CN', 'ja-JP'])
const CLI_TRANSLATION_PRIMARY_LOCALE = 'zh-CN'
const I18N_PROVENANCE_SIDECAR = 'upstream/i18n-provenance.json'
const I18N_PROVENANCE_SCHEMA_VERSION = '1.0'

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value : null
}

function localeProvenance(locale) {
  if (!locale || typeof locale !== 'object') return 'reviewed'
  const provenance = locale.provenance
  if (provenance === undefined || provenance === null) return 'reviewed'
  if (!['reviewed', 'translated', 'seed', 'pending'].includes(provenance)) return 'pending'
  return provenance
}

function describeCommandFields(command) {
  const descriptors = []
  const add = (field, key, sourceText, option = null, read = null) => {
    if (!nonEmptyString(sourceText)) return
    descriptors.push({field, key, sourceText, option, read})
  }
  add('summary', `${command.command} zh-CN summary`, command.summary)
  if (typeof command.description === 'string' && command.description.trim()) {
    add('description', `${command.command} zh-CN description`, command.description)
  }
  for (const option of command.options || []) {
    if (typeof option.description !== 'string' || option.description.trim() === '') continue
    add('option', `${command.command} zh-CN ${option.flag}`, option.description, option)
  }
  if (typeof command.shellCompletion === 'string' && command.shellCompletion.trim()) {
    add('shellCompletion', `${command.command} zh-CN shellCompletion`, command.shellCompletion)
  }
  return descriptors
}

/** Read the per-key provenance sidecar. Missing or malformed sidecars never
 * fail the lane: a missing sidecar only means hash-based change detection is
 * unavailable yet (first run after this feature lands). */
function readI18nProvenanceSidecar(sidecar) {
  if (!sidecar || typeof sidecar !== 'object' || Array.isArray(sidecar)) return null
  const locales = sidecar.locales && typeof sidecar.locales === 'object' && !Array.isArray(sidecar.locales)
    ? sidecar.locales : {}
  const normalized = {}
  for (const locale of CLI_TRANSLATION_LOCALES) {
    const records = locales[locale]
    if (!records || typeof records !== 'object' || Array.isArray(records)) continue
    normalized[locale] = {}
    for (const [key, record] of Object.entries(records)) {
      if (!record || typeof record !== 'object' || Array.isArray(record)) continue
      if (typeof record.sourceHash !== 'string' || !/^[0-9a-f]{64}$/u.test(record.sourceHash)) continue
      normalized[locale][key] = {
        sourceHash: record.sourceHash,
        provenance: ['reviewed', 'translated', 'seed', 'pending'].includes(record.provenance)
          ? record.provenance : 'translated',
      }
    }
  }
  return {schemaVersion: sidecar.schemaVersion ?? I18N_PROVENANCE_SCHEMA_VERSION, locales: normalized}
}

/** Collect per-locale source entries, existing translations and provenance
 * from the staged CLI fragment groups. Keys match the historical pending list
 * labels (`<command> <locale> <field>`). When the sidecar carries a
 * `sourceHash` for a key, the existing translation is passed to the shared
 * stage as `{text, provenance, sourceHash}` so a hash mismatch flips the key
 * to `changed` (re-translation) even outside explicit `changedKeys`. */
function collectCliTranslationState({groups, changedKeys = [], locale = CLI_TRANSLATION_PRIMARY_LOCALE, sidecar = null} = {}) {
  if (!Array.isArray(groups)) throw new Error('CLI_TRANSLATION_GROUPS_REQUIRED: groups must be an array')
  if (!CLI_TRANSLATION_LOCALES.includes(locale)) {
    throw new Error(`CLI_TRANSLATION_LOCALE_UNSUPPORTED: ${locale} is not one of ${CLI_TRANSLATION_LOCALES.join(', ')}`)
  }
  const provenanceSidecar = readI18nProvenanceSidecar(sidecar)
  const sidecarRecords = provenanceSidecar?.locales?.[locale] ?? {}
  const sourceEntries = []
  const existingTranslations = {}
  const provenanceByKey = {}
  const descriptors = new Map()
  const legacyByField = new Map()
  const seedEntries = []
  for (const group of groups) {
    for (const command of group.commands || []) {
      const localizedLocale = command['x-i18n']?.[locale]
      const localeProvenanceValue = localeProvenance(localizedLocale)
      const otherLocale = locale === 'zh-CN' ? 'ja-JP' : 'zh-CN'
      const other = command['x-i18n']?.[otherLocale]
      for (const descriptor of describeCommandFields(command)) {
        const {key, field, sourceText, option} = descriptor
        const localeKey = locale === 'zh-CN' ? key : key.replace('zh-CN', locale)
        const legacyKey = key
        sourceEntries.push({key: localeKey, text: sourceText, sourceHash: sha256Hex(sourceText), field, command: command.command})
        descriptors.set(localeKey, {command, field, option, sourceText})
        legacyByField.set(`${command.command}|${field}${option ? `:${option.flag}` : ''}`, localeKey)
        let localized = null
        if (localizedLocale && typeof localizedLocale === 'object') {
          if (field === 'option') localized = localizedLocale.options?.[option.flag]
          else localized = localizedLocale[field]
        }
        if (typeof localized === 'string' && localized.trim() !== '') {
          const record = sidecarRecords[localeKey]
          if (record) {
            existingTranslations[localeKey] = {text: localized, provenance: localeProvenanceValue, sourceHash: record.sourceHash}
          } else {
            existingTranslations[localeKey] = localized
          }
          provenanceByKey[localeKey] = localeProvenanceValue
        }
        if (locale === 'zh-CN' && other && typeof other === 'object' && localeProvenance(other) === 'seed') {
          let jaValue = null
          if (field === 'option') jaValue = other.options?.[option.flag]
          else jaValue = other[field]
          if (typeof jaValue === 'string' && jaValue.trim() !== '') seedEntries.push(localeKey.replace('zh-CN', 'ja-JP'))
        }
      }
    }
  }
  const normalizedChanged = []
  for (const entry of changedKeys) {
    if (typeof entry !== 'string' || entry.length === 0) continue
    if (descriptors.has(entry)) normalizedChanged.push(entry)
    else if (legacyByField.has(entry)) normalizedChanged.push(legacyByField.get(entry))
    else normalizedChanged.push(entry)
  }
  return {
    locale,
    sourceEntries,
    existingTranslations,
    provenanceByKey,
    changedKeys: [...new Set(normalizedChanged)].sort(),
    descriptors,
    legacyByField,
    seedEntries: [...new Set(seedEntries)].sort(),
    sidecar: provenanceSidecar,
  }
}

/** Apply accepted translations of one locale to the staged command fragments
 * and record per-key provenance for the sidecar. */
function applyCliTranslationAccepted(state, accepted = [], {provenanceRecords = null} = {}) {
  let applied = 0
  const locale = state.locale
  for (const entry of accepted) {
    const descriptor = state.descriptors.get(entry.key)
    if (!descriptor) continue
    const {command, field, option} = descriptor
    const translation = typeof entry.translation === 'string' ? entry.translation : entry.text
    if (typeof translation !== 'string' || translation.length === 0) continue
    command['x-i18n'] = command['x-i18n'] || {}
    const localized = command['x-i18n'][locale] || {}
    if (field === 'option') {
      localized.options = localized.options || {}
      localized.options[option.flag] = translation
    } else {
      localized[field] = translation
    }
    localized.provenance = entry.provenance === 'reviewed' ? 'reviewed' : 'translated'
    command['x-i18n'][locale] = localized
    if (provenanceRecords) {
      provenanceRecords[entry.key] = {
        sourceHash: sha256Hex(descriptor.sourceText),
        provenance: localized.provenance,
      }
    }
    applied += 1
  }
  return applied
}

/** Build the next sidecar state for one locale: every key with a staged
 * translation (previously complete or newly applied) gets its current English
 * source hash; keys no longer present in the fragments are dropped. */
function buildI18nProvenanceRecords(state, {previous = {}, appliedRecords = {}} = {}) {
  const records = {}
  for (const [key, descriptor] of state.descriptors) {
    const applied = appliedRecords[key]
    if (applied) {
      records[key] = {sourceHash: sha256Hex(descriptor.sourceText), provenance: applied.provenance}
      continue
    }
    const existing = state.existingTranslations[key]
    if (existing === undefined) continue
    const previousRecord = previous[key]
    records[key] = {
      sourceHash: previousRecord?.sourceHash ?? sha256Hex(descriptor.sourceText),
      provenance: previousRecord?.provenance ?? state.provenanceByKey[key] ?? 'translated',
    }
  }
  return records
}

function pendingLabelsFromArtifact(state, pendingArtifact) {
  const labels = []
  for (const entry of pendingArtifact?.pending ?? []) {
    labels.push(entry.key)
  }
  return [...new Set(labels)].sort()
}

function sidecarWithLocale(baseSidecar, locale, records) {
  const base = readI18nProvenanceSidecar(baseSidecar) ?? {schemaVersion: I18N_PROVENANCE_SCHEMA_VERSION, locales: {}}
  const locales = {...(base.locales ?? {})}
  locales[locale] = records
  const ordered = {}
  for (const name of CLI_TRANSLATION_LOCALES) {
    if (locales[name] && Object.keys(locales[name]).length > 0) ordered[name] = locales[name]
  }
  return {schemaVersion: I18N_PROVENANCE_SCHEMA_VERSION, locales: ordered}
}

/**
 * Run the shared translation stage for CLI fragments in every configured
 * locale (zh-CN primary first, then ja-JP). `report`/`publish` never call a
 * model or write; `stage`/`apply` write back to the staged command objects
 * and fail closed per locale while any key of that locale remains pending.
 */
async function runCliTranslation({
  groups,
  mode = 'report',
  changedKeys = [],
  locales = CLI_TRANSLATION_LOCALES,
  sidecar = null,
  ...translationOptions
} = {}) {
  const resultsByLocale = new Map()
  let appliedRecordsByLocale = {}
  let nextSidecar = readI18nProvenanceSidecar(sidecar)
  for (const locale of locales) {
    const state = collectCliTranslationState({groups, changedKeys, locale, sidecar: nextSidecar})
    const result = await runLaneTranslation({
      lane: CLI_TRANSLATION_LANE,
      scope: CLI_TRANSLATION_SCOPE,
      locale,
      mode,
      sourceEntries: state.sourceEntries,
      existingTranslations: state.existingTranslations,
      provenanceByKey: state.provenanceByKey,
      changedKeys: state.changedKeys,
      writeBack: ({accepted}) => {
        const appliedRecords = {}
        const applied = applyCliTranslationAccepted(state, accepted, {provenanceRecords: appliedRecords})
        appliedRecordsByLocale[locale] = {state, appliedRecords}
        return {appliedKeys: accepted.map(entry => entry.key), applied}
      },
      ...translationOptions,
    })
    const previousRecords = nextSidecar?.locales?.[locale] ?? {}
    const records = buildI18nProvenanceRecords(state, {
      previous: previousRecords,
      appliedRecords: appliedRecordsByLocale[locale]?.appliedRecords ?? {},
    })
    nextSidecar = sidecarWithLocale(nextSidecar, locale, records)
    resultsByLocale.set(locale, {
      state,
      result,
      pendingTranslations: pendingLabelsFromArtifact(state, result.pending),
      translationsComplete: result.complete === true,
    })
  }
  const primary = resultsByLocale.get(CLI_TRANSLATION_PRIMARY_LOCALE)
    ?? [...resultsByLocale.values()][0]
  return {
    state: primary.state,
    result: primary.result,
    pendingTranslations: primary.pendingTranslations,
    translationsComplete: primary.translationsComplete,
    resultsByLocale,
    results: Object.fromEntries(resultsByLocale),
    sidecar: nextSidecar,
  }
}

/** Synchronous per-locale planning used by report/publish reconciliation:
 * builds the pending artifact and evaluates the per-locale gate without
 * calling a model. `publish` fail-closes every configured locale. */
function planCliTranslationRun({groups, mode, changedKeys = [], locales = CLI_TRANSLATION_LOCALES, sidecar = null} = {}) {
  const resultsByLocale = new Map()
  let publishError = null
  for (const locale of locales) {
    const state = collectCliTranslationState({groups, changedKeys, locale, sidecar})
    const plan = planPendingTranslations({
      sourceEntries: state.sourceEntries,
      existingTranslations: state.existingTranslations,
      provenanceByKey: state.provenanceByKey,
      changedKeys: state.changedKeys,
      locale,
      scope: CLI_TRANSLATION_SCOPE,
    })
    const artifact = buildTranslationPendingArtifact({lane: CLI_TRANSLATION_LANE, scope: CLI_TRANSLATION_SCOPE, plan})
    const gate = evaluateTranslationGate({mode, pending: artifact, lane: CLI_TRANSLATION_LANE})
    if (!gate.ok && !publishError) {
      const error = new Error(`TRANSLATION_INCOMPLETE: cli ${locale} ${CLI_TRANSLATION_SCOPE} has ${gate.pendingCount} pending key(s); mode ${mode} is fail-closed`)
      error.code = 'TRANSLATION_INCOMPLETE'
      error.pending = artifact
      error.gate = gate
      error.mode = mode
      error.locale = locale
      publishError = error
    }
    resultsByLocale.set(locale, {
      state,
      result: {mode, status: mode, complete: plan.complete, pending: artifact, gate},
      pendingTranslations: artifact.pending.map(entry => entry.key).sort(),
      translationsComplete: plan.complete,
    })
  }
  const primary = resultsByLocale.get(CLI_TRANSLATION_PRIMARY_LOCALE) ?? [...resultsByLocale.values()][0]
  return {
    state: primary.state,
    result: primary.result,
    pendingTranslations: primary.pendingTranslations,
    translationsComplete: primary.translationsComplete,
    resultsByLocale,
    results: Object.fromEntries(resultsByLocale),
    sidecar: readI18nProvenanceSidecar(sidecar),
    publishError,
  }
}

module.exports = {
  CLI_TRANSLATION_LANE,
  CLI_TRANSLATION_LOCALES,
  CLI_TRANSLATION_LOCALE: CLI_TRANSLATION_PRIMARY_LOCALE,
  CLI_TRANSLATION_PRIMARY_LOCALE,
  CLI_TRANSLATION_SCOPE,
  I18N_PROVENANCE_SIDECAR,
  applyCliTranslationAccepted,
  buildI18nProvenanceRecords,
  collectCliTranslationState,
  pendingLabelsFromArtifact,
  planCliTranslationRun,
  readI18nProvenanceSidecar,
  runCliTranslation,
}
