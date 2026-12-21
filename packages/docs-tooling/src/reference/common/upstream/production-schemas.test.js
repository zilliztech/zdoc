'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const test = require('node:test')

const {
  SCHEMA_FILES,
  agentStageFromRuntimeReport,
  createAgentCandidatesArtifact,
  createAgentProposalsArtifact,
  createDecisionStoreRecord,
  createProductionRunReport,
  parseAgentDecisionArtifactJsonl,
  parseDecisionStoreJsonl,
  parseJsonl,
  schemaPath,
  serializeAgentDecisionArtifactJsonl,
  serializeDecisionStoreJsonl,
  serializeJsonl,
  validateAgentCandidatesArtifact,
  validateAgentDecisionArtifactLine,
  validateAgentProposalsArtifact,
  validateAgentReportArtifact,
  validateDecisionStoreRecord,
  validateProductionRunReport,
  validateTranslationPendingArtifact,
} = require('./production-schemas')

const HASH = 'a'.repeat(64)
const TIMESTAMP = '2026-12-21T00:00:00.000Z'

function emptyUsage() {
  return {inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, totalTokens: 0, costUsd: 0}
}

function runtimeReportFixture(overrides = {}) {
  return {
    schemaVersion: '1.0',
    lane: 'rest',
    scope: 'rest',
    stage: 'describe',
    mode: 'proposals',
    status: 'proposals',
    reason: null,
    model: 'deepseek-chat',
    replayed: false,
    counts: {items: 1, batches: 1, calls: 1, accepted: 1, applied: 0, proposals: 1, rejected: 0, pending: 0},
    usage: {inputTokens: 100, cachedInputTokens: 0, outputTokens: 50, totalTokens: 150, costUsd: 0.001},
    deadline: {deadlineMs: 1000, exhausted: false},
    results: {
      accepted: [{id: 'a', decision: {id: 'a', verdict: 'document'}}],
      applied: [],
      proposals: [{id: 'a'}],
      pending: [],
      rejected: [],
    },
    decisions: [{id: 'a', verdict: 'document'}],
    callEvents: [],
    replay: {used: false, source: null, lineCount: 0},
    accounting: {
      accountId: 'rest',
      budgets: {totalUsd: null, byScope: {}},
      totals: {calls: 1, usage: {inputTokens: 100, cachedInputTokens: 0, outputTokens: 50, totalTokens: 150}, costUsd: 0.001},
      scopes: {
        rest: {
          calls: 1,
          usage: {inputTokens: 100, cachedInputTokens: 0, outputTokens: 50, totalTokens: 150},
          costUsd: 0.001,
          budgetUsd: null,
          remainingUsd: null,
        },
      },
    },
    ...overrides,
  }
}

test('all production schema files exist and compile through validators', () => {
  for (const name of Object.keys(SCHEMA_FILES)) {
    assert.equal(fs.existsSync(schemaPath(name)), true, name)
  }
  assert.doesNotThrow(() => validateProductionRunReport(createProductionRunReport({lane: 'rest', generatedAt: TIMESTAMP})))
  assert.doesNotThrow(() => validateAgentReportArtifact(runtimeReportFixture()))
})

test('production-run.json carries explicit counts, truncation, pending, agent, gates, lock, delivery and replay', () => {
  const report = createProductionRunReport({
    lane: 'cloud-sdk',
    scope: 'zilliz-sdk',
    generatedAt: TIMESTAMP,
    mode: 'stage',
    status: 'degraded',
    counts: {changes: 12, items: 4, agentCalls: 3, agentAccepted: 1, agentRejected: 1, agentPending: 3, translationPending: 2},
    truncation: {truncated: true, omitted: 5, reasons: ['max-items', 'max-files']},
    pending: {details: [{kind: 'agent', count: 3, reason: 'missing-provider-key'}, {kind: 'translation', count: 2}]},
    agent: {
      stages: [
        {
          id: 'describe-triage',
          mode: 'proposals',
          status: 'degraded',
          reason: 'missing-provider-key',
          model: null,
          replayed: false,
          calls: 0,
          durationMs: 25,
          timedOut: false,
          accepted: 0,
          rejected: 0,
          pending: 3,
          usage: {inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, totalTokens: 0, costUsd: 0},
        },
      ],
    },
    gates: [{id: 'translation-completeness', status: 'fail', durationMs: 10, detail: '2 pending keys'}],
    lock: {before: 'a'.repeat(40), after: 'b'.repeat(40), advanced: true, pending: ['source:head']},
    delivery: {branch: 'cloud-sdk-upstream-refresh/x', prUrl: null, draft: true, killSwitchBlocked: true},
    replay: {command: 'pnpm docs-tooling ... --agent-decisions agent-decisions.jsonl', decisionsArtifact: 'agent-decisions.jsonl'},
    artifacts: {
      candidates: 'agent-candidates.json',
      report: 'agent-report.json',
      decisions: 'agent-decisions.jsonl',
      translationPending: 'translation-pending.json',
      proposals: ['describe.proposals.json'],
    },
  })
  assert.equal(report.schemaVersion, '1.0')
  assert.equal(report.counts.agentCalls, 3)
  assert.equal(report.truncation.truncated, true)
  assert.equal(report.truncation.omitted, 5)
  assert.equal(report.pending.agent, 3)
  assert.equal(report.pending.translation, 2)
  assert.equal(report.agent.stages[0].durationMs, 25)
  assert.equal(report.agent.totals.calls, 0)
  assert.equal(report.delivery.draft, true)
  assert.equal(report.delivery.killSwitchBlocked, true)
  assert.equal(report.replay.decisionsArtifact, 'agent-decisions.jsonl')
  validateProductionRunReport(report)

  assert.throws(() => createProductionRunReport({lane: 'rest', generatedAt: TIMESTAMP, status: 'unknown'}), /PRODUCTION_SCHEMA_INVALID/)
  assert.throws(() => validateProductionRunReport({...report, counts: {...report.counts, items: -1}}), /PRODUCTION_SCHEMA_INVALID/)
  assert.throws(() => validateProductionRunReport({...report, apiKey: 'secret'}), /PRODUCTION_SCHEMA_INVALID/)
})

test('agentStageFromRuntimeReport maps runtime counts, replay and timeout into production-run stages', () => {
  const runtime = runtimeReportFixture({
    status: 'degraded',
    reason: 'deadline',
    deadline: {deadlineMs: 1000, exhausted: true},
    replayed: true,
  })
  const stage = agentStageFromRuntimeReport(runtime, {durationMs: 321})
  assert.deepEqual(
    [stage.id, stage.mode, stage.status, stage.reason, stage.calls, stage.durationMs, stage.timedOut, stage.accepted, stage.pending, stage.replayed],
    ['describe', 'proposals', 'degraded', 'deadline', 1, 321, true, 1, 0, true],
  )
  assert.equal(stage.proposals, undefined)
  const report = createProductionRunReport({
    lane: 'rest',
    generatedAt: TIMESTAMP,
    agent: {stages: [stage]},
  })
  assert.equal(report.agent.totals.calls, 1)
  assert.equal(report.agent.totals.durationMs, 321)
  assert.equal(report.agent.totals.timedOut, true)
  assert.equal(report.agent.totals.usage.totalTokens, 150)
})

test('long-term decision store schema is separate from short-term run/replay artifacts (D3)', () => {
  const record = createDecisionStoreRecord({
    lane: 'cloud-sdk',
    scope: 'hub:acl',
    stage: 'describe-triage',
    proposalId: 'proposal:acl',
    candidateId: 'hub:acl',
    inputHash: HASH,
    actor: {type: 'human', id: 'docs-reviewer'},
    outcome: 'accepted',
    reason: 'summary matches upstream evidence',
    decidedAt: TIMESTAMP,
    appliedAt: TIMESTAMP,
    evidence: [{source: 'agent-report', ref: 'run-123'}],
  })
  assert.equal(record.outcome, 'accepted')
  assert.equal(record.actor.type, 'human')
  validateDecisionStoreRecord(record)

  for (const forbidden of [
    {transcript: [{batchIndex: 0, content: 'raw model output'}]},
    {callEvents: [{batchIndex: 0}]},
    {verdict: 'document'},
    {translation: '原始模型输出'},
    {proposal: {summary: 'draft'}},
  ]) {
    assert.throws(() => validateDecisionStoreRecord({...record, ...forbidden}), /PRODUCTION_SCHEMA_INVALID/)
  }
  assert.throws(() => validateDecisionStoreRecord({...record, outcome: 'maybe'}), /PRODUCTION_SCHEMA_INVALID/)
  assert.throws(() => validateDecisionStoreRecord({...record, inputHash: 'not-a-sha'}), /PRODUCTION_SCHEMA_INVALID/)
  assert.throws(() => createDecisionStoreRecord({...record, lane: undefined, scope: undefined, stage: undefined}), /PRODUCTION_SCHEMA_INVALID/)

  const artifactLine = {id: 'hub:acl', verdict: 'document', confidence: 0.9, translation: '摘要'}
  validateAgentDecisionArtifactLine(artifactLine)
  assert.throws(() => validateAgentDecisionArtifactLine({verdict: 'document'}), /PRODUCTION_SCHEMA_INVALID/)

  const serializedStore = serializeDecisionStoreJsonl([record])
  assert.deepEqual(parseDecisionStoreJsonl(serializedStore), [record])
  const serializedArtifact = serializeAgentDecisionArtifactJsonl([artifactLine])
  assert.deepEqual(parseAgentDecisionArtifactJsonl(serializedArtifact), [artifactLine])
  assert.equal(serializeJsonl([]), '')
  assert.throws(() => parseJsonl('{"id":"a"}\n{bad}', {label: 'x.jsonl'}), /JSONL_MALFORMED: x\.jsonl:2/)
  assert.throws(() => parseDecisionStoreJsonl('{"id":"a"}\n'), /PRODUCTION_SCHEMA_INVALID/)
})

test('agent candidates, proposals and translation-pending artifact schemas are strict', () => {
  const candidates = createAgentCandidatesArtifact({
    lane: 'cloud-sdk',
    stage: 'describe-triage',
    candidates: [{id: 'hub:acl', inputHash: HASH, kind: 'hub'}],
    truncation: {truncated: true, omitted: 3, reasons: ['max-items']},
  })
  assert.equal(candidates.candidates[0].id, 'hub:acl')
  validateAgentCandidatesArtifact(candidates)
  assert.throws(() => createAgentCandidatesArtifact({lane: 'cloud-sdk', stage: 'x', candidates: [{kind: 'hub'}]}), /PRODUCTION_SCHEMA_INVALID/)
  assert.throws(() => validateAgentCandidatesArtifact({...candidates, secret: 'x'}), /PRODUCTION_SCHEMA_INVALID/)

  const proposals = createAgentProposalsArtifact({
    lane: 'cli',
    stage: 'prose-patch',
    proposals: [{id: 'zilliz cluster describe', summary: 'proposed prose'}],
  })
  validateAgentProposalsArtifact(proposals)
  assert.throws(() => validateAgentProposalsArtifact({...proposals, lane: ''}), /PRODUCTION_SCHEMA_INVALID/)

  const pending = {
    schemaVersion: '1.0',
    lane: 'cloud-sdk',
    locale: 'zh-CN',
    scope: 'summaries',
    complete: false,
    counts: {total: 2, pending: 1, missing: 1, changed: 0, seed: 0, complete: 1},
    pending: [{key: '/cloud-sdk/services/acl', reason: 'missing', sourceHash: HASH}],
    provenance: {accepted: ['reviewed', 'translated'], existing: {reviewed: 1, translated: 0, seed: 0, pending: 0}},
  }
  validateTranslationPendingArtifact(pending)
  assert.throws(() => validateTranslationPendingArtifact({...pending, lane: 'shared-docs'}), /PRODUCTION_SCHEMA_INVALID/)
  assert.throws(() => validateTranslationPendingArtifact({...pending, provenance: {accepted: ['seed'], existing: pending.provenance.existing}}), /PRODUCTION_SCHEMA_INVALID/)
  assert.throws(() => validateTranslationPendingArtifact({...pending, pending: [{key: '/a', reason: 'unknown'}]}), /PRODUCTION_SCHEMA_INVALID/)
})

test('agent-report schema enforces required sections and forbids credential/extra fields', () => {
  const report = runtimeReportFixture()
  validateAgentReportArtifact(report)
  assert.throws(() => validateAgentReportArtifact({...report, apiKey: 'secret'}), /PRODUCTION_SCHEMA_INVALID/)
  assert.throws(() => validateAgentReportArtifact({...report, accounting: {...report.accounting, totals: {calls: 1, usage: emptyUsage(), costUsd: 0}}}), /PRODUCTION_SCHEMA_INVALID/)
  assert.throws(() => validateAgentReportArtifact({...report, status: 'unknown'}), /PRODUCTION_SCHEMA_INVALID/)
  const withPending = runtimeReportFixture({status: 'degraded', results: {...report.results, pending: [{id: 'a', reason: 'missing-provider-key', detail: 'key not set'}]}})
  validateAgentReportArtifact(withPending)
  assert.throws(() => validateAgentReportArtifact({...report, results: {...report.results, pending: [{id: 'a', reason: ''}]}}), /PRODUCTION_SCHEMA_INVALID/)
})

test('translation-pending artifact schema supports ja-JP, section grouping and pending-english-review reasons', () => {
  const pending = {
    schemaVersion: '1.0',
    lane: 'cloud-sdk',
    locale: 'ja-JP',
    scope: 'full',
    complete: false,
    counts: {total: 3, pending: 2, missing: 0, changed: 0, seed: 0, pendingEnglishReview: 1, complete: 1},
    sections: {
      summaries: {total: 1, pending: 1, missing: 0, changed: 0, seed: 0, pendingEnglishReview: 1, complete: 0},
      paramDescriptions: {total: 1, pending: 0, missing: 0, changed: 0, seed: 0, pendingEnglishReview: 0, complete: 1},
      transportParameters: {total: 1, pending: 1, missing: 1, changed: 0, seed: 0, pendingEnglishReview: 0, complete: 0},
    },
    pending: [
      {key: 'summary:/cloud-sdk', reason: 'pending-english-review', section: 'summaries', sourceKind: 'agent_proposed', detail: 'english-source-agent-proposed'},
      {key: 'transportParameters', reason: 'missing', section: 'transportParameters', sourceHash: HASH},
    ],
    provenance: {accepted: ['reviewed', 'translated'], existing: {reviewed: 1, translated: 0, seed: 0, pending: 0}},
  }
  validateTranslationPendingArtifact(pending)
  validateTranslationPendingArtifact({...pending, locale: 'zh-CN'})
  validateTranslationPendingArtifact({...pending, pending: [{key: 'param:a#b#c', reason: 'invalid-translation', section: 'paramDescriptions', detail: 'raw-jsx-html'}]})
  assert.throws(() => validateTranslationPendingArtifact({...pending, locale: 'fr-FR'}), /PRODUCTION_SCHEMA_INVALID/)
  assert.throws(() => validateTranslationPendingArtifact({...pending, sections: {...pending.sections, unknown: {total: 0, pending: 0, complete: 0}}}), /PRODUCTION_SCHEMA_INVALID/)
  assert.throws(() => validateTranslationPendingArtifact({...pending, pending: [{key: 'x', reason: 'missing', section: 'bogus'}]}), /PRODUCTION_SCHEMA_INVALID/)
  assert.throws(() => validateTranslationPendingArtifact({...pending, counts: {...pending.counts, pendingEnglishReview: -1}}), /PRODUCTION_SCHEMA_INVALID/)
})
