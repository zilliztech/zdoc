'use strict'

// P3b translation enablement resolution for the cloud-sdk refresh CLI (PR-8).
//
// The offline P3b contract (PR-7) is data-complete but activation stays
// explicit: the enablement switch is off unless a flag, a workflow variable or
// the lane config explicitly turns it on. This module resolves the single
// run configuration the refresh hands to `runRefresh`:
//
//   - enablement: `--p3b-translation` > env `CLOUD_SDK_P3B_TRANSLATION_ENABLED`
//     > lane `translation.p3b.enabled` (committed default: off). An enabled
//     run forces `translationScope: 'full'`; H.13/H.14 make zh-CN + ja-JP the
//     default locale pair processed in the same refresh run.
//   - limits: per-lane/group caps (max items, USD budget, deadline,
//     concurrency, retry/backoff, overflow policy) with the precedence
//     flag > env var (`*_var` names in the lane config) > lane default. An
//     invalid value fails closed — it never silently disables or un-caps the
//     stage.
//   - pilot: the deterministic in-scope field subset (`sections`,
//     `page_slugs`) shared with the generator completeness gate; empty means
//     the full P3b universe.
//   - replay: `--translation-replay PATH` re-validates a recorded translation
//     decisions JSONL artifact at zero cost (`--agent-decisions` equivalent).
//
// Pure and network-free: no model call happens here and no credential is read
// beyond the shared D6 chain the refresh already resolves (`AGENTIC_*` /
// `DEEPSEEK_*`; no new accounts).

const fs = require('node:fs')

const P3B_SECTIONS = Object.freeze(['summaries', 'docstrings', 'paramDescriptions', 'transportParameters'])
const ENABLED_VALUES = Object.freeze(new Set(['true', '1']))
const DISABLED_VALUES = Object.freeze(new Set(['false', '0', '']))
const OVERFLOW_POLICIES = Object.freeze(['process-partial-with-pending', 'pending-only'])

function fail(code, message) {
    const error = new Error(`${code}: ${message}`)
    error.code = code
    throw error
}

function laneP3b(laneConfig) {
    const block = laneConfig?.translation?.p3b
    if (block === undefined || block === null) return {}
    if (typeof block !== 'object' || Array.isArray(block)) {
        fail('CLOUD_SDK_P3B_CONFIG_INVALID', 'lane translation.p3b must be an object')
    }
    return block
}

/** Resolve the enablement switch: flag > env var > lane default (off).
 * Values other than the recognized booleans fail closed. */
function resolveP3bEnabled({flag, env = process.env, laneConfig, envVar = 'CLOUD_SDK_P3B_TRANSLATION_ENABLED'} = {}) {
    if (flag !== undefined && flag !== null) return flag === true || flag === 'true'
    const raw = env?.[envVar]
    if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
        const value = String(raw).trim().toLowerCase()
        if (ENABLED_VALUES.has(value)) return true
        if (DISABLED_VALUES.has(value)) return false
        fail('CLOUD_SDK_P3B_ENABLED_INVALID', `${envVar} must be a boolean (true/false/1/0); got ${JSON.stringify(String(raw).slice(0, 40))}`)
    }
    const laneEnabled = laneP3b(laneConfig).enabled
    if (laneEnabled === undefined || laneEnabled === null) return false
    if (typeof laneEnabled !== 'boolean') {
        fail('CLOUD_SDK_P3B_CONFIG_INVALID', 'lane translation.p3b.enabled must be a boolean')
    }
    return laneEnabled
}

function optionalNumber({flag, env, envVar, laneKey, lane, label, integer = true, minimum = 0, allowLaneNull = false}) {
    const parse = (raw, source) => {
        const value = Number(raw)
        if (!Number.isFinite(value) || value < minimum || (integer && !Number.isInteger(value))) {
            fail('CLOUD_SDK_P3B_LIMIT_INVALID', `${label} (${source}) must be ${integer ? `an integer >= ${minimum}` : `a number >= ${minimum}`}; got ${JSON.stringify(String(raw).slice(0, 40))}`)
        }
        return value
    }
    if (flag !== undefined && flag !== null && String(flag).trim() !== '') return parse(flag, 'flag')
    const rawEnv = env?.[envVar]
    if (rawEnv !== undefined && rawEnv !== null && String(rawEnv).trim() !== '') return parse(rawEnv, envVar)
    if (laneKey && lane && lane[laneKey] !== undefined) {
        if (lane[laneKey] === null && allowLaneNull) return null
        return parse(lane[laneKey], `lane translation.p3b.${laneKey}`)
    }
    return undefined
}

function parseList(raw, label) {
    if (raw === undefined || raw === null || String(raw).trim() === '') return []
    const values = String(raw).split(',').map(value => value.trim()).filter(Boolean)
    if (values.length === 0) fail('CLOUD_SDK_P3B_LIMIT_INVALID', `${label} must list at least one value`)
    return values
}

/** Validate + normalize a pilot declaration into the shape
 * `applyP3bPilotFilter` consumes. `null` (no restriction) when empty. */
function normalizePilot({sections = [], pageSlugs = []} = {}) {
    const invalid = sections.filter(section => !P3B_SECTIONS.includes(section))
    if (invalid.length > 0) {
        fail('CLOUD_SDK_P3B_PILOT_INVALID', `pilot sections must be a comma-separated subset of ${P3B_SECTIONS.join(', ')}; got ${JSON.stringify(invalid.join(','))}`)
    }
    for (const slug of pageSlugs) {
        if (typeof slug !== 'string' || slug.trim().length === 0) {
            fail('CLOUD_SDK_P3B_PILOT_INVALID', 'pilot page slugs must be non-empty strings')
        }
    }
    if (new Set(sections).size !== sections.length) {
        fail('CLOUD_SDK_P3B_PILOT_INVALID', 'pilot sections must be unique')
    }
    if (new Set(pageSlugs).size !== pageSlugs.length) {
        fail('CLOUD_SDK_P3B_PILOT_INVALID', 'pilot page slugs must be unique')
    }
    if (sections.length === 0 && pageSlugs.length === 0) return null
    return {
        sections: [...sections].sort(),
        pageSlugs: [...pageSlugs].sort(),
    }
}

function readReplayArtifact(replayPath) {
    if (replayPath === undefined || replayPath === null || String(replayPath).trim() === '') return {content: null, path: null}
    const resolved = String(replayPath)
    let content
    try {
        content = fs.readFileSync(resolved, 'utf8')
    } catch (error) {
        fail('CLOUD_SDK_P3B_REPLAY_INVALID', `--translation-replay ${resolved} is not readable: ${error.message}`)
    }
    return {content, path: resolved}
}

/** Resolve the full P3b run configuration.
 *
 * Returns `{enabled, translationScope, translationLocales, translationLimits,
 * translationLimitsMeta, translationTotalBudgetUsd, translationPilot,
 * translationReplayContent, translationReplayPath}`. `enabled: false` keeps
 * every legacy summary-only default: scope stays whatever the explicit
 * scope flag/env/lane value already resolved to (committed lane default
 * `summaries`), no P3b limits/pilot/replay apply, and the output stays
 * byte-identical to a run before PR-8.
 *
 * `explicitScope` is the raw `--translation-scope` / `CLOUD_SDK_TRANSLATION_SCOPE`
 * value when one was set (undefined otherwise). An enabled switch activates the
 * full scope unless the operator explicitly pinned `summaries`, which is a real
 * conflict and fails closed. */
function resolveP3bTranslationConfig({
    args = {},
    env = process.env,
    laneConfig,
    explicitScope = undefined,
    laneDefaultScope = 'summaries',
} = {}) {
    const lane = laneP3b(laneConfig)
    const enabled = resolveP3bEnabled({flag: args['p3b-translation'], env, laneConfig})
    if (!enabled) {
        return {
            enabled: false,
            translationScope: explicitScope === undefined || explicitScope === null || String(explicitScope).trim() === ''
                ? laneDefaultScope
                : String(explicitScope).trim(),
            translationLocales: null,
            translationLimits: {},
            translationLimitsMeta: null,
            translationTotalBudgetUsd: undefined,
            translationPilot: null,
            translationReplayContent: null,
            translationReplayPath: null,
        }
    }
    if (typeof explicitScope === 'string' && explicitScope.trim() !== '' && explicitScope.trim() !== 'full') {
        fail('CLOUD_SDK_P3B_SCOPE_CONFLICT', `the P3b translation switch requires translation scope full; got the explicit scope ${JSON.stringify(explicitScope.trim())} (drop --translation-scope/CLOUD_SDK_TRANSLATION_SCOPE or set it to full)`)
    }
    const laneLocales = Array.isArray(lane.locales) && lane.locales.length > 0 ? lane.locales : ['zh-CN', 'ja-JP']
    const maxItems = optionalNumber({
        flag: args['translation-max-items'],
        env,
        envVar: lane.max_items_var ?? 'CLOUD_SDK_P3B_TRANSLATION_MAX_ITEMS',
        laneKey: 'max_items',
        lane,
        label: 'translation max items',
        minimum: 1,
    })
    const budgetUsd = optionalNumber({
        flag: args['translation-budget-usd'],
        env,
        envVar: lane.budget_usd_var ?? 'CLOUD_SDK_P3B_TRANSLATION_BUDGET_USD',
        laneKey: 'budget_usd',
        lane,
        label: 'translation budget usd',
        integer: false,
        allowLaneNull: true,
    })
    const deadlineMs = optionalNumber({
        flag: args['translation-deadline-ms'],
        env,
        envVar: lane.deadline_ms_var ?? 'CLOUD_SDK_P3B_TRANSLATION_DEADLINE_MS',
        laneKey: 'deadline_ms',
        lane,
        label: 'translation deadline ms',
    })
    const maxConcurrency = optionalNumber({
        flag: args['translation-max-concurrency'],
        env,
        envVar: lane.max_concurrency_var ?? 'CLOUD_SDK_P3B_TRANSLATION_MAX_CONCURRENCY',
        laneKey: 'max_concurrency',
        lane,
        label: 'translation max concurrency',
        minimum: 1,
    })
    const retryAttempts = optionalNumber({
        flag: args['translation-retry-attempts'],
        env,
        envVar: lane.retry_attempts_var ?? 'CLOUD_SDK_P3B_TRANSLATION_RETRY_ATTEMPTS',
        laneKey: 'retry_attempts',
        lane,
        label: 'translation retry attempts',
        minimum: 1,
    })
    const retryDelayMs = optionalNumber({
        flag: args['translation-retry-delay-ms'],
        env,
        envVar: lane.retry_delay_ms_var ?? 'CLOUD_SDK_P3B_TRANSLATION_RETRY_DELAY_MS',
        laneKey: 'retry_delay_ms',
        lane,
        label: 'translation retry delay ms',
    })
    const overflowRaw = args['translation-overflow'] ?? env?.[lane.overflow_var ?? 'CLOUD_SDK_P3B_TRANSLATION_OVERFLOW'] ?? lane.overflow
    if (overflowRaw !== undefined && overflowRaw !== null && String(overflowRaw).trim() !== '' && !OVERFLOW_POLICIES.includes(overflowRaw)) {
        fail('CLOUD_SDK_P3B_LIMIT_INVALID', `translation overflow must be one of ${OVERFLOW_POLICIES.join(', ')}; got ${JSON.stringify(String(overflowRaw).slice(0, 40))}`)
    }
    const limits = {}
    const limitsMeta = {}
    if (maxItems !== undefined) {
        limits.maxItems = maxItems
        limitsMeta.max_items = maxItems
    }
    if (budgetUsd !== undefined) {
        limits.maxCostUsd = budgetUsd
        limitsMeta.budget_usd = budgetUsd
    }
    if (deadlineMs !== undefined) {
        limits.deadlineMs = deadlineMs
        limitsMeta.deadline_ms = deadlineMs
    }
    if (maxConcurrency !== undefined) {
        limits.maxConcurrency = maxConcurrency
        limitsMeta.max_concurrency = maxConcurrency
    }
    if (retryAttempts !== undefined) {
        limits.attempts = retryAttempts
        limitsMeta.retry_attempts = retryAttempts
    }
    if (retryDelayMs !== undefined) {
        limits.retryDelayMs = retryDelayMs
        limitsMeta.retry_delay_ms = retryDelayMs
    }
    if (overflowRaw !== undefined && overflowRaw !== null && String(overflowRaw).trim() !== '') {
        limits.overflow = overflowRaw
        limitsMeta.overflow = overflowRaw
    }
    const pilotSections = parseList(
        args['translation-pilot-sections'] ?? env?.[lane.pilot?.sections_var ?? 'CLOUD_SDK_P3B_TRANSLATION_PILOT_SECTIONS'] ?? (Array.isArray(lane.pilot?.sections) ? lane.pilot.sections.join(',') : undefined),
        'pilot sections',
    )
    const pilotPageSlugs = parseList(
        args['translation-pilot-page-slugs'] ?? env?.[lane.pilot?.page_slugs_var ?? 'CLOUD_SDK_P3B_TRANSLATION_PILOT_PAGE_SLUGS'] ?? (Array.isArray(lane.pilot?.page_slugs) ? lane.pilot.page_slugs.join(',') : undefined),
        'pilot page slugs',
    )
    const replay = readReplayArtifact(args['translation-replay'])
    return {
        enabled: true,
        translationScope: 'full',
        translationLocales: laneLocales,
        translationLimits: limits,
        translationLimitsMeta: Object.keys(limitsMeta).length > 0 ? limitsMeta : null,
        translationTotalBudgetUsd: budgetUsd,
        translationPilot: normalizePilot({sections: pilotSections, pageSlugs: pilotPageSlugs}),
        translationReplayContent: replay.content,
        translationReplayPath: replay.path,
    }
}

module.exports = {
    P3B_SECTIONS,
    normalizePilot,
    readReplayArtifact,
    resolveP3bEnabled,
    resolveP3bTranslationConfig,
}
