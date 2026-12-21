'use strict'

// Shared production schemas (US-03 / PR-3).
//
// Three separate contracts live here, on purpose (D3):
//
//   1. Long-term repository decision results (`schemas/agent-decision-store.schema.json`):
//      canonical `decisions.store` JSONL lines recording only the final outcome
//      (proposal/candidate id, input hash, actor, accepted/rejected/deferred/
//      needs_human/applied, scope, reason/evidence). This module defines and
//      validates the shape; lane-specific stores/migrations are later work.
//   2. Short-term run/replay artifacts: `production-run.json`,
//      `agent-candidates.json`, `agent-report.json`, `agent-decisions.jsonl`,
//      `*.proposals.json` and `translation-pending.json`. These are artifacts;
//      they are not state sources and may feed `--agent-decisions` replay.
//   3. Nothing here performs network I/O or writes to repository state.

const fs = require('node:fs')
const path = require('node:path')
const Ajv2020 = require('ajv/dist/2020')

const SCHEMA_DIRECTORY = path.join(__dirname, 'schemas')

const SCHEMA_FILES = Object.freeze({
  productionRun: 'production-run.schema.json',
  decisionStore: 'agent-decision-store.schema.json',
  decisionArtifact: 'agent-decision-artifact.schema.json',
  candidates: 'agent-candidates.schema.json',
  proposals: 'agent-proposals.schema.json',
  translationPending: 'translation-pending.schema.json',
  agentReport: 'agent-report.schema.json',
})

const schemaCache = new Map()
const validatorCache = new Map()

function schemaPath(name) {
  if (!SCHEMA_FILES[name]) throw new Error(`PRODUCTION_SCHEMA_UNKNOWN: ${name}`)
  return path.join(SCHEMA_DIRECTORY, SCHEMA_FILES[name])
}

function loadSchema(name) {
  if (!schemaCache.has(name)) {
    const file = schemaPath(name)
    schemaCache.set(name, JSON.parse(fs.readFileSync(file, 'utf8')))
  }
  return schemaCache.get(name)
}

function schemaValidator(name) {
  if (!validatorCache.has(name)) {
    const ajv = new Ajv2020({allErrors: true, strict: false})
    validatorCache.set(name, ajv.compile(loadSchema(name)))
  }
  return validatorCache.get(name)
}

function formatErrors(errors) {
  return (errors ?? [])
    .map(error => `${error.instancePath || '/'} ${error.message || 'is invalid'}`)
    .join('; ')
}

function assertValid(name, label, value) {
  const validate = schemaValidator(name)
  if (!validate(value)) {
    throw new Error(`PRODUCTION_SCHEMA_INVALID: ${label}: ${formatErrors(validate.errors)}`)
  }
  return value
}

function validateProductionRunReport(report) {
  return assertValid('productionRun', 'production-run.json', report)
}

function validateDecisionStoreRecord(record) {
  return assertValid('decisionStore', 'decisions.store line', record)
}

function validateAgentDecisionArtifactLine(line) {
  return assertValid('decisionArtifact', 'agent-decisions.jsonl line', line)
}

function validateAgentCandidatesArtifact(artifact) {
  return assertValid('candidates', 'agent-candidates.json', artifact)
}

function validateAgentProposalsArtifact(artifact) {
  return assertValid('proposals', 'agent proposals artifact', artifact)
}

function validateTranslationPendingArtifact(artifact) {
  return assertValid('translationPending', 'translation-pending.json', artifact)
}

function validateAgentReportArtifact(report) {
  return assertValid('agentReport', 'agent-report.json', report)
}

function emptyUsage() {
  return {inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, totalTokens: 0, costUsd: 0}
}

function normalizeUsage(usage = {}) {
  const number = value => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0)
  const inputTokens = Math.trunc(number(usage.inputTokens ?? usage.input_tokens ?? usage.prompt_tokens))
  const cachedInputTokens = Math.trunc(number(usage.cachedInputTokens ?? usage.cached_input_tokens ?? usage.prompt_tokens_details?.cached_tokens))
  const outputTokens = Math.trunc(number(usage.outputTokens ?? usage.output_tokens ?? usage.completion_tokens))
  const totalTokens = Math.trunc(number(usage.totalTokens ?? usage.total_tokens ?? inputTokens + outputTokens))
  const costUsd = number(usage.costUsd ?? usage.cost_usd)
  return {inputTokens, cachedInputTokens, outputTokens, totalTokens, costUsd}
}

function addUsage(left, right) {
  const a = normalizeUsage(left)
  const b = normalizeUsage(right)
  return {
    inputTokens: a.inputTokens + b.inputTokens,
    cachedInputTokens: a.cachedInputTokens + b.cachedInputTokens,
    outputTokens: a.outputTokens + b.outputTokens,
    totalTokens: a.totalTokens + b.totalTokens,
    costUsd: Number((a.costUsd + b.costUsd).toFixed(6)),
  }
}

function pickDefined(entries) {
  const result = {}
  for (const [key, value] of entries) {
    if (value !== undefined) result[key] = value
  }
  return result
}

function normalizeAgentStage(stage = {}) {
  const entry = {
    id: stage.id,
    mode: stage.mode ?? 'off',
    status: stage.status ?? 'off',
    calls: stage.calls ?? 0,
    durationMs: stage.durationMs ?? 0,
    timedOut: stage.timedOut === true,
    ...pickDefined([
      ['reason', stage.reason],
      ['model', stage.model],
      ['replayed', stage.replayed === undefined ? undefined : stage.replayed === true],
      ['accepted', stage.accepted],
      ['rejected', stage.rejected],
      ['pending', stage.pending],
      ['usage', stage.usage === undefined ? undefined : normalizeUsage(stage.usage)],
    ]),
  }
  return entry
}

/** Derive a `production-run.json` agent stage entry from a shared runtime
 * `agent-report.json` document. `durationMs` is supplied by the caller because
 * the runtime report records wall time on its call events, not a single run
 * duration field. */
function agentStageFromRuntimeReport(report, {durationMs} = {}) {
  if (!report || report.schemaVersion !== '1.0') throw new Error('AGENT_REPORT_INVALID: expected shared runtime report')
  return normalizeAgentStage({
    id: report.stage,
    mode: report.mode,
    status: report.status,
    reason: report.reason ?? null,
    model: report.model ?? null,
    replayed: report.replayed === true,
    calls: report.counts?.calls ?? 0,
    durationMs: durationMs ?? 0,
    timedOut: report.deadline?.exhausted === true,
    accepted: report.counts?.accepted ?? 0,
    rejected: report.counts?.rejected ?? 0,
    pending: report.counts?.pending ?? 0,
    usage: report.usage ?? emptyUsage(),
  })
}

function computeAgentTotals(stages) {
  let calls = 0
  let durationMs = 0
  let timedOut = false
  let usage = emptyUsage()
  for (const stage of stages) {
    calls += stage.calls ?? 0
    durationMs += stage.durationMs ?? 0
    if (stage.timedOut === true) timedOut = true
    if (stage.usage) usage = addUsage(usage, stage.usage)
  }
  return {calls, durationMs, timedOut, usage}
}

/** Build and validate a unified `production-run.json` document. Defaults keep
 * report/stage/apply runs uniform while every count/truncation/pending field is
 * explicit in the serialized artifact. */
function createProductionRunReport({
  lane,
  scope,
  generatedAt = new Date().toISOString(),
  mode = 'report',
  status = 'success',
  counts = {},
  truncation = {},
  pending = {},
  agent = {},
  gates = [],
  lock = {},
  delivery = {},
  replay = {},
  artifacts,
} = {}) {
  const normalizedCounts = {
    changes: counts.changes ?? 0,
    items: counts.items ?? 0,
    agentCalls: counts.agentCalls ?? 0,
    agentAccepted: counts.agentAccepted ?? 0,
    agentRejected: counts.agentRejected ?? 0,
    agentPending: counts.agentPending ?? 0,
    translationPending: counts.translationPending ?? 0,
  }
  const stages = (agent.stages ?? []).map(normalizeAgentStage)
  const totals = agent.totals
    ? {
        calls: agent.totals.calls ?? 0,
        durationMs: agent.totals.durationMs ?? 0,
        timedOut: agent.totals.timedOut === true,
        usage: normalizeUsage(agent.totals.usage),
      }
    : computeAgentTotals(stages)
  const report = {
    schemaVersion: '1.0',
    lane,
    ...(scope !== undefined ? {scope} : {}),
    generatedAt,
    mode,
    status,
    counts: normalizedCounts,
    truncation: {
      truncated: truncation.truncated === true,
      omitted: truncation.omitted ?? 0,
      ...(truncation.reasons !== undefined ? {reasons: [...truncation.reasons]} : {}),
    },
    pending: {
      agent: pending.agent ?? normalizedCounts.agentPending,
      translation: pending.translation ?? normalizedCounts.translationPending,
      ...(pending.details !== undefined ? {details: pending.details} : {}),
    },
    agent: {stages, totals},
    gates: gates.map(gate => ({
      id: gate.id,
      status: gate.status,
      ...pickDefined([
        ['durationMs', gate.durationMs],
        ['detail', gate.detail],
      ]),
    })),
    lock: {
      before: lock.before ?? null,
      after: lock.after ?? null,
      advanced: lock.advanced === true,
      ...(lock.pending !== undefined ? {pending: [...lock.pending]} : {}),
    },
    delivery: {
      branch: delivery.branch ?? null,
      prUrl: delivery.prUrl ?? null,
      draft: delivery.draft === undefined ? true : delivery.draft === true,
      ...pickDefined([
        ['prNumber', delivery.prNumber],
        ['killSwitchBlocked', delivery.killSwitchBlocked],
      ]),
    },
    replay: {
      command: replay.command ?? null,
      decisionsArtifact: replay.decisionsArtifact ?? null,
    },
    ...(artifacts !== undefined ? {artifacts} : {}),
  }
  return validateProductionRunReport(report)
}

/** Build and validate one long-term `decisions.store` JSONL record. Raw model
 * output, transcripts and call events are rejected by the closed schema. */
function createDecisionStoreRecord({
  schemaVersion = '1.0',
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
  decidedAt = new Date().toISOString(),
  appliedAt,
  evidence,
  details,
} = {}) {
  const record = {
    schemaVersion,
    id: id ?? `${stage}:${candidateId ?? proposalId}:${outcome}`,
    lane,
    scope,
    stage,
    proposalId: proposalId ?? candidateId,
    candidateId: candidateId ?? proposalId,
    inputHash,
    actor,
    outcome,
    decidedAt,
    ...pickDefined([
      ['reason', reason],
      ['appliedAt', appliedAt],
      ['evidence', evidence],
      ['details', details],
    ]),
  }
  return validateDecisionStoreRecord(record)
}

function parseJsonl(text, {label = 'jsonl'} = {}) {
  if (typeof text !== 'string') throw new Error(`JSONL_INVALID: ${label} must be a string`)
  const records = []
  for (const [index, raw] of text.split('\n').entries()) {
    const line = raw.trim()
    if (!line) continue
    try {
      records.push(JSON.parse(line))
    } catch (error) {
      throw new Error(`JSONL_MALFORMED: ${label}:${index + 1}: ${error.message}`)
    }
  }
  return records
}

function serializeJsonl(records) {
  if (!Array.isArray(records)) throw new Error('JSONL_INVALID: expected an array')
  if (records.length === 0) return ''
  return `${records.map(record => JSON.stringify(record)).join('\n')}\n`
}

function parseDecisionStoreJsonl(text, {label = 'decisions.store'} = {}) {
  return parseJsonl(text, {label}).map(validateDecisionStoreRecord)
}

function serializeDecisionStoreJsonl(records) {
  for (const record of records) validateDecisionStoreRecord(record)
  return serializeJsonl(records)
}

function parseAgentDecisionArtifactJsonl(text, {label = 'agent-decisions.jsonl'} = {}) {
  return parseJsonl(text, {label}).map(validateAgentDecisionArtifactLine)
}

function serializeAgentDecisionArtifactJsonl(records) {
  for (const record of records) validateAgentDecisionArtifactLine(record)
  return serializeJsonl(records)
}

function createAgentCandidatesArtifact({lane, stage, candidates, truncation} = {}) {
  const artifact = {
    schemaVersion: '1.0',
    lane,
    stage,
    candidates: (candidates ?? []).map(candidate => ({...candidate})),
    ...(truncation
      ? {
          truncation: {
            truncated: truncation.truncated === true,
            omitted: truncation.omitted ?? 0,
            ...(truncation.reasons !== undefined ? {reasons: [...truncation.reasons]} : {}),
          },
        }
      : {}),
  }
  return validateAgentCandidatesArtifact(artifact)
}

function createAgentProposalsArtifact({lane, stage, proposals} = {}) {
  const artifact = {
    schemaVersion: '1.0',
    lane,
    stage,
    proposals: (proposals ?? []).map(proposal => ({...proposal})),
  }
  return validateAgentProposalsArtifact(artifact)
}

module.exports = {
  SCHEMA_DIRECTORY,
  SCHEMA_FILES,
  addUsage,
  agentStageFromRuntimeReport,
  createAgentCandidatesArtifact,
  createAgentProposalsArtifact,
  createDecisionStoreRecord,
  createProductionRunReport,
  emptyUsage,
  loadSchema,
  normalizeUsage,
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
}
