'use strict'

// Lane-level orchestration for the shared zh-CN translation stage (US-03 /
// US-08C). The shared translation stage owns model execution, validation,
// cache, provenance and the `translation-pending.json` artifact; this module
// only maps lane staging modes onto it and enforces the D1 gate:
//
//   report   -> list exact pending keys, never call a model, never write
//   stage    -> run the translation stage, write only into the isolated tree
//   apply    -> run the translation stage, fail closed while any key is pending
//   publish  -> verify completeness only; fail closed while any key is pending
//
// `seed` and `pending` provenance entries are always pending inputs and can
// never satisfy the gate.

const {
  assertTranslationGateReady,
  evaluateTranslationGate,
  runTranslationStage,
} = require('./translation-stage')

const LANE_TRANSLATION_MODES = Object.freeze(['report', 'stage', 'apply', 'publish'])
const LANE_TRANSLATION_MODE_ALIASES = Object.freeze({
  proposals: 'stage',
  off: 'report',
})

function fail(code, message) {
  const error = new Error(`${code}: ${message}`)
  error.code = code
  return error
}

function normalizeLaneTranslationMode(value, {defaultMode = 'report'} = {}) {
  if (value === undefined || value === null || value === '') {
    if (!LANE_TRANSLATION_MODES.includes(defaultMode)) {
      throw fail('TRANSLATION_LANE_MODE_INVALID', `default mode must be one of ${LANE_TRANSLATION_MODES.join(', ')}`)
    }
    return defaultMode
  }
  const normalized = LANE_TRANSLATION_MODE_ALIASES[value] ?? value
  if (!LANE_TRANSLATION_MODES.includes(normalized)) {
    throw fail('TRANSLATION_LANE_MODE_INVALID', `mode must be one of ${LANE_TRANSLATION_MODES.join(', ')}`)
  }
  return normalized
}

function pickTranslationOptions(options = {}) {
  const nested = options.translation && typeof options.translation === 'object' && !Array.isArray(options.translation)
    ? options.translation
    : {}
  const picked = {}
  for (const key of [
    'client', 'createClient', 'provider', 'providerOptions', 'account', 'pricing',
    'limits', 'stageConfig', 'cache', 'replayContent', 'replayDecisionsPath',
    'now', 'sleep', 'hooks', 'estimateCostUsd', 'totalBudgetUsd', 'scopeBudgetsUsd',
    'secretValues', 'accountId', 'env', 'model', 'missingKey',
  ]) {
    if (nested[key] !== undefined) picked[key] = nested[key]
    if (options[key] !== undefined) picked[key] = options[key]
  }
  if (picked.limits === undefined && nested.limits !== undefined) picked.limits = nested.limits
  return picked
}

function resolveTranslationMode(options = {}, {defaultMode = 'report'} = {}) {
  const nested = options.translation && typeof options.translation === 'object' && !Array.isArray(options.translation)
    ? options.translation
    : {}
  const explicit = options.translationMode
    ?? options.translation_mode
    ?? nested.mode
    ?? (LANE_TRANSLATION_MODES.includes(options.mode) || options.mode in LANE_TRANSLATION_MODE_ALIASES ? options.mode : undefined)
  return normalizeLaneTranslationMode(explicit, {defaultMode})
}

function buildGateResult(mode, pending) {
  const gate = evaluateTranslationGate({mode, pending, lane: pending?.lane ?? null})
  return gate
}

/**
 * Run the shared translation stage for one lane adapter.
 *
 * Returns `{mode, status, complete, pending, gate, stage, error?}`. In
 * `stage`/`apply`/`publish` modes an incomplete pending artifact throws
 * `TRANSLATION_INCOMPLETE` with `error.pending` and `error.gate` attached so
 * callers can still retain the pending artifact as evidence.
 */
async function runLaneTranslation({
  lane,
  scope,
  mode = 'report',
  sourceEntries,
  existingTranslations = {},
  provenanceByKey = {},
  changedKeys = [],
  locale = 'zh-CN',
  writeBack = null,
  ...stageOptions
} = {}) {
  const effectiveMode = normalizeLaneTranslationMode(mode)
  if (effectiveMode === 'publish') {
    const report = await runTranslationStage({
      lane,
      scope,
      locale,
      mode: 'report',
      sourceEntries,
      existingTranslations,
      provenanceByKey,
      changedKeys,
    })
    const gate = buildGateResult('publish', report.pending)
    if (!gate.ok) {
      const error = fail(
        'TRANSLATION_INCOMPLETE',
        `${[lane, locale, scope].filter(Boolean).join(' ')} has ${gate.pendingCount} pending key(s); mode publish is fail-closed`,
      )
      error.pending = report.pending
      error.gate = gate
      error.mode = effectiveMode
      throw error
    }
    return {mode: effectiveMode, status: 'publish', complete: report.complete, pending: report.pending, gate, stage: report}
  }

  if (effectiveMode === 'report') {
    const report = await runTranslationStage({
      lane,
      scope,
      locale,
      mode: 'report',
      sourceEntries,
      existingTranslations,
      provenanceByKey,
      changedKeys,
    })
    const gate = buildGateResult('report', report.pending)
    return {mode: effectiveMode, status: 'report', complete: report.complete, pending: report.pending, gate, stage: report}
  }

  if (typeof writeBack !== 'function') {
    throw fail('TRANSLATION_LANE_WRITE_BACK_REQUIRED', `${lane}/${scope} ${effectiveMode} mode requires a writeBack hook`)
  }
  const report = await runTranslationStage({
    lane,
    scope,
    locale,
    mode: 'apply',
    sourceEntries,
    existingTranslations,
    provenanceByKey,
    changedKeys,
    writeBack,
    ...stageOptions,
  })
  const gate = buildGateResult(effectiveMode, report.pending)
  if (!gate.ok) {
    const error = fail(
      'TRANSLATION_INCOMPLETE',
      `${[lane, locale, scope].filter(Boolean).join(' ')} has ${gate.pendingCount} pending key(s) after translation; mode ${effectiveMode} is fail-closed`,
    )
    error.pending = report.pending
    error.gate = gate
    error.mode = effectiveMode
    error.stage = report
    throw error
  }
  return {
    mode: effectiveMode,
    status: report.status,
    complete: report.complete,
    pending: report.pending,
    gate,
    stage: report,
    applied: report.applied,
  }
}

module.exports = {
  LANE_TRANSLATION_MODES,
  normalizeLaneTranslationMode,
  pickTranslationOptions,
  resolveTranslationMode,
  runLaneTranslation,
  assertTranslationGateReady,
}
