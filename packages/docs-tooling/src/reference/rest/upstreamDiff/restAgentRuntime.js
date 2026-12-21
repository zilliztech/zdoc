'use strict'

// REST lane adapter on the shared agent runtime (US-09 / PR-9).
//
// The shared modules own batching, max-items/max-batches overflow, deadline,
// retries, bounded concurrency, budget/cost accounting, missing-provider-key
// degrade/fail policy, offline `--agent-decisions` replay and the standard
// agent artifacts. This module only resolves the declarative REST lane config
// (`rest/lane.yaml`: control-plane vs data-plane sources, stage limits,
// missing-key policy, replay contract) and exposes the small glue the four
// paid REST control-plane stages share. Prompts, response parsers and
// validators stay in `scripts/rest-upstream/*` where they always lived.

const fs = require('node:fs')
const path = require('node:path')

const {
  DEFAULT_AGENT_LIMITS,
  normalizeAgentLimits,
  resolveProviderConfig,
} = require('../../common/upstream/agent-provider')
const {
  defineStage,
  runAgentStage,
  writeAgentRunArtifacts,
} = require('../../common/upstream/agent-runtime')
const {createGatewayClient} = require('../../common/upstream/gateway-client')
const {loadGeneratedLaneConfigs} = require('../../common/upstream/lane-config')
const {parseStagingMode, STAGING_MODES} = require('../../common/upstream/mode')

const REST_LANE_ID = 'rest'
const REST_AGENT_SCOPE = 'rest'
const REST_CONTROL_PLANE_SOURCE = 'zilliz-cloud-control-plane'
const REST_DATA_PLANE_SOURCE = 'milvus-data-plane'
const REST_PAID_STAGE_IDS = Object.freeze([
  'decide-batches',
  'branch-plan',
  'describe-additions',
  'describe-backfill',
  'translate-additions',
])
const REST_TRANSLATION_MODES = Object.freeze(['report', 'stage', 'apply', 'publish'])

// Default per-stage runtime limits layered on top of lane.yaml. `decide-batches`
// and `describe-additions` speak one model call per fragment/entry, so their
// compatibility default batch size is 1 (the lane config can still override
// via CLI/env/options); `attempts` preserves the historical REST retries=3.
const REST_STAGE_DEFAULT_LIMITS = Object.freeze({
  'decide-batches': {batchSize: 1, attempts: 3},
  'branch-plan': {attempts: 3},
  'describe-additions': {batchSize: 1, attempts: 3},
  'describe-backfill': {attempts: 3},
  'translate-additions': {batchSize: 10, attempts: 3},
})

let cachedConfig = null

function fail(code, message) {
  const error = new Error(`${code}: ${message}`)
  error.code = code
  return error
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

function loadRestLaneConfig() {
  if (!cachedConfig) cachedConfig = loadGeneratedLaneConfigs().rest
  return cachedConfig
}

function resetRestLaneConfigCache() {
  cachedConfig = null
}

function listRestSources({config = loadRestLaneConfig()} = {}) {
  const sources = config?.source?.sources
  return Array.isArray(sources) ? sources : []
}

function getRestSourceConfig(sourceId, {config = loadRestLaneConfig()} = {}) {
  const id = nonEmptyString(sourceId)
  if (!id) return null
  return listRestSources({config}).find(source => source.id === id) ?? null
}

function isKnownRestSource(sourceId, options = {}) {
  return getRestSourceConfig(sourceId, options) !== null
}

function restSourceAgents(sourceId, options = {}) {
  const source = getRestSourceConfig(sourceId, options)
  if (!source) return []
  return Array.isArray(source.agents) ? [...source.agents] : []
}

/** True only when the declarative lane config lists the stage on a known source. */
function restStageEnabledForSource(sourceId, stageId, options = {}) {
  if (!nonEmptyString(sourceId)) return true
  const source = getRestSourceConfig(sourceId, options)
  if (!source) return false
  return restSourceAgents(sourceId, options).includes(stageId)
}

function assertRestStageEnabledForSource(sourceId, stageId, options = {}) {
  if (restStageEnabledForSource(sourceId, stageId, options)) return true
  const source = getRestSourceConfig(sourceId, options)
  const surface = source ? source.api_surface : 'unknown-source'
  throw fail(
    'REST_UPSTREAM_STAGE_SOURCE_DISABLED',
    `${stageId} is not an enabled paid agent stage for source ${JSON.stringify(sourceId)} (${surface}); see packages/docs-tooling/src/reference/rest/lane.yaml`,
  )
}

function restStageConfig(stageId, {config = loadRestLaneConfig()} = {}) {
  const stages = Array.isArray(config?.agent?.stages) ? config.agent.stages : []
  const stage = stages.find(entry => entry && entry.id === stageId)
  if (!stage) {
    throw fail('REST_UPSTREAM_STAGE_CONFIG_MISSING', `rest/lane.yaml declares no agent stage ${stageId}`)
  }
  return {...stage, missing_key: stage.missing_key ?? config.agent?.missing_key ?? 'degrade'}
}

function resolveRestMode(value, {fallback = 'apply', allowPublish = false} = {}) {
  if (allowPublish && (value === 'publish' || value === undefined || value === null || value === '')) {
    if (value === 'publish') return 'publish'
  }
  if (value === 'publish') {
    if (allowPublish) return 'publish'
    throw fail('UPSTREAM_STAGING_MODE_UNKNOWN: publish is not a valid REST agent stage mode')
  }
  const normalized = value === undefined || value === null || value === '' ? fallback : value
  return parseStagingMode(normalized, {fallback})
}

function resolveTranslationMode(value, {fallback = 'apply'} = {}) {
  const normalized = value === undefined || value === null || value === '' ? fallback : value
  if (!REST_TRANSLATION_MODES.includes(normalized)) {
    throw fail('REST_UPSTREAM_TRANSLATE_MODE_INVALID', `mode must be one of ${REST_TRANSLATION_MODES.join(', ')}; got ${JSON.stringify(normalized)}`)
  }
  return normalized
}

function runtimeModeForStageMode(mode) {
  return mode === 'report' ? 'proposals' : 'apply'
}

/** `report` degrades a missing provider key into pending; every write mode is fail-closed. */
function missingKeyPolicyForStageMode(mode, stageConfig) {
  if (mode === 'report') return stageConfig?.missing_key === 'fail' ? 'fail' : 'degrade'
  return 'fail'
}

function parseNumericLimit(raw, label, {integer = true, allowZero = false} = {}) {
  const text = String(raw).trim()
  if (!text) return undefined
  if (integer && !/^[0-9]+$/u.test(text)) {
    throw fail('REST_UPSTREAM_LIMIT_INVALID', `${label} must be a non-negative integer: ${JSON.stringify(raw)}`)
  }
  const value = integer ? Number(text) : Number(text)
  if (!Number.isFinite(value) || value < 0 || (!allowZero && value === 0)) {
    throw fail('REST_UPSTREAM_LIMIT_INVALID', `${label} must be a positive number: ${JSON.stringify(raw)}`)
  }
  return value
}

const LIMIT_FLAG_MAP = Object.freeze([
  {flag: 'max-items', env: 'REST_UPSTREAM_AGENT_MAX_ITEMS', key: 'maxItems', integer: true},
  {flag: 'max-batches', env: 'REST_UPSTREAM_AGENT_MAX_BATCHES', key: 'maxBatches', integer: true},
  {flag: 'deadline-ms', env: 'REST_UPSTREAM_AGENT_DEADLINE_MS', key: 'deadlineMs', integer: true},
  {flag: 'batch-size', env: 'REST_UPSTREAM_AGENT_BATCH_SIZE', key: 'batchSize', integer: true},
  {flag: 'batch-bytes', env: 'REST_UPSTREAM_AGENT_BATCH_BYTES', key: 'batchBytes', integer: true},
  {flag: 'max-concurrency', env: 'REST_UPSTREAM_AGENT_MAX_CONCURRENCY', key: 'maxConcurrency', integer: true},
  {flag: 'max-cost-usd', env: 'REST_UPSTREAM_AGENT_MAX_COST_USD', key: 'maxCostUsd', integer: false, allowZero: true},
  {flag: 'call-timeout-ms', env: 'REST_UPSTREAM_AGENT_CALL_TIMEOUT_MS', key: 'callTimeoutMs', integer: true},
  {flag: 'timeout-ms', env: 'REST_UPSTREAM_AGENT_TIMEOUT_MS', key: 'callTimeoutMs', integer: true},
  {flag: 'retries', env: 'REST_UPSTREAM_AGENT_RETRIES', key: 'attempts', integer: true},
])

/** Parse the guardrail flags/env overrides into shared-runtime limit fields. */
function parseLimitOverrides({args = null, env = process.env} = {}) {
  const overrides = {}
  for (const entry of LIMIT_FLAG_MAP) {
    const rawArg = args && typeof args.has === 'function' && args.has(entry.flag) ? args.get(entry.flag) : undefined
    const rawEnv = env?.[entry.env]
    const raw = rawArg !== undefined && rawArg !== 'true' ? rawArg : (rawEnv !== undefined && rawEnv !== '' ? rawEnv : undefined)
    if (raw === undefined) continue
    overrides[entry.key] = parseNumericLimit(raw, entry.flag, {integer: entry.integer, allowZero: entry.allowZero === true})
  }
  if (args && typeof args.has === 'function' && args.has('overflow')) {
    const overflow = args.get('overflow')
    if (!['process-partial-with-pending', 'pending-only'].includes(overflow)) {
      throw fail('REST_UPSTREAM_LIMIT_INVALID', `overflow must be process-partial-with-pending or pending-only: ${JSON.stringify(overflow)}`)
    }
    overrides.overflow = overflow
  }
  return overrides
}

function normalizeExplicitLimits(overrides) {
  if (!overrides || typeof overrides !== 'object') return {}
  const normalized = {...overrides}
  const aliases = {
    max_items: 'maxItems',
    max_batches: 'maxBatches',
    batch_size: 'batchSize',
    batch_bytes: 'batchBytes',
    deadline_ms: 'deadlineMs',
    max_concurrency: 'maxConcurrency',
    max_cost_usd: 'maxCostUsd',
    call_timeout_ms: 'callTimeoutMs',
  }
  for (const [snake, camel] of Object.entries(aliases)) {
    if (normalized[camel] === undefined && normalized[snake] !== undefined) normalized[camel] = normalized[snake]
    delete normalized[snake]
  }
  return normalized
}

/**
 * Merge lane.yaml limits with per-stage compatibility defaults, CLI/env
 * overrides and explicit caller overrides (highest precedence). Every value is
 * validated by the shared normalizer, so an invalid cap fails closed instead
 * of being ignored.
 */
function resolveRestLimits({
  stageId,
  config = loadRestLaneConfig(),
  args = null,
  env = process.env,
  overrides = {},
  legacy = {},
} = {}) {
  let limits = normalizeAgentLimits(config?.agent?.limits ?? {}, DEFAULT_AGENT_LIMITS)
  const stageDefaults = REST_STAGE_DEFAULT_LIMITS[stageId] ?? {}
  limits = normalizeAgentLimits(stageDefaults, limits)
  if (stageId && REST_STAGE_DEFAULT_LIMITS[stageId] === undefined) {
    // Unknown stage still inherits lane limits; callers only invoke declared stages.
  }
  const flagOverrides = parseLimitOverrides({args, env})
  const explicit = {...normalizeExplicitLimits(overrides)}
  if (legacy.retries !== undefined && explicit.attempts === undefined && flagOverrides.attempts === undefined) {
    explicit.attempts = legacy.retries
  }
  if (legacy.timeoutMs !== undefined && explicit.callTimeoutMs === undefined && flagOverrides.callTimeoutMs === undefined) {
    explicit.callTimeoutMs = legacy.timeoutMs
  }
  if (legacy.maxItems !== undefined && explicit.maxItems === undefined && flagOverrides.maxItems === undefined) {
    explicit.maxItems = legacy.maxItems
  }
  if (legacy.batchSize !== undefined && explicit.batchSize === undefined && flagOverrides.batchSize === undefined) {
    explicit.batchSize = legacy.batchSize
  }
  limits = normalizeAgentLimits({...flagOverrides, ...explicit}, limits)
  return limits
}

function buildProviderOptions({model, baseUrl, apiKeyEnv, apiKey, providerOptions = null} = {}) {
  const options = {...(providerOptions ?? {})}
  if (model !== undefined && model !== null && model !== '') options.model = model
  if (baseUrl !== undefined && baseUrl !== null && baseUrl !== '') options.baseUrl = baseUrl
  if (apiKeyEnv !== undefined && apiKeyEnv !== null && apiKeyEnv !== '') options.apiKeyEnv = apiKeyEnv
  if (apiKey !== undefined && apiKey !== null && apiKey !== '') options.apiKey = apiKey
  return options
}

/** Preserve the legacy missing-key error codes when a caller explicitly names
 * a key environment variable (existing CLI contract), while `report` still
 * degrades to pending below. */
function assertLegacyKeyPresentForWriteMode({
  mode,
  apiKeyEnv,
  env = process.env,
  client = null,
  replay = false,
  legacyCode,
  label = 'api',
} = {}) {
  if (mode === 'report' || mode === 'publish' || client || replay) return
  if (!nonEmptyString(apiKeyEnv)) return
  if (!nonEmptyString(env?.[apiKeyEnv])) {
    throw fail(legacyCode, `--api-key-env ${apiKeyEnv} is not set${label ? ` (${label})` : ''}`)
  }
}

function providerConfiguredFor({env = process.env, stageConfig = null, providerOptions = {}} = {}) {
  return resolveProviderConfig({env, scopeConfig: stageConfig ?? {}, ...(providerOptions ?? {})})
}

function readReplayInput(replayPath) {
  const file = nonEmptyString(replayPath)
  if (!file) return null
  if (!fs.existsSync(file)) {
    throw fail('REST_UPSTREAM_REPLAY_MISSING', `agent decisions replay input does not exist: ${file}`)
  }
  const raw = fs.readFileSync(file, 'utf8')
  const lineCount = raw.split('\n').filter(line => line.trim().length > 0).length
  return {path: file, text: raw, lineCount}
}

function assertOutputsDoNotOverwriteReplay({replayPath, outputs = []} = {}) {
  if (!replayPath) return
  const resolveReal = value => {
    try {
      return fs.realpathSync.native(value)
    } catch {
      return path.resolve(value)
    }
  }
  const replay = resolveReal(replayPath)
  for (const output of outputs) {
    if (!output || typeof output !== 'string') continue
    if (resolveReal(output) === replay) {
      throw fail('REST_UPSTREAM_REPLAY_OVERWRITE', `${output} is the agent decisions replay input; refusing to overwrite it`)
    }
  }
}

/**
 * Execute one REST paid stage on the shared runtime. `stageDefinition` is the
 * lane adapter `defineStage` payload (prompt/parse/validators/aply hook);
 * everything else (provider wiring, account/budgets, limits, replay, artifacts)
 * is shared.
 */
async function runRestAgentStage({
  stage: stageDefinition,
  stageId,
  items,
  context = {},
  mode = 'apply',
  sourceId = null,
  config = loadRestLaneConfig(),
  env = process.env,
  client = null,
  createClient = null,
  fetchImpl = null,
  baseUrl,
  apiKeyEnv,
  apiKey,
  model,
  provider = null,
  providerOptions = null,
  limits = null,
  limitArgs = null,
  limitOverrides = {},
  legacyLimits = {},
  account = null,
  accountId,
  pricing = null,
  totalBudgetUsd = null,
  scopeBudgetsUsd = null,
  replayDecisionsPath = null,
  replayContent = null,
  now = () => Date.now(),
  sleep,
  hooks = {},
  estimateCostUsd = 0,
  secretValues = [],
  ensure = null,
} = {}) {
  if (!stageDefinition || typeof stageDefinition !== 'object') {
    throw fail('REST_UPSTREAM_STAGE_DEFINITION_REQUIRED', 'runRestAgentStage requires a stage definition')
  }
  const effectiveStageId = nonEmptyString(stageId) ?? nonEmptyString(stageDefinition.id) ?? 'rest-stage'
  if (sourceId && !restStageEnabledForSource(sourceId, effectiveStageId, {config})) {
    return {skipped: true, reason: 'stage-not-enabled-for-source', sourceId, stage: effectiveStageId, mode}
  }
  const stageConfig = restStageConfig(effectiveStageId, {config})
  const effectiveMode = resolveRestMode(mode, {fallback: 'apply'})
  const runtimeMode = runtimeModeForStageMode(effectiveMode)
  const missingKey = missingKeyPolicyForStageMode(effectiveMode, stageConfig)
  const resolvedLimits = limits
    ? normalizeAgentLimits(normalizeExplicitLimits(limits), normalizeAgentLimits(stageConfig.limits ?? {}, normalizeAgentLimits(config?.agent?.limits ?? {}, DEFAULT_AGENT_LIMITS)))
    : resolveRestLimits({
        stageId: effectiveStageId,
        config,
        args: limitArgs,
        env,
        overrides: limitOverrides,
        legacy: legacyLimits,
      })
  const replayInput = replayDecisionsPath ? readReplayInput(replayDecisionsPath) : null
  if (replayInput && replayContent !== null && replayContent !== undefined) {
    throw fail('AGENT_RUNTIME_REPLAY_AMBIGUOUS', 'pass replayContent or replayDecisionsPath, not both')
  }
  const resolvedProviderOptions = buildProviderOptions({model, baseUrl, apiKeyEnv, apiKey, providerOptions})
  if (ensure) ensure({mode: effectiveMode, stageConfig, limits: resolvedLimits, providerOptions: resolvedProviderOptions})

  const shouldCreateClient = !client && (fetchImpl || createClient)
  const runtimeOptions = {
    stage: defineStage(stageDefinition),
    lane: REST_LANE_ID,
    scope: context?.scope ?? REST_AGENT_SCOPE,
    items,
    context: {...context, restMode: effectiveMode, restStageId: effectiveStageId, sourceId: sourceId ?? context?.sourceId ?? null},
    mode: runtimeMode,
    missingKey,
    limits: resolvedLimits,
    stageConfig: {...stageConfig, model: model ?? stageConfig.model ?? null},
    env,
    provider,
    providerOptions: resolvedProviderOptions,
    account,
    pricing,
    totalBudgetUsd,
    scopeBudgetsUsd,
    replayContent: replayInput ? replayInput.text : replayContent,
    now,
    hooks,
    estimateCostUsd,
    secretValues,
    ...(sleep !== undefined ? {sleep} : {}),
    ...(accountId !== undefined ? {accountId} : {}),
  }
  if (client) {
    runtimeOptions.client = client
  } else if (createClient) {
    runtimeOptions.createClient = createClient
  } else if (fetchImpl) {
    runtimeOptions.createClient = wiring => createGatewayClient({
      model: wiring.model,
      baseUrl: wiring.baseUrl,
      apiKey: wiring.apiKey,
      timeoutMs: wiring.timeoutMs,
      fetchImpl,
    })
  } else {
    runtimeOptions.createClient = wiring => createGatewayClient({
      model: wiring.model,
      baseUrl: wiring.baseUrl,
      apiKey: wiring.apiKey,
      timeoutMs: wiring.timeoutMs,
    })
  }
  const report = await runAgentStage(runtimeOptions)
  if (replayInput) {
    report.replay = {used: true, source: replayInput.path, lineCount: replayInput.lineCount}
  }
  return report
}

function writeRestAgentArtifacts({
  outDir,
  stageId,
  report,
  candidates,
  proposals,
  replaySourcePath = null,
  overwrite = true,
} = {}) {
  return writeAgentRunArtifacts({
    outDir,
    lane: REST_LANE_ID,
    stage: stageId,
    report,
    candidates,
    proposals,
    replaySourcePath,
    overwrite,
  })
}

function writeJsonFile(filePath, value) {
  fs.mkdirSync(path.dirname(path.resolve(filePath)), {recursive: true})
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`)
}

function writeTextFile(filePath, text) {
  fs.mkdirSync(path.dirname(path.resolve(filePath)), {recursive: true})
  fs.writeFileSync(filePath, text)
}

module.exports = {
  REST_AGENT_SCOPE,
  REST_CONTROL_PLANE_SOURCE,
  REST_DATA_PLANE_SOURCE,
  REST_LANE_ID,
  REST_PAID_STAGE_IDS,
  REST_STAGE_DEFAULT_LIMITS,
  REST_TRANSLATION_MODES,
  STAGING_MODES,
  assertLegacyKeyPresentForWriteMode,
  assertOutputsDoNotOverwriteReplay,
  assertRestStageEnabledForSource,
  buildProviderOptions,
  getRestSourceConfig,
  isKnownRestSource,
  listRestSources,
  loadRestLaneConfig,
  missingKeyPolicyForStageMode,
  normalizeExplicitLimits,
  parseLimitOverrides,
  providerConfiguredFor,
  readReplayInput,
  resetRestLaneConfigCache,
  resolveRestLimits,
  resolveRestMode,
  resolveTranslationMode,
  restSourceAgents,
  restStageConfig,
  restStageEnabledForSource,
  runRestAgentStage,
  runtimeModeForStageMode,
  writeJsonFile,
  writeRestAgentArtifacts,
  writeTextFile,
}
