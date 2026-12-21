'use strict'

// Cloud-sdk long-term decision store adapter (US-11 / PR-11, D3 + D4).
//
// D3 separates the canonical repository decision result from short-term run
// artifacts:
//   - long-term result: `meta/upstream/decisions.jsonl`, one normalized
//     `agent-decision-store.schema.json` JSONL line per candidate outcome
//     (candidate/proposal id, input hash, actor, outcome, scope, reason and
//     evidence). This file travels with the reviewed refresh PR.
//   - short-term evidence: `agent-candidates.json`, `agent-report.json`,
//     `agent-decisions.jsonl`, `*.proposals.json` and raw transcripts remain
//     run artifacts and are never committed; `--agent-decisions` replays an
//     artifact, never this store.
//
// The repository store does not exist in a shared `common/upstream/decision
// store` module yet (US-06). This narrow adapter uses the normalized D3
// schema/validators from `production-schemas.js` (same record shape and
// append-only serialization) so it can swap to the shared reader/writer once
// US-06 lands without changing the cloud-sdk file format.

const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

const {
    createDecisionStoreRecord,
    parseDecisionStoreJsonl,
    serializeDecisionStoreJsonl,
} = require('../../common/upstream/production-schemas')

const LANE = 'cloud-sdk'
const DEFAULT_SCOPE = 'zilliz-sdk'
const STAGE = 'describe-triage'
const STORE_RELATIVE = path.join('upstream', 'decisions.jsonl')

function fail(code, message) {
    const error = new Error(`${code}: ${message}`)
    error.code = code
    throw error
}

function nonEmptyString(value) {
    return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

function sha256Hex(text) {
    return crypto.createHash('sha256').update(text).digest('hex')
}

function decisionStorePath(metaDir) {
    if (!nonEmptyString(metaDir)) fail('CLOUD_SDK_DECISION_STORE_META_REQUIRED', 'metaDir is required')
    return path.join(metaDir, STORE_RELATIVE)
}

/** Read and validate the committed/staged canonical store. A missing file is
 * the empty store; malformed lines fail closed (never silently overwritten). */
function readDecisionStore(metaDir) {
    const file = decisionStorePath(metaDir)
    if (!fs.existsSync(file)) return {path: file, exists: false, records: []}
    const text = fs.readFileSync(file, 'utf8')
    let records
    try {
        records = parseDecisionStoreJsonl(text, {label: file})
    } catch (error) {
        fail('CLOUD_SDK_DECISION_STORE_INVALID', `${file}: ${error.message}`)
    }
    return {path: file, exists: true, records}
}

function writeTextAtomic(filePath, content) {
    const directory = path.dirname(filePath)
    fs.mkdirSync(directory, {recursive: true})
    const temp = path.join(directory, `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`)
    try {
        fs.writeFileSync(temp, content)
        fs.renameSync(temp, filePath)
    } catch (error) {
        try {
            fs.rmSync(temp, {force: true})
        } catch {
            // Best-effort temp cleanup; the target was never replaced.
        }
        throw error
    }
}

function normalizeEvidence(decisionEvidence, candidate) {
    const entries = []
    for (const entry of decisionEvidence ?? []) {
        if (!entry || typeof entry !== 'object' || typeof entry.source !== 'string' || entry.source.length === 0) continue
        entries.push({source: entry.source, ...(typeof entry.ref === 'string' && entry.ref.length > 0 ? {ref: entry.ref} : {})})
    }
    if (entries.length === 0) entries.push({source: 'candidate-record', ref: candidate.id})
    return entries
}

/** Map one agent-stage report + candidate table to long-term D3 outcome
 * records. Outcomes: applied (written in apply mode), accepted (validated but
 * not written: proposals mode or unchanged), rejected (skip triage),
 * needs_human (triage/thin evidence/low confidence/omitted), deferred
 * (degraded, over-cap pending, or report-only summary proposal). */
function buildDecisionRecords({
    report,
    candidates,
    lane = LANE,
    scope = DEFAULT_SCOPE,
    stage = STAGE,
    decidedAt = new Date().toISOString(),
} = {}) {
    if (!report || typeof report !== 'object') fail('CLOUD_SDK_DECISION_REPORT_REQUIRED', 'agent report is required')
    if (!candidates || !Array.isArray(candidates.records)) fail('CLOUD_SDK_DECISION_CANDIDATES_REQUIRED', 'candidate table is required')
    const byId = list => new Map((list ?? []).map(entry => [entry.id, entry]))
    const adopted = byId(report.adopted)
    const accepted = byId(report.accepted)
    const proposals = byId(report.proposals)
    const needsHuman = byId(report.needsHuman)
    const degraded = byId(report.degraded)
    const skipped = byId(report.skipped)
    const pending = byId(report.pending)
    const actor = {type: 'agent', id: report.model ?? 'cloud-sdk-narrative-agent'}
    const records = []

    for (const candidate of candidates.records) {
        const id = candidate.id
        const acceptedDecision = accepted.get(id) ?? null
        const proposal = proposals.get(id) ?? null
        let outcome
        let reason
        let evidenceSource = acceptedDecision?.evidence
        if (adopted.has(id)) {
            outcome = 'applied'
            reason = adopted.get(id).reason ?? acceptedDecision?.reason ?? 'applied to new node'
            evidenceSource = adopted.get(id).evidenceRefs
                ?? acceptedDecision?.evidence
                ?? adopted.get(id).evidence?.map(source => ({source}))
        } else if (candidate.kind === 'summary-proposal' && (proposal || acceptedDecision)) {
            outcome = 'deferred'
            reason = `proposal-only: ${proposal?.reason ?? acceptedDecision?.reason ?? 'preserved summary rewording proposed'}`
        } else if (acceptedDecision) {
            outcome = 'accepted'
            reason = acceptedDecision.reason ?? (report.mode === 'proposals' ? 'proposals-mode' : 'unchanged')
        } else if (needsHuman.has(id)) {
            outcome = 'needs_human'
            const entry = needsHuman.get(id)
            reason = entry.triageTag ? `${entry.triageTag}: ${entry.reason}` : entry.reason
        } else if (degraded.has(id)) {
            outcome = 'deferred'
            reason = `degraded: ${degraded.get(id).reason}`
        } else if (skipped.has(id)) {
            outcome = 'rejected'
            reason = skipped.get(id).reason ?? 'skipped-by-triage'
        } else if (pending.has(id)) {
            outcome = 'deferred'
            const entry = pending.get(id)
            reason = entry.detail ? `${entry.reason}: ${entry.detail}` : (entry.reason ?? 'pending-over-cap')
        } else {
            outcome = 'deferred'
            reason = 'unrecorded-by-agent-stage'
        }
        const inputHash = sha256Hex(JSON.stringify(candidate))
        records.push(createDecisionStoreRecord({
            id: `${stage}:${id}:${outcome}:${inputHash.slice(0, 16)}`,
            lane,
            scope: nonEmptyString(scope) ?? DEFAULT_SCOPE,
            stage,
            proposalId: id,
            candidateId: id,
            inputHash,
            actor,
            outcome,
            reason,
            decidedAt,
            ...(outcome === 'applied' ? {appliedAt: decidedAt} : {}),
            evidence: normalizeEvidence(evidenceSource, candidate),
        }))
    }
    return records
}

/** Append-only merge by deterministic record id: existing canonical rows are
 * never rewritten or dropped, and a rerun of the same input/outcome is a
 * no-op. Returns the merged store plus the newly appended records. */
function mergeDecisionStore(existingRecords, newRecords) {
    const seen = new Set(existingRecords.map(record => record.id))
    const appended = []
    for (const record of newRecords) {
        if (seen.has(record.id)) continue
        seen.add(record.id)
        appended.push(record)
    }
    return {records: [...existingRecords, ...appended], appended}
}

/** Persist this stage's final decisions into the staged meta tree
 * (`<stagedMeta>/upstream/decisions.jsonl`), seeded from the committed store so
 * existing long-term results survive. `installMetaTree` copies the staged
 * store into the committed meta tree only when the refresh installs. */
function persistCloudSdkDecisionResults({
    committedMeta,
    stagedMeta,
    report,
    candidates,
    scope = DEFAULT_SCOPE,
    decidedAt = new Date().toISOString(),
    lane = LANE,
    stage = STAGE,
} = {}) {
    if (!nonEmptyString(stagedMeta)) fail('CLOUD_SDK_DECISION_STORE_STAGED_REQUIRED', 'stagedMeta is required')
    const existing = committedMeta ? readDecisionStore(committedMeta) : {path: null, records: []}
    const nextRecords = buildDecisionRecords({report, candidates, lane, scope, stage, decidedAt})
    const merged = mergeDecisionStore(existing.records, nextRecords)
    const stagedFile = decisionStorePath(stagedMeta)
    writeTextAtomic(stagedFile, serializeDecisionStoreJsonl(merged.records))
    return {
        path: stagedFile,
        relativePath: STORE_RELATIVE,
        existing: existing.records.length,
        appended: merged.appended.length,
        total: merged.records.length,
        records: merged.appended,
    }
}

module.exports = {
    DEFAULT_SCOPE,
    LANE,
    STAGE,
    STORE_RELATIVE,
    buildDecisionRecords,
    decisionStorePath,
    mergeDecisionStore,
    persistCloudSdkDecisionResults,
    readDecisionStore,
    sha256Hex,
}
