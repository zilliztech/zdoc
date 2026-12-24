'use strict'

// Cloud-sdk long-term decision store adapter (US-11 / PR-11, D3 + D4; refactored
// onto the shared US-06 decision store).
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
// Storage mechanics live in the shared `common/upstream/decision-store.js`
// reader/writer/schema (US-06): canonical record creation/validation, atomic
// JSONL read/write, exact-duplicate de-duplication and conflicting-decision
// fail-closed checks. This module stays a narrow lane adapter because only it
// knows how to map the cloud-sdk describe+triage report outcomes (`applied`,
// `accepted`, `proposal-only` deferred, triage skip, degraded, over-cap
// pending) and candidate records into those normalized decision records, and
// how to stage the merged store inside the refresh meta tree so `installMetaTree`
// can land it before the lock.

const fs = require('node:fs')
const path = require('node:path')

const {
    DECISION_STORE_FILENAME,
    createDecisionRecord,
    decisionInputHash,
    normalizeDecisionRecords,
    readDecisionStoreFile,
    writeDecisionStoreFile,
} = require('../../common/upstream/decision-store')

const LANE = 'cloud-sdk'
const DEFAULT_SCOPE = 'zilliz-sdk'
const STAGE = 'describe-triage'
const ENGLISH_POLISH_STAGE = 'english-polish'
const STORE_RELATIVE = path.join('upstream', DECISION_STORE_FILENAME)

function fail(code, message) {
    const error = new Error(`${code}: ${message}`)
    error.code = code
    throw error
}

function nonEmptyString(value) {
    return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

function decisionStorePath(metaDir) {
    if (!nonEmptyString(metaDir)) fail('CLOUD_SDK_DECISION_STORE_META_REQUIRED', 'metaDir is required')
    return path.join(metaDir, STORE_RELATIVE)
}

/** Read and validate the committed/staged canonical store through the shared
 * reader. A missing file is the empty store; malformed/conflicting lines fail
 * closed (never silently overwritten) under the lane's error code. */
function readDecisionStore(metaDir) {
    const file = decisionStorePath(metaDir)
    let view
    try {
        view = readDecisionStoreFile(file, {label: file})
    } catch (error) {
        fail('CLOUD_SDK_DECISION_STORE_INVALID', `${file}: ${error.message}`)
    }
    return {path: view.path, exists: view.exists, records: view.records}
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
        const inputHash = decisionInputHash(candidate)
        records.push(createDecisionRecord({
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

/** Append-only merge through the shared normalizer: existing canonical rows
 * are never rewritten or dropped, exact duplicates collapse, and a conflicting
 * decision for the same candidate input revision fails closed. */
function mergeDecisionStore(existingRecords, newRecords) {
    const existing = normalizeDecisionRecords(existingRecords, {label: 'cloud-sdk decisions.store existing'})
    const incoming = normalizeDecisionRecords(newRecords, {label: 'cloud-sdk decisions.store new'})
    const combined = normalizeDecisionRecords([...existing, ...incoming], {label: 'cloud-sdk decisions.store'})
    const existingIds = new Set(existing.map(record => record.id))
    const appended = combined.filter(record => !existingIds.has(record.id))
    return {records: combined, appended}
}

/** Persist this stage's final decisions into the staged meta tree
 * (`<stagedMeta>/upstream/decisions.jsonl`), seeded from the committed store so
 * existing long-term results survive, using the shared atomic store writer.
 * `installMetaTree` copies the staged store into the committed meta tree only
 * when the refresh installs. */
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
    const written = writeDecisionStoreFile(stagedFile, merged.records, {sort: false})
    return {
        path: stagedFile,
        relativePath: STORE_RELATIVE,
        existing: existing.records.length,
        appended: merged.appended.length,
        total: merged.records.length,
        written: written.written,
        records: merged.appended,
    }
}

/** Map one shared-runtime English polish report + deterministic candidate
 * table to long-term D3 outcome records. Only final outcomes are recorded
 * (applied/accepted/rejected/deferred); raw proposal text and transcripts stay
 * in the short-term proposal overlay and run artifacts. */
function buildEnglishPolishDecisionRecords({
    report,
    candidates,
    lane = LANE,
    scope = DEFAULT_SCOPE,
    stage = ENGLISH_POLISH_STAGE,
    decidedAt = new Date().toISOString(),
} = {}) {
    if (!report || typeof report !== 'object') fail('CLOUD_SDK_DECISION_REPORT_REQUIRED', 'agent report is required')
    const recordsList = Array.isArray(candidates) ? candidates : candidates?.candidates ?? candidates?.records
    if (!Array.isArray(recordsList)) fail('CLOUD_SDK_DECISION_CANDIDATES_REQUIRED', 'candidate table is required')
    const applied = new Set((report.results?.applied ?? []).map(entry => entry?.id).filter(Boolean))
    const accepted = new Map((report.results?.accepted ?? []).map(entry => [entry.id, entry.decision ?? {}]))
    const rejected = new Map((report.results?.rejected ?? []).map(entry => [entry.id, entry.reason]).filter(([id]) => typeof id === 'string'))
    const pending = new Map((report.results?.pending ?? []).map(entry => [entry.id, entry]))
    const actor = {type: 'agent', id: report.model ?? 'cloud-sdk-english-polish-agent'}
    const records = []
    for (const candidate of recordsList) {
        if (!candidate || typeof candidate.id !== 'string' || typeof candidate.inputHash !== 'string') {
            fail('CLOUD_SDK_DECISION_CANDIDATE_INVALID', 'each candidate needs id and inputHash')
        }
        const id = candidate.id
        const decision = accepted.get(id) ?? null
        let outcome
        let reason
        if (applied.has(id)) {
            outcome = 'applied'
            reason = nonEmptyString(decision?.reason) ?? 'staged proposal written with provenance agent_proposed'
        } else if (accepted.has(id)) {
            outcome = 'accepted'
            reason = nonEmptyString(decision?.reason) ?? (report.mode === 'proposals' ? 'proposals-mode' : 'validated-proposal')
        } else if (rejected.has(id)) {
            outcome = 'rejected'
            reason = nonEmptyString(rejected.get(id)) ?? 'validation-failed'
        } else if (pending.has(id)) {
            outcome = 'deferred'
            const entry = pending.get(id)
            reason = entry.detail ? `${entry.reason}: ${entry.detail}` : (entry.reason ?? 'pending')
        } else {
            outcome = 'deferred'
            reason = 'unrecorded-by-agent-stage'
        }
        const inputHash = decisionInputHash(candidate)
        const evidenceSource = decision?.evidence?.length > 0
            ? decision.evidence
            : [{source: 'candidate-record', ref: id}]
        records.push(createDecisionRecord({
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
            evidence: normalizeEvidence(evidenceSource, {id}),
            details: {
                kind: 'english_polish',
                field: candidate.kind,
                identity: candidate.identity,
                slug: candidate.slug,
                ...(candidate.param ? {param: candidate.param} : {}),
                proposalOverlay: 'i18n/en.proposals.json',
                provenance: 'agent_proposed',
            },
        }))
    }
    return records
}

/** Persist the English polish stage's final decisions into the staged meta
 * tree's canonical store. The base is the staged store when it already carries
 * records (for example the describe+triage stage ran in the same refresh),
 * otherwise the committed store. Existing records are never rewritten. */
function persistEnglishPolishDecisionResults({
    committedMeta,
    stagedMeta,
    report,
    candidates,
    scope = DEFAULT_SCOPE,
    decidedAt = new Date().toISOString(),
    lane = LANE,
    stage = ENGLISH_POLISH_STAGE,
} = {}) {
    if (!nonEmptyString(stagedMeta)) fail('CLOUD_SDK_DECISION_STORE_STAGED_REQUIRED', 'stagedMeta is required')
    const staged = readDecisionStore(stagedMeta)
    const committed = committedMeta ? readDecisionStore(committedMeta) : {records: []}
    const base = staged.exists && staged.records.length > 0 ? staged.records : committed.records
    const nextRecords = buildEnglishPolishDecisionRecords({report, candidates, lane, scope, stage, decidedAt})
    // A retry is a new proposal for the same candidate revision. Keep the
    // original input hash and audit trail. Never supersede a successful result.
    const key = row => JSON.stringify([row.lane, row.scope, row.stage, row.candidateId, row.inputHash])
    const latest = new Map(base.map(row => [key(row), row]))
    const attempts = []
    for (const row of nextRecords) {
        const prior = latest.get(key(row))
        if (!prior) {
            attempts.push(row)
            continue
        }
        if (prior.outcome !== 'deferred' && prior.outcome !== 'rejected') {
            attempts.push(prior.details?.retryOf ? createDecisionRecord({
                ...row, id: undefined, proposalId: prior.proposalId,
                details: {...row.details, retryOf: prior.details.retryOf},
            }) : row)
            continue
        }
        if (row.outcome === 'deferred' || (row.outcome === prior.outcome && row.reason === prior.reason)) continue
        const proposalId = row.candidateId + ':retry:' + decisionInputHash(prior.id).slice(0, 16)
        attempts.push(createDecisionRecord({
            ...row, id: undefined, proposalId,
            details: {...row.details, retryOf: prior.id},
        }))
    }
    const merged = mergeDecisionStore(base, attempts)
    const stagedFile = decisionStorePath(stagedMeta)
    const written = writeDecisionStoreFile(stagedFile, merged.records, {sort: false})
    return {
        path: stagedFile,
        relativePath: STORE_RELATIVE,
        existing: base.length,
        appended: merged.appended.length,
        total: merged.records.length,
        written: written.written,
        records: merged.appended,
    }
}

module.exports = {
    DEFAULT_SCOPE,
    ENGLISH_POLISH_STAGE,
    LANE,
    STAGE,
    STORE_RELATIVE,
    buildDecisionRecords,
    buildEnglishPolishDecisionRecords,
    decisionStorePath,
    mergeDecisionStore,
    persistCloudSdkDecisionResults,
    persistEnglishPolishDecisionResults,
    readDecisionStore,
}
