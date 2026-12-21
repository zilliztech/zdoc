'use strict'

// REST lane adapter for the unified long-term decision store (US-09 / PR-9, D3/D4).
//
// Final REST decisions live in `meta/upstream/decisions.jsonl` using the shared
// decision-store schema/adapter. The legacy `meta/upstream/ledger.json` and
// `meta/upstream/adjudications.json` files stay read-only inputs for dual-read
// compatibility (and may be produced by the existing one-time migration CLI);
// nothing here ever writes a legacy file or dual-writes a decision into one.

const fs = require('node:fs')
const path = require('node:path')

const {
  appendDecisionRecord,
  createDecisionRecord,
  decisionInputHash,
  parseDecisionStoreText,
  queryDecisions,
  readDecisions,
  readDecisionStoreFile,
  serializeDecisionStoreRecords,
} = require('../../common/upstream/decision-store')

const REST_ROOT = path.join(__dirname, '..')
const REST_UPSTREAM_META_DIR = path.join(REST_ROOT, 'meta', 'upstream')
const DEFAULT_REST_DECISIONS_STORE = path.join(REST_UPSTREAM_META_DIR, 'decisions.jsonl')
const DEFAULT_REST_LEGACY_LEDGER = path.join(REST_UPSTREAM_META_DIR, 'ledger.json')
const DEFAULT_REST_LEGACY_ADJUDICATIONS = path.join(REST_UPSTREAM_META_DIR, 'adjudications.json')
const REST_LANE = 'rest'

function fail(code, message) {
  const error = new Error(`${code}: ${message}`)
  error.code = code
  return error
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

function defaultRestDecisionPaths({root = REST_UPSTREAM_META_DIR} = {}) {
  return {
    storePath: path.join(root, 'decisions.jsonl'),
    legacyFiles: [path.join(root, 'ledger.json'), path.join(root, 'adjudications.json')],
  }
}

function existingLegacyFiles(files) {
  return (files ?? []).filter(file => fs.existsSync(typeof file === 'string' ? file : file.path))
}

function outcomeForRestStance(stance) {
  if (!stance || typeof stance !== 'object') return 'needs_human'
  if (stance.action === 'adopt') return 'accepted'
  if (stance.action === 'skip') return 'needs_human'
  if (stance.action === 'ledger') {
    if (stance.classification === 'adopted') return 'accepted'
    if (stance.classification === 'rejected') return 'rejected'
    if (stance.classification === 'deferred') return 'deferred'
    return 'needs_human'
  }
  return 'needs_human'
}

function restStanceReason(stance) {
  if (typeof stance.reason === 'string' && stance.reason.trim()) return stance.reason.trim()
  if (stance.action === 'adopt') return 'adopt'
  if (stance.action === 'skip') return 'skip'
  if (stance.action === 'ledger') return `ledger:${stance.classification ?? 'deferred'}`
  return 'rest-stance'
}

/** Build one canonical long-term decision record from a REST decide-batches stance. */
function createRestStanceDecisionRecord({
  source,
  stage = 'decide-batches',
  stance,
  diffEntryId = stance?.diffEntryId,
  opKey = stance?.opKey ?? null,
  upstreamPin = null,
  model = null,
  actor = {type: 'agent', id: 'rest-upstream-agent'},
  decidedAt = new Date().toISOString(),
  evidence,
} = {}) {
  const effectiveSource = nonEmptyString(source)
  const candidateId = nonEmptyString(diffEntryId)
  if (!effectiveSource) throw fail('REST_DECISIONS_SOURCE_REQUIRED', 'source is required')
  if (!candidateId) throw fail('REST_DECISIONS_CANDIDATE_REQUIRED', 'stance.diffEntryId is required')
  if (!stance || typeof stance !== 'object') throw fail('REST_DECISIONS_STANCE_REQUIRED', 'stance is required')
  const proposalId = `rest:${stage}:${effectiveSource}:${candidateId}`
  const inputHash = decisionInputHash({
    lane: REST_LANE,
    scope: effectiveSource,
    stage,
    proposalId,
    candidateId,
    diffEntryId: candidateId,
    opKey,
    upstreamPin,
  })
  const outcome = outcomeForRestStance(stance)
  const details = {
    kind: 'rest_stance',
    source: effectiveSource,
    diffEntryId: candidateId,
    action: stance.action,
    ...(stance.classification !== undefined ? {classification: stance.classification} : {}),
    ...(opKey ? {opKey} : {}),
    ...(upstreamPin ? {upstreamPin} : {}),
    ...(stance.adjudication !== undefined ? {adjudication: stance.adjudication} : {}),
    ...(stance.deviationReason !== undefined ? {deviationReason: stance.deviationReason} : {}),
    ...(stance.override !== undefined ? {override: stance.override} : {}),
    ...(stance.overrideReason !== undefined ? {overrideReason: stance.overrideReason} : {}),
    ...(model ? {model} : {}),
    decision: stance,
  }
  const normalizedEvidence = evidence ?? [
    {
      source: 'rest-upstream:decide-batches',
      ...(upstreamPin ? {ref: upstreamPin} : {}),
      note: `${stance.action}${stance.classification ? `:${stance.classification}` : ''}`,
    },
  ]
  return createDecisionRecord({
    lane: REST_LANE,
    scope: effectiveSource,
    stage,
    proposalId,
    candidateId,
    inputHash,
    actor,
    outcome,
    reason: restStanceReason(stance),
    decidedAt,
    evidence: normalizedEvidence,
    details,
  })
}

function createRestStanceDecisionRecords({source, stances = [], ...options} = {}) {
  const byEntry = options.entryByDiffEntryId ?? null
  return stances.map(stance => {
    const id = stance?.diffEntryId
    const entry = byEntry && id ? byEntry.get(id) : null
    return createRestStanceDecisionRecord({
      source,
      stance,
      diffEntryId: id,
      opKey: entry?.opKey ?? stance?.opKey ?? null,
      ...options,
    })
  })
}

function readRestDecisions({
  storePath = DEFAULT_REST_DECISIONS_STORE,
  legacyFiles = [DEFAULT_REST_LEGACY_LEDGER, DEFAULT_REST_LEGACY_ADJUDICATIONS],
  source,
  latest = false,
  ...filters
} = {}) {
  const files = existingLegacyFiles(legacyFiles)
  return queryDecisions({
    storePath,
    legacyFiles: files,
    lane: REST_LANE,
    ...(source !== undefined ? {scope: source} : {}),
    latest,
    ...filters,
  })
}

function readRestDecisionStore(storePath = DEFAULT_REST_DECISIONS_STORE) {
  return readDecisionStoreFile(storePath)
}

function assertNotLegacyTarget(storePath, legacyFiles = []) {
  const target = path.resolve(storePath)
  const base = path.basename(target)
  if (base === 'ledger.json' || base === 'adjudications.json') {
    throw fail('DECISION_STORE_LEGACY_WRITE_FORBIDDEN', `refusing to write the REST decision store over legacy filename ${base}`)
  }
  for (const file of legacyFiles) {
    const legacyPath = path.resolve(typeof file === 'string' ? file : file.path)
    if (target === legacyPath) {
      throw fail('DECISION_STORE_LEGACY_WRITE_FORBIDDEN', `refusing to write the REST decision store over legacy file ${legacyPath}`)
    }
  }
}

/** Append final REST decisions to the canonical store only. Exact duplicates
 * are idempotent; conflicts for the same input revision fail closed. Legacy
 * files are never touched. */
function recordRestDecisions({
  storePath = DEFAULT_REST_DECISIONS_STORE,
  records = [],
  legacyFiles = [DEFAULT_REST_LEGACY_LEDGER, DEFAULT_REST_LEGACY_ADJUDICATIONS],
  write = true,
} = {}) {
  if (!nonEmptyString(storePath)) throw fail('DECISION_STORE_PATH_REQUIRED', 'REST decision store path is required')
  assertNotLegacyTarget(storePath, legacyFiles)
  const results = []
  if (!write) {
    const existing = fs.existsSync(storePath) ? parseDecisionStoreText(fs.readFileSync(storePath, 'utf8'), {label: storePath}) : []
    const seen = new Map(existing.map(record => [record.id, record]))
    for (const record of records) {
      const normalized = createDecisionRecord(record)
      if (seen.has(normalized.id)) {
        results.push({record: normalized, appended: false, duplicate: true, written: false})
      } else {
        seen.set(normalized.id, normalized)
        results.push({record: normalized, appended: true, duplicate: false, written: false})
      }
    }
    return {storePath, results, records: [...seen.values()]}
  }
  for (const record of records) {
    const result = appendDecisionRecord(storePath, record)
    results.push(result)
  }
  return {
    storePath,
    results,
    records: readDecisionStoreFile(storePath).records,
  }
}

function writeRestDecisionArtifact({filePath, records = [], legacyFiles = [DEFAULT_REST_LEGACY_LEDGER, DEFAULT_REST_LEGACY_ADJUDICATIONS], replaySourcePath = null} = {}) {
  if (!nonEmptyString(filePath)) throw fail('REST_DECISIONS_OUT_REQUIRED', 'decision artifact path is required')
  if (replaySourcePath && path.resolve(filePath) === path.resolve(replaySourcePath)) {
    throw fail('REST_UPSTREAM_REPLAY_OVERWRITE', `${filePath} is the agent decisions replay input; refusing to overwrite it`)
  }
  assertNotLegacyTarget(filePath, legacyFiles)
  const text = serializeDecisionStoreRecords(records)
  fs.mkdirSync(path.dirname(path.resolve(filePath)), {recursive: true})
  fs.writeFileSync(filePath, text)
  return {path: filePath, records: parseDecisionStoreText(text, {label: filePath})}
}

// ---------------------------------------------------------------------------------------
// Dual-read helpers for the legacy REST consumers (ledger accounting / adjudications)
// ---------------------------------------------------------------------------------------

const LEGACY_CLASSIFICATION_BY_OUTCOME = Object.freeze({
  accepted: 'adopted',
  rejected: 'rejected',
  deferred: 'deferred',
  needs_human: 'external',
  applied: 'adopted',
})

function ledgerEntriesFromRestDecisions(records = []) {
  const entries = []
  const seen = new Set()
  for (const record of records) {
    const details = record?.details ?? {}
    const source = details.source ?? (record?.scope !== 'rest' ? record?.scope : null)
    const opKey = details.opKey
    if (!source || !opKey) continue
    const isLedgerRecord = record.stage === 'rest_ledger'
      || (record.stage === 'decide-batches' && details.action === 'ledger' && details.classification)
    if (!isLedgerRecord) continue
    const classification = details.classification ?? LEGACY_CLASSIFICATION_BY_OUTCOME[record.outcome]
    if (!['adopted', 'rejected', 'deferred', 'external'].includes(classification)) continue
    const key = `${source}\u0000${opKey}`
    if (seen.has(key)) continue
    seen.add(key)
    entries.push({
      opKey,
      source,
      firstSeenPin: details.legacy?.firstSeenPin ?? details.upstreamPin ?? '0'.repeat(40),
      firstSeenAt: details.legacy?.firstSeenAt ?? (String(record.decidedAt ?? '').slice(0, 10) || '1970-01-01'),
      classification,
      reason: record.reason ?? details.reason ?? `rest decision ${record.stage}`,
      owner: record.actor?.id ?? 'rest-upstream',
      decidedAt: String(record.decidedAt ?? '').slice(0, 10) || '1970-01-01',
      ...(details.fragment ? {fragment: details.fragment} : {}),
    })
  }
  return entries
}

/** Merge canonical `rest_ledger` records into the read-only legacy ledger view
 * (legacy entries win on exact duplicates; nothing is written back). */
function dualReadRestLedger({legacyLedger = null, records = []} = {}) {
  const baseEntries = Array.isArray(legacyLedger?.entries) ? [...legacyLedger.entries] : []
  const seen = new Set(baseEntries.map(entry => `${entry.source}\u0000${entry.opKey}`))
  const merged = [...baseEntries]
  for (const entry of ledgerEntriesFromRestDecisions(records)) {
    const key = `${entry.source}\u0000${entry.opKey}`
    if (seen.has(key)) continue
    seen.add(key)
    merged.push(entry)
  }
  merged.sort((left, right) => (left.source === right.source
    ? (left.opKey < right.opKey ? -1 : left.opKey > right.opKey ? 1 : 0)
    : (left.source < right.source ? -1 : 1)))
  return {schemaVersion: '1.0', entries: merged}
}

function adjudicationsFromRestDecisionRecords(records = []) {
  const adjudications = []
  const seen = new Set()
  for (const record of records) {
    if (record?.stage !== 'rest_adjudication' && record?.details?.kind !== 'rest_adjudication') continue
    const details = record.details ?? {}
    const source = details.source ?? record.scope
    const opKey = details.opKey
    const scope = details.scope
    const fieldPath = details.fieldPath
    if (!source || !opKey || !scope || !fieldPath) continue
    const key = `${source}\u0000${opKey}\u0000${scope}\u0000${details.branch ?? ''}\u0000${details.responseStatus ?? ''}\u0000${fieldPath}`
    if (seen.has(key)) continue
    seen.add(key)
    const decidedBy = details.decidedBy ?? record.actor?.id ?? 'rest-adjudication'
    adjudications.push({
      source,
      opKey,
      scope,
      ...(details.branch !== undefined ? {branch: details.branch} : {}),
      ...(details.responseStatus !== undefined ? {responseStatus: details.responseStatus} : {}),
      fieldPath,
      decision: details.decision ?? 'upstream-truth',
      facts: Array.isArray(details.facts) ? details.facts : [record.reason ?? 'adjudication'],
      ...(details.specLiterals !== undefined ? {specLiterals: details.specLiterals} : {}),
      evidence: details.evidence ?? {note: record.reason ?? 'adjudication'},
      decidedAt: String(record.decidedAt ?? '').slice(0, 10) || '1970-01-01',
      decidedBy,
    })
  }
  return adjudications
}

function dualReadRestAdjudications({legacyAdjudications = null, records = []} = {}) {
  const base = Array.isArray(legacyAdjudications?.adjudications) ? [...legacyAdjudications.adjudications] : []
  const seen = new Set(base.map(entry => [entry.source, entry.opKey, entry.scope, entry.branch ?? '', entry.responseStatus ?? '', entry.fieldPath].join('\u0000')))
  const merged = [...base]
  for (const entry of adjudicationsFromRestDecisionRecords(records)) {
    const key = [entry.source, entry.opKey, entry.scope, entry.branch ?? '', entry.responseStatus ?? '', entry.fieldPath].join('\u0000')
    if (seen.has(key)) continue
    seen.add(key)
    merged.push(entry)
  }
  return {schemaVersion: 1, adjudications: merged}
}

function loadLegacyJson(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return null
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

module.exports = {
  DEFAULT_REST_DECISIONS_STORE,
  DEFAULT_REST_LEGACY_ADJUDICATIONS,
  DEFAULT_REST_LEGACY_LEDGER,
  REST_LANE,
  adjudicationsFromRestDecisionRecords,
  assertNotLegacyTarget,
  createRestStanceDecisionRecord,
  createRestStanceDecisionRecords,
  defaultRestDecisionPaths,
  dualReadRestAdjudications,
  dualReadRestLedger,
  existingLegacyFiles,
  ledgerEntriesFromRestDecisions,
  loadLegacyJson,
  outcomeForRestStance,
  readRestDecisionStore,
  readRestDecisions,
  recordRestDecisions,
  writeRestDecisionArtifact,
}
