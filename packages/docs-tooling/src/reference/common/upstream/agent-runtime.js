'use strict'

// Shared declarative agent stage runtime (US-03 / PR-3).
//
// One runtime owns: batching, max-items/max-batches caps with explicit partial
// overflow pending, deadline/timeout, retries, bounded concurrency, missing-key
// degrade/fail policy, offline replay of a recorded decisions JSONL artifact,
// validation hooks, call events, usage/cost accounting and the standard
// agent-report.json output. Lane adapters only provide prompts, parsing,
// decision validation and (for apply mode) the deterministic applier.
//
// The runtime is pure and network-free: HTTP/gateway code is injected as a
// `client` or `createClient` hook. Replay never calls a client and never writes
// files; artifact writing is an explicit caller action through
// `writeAgentRunArtifacts`, which refuses to overwrite the replay input.

const fs = require('node:fs')
const path = require('node:path')

const {
  DEFAULT_AGENT_LIMITS,
  MISSING_KEY_POLICIES,
  MODES,
  addUsageMetrics,
  createProviderAccount,
  emptyUsageMetrics,
  normalizeAgentLimits,
  normalizeUsageMetrics,
  resolveProviderConfig,
  sanitizeErrorMessage,
} = require('./agent-provider')
const {
  createAgentCandidatesArtifact,
  createAgentProposalsArtifact,
  parseAgentDecisionArtifactJsonl,
  serializeAgentDecisionArtifactJsonl,
  validateAgentReportArtifact,
} = require('./production-schemas')

const RUNTIME_SCHEMA_VERSION = '1.0'

function fail(code, message) {
  const error = new Error(`${code}: ${message}`)
  error.code = code
  return error
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

function defaultSleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function roundCost(value) {
  return Number(Number(value).toFixed(12))
}

/** Declarative stage contract. Required hooks:
 *   renderPrompt({batch, batchIndex, context, lane, scope, stage, mode, attempt})
 *     -> {system?, user} (or a user string)
 *   parse(content, {batch, batchIndex, context, replay, ...})
 *     -> array of decisions | {decisions, rejected?, lines?, errors?}
 * Optional hooks:
 *   validateDecision(decision, context) -> true/undefined | false | {ok, reason?, decision?}
 *   apply({accepted, decisions, items, itemsById, mode, context, replay, ...})
 *     -> {applied?, proposals?} (required when apply mode accepts decisions)
 *   acceptance({accepted, rejected, batch, ...}) -> boolean | {ok, reason?}
 *   decisionId(decision) -> candidate id (default `decision.id`)
 *   defaultMode, missingKey, defaultLimits */
function defineStage(definition) {
  if (!definition || typeof definition !== 'object' || Array.isArray(definition)) {
    throw fail('AGENT_STAGE_INVALID', 'stage definition must be an object')
  }
  const id = nonEmptyString(definition.id)
  if (!id) throw fail('AGENT_STAGE_INVALID', 'stage id must be a non-empty string')
  const renderPrompt = definition.renderPrompt ?? definition.prompt
  if (typeof renderPrompt !== 'function') throw fail('AGENT_STAGE_PROMPT_MISSING', id + ' needs renderPrompt')
  if (typeof definition.parse !== 'function') throw fail('AGENT_STAGE_PARSE_MISSING', id + ' needs parse')
  for (const hook of ['validateDecision', 'apply', 'acceptance', 'decisionId']) {
    if (definition[hook] !== undefined && definition[hook] !== null && typeof definition[hook] !== 'function') {
      throw fail('AGENT_STAGE_HOOK_INVALID', id + '.' + hook + ' must be a function')
    }
  }
  const defaultMode = definition.defaultMode ?? definition.default_mode ?? null
  if (defaultMode !== null && !MODES.includes(defaultMode)) {
    throw fail('AGENT_STAGE_MODE_INVALID', id + ' defaultMode must be one of ' + MODES.join(', '))
  }
  const missingKey = definition.missingKey ?? definition.missing_key ?? null
  if (missingKey !== null && !MISSING_KEY_POLICIES.includes(missingKey)) {
    throw fail('AGENT_STAGE_MISSING_KEY_INVALID', id + ' missingKey must be one of ' + MISSING_KEY_POLICIES.join(', '))
  }
  return Object.freeze({
    ...definition,
    id,
    renderPrompt,
    parse: definition.parse,
    validateDecision: definition.validateDecision ?? null,
    apply: definition.apply ?? null,
    acceptance: definition.acceptance ?? null,
    decisionId: definition.decisionId ?? (decision => decision?.id),
    defaultMode,
    missingKey,
  })
}

function validateItems(items) {
  if (!Array.isArray(items)) throw fail('AGENT_RUNTIME_ITEMS_INVALID', 'items must be an array')
  const seen = new Set()
  for (const item of items) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw fail('AGENT_RUNTIME_ITEM_INVALID', 'each item must be an object')
    }
    const id = nonEmptyString(item.id)
    if (!id) throw fail('AGENT_RUNTIME_ITEM_ID', 'each item needs a non-empty string id')
    if (seen.has(item.id)) throw fail('AGENT_RUNTIME_ITEM_DUPLICATE_ID', item.id)
    seen.add(item.id)
  }
  return items
}

function planRuntimeBatches(items, limits) {
  const batches = []
  let current = []
  let currentBytes = 0
  const pushCurrent = () => {
    if (current.length === 0) return
    batches.push({
      index: batches.length,
      items: current,
      itemIds: current.map(item => item.id),
      bytes: currentBytes,
    })
    current = []
    currentBytes = 0
  }
  for (const item of items) {
    const bytes = Buffer.byteLength(JSON.stringify(item), 'utf8')
    if (bytes > limits.batchBytes) {
      throw fail('AGENT_RUNTIME_ITEM_TOO_LARGE', `${item.id}: ${bytes} > ${limits.batchBytes}; split the item, never truncate it`)
    }
    if (current.length > 0 && (current.length >= limits.batchSize || currentBytes + bytes > limits.batchBytes)) {
      pushCurrent()
    }
    current.push(item)
    currentBytes += bytes
  }
  pushCurrent()
  return batches
}

function selectBatches(items, limits) {
  const overflowPending = []
  let selected = items
  if (items.length > limits.maxItems) {
    if (limits.overflow === 'pending-only') {
      for (const item of items) {
        overflowPending.push({id: item.id, reason: 'pending-over-cap', detail: 'pending-only'})
      }
      return {batches: [], processableItems: [], overflowPending}
    }
    selected = items.slice(0, limits.maxItems)
    for (const item of items.slice(limits.maxItems)) {
      overflowPending.push({id: item.id, reason: 'pending-over-cap', detail: null})
    }
  }
  let batches = planRuntimeBatches(selected, limits)
  if (limits.maxBatches !== null && batches.length > limits.maxBatches) {
    const kept = batches.slice(0, limits.maxBatches)
    for (const batch of batches.slice(limits.maxBatches)) {
      for (const item of batch.items) {
        overflowPending.push({id: item.id, reason: 'pending-over-cap', detail: 'max-batches'})
      }
    }
    batches = kept
  }
  const processableItems = batches.flatMap(batch => batch.items)
  return {batches, processableItems, overflowPending}
}

function normalizeParsedResponse(parsed) {
  if (Array.isArray(parsed)) return {decisions: parsed, rejected: []}
  if (!parsed || typeof parsed !== 'object') {
    throw fail('AGENT_RUNTIME_PARSE_RESULT_INVALID', 'parse must return an array or an object with decisions')
  }
  let decisions
  if (Array.isArray(parsed.decisions)) decisions = parsed.decisions
  else if (Array.isArray(parsed.lines)) decisions = parsed.lines
  else throw fail('AGENT_RUNTIME_PARSE_RESULT_INVALID', 'parse result has no decisions array')
  const rejected = []
  if (Array.isArray(parsed.rejected)) {
    for (const entry of parsed.rejected) {
      if (entry && typeof entry === 'object') {
        rejected.push({id: typeof entry.id === 'string' ? entry.id : null, reason: nonEmptyString(entry.reason) ?? 'parse-error'})
      } else {
        rejected.push({id: null, reason: String(entry ?? 'parse-error')})
      }
    }
  }
  if (Array.isArray(parsed.errors)) {
    for (const entry of parsed.errors) {
      if (entry && typeof entry === 'object') {
        rejected.push({id: typeof entry.id === 'string' ? entry.id : null, reason: nonEmptyString(entry.reason) ?? 'parse-error'})
      } else {
        rejected.push({id: null, reason: String(entry ?? 'parse-error')})
      }
    }
  }
  return {decisions, rejected}
}

function normalizeDecisionValidation(validation, decision) {
  if (validation === undefined || validation === null || validation === true) return {ok: true, decision}
  if (validation === false) return {ok: false, reason: 'validation-failed'}
  if (validation && typeof validation === 'object' && !Array.isArray(validation)) {
    if (validation.ok === false || (validation.ok !== true && validation.decision === undefined)) {
      return {ok: false, reason: nonEmptyString(validation.reason) ?? 'validation-failed'}
    }
    return {ok: true, decision: validation.decision ?? decision}
  }
  return {ok: true, decision}
}

function extractClientResult(result) {
  if (typeof result === 'string') return {content: result, usage: null, costUsd: undefined}
  if (result && typeof result === 'object' && !Array.isArray(result)) {
    const content = typeof result.content === 'string'
      ? result.content
      : typeof result.text === 'string'
        ? result.text
        : null
    if (content === null) throw fail('AGENT_RUNTIME_CLIENT_RESULT_INVALID', 'client result object needs a string content')
    const costUsd = result.costUsd ?? result.cost_usd
    if (costUsd !== undefined && (typeof costUsd !== 'number' || !Number.isFinite(costUsd) || costUsd < 0)) {
      throw fail('AGENT_RUNTIME_CLIENT_RESULT_INVALID', 'client result costUsd must be a non-negative number')
    }
    return {content, usage: result.usage ?? null, costUsd}
  }
  throw fail('AGENT_RUNTIME_CLIENT_RESULT_INVALID', 'client result must be a string or {content, usage?}')
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length)
  let next = 0
  async function runWorker() {
    while (true) {
      const index = next
      next += 1
      if (index >= items.length) return
      results[index] = await worker(items[index], index)
    }
  }
  const workers = Math.max(1, Math.min(limit, items.length))
  await Promise.all(Array.from({length: workers}, () => runWorker()))
  return results
}

function invokeWithTimeout(invoke, timeoutMs) {
  if (timeoutMs === null || timeoutMs === undefined || timeoutMs === Infinity) return Promise.resolve().then(invoke)
  return new Promise((resolve, reject) => {
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      reject(fail('AGENT_RUNTIME_CALL_TIMEOUT', `call exceeded ${timeoutMs}ms`))
    }, Math.max(0, timeoutMs))
    Promise.resolve()
      .then(invoke)
      .then(result => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolve(result)
      }, error => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        reject(error)
      })
  })
}

function renderPromptOrThrow(prompt) {
  if (typeof prompt === 'string') return {system: '', user: prompt}
  if (!prompt || typeof prompt !== 'object' || typeof prompt.user !== 'string') {
    throw fail('AGENT_RUNTIME_PROMPT_INVALID', 'renderPrompt must return {system?, user} with a string user')
  }
  if (prompt.system !== undefined && typeof prompt.system !== 'string') {
    throw fail('AGENT_RUNTIME_PROMPT_INVALID', 'renderPrompt system must be a string')
  }
  return {system: prompt.system ?? '', user: prompt.user}
}

/** Read a recorded `agent-decisions.jsonl` artifact. Pure read: no writes and
 * no network. Every non-empty line must be a JSON object with a non-empty id. */
function readDecisionsArtifact(filePath) {
  const file = nonEmptyString(filePath)
  if (!file) throw fail('AGENT_RUNTIME_REPLAY_PATH', 'decisions artifact path must be a non-empty string')
  const raw = fs.readFileSync(file, 'utf8')
  const records = parseAgentDecisionArtifactJsonl(raw, {label: file})
  const lineCount = raw.split('\n').filter(line => line.trim().length > 0).length
  return {filePath: file, raw, records, lineCount}
}

function resolveWriteTarget(outDir, name) {
  return path.resolve(outDir, name)
}

function pathsReferToSameFile(left, right) {
  if (!left || !right) return false
  const resolveReal = value => {
    try {
      return fs.realpathSync.native(value)
    } catch {
      return path.resolve(value)
    }
  }
  return resolveReal(left) === resolveReal(right)
}

function writeFileAtomic(filePath, content) {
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
      // Best-effort temp cleanup.
    }
    throw error
  }
}

/** Explicit short-term artifact writer. Writes only run artifacts:
 *   agent-candidates.json, agent-report.json, agent-decisions.jsonl and
 *   <stage>.proposals.json. It refuses to overwrite the replay input decisions
 *   artifact and (with `overwrite: false`) refuses existing artifact files. */
function writeAgentRunArtifacts({
  outDir,
  lane,
  stage,
  report,
  candidates,
  proposals,
  truncation,
  replaySourcePath = null,
  overwrite = true,
} = {}) {
  if (!nonEmptyString(outDir)) throw fail('AGENT_RUNTIME_ARTIFACT_OUTDIR', 'outDir is required')
  if (!nonEmptyString(lane)) throw fail('AGENT_RUNTIME_ARTIFACT_LANE', 'lane is required')
  if (!nonEmptyString(stage)) throw fail('AGENT_RUNTIME_ARTIFACT_STAGE', 'stage is required')
  const validatedReport = validateAgentReportArtifact(report)
  const targets = []
  const decisionsPath = resolveWriteTarget(outDir, 'agent-decisions.jsonl')
  const reportPath = resolveWriteTarget(outDir, 'agent-report.json')
  targets.push(['report', reportPath, `${JSON.stringify(validatedReport, null, 2)}\n`])
  targets.push(['decisions', decisionsPath, serializeAgentDecisionArtifactJsonl(validatedReport.decisions)])
  if (candidates !== undefined) {
    const artifact = createAgentCandidatesArtifact({lane, stage, candidates, truncation})
    targets.push(['candidates', resolveWriteTarget(outDir, 'agent-candidates.json'), `${JSON.stringify(artifact, null, 2)}\n`])
  }
  if (proposals !== undefined) {
    const artifact = createAgentProposalsArtifact({lane, stage, proposals})
    targets.push(['proposals', resolveWriteTarget(outDir, `${stage}.proposals.json`), `${JSON.stringify(artifact, null, 2)}\n`])
  }
  for (const [, target] of targets) {
    if (replaySourcePath && pathsReferToSameFile(target, replaySourcePath)) {
      throw fail('AGENT_RUNTIME_REPLAY_OVERWRITE', `${target} is the replay input artifact; refusing to overwrite it`)
    }
  }
  if (overwrite === false) {
    for (const [, target] of targets) {
      if (fs.existsSync(target)) throw fail('AGENT_RUNTIME_ARTIFACT_EXISTS', target)
    }
  }
  const files = {}
  for (const [key, target, content] of targets) {
    writeFileAtomic(target, content)
    files[key] = target
  }
  return {outDir, files}
}

/** Execute one declarative agent stage. See defineStage for adapter hooks and
 * module top for runtime semantics. */
async function runAgentStage(options = {}) {
  if (!options || typeof options !== 'object') throw fail('AGENT_RUNTIME_OPTIONS_INVALID', 'runAgentStage expects an options object')
  const {
    stage: stageInput,
    lane = 'unassigned',
    scope = lane,
    items = [],
    context = {},
    mode: modeOption,
    missingKey: missingKeyOption,
    limits: limitsOption,
    stageConfig = null,
    client: explicitClient,
    createClient,
    provider: providerOption = null,
    account: accountOption,
    pricing = null,
    totalBudgetUsd = null,
    scopeBudgetsUsd = null,
    replayContent = null,
    replayDecisionsPath = null,
    now = () => Date.now(),
    sleep = defaultSleep,
    hooks = {},
    estimateCostUsd = 0,
    secretValues = [],
    accountId,
    env = process.env,
    providerOptions = null,
  } = options

  const stage = defineStage(stageInput)
  const effectiveLane = nonEmptyString(lane) ?? 'unassigned'
  const effectiveScope = nonEmptyString(scope) ?? effectiveLane
  const mode = modeOption ?? stageConfig?.mode ?? stage.defaultMode ?? 'off'
  if (!MODES.includes(mode)) throw fail('AGENT_RUNTIME_MODE_INVALID', `${mode} is not one of ${MODES.join(', ')}`)
  const missingPolicy = missingKeyOption ?? stageConfig?.missingKey ?? stage.missingKey ?? 'degrade'
  if (!MISSING_KEY_POLICIES.includes(missingPolicy)) {
    throw fail('AGENT_RUNTIME_MISSING_KEY_INVALID', `${missingPolicy} is not one of ${MISSING_KEY_POLICIES.join(', ')}`)
  }

  let caps = normalizeAgentLimits(stage.defaultLimits ?? {}, DEFAULT_AGENT_LIMITS)
  if (stageConfig?.limits) caps = normalizeAgentLimits(stageConfig.limits, caps)
  if (limitsOption) caps = normalizeAgentLimits(limitsOption, caps)
  if (typeof estimateCostUsd === 'function') {
    // validated per batch when invoked
  } else if (typeof estimateCostUsd !== 'number' || !Number.isFinite(estimateCostUsd) || estimateCostUsd < 0) {
    throw fail('AGENT_RUNTIME_ESTIMATE_INVALID', 'estimateCostUsd must be a non-negative number or function')
  }

  validateItems(items)
  const itemsByIdAll = new Map(items.map(item => [item.id, item]))
  const knownSecrets = [...(Array.isArray(secretValues) ? secretValues : [])]
  const account = accountOption ?? createProviderAccount({
    accountId: accountId ?? effectiveScope,
    totalBudgetUsd,
    scopeBudgetsUsd: scopeBudgetsUsd ?? (caps.maxCostUsd !== null ? {[effectiveScope]: caps.maxCostUsd} : {}),
    pricing,
    scope: effectiveScope,
    now,
  })
  if (!account || typeof account.checkBudget !== 'function' || typeof account.recordCall !== 'function' || typeof account.snapshot !== 'function') {
    throw fail('AGENT_RUNTIME_ACCOUNT_INVALID', 'account must implement checkBudget/recordCall/snapshot')
  }

  const pendingById = new Map()
  const rejectedEntries = []
  const acceptedEntries = []
  let appliedEntries = []
  let proposalEntries = []
  const callEvents = []
  let liveUsage = emptyUsageMetrics()
  let liveCostUsd = 0
  let batchesExecuted = 0
  let deadlineExhausted = false
  let runModel = null
  let replayUsed = false
  let replaySource = null
  let replayLineCount = 0
  const startedMs = now()

  const setPending = (id, reason, detail = null) => {
    if (!pendingById.has(id)) {
      const entry = {id, reason, ...(detail ? {detail} : {})}
      pendingById.set(id, entry)
      hooks.onPending?.(entry)
    }
  }

  function buildReport({status, reason = null, replay = {used: false, source: null, lineCount: 0}, accepted = acceptedEntries, applied = appliedEntries, rejected = rejectedEntries}) {
    const pending = status === 'off'
      ? []
      : items.map(item => pendingById.get(item.id)).filter(Boolean)
    const usedReplay = Boolean(replay.used)
    const model = runModel ?? explicitClient?.model ?? providerOption?.model ?? stageConfig?.model ?? null
    const document = {
      schemaVersion: RUNTIME_SCHEMA_VERSION,
      lane: effectiveLane,
      scope: effectiveScope,
      stage: stage.id,
      mode,
      status,
      reason: reason ?? null,
      model: typeof model === 'string' && model.length > 0 ? model : null,
      replayed: usedReplay,
      counts: {
        items: items.length,
        batches: batchesExecuted,
        calls: callEvents.length,
        accepted: accepted.length,
        applied: applied.length,
        proposals: proposalEntries.length,
        rejected: rejected.length,
        pending: pending.length,
      },
      usage: {
        inputTokens: liveUsage.inputTokens,
        cachedInputTokens: liveUsage.cachedInputTokens,
        outputTokens: liveUsage.outputTokens,
        totalTokens: liveUsage.totalTokens,
        costUsd: liveCostUsd,
      },
      deadline: {deadlineMs: caps.deadlineMs, exhausted: deadlineExhausted},
      results: {
        accepted,
        applied,
        proposals: proposalEntries,
        pending,
        rejected,
      },
      decisions: accepted.map(entry => entry.decision),
      callEvents,
      replay: {
        used: usedReplay,
        source: replay.source ?? null,
        lineCount: replay.lineCount ?? 0,
      },
      accounting: account.snapshot(),
    }
    return validateAgentReportArtifact(document)
  }

  if (mode === 'off') {
    return buildReport({status: 'off'})
  }
  if (items.length === 0) {
    return buildReport({status: 'skipped', reason: 'no-items'})
  }

  const selection = selectBatches(items, caps)
  for (const overflow of selection.overflowPending) setPending(overflow.id, overflow.reason, overflow.detail)
  const processableItems = selection.processableItems
  const batches = selection.batches
  if (processableItems.length === 0) {
    const allOverflow = items.every(item => pendingById.has(item.id))
    return buildReport({status: 'skipped', reason: allOverflow ? 'pending-only-over-cap' : 'no-processable-items'})
  }
  const processableById = new Map(processableItems.map(item => [item.id, item]))

  const hasReplayContent = replayContent !== null && replayContent !== undefined
  const hasReplayPath = replayDecisionsPath !== null && replayDecisionsPath !== undefined
  if (hasReplayContent && hasReplayPath) {
    throw fail('AGENT_RUNTIME_REPLAY_AMBIGUOUS', 'pass replayContent or replayDecisionsPath, not both')
  }
  replayUsed = hasReplayContent || hasReplayPath

  const deadlineEndMs = startedMs + caps.deadlineMs
  const remainingDeadlineMs = () => deadlineEndMs - now()

  function estimateFor(batch) {
    const raw = typeof estimateCostUsd === 'function'
      ? estimateCostUsd({batch: batch.items, stage, context, scope: effectiveScope, lane: effectiveLane, mode})
      : estimateCostUsd
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) {
      throw fail('AGENT_RUNTIME_ESTIMATE_INVALID', 'estimateCostUsd must resolve to a non-negative number')
    }
    return raw
  }

  function budgetFailure(batch) {
    const estimate = estimateFor(batch)
    const accountCheck = account.checkBudget({scope: effectiveScope, estimatedCostUsd: estimate})
    if (!accountCheck.allowed) {
      return {reason: 'budget-exhausted', detail: accountCheck.reason}
    }
    if (caps.maxCostUsd !== null) {
      const spent = liveCostUsd
      if (spent >= caps.maxCostUsd - 1e-12 || (estimate > 0 && spent + estimate > caps.maxCostUsd + 1e-12)) {
        return {reason: 'budget-exhausted', detail: 'run-max-cost-usd'}
      }
    }
    return null
  }

  async function validateReplayOrLiveDecisions({rawDecisions, parsedRejected, targetItems, targetById, replay, batchIndex, attempt}) {
    const acceptedLocal = []
    const rejectedLocal = []
    for (const entry of parsedRejected ?? []) {
      rejectedLocal.push({id: typeof entry.id === 'string' ? entry.id : null, reason: entry.reason ?? 'parse-error'})
    }
    const localSeen = new Set()
    for (const decision of rawDecisions) {
      if (!decision || typeof decision !== 'object' || Array.isArray(decision)) {
        rejectedLocal.push({id: null, reason: 'invalid-decision'})
        continue
      }
      let id
      try {
        id = stage.decisionId(decision)
      } catch {
        id = null
      }
      if (typeof id !== 'string' || !id || !targetById.has(id)) {
        rejectedLocal.push({id: typeof id === 'string' && id ? id : null, reason: 'unknown-id'})
        continue
      }
      if (localSeen.has(id)) {
        rejectedLocal.push({id, reason: 'duplicate-id'})
        continue
      }
      const item = targetById.get(id)
      let validation
      try {
        validation = stage.validateDecision
          ? await stage.validateDecision(decision, {
              item,
              items: targetItems,
              itemsById: targetById,
              context,
              lane: effectiveLane,
              scope: effectiveScope,
              stage,
              mode,
              batchIndex,
              attempt,
              replay,
            })
          : true
      } catch (error) {
        validation = {ok: false, reason: `validator-error: ${sanitizeErrorMessage(error, {secrets: knownSecrets})}`}
      }
      const normalized = normalizeDecisionValidation(validation, decision)
      if (!normalized.ok) {
        rejectedLocal.push({id, reason: normalized.reason})
        continue
      }
      localSeen.add(id)
      acceptedLocal.push({id, decision: normalized.decision})
    }
    return {accepted: acceptedLocal, rejected: rejectedLocal}
  }

  async function parseResponse(content, {batch, batchIndex, replay, attempt}) {
    const parsed = await stage.parse(content, {
      batch: batch?.items ?? null,
      batchIndex,
      context,
      replay,
      attempt,
      lane: effectiveLane,
      scope: effectiveScope,
      stage,
      mode,
    })
    return normalizeParsedResponse(parsed)
  }

  if (replayUsed) {
    let rawContent = replayContent
    if (hasReplayPath) {
      const artifact = readDecisionsArtifact(replayDecisionsPath)
      rawContent = artifact.raw
      replaySource = artifact.filePath
      replayLineCount = artifact.lineCount
    } else {
      if (typeof rawContent !== 'string') throw fail('AGENT_RUNTIME_REPLAY_CONTENT', 'replayContent must be a string')
      replaySource = null
      replayLineCount = rawContent.split('\n').filter(line => line.trim().length > 0).length
    }
    let parsed
    try {
      parsed = await parseResponse(rawContent, {batch: null, batchIndex: -1, replay: true, attempt: 1})
    } catch (error) {
      throw fail('AGENT_RUNTIME_REPLAY_PARSE', sanitizeErrorMessage(error, {secrets: knownSecrets}))
    }
    const validated = await validateReplayOrLiveDecisions({
      rawDecisions: parsed.decisions,
      parsedRejected: parsed.rejected,
      targetItems: processableItems,
      targetById: processableById,
      replay: true,
      batchIndex: -1,
      attempt: 1,
    })
    acceptedEntries.push(...validated.accepted)
    rejectedEntries.push(...validated.rejected)
    const rejectedReasonById = new Map()
    for (const entry of validated.rejected) {
      if (entry.id && !rejectedReasonById.has(entry.id)) rejectedReasonById.set(entry.id, entry.reason)
    }
    for (const item of processableItems) {
      if (acceptedEntries.some(entry => entry.id === item.id)) continue
      if (pendingById.has(item.id)) continue
      if (rejectedReasonById.has(item.id)) setPending(item.id, 'validation-failed', rejectedReasonById.get(item.id))
      else setPending(item.id, 'omitted-by-model')
    }
    appliedEntries = []
    proposalEntries = []
    if (mode === 'proposals') {
      proposalEntries = acceptedEntries.map(entry => ({id: entry.id, decision: entry.decision}))
    } else if (mode === 'apply') {
      if (acceptedEntries.length > 0 && typeof stage.apply !== 'function') {
        throw fail('AGENT_RUNTIME_APPLY_HOOK_MISSING', `${stage.id} has no apply hook for apply mode`)
      }
      if (typeof stage.apply === 'function' && acceptedEntries.length > 0) {
        const outcome = await stage.apply({
          accepted: acceptedEntries,
          decisions: acceptedEntries.map(entry => entry.decision),
          items: processableItems,
          itemsById: processableById,
          mode,
          context,
          lane: effectiveLane,
          scope: effectiveScope,
          stage,
          replay: true,
          pending: items.map(item => pendingById.get(item.id)).filter(Boolean),
          rejected: rejectedEntries,
        })
        const normalized = normalizeApplyOutcome(outcome)
        appliedEntries = normalized.applied
        proposalEntries = normalized.proposals
      }
    }
    return buildReport({
      status: mode,
      reason: null,
      replay: {used: true, source: replaySource, lineCount: replayLineCount},
    })
  }

  // Live execution: resolve/inject the client without ever logging the key.
  let activeClient = null
  let providerInternal = null
  if (explicitClient !== undefined && explicitClient !== null) {
    if (typeof explicitClient.decide !== 'function') {
      throw fail('AGENT_RUNTIME_CLIENT_INVALID', 'client must implement decide({system, user})')
    }
    activeClient = explicitClient
    runModel = activeClient.model ?? stageConfig?.model ?? null
  } else {
    providerInternal = providerOption
      ? providerOption
      : resolveProviderConfig({
          env,
          scopeConfig: stageConfig ?? {},
          ...(providerOptions ?? {}),
        })
    if (!providerInternal.configured) {
      const missingReason = providerInternal.missing === 'key' ? 'missing-provider-key' : 'provider-not-configured'
      if (missingPolicy === 'fail') {
        const code = providerInternal.missing === 'key' ? 'AGENT_PROVIDER_KEY_MISSING' : 'AGENT_PROVIDER_UNCONFIGURED'
        throw fail(code, providerInternal.reason)
      }
      for (const item of processableItems) setPending(item.id, missingReason, providerInternal.reason)
      return buildReport({status: 'degraded', reason: missingReason})
    }
    if (typeof createClient !== 'function') {
      throw fail('AGENT_RUNTIME_CLIENT_FACTORY_MISSING', 'provider wiring is configured but no createClient hook was injected')
    }
    if (providerInternal.apiKey) knownSecrets.push(providerInternal.apiKey)
    const created = await createClient({
      model: providerInternal.model,
      baseUrl: providerInternal.baseUrl,
      apiKey: providerInternal.apiKey,
      timeoutMs: caps.callTimeoutMs ?? Math.min(caps.deadlineMs, 120000),
      account: 'shared',
    })
    if (!created || typeof created.decide !== 'function') {
      throw fail('AGENT_RUNTIME_CLIENT_INVALID', 'createClient must return a client with decide()')
    }
    activeClient = created
    runModel = activeClient.model ?? providerInternal.model ?? stageConfig?.model ?? null
  }

  async function processBatch(batch) {
    const localEvents = []
    const batchItemsById = new Map(batch.items.map(item => [item.id, item]))
    let lastFailure = null
    let lastRejected = []

    for (let attempt = 1; attempt <= caps.attempts; attempt += 1) {
      if (now() >= deadlineEndMs) {
        deadlineExhausted = true
        lastFailure = {reason: 'deadline', detail: `deadline ${caps.deadlineMs}ms exhausted`}
        break
      }
      const budgetBlock = budgetFailure(batch)
      if (budgetBlock) {
        lastFailure = budgetBlock
        break
      }
      const remaining = remainingDeadlineMs()
      if (remaining <= 0) {
        deadlineExhausted = true
        lastFailure = {reason: 'deadline', detail: `deadline ${caps.deadlineMs}ms exhausted`}
        break
      }
      const timeoutMs = caps.callTimeoutMs === null ? remaining : Math.min(remaining, caps.callTimeoutMs)
      const prompt = renderPromptOrThrow(await stage.renderPrompt({
        batch: batch.items,
        batchIndex: batch.index,
        context,
        lane: effectiveLane,
        scope: effectiveScope,
        stage,
        mode,
        attempt,
      }))
      const startedAtMs = now()
      let rawResult = null
      let callError = null
      let timedOut = false
      try {
        rawResult = await invokeWithTimeout(() => activeClient.decide({
          system: prompt.system,
          user: prompt.user,
          batchIndex: batch.index,
          attempt,
          timeoutMs,
          stage: stage.id,
          lane: effectiveLane,
          scope: effectiveScope,
          context,
        }), timeoutMs)
      } catch (error) {
        callError = error
        timedOut = error?.code === 'AGENT_RUNTIME_CALL_TIMEOUT'
      }
      const endedMs = now()
      const durationMs = Math.max(0, Math.round(endedMs - startedAtMs))
      let content = null
      let normalizedUsage = emptyUsageMetrics()
      let costUsd = 0
      if (!callError) {
        try {
          const extracted = extractClientResult(rawResult)
          content = extracted.content
          normalizedUsage = normalizeUsageMetrics(extracted.usage)
          costUsd = extracted.costUsd !== undefined
            ? roundCost(extracted.costUsd)
            : (typeof account.costForUsage === 'function' ? roundCost(account.costForUsage(normalizedUsage)) : 0)
        } catch (error) {
          callError = error
          content = null
        }
      }
      if (callError) {
        normalizedUsage = emptyUsageMetrics()
        costUsd = 0
      }
      const eventError = callError ? sanitizeErrorMessage(callError, {secrets: knownSecrets}) : null
      account.recordCall({
        scope: effectiveScope,
        stage: stage.id,
        batchIndex: batch.index,
        attempt,
        status: callError ? 'error' : 'ok',
        model: runModel,
        usage: normalizedUsage,
        costUsd,
      })
      liveUsage = addUsageMetrics(liveUsage, normalizedUsage)
      liveCostUsd = roundCost(liveCostUsd + costUsd)
      const event = {
        stage: stage.id,
        scope: effectiveScope,
        batchIndex: batch.index,
        attempt,
        startedAt: new Date(startedAtMs).toISOString(),
        durationMs,
        status: callError ? (timedOut ? 'timeout' : 'error') : 'ok',
        model: typeof runModel === 'string' && runModel.length > 0 ? runModel : null,
        error: eventError,
        usage: {...normalizedUsage, costUsd},
        costUsd,
      }
      localEvents.push(event)
      hooks.onCall?.(event)

      if (callError) {
        if (timedOut) deadlineExhausted = true
        lastFailure = {
          reason: timedOut ? 'deadline' : 'gateway-error',
          detail: eventError,
        }
        lastRejected = []
        if (attempt < caps.attempts) {
          hooks.onRetry?.({
            stage: stage.id,
            scope: effectiveScope,
            lane: effectiveLane,
            batchIndex: batch.index,
            attempt,
            reason: lastFailure.reason,
            detail: lastFailure.detail,
          })
          if (caps.retryDelayMs > 0) await sleep(caps.retryDelayMs)
          continue
        }
        break
      }

      let parsed
      try {
        parsed = await parseResponse(content, {batch, batchIndex: batch.index, replay: false, attempt})
      } catch (error) {
        lastFailure = {reason: 'parse-error', detail: sanitizeErrorMessage(error, {secrets: knownSecrets})}
        lastRejected = []
        if (attempt < caps.attempts) {
          hooks.onRetry?.({
            stage: stage.id,
            scope: effectiveScope,
            lane: effectiveLane,
            batchIndex: batch.index,
            attempt,
            reason: lastFailure.reason,
            detail: lastFailure.detail,
          })
          if (caps.retryDelayMs > 0) await sleep(caps.retryDelayMs)
          continue
        }
        break
      }

      const validated = await validateReplayOrLiveDecisions({
        rawDecisions: parsed.decisions,
        parsedRejected: parsed.rejected,
        targetItems: batch.items,
        targetById: batchItemsById,
        replay: false,
        batchIndex: batch.index,
        attempt,
      })
      lastRejected = validated.rejected
      let acceptedEnough = validated.accepted.length >= Math.ceil(batch.items.length * caps.acceptanceFloor)
      let acceptanceReason = null
      if (acceptedEnough && typeof stage.acceptance === 'function') {
        try {
          const verdict = await stage.acceptance({
            accepted: validated.accepted,
            decisions: validated.accepted.map(entry => entry.decision),
            rejected: validated.rejected,
            batch: batch.items,
            context,
            lane: effectiveLane,
            scope: effectiveScope,
            stage,
            mode,
            batchIndex: batch.index,
            attempt,
            replay: false,
          })
          if (verdict === false || verdict?.ok === false) {
            acceptedEnough = false
            acceptanceReason = nonEmptyString(verdict?.reason) ?? 'low-acceptance'
          }
        } catch (error) {
          acceptedEnough = false
          acceptanceReason = `acceptance-error: ${sanitizeErrorMessage(error, {secrets: knownSecrets})}`
        }
      }
      if (!acceptedEnough) {
        lastFailure = {
          reason: acceptanceReason ?? 'low-acceptance',
          detail: `accepted ${validated.accepted.length}/${batch.items.length} below floor ${caps.acceptanceFloor}`,
        }
        if (attempt < caps.attempts) {
          hooks.onRetry?.({
            stage: stage.id,
            scope: effectiveScope,
            lane: effectiveLane,
            batchIndex: batch.index,
            attempt,
            reason: lastFailure.reason,
            detail: lastFailure.detail,
          })
          if (caps.retryDelayMs > 0) await sleep(caps.retryDelayMs)
          continue
        }
        break
      }
      return {
        status: 'ok',
        batch,
        accepted: validated.accepted,
        rejected: validated.rejected,
        events: localEvents,
      }
    }
    return {
      status: 'failed',
      batch,
      failure: lastFailure ?? {reason: 'gateway-error', detail: null},
      rejected: lastRejected,
      events: localEvents,
    }
  }

  // Budget guardrails must never race between concurrent batches: when a
  // total/scope/run budget is configured, admit calls one at a time so every
  // pre-call check sees the recorded cost of the previous call.
  const accountBudgets = account.snapshot()?.budgets ?? {}
  const hasBudgetGuardrail = caps.maxCostUsd !== null
    || (accountBudgets.totalUsd !== null && accountBudgets.totalUsd !== undefined)
    || Object.values(accountBudgets.byScope ?? {}).some(value => value !== null && value !== undefined)
  const effectiveConcurrency = hasBudgetGuardrail ? 1 : caps.maxConcurrency
  const outcomes = await mapWithConcurrency(batches, effectiveConcurrency, processBatch)
  batchesExecuted = outcomes.length
  for (const outcome of outcomes) {
    callEvents.push(...outcome.events)
    rejectedEntries.push(...(outcome.rejected ?? []))
    if (outcome.status === 'ok') {
      for (const entry of outcome.accepted) {
        acceptedEntries.push(entry)
        pendingById.delete(entry.id)
      }
    } else {
      for (const item of outcome.batch.items) {
        setPending(item.id, outcome.failure.reason, outcome.failure.detail ?? null)
      }
    }
  }
  const rejectedReasonById = new Map()
  for (const entry of rejectedEntries) {
    if (entry.id && !rejectedReasonById.has(entry.id)) rejectedReasonById.set(entry.id, entry.reason)
  }
  for (const item of processableItems) {
    if (acceptedEntries.some(entry => entry.id === item.id)) continue
    if (pendingById.has(item.id)) continue
    if (rejectedReasonById.has(item.id)) setPending(item.id, 'validation-failed', rejectedReasonById.get(item.id))
    else setPending(item.id, 'omitted-by-model')
  }

  if (mode === 'proposals') {
    proposalEntries = acceptedEntries.map(entry => ({id: entry.id, decision: entry.decision}))
  } else if (mode === 'apply') {
    if (acceptedEntries.length > 0 && typeof stage.apply !== 'function') {
      throw fail('AGENT_RUNTIME_APPLY_HOOK_MISSING', `${stage.id} has no apply hook for apply mode`)
    }
    if (typeof stage.apply === 'function' && acceptedEntries.length > 0) {
      const outcome = await stage.apply({
        accepted: acceptedEntries,
        decisions: acceptedEntries.map(entry => entry.decision),
        items: processableItems,
        itemsById: processableById,
        mode,
        context,
        lane: effectiveLane,
        scope: effectiveScope,
        stage,
        replay: false,
        pending: items.map(item => pendingById.get(item.id)).filter(Boolean),
        rejected: rejectedEntries,
      })
      const normalized = normalizeApplyOutcome(outcome)
      appliedEntries = normalized.applied
      proposalEntries = normalized.proposals
    }
  }

  const allPending = processableItems.every(item => pendingById.has(item.id))
  const degraded = acceptedEntries.length === 0 && processableItems.length > 0 && allPending
  const failureReasons = new Set(processableItems.filter(item => pendingById.has(item.id)).map(item => pendingById.get(item.id).reason))
  const liveReason = degraded ? ([...failureReasons][0] ?? 'all-items-pending') : null
  return buildReport({
    status: degraded ? 'degraded' : mode,
    reason: liveReason,
    replay: {used: false, source: null, lineCount: 0},
  })
}

function normalizeApplyOutcome(outcome) {
  if (Array.isArray(outcome)) return {applied: outcome.map(normalizeApplyEntry), proposals: []}
  if (!outcome || typeof outcome !== 'object') {
    throw fail('AGENT_RUNTIME_APPLY_RESULT_INVALID', 'apply hook must return {applied, proposals} or an array')
  }
  const applied = outcome.applied === undefined ? [] : outcome.applied
  const proposals = outcome.proposals === undefined ? [] : outcome.proposals
  if (!Array.isArray(applied) || !Array.isArray(proposals)) {
    throw fail('AGENT_RUNTIME_APPLY_RESULT_INVALID', 'apply hook applied/proposals must be arrays')
  }
  return {applied: applied.map(normalizeApplyEntry), proposals: proposals.map(normalizeApplyEntry)}
}

function normalizeApplyEntry(entry) {
  if (typeof entry === 'string' && entry.length > 0) return {id: entry}
  if (entry && typeof entry === 'object' && typeof entry.id === 'string' && entry.id.length > 0) return {...entry}
  throw fail('AGENT_RUNTIME_APPLY_RESULT_INVALID', 'apply entries must be {id} objects')
}

module.exports = {
  RUNTIME_SCHEMA_VERSION,
  defineStage,
  mapWithConcurrency,
  normalizeParsedResponse,
  planRuntimeBatches,
  readDecisionsArtifact,
  resolveWriteTarget,
  runAgentStage,
  selectBatches,
  writeAgentRunArtifacts,
}
