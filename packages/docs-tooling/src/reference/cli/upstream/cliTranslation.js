'use strict'

// CLI zh-CN translation adapter on top of the shared translation stage
// (US-08C / PR-8b, D1).
//
// CLI fragments carry zh-CN and ja-JP prose in `x-i18n`. zh-CN is produced in
// the same refresh/PR as English: missing or changed keys are collected from
// the staged command fragments, translated via the shared stage, validated and
// written back to the staged `x-i18n['zh-CN']` object. ja-JP stays an
// independent legacy-pending locale — its mechanical English seed is
// provenance=seed and never counts as a reviewed zh-CN translation.

const {
  runLaneTranslation,
} = require('../../common/upstream/lane-translation')
const {sha256Hex} = require('../../common/upstream/translation-stage')

const CLI_TRANSLATION_LANE = 'cli'
const CLI_TRANSLATION_SCOPE = 'x-i18n'
const CLI_TRANSLATION_LOCALE = 'zh-CN'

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

/** Collect zh-CN source entries, existing reviewed translations and
 * provenance from the staged CLI fragment groups. Keys match the historical
 * pending list labels (`<command> zh-CN <field>`). */
function collectCliTranslationState({groups, changedKeys = []} = {}) {
  if (!Array.isArray(groups)) throw new Error('CLI_TRANSLATION_GROUPS_REQUIRED: groups must be an array')
  const sourceEntries = []
  const existingTranslations = {}
  const provenanceByKey = {}
  const descriptors = new Map()
  const legacyByField = new Map()
  const seedEntries = []
  for (const group of groups) {
    for (const command of group.commands || []) {
      const zh = command['x-i18n']?.['zh-CN']
      const zhProvenance = localeProvenance(zh)
      const ja = command['x-i18n']?.['ja-JP']
      for (const descriptor of describeCommandFields(command)) {
        const {key, field, sourceText, option} = descriptor
        sourceEntries.push({key, text: sourceText, sourceHash: sha256Hex(sourceText), field, command: command.command})
        descriptors.set(key, {command, field, option, sourceText})
        legacyByField.set(`${command.command}|${field}${option ? `:${option.flag}` : ''}`, key)
        let localized = null
        if (zh && typeof zh === 'object') {
          if (field === 'option') localized = zh.options?.[option.flag]
          else localized = zh[field]
        }
        if (typeof localized === 'string' && localized.trim() !== '') {
          existingTranslations[key] = localized
          provenanceByKey[key] = zhProvenance
        }
        if (ja && typeof ja === 'object' && localeProvenance(ja) === 'seed') {
          let jaValue = null
          if (field === 'option') jaValue = ja.options?.[option.flag]
          else jaValue = ja[field]
          if (typeof jaValue === 'string' && jaValue.trim() !== '') seedEntries.push(key.replace('zh-CN', 'ja-JP'))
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
    sourceEntries,
    existingTranslations,
    provenanceByKey,
    changedKeys: [...new Set(normalizedChanged)].sort(),
    descriptors,
    legacyByField,
    seedEntries: [...new Set(seedEntries)].sort(),
  }
}

/** Apply accepted zh-CN translations to the staged command fragments. */
function applyCliTranslationAccepted(state, accepted = []) {
  let applied = 0
  for (const entry of accepted) {
    const descriptor = state.descriptors.get(entry.key)
    if (!descriptor) continue
    const {command, field, option} = descriptor
    const translation = typeof entry.translation === 'string' ? entry.translation : entry.text
    if (typeof translation !== 'string' || translation.length === 0) continue
    command['x-i18n'] = command['x-i18n'] || {}
    const locale = command['x-i18n']['zh-CN'] || {}
    if (field === 'option') {
      locale.options = locale.options || {}
      locale.options[option.flag] = translation
    } else {
      locale[field] = translation
    }
    locale.provenance = entry.provenance === 'reviewed' ? 'reviewed' : 'translated'
    command['x-i18n']['zh-CN'] = locale
    applied += 1
  }
  return applied
}

function pendingLabelsFromArtifact(state, pendingArtifact) {
  const labels = []
  for (const entry of pendingArtifact?.pending ?? []) {
    const key = entry.key
    const descriptor = state.descriptors.get(key)
    labels.push(descriptor ? key : key)
  }
  return [...new Set(labels)].sort()
}

/**
 * Run the shared zh-CN translation stage for CLI fragments.
 * `report`/`publish` never call a model or write; `stage`/`apply` write back to
 * the staged command objects and fail closed when keys remain pending.
 */
async function runCliTranslation({
  groups,
  mode = 'report',
  changedKeys = [],
  ...translationOptions
} = {}) {
  const state = collectCliTranslationState({groups, changedKeys})
  const result = await runLaneTranslation({
    lane: CLI_TRANSLATION_LANE,
    scope: CLI_TRANSLATION_SCOPE,
    locale: CLI_TRANSLATION_LOCALE,
    mode,
    sourceEntries: state.sourceEntries,
    existingTranslations: state.existingTranslations,
    provenanceByKey: state.provenanceByKey,
    changedKeys: state.changedKeys,
    writeBack: ({accepted}) => {
      const applied = applyCliTranslationAccepted(state, accepted)
      return {appliedKeys: accepted.map(entry => entry.key), applied}
    },
    ...translationOptions,
  })
  return {
    state,
    result,
    pendingTranslations: pendingLabelsFromArtifact(state, result.pending),
    translationsComplete: result.complete === true,
  }
}

module.exports = {
  CLI_TRANSLATION_LANE,
  CLI_TRANSLATION_LOCALE,
  CLI_TRANSLATION_SCOPE,
  applyCliTranslationAccepted,
  collectCliTranslationState,
  pendingLabelsFromArtifact,
  runCliTranslation,
}
