'use strict'

// Generic shared translation stage for cloud-only generated-reference lanes
// (US-03 / PR-3, D1; zh-CN default with ja-JP as the second supported locale).
//
// Scope guard: this stage is ONLY for the four cloud-only lanes
// (`rest`, `cli`, `terraform`, `cloud-sdk`). It deliberately rejects every
// other lane/group, so shared-docs manuals keep their existing Fetch
// whole-manual translation flow untouched.
//
// The shared stage owns missing/changed key collection, deterministic
// batching, cache reuse, placeholder/code-token validation, provenance and
// `translation-pending.json` generation, and delegates model execution to the
// shared agent runtime (budget/deadline/retry/concurrency/replay/accounting).
// Lane adapters provide only the minimal key -> text collection and write-back
// hooks (plus optional prompt/parse/validation overrides).

const crypto = require('node:crypto')
const fs = require('node:fs')

const {
  DEFAULT_AGENT_LIMITS,
  MISSING_KEY_POLICIES,
  normalizeAgentLimits,
  sanitizeErrorMessage,
} = require('./agent-provider')
const {defineStage, runAgentStage} = require('./agent-runtime')
const {validateTranslationPendingArtifact} = require('./production-schemas')

const TRANSLATION_STAGE_SCHEMA_VERSION = '1.0'
const CLOUD_ONLY_LANE_IDS = Object.freeze(['rest', 'cli', 'terraform', 'cloud-sdk'])
const PRIMARY_LOCALE = 'zh-CN'
const SUPPORTED_LOCALES = Object.freeze(['zh-CN', 'ja-JP'])
const PROVENANCE_VALUES = Object.freeze(['reviewed', 'translated', 'seed', 'pending'])
const ACCEPTED_PROVENANCE_VALUES = Object.freeze(['reviewed', 'translated'])
const TRANSLATION_MODES = Object.freeze(['off', 'report', 'proposals', 'apply'])
const LANE_GATE_MODES = Object.freeze(['report', 'stage', 'apply', 'publish'])
const DEFAULT_TRANSLATION_LIMITS = Object.freeze({
  ...DEFAULT_AGENT_LIMITS,
  maxItems: 60,
  batchSize: 10,
  batchBytes: 40 * 1024,
})

function fail(code, message) {
  const error = new Error(`${code}: ${message}`)
  error.code = code
  return error
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

function assertCloudOnlyLane(lane) {
  const id = nonEmptyString(lane)
  if (!id || !CLOUD_ONLY_LANE_IDS.includes(id)) {
    throw fail(
      'TRANSLATION_STAGE_LANE_UNSUPPORTED',
      `${JSON.stringify(lane)} is not a cloud-only generated-reference lane (${CLOUD_ONLY_LANE_IDS.join(', ')}); shared-docs keeps its existing Fetch translation chain`,
    )
  }
  return id
}

function normalizeAcceptedProvenance(value) {
  const list = value === undefined ? [...ACCEPTED_PROVENANCE_VALUES] : value
  if (!Array.isArray(list) || list.length === 0) {
    throw fail('TRANSLATION_STAGE_PROVENANCE_INVALID', 'acceptedProvenance must be a non-empty array')
  }
  const normalized = []
  for (const entry of list) {
    if (entry === 'seed' || entry === 'pending') {
      throw fail('TRANSLATION_STAGE_PROVENANCE_INVALID', `provenance ${entry} never counts as reviewed/translated`)
    }
    if (!ACCEPTED_PROVENANCE_VALUES.includes(entry)) {
      throw fail('TRANSLATION_STAGE_PROVENANCE_INVALID', `accepted provenance must be one of ${ACCEPTED_PROVENANCE_VALUES.join(', ')}`)
    }
    if (!normalized.includes(entry)) normalized.push(entry)
  }
  return normalized
}

function sha256Hex(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex')
}

function tokenGroups(text) {
  const source = String(text ?? '')
  const code = []
  const placeholders = []
  const refs = []
  let remainder = source
  remainder = remainder.replace(/```[\s\S]*?```/gu, match => {
    code.push(`fence:${match}`)
    return ' '
  })
  // Match double delimiters first so that the prose between two SDK
  // literals is never captured as a single-backtick code span.
  remainder = remainder.replace(/``(?:[^`\n]|`(?!`))+``|`[^`\n]+`/gu, match => {
    code.push(`code:${match}`)
    return ' '
  })
  remainder = remainder.replace(/\]\(([^)\n]+)\)/gu, (match, destination) => {
    refs.push(`link:${destination}`)
    return ']'
  })
  for (const match of remainder.matchAll(/\{\{[^{}\n]*\}\}|\$\{[^{}\n]*\}|\{[A-Za-z0-9_.-]+\}|%(?:\d+\$)?[sdif]/gu)) {
    placeholders.push(`placeholder:${match[0]}`)
  }
  remainder = remainder.replace(/\{\{[^{}\n]*\}\}|\$\{[^{}\n]*\}|\{[A-Za-z0-9_.-]+\}|%(?:\d+\$)?[sdif]/gu, ' ')
  for (const match of remainder.matchAll(/https?:\/\/[^\s)>\]"'，。；：！？、]+/gu)) {
    refs.push(`url:${match[0].replace(/[.,;:!?，。；：！？]+$/u, '')}`)
  }
  return {
    code: code.sort(),
    placeholders: placeholders.sort(),
    refs: refs.sort(),
  }
}

function arraysEqual(left, right) {
  if (left.length !== right.length) return false
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) return false
  }
  return true
}

/** Deterministic default validator (placeholders, inline/fenced code tokens,
 * link/URL references and single-line structure). Adapters may layer their own
 * validator hook on top. */
function validateTranslationDefault({sourceText, translation}) {
  if (typeof translation !== 'string' || translation.trim().length === 0) {
    return {ok: false, reason: 'empty-translation'}
  }
  if (translation.includes('\u0000')) return {ok: false, reason: 'control-character'}
  const source = String(sourceText ?? '')
  if (!source.includes('\n') && translation.includes('\n')) return {ok: false, reason: 'structure-mismatch'}
  const sourceTokens = tokenGroups(source)
  const translationTokens = tokenGroups(translation)
  if (!arraysEqual(sourceTokens.code, translationTokens.code)) return {ok: false, reason: 'code-token-mismatch'}
  if (!arraysEqual(sourceTokens.placeholders, translationTokens.placeholders)) return {ok: false, reason: 'placeholder-mismatch'}
  if (!arraysEqual(sourceTokens.refs, translationTokens.refs)) return {ok: false, reason: 'reference-token-mismatch'}
  return {ok: true}
}

async function validateTranslationCandidate({validator, key, sourceText, translation, locale, scope, context, lane, stage}) {
  if (typeof validator !== 'function') {
    return validateTranslationDefault({sourceText, translation})
  }
  try {
    const result = await validator({key, sourceText, translation, locale, scope, context, lane, stage})
    if (result === undefined || result === null || result === true) return {ok: true}
    if (result === false) return {ok: false, reason: 'validation-failed'}
    if (result && typeof result === 'object') {
      if (result.ok === false) return {ok: false, reason: nonEmptyString(result.reason) ?? 'validation-failed'}
      if (result.ok === true) return {ok: true}
    }
    return {ok: false, reason: 'validator-invalid-result'}
  } catch (error) {
    return {ok: false, reason: `validator-error: ${sanitizeErrorMessage(error)}`}
  }
}

function normalizeExistingTranslations(existingTranslations = {}, provenanceByKey = {}) {
  if (!existingTranslations || typeof existingTranslations !== 'object' || Array.isArray(existingTranslations)) {
    throw fail('TRANSLATION_EXISTING_INVALID', 'existingTranslations must be an object map')
  }
  if (provenanceByKey !== null && provenanceByKey !== undefined && (typeof provenanceByKey !== 'object' || Array.isArray(provenanceByKey))) {
    throw fail('TRANSLATION_PROVENANCE_INVALID', 'provenanceByKey must be an object map')
  }
  const entries = new Map()
  for (const [key, value] of Object.entries(existingTranslations)) {
    let text = ''
    let provenance = 'reviewed'
    let sourceHash = null
    if (typeof value === 'string') {
      text = value
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      text = typeof value.text === 'string'
        ? value.text
        : typeof value.translation === 'string' ? value.translation : ''
      provenance = value.provenance ?? 'reviewed'
      sourceHash = typeof value.sourceHash === 'string' && value.sourceHash.length > 0 ? value.sourceHash : null
    } else if (value !== null && value !== undefined) {
      throw fail('TRANSLATION_EXISTING_INVALID', `${key}: existing translation must be a string or {text, provenance?, sourceHash?}`)
    }
    if (provenanceByKey && Object.prototype.hasOwnProperty.call(provenanceByKey, key)) {
      provenance = provenanceByKey[key]
    }
    if (!PROVENANCE_VALUES.includes(provenance)) {
      throw fail('TRANSLATION_PROVENANCE_INVALID', `${key}: provenance must be one of ${PROVENANCE_VALUES.join(', ')}`)
    }
    entries.set(key, {text, provenance, sourceHash})
  }
  return entries
}

/** Collect missing/changed zh-CN keys. Existing entries may be plain strings
 * (legacy overlays, treated as reviewed) or `{text, provenance, sourceHash}`
 * objects; `provenanceByKey` marks legacy seeds/pending. `changedKeys` marks
 * keys known changed by the lane adapter; an existing `sourceHash` mismatch
 * against the current source text also marks a key changed. Seeds and pending
 * entries are always pending inputs, never complete translations. */
function planPendingTranslations({
  sourceEntries,
  existingTranslations = {},
  provenanceByKey = {},
  changedKeys = [],
  locale = PRIMARY_LOCALE,
  scope = 'translation',
  acceptedProvenance = ACCEPTED_PROVENANCE_VALUES,
} = {}) {
  if (!Array.isArray(sourceEntries)) throw fail('TRANSLATION_SOURCE_INVALID', 'sourceEntries must be an array')
  if (changedKeys !== null && changedKeys !== undefined && !Array.isArray(changedKeys)) {
    throw fail('TRANSLATION_SOURCE_INVALID', 'changedKeys must be an array of non-empty strings')
  }
  const accepted = normalizeAcceptedProvenance(acceptedProvenance)
  const changed = new Set(changedKeys ?? [])
  for (const key of changed) {
    if (typeof key !== 'string' || key.length === 0) throw fail('TRANSLATION_SOURCE_INVALID', 'changedKeys must contain non-empty strings')
  }
  const existingMap = normalizeExistingTranslations(existingTranslations, provenanceByKey)
  const seen = new Set()
  const counts = {total: sourceEntries.length, pending: 0, missing: 0, changed: 0, seed: 0, complete: 0}
  const provenanceExisting = {reviewed: 0, translated: 0, seed: 0, pending: 0}
  const pending = []
  const completeKeys = []
  for (const source of sourceEntries) {
    if (!source || typeof source !== 'object' || Array.isArray(source)) {
      throw fail('TRANSLATION_SOURCE_INVALID', 'sourceEntries must be objects with key and text')
    }
    const key = nonEmptyString(source.key)
    if (!key) throw fail('TRANSLATION_SOURCE_INVALID', 'source entry key must be a non-empty string')
    if (seen.has(key)) throw fail('TRANSLATION_SOURCE_DUPLICATE_KEY', key)
    seen.add(key)
    if (typeof source.text !== 'string' || source.text.length === 0) {
      throw fail('TRANSLATION_SOURCE_INVALID', `${key}: source text must be a non-empty string`)
    }
    const currentHash = sha256Hex(source.text)
    const existing = existingMap.get(key) ?? null
    if (existing) provenanceExisting[existing.provenance] += 1
    let reason = null
    if (!existing || existing.text.trim().length === 0) reason = 'missing'
    else if (existing.provenance === 'seed') reason = 'seed-unreviewed'
    else if (existing.provenance === 'pending') reason = 'pending-unreviewed'
    else if (!accepted.includes(existing.provenance)) reason = 'pending-unreviewed'
    else if (changed.has(key) || (existing.sourceHash && existing.sourceHash !== currentHash)) reason = 'changed'
    if (reason) {
      counts.pending += 1
      if (reason === 'missing') counts.missing += 1
      else if (reason === 'changed') counts.changed += 1
      else if (reason === 'seed-unreviewed') counts.seed += 1
      pending.push({
        key,
        sourceHash: currentHash,
        reason,
        ...(existing?.provenance ? {previousProvenance: existing.provenance} : {}),
      })
    } else {
      counts.complete += 1
      completeKeys.push(key)
    }
  }
  return {
    locale,
    scope,
    complete: pending.length === 0,
    counts,
    pending,
    completeKeys,
    provenance: {accepted: accepted, existing: provenanceExisting},
  }
}

function buildTranslationPendingArtifact({lane, scope, plan} = {}) {
  const effectiveLane = assertCloudOnlyLane(lane ?? plan?.lane)
  if (!plan || typeof plan !== 'object') throw fail('TRANSLATION_PLAN_INVALID', 'plan is required')
  const effectiveScope = nonEmptyString(scope) ?? nonEmptyString(plan.scope)
  if (!effectiveScope) throw fail('TRANSLATION_PLAN_INVALID', 'scope is required')
  const pending = (plan.pending ?? []).map(entry => ({
    key: entry.key,
    reason: entry.reason,
    ...(entry.sourceHash ? {sourceHash: entry.sourceHash} : {}),
    ...(entry.previousProvenance ? {previousProvenance: entry.previousProvenance} : {}),
    ...(entry.detail ? {detail: entry.detail} : {}),
  }))
  const document = {
    schemaVersion: TRANSLATION_STAGE_SCHEMA_VERSION,
    lane: effectiveLane,
    locale: plan.locale ?? PRIMARY_LOCALE,
    scope: effectiveScope,
    complete: plan.complete === true,
    counts: {
      total: plan.counts.total,
      pending: plan.counts.pending,
      missing: plan.counts.missing,
      changed: plan.counts.changed,
      seed: plan.counts.seed,
      complete: plan.counts.complete,
    },
    pending,
    provenance: {
      accepted: [...plan.provenance.accepted],
      existing: {
        reviewed: plan.provenance.existing.reviewed,
        translated: plan.provenance.existing.translated,
        seed: plan.provenance.existing.seed,
        pending: plan.provenance.existing.pending,
      },
    },
  }
  return validateTranslationPendingArtifact(document)
}

function batchTranslationRequests(items, {maxItems = 60, batchBytes = 40 * 1024} = {}) {
  if (!Array.isArray(items)) throw fail('TRANSLATION_BATCH_INVALID', 'items must be an array')
  if (!Number.isInteger(maxItems) || maxItems <= 0) throw fail('TRANSLATION_BATCH_INVALID', 'maxItems must be a positive integer')
  if (!Number.isInteger(batchBytes) || batchBytes <= 0) throw fail('TRANSLATION_BATCH_INVALID', 'batchBytes must be a positive integer')
  const batches = []
  let current = []
  let currentBytes = 0
  const flush = () => {
    if (current.length === 0) return
    batches.push({index: batches.length, items: current, keys: current.map(item => item.id ?? item.key), bytes: currentBytes})
    current = []
    currentBytes = 0
  }
  for (const item of items) {
    const bytes = Buffer.byteLength(JSON.stringify(item), 'utf8')
    if (bytes > batchBytes) throw fail('TRANSLATION_BATCH_ITEM_TOO_LARGE', `${item?.id ?? item?.key}: ${bytes} > ${batchBytes}`)
    if (current.length > 0 && (current.length >= maxItems || currentBytes + bytes > batchBytes)) flush()
    current.push(item)
    currentBytes += bytes
  }
  flush()
  return batches
}

function canonicalCache(cache) {
  const entries = {}
  const locales = Object.keys(cache.entries ?? {}).sort()
  for (const locale of locales) {
    entries[locale] = {}
    const keys = Object.keys(cache.entries[locale] ?? {}).sort()
    for (const key of keys) {
      const entry = cache.entries[locale][key]
      entries[locale][key] = {
        sourceHash: entry.sourceHash,
        text: entry.text,
        provenance: entry.provenance,
      }
    }
  }
  return {schemaVersion: TRANSLATION_STAGE_SCHEMA_VERSION, entries}
}

function createTranslationCache(initial = {}) {
  if (initial === null || initial === undefined) return {schemaVersion: TRANSLATION_STAGE_SCHEMA_VERSION, entries: {}}
  if (typeof initial !== 'object' || Array.isArray(initial)) throw fail('TRANSLATION_CACHE_INVALID', 'cache must be an object')
  const sourceEntries = initial.entries ?? {}
  if (typeof sourceEntries !== 'object' || Array.isArray(sourceEntries)) throw fail('TRANSLATION_CACHE_INVALID', 'cache.entries must be an object')
  const entries = {}
  for (const [locale, map] of Object.entries(sourceEntries)) {
    if (!map || typeof map !== 'object' || Array.isArray(map)) throw fail('TRANSLATION_CACHE_INVALID', `cache.entries.${locale} must be an object`)
    entries[locale] = {}
    for (const [key, entry] of Object.entries(map)) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        throw fail('TRANSLATION_CACHE_INVALID', `${locale}/${key}: cache entry must be an object`)
      }
      if (typeof entry.text !== 'string' || entry.text.length === 0) throw fail('TRANSLATION_CACHE_INVALID', `${locale}/${key}: cache text must be a non-empty string`)
      if (typeof entry.sourceHash !== 'string' || !/^[0-9a-f]{64}$/u.test(entry.sourceHash)) {
        throw fail('TRANSLATION_CACHE_INVALID', `${locale}/${key}: cache sourceHash must be a sha256 hex digest`)
      }
      const provenance = entry.provenance ?? 'translated'
      if (!ACCEPTED_PROVENANCE_VALUES.includes(provenance)) {
        throw fail('TRANSLATION_CACHE_INVALID', `${locale}/${key}: cache provenance must be reviewed or translated`)
      }
      entries[locale][key] = {sourceHash: entry.sourceHash, text: entry.text, provenance}
    }
  }
  return canonicalCache({schemaVersion: TRANSLATION_STAGE_SCHEMA_VERSION, entries})
}

function updateTranslationCache(cache, {locale, translations = []} = {}) {
  const normalized = createTranslationCache(cache ?? {})
  const next = createTranslationCache(normalized)
  if (!next.entries[locale]) next.entries[locale] = {}
  for (const translation of translations) {
    const key = nonEmptyString(translation.key) ?? nonEmptyString(translation.id)
    if (!key) throw fail('TRANSLATION_CACHE_INVALID', 'translation cache key is required')
    if (typeof translation.sourceHash !== 'string' || !/^[0-9a-f]{64}$/u.test(translation.sourceHash)) {
      throw fail('TRANSLATION_CACHE_INVALID', `${key}: sourceHash must be a sha256 hex digest`)
    }
    const text = typeof translation.translation === 'string' ? translation.translation : translation.text
    if (typeof text !== 'string' || text.length === 0) throw fail('TRANSLATION_CACHE_INVALID', `${key}: cache text must be a non-empty string`)
    const provenance = translation.provenance ?? 'translated'
    if (!ACCEPTED_PROVENANCE_VALUES.includes(provenance)) {
      throw fail('TRANSLATION_CACHE_INVALID', `${key}: cache provenance must be reviewed or translated`)
    }
    next.entries[locale][key] = {sourceHash: translation.sourceHash, text, provenance}
  }
  return canonicalCache(next)
}

function serializeTranslationCache(cache) {
  return `${JSON.stringify(createTranslationCache(cache), null, 2)}\n`
}

function readTranslationCacheFile(filePath) {
  const file = nonEmptyString(filePath)
  if (!file) throw fail('TRANSLATION_CACHE_INVALID', 'cache path is required')
  return createTranslationCache(JSON.parse(fs.readFileSync(file, 'utf8')))
}

function defaultBuildTranslationPrompt({batch, locale, scope}) {
  const items = batch.map(item => ({id: item.id, text: item.text}))
  const system = [
    `You translate Zilliz documentation strings into ${locale}.`,
    'Translate only natural-language prose. Preserve every Markdown token, inline code span, fenced code block, placeholder, link target and URL byte-identical.',
    `Translate every item without adding, dropping or merging ids. Return strict JSON only: {"translations":[{"id":"<id copied verbatim>","translation":"<localized text>"}]}`,
  ].join('\n')
  const user = JSON.stringify({locale, scope, items}, null, 2)
  return {system, user}
}

function normalizeDefaultDecision(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {invalid: true}
  return {
    id: raw.id ?? raw.key,
    translation: raw.translation ?? raw.text,
  }
}

function defaultParseTranslationResponse(content) {
  const text = String(content ?? '').trim()
  if (!text) throw fail('TRANSLATION_RESPONSE_EMPTY', 'model returned an empty response')
  const unfenced = text.replace(/^```(?:json)?\s*\n?/u, '').replace(/\n?```\s*$/u, '')
  let parsed
  try {
    parsed = JSON.parse(unfenced)
  } catch {
    parsed = undefined
  }
  if (parsed !== undefined) {
    const rejected = []
    let decisions = []
    if (Array.isArray(parsed)) {
      decisions = parsed.map(item => {
        const normalized = normalizeDefaultDecision(item)
        if (normalized.invalid) {
          rejected.push({id: null, reason: 'invalid-translation-line'})
          return null
        }
        return normalized
      }).filter(Boolean)
    } else if (parsed && typeof parsed === 'object') {
      if (Array.isArray(parsed.translations)) {
        decisions = parsed.translations.map(item => {
          const normalized = normalizeDefaultDecision(item)
          if (normalized.invalid) {
            rejected.push({id: null, reason: 'invalid-translation-line'})
            return null
          }
          return normalized
        }).filter(Boolean)
      } else if (parsed.translations && typeof parsed.translations === 'object') {
        decisions = Object.entries(parsed.translations).map(([id, value]) => ({
          id,
          translation: typeof value === 'string' ? value : value?.translation ?? value?.text,
        }))
      } else if (typeof parsed.id === 'string' || typeof parsed.key === 'string') {
        const normalized = normalizeDefaultDecision(parsed)
        if (normalized.invalid) rejected.push({id: null, reason: 'invalid-translation-line'})
        else decisions = [normalized]
      } else {
        rejected.push({id: null, reason: 'response-shape'})
      }
    } else {
      rejected.push({id: null, reason: 'response-shape'})
    }
    return {decisions, rejected}
  }
  const decisions = []
  const rejected = []
  for (const line of unfenced.split('\n')) {
    if (!line.trim()) continue
    let item
    try {
      item = JSON.parse(line)
    } catch {
      rejected.push({id: null, reason: 'malformed-line'})
      continue
    }
    const normalized = normalizeDefaultDecision(item)
    if (normalized.invalid) rejected.push({id: null, reason: 'invalid-translation-line'})
    else decisions.push(normalized)
  }
  if (decisions.length === 0 && rejected.length === 0) {
    throw fail('TRANSLATION_RESPONSE_UNPARSEABLE', `no JSON translation payload in: ${text.slice(0, 120)}`)
  }
  return {decisions, rejected}
}

function normalizeTranslationStageDefinition(definition) {
  if (!definition || typeof definition !== 'object' || Array.isArray(definition)) {
    throw fail('TRANSLATION_STAGE_INVALID', 'stage definition must be an object')
  }
  const lane = assertCloudOnlyLane(definition.lane)
  const scope = nonEmptyString(definition.scope) ?? lane
  const locale = nonEmptyString(definition.locale) ?? PRIMARY_LOCALE
  if (!SUPPORTED_LOCALES.includes(locale)) {
    throw fail('TRANSLATION_STAGE_LOCALE_UNSUPPORTED', `shared translation stage supports ${SUPPORTED_LOCALES.join(', ')} only`)
  }
  for (const hook of ['collect', 'buildPrompt', 'parseResponse', 'validateTranslation', 'writeBack']) {
    if (definition[hook] !== undefined && typeof definition[hook] !== 'function') {
      throw fail('TRANSLATION_STAGE_HOOK_INVALID', `${hook} must be a function`)
    }
  }
  const missingKey = definition.missingKey ?? definition.missing_key ?? 'degrade'
  if (!MISSING_KEY_POLICIES.includes(missingKey)) {
    throw fail('TRANSLATION_STAGE_MISSING_KEY_INVALID', `missingKey must be one of ${MISSING_KEY_POLICIES.join(', ')}`)
  }
  const normalized = {
    _kind: 'translation-stage',
    lane,
    scope,
    locale,
    stageId: nonEmptyString(definition.stageId) ?? nonEmptyString(definition.id) ?? 'translate',
    model: nonEmptyString(definition.model),
    limits: definition.limits ?? {},
    sourceEntries: definition.sourceEntries,
    existingTranslations: definition.existingTranslations,
    provenanceByKey: definition.provenanceByKey,
    missingKey,
    acceptedProvenance: normalizeAcceptedProvenance(definition.acceptedProvenance ?? definition.accepted_provenance),
    collect: definition.collect ?? null,
    buildPrompt: definition.buildPrompt ?? definition.build_prompt ?? null,
    parseResponse: definition.parseResponse ?? definition.parse_response ?? null,
    validateTranslation: definition.validateTranslation ?? definition.validate_translation ?? null,
    writeBack: definition.writeBack ?? definition.write_back ?? null,
  }
  const frozen = Object.freeze(normalized)
  return Object.freeze({
    ...frozen,
    run: options => runTranslationStage({...options, stage: frozen}),
  })
}

function defineTranslationStage(definition) {
  return normalizeTranslationStageDefinition(definition)
}

function normalizeWriteBackResult(result) {
  if (result === undefined || result === null) return {appliedKeys: null}
  if (typeof result !== 'object' || Array.isArray(result)) return {appliedKeys: null}
  if (Array.isArray(result.appliedKeys)) return {appliedKeys: result.appliedKeys.map(key => String(key))}
  return {appliedKeys: null}
}

/** Execute the shared translation stage. `stage` may be a definition returned
 * by `defineTranslationStage`; otherwise top-level hooks/fields are accepted. */
async function runTranslationStage(options = {}) {
  if (!options || typeof options !== 'object') throw fail('TRANSLATION_STAGE_INVALID', 'runTranslationStage expects an options object')
  const definition = options.stage?._kind === 'translation-stage' ? options.stage : null
  if (options.stage !== undefined && !definition) {
    throw fail('TRANSLATION_STAGE_INVALID', 'stage must be defined with defineTranslationStage')
  }
  const lane = assertCloudOnlyLane(options.lane ?? definition?.lane)
  const scope = nonEmptyString(options.scope ?? definition?.scope) ?? lane
  const locale = nonEmptyString(options.locale ?? definition?.locale) ?? PRIMARY_LOCALE
  if (!SUPPORTED_LOCALES.includes(locale)) {
    throw fail('TRANSLATION_STAGE_LOCALE_UNSUPPORTED', `shared translation stage supports ${SUPPORTED_LOCALES.join(', ')} only`)
  }
  const stageId = nonEmptyString(options.stageId ?? definition?.stageId) ?? 'translate'
  const mode = options.mode ?? definition?.mode ?? 'off'
  if (!TRANSLATION_MODES.includes(mode)) {
    throw fail('TRANSLATION_STAGE_MODE_INVALID', `mode must be one of ${TRANSLATION_MODES.join(', ')}`)
  }
  const missingKey = options.missingKey ?? options.missing_key ?? definition?.missingKey ?? 'degrade'
  if (!MISSING_KEY_POLICIES.includes(missingKey)) {
    throw fail('TRANSLATION_STAGE_MISSING_KEY_INVALID', `missingKey must be one of ${MISSING_KEY_POLICIES.join(', ')}`)
  }
  const acceptedProvenance = normalizeAcceptedProvenance(options.acceptedProvenance ?? definition?.acceptedProvenance)
  const collect = options.collect ?? definition?.collect ?? null
  const buildPrompt = options.buildPrompt ?? definition?.buildPrompt ?? null
  const parseResponse = options.parseResponse ?? definition?.parseResponse ?? null
  const validateTranslation = options.validateTranslation ?? definition?.validateTranslation ?? null
  const writeBack = options.writeBack ?? definition?.writeBack ?? null
  for (const [name, hook] of [['collect', collect], ['buildPrompt', buildPrompt], ['parseResponse', parseResponse], ['validateTranslation', validateTranslation], ['writeBack', writeBack]]) {
    if (hook !== null && typeof hook !== 'function') throw fail('TRANSLATION_STAGE_HOOK_INVALID', `${name} must be a function`)
  }
  const normalizedCache = createTranslationCache(options.cache ?? {})
  const context = options.context ?? {}
  const effectiveModel = nonEmptyString(options.model ?? definition?.model)

  if (mode === 'off') {
    return {
      schemaVersion: TRANSLATION_STAGE_SCHEMA_VERSION,
      lane,
      locale,
      scope,
      stageId,
      mode,
      status: 'off',
      reason: null,
      complete: null,
      counts: {
        sourceKeys: 0, pendingBefore: 0, cached: 0, modelItems: 0, batches: 0, calls: 0,
        accepted: 0, applied: 0, proposals: 0, rejected: 0, unresolved: 0, pending: 0,
      },
      pending: null,
      accepted: [],
      applied: [],
      proposals: [],
      unresolved: [],
      cache: normalizedCache,
      runtime: null,
    }
  }

  let sourceEntries = options.sourceEntries ?? definition?.sourceEntries
  let existingTranslations = options.existingTranslations ?? definition?.existingTranslations ?? {}
  let provenanceByKey = options.provenanceByKey ?? definition?.provenanceByKey ?? {}
  if (sourceEntries === undefined) {
    if (typeof collect !== 'function') throw fail('TRANSLATION_STAGE_SOURCE_REQUIRED', 'sourceEntries or a collect hook is required')
    const collected = await collect({
      lane,
      locale,
      scope,
      stageId,
      context,
      existingTranslations,
      provenanceByKey,
      mode,
    })
    if (Array.isArray(collected)) sourceEntries = collected
    else if (collected && typeof collected === 'object') {
      sourceEntries = collected.sourceEntries
      if (collected.existingTranslations !== undefined) existingTranslations = collected.existingTranslations
      if (collected.provenanceByKey !== undefined) provenanceByKey = collected.provenanceByKey
    }
    if (!Array.isArray(sourceEntries)) throw fail('TRANSLATION_STAGE_SOURCE_REQUIRED', 'collect must return sourceEntries or {sourceEntries, existingTranslations?, provenanceByKey?}')
  }
  if (!Array.isArray(sourceEntries)) throw fail('TRANSLATION_STAGE_SOURCE_REQUIRED', 'sourceEntries must be an array')
  const changedKeys = options.changedKeys ?? []
  const planBefore = planPendingTranslations({
    sourceEntries,
    existingTranslations,
    provenanceByKey,
    changedKeys,
    locale,
    scope,
    acceptedProvenance,
  })
  const sourceByKey = new Map(sourceEntries.map(entry => [entry.key, entry]))
  const sourceOrder = new Map(sourceEntries.map((entry, index) => [entry.key, index]))

  if (mode === 'report') {
    const pendingArtifact = buildTranslationPendingArtifact({lane, scope, plan: planBefore})
    return {
      schemaVersion: TRANSLATION_STAGE_SCHEMA_VERSION,
      lane,
      locale,
      scope,
      stageId,
      mode,
      status: 'report',
      reason: null,
      complete: planBefore.complete,
      counts: {
        sourceKeys: sourceEntries.length,
        pendingBefore: planBefore.pending.length,
        cached: 0,
        modelItems: 0,
        batches: 0,
        calls: 0,
        accepted: 0,
        applied: 0,
        proposals: 0,
        rejected: 0,
        unresolved: 0,
        pending: planBefore.pending.length,
      },
      pending: pendingArtifact,
      accepted: [],
      applied: [],
      proposals: [],
      unresolved: [],
      cache: normalizedCache,
      runtime: null,
    }
  }

  const existingBeforeMap = normalizeExistingTranslations(existingTranslations, provenanceByKey)
  const cachedAccepted = []
  const needsModel = []
  const acceptedSet = new Set(acceptedProvenance)
  for (const pending of planBefore.pending) {
    const source = sourceByKey.get(pending.key)
    const item = {id: pending.key, key: pending.key, text: source.text, sourceHash: pending.sourceHash, reason: pending.reason}
    const cacheEntry = normalizedCache.entries[locale]?.[pending.key] ?? null
    if (cacheEntry
      && cacheEntry.sourceHash === pending.sourceHash
      && acceptedSet.has(cacheEntry.provenance)
      && typeof cacheEntry.text === 'string'
      && cacheEntry.text.trim().length > 0) {
      const validation = await validateTranslationCandidate({
        validator: validateTranslation,
        key: pending.key,
        sourceText: source.text,
        translation: cacheEntry.text,
        locale,
        scope,
        context,
        lane,
        stage: stageId,
      })
      if (validation.ok) {
        cachedAccepted.push({
          key: pending.key,
          id: pending.key,
          translation: cacheEntry.text,
          sourceHash: pending.sourceHash,
          provenance: cacheEntry.provenance,
          source: 'cache',
        })
        continue
      }
    }
    needsModel.push(item)
  }
  const needsModelByKey = new Map(needsModel.map(item => [item.id, item]))

  let runtimeReport = null
  let runtimeAccepted = []
  let runtimeUnresolved = []
  let cacheAfter = normalizedCache
  if (needsModel.length > 0) {
    const runtimeStage = defineStage({
      id: stageId,
      defaultMode: 'off',
      missingKey,
      renderPrompt: async promptContext => {
        const promptArgs = {
          ...promptContext,
          locale,
          translationScope: scope,
        }
        if (typeof buildPrompt === 'function') return buildPrompt(promptArgs)
        return defaultBuildTranslationPrompt({...promptArgs, batch: promptContext.batch, locale, scope})
      },
      parse: async (content, parseContext) => {
        if (typeof parseResponse === 'function') return parseResponse(content, {...parseContext, locale, translationScope: scope})
        return defaultParseTranslationResponse(content)
      },
      decisionId: decision => decision?.id,
      validateDecision: async (decision, validationContext) => {
        if (!decision || typeof decision !== 'object' || Array.isArray(decision)) {
          return {ok: false, reason: 'invalid-translation-decision'}
        }
        if (typeof decision.id !== 'string' || decision.id !== validationContext.item.id) {
          return {ok: false, reason: 'id-mismatch'}
        }
        if (typeof decision.translation !== 'string') return {ok: false, reason: 'invalid-translation'}
        const validation = await validateTranslationCandidate({
          validator: validateTranslation,
          key: validationContext.item.id,
          sourceText: validationContext.item.text,
          translation: decision.translation,
          locale,
          scope,
          context,
          lane,
          stage: stageId,
        })
        if (!validation.ok) return {ok: false, reason: validation.reason}
        return {ok: true, decision: {id: decision.id, translation: decision.translation, provenance: 'translated'}}
      },
    })
    let effectiveLimits = normalizeAgentLimits(definition?.limits ?? {}, DEFAULT_AGENT_LIMITS)
    if (options.stageConfig?.limits) effectiveLimits = normalizeAgentLimits(options.stageConfig.limits, effectiveLimits)
    if (options.limits) effectiveLimits = normalizeAgentLimits(options.limits, effectiveLimits)
    const runtimeStageConfig = options.stageConfig ?? (effectiveModel ? {model: effectiveModel} : null)
    // Model execution always runs through the shared runtime in proposals mode
    // (zero writes); the translation stage itself owns apply write-back so
    // cached and model-derived translations share one validated write-back.
    runtimeReport = await runAgentStage({
      stage: runtimeStage,
      lane,
      scope,
      items: needsModel,
      context: {...context, locale, translationScope: scope},
      mode: 'proposals',
      missingKey,
      limits: effectiveLimits,
      stageConfig: runtimeStageConfig,
      client: options.client,
      createClient: options.createClient,
      provider: options.provider,
      providerOptions: options.providerOptions,
      account: options.account,
      pricing: options.pricing,
      totalBudgetUsd: options.totalBudgetUsd,
      scopeBudgetsUsd: options.scopeBudgetsUsd,
      replayContent: options.replayContent ?? null,
      replayDecisionsPath: options.replayDecisionsPath ?? null,
      now: options.now ?? (() => Date.now()),
      sleep: options.sleep,
      hooks: options.hooks,
      estimateCostUsd: options.estimateCostUsd ?? 0,
      secretValues: options.secretValues,
      accountId: options.accountId,
      env: options.env,
    })
    runtimeAccepted = runtimeReport.results.accepted
      .map(entry => {
        const item = needsModelByKey.get(entry.id)
        const decision = entry.decision ?? {}
        if (!item || typeof decision.translation !== 'string') return null
        return {
          key: entry.id,
          id: entry.id,
          translation: decision.translation,
          sourceHash: item.sourceHash,
          provenance: ACCEPTED_PROVENANCE_VALUES.includes(decision.provenance) ? decision.provenance : 'translated',
          source: 'model',
        }
      })
      .filter(Boolean)
    runtimeUnresolved = runtimeReport.results.pending.map(entry => ({
      key: entry.id,
      reason: entry.reason,
      ...(entry.detail ? {detail: entry.detail} : {}),
    }))
    cacheAfter = updateTranslationCache(normalizedCache, {locale, translations: runtimeAccepted})
  }

  const acceptedAll = [...cachedAccepted, ...runtimeAccepted]
    .sort((left, right) => (sourceOrder.get(left.key) ?? 0) - (sourceOrder.get(right.key) ?? 0))
  const runtimeStatus = runtimeReport?.status ?? null
  const degraded = runtimeStatus === 'degraded'

  let appliedEntries = []
  let proposalEntries = []
  let pendingPlanAfter = planBefore
  let status = degraded ? 'degraded' : mode
  let reason = runtimeReport?.reason ?? null

  if (mode === 'apply') {
    let appliedAccepted = acceptedAll
    if (acceptedAll.length > 0) {
      if (typeof writeBack !== 'function') {
        throw fail('TRANSLATION_STAGE_WRITE_BACK_REQUIRED', 'apply mode with accepted translations requires a writeBack hook')
      }
      const writeBackResult = await writeBack({
        lane,
        locale,
        scope,
        stageId,
        sourceEntries,
        existingTranslations,
        provenanceByKey,
        accepted: acceptedAll,
        translations: Object.fromEntries(acceptedAll.map(entry => [entry.key, entry.translation])),
        cache: cacheAfter,
        context,
        mode,
      })
      const normalized = normalizeWriteBackResult(writeBackResult)
      if (normalized.appliedKeys) {
        const appliedKeySet = new Set(normalized.appliedKeys)
        appliedAccepted = acceptedAll.filter(entry => appliedKeySet.has(entry.key))
      }
      appliedEntries = appliedAccepted.map(entry => ({
        key: entry.key,
        id: entry.key,
        translation: entry.translation,
        provenance: entry.provenance,
        sourceHash: entry.sourceHash,
        source: entry.source,
      }))
    }
    const appliedKeySet = new Set(appliedEntries.map(entry => entry.key))
    const existingAfterMap = new Map(existingBeforeMap)
    for (const entry of appliedEntries) {
      existingAfterMap.set(entry.key, {text: entry.translation, provenance: entry.provenance, sourceHash: entry.sourceHash})
    }
    const existingAfterObject = Object.fromEntries(existingAfterMap)
    const remainingChangedKeys = (Array.isArray(changedKeys) ? changedKeys : []).filter(key => !appliedKeySet.has(key))
    pendingPlanAfter = planPendingTranslations({
      sourceEntries,
      existingTranslations: existingAfterObject,
      provenanceByKey: {},
      changedKeys: remainingChangedKeys,
      locale,
      scope,
      acceptedProvenance,
    })
  } else {
    proposalEntries = acceptedAll.map(entry => ({
      key: entry.key,
      id: entry.key,
      translation: entry.translation,
      provenance: entry.provenance,
      sourceHash: entry.sourceHash,
      source: entry.source,
    }))
  }

  const pendingArtifact = buildTranslationPendingArtifact({lane, scope, plan: pendingPlanAfter})
  return {
    schemaVersion: TRANSLATION_STAGE_SCHEMA_VERSION,
    lane,
    locale,
    scope,
    stageId,
    mode,
    status,
    reason,
    complete: pendingPlanAfter.complete,
    counts: {
      sourceKeys: sourceEntries.length,
      pendingBefore: planBefore.pending.length,
      cached: cachedAccepted.length,
      modelItems: needsModel.length,
      batches: runtimeReport?.counts.batches ?? 0,
      calls: runtimeReport?.counts.calls ?? 0,
      accepted: acceptedAll.length,
      applied: appliedEntries.length,
      proposals: proposalEntries.length,
      rejected: runtimeReport?.counts.rejected ?? 0,
      unresolved: runtimeUnresolved.length,
      pending: pendingPlanAfter.pending.length,
    },
    pending: pendingArtifact,
    accepted: acceptedAll,
    applied: appliedEntries,
    proposals: proposalEntries,
    unresolved: runtimeUnresolved,
    cache: cacheAfter,
    runtime: runtimeReport,
  }
}

function evaluateTranslationGate({mode = 'report', pending, status, lane} = {}) {
  if (!LANE_GATE_MODES.includes(mode)) {
    throw fail('TRANSLATION_GATE_MODE_INVALID', `mode must be one of ${LANE_GATE_MODES.join(', ')}`)
  }
  const complete = pending?.complete === true
  const pendingCount = Array.isArray(pending?.pending)
    ? pending.pending.length
    : (Number.isInteger(pending?.counts?.pending) ? pending.counts.pending : 0)
  if (mode === 'report') {
    return {
      ok: true,
      mode,
      decision: complete ? 'complete' : 'report-pending-list',
      complete,
      pendingCount,
    }
  }
  if (complete) return {ok: true, mode, decision: 'pass', complete, pendingCount}
  return {
    ok: false,
    mode,
    decision: 'fail-closed',
    complete,
    pendingCount,
    lane: lane ?? pending?.lane ?? null,
    locale: pending?.locale ?? null,
    scope: pending?.scope ?? null,
    status: status ?? null,
  }
}

function assertTranslationGateReady(options = {}) {
  const result = evaluateTranslationGate(options)
  if (result.ok) return result
  const label = [result.lane, result.locale, result.scope].filter(Boolean).join(' ')
  throw fail(
    'TRANSLATION_INCOMPLETE',
    `${label || 'translation'} has ${result.pendingCount} pending key(s); mode ${result.mode} is fail-closed`,
  )
}

module.exports = {
  ACCEPTED_PROVENANCE_VALUES,
  CLOUD_ONLY_LANE_IDS,
  DEFAULT_TRANSLATION_LIMITS,
  LANE_GATE_MODES,
  PRIMARY_LOCALE,
  PROVENANCE_VALUES,
  SUPPORTED_LOCALES,
  TRANSLATION_MODES,
  TRANSLATION_STAGE_SCHEMA_VERSION,
  assertCloudOnlyLane,
  assertTranslationGateReady,
  batchTranslationRequests,
  buildTranslationPendingArtifact,
  createTranslationCache,
  defaultBuildTranslationPrompt,
  defaultParseTranslationResponse,
  defineTranslationStage,
  evaluateTranslationGate,
  normalizeAcceptedProvenance,
  planPendingTranslations,
  readTranslationCacheFile,
  runTranslationStage,
  serializeTranslationCache,
  sha256Hex,
  tokenGroups,
  updateTranslationCache,
  validateTranslationDefault,
}
