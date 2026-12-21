'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const {
  computeCostUsd,
  createProviderAccount,
  normalizeAgentLimits,
  normalizeUsageMetrics,
  publicProviderWiring,
  redactSecrets,
  resolveProviderConfig,
  resolveScopeKnobs,
  sanitizeErrorMessage,
  stageKnobs,
} = require('./agent-provider')

test('D6 provider resolution uses the shared DEEPSEEK/AGENTIC fallback chain', () => {
  const deepseek = resolveProviderConfig({
    env: {
      DEEPSEEK_API_KEY: 'deepseek-key',
      DEEPSEEK_BASE_URL: 'https://gateway.example/v1',
      AGENTIC_TRANSLATION_MODEL: 'deepseek-chat',
    },
  })
  assert.deepEqual(
    [deepseek.configured, deepseek.model, deepseek.baseUrl, deepseek.apiKey, deepseek.keySource, deepseek.account],
    [true, 'deepseek-chat', 'https://gateway.example/v1', 'deepseek-key', 'DEEPSEEK_API_KEY', 'shared'],
  )
  assert.equal(deepseek.modelSource, 'AGENTIC_TRANSLATION_MODEL')
  assert.equal(deepseek.baseUrlSource, 'DEEPSEEK_BASE_URL')
  const publicView = publicProviderWiring(deepseek)
  assert.equal(Object.hasOwn(publicView, 'apiKey'), false)
  assert.equal(JSON.stringify(publicView).includes('deepseek-key'), false)

  const agenticWins = resolveProviderConfig({
    env: {
      AGENTIC_PROVIDER_API_KEY: 'agentic-key',
      DEEPSEEK_API_KEY: 'deepseek-key',
      REST_UPSTREAM_AGENT_MODEL: 'rest-model',
      AGENTIC_TRANSLATION_MODEL: 'fallback-model',
      REST_UPSTREAM_AGENT_BASE_URL: 'https://rest.example',
      AGENTIC_BASE_URL: 'https://agentic.example',
      DEEPSEEK_BASE_URL: 'https://deepseek.example',
    },
  })
  assert.equal(agenticWins.apiKey, 'agentic-key')
  assert.equal(agenticWins.model, 'rest-model')
  assert.equal(agenticWins.baseUrl, 'https://rest.example')
  assert.equal(agenticWins.apiKeyEnv, 'AGENTIC_PROVIDER_API_KEY')
  assert.equal(agenticWins.modelSource, 'REST_UPSTREAM_AGENT_MODEL')
  assert.equal(agenticWins.baseUrlSource, 'REST_UPSTREAM_AGENT_BASE_URL')

  const scopeOverride = resolveProviderConfig({
    env: {
      AGENTIC_PROVIDER_API_KEY: 'agentic-key',
      REST_UPSTREAM_AGENT_MODEL: 'rest-model',
      REST_UPSTREAM_AGENT_BASE_URL: 'https://rest.example',
    },
    scopeConfig: {model: 'scope-model'},
  })
  assert.equal(scopeOverride.model, 'scope-model')
  assert.equal(scopeOverride.modelSource, 'scope-config')
  assert.equal(scopeOverride.apiKey, 'agentic-key')
})

test('D6 provider resolution reports missing/invalid wiring without leaking credentials', () => {
  const missingKey = resolveProviderConfig({env: {}})
  assert.equal(missingKey.configured, false)
  assert.equal(missingKey.missing, 'key')
  assert.match(missingKey.reason, /AGENTIC_PROVIDER_API_KEY -> DEEPSEEK_API_KEY is not set/)
  assert.equal(Object.hasOwn(missingKey, 'apiKey'), false)

  const missingModel = resolveProviderConfig({env: {DEEPSEEK_API_KEY: 'k'}})
  assert.equal(missingModel.missing, 'model')
  assert.match(missingModel.reason, /REST_UPSTREAM_AGENT_MODEL -> AGENTIC_TRANSLATION_MODEL/)

  const badModel = resolveProviderConfig({env: {DEEPSEEK_API_KEY: 'k', REST_UPSTREAM_AGENT_MODEL: 'bad model!', REST_UPSTREAM_AGENT_BASE_URL: 'https://x'}})
  assert.equal(badModel.missing, 'model-id')

  const missingBase = resolveProviderConfig({env: {DEEPSEEK_API_KEY: 'k', REST_UPSTREAM_AGENT_MODEL: 'm'}})
  assert.equal(missingBase.missing, 'baseUrl')

  const badBase = resolveProviderConfig({env: {DEEPSEEK_API_KEY: 'k', REST_UPSTREAM_AGENT_MODEL: 'm', REST_UPSTREAM_AGENT_BASE_URL: 'ftp://x'}})
  assert.equal(badBase.missing, 'base-url')

  const explicitKeyEnv = resolveProviderConfig({env: {REST_KEY: 'rest-key'}, apiKeyEnv: 'REST_KEY', model: 'm', baseUrl: 'https://x'})
  assert.equal(explicitKeyEnv.configured, true)
  assert.equal(explicitKeyEnv.apiKeyEnv, 'REST_KEY')
})

test('scope knobs normalize mode, staged enablement, model overrides and limits without credentials', () => {
  const config = {
    id: 'cloud-sdk',
    mode: 'proposals',
    model: 'scope-model',
    missing_key: 'degrade',
    limits: {
      max_items: 25,
      batch_size: 5,
      deadline_ms: 1200,
      max_concurrency: 2,
      max_cost_usd: 0.75,
      overflow: 'process-partial-with-pending',
    },
    stages: [
      {id: 'describe-triage', model: 'stage-model', limits: {max_items: 10}},
      {id: 'disabled-stage', mode: 'off'},
      {id: 'explicitly-off', enabled: false},
    ],
  }
  const knobs = resolveScopeKnobs({scopeConfig: config, env: {}})
  assert.equal(knobs.mode, 'proposals')
  assert.equal(knobs.model, 'scope-model')
  assert.equal(knobs.limits.maxItems, 25)
  assert.equal(knobs.limits.deadlineMs, 1200)
  assert.equal(knobs.limits.maxConcurrency, 2)
  assert.equal(knobs.limits.maxCostUsd, 0.75)
  assert.equal(knobs.budgetUsd, 0.75)
  const describeStage = stageKnobs(knobs, 'describe-triage')
  assert.equal(describeStage.enabled, true)
  assert.equal(describeStage.mode, 'proposals')
  assert.equal(describeStage.model, 'stage-model')
  assert.equal(describeStage.limits.maxItems, 10)
  assert.equal(describeStage.limits.deadlineMs, 1200)
  const disabled = stageKnobs(knobs, 'disabled-stage')
  assert.equal(disabled.enabled, false)
  assert.equal(disabled.mode, 'off')
  assert.equal(stageKnobs(knobs, 'explicitly-off').enabled, false)
  assert.throws(() => stageKnobs(knobs, 'missing'), /AGENT_SCOPE_STAGE_UNKNOWN/)

  const envKnobs = resolveScopeKnobs({
    scopeConfig: {
      mode: 'off',
      mode_var: 'CLOUD_SDK_UPSTREAM_AGENT_MODE',
      limits_var: 'CLOUD_SDK_UPSTREAM_AGENT_MAX_ITEMS',
      limits: {maxItems: 60},
    },
    env: {CLOUD_SDK_UPSTREAM_AGENT_MODE: 'apply', CLOUD_SDK_UPSTREAM_AGENT_MAX_ITEMS: '7'},
  })
  assert.equal(envKnobs.mode, 'apply')
  assert.equal(envKnobs.limits.maxItems, 7)

  const invalidEnv = resolveScopeKnobs({
    scopeConfig: {mode: 'proposals', limits_var: 'MAX_ITEMS', limits: {maxItems: 60}},
    env: {MAX_ITEMS: 'not-a-number'},
  })
  assert.equal(invalidEnv.limits.maxItems, 60)
  assert.throws(
    () => resolveScopeKnobs({scopeConfig: {mode: 'watch-the-world-burn'}, env: {}}),
    /AGENT_SCOPE_MODE_INVALID/,
  )
  assert.throws(
    () => normalizeAgentLimits({maxItems: 0}),
    /AGENT_LIMITS_INVALID/,
  )
})

test('provider account computes costs and enforces total and per-scope budget guardrails', () => {
  assert.deepEqual(normalizeUsageMetrics({prompt_tokens: 10, completion_tokens: 5, prompt_tokens_details: {cached_tokens: 2}}), {
    inputTokens: 10,
    cachedInputTokens: 2,
    outputTokens: 5,
    totalTokens: 15,
  })
  assert.equal(computeCostUsd(
    {inputTokens: 1_000_000, cachedInputTokens: 200_000, outputTokens: 1_000_000},
    {inputUsdPerMillion: 2, cachedInputUsdPerMillion: 0.5, outputUsdPerMillion: 4},
  ), 1.6 + 0.1 + 4)

  const account = createProviderAccount({
    accountId: 'docs-shared',
    totalBudgetUsd: 1,
    scopeBudgetsUsd: {rest: 0.5, 'shared-docs/python': 0.25},
    pricing: {inputUsdPerMillion: 1, cachedInputUsdPerMillion: 0.1, outputUsdPerMillion: 2},
  })
  assert.equal(account.checkBudget({scope: 'rest'}).allowed, true)
  account.recordCall({scope: 'rest', usage: {inputTokens: 100_000, outputTokens: 50_000}, apiKey: 'must-not-surface'})
  assert.equal(account.checkBudget({scope: 'rest', estimatedCostUsd: 0.3}).allowed, true)
  const scopeBlocked = account.checkBudget({scope: 'rest', estimatedCostUsd: 0.31})
  assert.equal(scopeBlocked.allowed, false)
  assert.equal(scopeBlocked.reason, 'scope-budget-exhausted')

  account.recordCall({scope: 'shared-docs/python', usage: {inputTokens: 10_000}})
  const totalBlocked = account.checkBudget({scope: 'cloud-sdk', estimatedCostUsd: 0.9})
  assert.equal(totalBlocked.allowed, false)
  assert.equal(totalBlocked.reason, 'total-budget-exhausted')

  const snapshot = account.snapshot()
  assert.equal(snapshot.budgets.totalUsd, 1)
  assert.equal(snapshot.scopes.rest.calls, 1)
  assert.equal(snapshot.scopes.rest.costUsd, 0.2)
  assert.equal(snapshot.scopes.rest.remainingUsd, 0.3)
  assert.equal(snapshot.scopes['shared-docs/python'].calls, 1)
  assert.deepEqual(snapshot.totals.usage, {inputTokens: 110_000, cachedInputTokens: 0, outputTokens: 50_000, totalTokens: 160_000})
  assert.equal(JSON.stringify(snapshot).includes('must-not-surface'), false)

  const zeroBudget = createProviderAccount({totalBudgetUsd: 0})
  assert.equal(zeroBudget.checkBudget({scope: 'rest'}).allowed, false)
  assert.equal(zeroBudget.checkBudget({scope: 'rest'}).reason, 'total-budget-exhausted')

  const boundary = createProviderAccount({scopeBudgetsUsd: {rest: 1}})
  boundary.recordCall({scope: 'rest', costUsd: 0.6})
  assert.equal(boundary.checkBudget({scope: 'rest', estimatedCostUsd: 0.4}).allowed, true)
  assert.equal(boundary.checkBudget({scope: 'rest', estimatedCostUsd: 0.41}).allowed, false)
})

test('secret redaction sanitizes diagnostics', () => {
  assert.equal(redactSecrets('failed with key-123 and Bearer abc.def', ['key-123']), 'failed with [REDACTED] and Bearer [REDACTED]')
  const sanitized = sanitizeErrorMessage(new Error('Authorization: Bearer key-123'), {secrets: ['key-123'], maxLength: 12})
  assert.equal(sanitized.endsWith('…'), true)
  assert.equal(sanitized.includes('key-123'), false)
  assert.equal(sanitized.length, 13)
})

test('invalid budgets and pricing fail closed', () => {
  assert.throws(() => createProviderAccount({totalBudgetUsd: -1}), /AGENT_BUDGET_INVALID/)
  assert.throws(() => createProviderAccount({scopeBudgetsUsd: {rest: -1}}), /AGENT_BUDGET_INVALID/)
  assert.throws(() => createProviderAccount({pricing: {inputUsdPerMillion: -1}}), /AGENT_PRICING_INVALID/)
  assert.throws(() => computeCostUsd({}, () => -1), /AGENT_PRICING_INVALID/)
})
