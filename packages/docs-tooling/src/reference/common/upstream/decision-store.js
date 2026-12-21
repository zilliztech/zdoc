'use strict'

// Unified long-term decision store (US-06 / PR-6, D3/D4).
//
// Every lane and shared-docs group keeps its final decision results in an append-only
// `decisions.jsonl` whose lines validate through the US-03 long-term record schema
// (`production-schemas.js` / `schemas/agent-decision-store.schema.json`). The store is
// deliberately strict:
//
//   * only final decision results live here (proposal/candidate id, input hash, actor,
//     outcome, scope, reason/evidence and normalized subject `details`); raw model output,
//     transcripts, proposals and replay artifacts stay in run artifacts;
//   * `inputHash` binds a decision to one proposal/subject revision, so the same subject
//     decided twice with conflicting outcomes/details fails closed;
//   * exact duplicate records are idempotent de-duplications, never rewrites;
//   * legacy ledger/adjudication files are read-only inputs for dual-read and one-time
//     migration. This module never writes a legacy file and never dual-writes a new
//     decision into one.
//
// Migration covers D4's four cloud-only lanes (REST ledger + adjudications, CLI ledger,
// Terraform and cloud-sdk new empty stores) and the shared-docs legacy files
// (`ledger.json`, `cloud-proposals-adjudication.json`, `cloud-pages-adjudication.json`).

const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')

const {
  createDecisionStoreRecord,
  parseDecisionStoreJsonl,
  serializeDecisionStoreJsonl,
  validateDecisionStoreRecord,
} = require('./production-schemas')

const DECISION_STORE_FILENAME = 'decisions.jsonl'
const DECISION_SCHEMA_VERSION = '1.0'
const DECISION_OUTCOMES = Object.freeze(['accepted', 'rejected', 'deferred', 'needs_human', 'applied'])
const DECISION_ACTOR_TYPES = Object.freeze(['human', 'agent', 'policy', 'system'])

// Shared-docs decision kinds with deterministic appliers (see decision-appliers.js).
const SHARED_DOCS_APPLIER_KINDS = Object.freeze([
  'adopt_new_page',
  'exclude_page',
  'defer_page',
  'update_metadata',
  'add_milvus_value',
  'update_transform_fragment',
  'flag_cloud_incompatibility',
  'propose_upstream_marker',
])
// Existing cloud-pages body kind, kept as an applier alias so a migrated snapshot decision
// remains actionable without rewriting its kind.
const EXTRA_SHARED_DOCS_DECISION_KINDS = Object.freeze(['update_cloud_page'])
const SUPPORTED_SHARED_DOCS_DECISION_KINDS = Object.freeze([
  ...SHARED_DOCS_APPLIER_KINDS,
  ...EXTRA_SHARED_DOCS_DECISION_KINDS,
])

const LEGACY_FORMATS = Object.freeze({
  sharedDocsLedger: 'shared-docs-ledger',
  sharedDocsAdjudication: 'shared-docs-adjudication',
  restLedger: 'rest-ledger',
  restAdjudications: 'rest-adjudications',
  cliLedger: 'cli-ledger',
})

const SHA256_HEX = /^[a-f0-9]{64}$/
const ISO_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

function fail(code, message, extra = {}) {
  const error = new Error(`${code}: ${message}`)
  error.code = code
  Object.assign(error, extra)
  return error
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function compareStrings(left, right) {
  return left < right ? -1 : left > right ? 1 : 0
}

/** Deterministic JSON: keys sorted recursively, arrays keep order, undefined omitted. */
function stableStringify(value) {
  if (value === undefined) return 'undefined'
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(entry => stableStringify(entry)).join(',')}]`
  const keys = Object.keys(value).filter(key => value[key] !== undefined).sort(compareStrings)
  return `{${keys.map(key => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`
}

function sha256(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest('hex')
}

function decisionInputHash(value) {
  return sha256(stableStringify(value))
}

function toIsoDateTime(value, field = 'date') {
  if (typeof value !== 'string' || !value.trim()) {
    throw fail('DECISION_LEGACY_INVALID', `${field} must be a nonempty date/timestamp`, {field})
  }
  const trimmed = value.trim()
  if (ISO_DATETIME.test(trimmed)) return new Date(trimmed).toISOString()
  if (ISO_DATE.test(trimmed)) return `${trimmed}T00:00:00.000Z`
  throw fail('DECISION_LEGACY_INVALID', `${field} must be YYYY-MM-DD or an ISO timestamp: ${JSON.stringify(value)}`, {field})
}

function canonicalDecisionRecord(record) {
  validateDecisionStoreRecord(record)
  const ordered = {
    schemaVersion: DECISION_SCHEMA_VERSION,
    id: record.id,
    lane: record.lane,
    scope: record.scope,
    stage: record.stage,
    proposalId: record.proposalId,
    candidateId: record.candidateId,
    inputHash: record.inputHash,
    actor: {type: record.actor.type, id: record.actor.id},
    outcome: record.outcome,
    ...(record.reason !== undefined ? {reason: record.reason} : {}),
    decidedAt: record.decidedAt,
    ...(record.appliedAt !== undefined ? {appliedAt: record.appliedAt} : {}),
    ...(record.evidence !== undefined
      ? {
          evidence: record.evidence.map(entry => ({
            source: entry.source,
            ...(entry.ref !== undefined ? {ref: entry.ref} : {}),
            ...(entry.note !== undefined ? {note: entry.note} : {}),
            ...Object.fromEntries(
              Object.entries(entry)
                .filter(([key]) => !['source', 'ref', 'note'].includes(key))
                .sort(([left], [right]) => compareStrings(left, right)),
            ),
          })),
        }
      : {}),
    ...(record.details !== undefined ? {details: canonicalValue(record.details)} : {}),
  }
  return validateDecisionStoreRecord(ordered)
}

function canonicalValue(value) {
  if (Array.isArray(value)) return value.map(canonicalValue)
  if (isPlainObject(value)) {
    const out = {}
    for (const key of Object.keys(value).sort(compareStrings)) {
      if (value[key] !== undefined) out[key] = canonicalValue(value[key])
    }
    return out
  }
  return value
}

function recordCanonicalText(record) {
  return JSON.stringify(canonicalDecisionRecord(record))
}

/** Stable identity of one proposal/subject revision. Conflicting results for the same
 * identity (different outcome or normalized details) fail closed. */
function decisionIdentityKey(record) {
  return stableStringify([record.lane, record.scope, record.stage, record.proposalId, record.candidateId, record.inputHash])
}

/** Stable chronological subject key (ignores the proposal revision) for latest-decision queries. */
function decisionSubjectKey(record) {
  return stableStringify([record.lane, record.scope, record.stage, record.proposalId, record.candidateId])
}

function deterministicDecisionId(parts) {
  return `dec-${sha256(stableStringify(parts)).slice(0, 32)}`
}

function createRecord({
  id,
  lane,
  scope,
  stage,
  proposalId,
  candidateId,
  inputHash,
  actor,
  outcome,
  reason,
  decidedAt,
  appliedAt,
  evidence,
  details,
}) {
  if (typeof inputHash !== 'string' || !SHA256_HEX.test(inputHash)) {
    throw fail('DECISION_RECORD_INVALID', 'inputHash must be a lowercase sha256')
  }
  if (details !== undefined && !isPlainObject(details)) {
    throw fail('DECISION_RECORD_INVALID', 'details must be an object when provided')
  }
  const created = createDecisionStoreRecord({
    schemaVersion: DECISION_SCHEMA_VERSION,
    id: id ?? deterministicDecisionId({
      lane,
      scope,
      stage,
      proposalId,
      candidateId,
      inputHash,
      outcome,
      details: details === undefined ? null : canonicalValue(details),
    }),
    lane,
    scope,
    stage,
    proposalId,
    candidateId,
    inputHash,
    actor,
    outcome,
    ...(reason !== undefined ? {reason} : {}),
    decidedAt,
    ...(appliedAt !== undefined ? {appliedAt} : {}),
    ...(evidence !== undefined ? {evidence} : {}),
    ...(details !== undefined ? {details: canonicalValue(details)} : {}),
  })
  return canonicalDecisionRecord(created)
}

/** Validate + de-duplicate one parsed JSONL document. Conflicting duplicates fail closed. */
function normalizeDecisionRecords(input, {label = DECISION_STORE_FILENAME} = {}) {
  if (!Array.isArray(input)) throw fail('DECISION_STORE_INVALID', `${label}: expected an array of decision records`)
  const records = []
  const byId = new Map()
  const byIdentity = new Map()
  for (const raw of input) {
    if (!isPlainObject(raw)) throw fail('DECISION_STORE_INVALID', `${label}: each record must be an object`)
    const record = canonicalDecisionRecord(raw)
    const canonical = recordCanonicalText(record)
    const identity = decisionIdentityKey(record)
    if (byId.has(record.id)) {
      if (byId.get(record.id) !== canonical) {
        throw fail('DECISION_STORE_CONFLICT', `${label}: decision id ${record.id} appears with conflicting content`, {id: record.id})
      }
      continue
    }
    if (byIdentity.has(identity)) {
      const existing = byIdentity.get(identity)
      if (existing.canonical !== canonical) {
        throw fail(
          'DECISION_STORE_CONFLICT',
          `${label}: conflicting decisions for ${record.proposalId}/${record.candidateId} at the same input revision (${existing.record.id} vs ${record.id})`,
          {existingId: existing.record.id, conflictId: record.id},
        )
      }
      continue
    }
    byId.set(record.id, canonical)
    byIdentity.set(identity, {record, canonical})
    records.push(record)
  }
  return records
}

function parseDecisionStoreText(text, {label = DECISION_STORE_FILENAME} = {}) {
  if (text === undefined || text === null || (typeof text === 'string' && text.trim() === '')) return []
  if (typeof text !== 'string') throw fail('DECISION_STORE_INVALID', `${label} must be a string`)
  let parsed
  try {
    parsed = parseDecisionStoreJsonl(text, {label})
  } catch (error) {
    if (error.code === 'DECISION_STORE_CONFLICT') throw error
    throw fail('DECISION_STORE_INVALID', `${label}: ${error.message}`)
  }
  return normalizeDecisionRecords(parsed, {label})
}

function serializeDecisionStoreRecords(records, {sort = false} = {}) {
  const normalized = normalizeDecisionRecords(records)
  const ordered = sort
    ? [...normalized].sort((left, right) => compareStrings(left.id, right.id) || compareStrings(left.decidedAt, right.decidedAt))
    : normalized
  return serializeDecisionStoreJsonl(ordered)
}

function readDecisionStoreFile(storePath, {label = storePath} = {}) {
  let text
  try {
    text = fs.readFileSync(storePath, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return {exists: false, path: storePath, text: '', records: []}
    throw fail('DECISION_STORE_UNREADABLE', `cannot read ${storePath}: ${error.message}`, {path: storePath})
  }
  return {exists: true, path: storePath, text, records: parseDecisionStoreText(text, {label})}
}

function writeFileAtomic(filePath, text) {
  fs.mkdirSync(path.dirname(path.resolve(filePath)), {recursive: true})
  const temp = `${filePath}.tmp-${process.pid}`
  try {
    fs.writeFileSync(temp, text)
    fs.renameSync(temp, filePath)
  } catch (error) {
    fs.rmSync(temp, {force: true})
    throw error
  }
}

function writeDecisionStoreFile(storePath, records, {sort = true} = {}) {
  const normalized = serializeDecisionStoreRecords(records, {sort})
  const existing = fs.existsSync(storePath) ? fs.readFileSync(storePath, 'utf8') : undefined
  if (existing === normalized) return {path: storePath, written: false, records: normalizeDecisionRecords(records)}
  writeFileAtomic(storePath, normalized)
  return {path: storePath, written: true, records: normalizeDecisionRecords(records)}
}

/** Append one decision to the canonical store. Exact duplicates are a no-op; a conflicting
 * decision for the same proposal revision fails closed. Legacy paths are never written. */
function appendDecisionRecord(storePath, inputRecord, {write = true} = {}) {
  const record = canonicalDecisionRecord(inputRecord)
  const current = readDecisionStoreFile(storePath)
  const existingSameId = current.records.find(existing => existing.id === record.id)
  if (existingSameId) {
    if (recordCanonicalText(existingSameId) === recordCanonicalText(record)) {
      return {path: storePath, appended: false, duplicate: true, written: false, record, records: current.records}
    }
    throw fail(
      'DECISION_STORE_CONFLICT',
      `${storePath}: decision id ${record.id} already exists with different content`,
      {existingId: existingSameId.id, conflictId: record.id},
    )
  }
  const conflicting = current.records.find(existing => decisionIdentityKey(existing) === decisionIdentityKey(record))
  if (conflicting) {
    throw fail(
      'DECISION_STORE_CONFLICT',
      `${storePath}: ${record.proposalId}/${record.candidateId} already carries a conflicting decision at this input revision (${conflicting.id})`,
      {existingId: conflicting.id, conflictId: record.id},
    )
  }
  const records = [...current.records, record]
  const text = serializeDecisionStoreJsonl(records)
  if (write) writeFileAtomic(storePath, text)
  return {path: storePath, appended: true, duplicate: false, written: write, record, records}
}

/** Build a canonical record for a shared-docs decision (the query/record API L1/L2 share). */
function createSharedDocsDecisionRecord({
  group,
  lane = `shared-docs/${group}`,
  kind,
  page,
  targetFile,
  file,
  channel,
  metadata,
  outcome,
  actor = {type: 'human', id: 'shared-docs-reviewer'},
  reason = '',
  proposalId,
  candidateId,
  inputHash,
  decidedAt = new Date().toISOString(),
  details = {},
  evidence,
}) {
  if (!SUPPORTED_SHARED_DOCS_DECISION_KINDS.includes(kind)) {
    throw fail('DECISION_KIND_UNSUPPORTED', `unsupported shared-docs decision kind: ${JSON.stringify(kind)}`)
  }
  if (typeof page !== 'string' || !page.endsWith('.md')) {
    throw fail('DECISION_RECORD_INVALID', 'shared-docs decision requires a logical .md page')
  }
  if (!DECISION_OUTCOMES.includes(outcome)) {
    throw fail('DECISION_RECORD_INVALID', `outcome must be one of ${DECISION_OUTCOMES.join(', ')}`)
  }
  const normalizedDetails = {
    ...canonicalValue(details),
    kind,
    page,
    ...(targetFile !== undefined ? {target_file: targetFile} : {}),
    ...(file !== undefined ? {file} : {}),
    ...(channel !== undefined ? {channel} : {}),
    ...(metadata !== undefined ? {metadata: canonicalValue(metadata)} : {}),
  }
  const hash = inputHash ?? decisionInputHash({
    lane,
    scope: group,
    stage: kind,
    proposalId: proposalId ?? `shared-docs:${kind}:${page}`,
    candidateId: candidateId ?? targetFile ?? file ?? page,
    page,
    target_file: targetFile ?? null,
    file: file ?? null,
    channel: channel ?? null,
    metadata: metadata ?? null,
  })
  return createRecord({
    lane,
    scope: group,
    stage: kind,
    proposalId: proposalId ?? `shared-docs:${kind}:${page}`,
    candidateId: candidateId ?? targetFile ?? file ?? page,
    inputHash: hash,
    actor,
    outcome,
    reason: reason || kind,
    decidedAt: toIsoDateTime(decidedAt, 'decidedAt'),
    ...(evidence !== undefined ? {evidence} : {}),
    details: normalizedDetails,
  })
}

// ---------------------------------------------------------------------------------------
// Legacy adapter normalizers (read-only inputs)
// ---------------------------------------------------------------------------------------

function legacyEvidence(format, legacyPath, extra = {}) {
  const entry = {source: `legacy:${format}`, ref: legacyPath ?? format, ...extra}
  return [entry]
}

function normalizeSharedDocsLedger({text, legacyPath = 'ledger.json', group}) {
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch (error) {
    throw fail('DECISION_LEGACY_INVALID', `${legacyPath} is not valid JSON: ${error.message}`)
  }
  if (!isPlainObject(parsed) || parsed.schema_version !== 1 || !Array.isArray(parsed.entries)) {
    throw fail('DECISION_LEGACY_INVALID', `${legacyPath} must be a schema_version 1 shared-docs ledger with entries[]`)
  }
  const seen = new Set()
  const records = []
  for (const [index, entry] of parsed.entries.entries()) {
    const at = `${legacyPath}: entries[${index}]`
    if (!isPlainObject(entry)) throw fail('DECISION_LEGACY_INVALID', `${at} must be an object`)
    if (typeof entry.file !== 'string' || !entry.file.endsWith('.md')) {
      throw fail('DECISION_LEGACY_INVALID', `${at}.file must be a .md page path`)
    }
    if (seen.has(entry.file)) throw fail('DECISION_LEGACY_INVALID', `${at}.file duplicates an earlier ledger entry: ${entry.file}`)
    seen.add(entry.file)
    if (!['deferred', 'adopted', 'excluded'].includes(entry.classification)) {
      throw fail('DECISION_LEGACY_INVALID', `${at}.classification must be deferred, adopted or excluded`)
    }
    const kind = entry.classification === 'adopted'
      ? 'adopt_new_page'
      : entry.classification === 'excluded' ? 'exclude_page' : 'defer_page'
    const outcome = entry.classification === 'deferred' ? 'deferred' : 'accepted'
    const metadataDraft = isPlainObject(entry.proposal?.metadata_draft) ? entry.proposal.metadata_draft : undefined
    const details = {
      kind,
      action: entry.classification === 'adopted' ? 'adopt' : entry.classification === 'excluded' ? 'exclude' : 'defer',
      page: entry.file,
      ...(metadataDraft !== undefined ? {metadata: canonicalValue(metadataDraft), metadata_draft: canonicalValue(metadataDraft)} : {}),
      classification: entry.classification,
      ...(isPlainObject(entry.proposal) ? {proposal_action: entry.proposal.action, proposal_reason: entry.proposal.reason} : {}),
      ...(entry.owner !== undefined ? {owner: entry.owner} : {}),
      legacy: {
        format: LEGACY_FORMATS.sharedDocsLedger,
        path: legacyPath,
        file: entry.file,
        first_seen_pin: entry.first_seen_pin,
        first_seen_at: entry.first_seen_at,
      },
    }
    const proposalId = `shared-ledger:${entry.file}`
    const inputHash = decisionInputHash({
      format: LEGACY_FORMATS.sharedDocsLedger,
      group,
      file: entry.file,
      first_seen_pin: entry.first_seen_pin,
      first_seen_at: entry.first_seen_at,
    })
    const decidedAt = toIsoDateTime(entry.decided_at, `${at}.decided_at`)
    records.push(createRecord({
      lane: `shared-docs/${group}`,
      scope: group,
      stage: kind,
      proposalId,
      candidateId: entry.file,
      inputHash,
      actor: {type: 'human', id: typeof entry.owner === 'string' && entry.owner.trim() ? entry.owner.trim() : 'shared-docs-ledger'},
      outcome,
      reason: typeof entry.reason === 'string' && entry.reason.trim() ? entry.reason.trim() : kind,
      decidedAt,
      evidence: legacyEvidence(LEGACY_FORMATS.sharedDocsLedger, legacyPath, {note: entry.first_seen_pin}),
      details,
    }))
  }
  return records
}

function mapAdjudicationKind(item, decision) {
  if (!isPlainObject(item)) {
    if (decision.action === 'reject') return 'exclude_page'
    if (decision.action === 'defer') return 'defer_page'
    return 'adopt_new_page'
  }
  if (item.new_page === true) return 'adopt_new_page'
  if (SUPPORTED_SHARED_DOCS_DECISION_KINDS.includes(item.kind)) return item.kind
  if (decision.action === 'reject') return 'exclude_page'
  if (decision.action === 'defer') return 'defer_page'
  return item.kind
}

function normalizeSharedDocsAdjudication({text, legacyPath, group, mode}) {
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch (error) {
    throw fail('DECISION_LEGACY_INVALID', `${legacyPath} is not valid JSON: ${error.message}`)
  }
  if (!isPlainObject(parsed) || ![1, 2].includes(parsed.schema_version) || !Array.isArray(parsed.items) || !Array.isArray(parsed.decisions)) {
    throw fail('DECISION_LEGACY_INVALID', `${legacyPath} must be a schema_version 1 or 2 adjudication snapshot with items[] and decisions[]`)
  }
  if (parsed.group !== group) {
    throw fail('DECISION_LEGACY_INVALID', `${legacyPath} group ${JSON.stringify(parsed.group)} does not match ${JSON.stringify(group)}`)
  }
  if (mode !== undefined && parsed.mode !== mode) {
    throw fail('DECISION_LEGACY_INVALID', `${legacyPath} mode ${JSON.stringify(parsed.mode)} does not match ${JSON.stringify(mode)}`)
  }
  const itemsById = new Map()
  for (const item of parsed.items) if (isPlainObject(item) && typeof item.id === 'string') itemsById.set(item.id, item)
  for (const entry of Array.isArray(parsed.advisory) ? parsed.advisory : []) {
    if (isPlainObject(entry) && typeof entry.id === 'string' && !itemsById.has(entry.id)) itemsById.set(entry.id, entry)
  }
  for (const entry of Array.isArray(parsed.manual_items) ? parsed.manual_items : []) {
    if (isPlainObject(entry) && typeof entry.id === 'string' && !itemsById.has(entry.id)) itemsById.set(entry.id, entry)
  }
  const seenDecisions = new Set()
  const records = []
  for (const [index, decision] of parsed.decisions.entries()) {
    const at = `${legacyPath}: decisions[${index}]`
    if (!isPlainObject(decision)) throw fail('DECISION_LEGACY_INVALID', `${at} must be an object`)
    for (const field of ['comment_id', 'decided_at', 'proposals_sha256', 'pr_head', 'id', 'page', 'kind']) {
      if (typeof decision[field] !== 'string' || !decision[field].trim()) {
        throw fail('DECISION_LEGACY_INVALID', `${at}.${field} must be a nonempty string`)
      }
    }
    if (!['accept', 'reject', 'defer'].includes(decision.action)) {
      throw fail('DECISION_LEGACY_INVALID', `${at}.action must be accept, reject or defer`)
    }
    const item = itemsById.get(decision.id)
    const kind = mapAdjudicationKind(item, decision)
    if (!SUPPORTED_SHARED_DOCS_DECISION_KINDS.includes(kind)) {
      throw fail('DECISION_LEGACY_INVALID', `${at} maps to unsupported shared-docs decision kind ${JSON.stringify(kind)}`)
    }
    const outcome = decision.action === 'accept' ? 'accepted' : decision.action === 'reject' ? 'rejected' : 'deferred'
    const newPage = item?.new_page === true || typeof decision.content_file === 'string'
    const targetFile = decision.target_file ?? item?.target_file
    const contentFile = decision.content_file
    const proposalId = decision.id
    const candidateId = contentFile ?? targetFile ?? decision.page
    const inputHash = decisionInputHash({
      format: LEGACY_FORMATS.sharedDocsAdjudication,
      group,
      mode: parsed.mode,
      proposals_sha256: decision.proposals_sha256,
      id: decision.id,
      page: decision.page,
      kind: item?.kind ?? decision.kind,
      target_file: targetFile ?? null,
      content_file: contentFile ?? null,
      new_page: newPage,
      channel: decision.channel ?? item?.channel ?? null,
      base_pin: decision.base_pin ?? null,
      head_pin: decision.head_pin ?? null,
    })
    const dedupeKey = `${decision.comment_id}\u0000${inputHash}\u0000${decision.action}`
    if (seenDecisions.has(dedupeKey)) continue
    seenDecisions.add(dedupeKey)
    const details = {
      kind,
      action: decision.action,
      page: decision.page,
      ...(isPlainObject(item?.metadata_draft) ? {metadata: canonicalValue(item.metadata_draft)} : {}),
      ...(item?.kind !== undefined ? {proposal_kind: item.kind} : {}),
      ...(targetFile !== undefined ? {target_file: targetFile} : {}),
      ...(contentFile !== undefined ? {file: contentFile} : {}),
      ...(decision.channel !== undefined ? {channel: decision.channel} : item?.channel !== undefined ? {channel: item.channel} : {}),
      ...(newPage ? {new_page: true} : {}),
      ...(decision.reason !== undefined ? {adjudication_reason: decision.reason} : {}),
      legacy: {
        format: LEGACY_FORMATS.sharedDocsAdjudication,
        path: legacyPath,
        mode: parsed.mode,
        comment_id: decision.comment_id,
        proposals_sha256: decision.proposals_sha256,
        pr_head: decision.pr_head,
        base_pin: decision.base_pin,
        head_pin: decision.head_pin,
      },
    }
    records.push(createRecord({
      lane: `shared-docs/${group}`,
      scope: group,
      stage: kind,
      proposalId,
      candidateId,
      inputHash,
      actor: {type: 'human', id: `adjudication:${decision.comment_id}`},
      outcome,
      reason: typeof decision.reason === 'string' && decision.reason.trim() ? decision.reason.trim() : `adjudication ${decision.action}`,
      decidedAt: toIsoDateTime(decision.decided_at, `${at}.decided_at`),
      evidence: legacyEvidence(LEGACY_FORMATS.sharedDocsAdjudication, legacyPath, {note: decision.comment_id}),
      details,
    }))
  }
  return records
}

function normalizeRestLedger({text, legacyPath = 'ledger.json'}) {
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch (error) {
    throw fail('DECISION_LEGACY_INVALID', `${legacyPath} is not valid JSON: ${error.message}`)
  }
  if (!isPlainObject(parsed) || parsed.schemaVersion !== '1.0' || !Array.isArray(parsed.entries)) {
    throw fail('DECISION_LEGACY_INVALID', `${legacyPath} must be a schemaVersion 1.0 REST ledger with entries[]`)
  }
  const outcomes = {adopted: 'accepted', rejected: 'rejected', deferred: 'deferred', external: 'needs_human'}
  const records = []
  for (const [index, entry] of parsed.entries.entries()) {
    const at = `${legacyPath}: entries[${index}]`
    if (!isPlainObject(entry)) throw fail('DECISION_LEGACY_INVALID', `${at} must be an object`)
    for (const field of ['opKey', 'source', 'firstSeenPin', 'firstSeenAt', 'classification', 'reason', 'owner', 'decidedAt']) {
      if (typeof entry[field] !== 'string' || !entry[field].trim()) {
        throw fail('DECISION_LEGACY_INVALID', `${at}.${field} must be a nonempty string`)
      }
    }
    const outcome = outcomes[entry.classification]
    if (!outcome) throw fail('DECISION_LEGACY_INVALID', `${at}.classification must be adopted, rejected, deferred or external`)
    const proposalId = `rest-ledger:${entry.source}:${entry.opKey}`
    const inputHash = decisionInputHash({
      format: LEGACY_FORMATS.restLedger,
      source: entry.source,
      opKey: entry.opKey,
      firstSeenPin: entry.firstSeenPin,
      firstSeenAt: entry.firstSeenAt,
      fragment: entry.fragment ?? null,
    })
    records.push(createRecord({
      lane: 'rest',
      scope: entry.source,
      stage: 'rest_ledger',
      proposalId,
      candidateId: entry.opKey,
      inputHash,
      actor: {type: 'human', id: entry.owner},
      outcome,
      reason: entry.reason,
      decidedAt: toIsoDateTime(entry.decidedAt, `${at}.decidedAt`),
      evidence: legacyEvidence(LEGACY_FORMATS.restLedger, legacyPath, {note: entry.firstSeenPin}),
      details: {
        kind: 'rest_ledger',
        classification: entry.classification,
        opKey: entry.opKey,
        source: entry.source,
        ...(entry.fragment !== undefined ? {fragment: entry.fragment} : {}),
        legacy: {format: LEGACY_FORMATS.restLedger, path: legacyPath, firstSeenPin: entry.firstSeenPin, firstSeenAt: entry.firstSeenAt},
      },
    }))
  }
  return records
}

function normalizeRestAdjudications({text, legacyPath = 'adjudications.json'}) {
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch (error) {
    throw fail('DECISION_LEGACY_INVALID', `${legacyPath} is not valid JSON: ${error.message}`)
  }
  if (!isPlainObject(parsed) || parsed.schemaVersion !== 1 || !Array.isArray(parsed.adjudications)) {
    throw fail('DECISION_LEGACY_INVALID', `${legacyPath} must be a schemaVersion 1 REST adjudications file with adjudications[]`)
  }
  const records = []
  for (const [index, entry] of parsed.adjudications.entries()) {
    const at = `${legacyPath}: adjudications[${index}]`
    if (!isPlainObject(entry)) throw fail('DECISION_LEGACY_INVALID', `${at} must be an object`)
    for (const field of ['source', 'opKey', 'scope', 'fieldPath', 'decision', 'decidedAt', 'decidedBy']) {
      if (typeof entry[field] !== 'string' || !entry[field].trim()) {
        throw fail('DECISION_LEGACY_INVALID', `${at}.${field} must be a nonempty string`)
      }
    }
    if (!Array.isArray(entry.facts) || entry.facts.length === 0 || entry.facts.some(fact => typeof fact !== 'string')) {
      throw fail('DECISION_LEGACY_INVALID', `${at}.facts must be a nonempty string array`)
    }
    if (!isPlainObject(entry.evidence)) throw fail('DECISION_LEGACY_INVALID', `${at}.evidence must be an object`)
    const proposalId = `rest-adjudication:${entry.source}:${entry.opKey}:${entry.scope}:${entry.fieldPath}`
    const candidateId = entry.responseStatus === undefined ? entry.fieldPath : `${entry.fieldPath}#${entry.responseStatus}`
    const inputHash = decisionInputHash({
      format: LEGACY_FORMATS.restAdjudications,
      source: entry.source,
      opKey: entry.opKey,
      scope: entry.scope,
      fieldPath: entry.fieldPath,
      branch: entry.branch ?? null,
      responseStatus: entry.responseStatus ?? null,
    })
    records.push(createRecord({
      lane: 'rest',
      scope: entry.source,
      stage: 'rest_adjudication',
      proposalId,
      candidateId,
      inputHash,
      actor: {type: 'human', id: entry.decidedBy},
      outcome: 'accepted',
      reason: entry.facts.join('; '),
      decidedAt: toIsoDateTime(entry.decidedAt, `${at}.decidedAt`),
      evidence: legacyEvidence(LEGACY_FORMATS.restAdjudications, legacyPath, {
        note: entry.evidence.pr !== undefined ? `pr#${entry.evidence.pr}` : entry.evidence.upstreamIssue ?? 'adjudication',
      }),
      details: {
        kind: 'rest_adjudication',
        decision: entry.decision,
        source: entry.source,
        opKey: entry.opKey,
        scope: entry.scope,
        fieldPath: entry.fieldPath,
        ...(entry.branch !== undefined ? {branch: entry.branch} : {}),
        ...(entry.responseStatus !== undefined ? {responseStatus: entry.responseStatus} : {}),
        facts: entry.facts,
        ...(entry.specLiterals !== undefined ? {specLiterals: entry.specLiterals} : {}),
        evidence: entry.evidence,
        decidedBy: entry.decidedBy,
        legacy: {format: LEGACY_FORMATS.restAdjudications, path: legacyPath},
      },
    }))
  }
  return records
}

function normalizeCliLedger({text, legacyPath = 'ledger.json'}) {
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch (error) {
    throw fail('DECISION_LEGACY_INVALID', `${legacyPath} is not valid JSON: ${error.message}`)
  }
  if (!isPlainObject(parsed) || parsed.schemaVersion !== '1.0' || !Array.isArray(parsed.entries)) {
    throw fail('DECISION_LEGACY_INVALID', `${legacyPath} must be a schemaVersion 1.0 CLI ledger with entries[]`)
  }
  const records = []
  for (const [index, entry] of parsed.entries.entries()) {
    const at = `${legacyPath}: entries[${index}]`
    if (!isPlainObject(entry)) throw fail('DECISION_LEGACY_INVALID', `${at} must be an object`)
    for (const field of ['id', 'command', 'decision', 'reason', 'date']) {
      if (typeof entry[field] !== 'string' || !entry[field].trim()) {
        throw fail('DECISION_LEGACY_INVALID', `${at}.${field} must be a nonempty string`)
      }
    }
    const outcome = entry.decision === 'adopted'
      ? 'accepted'
      : entry.decision === 'rejected' ? 'rejected' : entry.decision === 'deferred' ? 'deferred' : undefined
    if (!outcome) throw fail('DECISION_LEGACY_INVALID', `${at}.decision must be adopted, rejected or deferred`)
    const proposalId = `cli-ledger:${entry.id}`
    const inputHash = decisionInputHash({
      format: LEGACY_FORMATS.cliLedger,
      id: entry.id,
      command: entry.command,
      since: entry.since ?? null,
    })
    records.push(createRecord({
      lane: 'cli',
      scope: 'cli',
      stage: 'cli_ledger',
      proposalId,
      candidateId: entry.command,
      inputHash,
      actor: {type: 'human', id: 'cli-upstream-ledger'},
      outcome,
      reason: entry.reason,
      decidedAt: toIsoDateTime(entry.date, `${at}.date`),
      evidence: legacyEvidence(LEGACY_FORMATS.cliLedger, legacyPath),
      details: {
        kind: 'cli_ledger',
        decision: entry.decision,
        id: entry.id,
        command: entry.command,
        ...(entry.since !== undefined ? {since: entry.since} : {}),
        ...(entry.evidence !== undefined ? {evidence: entry.evidence} : {}),
        legacy: {format: LEGACY_FORMATS.cliLedger, path: legacyPath},
      },
    }))
  }
  return records
}

function deriveSharedDocsGroupFromPath(filePath) {
  const parts = filePath.split(/[\\/]/)
  const index = parts.lastIndexOf('shared-docs')
  if (index < 0 || index + 1 >= parts.length) return undefined
  return parts[index + 1]
}

function inferLegacyFormat(filePath, {lane, scope, format, group} = {}) {
  if (format) {
    if (!Object.values(LEGACY_FORMATS).includes(format)) {
      throw fail('DECISION_LEGACY_FORMAT_UNKNOWN', `unknown legacy format: ${format}`)
    }
    return format
  }
  const base = path.basename(filePath)
  if (base === 'cloud-proposals-adjudication.json' || base === 'cloud-pages-adjudication.json') {
    return LEGACY_FORMATS.sharedDocsAdjudication
  }
  if (base === 'adjudications.json' || base === 'adjudications.jsonl') return LEGACY_FORMATS.restAdjudications
  if (base === 'ledger.json') {
    if (filePath.split(/[\\/]/).includes('shared-docs') || group) return LEGACY_FORMATS.sharedDocsLedger
    if (lane === 'rest' || filePath.split(/[\\/]/).includes('rest')) return LEGACY_FORMATS.restLedger
    if (lane === 'cli' || filePath.split(/[\\/]/).includes('cli')) return LEGACY_FORMATS.cliLedger
    if (scope?.startsWith?.('shared-docs')) return LEGACY_FORMATS.sharedDocsLedger
  }
  // Shared-docs group directory carrying a bespoke ledger filename.
  if (deriveSharedDocsGroupFromPath(filePath)) return LEGACY_FORMATS.sharedDocsLedger
  throw fail('DECISION_LEGACY_FORMAT_UNKNOWN', `cannot infer legacy format for ${filePath}`)
}

/** Normalize one legacy file's bytes into canonical decision records. */
function normalizeLegacyText({
  text,
  filePath = 'legacy.json',
  displayPath,
  format,
  lane,
  scope,
  group,
}) {
  const resolvedFormat = inferLegacyFormat(filePath, {lane, scope, format, group})
  let resolvedGroup = group
  let legacyLabel = displayPath ?? filePath
  if (resolvedFormat === LEGACY_FORMATS.sharedDocsLedger || resolvedFormat === LEGACY_FORMATS.sharedDocsAdjudication) {
    resolvedGroup = group ?? deriveSharedDocsGroupFromPath(filePath)
    if (!resolvedGroup) {
      throw fail('DECISION_LEGACY_INVALID', `cannot derive shared-docs group from ${filePath}; pass group explicitly`)
    }
    // Canonical record details/evidence carry a stable repository-style reference, never the
    // caller's absolute checkout path, so the migrated store is byte-identical across clones.
    legacyLabel = `shared-docs/${resolvedGroup}/${path.basename(filePath)}`
  }
  let records
  if (resolvedFormat === LEGACY_FORMATS.sharedDocsLedger) {
    records = normalizeSharedDocsLedger({text, legacyPath: legacyLabel, group: resolvedGroup})
  } else if (resolvedFormat === LEGACY_FORMATS.sharedDocsAdjudication) {
    const mode = path.basename(filePath) === 'cloud-pages-adjudication.json'
      ? 'cloud-pages'
      : path.basename(filePath) === 'cloud-proposals-adjudication.json' ? 'shared-page' : undefined
    records = normalizeSharedDocsAdjudication({text, legacyPath: legacyLabel, group: resolvedGroup, mode})
  } else if (resolvedFormat === LEGACY_FORMATS.restLedger) {
    records = normalizeRestLedger({text, legacyPath: legacyLabel})
  } else if (resolvedFormat === LEGACY_FORMATS.restAdjudications) {
    records = normalizeRestAdjudications({text, legacyPath: legacyLabel})
  } else if (resolvedFormat === LEGACY_FORMATS.cliLedger) {
    records = normalizeCliLedger({text, legacyPath: legacyLabel})
  } else {
    throw fail('DECISION_LEGACY_FORMAT_UNKNOWN', `unsupported legacy format: ${resolvedFormat}`)
  }
  return {format: resolvedFormat, group: resolvedGroup, records}
}

/** Read-only dual-read adapter: merge the canonical store with legacy files. Canonical
 * records and legacy records are both validated; exact duplicates collapse; any conflict
 * for the same proposal revision fails closed. */
function readDecisions({
  storePath,
  legacyFiles = [],
  lane,
  scope,
  group,
}) {
  const canonical = storePath ? readDecisionStoreFile(storePath) : {exists: false, path: null, text: '', records: []}
  const legacyRecords = []
  const legacySummaries = []
  for (const file of legacyFiles) {
    if (typeof file === 'string') {
      const text = fs.readFileSync(file, 'utf8')
      const normalized = normalizeLegacyText({text, filePath: file, lane, scope, group})
      legacyRecords.push(...normalized.records)
      legacySummaries.push({path: file, format: normalized.format, records: normalized.records.length})
    } else {
      const text = file.text ?? fs.readFileSync(file.path, 'utf8')
      const normalized = normalizeLegacyText({text, filePath: file.path, displayPath: file.displayPath, format: file.format, lane, scope, group: file.group ?? group})
      legacyRecords.push(...normalized.records)
      legacySummaries.push({path: file.path, format: normalized.format, records: normalized.records.length})
    }
  }
  const records = normalizeDecisionRecords([...canonical.records, ...legacyRecords], {label: storePath ?? 'decisions.store'})
  return {
    store: {path: canonical.path, exists: canonical.exists, records: canonical.records.length},
    legacy: legacySummaries,
    records,
  }
}

function filterDecisions(records, {lane, scope, stage, kind, page, outcome} = {}) {
  return records.filter(record => {
    if (lane !== undefined && record.lane !== lane) return false
    if (scope !== undefined && record.scope !== scope) return false
    if (stage !== undefined && record.stage !== stage) return false
    if (outcome !== undefined && record.outcome !== outcome) return false
    if (kind !== undefined && record.details?.kind !== kind) return false
    if (page !== undefined) {
      const recordPage = record.details?.page ?? (record.candidateId.endsWith('.md') ? record.candidateId : undefined)
      if (recordPage !== page) return false
    }
    return true
  })
}

/** Latest decision per subject key, ordered deterministically by decidedAt then id. */
function latestDecisions(records, filters = {}) {
  const bySubject = new Map()
  for (const record of filterDecisions(records, filters)) {
    const key = decisionSubjectKey(record)
    const current = bySubject.get(key)
    if (!current || record.decidedAt > current.decidedAt || (record.decidedAt === current.decidedAt && compareStrings(record.id, current.id) > 0)) {
      bySubject.set(key, record)
    }
  }
  return [...bySubject.values()].sort((left, right) => compareStrings(left.id, right.id))
}

/** Query API shared by L1/L2: dual-read then optionally reduce to latest per subject. */
function queryDecisions(options = {}) {
  const view = readDecisions(options)
  const filtered = filterDecisions(view.records, options)
  const records = options.latest === true ? latestDecisions(filtered) : filtered
  return {...view, records}
}

function assertNotLegacyTarget(storePath, legacyFiles) {
  const target = path.resolve(storePath)
  for (const file of legacyFiles) {
    const legacyPath = path.resolve(typeof file === 'string' ? file : file.path)
    if (target === legacyPath) {
      throw fail('DECISION_STORE_LEGACY_WRITE_FORBIDDEN', `refusing to write the canonical store over legacy file ${legacyPath}`)
    }
  }
}

/** Deterministic one-time migration planner/writer. Legacy inputs are read-only; a rerun
 * with identical inputs is a no-op; conflicting records fail closed. */
function planDecisionMigration({
  lane,
  scope,
  group,
  storePath,
  legacyFiles = [],
  existingStoreText,
  createEmpty = false,
}) {
  if (storePath !== undefined) assertNotLegacyTarget(storePath, legacyFiles)
  const existingText = existingStoreText !== undefined
    ? existingStoreText
    : storePath && fs.existsSync(storePath) ? fs.readFileSync(storePath, 'utf8') : ''
  const existingRecords = parseDecisionStoreText(existingText, {label: storePath ?? 'decisions.store'})
  const legacyRecords = []
  const legacySummaries = []
  for (const file of legacyFiles) {
    const spec = typeof file === 'string' ? {path: file} : file
    const text = spec.text ?? fs.readFileSync(spec.path, 'utf8')
    const normalized = normalizeLegacyText({
      text,
      filePath: spec.path,
      displayPath: spec.displayPath,
      format: spec.format,
      lane,
      scope,
      group: spec.group ?? group,
    })
    legacyRecords.push(...normalized.records)
    legacySummaries.push({path: spec.path, format: normalized.format, records: normalized.records.length})
  }
  const combined = normalizeDecisionRecords([...existingRecords, ...legacyRecords], {label: storePath ?? 'decisions.store'})
  const ordered = [...combined].sort((left, right) => compareStrings(left.id, right.id) || compareStrings(left.decidedAt, right.decidedAt))
  const text = ordered.length > 0 ? serializeDecisionStoreRecords(ordered, {sort: false}) : ''
  const deduped = existingRecords.length + legacyRecords.length - combined.length
  const changed = text !== existingText
  return {
    schemaVersion: 1,
    lane: lane ?? null,
    scope: scope ?? null,
    group: group ?? null,
    store: storePath ?? null,
    existingRecords: existingRecords.length,
    legacy: legacySummaries,
    legacyRecords: legacyRecords.length,
    deduped,
    total: ordered.length,
    changed,
    createEmpty: createEmpty === true && ordered.length === 0 && !fs.existsSync(storePath ?? ''),
    text,
    records: ordered,
  }
}

function migrateDecisionStore(options = {}) {
  const plan = planDecisionMigration(options)
  if (options.write !== true) return {...plan, written: false}
  if (!options.storePath) throw fail('DECISION_STORE_PATH_REQUIRED', 'migration --write requires storePath')
  assertNotLegacyTarget(options.storePath, options.legacyFiles ?? [])
  if (!plan.changed) {
    if (fs.existsSync(options.storePath)) return {...plan, written: false}
    // An empty store is only materialized on explicit request; a group with no legacy
    // decisions does not grow a zero-byte file as a side effect of a migration pass.
    if (!plan.createEmpty) return {...plan, written: false}
  }
  writeFileAtomic(options.storePath, plan.text)
  return {...plan, written: true}
}

module.exports = {
  DECISION_ACTOR_TYPES,
  DECISION_OUTCOMES,
  DECISION_SCHEMA_VERSION,
  DECISION_STORE_FILENAME,
  EXTRA_SHARED_DOCS_DECISION_KINDS,
  LEGACY_FORMATS,
  SHARED_DOCS_APPLIER_KINDS,
  SUPPORTED_SHARED_DOCS_DECISION_KINDS,
  appendDecisionRecord,
  canonicalDecisionRecord,
  createDecisionRecord: createRecord,
  createSharedDocsDecisionRecord,
  decisionIdentityKey,
  decisionInputHash,
  decisionSubjectKey,
  deterministicDecisionId,
  filterDecisions,
  inferLegacyFormat,
  latestDecisions,
  migrateDecisionStore,
  normalizeCliLedger,
  normalizeDecisionRecords,
  normalizeLegacyText,
  normalizeRestAdjudications,
  normalizeRestLedger,
  normalizeSharedDocsAdjudication,
  normalizeSharedDocsLedger,
  parseDecisionStoreText,
  planDecisionMigration,
  queryDecisions,
  readDecisionStoreFile,
  readDecisions,
  serializeDecisionStoreRecords,
  stableStringify,
  writeDecisionStoreFile,
}
