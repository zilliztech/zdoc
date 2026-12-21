'use strict'

// Shared prose-patch agent stage wiring for the CLI and Terraform lanes
// (US-10 / PR-10). The stage itself is declarative and lives in each lane
// adapter; this module owns the shared pieces:
//
//   * resolving the lane/group agent stage mode, limits and D6 provider
//     knobs from `lane.yaml` plus workflow env/CLI overrides (default `off`);
//   * translating a shared runtime `agent-report.json` into at most one final
//     decision record per candidate for the unified D4 `decisions.store`
//     (short-term artifacts keep the raw proposals/transcript);
//   * rendering the agent results and pending list for the refresh PR body.
//
// Pure except for the explicit `writeAgentDecisionRecords` helpers; no network.

const {
  MODES,
  normalizeAgentLimits,
  resolveScopeKnobs,
} = require('./agent-provider')
const {
  appendDecisionRecord,
  createDecisionRecord,
} = require('./decision-store')

const PROSE_PATCH_STAGE_ID = 'prose-patch'
const PROSE_PATCH_AGENT_SCOPE = 'prose-patch'
const PROSE_PATCH_MODES = Object.freeze(['off', 'proposals', 'apply'])

function fail(code, message) {
  const error = new Error(`${code}: ${message}`)
  error.code = code
  return error
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

function normalizeProsePatchMode(value, label = 'agent mode') {
  const mode = nonEmptyString(value) ?? 'off'
  if (!PROSE_PATCH_MODES.includes(mode) || !MODES.includes(mode)) {
    throw fail('PROSE_PATCH_AGENT_MODE_INVALID', `${label} must be one of ${PROSE_PATCH_MODES.join(', ')}; got ${JSON.stringify(mode).slice(0, 60)}`)
  }
  return mode
}

function stageConfigFromLane(laneConfig, stageId = PROSE_PATCH_STAGE_ID) {
  if (!laneConfig || typeof laneConfig !== 'object') {
    throw fail('PROSE_PATCH_AGENT_CONFIG_INVALID', 'lane configuration is required')
  }
  const stages = Array.isArray(laneConfig.agent?.stages) ? laneConfig.agent.stages : []
  const stage = stages.find(entry => entry && entry.id === stageId)
  if (!stage) {
    throw fail('PROSE_PATCH_AGENT_STAGE_MISSING', `${laneConfig.id ?? 'lane'} has no agent stage ${stageId}`)
  }
  return stage
}

/** Resolve the prose-patch stage mode/limits from the lane config and runtime
 * environment. Precedence: explicit CLI flag > stage `mode_var` env var >
 * stage `mode` config (if any) > lane default_mode, which is `off`.
 * `limits_var`/`CLI --agent-max-items` override maxItems; an invalid env value
 * falls back to the configured limit instead of silently enabling more work. */
function resolveProsePatchAgentSettings({
  lane,
  laneConfig,
  env = process.env,
  explicitMode = null,
  explicitLimits = null,
  stageId = PROSE_PATCH_STAGE_ID,
} = {}) {
  const effectiveLane = nonEmptyString(lane) ?? nonEmptyString(laneConfig?.id)
  if (!effectiveLane) throw fail('PROSE_PATCH_AGENT_LANE_REQUIRED', 'lane is required')
  const stage = stageConfigFromLane(laneConfig, stageId)
  // Resolve scope-level knobs with the actual stage list so defaults and
  // provider model overrides behave exactly like the shared runtime.
  const knobs = resolveScopeKnobs({
    scopeConfig: {...laneConfig.agent, stages: [stage]},
    env,
    scope: effectiveLane,
  })
  const resolvedStage = knobs.stages.find(entry => entry.id === stageId)
  if (!resolvedStage) throw fail('PROSE_PATCH_AGENT_STAGE_MISSING', `${effectiveLane}/${stageId}`)
  const explicit = explicitMode === null || explicitMode === undefined || explicitMode === ''
    ? null
    : normalizeProsePatchMode(explicitMode, `${effectiveLane}/${stageId} mode`)
  const mode = explicit ?? normalizeProsePatchMode(resolvedStage.mode, `${effectiveLane}/${stageId} mode`)

  let limits = normalizeAgentLimits(resolvedStage.limits, knobs.limits)
  if (explicitLimits && typeof explicitLimits === 'object') {
    const overrides = {}
    for (const key of Object.keys(explicitLimits)) {
      if (explicitLimits[key] !== undefined) overrides[key] = explicitLimits[key]
    }
    if (Object.keys(overrides).length > 0) limits = normalizeAgentLimits(overrides, limits)
  }
  const budgetRaw = laneConfig.agent?.budgetUsd ?? laneConfig.agent?.budget_usd
  const budgetUsd = budgetRaw !== undefined && budgetRaw !== null ? budgetRaw : (limits.maxCostUsd ?? null)
  return {
    lane: effectiveLane,
    stageId,
    mode,
    missingKey: resolvedStage.missingKey ?? 'degrade',
    limits,
    budgetUsd,
    model: resolvedStage.model ?? knobs.model ?? null,
    stageConfig: {
      ...(resolvedStage.model ?? knobs.model ? {model: resolvedStage.model ?? knobs.model} : {}),
    },
    adapter: resolvedStage.adapter ?? null,
  }
}

function stableJson(value) {
  if (value === undefined) return 'undefined'
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`
  const keys = Object.keys(value).filter(key => value[key] !== undefined).sort()
  return `{${keys.map(key => `${JSON.stringify(key)}:${stableJson(value[key])}`).join(',')}}`
}

function changedPathsForDecision(decision) {
  const paths = []
  if (!decision || typeof decision !== 'object') return paths
  for (const field of ['summary', 'description', 'shellCompletion']) {
    if (typeof decision[field] === 'string') paths.push(field)
  }
  if (decision.options && typeof decision.options === 'object') {
    for (const flag of Object.keys(decision.options).sort()) paths.push(`options.${flag}`)
  }
  if (decision.descriptions && typeof decision.descriptions === 'object') {
    for (const path of Object.keys(decision.descriptions).sort()) paths.push(`descriptions.${path}`)
  }
  if (decision['x-i18n'] && typeof decision['x-i18n'] === 'object') {
    for (const locale of Object.keys(decision['x-i18n']).sort()) {
      const localized = decision['x-i18n'][locale]
      if (!localized || typeof localized !== 'object') continue
      for (const field of ['summary', 'description', 'shellCompletion']) {
        if (typeof localized[field] === 'string') paths.push(`${locale}.${field}`)
      }
      if (localized.options && typeof localized.options === 'object') {
        for (const flag of Object.keys(localized.options).sort()) paths.push(`${locale}.options.${flag}`)
      }
    }
  }
  return paths.sort()
}

/** Build final long-term decision records from one shared runtime report.
 * Only final outcomes are recorded (applied/accepted/rejected); pending items
 * stay in the short-term artifact because they are retried by later runs. */
function buildProsePatchDecisionRecords({
  report,
  candidatesById,
  lane,
  scope,
  stage = PROSE_PATCH_STAGE_ID,
  decidedAt,
  artifactRef = 'agent-report.json',
  mode,
} = {}) {
  if (!report || typeof report !== 'object') return []
  const effectiveLane = nonEmptyString(lane) ?? nonEmptyString(report.lane)
  const effectiveScope = nonEmptyString(scope) ?? nonEmptyString(report.scope) ?? effectiveLane
  const effectiveStage = nonEmptyString(stage) ?? nonEmptyString(report.stage) ?? PROSE_PATCH_STAGE_ID
  const at = nonEmptyString(decidedAt) ?? new Date().toISOString()
  const byId = candidatesById instanceof Map ? candidatesById : new Map()
  const appliedIds = new Set((report.results?.applied ?? []).map(entry => entry?.id).filter(Boolean))
  const records = []
  const seen = new Set()

  const push = ({id, outcome, reason, details}) => {
    if (typeof id !== 'string' || !id || seen.has(id)) return
    const candidate = byId.get(id)
    if (!candidate || typeof candidate.inputHash !== 'string') return
    seen.add(id)
    const record = createDecisionRecord({
      lane: effectiveLane,
      scope: effectiveScope,
      stage: effectiveStage,
      proposalId: `${effectiveStage}:${id}`,
      candidateId: id,
      inputHash: candidate.inputHash,
      actor: {type: 'agent', id: effectiveStage},
      outcome,
      reason,
      decidedAt: at,
      ...(outcome === 'applied' ? {appliedAt: at} : {}),
      evidence: [{source: 'agent-report', ref: artifactRef, note: `mode ${mode ?? report.mode ?? 'apply'}`}],
      details: {kind: 'prose_patch', ...details},
    })
    records.push(record)
  }

  for (const entry of report.results?.accepted ?? []) {
    const id = entry?.id
    const outcome = appliedIds.has(id) ? 'applied' : 'accepted'
    push({
      id,
      outcome,
      reason: outcome === 'applied' ? 'agent prose patch applied to staged tree' : 'agent prose patch accepted',
      details: {paths: changedPathsForDecision(entry?.decision)},
    })
  }
  for (const entry of report.results?.rejected ?? []) {
    const id = entry?.id
    if (typeof id !== 'string' || !byId.has(id)) continue
    push({
      id,
      outcome: 'rejected',
      reason: nonEmptyString(entry?.reason) ?? 'validation-failed',
      details: {rejected: true},
    })
  }
  return records
}

/** Append canonical decision records to one store path. Legacy ledger files
 * are never touched; exact idempotent duplicates collapse in the store. */
function writeAgentDecisionRecords(storePath, records = []) {
  const pathValue = nonEmptyString(storePath)
  if (!pathValue) throw fail('PROSE_PATCH_AGENT_STORE_REQUIRED', 'storePath is required')
  let written = 0
  let duplicates = 0
  for (const record of records) {
    const result = appendDecisionRecord(pathValue, record, {write: true})
    if (result.appended) written += 1
    else if (result.duplicate) duplicates += 1
  }
  return {path: pathValue, records: records.length, written, duplicates}
}

function formatDuration(ms) {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return '0ms'
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)}ms`
}

/** Render the shared agent stage results + pending list for the refresh PR
 * body. Off report returns an empty list so the markdown stays byte-identical
 * when the agent stage is disabled. */
function renderProsePatchAgentMarkdown(report, {
  title = 'Agent (prose-patch)',
  storeSummary = null,
  maxListed = 20,
} = {}) {
  if (!report || report.status === 'off') return []
  const lines = ['', `### ${title}`, '']
  const counts = report.counts ?? {}
  lines.push(`- stage: \`${report.stage}\` · mode: \`${report.mode}\` · status: **${report.status}**${report.reason ? ` (${report.reason})` : ''}`)
  if (report.model) lines.push(`- model: \`${report.model}\`${report.replayed ? ` (replayed from ${report.replay?.source ?? 'artifact'})` : ''}`)
  lines.push(`- items: ${counts.items ?? 0} · calls: ${counts.calls ?? 0} · accepted: ${counts.accepted ?? 0} · applied: ${counts.applied ?? 0} · proposals: ${counts.proposals ?? 0} · rejected: ${counts.rejected ?? 0} · pending: ${counts.pending ?? 0}`)
  const usage = report.usage ?? {}
  if ((usage.totalTokens ?? 0) > 0 || (usage.costUsd ?? 0) > 0) {
    lines.push(`- usage: ${usage.totalTokens ?? 0} tokens · cost $${Number(usage.costUsd ?? 0).toFixed(6)}`)
  }
  if (report.deadline?.exhausted) lines.push(`- deadline exhausted after ${formatDuration(report.deadline.deadlineMs)}`)
  if (report.replay?.used) lines.push(`- replay: ${report.replay.source ?? 'inline content'} (${report.replay.lineCount ?? 0} line(s)), zero model calls`)
  if (storeSummary) {
    lines.push(`- decision store: \`${storeSummary.store ?? storeSummary.path}\` (${storeSummary.written ?? 0} written, ${storeSummary.duplicates ?? 0} duplicate(s))`)
  }
  const list = (label, items) => {
    if (!items || items.length === 0) return
    const shown = items.slice(0, maxListed).map(item => `\`${item}\``).join(', ')
    lines.push(`  - ${label}: ${shown}${items.length > maxListed ? ` (+${items.length - maxListed} more in the run artifact)` : ''}`)
  }
  const applied = (report.results?.applied ?? []).map(entry => entry.id).filter(Boolean).sort()
  const proposals = (report.results?.proposals ?? []).map(entry => entry.id).filter(Boolean).sort()
  list(report.mode === 'apply' ? 'applied' : 'proposed', report.mode === 'apply' ? applied : proposals)
  const rejected = (report.results?.rejected ?? [])
    .map(entry => (entry?.id ? `${entry.id} (${entry.reason})` : null))
    .filter(Boolean)
  list('rejected', rejected)
  const pending = (report.results?.pending ?? []).map(entry => `${entry.id} (${entry.reason})`)
  if (pending.length > 0) {
    lines.push(`- pending items (kept in the run artifact and retried on the next run): ${pending.length}`)
    list('pending', pending)
  }
  return lines
}

module.exports = {
  PROSE_PATCH_AGENT_SCOPE,
  PROSE_PATCH_MODES,
  PROSE_PATCH_STAGE_ID,
  buildProsePatchDecisionRecords,
  changedPathsForDecision,
  normalizeProsePatchMode,
  renderProsePatchAgentMarkdown,
  resolveProsePatchAgentSettings,
  stableJson,
  stageConfigFromLane,
  writeAgentDecisionRecords,
}
