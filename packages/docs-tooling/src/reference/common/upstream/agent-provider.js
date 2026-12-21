'use strict'

// Shared LLM provider credential/account resolution (US-03 / PR-3, D6).
//
// One shared account and one shared credential chain serve every cloud-only
// generated-reference lane and every manual-oriented shared-docs group. A
// scope/lane config may override the mode, enabled stages, model id and limits
// inside that account; it never declares a second credential or a second
// billing account. The resolved wiring keeps `apiKey` internal — use
// `publicProviderWiring()` for reports/artifacts so a secret can never leak.
//
// Pure and network-free: no logging and no HTTP calls happen here.

const DEFAULT_KEY_ENV_CHAIN = Object.freeze(['AGENTIC_PROVIDER_API_KEY', 'DEEPSEEK_API_KEY'])
const DEFAULT_MODEL_ENV_CHAIN = Object.freeze(['REST_UPSTREAM_AGENT_MODEL', 'AGENTIC_TRANSLATION_MODEL'])
const DEFAULT_BASE_URL_ENV_CHAIN = Object.freeze([
  'REST_UPSTREAM_AGENT_BASE_URL',
  'AGENTIC_BASE_URL',
  'DEEPSEEK_BASE_URL',
])
const MODEL_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:/-]*$/u
const MODES = Object.freeze(['off', 'proposals', 'apply'])
const MISSING_KEY_POLICIES = Object.freeze(['degrade', 'fail'])
const OVERFLOW_POLICIES = Object.freeze(['process-partial-with-pending', 'pending-only'])

const DEFAULT_AGENT_LIMITS = Object.freeze({
  maxItems: 60,
  maxBatches: null,
  batchSize: 10,
  batchBytes: 40 * 1024,
  attempts: 2,
  deadlineMs: 10 * 60 * 1000,
  maxConcurrency: 1,
  acceptanceFloor: 0,
  retryDelayMs: 0,
  maxCostUsd: null,
  overflow: 'process-partial-with-pending',
  callTimeoutMs: null,
})

function fail(code, message) {
  throw new Error(`${code}: ${message}`)
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

function firstEnv(chain, env) {
  for (const name of chain) {
    const value = typeof env?.[name] === 'string' && env[name].trim().length > 0 ? env[name].trim() : null
    if (value) return {name, value}
  }
  return null
}

/** Resolve the shared provider wiring using the D6 fallback chain:
 *   key:       AGENTIC_PROVIDER_API_KEY -> DEEPSEEK_API_KEY
 *   model:     scope/run model override -> REST_UPSTREAM_AGENT_MODEL -> AGENTIC_TRANSLATION_MODEL
 *   base URL:  scope/run override -> REST_UPSTREAM_AGENT_BASE_URL -> AGENTIC_BASE_URL -> DEEPSEEK_BASE_URL
 * A caller may pass `apiKeyEnv` (existing CLI compatibility) to read one named
 * env var explicitly; shared runtime callers omit it and get the common chain.
 */
function resolveProviderConfig({
  env = process.env,
  scopeConfig = {},
  model,
  baseUrl,
  apiKey,
  apiKeyEnv,
  modelEnvChain = DEFAULT_MODEL_ENV_CHAIN,
  baseUrlEnvChain = DEFAULT_BASE_URL_ENV_CHAIN,
  keyEnvChain,
} = {}) {
  const effectiveEnv = env ?? {}
  const explicitModel = nonEmptyString(model) ?? nonEmptyString(scopeConfig.model)
  const modelSource = explicitModel
    ? (nonEmptyString(model) ? 'override' : 'scope-config')
    : null
  const resolvedModel = explicitModel ?? firstEnv(modelEnvChain, effectiveEnv)?.value ?? null
  const resolvedModelEnv = explicitModel ? modelSource : firstEnv(modelEnvChain, effectiveEnv)?.name ?? null

  const explicitBaseUrl = nonEmptyString(baseUrl) ?? nonEmptyString(scopeConfig.baseUrl)
  const baseUrlSource = explicitBaseUrl
    ? (nonEmptyString(baseUrl) ? 'override' : 'scope-config')
    : null
  const resolvedBaseUrl = explicitBaseUrl ?? firstEnv(baseUrlEnvChain, effectiveEnv)?.value ?? null
  const resolvedBaseUrlEnv = explicitBaseUrl ? baseUrlSource : firstEnv(baseUrlEnvChain, effectiveEnv)?.name ?? null

  const explicitApiKey = nonEmptyString(apiKey)
  const resolvedApiKeyEnvName = nonEmptyString(apiKeyEnv) ?? nonEmptyString(scopeConfig.apiKeyEnv)
  const effectiveKeyChain = resolvedApiKeyEnvName ? [resolvedApiKeyEnvName] : (keyEnvChain ?? DEFAULT_KEY_ENV_CHAIN)
  const envKey = explicitApiKey ? null : firstEnv(effectiveKeyChain, effectiveEnv)
  const resolvedApiKey = explicitApiKey ?? envKey?.value ?? null
  const resolvedKeySource = explicitApiKey ? 'argument' : envKey?.name ?? null
  const keyDescription = effectiveKeyChain.join(' -> ')

  const base = {
    account: 'shared',
    apiKeyEnv: resolvedKeySource,
    keySource: resolvedKeySource,
    modelSource: resolvedModelEnv,
    baseUrlSource: resolvedBaseUrlEnv,
    model: resolvedModel,
    baseUrl: resolvedBaseUrl,
  }
  if (!resolvedApiKey) {
    return {...base, configured: false, missing: 'key', reason: `gateway key ${keyDescription} is not set`}
  }
  if (!resolvedModel) {
    return {...base, configured: false, missing: 'model', reason: `gateway model is not set (${modelEnvChain.join(' -> ')})`}
  }
  if (!MODEL_ID_PATTERN.test(resolvedModel)) {
    return {...base, configured: false, missing: 'model-id', reason: `gateway model id is not a plain id: ${JSON.stringify(resolvedModel).slice(0, 60)}`}
  }
  if (!resolvedBaseUrl) {
    return {...base, configured: false, missing: 'baseUrl', reason: `gateway base URL is not set (${baseUrlEnvChain.join(' -> ')})`}
  }
  if (!/^https?:\/\//u.test(resolvedBaseUrl)) {
    return {...base, configured: false, missing: 'base-url', reason: 'gateway base URL must be an http(s) URL'}
  }
  return {
    ...base,
    configured: true,
    model: resolvedModel,
    baseUrl: resolvedBaseUrl,
    apiKey: resolvedApiKey,
  }
}

/** Report-safe view of resolved wiring: never includes `apiKey`. */
function publicProviderWiring(wiring) {
  if (!wiring) return null
  const view = {
    configured: wiring.configured === true,
    account: wiring.account ?? 'shared',
    apiKeyEnv: wiring.apiKeyEnv ?? null,
    keySource: wiring.keySource ?? null,
    model: wiring.model ?? null,
    modelSource: wiring.modelSource ?? null,
    baseUrl: wiring.baseUrl ?? null,
    baseUrlSource: wiring.baseUrlSource ?? null,
  }
  if (wiring.configured !== true) {
    view.missing = wiring.missing ?? null
    view.reason = wiring.reason ?? null
  }
  return view
}

function pickLimit(raw, base, camel, snake) {
  if (!raw || typeof raw !== 'object') return base[camel]
  if (raw[camel] !== undefined) return raw[camel]
  if (raw[snake] !== undefined) return raw[snake]
  return base[camel]
}

function requirePositiveInteger(value, label) {
  if (!Number.isInteger(value) || value <= 0) fail('AGENT_LIMITS_INVALID', `${label} must be a positive integer`)
  return value
}

function requireNonNegativeInteger(value, label) {
  if (!Number.isInteger(value) || value < 0) fail('AGENT_LIMITS_INVALID', `${label} must be a non-negative integer`)
  return value
}

function normalizeOptionalNonNegativeNumber(value, label) {
  if (value === null || value === undefined) return null
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    fail('AGENT_LIMITS_INVALID', `${label} must be null or a non-negative number`)
  }
  return value
}

/** Normalize shared runtime limits, accepting both camelCase and the YAML
 * snake_case spellings. `base` lets per-stage limits inherit the scope limits
 * without unspecified keys falling back to global defaults. */
function normalizeAgentLimits(limits = {}, base = DEFAULT_AGENT_LIMITS) {
  const raw = limits ?? {}
  if (typeof raw !== 'object' || Array.isArray(raw)) fail('AGENT_LIMITS_INVALID', 'limits must be an object')
  const resolved = {
    maxItems: pickLimit(raw, base, 'maxItems', 'max_items'),
    maxBatches: pickLimit(raw, base, 'maxBatches', 'max_batches'),
    batchSize: pickLimit(raw, base, 'batchSize', 'batch_size'),
    batchBytes: pickLimit(raw, base, 'batchBytes', 'batch_bytes'),
    attempts: pickLimit(raw, base, 'attempts', 'retries'),
    deadlineMs: pickLimit(raw, base, 'deadlineMs', 'deadline_ms'),
    maxConcurrency: pickLimit(raw, base, 'maxConcurrency', 'max_concurrency'),
    acceptanceFloor: pickLimit(raw, base, 'acceptanceFloor', 'acceptance_floor'),
    retryDelayMs: pickLimit(raw, base, 'retryDelayMs', 'retry_delay_ms'),
    maxCostUsd: pickLimit(raw, base, 'maxCostUsd', 'max_cost_usd'),
    overflow: pickLimit(raw, base, 'overflow', 'overflow'),
    callTimeoutMs: pickLimit(raw, base, 'callTimeoutMs', 'call_timeout_ms'),
  }
  requirePositiveInteger(resolved.maxItems, 'maxItems')
  if (resolved.maxBatches !== null && resolved.maxBatches !== undefined) {
    requirePositiveInteger(resolved.maxBatches, 'maxBatches')
  } else {
    resolved.maxBatches = null
  }
  requirePositiveInteger(resolved.batchSize, 'batchSize')
  requirePositiveInteger(resolved.batchBytes, 'batchBytes')
  requirePositiveInteger(resolved.attempts, 'attempts')
  requireNonNegativeInteger(resolved.deadlineMs, 'deadlineMs')
  requirePositiveInteger(resolved.maxConcurrency, 'maxConcurrency')
  if (typeof resolved.acceptanceFloor !== 'number' || !Number.isFinite(resolved.acceptanceFloor) || resolved.acceptanceFloor < 0 || resolved.acceptanceFloor > 1) {
    fail('AGENT_LIMITS_INVALID', 'acceptanceFloor must be a number between 0 and 1')
  }
  requireNonNegativeInteger(resolved.retryDelayMs, 'retryDelayMs')
  resolved.maxCostUsd = normalizeOptionalNonNegativeNumber(resolved.maxCostUsd, 'maxCostUsd')
  if (!OVERFLOW_POLICIES.includes(resolved.overflow)) {
    fail('AGENT_LIMITS_INVALID', `overflow must be one of ${OVERFLOW_POLICIES.join(', ')}`)
  }
  if (resolved.callTimeoutMs !== null && resolved.callTimeoutMs !== undefined) {
    requirePositiveInteger(resolved.callTimeoutMs, 'callTimeoutMs')
  } else {
    resolved.callTimeoutMs = null
  }
  return resolved
}

function normalizeMode(value, label) {
  if (!MODES.includes(value)) fail('AGENT_SCOPE_MODE_INVALID', `${label} must be one of ${MODES.join(', ')}`)
  return value
}

function normalizeMissingKeyPolicy(value, label) {
  if (!MISSING_KEY_POLICIES.includes(value)) {
    fail('AGENT_SCOPE_MISSING_KEY_INVALID', `${label} must be one of ${MISSING_KEY_POLICIES.join(', ')}`)
  }
  return value
}

/** Resolve per-scope knobs from declarative scope config + optional env
 * variables. Per-scope config can only shape execution inside the shared
 * account (mode, enabled stages, model override, limits, missing-key policy);
 * it cannot introduce credentials. `modeVar`/`mode_var` and `limitsVar`/
 * `limits_var` (max-items override) mirror the lane.yaml workflow variables;
 * an invalid limits env value falls back to the configured limit. */
function resolveScopeKnobs({scopeConfig = {}, env = process.env, scope = scopeConfig.id || 'scope'} = {}) {
  const effectiveEnv = env ?? {}
  const modeEnvName = nonEmptyString(scopeConfig.modeVar) ?? nonEmptyString(scopeConfig.mode_var)
  const envMode = modeEnvName ? nonEmptyString(effectiveEnv[modeEnvName]) : null
  const rawMode = envMode ?? scopeConfig.mode ?? 'off'
  const mode = normalizeMode(rawMode, `${scope} mode`)

  const scopeLimits = normalizeAgentLimits(scopeConfig.limits ?? {}, DEFAULT_AGENT_LIMITS)
  const limitsVar = nonEmptyString(scopeConfig.limitsVar) ?? nonEmptyString(scopeConfig.limits_var)
  if (limitsVar) {
    const rawLimit = nonEmptyString(effectiveEnv[limitsVar])
    if (rawLimit && /^[0-9]+$/u.test(rawLimit)) {
      const parsed = Number(rawLimit)
      if (Number.isInteger(parsed) && parsed > 0) scopeLimits.maxItems = parsed
    }
  }

  const scopeModel = nonEmptyString(scopeConfig.model)
  const scopeMissingKey = normalizeMissingKeyPolicy(
    scopeConfig.missingKey ?? scopeConfig.missing_key ?? 'degrade',
    `${scope} missingKey`,
  )
  const budgetRaw = scopeConfig.budgetUsd ?? scopeConfig.budget_usd
  const budgetUsd = budgetRaw === undefined ? (scopeLimits.maxCostUsd ?? null) : normalizeOptionalNonNegativeNumber(budgetRaw, `${scope} budgetUsd`)

  const stages = []
  const seenStageIds = new Set()
  for (const entry of scopeConfig.stages ?? []) {
    const stage = typeof entry === 'string' ? {id: entry} : entry
    if (!stage || typeof stage !== 'object') fail('AGENT_SCOPE_STAGE_INVALID', `${scope} stages must be ids or objects`)
    const id = nonEmptyString(stage.id)
    if (!id) fail('AGENT_SCOPE_STAGE_INVALID', `${scope} stage id must be a non-empty string`)
    if (seenStageIds.has(id)) fail('AGENT_SCOPE_STAGE_DUPLICATE', `${scope} stage id ${id}`)
    seenStageIds.add(id)
    const stageModeEnvName = nonEmptyString(stage.modeVar) ?? nonEmptyString(stage.mode_var)
    const envStageMode = stageModeEnvName ? nonEmptyString(effectiveEnv[stageModeEnvName]) : null
    const stageMode = normalizeMode(envStageMode ?? stage.mode ?? mode, `${scope}/${id} mode`)
    const enabled = typeof stage.enabled === 'boolean' ? stage.enabled : stageMode !== 'off'
    const stageLimits = normalizeAgentLimits(stage.limits ?? {}, scopeLimits)
    const stageLimitsEnvName = nonEmptyString(stage.limitsVar) ?? nonEmptyString(stage.limits_var)
    if (stageLimitsEnvName) {
      const rawLimit = nonEmptyString(effectiveEnv[stageLimitsEnvName])
      if (rawLimit && /^[0-9]+$/u.test(rawLimit)) {
        const parsed = Number(rawLimit)
        if (Number.isInteger(parsed) && parsed > 0) stageLimits.maxItems = parsed
      }
    }
    const stageMissingKey = normalizeMissingKeyPolicy(
      stage.missingKey ?? stage.missing_key ?? scopeMissingKey,
      `${scope}/${id} missingKey`,
    )
    stages.push({
      id,
      enabled,
      mode: stageMode,
      model: nonEmptyString(stage.model) ?? scopeModel ?? null,
      missingKey: stageMissingKey,
      limits: stageLimits,
      adapter: nonEmptyString(stage.adapter) ?? null,
      promptAdapter: nonEmptyString(stage.promptAdapter) ?? nonEmptyString(stage.prompt_adapter) ?? null,
    })
  }

  return {
    scope,
    mode,
    model: scopeModel,
    missingKey: scopeMissingKey,
    limits: scopeLimits,
    budgetUsd,
    stages,
  }
}

function stageKnobs(knobs, stageId) {
  const stage = (knobs?.stages ?? []).find(entry => entry.id === stageId)
  if (!stage) fail('AGENT_SCOPE_STAGE_UNKNOWN', `${knobs?.scope ?? 'scope'} has no stage ${stageId}`)
  return stage
}

function emptyUsageMetrics() {
  return {inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, totalTokens: 0}
}

function normalizeUsageMetrics(usage = {}) {
  const count = value => {
    const numeric = Number(value)
    return Number.isFinite(numeric) && numeric > 0 ? Math.trunc(numeric) : 0
  }
  if (!usage || typeof usage !== 'object') return emptyUsageMetrics()
  const inputTokens = count(usage.inputTokens ?? usage.input_tokens ?? usage.prompt_tokens)
  const cachedInputTokens = count(usage.cachedInputTokens ?? usage.cached_input_tokens ?? usage.prompt_tokens_details?.cached_tokens)
  const outputTokens = count(usage.outputTokens ?? usage.output_tokens ?? usage.completion_tokens)
  const explicitTotal = usage.totalTokens ?? usage.total_tokens
  const totalTokens = explicitTotal === undefined
    ? inputTokens + outputTokens
    : count(explicitTotal)
  return {inputTokens, cachedInputTokens, outputTokens, totalTokens}
}

function addUsageMetrics(left, right) {
  return {
    inputTokens: left.inputTokens + right.inputTokens,
    cachedInputTokens: left.cachedInputTokens + right.cachedInputTokens,
    outputTokens: left.outputTokens + right.outputTokens,
    totalTokens: left.totalTokens + right.totalTokens,
  }
}

function validatePricing(pricing) {
  if (pricing === null || pricing === undefined) return null
  if (typeof pricing === 'function') return pricing
  if (typeof pricing !== 'object' || Array.isArray(pricing)) fail('AGENT_PRICING_INVALID', 'pricing must be an object or function')
  const normalized = pricing.input !== undefined || pricing.cached !== undefined || pricing.output !== undefined
  const input = normalized ? pricing.input : (pricing.inputUsdPerMillion ?? pricing.input_usd_per_million ?? 0)
  const cached = normalized ? pricing.cached : (pricing.cachedInputUsdPerMillion ?? pricing.cached_input_usd_per_million ?? input)
  const output = normalized ? pricing.output : (pricing.outputUsdPerMillion ?? pricing.output_usd_per_million ?? 0)
  for (const [label, value] of [['inputUsdPerMillion', input], ['cachedInputUsdPerMillion', cached], ['outputUsdPerMillion', output]]) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      fail('AGENT_PRICING_INVALID', `pricing.${label} must be a non-negative number`)
    }
  }
  return {input, cached, output}
}

function computeCostUsd(usage, pricing) {
  const normalized = normalizeUsageMetrics(usage)
  const validated = validatePricing(pricing)
  if (validated === null) return 0
  if (typeof validated === 'function') {
    const cost = Number(validated(normalized))
    if (!Number.isFinite(cost) || cost < 0) fail('AGENT_PRICING_INVALID', 'pricing function must return a non-negative number')
    return roundCost(cost)
  }
  const billableInput = Math.max(0, normalized.inputTokens - normalized.cachedInputTokens)
  const cost = (billableInput * validated.input
    + normalized.cachedInputTokens * validated.cached
    + normalized.outputTokens * validated.output) / 1_000_000
  return roundCost(cost)
}

function roundCost(value) {
  return Number(Number(value).toFixed(12))
}

function normalizeBudget(value, label) {
  if (value === null || value === undefined) return null
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    fail('AGENT_BUDGET_INVALID', `${label} must be null or a non-negative number`)
  }
  return value
}

function exceedsBudget(spent, estimated, budget) {
  if (budget === null) return false
  const epsilon = 1e-12
  if (spent >= budget - epsilon) return true
  return estimated > 0 && spent + estimated > budget + epsilon
}

/** Create the shared provider account with per-scope call/usage/cost
 * accounting and total/sub-budget guardrails. All lanes and shared-docs groups
 * can share one account instance; `scope` names the lane/group (for example
 * `rest`, `cloud-sdk`, `shared-docs/python`). Check `checkBudget` before a call
 * and `recordCall` after every attempt. */
function createProviderAccount({
  totalBudgetUsd = null,
  scopeBudgetsUsd = {},
  pricing = null,
  now = () => Date.now(),
  scope,
  accountId = 'shared',
} = {}) {
  const totalBudget = normalizeBudget(totalBudgetUsd, 'totalBudgetUsd')
  const validatedPricing = validatePricing(pricing)
  if (!scopeBudgetsUsd || typeof scopeBudgetsUsd !== 'object' || Array.isArray(scopeBudgetsUsd)) {
    fail('AGENT_BUDGET_INVALID', 'scopeBudgetsUsd must be an object')
  }
  const scopeBudgets = {}
  for (const [name, value] of Object.entries(scopeBudgetsUsd)) {
    const key = nonEmptyString(name)
    if (!key) fail('AGENT_BUDGET_INVALID', 'scope budget names must be non-empty strings')
    scopeBudgets[key] = normalizeBudget(value, `scopeBudgetsUsd.${key}`)
  }
  const defaultScope = nonEmptyString(scope)
  const callsByScope = new Map()
  const total = {calls: 0, usage: emptyUsageMetrics(), costUsd: 0}
  const recordedAt = () => Number(now())

  function ensureScope(name) {
    const key = nonEmptyString(name) ?? defaultScope
    if (!key) fail('AGENT_BUDGET_INVALID', 'scope must be a non-empty string')
    if (!callsByScope.has(key)) callsByScope.set(key, {calls: 0, usage: emptyUsageMetrics(), costUsd: 0})
    return {key, state: callsByScope.get(key)}
  }

  function checkBudget({scope: scopeName, estimatedCostUsd = 0} = {}) {
    if (typeof estimatedCostUsd !== 'number' || !Number.isFinite(estimatedCostUsd) || estimatedCostUsd < 0) {
      fail('AGENT_BUDGET_INVALID', 'estimatedCostUsd must be a non-negative number')
    }
    const {key, state} = ensureScope(scopeName)
    const scopeBudget = scopeBudgets[key] ?? null
    if (exceedsBudget(state.costUsd, estimatedCostUsd, scopeBudget)) {
      return {
        allowed: false,
        reason: 'scope-budget-exhausted',
        scope: key,
        spentUsd: state.costUsd,
        budgetUsd: scopeBudget,
        estimatedCostUsd,
      }
    }
    if (exceedsBudget(total.costUsd, estimatedCostUsd, totalBudget)) {
      return {
        allowed: false,
        reason: 'total-budget-exhausted',
        scope: key,
        spentUsd: total.costUsd,
        budgetUsd: totalBudget,
        estimatedCostUsd,
      }
    }
    return {allowed: true, reason: null, scope: key, spentUsd: state.costUsd, budgetUsd: scopeBudget, estimatedCostUsd}
  }

  function costForUsage(usage) {
    return computeCostUsd(usage, validatedPricing)
  }

  function recordCall(event = {}) {
    if (!event || typeof event !== 'object') fail('AGENT_BUDGET_INVALID', 'recordCall expects an event object')
    const {key, state} = ensureScope(event.scope)
    const usage = normalizeUsageMetrics(event.usage)
    let costUsd
    if (event.costUsd !== undefined && event.costUsd !== null) {
      if (typeof event.costUsd !== 'number' || !Number.isFinite(event.costUsd) || event.costUsd < 0) {
        fail('AGENT_BUDGET_INVALID', 'event.costUsd must be a non-negative number')
      }
      costUsd = roundCost(event.costUsd)
    } else {
      costUsd = costForUsage(usage)
    }
    state.calls += 1
    state.usage = addUsageMetrics(state.usage, usage)
    state.costUsd = roundCost(state.costUsd + costUsd)
    total.calls += 1
    total.usage = addUsageMetrics(total.usage, usage)
    total.costUsd = roundCost(total.costUsd + costUsd)
    return {
      at: recordedAt(),
      scope: key,
      calls: state.calls,
      usage: {...state.usage},
      costUsd: state.costUsd,
      totals: {calls: total.calls, usage: {...total.usage}, costUsd: total.costUsd},
    }
  }

  function snapshot() {
    const names = [...new Set([...Object.keys(scopeBudgets), ...callsByScope.keys()])].sort()
    const scopes = {}
    for (const name of names) {
      const state = callsByScope.get(name) ?? {calls: 0, usage: emptyUsageMetrics(), costUsd: 0}
      const budgetUsd = scopeBudgets[name] ?? null
      scopes[name] = {
        calls: state.calls,
        usage: {...state.usage},
        costUsd: state.costUsd,
        budgetUsd,
        remainingUsd: budgetUsd === null ? null : roundCost(Math.max(0, budgetUsd - state.costUsd)),
      }
    }
    return {
      accountId: nonEmptyString(accountId) ?? 'shared',
      budgets: {
        totalUsd: totalBudget,
        byScope: {...scopeBudgets},
      },
      totals: {
        calls: total.calls,
        usage: {...total.usage},
        costUsd: total.costUsd,
      },
      scopes,
    }
  }

  return {accountId: nonEmptyString(accountId) ?? 'shared', checkBudget, costForUsage, recordCall, snapshot}
}

/** Redact known secret values and Bearer tokens from diagnostic text before it
 * can reach an artifact, report or log line. */
function redactSecrets(text, secrets = []) {
  let output = String(text ?? '')
  for (const secret of secrets) {
    if (typeof secret === 'string' && secret.length > 0) output = output.split(secret).join('[REDACTED]')
  }
  output = output.replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/giu, 'Bearer [REDACTED]')
  return output
}

function sanitizeErrorMessage(error, {secrets = [], maxLength = 300} = {}) {
  const raw = error && typeof error === 'object' && 'message' in error ? error.message : error
  const redacted = redactSecrets(raw === undefined || raw === null ? 'error' : raw, secrets)
  return redacted.length > maxLength ? `${redacted.slice(0, maxLength)}…` : redacted
}

module.exports = {
  DEFAULT_AGENT_LIMITS,
  DEFAULT_BASE_URL_ENV_CHAIN,
  DEFAULT_KEY_ENV_CHAIN,
  DEFAULT_MODEL_ENV_CHAIN,
  MISSING_KEY_POLICIES,
  MODES,
  MODEL_ID_PATTERN,
  OVERFLOW_POLICIES,
  addUsageMetrics,
  computeCostUsd,
  createProviderAccount,
  emptyUsageMetrics,
  firstEnv,
  normalizeAgentLimits,
  normalizeUsageMetrics,
  publicProviderWiring,
  redactSecrets,
  resolveProviderConfig,
  resolveScopeKnobs,
  sanitizeErrorMessage,
  stageKnobs,
}
