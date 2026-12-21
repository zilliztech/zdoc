'use strict'

// P3b translation enablement resolution tests (PR-8). Pure config resolution:
// fake env/lane objects only, zero network, zero model calls.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
    normalizePilot,
    readReplayArtifact,
    resolveP3bEnabled,
    resolveP3bTranslationConfig,
} = require('./translation-config')

const LANE_OFF = {
    translation: {
        overlay: {scope: 'summaries'},
        p3b: {
            enabled: false,
            enabled_var: 'CLOUD_SDK_P3B_TRANSLATION_ENABLED',
            locales: ['zh-CN', 'ja-JP'],
            max_items: 40,
            max_items_var: 'CLOUD_SDK_P3B_TRANSLATION_MAX_ITEMS',
            budget_usd: null,
            budget_usd_var: 'CLOUD_SDK_P3B_TRANSLATION_BUDGET_USD',
            deadline_ms: 1800000,
            deadline_ms_var: 'CLOUD_SDK_P3B_TRANSLATION_DEADLINE_MS',
            max_concurrency: 1,
            max_concurrency_var: 'CLOUD_SDK_P3B_TRANSLATION_MAX_CONCURRENCY',
            retry_attempts: 2,
            retry_attempts_var: 'CLOUD_SDK_P3B_TRANSLATION_RETRY_ATTEMPTS',
            retry_delay_ms: 2000,
            retry_delay_ms_var: 'CLOUD_SDK_P3B_TRANSLATION_RETRY_DELAY_MS',
            overflow: 'process-partial-with-pending',
            overflow_var: 'CLOUD_SDK_P3B_TRANSLATION_OVERFLOW',
            replay_artifact: 'translation-decisions.jsonl',
            pilot: {
                sections_var: 'CLOUD_SDK_P3B_TRANSLATION_PILOT_SECTIONS',
                page_slugs_var: 'CLOUD_SDK_P3B_TRANSLATION_PILOT_PAGE_SLUGS',
            },
        },
    },
}

const LANE_ON = {
    translation: {
        overlay: {scope: 'full'},
        p3b: {...LANE_OFF.translation.p3b, enabled: true, max_items: 7, budget_usd: 1.5},
    },
}

test('the P3b switch is off unless a flag, env var or lane config explicitly enables it', () => {
    assert.equal(resolveP3bEnabled({env: {}, laneConfig: LANE_OFF}), false)
    assert.equal(resolveP3bEnabled({env: {}, laneConfig: undefined}), false)
    assert.equal(resolveP3bEnabled({env: {CLOUD_SDK_P3B_TRANSLATION_ENABLED: 'false'}, laneConfig: LANE_OFF}), false)
    assert.equal(resolveP3bEnabled({env: {CLOUD_SDK_P3B_TRANSLATION_ENABLED: 'true'}, laneConfig: LANE_OFF}), true)
    assert.equal(resolveP3bEnabled({env: {CLOUD_SDK_P3B_TRANSLATION_ENABLED: '1'}, laneConfig: undefined}), true)
    assert.equal(resolveP3bEnabled({flag: true, env: {}, laneConfig: LANE_OFF}), true)
    assert.equal(resolveP3bEnabled({flag: 'true', env: {}, laneConfig: LANE_OFF}), true)
    assert.equal(resolveP3bEnabled({flag: false, env: {CLOUD_SDK_P3B_TRANSLATION_ENABLED: 'true'}, laneConfig: LANE_OFF}), false, 'the flag wins over the env var')
    assert.equal(resolveP3bEnabled({env: {}, laneConfig: LANE_ON}), true, 'the lane config can enable durably')
    assert.throws(
        () => resolveP3bEnabled({env: {CLOUD_SDK_P3B_TRANSLATION_ENABLED: 'yes'}, laneConfig: LANE_OFF}),
        /CLOUD_SDK_P3B_ENABLED_INVALID/,
    )
    assert.throws(
        () => resolveP3bEnabled({env: {CLOUD_SDK_P3B_TRANSLATION_ENABLED: 'true\nrm -rf'}, laneConfig: LANE_OFF}),
        /CLOUD_SDK_P3B_ENABLED_INVALID/,
        'a multi-line var value fails closed instead of parsing',
    )
})

test('disabled keeps the legacy summaries-only run byte-identical: no limits, no pilot, no replay, lane scope default', () => {
    const resolved = resolveP3bTranslationConfig({
        args: {'translation-max-items': '5', 'translation-pilot-sections': 'docstrings'},
        env: {},
        laneConfig: LANE_OFF,
    })
    assert.equal(resolved.enabled, false)
    assert.equal(resolved.translationScope, 'summaries', 'no explicit scope falls back to the lane default')
    assert.equal(resolved.translationLocales, null)
    assert.deepEqual(resolved.translationLimits, {}, 'P3b limits never apply while the switch is off')
    assert.equal(resolved.translationPilot, null, 'a pilot declaration is ignored while the switch is off')
    assert.equal(resolved.translationReplayContent, null)
    const explicit = resolveP3bTranslationConfig({args: {}, env: {}, laneConfig: LANE_OFF, explicitScope: 'full'})
    assert.equal(explicit.enabled, false)
    assert.equal(explicit.translationScope, 'full', 'an explicit scope still resolves without the switch (PR-7 path)')
})

test('enabled forces the full scope, defaults both locales and conflicts with an explicit non-full scope', () => {
    const resolved = resolveP3bTranslationConfig({args: {}, env: {CLOUD_SDK_P3B_TRANSLATION_ENABLED: 'true'}, laneConfig: LANE_OFF, explicitScope: undefined})
    assert.equal(resolved.enabled, true)
    assert.equal(resolved.translationScope, 'full', 'the switch activates the full scope for the run')
    assert.deepEqual(resolved.translationLocales, ['zh-CN', 'ja-JP'], 'H.13/H.14: both locales default to the same run')
    assert.throws(
        () => resolveP3bTranslationConfig({args: {}, env: {CLOUD_SDK_P3B_TRANSLATION_ENABLED: 'true'}, laneConfig: LANE_OFF, explicitScope: 'summaries'}),
        /CLOUD_SDK_P3B_SCOPE_CONFLICT/,
        'an explicit summaries scope together with the switch is a real conflict',
    )
    const explicitFull = resolveP3bTranslationConfig({args: {}, env: {}, laneConfig: LANE_ON})
    assert.equal(explicitFull.translationScope, 'full')
})

test('enabled resolves lane limits and lets env vars and flags override with fail-closed validation', () => {
    const laneOnly = resolveP3bTranslationConfig({args: {}, env: {}, laneConfig: LANE_ON})
    assert.deepEqual(laneOnly.translationLimits, {
        maxItems: 7,
        maxCostUsd: 1.5,
        deadlineMs: 1800000,
        maxConcurrency: 1,
        attempts: 2,
        retryDelayMs: 2000,
        overflow: 'process-partial-with-pending',
    })
    assert.deepEqual(laneOnly.translationLimitsMeta, {
        max_items: 7,
        budget_usd: 1.5,
        deadline_ms: 1800000,
        max_concurrency: 1,
        retry_attempts: 2,
        retry_delay_ms: 2000,
        overflow: 'process-partial-with-pending',
    })
    assert.equal(laneOnly.translationTotalBudgetUsd, 1.5, 'the lane budget doubles as the run budget cap')

    const envOverride = resolveP3bTranslationConfig({
        args: {},
        env: {
            CLOUD_SDK_P3B_TRANSLATION_MAX_ITEMS: '12',
            CLOUD_SDK_P3B_TRANSLATION_BUDGET_USD: '3.25',
            CLOUD_SDK_P3B_TRANSLATION_DEADLINE_MS: '60000',
            CLOUD_SDK_P3B_TRANSLATION_MAX_CONCURRENCY: '2',
            CLOUD_SDK_P3B_TRANSLATION_RETRY_ATTEMPTS: '4',
            CLOUD_SDK_P3B_TRANSLATION_RETRY_DELAY_MS: '500',
            CLOUD_SDK_P3B_TRANSLATION_OVERFLOW: 'pending-only',
        },
        laneConfig: LANE_ON,
    })
    assert.deepEqual(envOverride.translationLimits, {
        maxItems: 12,
        maxCostUsd: 3.25,
        deadlineMs: 60000,
        maxConcurrency: 2,
        attempts: 4,
        retryDelayMs: 500,
        overflow: 'pending-only',
    })

    const flagOverride = resolveP3bTranslationConfig({
        args: {'translation-max-items': '3', 'translation-budget-usd': '0.5', 'translation-overflow': 'process-partial-with-pending'},
        env: {CLOUD_SDK_P3B_TRANSLATION_MAX_ITEMS: '12'},
        laneConfig: LANE_ON,
    })
    assert.equal(flagOverride.translationLimits.maxItems, 3, 'flags beat env vars')
    assert.equal(flagOverride.translationLimits.maxCostUsd, 0.5)
    assert.equal(flagOverride.translationLimits.overflow, 'process-partial-with-pending')

    for (const [args, env, code] of [
        [{'translation-max-items': '0'}, {}, /CLOUD_SDK_P3B_LIMIT_INVALID/],
        [{'translation-max-items': 'five'}, {}, /CLOUD_SDK_P3B_LIMIT_INVALID/],
        [{}, {CLOUD_SDK_P3B_TRANSLATION_MAX_ITEMS: '2\nwhoami'}, /CLOUD_SDK_P3B_LIMIT_INVALID/],
        [{'translation-budget-usd': '-1'}, {}, /CLOUD_SDK_P3B_LIMIT_INVALID/],
        [{'translation-overflow': 'fire-and-forget'}, {}, /CLOUD_SDK_P3B_LIMIT_INVALID/],
        [{}, {CLOUD_SDK_P3B_TRANSLATION_OVERFLOW: 'pending-only extra'}, /CLOUD_SDK_P3B_LIMIT_INVALID/],
    ]) {
        assert.throws(
            () => resolveP3bTranslationConfig({args, env, laneConfig: LANE_ON}),
            code,
            `${JSON.stringify(args)} ${JSON.stringify(env)} must fail closed`,
        )
    }
})

test('pilot resolution accepts lane lists, env vars and flags and fails closed on unknown sections', () => {
    const lanePilot = resolveP3bTranslationConfig({
        args: {},
        env: {},
        laneConfig: {translation: {overlay: {scope: 'full'}, p3b: {...LANE_ON.translation.p3b, pilot: {sections: ['transportParameters', 'docstrings'], page_slugs: ['/cloud-sdk/services/alerts']}}}},
    })
    assert.deepEqual(lanePilot.translationPilot, {
        sections: ['docstrings', 'transportParameters'],
        pageSlugs: ['/cloud-sdk/services/alerts'],
    })

    const envPilot = resolveP3bTranslationConfig({
        args: {},
        env: {CLOUD_SDK_P3B_TRANSLATION_PILOT_SECTIONS: 'paramDescriptions', CLOUD_SDK_P3B_TRANSLATION_PILOT_PAGE_SLUGS: '/cloud-sdk/services/alerts,/cloud-sdk/services/clusters'},
        laneConfig: LANE_ON,
    })
    assert.deepEqual(envPilot.translationPilot, {
        sections: ['paramDescriptions'],
        pageSlugs: ['/cloud-sdk/services/alerts', '/cloud-sdk/services/clusters'],
    })

    const flagPilot = resolveP3bTranslationConfig({
        args: {'translation-pilot-sections': 'summaries', 'translation-pilot-page-slugs': '/cloud-sdk'},
        env: {CLOUD_SDK_P3B_TRANSLATION_PILOT_SECTIONS: 'docstrings'},
        laneConfig: LANE_ON,
    })
    assert.deepEqual(flagPilot.translationPilot, {sections: ['summaries'], pageSlugs: ['/cloud-sdk']}, 'flags beat env vars')

    const empty = resolveP3bTranslationConfig({args: {}, env: {}, laneConfig: LANE_ON})
    assert.equal(empty.translationPilot, null, 'an empty pilot is the full universe')

    assert.throws(
        () => resolveP3bTranslationConfig({args: {'translation-pilot-sections': 'examples'}, env: {}, laneConfig: LANE_ON}),
        /CLOUD_SDK_P3B_PILOT_INVALID/,
        'examples are never a pilot section (H.12: code stays invariant)',
    )
    assert.throws(
        () => normalizePilot({sections: ['titles']}),
        /CLOUD_SDK_P3B_PILOT_INVALID/,
        'titles/sidebar labels are never a pilot section (H.16)',
    )
    assert.throws(
        () => normalizePilot({sections: ['summaries', 'summaries']}),
        /CLOUD_SDK_P3B_PILOT_INVALID/,
        'duplicate pilot sections fail closed',
    )
    assert.throws(
        () => resolveP3bTranslationConfig({
            args: {'translation-pilot-sections': 'summaries,summaries'},
            env: {},
            laneConfig: LANE_ON,
        }),
        /CLOUD_SDK_P3B_PILOT_INVALID/,
        'a duplicated env/flag pilot list fails closed',
    )
    assert.deepEqual(normalizePilot({sections: ['docstrings'], pageSlugs: ['b', 'a']}), {sections: ['docstrings'], pageSlugs: ['a', 'b']})
})

test('replay resolution reads the artifact content and fails closed on an unreadable path', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-p3b-replay-'))
    try {
        const artifact = path.join(root, 'translation-decisions.jsonl')
        fs.writeFileSync(artifact, '{"id":"transportParameters","translation":"translated"}\n')
        const resolved = resolveP3bTranslationConfig({
            args: {'translation-replay': artifact},
            env: {},
            laneConfig: LANE_ON,
        })
        assert.equal(resolved.translationReplayPath, artifact)
        assert.match(resolved.translationReplayContent, /transportParameters/)
        assert.throws(
            () => resolveP3bTranslationConfig({args: {'translation-replay': path.join(root, 'missing.jsonl')}, env: {}, laneConfig: LANE_ON}),
            /CLOUD_SDK_P3B_REPLAY_INVALID/,
        )
        const off = resolveP3bTranslationConfig({args: {'translation-replay': artifact}, env: {}, laneConfig: LANE_OFF})
        assert.equal(off.translationReplayContent, null, 'replay never applies while the switch is off')
        assert.equal(readReplayArtifact(undefined).content, null)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})
