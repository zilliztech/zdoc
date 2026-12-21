#!/usr/bin/env node
'use strict'

// CLI entrypoint for the cloud-sdk upstream refresh lane (design/15 §6 P2).
//
//   # report whether a newer stable release needs a pin bump (read-only)
//   node scripts/cloud-sdk-upstream/refresh.js --out tmp/cloud-sdk-upstream-refresh
//
//   # move the lock, skeleton and fragments to the newest stable release
//   node scripts/cloud-sdk-upstream/refresh.js --apply --out tmp/cloud-sdk-upstream-refresh
//
//   # pin an exact stable release (e.g. replaying a dispatch input)
//   node scripts/cloud-sdk-upstream/refresh.js --release 0.1.3 --apply
//
//   # with the agent describe + triage stage (plan 2026-12-19; opt-in via
//   # CLOUD_SDK_UPSTREAM_AGENT_MODE or --agent-mode, same gateway chain as
//   # the REST refresh):
//   node scripts/cloud-sdk-upstream/refresh.js --apply --agent-mode proposals
//
//   # re-validate a recorded agent-decisions.jsonl at zero cost
//   node scripts/cloud-sdk-upstream/refresh.js --apply --agent-mode apply \
//     --agent-decisions tmp/cloud-sdk-upstream-refresh/agent-decisions.jsonl
//
// Exit codes: 0 current or applied; 1 a refresh is available but was not
// applied; 2 resolution/extraction/contract failure.

const fs = require('node:fs')
const path = require('node:path')

const DEFAULT_ROOT = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'cloud-sdk')
const DEFAULT_LOCK = path.join(DEFAULT_ROOT, 'meta', 'upstream', 'cloud-sdk-upstream-lock.json')

const {
    renderRefreshReportMarkdown,
    runRefresh,
} = require(path.join(DEFAULT_ROOT, 'upstream', 'cloudSdkUpstreamRefresh'))
const {createGatewayAgentClient, resolveAgentWiring} = require('./agent-gateway')
const {resolveP3bTranslationConfig} = require('./translation-config')
const {resolveProviderConfig} = require(path.join(DEFAULT_ROOT, '..', 'common', 'upstream', 'agent-provider'))
const {laneConfigPath, loadLaneConfig} = require(path.join(DEFAULT_ROOT, '..', 'common', 'upstream', 'lane-config'))

const AGENT_MODES = new Set(['off', 'proposals', 'apply'])
const REFRESH_MODES = new Set(['report', 'stage', 'apply'])
const TRANSLATION_MODES = new Set(['off', 'report', 'proposals', 'apply'])

function parseArgs(argv) {
    const args = {
        lock: DEFAULT_LOCK,
        meta: undefined,
        skeleton: undefined,
        'rest-meta': undefined,
        out: null,
        release: null,
        'python-bin': 'python3',
        'git-bin': 'git',
        'token-env': 'CLOUD_SDK_UPSTREAM_GITHUB_TOKEN',
        apply: false,
        'agent-mode': undefined,
        'agent-model': undefined,
        'agent-base-url': undefined,
        'api-key-env': 'AGENTIC_PROVIDER_API_KEY',
        'agent-decisions': undefined,
        'agent-max-items': undefined,
        'agent-timeout-ms': undefined,
        'agent-retries': undefined,
        'agent-deadline-ms': undefined,
        'agent-min-confidence': undefined,
        mode: undefined,
        'translation-mode': undefined,
        'translation-scope': undefined,
        'translation-locales': undefined,
        'translation-model': undefined,
        'translation-base-url': undefined,
        'translation-api-key-env': undefined,
        'p3b-translation': undefined,
        'translation-max-items': undefined,
        'translation-budget-usd': undefined,
        'translation-deadline-ms': undefined,
        'translation-max-concurrency': undefined,
        'translation-retry-attempts': undefined,
        'translation-retry-delay-ms': undefined,
        'translation-overflow': undefined,
        'translation-replay': undefined,
        'translation-pilot-sections': undefined,
        'translation-pilot-page-slugs': undefined,
        help: false,
    }
    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index]
        const next = () => {
            index += 1
            if (index >= argv.length) throw new Error(`missing value for ${arg}`)
            return argv[index]
        }
        switch (arg) {
            case '--lock': args.lock = next(); break
            case '--meta': args.meta = next(); break
            case '--skeleton': args.skeleton = next(); break
            case '--rest-meta': args['rest-meta'] = next(); break
            case '--out': args.out = next(); break
            case '--release': args.release = next(); break
            case '--python-bin': args['python-bin'] = next(); break
            case '--git-bin': args['git-bin'] = next(); break
            case '--token-env': args['token-env'] = next(); break
            case '--apply': args.apply = true; break
            case '--agent-mode': args['agent-mode'] = next(); break
            case '--agent-model': args['agent-model'] = next(); break
            case '--agent-base-url': args['agent-base-url'] = next(); break
            case '--api-key-env': args['api-key-env'] = next(); break
            case '--agent-decisions': args['agent-decisions'] = next(); break
            case '--agent-max-items': args['agent-max-items'] = next(); break
            case '--agent-timeout-ms': args['agent-timeout-ms'] = next(); break
            case '--agent-retries': args['agent-retries'] = next(); break
            case '--agent-deadline-ms': args['agent-deadline-ms'] = next(); break
            case '--agent-min-confidence': args['agent-min-confidence'] = next(); break
            case '--mode': args.mode = next(); break
            case '--translation-mode': args['translation-mode'] = next(); break
            case '--translation-scope': args['translation-scope'] = next(); break
            case '--translation-locales': args['translation-locales'] = next(); break
            case '--translation-model': args['translation-model'] = next(); break
            case '--translation-base-url': args['translation-base-url'] = next(); break
            case '--translation-api-key-env': args['translation-api-key-env'] = next(); break
            case '--p3b-translation': args['p3b-translation'] = next(); break
            case '--translation-max-items': args['translation-max-items'] = next(); break
            case '--translation-budget-usd': args['translation-budget-usd'] = next(); break
            case '--translation-deadline-ms': args['translation-deadline-ms'] = next(); break
            case '--translation-max-concurrency': args['translation-max-concurrency'] = next(); break
            case '--translation-retry-attempts': args['translation-retry-attempts'] = next(); break
            case '--translation-retry-delay-ms': args['translation-retry-delay-ms'] = next(); break
            case '--translation-overflow': args['translation-overflow'] = next(); break
            case '--translation-replay': args['translation-replay'] = next(); break
            case '--translation-pilot-sections': args['translation-pilot-sections'] = next(); break
            case '--translation-pilot-page-slugs': args['translation-pilot-page-slugs'] = next(); break
            case '--help': args.help = true; break
            default: throw new Error(`unknown argument: ${arg}`)
        }
    }
    return args
}

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

function resolveAgentMode(explicit) {
    // Flag wins, then the repo var the workflow resolves the mode into
    // (plan §7.2), then the rollout default `off`. Anything else is a wiring
    // error: an unknown mode must never silently disable or enable the stage.
    const mode = explicit ?? process.env.CLOUD_SDK_UPSTREAM_AGENT_MODE ?? 'off'
    if (!AGENT_MODES.has(mode)) {
        fail('CLOUD_SDK_AGENT_MODE_INVALID', `agent mode must be one of ${[...AGENT_MODES].join(', ')}; got ${JSON.stringify(mode).slice(0, 60)}`)
    }
    return mode
}

function resolveRefreshMode(args = {}) {
    const mode = args.mode ?? (args.apply ? 'apply' : 'report')
    if (!REFRESH_MODES.has(mode)) {
        fail('CLOUD_SDK_REFRESH_MODE_INVALID', `mode must be one of ${[...REFRESH_MODES].join(', ')}; got ${JSON.stringify(mode).slice(0, 60)}`)
    }
    return mode
}

function resolveTranslationMode(args = {}, refreshMode = 'report', env = process.env) {
    if (refreshMode === 'report') return 'report'
    const explicit = args['translation-mode'] ?? env.CLOUD_SDK_TRANSLATION_MODE
    if (explicit === undefined || explicit === null || explicit === '') return 'apply'
    if (!TRANSLATION_MODES.has(explicit)) {
        fail('CLOUD_SDK_TRANSLATION_MODE_INVALID', `translation mode must be one of ${[...TRANSLATION_MODES].join(', ')}; got ${JSON.stringify(explicit).slice(0, 60)}`)
    }
    return explicit
}

const TRANSLATION_SCOPES = new Set(['summaries', 'full'])
const TRANSLATION_LOCALE_IDS = new Set(['zh-CN', 'ja-JP'])

function resolveTranslationScope(args = {}, env = process.env, {defaultScope = 'summaries'} = {}) {
    const explicit = args['translation-scope'] ?? env.CLOUD_SDK_TRANSLATION_SCOPE ?? defaultScope
    if (explicit === undefined || explicit === null || explicit === '') return 'summaries'
    if (!TRANSLATION_SCOPES.has(explicit)) {
        fail('CLOUD_SDK_TRANSLATION_SCOPE_INVALID', `translation scope must be one of ${[...TRANSLATION_SCOPES].join(', ')}; got ${JSON.stringify(explicit).slice(0, 60)}`)
    }
    return explicit
}

function resolveTranslationLocales(args = {}, env = process.env) {
    const raw = args['translation-locales'] ?? env.CLOUD_SDK_TRANSLATION_LOCALES
    if (raw === undefined || raw === null || raw === '') return null
    const locales = String(raw).split(',').map(value => value.trim()).filter(Boolean)
    if (locales.length === 0) fail('CLOUD_SDK_TRANSLATION_LOCALE', '--translation-locales must list at least one of zh-CN, ja-JP')
    for (const locale of locales) {
        if (!TRANSLATION_LOCALE_IDS.has(locale)) {
            fail('CLOUD_SDK_TRANSLATION_LOCALE', `unsupported translation locale ${JSON.stringify(locale).slice(0, 40)}`)
        }
    }
    if (new Set(locales).size !== locales.length) fail('CLOUD_SDK_TRANSLATION_LOCALE', 'translation locales must be unique')
    return locales
}

// Cloud-sdk zh-CN summaries translation stage wiring (US-08B, D1/D6): the
// shared stage resolves the D6 provider chain (`AGENTIC_PROVIDER_API_KEY` ->
// `DEEPSEEK_API_KEY`, model/base-URL fallback). When configured this adapter
// builds the same chat-completions gateway client as the agent stage; when
// absent the stage degrades and the fail-closed gate reports pending keys.
function resolveTranslationStage(args, translationMode, {env = process.env, createClient = createGatewayAgentClient} = {}) {
    if (translationMode === 'off' || translationMode === 'report') {
        return {translationClient: null, translationEnv: env, translationLimits: {}}
    }
    const explicitApiKeyEnv = args['translation-api-key-env']
    const wiring = resolveProviderConfig({
        env,
        model: args['translation-model'] ?? args['agent-model'],
        baseUrl: args['translation-base-url'] ?? args['agent-base-url'],
        ...(explicitApiKeyEnv ? {apiKeyEnv: explicitApiKeyEnv} : {}),
    })
    if (!wiring.configured) {
        process.stderr.write(`::warning::the cloud-sdk translation stage degrades (${wiring.reason}); missing translations will fail closed\n`)
        return {translationClient: null, translationEnv: env, translationLimits: {}}
    }
    const translationClient = createClient({model: wiring.model, baseUrl: wiring.baseUrl, apiKey: wiring.apiKey})
    return {translationClient, translationEnv: env, translationLimits: {}}
}

// The agent stage options for this run. A gateway that is not configured is a
// degrade, not an error (plan §5.3): the stage reports gateway-not-configured
// with zero calls and the deterministic seeders stay the floor. Everything
// else here is wiring and fails the run.
function resolveAgentStage(args, agentMode) {
    if (agentMode === 'off') return {agentClient: null, replayContent: null, limits: {}}
    const stagesTree = args.apply === true || args.mode === 'stage' || args.mode === 'apply'
    if (!stagesTree) fail('CLOUD_SDK_AGENT_WIRING', '--agent-mode needs --apply or --mode stage: the stage runs on the staged tree only')
    const replayPath = args['agent-decisions']
    if (replayPath) {
        let content
        try {
            content = fs.readFileSync(replayPath, 'utf8')
        } catch (error) {
            fail('CLOUD_SDK_AGENT_WIRING', `--agent-decisions ${replayPath} is not readable: ${error.message}`)
        }
        return {agentClient: null, replayContent: content, replayPath, limits: agentLimitsFrom(args)}
    }
    const wiring = resolveAgentWiring({model: args['agent-model'], baseUrl: args['agent-base-url'], apiKeyEnv: args['api-key-env']})
    if (!wiring.configured) {
        process.stderr.write(`::warning::the agent describe + triage stage degrades to the seeder defaults: ${wiring.reason}\n`)
        return {agentClient: null, replayContent: null, limits: agentLimitsFrom(args)}
    }
    return {
        agentClient: createGatewayAgentClient({model: wiring.model, baseUrl: wiring.baseUrl, apiKey: wiring.apiKey}),
        replayContent: null,
        limits: agentLimitsFrom(args),
    }
}

function agentLimitsFrom(args) {
    const rawMaxItems = args['agent-max-items']
    if (rawMaxItems !== undefined && !/^[0-9]+$/u.test(String(rawMaxItems))) {
        fail('CLOUD_SDK_AGENT_WIRING', `--agent-max-items must be a positive integer; got ${JSON.stringify(rawMaxItems).slice(0, 40)}`)
    }
    if (rawMaxItems !== undefined && Number(rawMaxItems) <= 0) {
        fail('CLOUD_SDK_AGENT_WIRING', `--agent-max-items must be a positive integer; got ${JSON.stringify(rawMaxItems).slice(0, 40)}`)
    }
    const numeric = [['agent-max-items', 'maxItems'], ['agent-timeout-ms', 'timeoutMs'], ['agent-retries', 'attempts'], ['agent-deadline-ms', 'deadlineMs'], ['agent-min-confidence', 'minConfidence']]
    const limits = {}
    for (const [flag, key] of numeric) {
        if (args[flag] === undefined) continue
        const value = Number(args[flag])
        if (!Number.isFinite(value) || value < 0) {
            fail('CLOUD_SDK_AGENT_WIRING', `--${flag} must be a non-negative number; got ${JSON.stringify(args[flag]).slice(0, 40)}`)
        }
        limits[key] = value
    }
    return limits
}

async function main(argv) {
    const args = parseArgs(argv)
    if (args.help) {
        process.stdout.write('Usage: refresh.js [--release X.Y.Z] [--apply] [--out DIR] [--lock PATH] [--meta DIR] [--skeleton PATH] [--rest-meta DIR] [--python-bin BIN] [--git-bin BIN] [--token-env NAME] [--agent-mode off|proposals|apply] [--agent-model ID] [--agent-base-url URL] [--api-key-env NAME] [--agent-decisions PATH] [--agent-max-items N] [--agent-timeout-ms MS] [--agent-retries N] [--agent-deadline-ms MS] [--agent-min-confidence F] [--mode report|stage|apply] [--translation-mode off|report|proposals|apply] [--translation-scope summaries|full] [--translation-locales zh-CN,ja-JP] [--translation-model ID] [--translation-base-url URL] [--translation-api-key-env NAME] [--p3b-translation true|false] [--translation-max-items N] [--translation-budget-usd N] [--translation-deadline-ms MS] [--translation-max-concurrency N] [--translation-retry-attempts N] [--translation-retry-delay-ms MS] [--translation-overflow process-partial-with-pending|pending-only] [--translation-replay PATH] [--translation-pilot-sectionS a,b] [--translation-pilot-page-slugs a,b]\n')
        return 0
    }
    // The private-repo fallback chain (design/14 §3.5, the CLI lane reuse):
    // the dedicated var wins, then the REST/PRODUCT_DOC_LINKS contents:read
    // tokens. The same token rides the tag listing and the sparse checkout.
    const token = process.env[args['token-env']]
        || process.env.CLOUD_SDK_UPSTREAM_GITHUB_TOKEN
        || process.env.REST_UPSTREAM_GITHUB_TOKEN
        || process.env.PRODUCT_DOC_LINKS_GITHUB_TOKEN
        || process.env.GITHUB_TOKEN
        || null
    const agentMode = resolveAgentMode(args['agent-mode'])
    const stage = resolveAgentStage(args, agentMode)
    const mode = resolveRefreshMode(args)
    const translationMode = resolveTranslationMode(args, mode)
    const laneConfig = loadLaneConfig(laneConfigPath('cloud-sdk'), {expectedId: 'cloud-sdk'})
    const laneDefaultScope = laneConfig.translation.overlay.scope ?? 'summaries'
    const explicitScope = args['translation-scope'] ?? process.env.CLOUD_SDK_TRANSLATION_SCOPE
    const translationLocales = resolveTranslationLocales(args)
    const p3b = resolveP3bTranslationConfig({
        args,
        env: process.env,
        laneConfig,
        ...(explicitScope !== undefined ? {explicitScope} : {}),
        laneDefaultScope,
    })
    // The P3b switch activates the full scope for this run; an explicit
    // non-full scope together with the switch is rejected by the resolver so
    // the run never silently translates a scope it did not enable.
    const effectiveTranslationScope = p3b.translationScope
    const effectiveTranslationLocales = translationLocales ?? p3b.translationLocales
    const translationStage = mode === 'report'
        ? {translationClient: null, translationEnv: process.env, translationLimits: {}}
        : resolveTranslationStage(args, translationMode)
    const report = await runRefresh({
        lockPath: args.lock,
        ...(args.meta ? {metaDir: args.meta} : {}),
        ...(args.skeleton ? {skeletonPath: args.skeleton} : {}),
        ...(args['rest-meta'] ? {restMetaDir: args['rest-meta']} : {}),
        targetVersion: args.release,
        apply: args.apply,
        mode,
        outDir: args.out,
        pythonBin: args['python-bin'],
        gitBin: args['git-bin'],
        token,
        agentMode,
        ...(stage.agentClient ? {agentClient: stage.agentClient} : {}),
        ...(Object.keys(stage.limits).length > 0 ? {agentLimits: stage.limits} : {}),
        ...(stage.replayContent ? {agentReplayContent: stage.replayContent} : {}),
        ...(stage.replayPath ? {agentReplayPath: stage.replayPath} : {}),
        translationMode,
        translationScope: effectiveTranslationScope,
        ...(effectiveTranslationLocales ? {translationLocales: effectiveTranslationLocales} : {}),
        ...(p3b.enabled ? {translationPilot: p3b.translationPilot} : {}),
        ...(p3b.enabled && p3b.translationLimitsMeta ? {translationLimitsMeta: p3b.translationLimitsMeta} : {}),
        ...(p3b.enabled && p3b.translationReplayContent ? {translationReplayContent: p3b.translationReplayContent} : {}),
        ...(p3b.enabled && p3b.translationReplayPath ? {translationReplayPath: p3b.translationReplayPath} : {}),
        ...(translationStage.translationClient ? {translationClient: translationStage.translationClient} : {}),
        translationEnv: translationStage.translationEnv,
        ...(Object.keys(translationStage.translationLimits).length > 0 ? {translationLimits: translationStage.translationLimits} : {}),
        ...(p3b.enabled && Object.keys(p3b.translationLimits).length > 0 ? {translationLimits: p3b.translationLimits} : {}),
    })
    process.stdout.write(`${renderRefreshReportMarkdown(report)}\n`)
    if (report.status === 'refresh-available') return 1
    return 0
}

if (require.main === module) {
    main(process.argv.slice(2))
        .then(code => {
            process.exitCode = code
        })
        .catch(error => {
            process.stderr.write(`${error.message}\n`)
            if (error?.stderr) process.stderr.write(`${String(error.stderr).trimEnd()}\n`)
            process.exitCode = 2
        })
}

module.exports = {
    DEFAULT_LOCK,
    DEFAULT_ROOT,
    main,
    parseArgs,
    resolveAgentMode,
    resolveAgentStage,
    resolveRefreshMode,
    resolveTranslationLocales,
    resolveTranslationMode,
    resolveTranslationScope,
    resolveTranslationStage,
}
