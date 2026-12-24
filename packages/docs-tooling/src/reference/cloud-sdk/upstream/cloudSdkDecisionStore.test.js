'use strict'

// Long-term cloud-sdk decision store adapter tests (US-11 / PR-11, D3 + D4).
// Pure unit tests: temp directories only, no network, no paid calls.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
    STORE_RELATIVE,
    buildDecisionRecords,
    decisionStorePath,
    mergeDecisionStore,
    persistCloudSdkDecisionResults,
    persistEnglishPolishDecisionResults,
    readDecisionStore,
} = require('./cloudSdkDecisionStore')
const {
    parseDecisionStoreJsonl,
    serializeDecisionStoreJsonl,
    validateDecisionStoreRecord,
} = require('../../common/upstream/production-schemas')

const DECIDED_AT = '2026-12-21T00:00:00.000Z'

const candidates = {
    records: [
        {id: 'hub:widgets', kind: 'hub', mount: 'widgets', summary: 'Widgets client.', evidence: {docstring: 'Widgets client.'}},
        {id: 'method:widgets#create_widget', kind: 'method', mount: 'widgets', name: 'create_widget', evidence: {docstring: 'Create a widget.'}},
        {id: 'param:acl#list_acl_groups.q_filter', kind: 'param', mount: 'acl', method: 'list_acl_groups', name: 'q_filter', evidence: {}},
        {id: 'summary-proposal:method:acl#list_acl_groups', kind: 'summary-proposal', mount: 'acl', method: 'list_acl_groups', evidence: {}},
        {id: 'method:alerts#create_alert_rule', kind: 'method', mount: 'alerts', name: 'create_alert_rule', evidence: {}},
        {id: 'method:models#list_models', kind: 'method', mount: 'models', name: 'list_models', evidence: {}},
        {id: 'method:clusters#iter_clusters', kind: 'method', mount: 'clusters', name: 'iter_clusters', evidence: {}},
    ],
}

function reportFixture(overrides = {}) {
    return {
        mode: 'apply',
        model: 'fake-model',
        status: 'apply',
        adopted: [
            {id: 'hub:widgets', confidence: 0.9, evidence: ['docstring'], evidenceRefs: [{source: 'docstring', ref: 'docstring'}], reason: 'grounded'},
        ],
        accepted: [
            {
                id: 'hub:widgets',
                verdict: 'document',
                reason: 'grounded',
                confidence: 0.9,
                evidence: [{source: 'docstring', ref: 'docstring'}],
            },
            {
                id: 'method:widgets#create_widget',
                verdict: 'document',
                reason: 'unchanged after validation',
                confidence: 0.8,
                evidence: [{source: 'docstring', ref: 'docstring'}],
            },
            {
                id: 'summary-proposal:method:acl#list_acl_groups',
                verdict: 'document',
                reason: 'adds reader facts',
                confidence: 0.7,
                evidence: [{source: 'docstring', ref: 'docstring'}],
            },
        ],
        proposals: [
            {id: 'summary-proposal:method:acl#list_acl_groups', proposal: 'P', reason: 'adds reader facts', current: 'C'},
        ],
        needsHuman: [
            {id: 'method:alerts#create_alert_rule', triageTag: 'thin-evidence', reason: 'no anchor'},
        ],
        degraded: [
            {id: 'method:models#list_models', reason: 'V7: summary'},
        ],
        skipped: [
            {id: 'param:acl#list_acl_groups.q_filter', reason: 'seed is adequate'},
        ],
        pending: [
            {id: 'method:clusters#iter_clusters', reason: 'pending-over-cap'},
        ],
        ...overrides,
    }
}

test('buildDecisionRecords maps every candidate to a D3 normalized outcome record', () => {
    const records = buildDecisionRecords({
        report: reportFixture(),
        candidates,
        scope: 'zilliz-sdk',
        decidedAt: DECIDED_AT,
    })
    assert.equal(records.length, candidates.records.length)
    for (const record of records) {
        validateDecisionStoreRecord(record)
        assert.equal(record.lane, 'cloud-sdk')
        assert.equal(record.scope, 'zilliz-sdk')
        assert.equal(record.stage, 'describe-triage')
        assert.equal(record.actor.type, 'agent')
        assert.equal(record.actor.id, 'fake-model')
        assert.match(record.inputHash, /^[0-9a-f]{64}$/u)
        assert.equal(record.decidedAt, DECIDED_AT)
        assert.equal(Object.hasOwn(record, 'transcript'), false)
        assert.equal(Object.hasOwn(record, 'callEvents'), false)
    }
    const byId = new Map(records.map(record => [record.candidateId, record]))
    assert.equal(byId.get('hub:widgets').outcome, 'applied')
    assert.equal(byId.get('hub:widgets').appliedAt, DECIDED_AT)
    assert.equal(byId.get('hub:widgets').reason, 'grounded')
    assert.deepEqual(byId.get('hub:widgets').evidence, [{source: 'docstring', ref: 'docstring'}])
    assert.equal(byId.get('method:widgets#create_widget').outcome, 'accepted')
    assert.equal(Object.hasOwn(byId.get('method:widgets#create_widget'), 'appliedAt'), false)
    assert.equal(byId.get('summary-proposal:method:acl#list_acl_groups').outcome, 'deferred')
    assert.match(byId.get('summary-proposal:method:acl#list_acl_groups').reason, /^proposal-only:/)
    assert.equal(byId.get('method:alerts#create_alert_rule').outcome, 'needs_human')
    assert.match(byId.get('method:alerts#create_alert_rule').reason, /^thin-evidence: /)
    assert.equal(byId.get('method:models#list_models').outcome, 'deferred')
    assert.equal(byId.get('method:models#list_models').reason, 'degraded: V7: summary')
    assert.equal(byId.get('param:acl#list_acl_groups.q_filter').outcome, 'rejected')
    assert.equal(byId.get('param:acl#list_acl_groups.q_filter').reason, 'seed is adequate')
    assert.equal(byId.get('method:clusters#iter_clusters').outcome, 'deferred')
    assert.equal(byId.get('method:clusters#iter_clusters').reason, 'pending-over-cap')
    for (const record of records) {
        assert.equal(record.proposalId, record.candidateId)
        assert.ok(record.evidence.length > 0, `${record.candidateId} carries evidence`)
    }
})

test('buildDecisionRecords marks valid proposals-mode decisions accepted and preserves deterministic input hashes', () => {
    const report = reportFixture({
        mode: 'proposals',
        status: 'proposals',
        adopted: [],
        needsHuman: [],
        degraded: [],
        skipped: [],
        pending: [],
        accepted: [
            {id: 'hub:widgets', verdict: 'document', reason: 'grounded', confidence: 0.9, evidence: [{source: 'docstring', ref: 'docstring'}]},
        ],
        proposals: [],
    })
    const records = buildDecisionRecords({report, candidates: {records: [candidates.records[0]]}, decidedAt: DECIDED_AT})
    assert.equal(records[0].outcome, 'accepted')
    assert.equal(records[0].reason, 'grounded')
    const rerun = buildDecisionRecords({report, candidates: {records: [candidates.records[0]]}, decidedAt: DECIDED_AT})
    assert.equal(rerun[0].id, records[0].id)
    assert.equal(rerun[0].inputHash, records[0].inputHash)
})

test('mergeDecisionStore is append-only and deduplicates a rerun by deterministic record id', () => {
    const records = buildDecisionRecords({report: reportFixture(), candidates, decidedAt: DECIDED_AT})
    const existing = [records[0]]
    const first = mergeDecisionStore(existing, records)
    assert.equal(first.appended.length, records.length - 1)
    assert.deepEqual(first.records.slice(0, 1), existing)
    assert.equal(first.records.length, records.length)
    const second = mergeDecisionStore(first.records, records)
    assert.equal(second.appended.length, 0)
    assert.deepEqual(second.records, first.records)
})

test('mergeDecisionStore fails closed on a conflicting decision for the same candidate input revision (shared store contract)', () => {
    const records = buildDecisionRecords({report: reportFixture(), candidates, decidedAt: DECIDED_AT})
    const conflicting = {...records[0], id: 'describe-triage:other-id', outcome: records[0].outcome === 'applied' ? 'accepted' : 'applied'}
    assert.throws(() => mergeDecisionStore([conflicting], [records[0]]), /DECISION_STORE_CONFLICT/)
})

test('persistCloudSdkDecisionResults writes staged JSONL seeded from the committed store and validates it', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-decision-store-'))
    try {
        const committedMeta = path.join(root, 'committed')
        const stagedMeta = path.join(root, 'staged')
        const prior = {
            schemaVersion: '1.0',
            id: 'describe-triage:old:applied:0123456789abcdef',
            lane: 'cloud-sdk',
            scope: 'zilliz-sdk',
            stage: 'describe-triage',
            proposalId: 'old',
            candidateId: 'old',
            inputHash: 'b'.repeat(64),
            actor: {type: 'human', id: 'docs-reviewer'},
            outcome: 'accepted',
            reason: 'prior human decision',
            decidedAt: DECIDED_AT,
        }
        const committedStore = decisionStorePath(committedMeta)
        fs.mkdirSync(path.dirname(committedStore), {recursive: true})
        fs.writeFileSync(committedStore, serializeDecisionStoreJsonl([prior]))

        const result = persistCloudSdkDecisionResults({
            committedMeta,
            stagedMeta,
            report: reportFixture(),
            candidates,
            scope: 'zilliz-sdk',
            decidedAt: DECIDED_AT,
        })
        assert.equal(result.relativePath, STORE_RELATIVE)
        assert.equal(result.existing, 1)
        assert.equal(result.appended, candidates.records.length)
        assert.equal(result.total, candidates.records.length + 1)
        const stagedFile = decisionStorePath(stagedMeta)
        assert.equal(result.path, stagedFile)
        const written = parseDecisionStoreJsonl(fs.readFileSync(stagedFile, 'utf8'))
        assert.equal(written.length, candidates.records.length + 1)
        assert.deepEqual(written[0], prior, 'existing long-term record preserved verbatim')
        // The committed store is not mutated by staging; only install writes it.
        assert.equal(parseDecisionStoreJsonl(fs.readFileSync(committedStore, 'utf8')).length, 1)
        // A second persistence with the same report appends nothing.
        const second = persistCloudSdkDecisionResults({
            committedMeta: stagedMeta,
            stagedMeta: path.join(root, 'staged-2'),
            report: reportFixture(),
            candidates,
            scope: 'zilliz-sdk',
            decidedAt: DECIDED_AT,
        })
        assert.equal(second.appended, 0)
        assert.equal(second.total, candidates.records.length + 1)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('a malformed committed decision store fails closed and is never overwritten', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-decision-store-bad-'))
    try {
        const committedMeta = path.join(root, 'committed')
        const stagedMeta = path.join(root, 'staged')
        const file = decisionStorePath(committedMeta)
        fs.mkdirSync(path.dirname(file), {recursive: true})
        fs.writeFileSync(file, '{"id":"not-a-normalized-record"}\n')
        assert.throws(() => readDecisionStore(committedMeta), /CLOUD_SDK_DECISION_STORE_INVALID/)
        assert.throws(
            () => persistCloudSdkDecisionResults({
                committedMeta,
                stagedMeta,
                report: reportFixture(),
                candidates,
                decidedAt: DECIDED_AT,
            }),
            /CLOUD_SDK_DECISION_STORE_INVALID/,
        )
        assert.equal(fs.readFileSync(file, 'utf8'), '{"id":"not-a-normalized-record"}\n')
        assert.equal(fs.existsSync(decisionStorePath(stagedMeta)), false, 'nothing is staged after a fail-closed read')
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('English retries retain deferred and rejected history, then protect the applied result', t => {
    const stagedMeta = fs.mkdtempSync(path.join(os.tmpdir(), 'sdk-retry-'))
    t.after(() => fs.rmSync(stagedMeta, {recursive: true, force: true}))
    const id = 'summary:/cloud-sdk'
    const candidate = {id, inputHash: 'a'.repeat(64), kind: 'summary', identity: 'cloud-sdk', slug: '/cloud-sdk'}
    const persist = results => persistEnglishPolishDecisionResults({
        stagedMeta, candidates: [candidate], decidedAt: DECIDED_AT, report: {results},
    })
    const pending = {pending: [{id, reason: 'pending-over-cap', detail: 'max-batches'}]}
    const first = persist(pending).records[0]
    assert.equal(persist(pending).appended, 0)
    const rejected = persist({rejected: [{id, reason: 'invalid'}]}).records[0]
    assert.equal(rejected.details.retryOf, first.id)
    const applied = persist({applied: [{id}]}).records[0]
    assert.equal(applied.details.retryOf, rejected.id)
    assert.equal(applied.inputHash, first.inputHash)
    assert.equal(persist({applied: [{id}]}).appended, 0)
    assert.throws(() => persist(pending), {code: 'DECISION_STORE_CONFLICT'})
    assert.deepEqual(readDecisionStore(stagedMeta).records.map(row => row.outcome), ['deferred', 'rejected', 'applied'])
})
