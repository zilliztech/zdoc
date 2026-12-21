#!/usr/bin/env node
'use strict'

// Translation gate for the 2026-10-30 merge model: mirrors and additions
// introduce upstream prose that the fragments never authored, so zh-CN/ja-JP
// must be complete BEFORE anything lands.
//
// PR-9 (H13/H14): both cloud-only REST sources — the zilliz-cloud control
// plane AND the milvus data plane — run the shared translation stage for
// zh-CN and ja-JP in the same refresh/PR. Locale gates are independent:
// zh-CN is the fail-closed primary (`report` lists exact pending keys,
// `stage`/`apply`/`publish` fail closed while any zh-CN key is pending);
// ja-JP is translated in the same run but a ja degrade never blocks a zh
// landing — it is reported per locale (`completeJa` + `pendingJaArtifact`)
// and the per-locale publish gate still fails closed on ja pending. The
// former `translateChangeSetLegacy` data-plane path is retired. Existing
// reviewed translations are preserved; `titles.json` zh proposals live in
// scripts/rest-upstream/titles-proposals.js.

const fs = require('node:fs')
const path = require('node:path')

const TOOLING_ROOT = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'rest')
const COMMON_ROOT = path.join(TOOLING_ROOT, '..', 'common', 'upstream')
const {proseNodes, isTranslationComplete} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'mirror'))
const {parseModelContent, parseArgs} = require('./decide-batches')
const {runLaneTranslation} = require(path.join(COMMON_ROOT, 'lane-translation'))
const {evaluateTranslationGate, planPendingTranslations, runTranslationStage} = require(path.join(COMMON_ROOT, 'translation-stage'))
const {createGatewayClient} = require(path.join(COMMON_ROOT, 'gateway-client'))
const {createProviderAccount, resolveProviderConfig} = require(path.join(COMMON_ROOT, 'agent-provider'))
const {
    assertLegacyKeyPresentForWriteMode,
    assertOutputsDoNotOverwriteReplay,
    assertRestStageEnabledForSource,
    buildProviderOptions,
    resolveRestLimits,
    resolveTranslationMode,
    restStageEnabledForSource,
    restStageConfig,
    writeRestAgentArtifacts,
} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'restAgentRuntime'))
const {serializeAgentDecisionArtifactJsonl} = require(path.join(COMMON_ROOT, 'production-schemas'))

const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000
const DEFAULT_RETRIES = 3
const TRANSLATABLE_KINDS = new Set(['mirror', 'addition'])
const REST_TRANSLATION_LANE = 'rest'
const REST_TRANSLATION_SCOPE = 'x-i18n'
const PRIMARY_LOCALE = 'zh-CN'
const SECONDARY_LOCALE = 'ja-JP'
const DATA_PLANE_SOURCE = 'milvus-data-plane'

function usage() {
    return 'Usage: node scripts/rest-upstream/translate-additions.js --change-set <path> --out <file> [--mode report|stage|apply|publish] [--base-url <url>] [--api-key-env <NAME>] [--model <id>] [--report <path>] [--pending <path>] [--timeout-ms 300000] [--retries 3] [--agent-decisions <path>] [--agent-decisions-out <path>] [--agent-artifacts-dir <dir>] [--max-items N] [--max-batches N] [--deadline-ms N] [--batch-size N] [--max-concurrency N] [--max-cost-usd N] [--source <id>]'
}

function fail(message) {
    throw new Error(message)
}

const missingLanguage = (node, lang) => (node['x-i18n']?.[lang]?.description ?? '').trim() ? false : true

function localeTranslationPrompt(locale) {
    const language = locale === SECONDARY_LOCALE ? 'Japanese' : 'Simplified Chinese (zh)'
    return [
        `You translate REST API reference prose into ${language}. For each item you receive an English description from an OpenAPI schema.`,
        'Output strict JSON only: {"translations":[{"id":"<id copied verbatim>","translation":"<localized text>"}]} with every input id present exactly once.',
        'Rules:',
        '1. Translate for API documentation: concise, technical, no additions or commentary.',
        '2. Keep markdown links, backticks, field names, enum values, and placeholders (e.g. {CLUSTER_ID}) exactly as written.',
        '3. Keep product terms the docs keep in English (Volume, Cluster, Collection, Partition, Pipeline, Stage, and similar) unless the sentence reads unnaturally without translating them.',
        '4. Never leave an empty string; if the text is pure punctuation or a lone symbol, repeat it.',
    ].join('\n')
}

function translationPrompt() {
    return localeTranslationPrompt(PRIMARY_LOCALE)
}

function jaTranslationPrompt() {
    return localeTranslationPrompt(SECONDARY_LOCALE)
}

function localeParseResponse(content, parseContext) {
    if (parseContext?.replay) {
        const decisions = []
        const rejected = []
        for (const [index, line] of String(content ?? '').split('\n').entries()) {
            if (!line.trim()) continue
            let parsed
            try {
                parsed = JSON.parse(line)
            } catch (error) {
                throw new Error(`REST_UPSTREAM_REPLAY_MALFORMED_JSON: ${index + 1}: ${error.message}`)
            }
            const id = typeof parsed?.id === 'string' && parsed.id ? parsed.id
                : typeof parsed?.key === 'string' && parsed.key ? parsed.key : null
            const translation = typeof parsed?.translation === 'string' ? parsed.translation
                : typeof parsed?.text === 'string' ? parsed.text : null
            if (!id || typeof translation !== 'string' || !translation.trim()) {
                rejected.push({id, reason: 'invalid-translation-line'})
                continue
            }
            decisions.push({id, translation})
        }
        return {decisions, rejected}
    }
    const parsed = parseModelContent(content)
    if (!parsed) return {decisions: [], rejected: [{id: null, reason: 'response-shape'}]}
    const rawBatch = parseContext?.batch
    const batchItems = Array.isArray(rawBatch) ? rawBatch : (Array.isArray(rawBatch?.items) ? rawBatch.items : [])
    const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.translations) ? parsed.translations : [])
    const decisions = []
    const rejected = []
    for (const line of list) {
        if (!line || typeof line !== 'object') {
            rejected.push({id: null, reason: 'invalid-translation-line'})
            continue
        }
        const translation = typeof line.translation === 'string' ? line.translation
            : typeof line.zh === 'string' ? line.zh
                : typeof line.ja === 'string' ? line.ja : null
        let id = typeof line.id === 'string' && line.id ? line.id : null
        if (!id && Number.isInteger(line.i)) id = batchItems[line.i]?.id ?? null
        if (!id || typeof translation !== 'string' || !translation.trim()) {
            rejected.push({id: id ?? null, reason: 'invalid-translation-line'})
            continue
        }
        decisions.push({id, translation})
    }
    return {decisions, rejected}
}

/** Collect the per-locale translation state of a change set: every prose node
 * of every mirror/addition entry is one key (`<diffEntryId>#<nodeIndex>`);
 * existing translations come from the node's own `x-i18n[locale].description`
 * (upstream-provided prose counts as reviewed). */
function collectRestTranslationState(changeSet, {changedKeys = [], locale = PRIMARY_LOCALE} = {}) {
    const sourceEntries = []
    const existingTranslations = {}
    const provenanceByKey = {}
    const descriptors = new Map()
    const orderedNodes = []
    const changedSet = new Set(changedKeys ?? [])
    for (const entry of changeSet.entries) {
        if (!TRANSLATABLE_KINDS.has(entry.kind) || !entry.value || typeof entry.value !== 'object') continue
        const nodes = proseNodes(entry.value)
        nodes.forEach((node, nodeIndex) => {
            const key = `${entry.diffEntryId}#${nodeIndex}`
            const descriptor = {entry, node, key, nodeIndex}
            descriptors.set(key, descriptor)
            orderedNodes.push(descriptor)
            sourceEntries.push({key, text: node.description})
            const localized = node['x-i18n']?.[locale]
            if (localized && typeof localized.description === 'string' && localized.description.trim() !== '') {
                existingTranslations[key] = localized.description
                provenanceByKey[key] = ['reviewed', 'translated', 'seed', 'pending'].includes(localized.provenance)
                    ? localized.provenance
                    : 'reviewed'
            }
        })
    }
    return {sourceEntries, existingTranslations, provenanceByKey, changedKeys: [...changedSet].sort(), descriptors, orderedNodes}
}

function applyRestLocaleAccepted(state, accepted = [], locale = PRIMARY_LOCALE) {
    let applied = 0
    for (const entry of accepted) {
        const descriptor = state.descriptors.get(entry.key)
        if (!descriptor) continue
        const translation = typeof entry.translation === 'string' ? entry.translation : entry.text
        if (typeof translation !== 'string' || translation.length === 0) continue
        const node = descriptor.node
        node['x-i18n'] = node['x-i18n'] || {}
        const existing = node['x-i18n'][locale] && typeof node['x-i18n'][locale] === 'object' ? node['x-i18n'][locale] : {}
        node['x-i18n'][locale] = {...existing, description: translation}
        applied += 1
    }
    return applied
}

function splitReplayDecisionsByLocale(rawText) {
    const zhLines = []
    const jaLines = []
    let lineCount = 0
    for (const line of String(rawText ?? '').split('\n')) {
        if (!line.trim()) continue
        lineCount += 1
        let parsed = null
        try { parsed = JSON.parse(line) } catch { parsed = null }
        const locale = parsed && typeof parsed === 'object'
            ? (parsed.locale ?? parsed.localeId ?? parsed.locale_id ?? 'zh-CN')
            : 'zh-CN'
        if (locale === 'ja-JP') jaLines.push(line)
        else zhLines.push(line)
    }
    const join = lines => (lines.length > 0 ? `${lines.join('\n')}\n` : '')
    return {
        lineCount,
        zhContent: join(zhLines),
        jaContent: join(jaLines),
    }
}

function compactRuntimeSummary(report) {
    if (!report) return null
    return {
        stage: report.stage ?? null,
        lane: report.lane ?? null,
        scope: report.scope ?? null,
        mode: report.mode ?? null,
        status: report.status ?? null,
        reason: report.reason ?? null,
        model: report.model ?? null,
        replayed: report.replayed === true,
        counts: report.counts ?? null,
        usage: report.usage ?? null,
        deadline: report.deadline ?? null,
        replay: report.replay ?? null,
        accounting: report.accounting ?? null,
    }
}

function translationArtifactDecisions(zhRuntime, jaRuntime) {
    const zh = (zhRuntime?.decisions ?? []).map(decision => ({
        id: decision.id ?? decision.key,
        translation: decision.translation ?? decision.text,
        locale: 'zh-CN',
        ...(decision.provenance ? {provenance: decision.provenance} : {}),
    })).filter(decision => typeof decision.id === 'string' && typeof decision.translation === 'string' && decision.translation.length > 0)
    const ja = (jaRuntime?.decisions ?? []).map(decision => ({
        id: decision.id,
        translation: decision.translation,
        locale: 'ja-JP',
    })).filter(decision => typeof decision.id === 'string' && typeof decision.translation === 'string' && decision.translation.length > 0)
    return [...zh, ...ja]
}

function writeRestAgentArtifactsIfRequested({agentArtifactsDir, runtime, locale, stageId, replayPath}) {
    if (!agentArtifactsDir || !runtime) return
    writeRestAgentArtifacts({
        outDir: path.join(agentArtifactsDir, locale),
        stageId,
        report: runtime,
        replaySourcePath: replayPath,
    })
}

/** Best-effort ja-JP stage run for write modes: the shared stage translates
 * every pending ja key, but a degrade (model failure, budget, overflow) never
 * blocks the zh landing — it is reported per locale instead. */
async function runRestJaTranslationBestEffort({state, mode, stageOptions}) {
    try {
        const result = await runTranslationStage({
            lane: REST_TRANSLATION_LANE,
            scope: REST_TRANSLATION_SCOPE,
            locale: SECONDARY_LOCALE,
            mode: 'apply',
            sourceEntries: state.sourceEntries,
            existingTranslations: state.existingTranslations,
            provenanceByKey: state.provenanceByKey,
            changedKeys: state.changedKeys,
            writeBack: ({accepted}) => {
                const applied = applyRestLocaleAccepted(state, accepted, SECONDARY_LOCALE)
                return {appliedKeys: accepted.map(entry => entry.key), applied}
            },
            ...stageOptions,
        })
        const gate = evaluateTranslationGate({mode: 'publish', pending: result.pending, lane: REST_TRANSLATION_LANE})
        return {
            runtime: result.runtime,
            appliedKeys: (result.applied ?? []).map(entry => entry.key),
            pendingArtifact: result.pending,
            complete: gate.ok,
            error: null,
        }
    } catch (error) {
        // Degrade: recompute the pending list without calling a model so the
        // report still carries the exact per-locale pending artifact.
        const plan = planPendingTranslations({
            sourceEntries: state.sourceEntries,
            existingTranslations: state.existingTranslations,
            provenanceByKey: state.provenanceByKey,
            changedKeys: state.changedKeys,
            locale: SECONDARY_LOCALE,
            scope: REST_TRANSLATION_SCOPE,
        })
        let pendingArtifact = null
        try {
            pendingArtifact = (await runTranslationStage({
                lane: REST_TRANSLATION_LANE,
                scope: REST_TRANSLATION_SCOPE,
                locale: SECONDARY_LOCALE,
                mode: 'report',
                sourceEntries: state.sourceEntries,
                existingTranslations: state.existingTranslations,
                provenanceByKey: state.provenanceByKey,
                changedKeys: state.changedKeys,
            })).pending
        } catch {
            pendingArtifact = null
        }
        return {
            runtime: null,
            appliedKeys: [],
            pendingArtifact,
            complete: false,
            error: `${error.code ?? 'REST_UPSTREAM_TRANSLATE_JA_DEGRADED'}: ${error.message}`,
            planCounts: {total: plan.counts.total, pending: plan.counts.pending},
        }
    }
}

async function translateChangeSetControlPlane({
    changeSet,
    baseUrl,
    apiKeyEnv,
    model,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    retries = DEFAULT_RETRIES,
    fetchImpl = globalThis.fetch,
    client = null,
    createClient = null,
    mode = 'apply',
    changedKeys = [],
    sourceId = null,
    agentDecisions = null,
    replayDecisionsPath = null,
    agentDecisionsOut = null,
    agentArtifactsDir = null,
    limits = null,
    limitArgs = null,
    env = process.env,
    now,
    sleep,
    hooks = {},
    pricing = null,
    totalBudgetUsd = null,
    scopeBudgetsUsd = null,
    account = null,
    accountId = null,
    estimateCostUsd = 0,
    providerOptions = null,
} = {}) {
    const effectiveMode = resolveTranslationMode(mode, {fallback: 'apply'})
    const state = collectRestTranslationState(changeSet, {changedKeys, locale: PRIMARY_LOCALE})
    if (sourceId && !restStageEnabledForSource(sourceId, 'translate-additions')) {
        if (effectiveMode !== 'report') assertRestStageEnabledForSource(sourceId, 'translate-additions')
        const jaState = collectRestTranslationState(changeSet, {changedKeys, locale: SECONDARY_LOCALE})
        const result = await runLaneTranslation({
            lane: REST_TRANSLATION_LANE,
            scope: REST_TRANSLATION_SCOPE,
            mode: 'report',
            sourceEntries: state.sourceEntries,
            existingTranslations: state.existingTranslations,
            provenanceByKey: state.provenanceByKey,
            changedKeys: state.changedKeys,
        })
        const jaResult = await runLaneTranslation({
            lane: REST_TRANSLATION_LANE,
            scope: REST_TRANSLATION_SCOPE,
            locale: SECONDARY_LOCALE,
            mode: 'report',
            sourceEntries: jaState.sourceEntries,
            existingTranslations: jaState.existingTranslations,
            provenanceByKey: jaState.provenanceByKey,
            changedKeys: jaState.changedKeys,
        })
        return {
            changeSet,
            report: {
                model: model ?? null, mode: effectiveMode, skipped: true, reason: 'stage-not-enabled-for-source',
                translatedEntries: 0, translatedNodes: 0, degraded: [], complete: result.complete,
                pending: result.pending, completeJa: jaResult.complete, pendingJaArtifact: jaResult.pending,
                pendingJa: jaResult.pending.pending.map(entry => entry.key).sort(),
            },
            pending: result.pending,
            complete: result.complete,
            skipped: true,
        }
    }

    // Report/publish never call a model and never write: both locales are
    // planned against the exact per-locale key spaces and reported.
    if (effectiveMode === 'report' || effectiveMode === 'publish') {
        const zhResult = await runLaneTranslation({
            lane: REST_TRANSLATION_LANE,
            scope: REST_TRANSLATION_SCOPE,
            locale: PRIMARY_LOCALE,
            mode: effectiveMode,
            sourceEntries: state.sourceEntries,
            existingTranslations: state.existingTranslations,
            provenanceByKey: state.provenanceByKey,
            changedKeys: state.changedKeys,
        })
        const jaState = collectRestTranslationState(changeSet, {changedKeys, locale: SECONDARY_LOCALE})
        const jaResult = await runLaneTranslation({
            lane: REST_TRANSLATION_LANE,
            scope: REST_TRANSLATION_SCOPE,
            locale: SECONDARY_LOCALE,
            mode: effectiveMode,
            sourceEntries: jaState.sourceEntries,
            existingTranslations: jaState.existingTranslations,
            provenanceByKey: jaState.provenanceByKey,
            changedKeys: jaState.changedKeys,
        })
        const report = {
            model: model ?? client?.model ?? null,
            mode: effectiveMode,
            translatedEntries: 0,
            translatedNodes: 0,
            degraded: [],
            complete: zhResult.complete,
            completeJa: jaResult.complete,
            pending: zhResult.pending,
            pendingJaArtifact: jaResult.pending,
            pendingJa: jaResult.pending.pending.map(entry => entry.key).sort(),
            replay: {used: false, source: null, lineCount: 0},
        }
        const perLocaleComplete = zhResult.complete && jaResult.complete
        return {changeSet, report, pending: zhResult.pending, complete: perLocaleComplete}
    }

    const stageConfig = restStageConfig('translate-additions')
    const resolvedLimits = resolveRestLimits({
        stageId: 'translate-additions',
        args: limitArgs,
        env,
        overrides: limits ?? {},
        legacy: {retries, timeoutMs},
    })
    const replayPath = replayDecisionsPath ?? agentDecisions ?? null
    const replaySplit = replayPath ? splitReplayDecisionsByLocale(fs.readFileSync(replayPath, 'utf8')) : null
    let activeClient = client
    if (!activeClient && !replayPath) {
        assertLegacyKeyPresentForWriteMode({
            mode: effectiveMode,
            apiKeyEnv,
            env,
            client: null,
            legacyCode: 'REST_UPSTREAM_TRANSLATE_API_KEY_MISSING',
        })
        const wiring = resolveProviderConfig({
            env,
            scopeConfig: stageConfig,
            ...buildProviderOptions({model, baseUrl, apiKeyEnv, providerOptions}),
        })
        if (!wiring.configured) {
            const code = wiring.missing === 'key' ? 'AGENT_PROVIDER_KEY_MISSING' : 'AGENT_PROVIDER_UNCONFIGURED'
            const error = new Error(`${code}: ${wiring.reason}`)
            error.code = code
            throw error
        }
        activeClient = typeof createClient === 'function'
            ? await createClient({model: wiring.model, baseUrl: wiring.baseUrl, apiKey: wiring.apiKey, timeoutMs, account: 'shared'})
            : createGatewayClient({model: wiring.model, baseUrl: wiring.baseUrl, apiKey: wiring.apiKey, timeoutMs, fetchImpl})
    }
    const effectiveAccount = account ?? createProviderAccount({
        accountId: accountId ?? 'rest',
        totalBudgetUsd,
        scopeBudgetsUsd: scopeBudgetsUsd ?? (resolvedLimits.maxCostUsd !== null ? {rest: resolvedLimits.maxCostUsd} : {}),
        pricing,
        scope: 'rest',
        ...(now ? {now} : {}),
    })
    const sharedStageOptions = {
        lane: REST_TRANSLATION_LANE,
        scope: REST_TRANSLATION_SCOPE,
        stageId: 'translate-additions',
        missingKey: 'fail',
        model: model ?? activeClient?.model ?? null,
        limits: resolvedLimits,
        account: effectiveAccount,
        pricing,
        totalBudgetUsd,
        scopeBudgetsUsd,
        replayDecisionsPath: null,
        ...(activeClient ? {client: activeClient} : {}),
        ...(now ? {now} : {}),
        ...(sleep ? {sleep} : {}),
        hooks,
        estimateCostUsd,
    }
    // zh-CN first: the fail-closed primary gate. runLaneTranslation throws
    // TRANSLATION_INCOMPLETE (with the pending artifact attached) when any
    // zh-CN key remains after the shared stage run.
    const result = await runLaneTranslation({
        ...sharedStageOptions,
        locale: PRIMARY_LOCALE,
        mode: effectiveMode,
        sourceEntries: state.sourceEntries,
        existingTranslations: state.existingTranslations,
        provenanceByKey: state.provenanceByKey,
        changedKeys: state.changedKeys,
        replayContent: replayPath ? replaySplit.zhContent : null,
        buildPrompt: ({batch}) => ({
            system: localeTranslationPrompt(PRIMARY_LOCALE),
            user: `\n\n${JSON.stringify({items: batch.map((item, index) => ({i: index, id: item.id, text: item.text}))})}`,
        }),
        parseResponse: (content, parseContext) => localeParseResponse(content, parseContext),
        writeBack: ({accepted}) => {
            const applied = applyRestLocaleAccepted(state, accepted, PRIMARY_LOCALE)
            return {appliedKeys: accepted.map(entry => entry.key), applied}
        },
    })
    const zhRuntime = result.stage?.runtime ?? null
    if (replayPath && zhRuntime) {
        zhRuntime.replay = {used: true, source: replayPath, lineCount: replaySplit.lineCount}
    }

    // ja-JP in the same batch on the shared stage, best-effort: a ja degrade
    // is reported per locale and never blocks the zh landing (H13/H14).
    const jaState = collectRestTranslationState(changeSet, {changedKeys, locale: SECONDARY_LOCALE})
    const jaRun = await runRestJaTranslationBestEffort({
        state: jaState,
        mode: effectiveMode,
        stageOptions: {
            ...sharedStageOptions,
            stageId: 'translate-additions-ja',
            replayContent: replayPath ? replaySplit.jaContent : null,
            buildPrompt: ({batch}) => ({
                system: localeTranslationPrompt(SECONDARY_LOCALE),
                user: `\n\n${JSON.stringify({items: batch.map(item => ({id: item.id, text: item.text}))})}`,
            }),
            parseResponse: (content, parseContext) => localeParseResponse(content, parseContext),
        },
    })
    const jaRuntime = jaRun.runtime ?? null
    if (replayPath && jaRuntime) {
        jaRuntime.replay = {used: true, source: replayPath, lineCount: replaySplit.lineCount}
    }

    const jaTranslated = new Set(jaRun.appliedKeys)
    const touchedNodes = new Set([
        ...(result.stage?.applied ?? []).map(entry => entry.key),
        ...jaTranslated,
    ])
    // Degraded = zh could not be completed for the entry. ja-only degrades no
    // longer drop an entry (H13: ja does not block the zh landing).
    const zhIncompleteKeys = new Set((result.complete ? [] : result.pending.pending.map(entry => entry.key)))
    const reportDegraded = []
    for (const entry of changeSet.entries) {
        if (!TRANSLATABLE_KINDS.has(entry.kind) || !entry.value || typeof entry.value !== 'object') continue
        const nodes = proseNodes(entry.value)
        let zhMissing = false
        nodes.forEach((node, nodeIndex) => {
            const key = `${entry.diffEntryId}#${nodeIndex}`
            if (zhIncompleteKeys.has(key) || missingLanguage(node, 'zh-CN')) zhMissing = true
        })
        if (!zhMissing) continue
        reportDegraded.push({
            diffEntryId: entry.diffEntryId, kind: entry.kind, opPath: entry.opPath ?? null,
            pendingNodes: nodes.length, reason: 'zh-CN translation incomplete; the entry is not landed',
        })
    }
    const translated = []
    const touchedEntries = new Set()
    const descriptorsByEntry = new Map()
    for (const descriptor of state.descriptors.values()) {
        if (!descriptorsByEntry.has(descriptor.entry)) descriptorsByEntry.set(descriptor.entry, [])
        descriptorsByEntry.get(descriptor.entry).push(descriptor)
    }
    for (const entry of changeSet.entries) {
        if (!TRANSLATABLE_KINDS.has(entry.kind) || !entry.value || typeof entry.value !== 'object') {
            translated.push(entry)
            continue
        }
        const degraded = reportDegraded.some(item => item.diffEntryId === entry.diffEntryId)
        if (degraded) continue
        const touched = (descriptorsByEntry.get(entry) ?? []).some(descriptor => touchedNodes.has(descriptor.key))
        if (touched) touchedEntries.add(entry.diffEntryId)
        translated.push(entry)
    }
    const report = {
        model: model ?? activeClient?.model ?? null,
        mode: effectiveMode,
        translatedEntries: touchedEntries.size,
        translatedNodes: touchedNodes.size,
        degraded: reportDegraded,
        complete: true,
        completeJa: jaRun.complete,
        pending: result.pending,
        pendingJaArtifact: jaRun.pendingArtifact,
        pendingJa: (jaRun.pendingArtifact?.pending ?? []).map(entry => entry.key).sort(),
        ...(jaRun.error ? {jaError: jaRun.error} : {}),
        replay: replayPath
            ? {used: true, source: replayPath, lineCount: replaySplit.lineCount}
            : {used: false, source: null, lineCount: 0},
        agent: {
            zh: compactRuntimeSummary(zhRuntime),
            ja: compactRuntimeSummary(jaRuntime),
        },
    }
    // The zh gate above is fail-closed, so every landed entry carries complete
    // zh-CN; ja-only degrades never drop an entry (H13). This per-entry
    // assertion stays as defense in depth.
    for (const entry of translated) {
        if (!TRANSLATABLE_KINDS.has(entry.kind) || !entry.value || typeof entry.value !== 'object') continue
        if (!isTranslationComplete(entry.value, 'zh-CN')) {
            fail(`REST_UPSTREAM_TRANSLATE_INCOMPLETE: ${entry.diffEntryId} still carries untranslated zh-CN prose after the translation stage`)
        }
    }
    const artifactDecisions = translationArtifactDecisions(zhRuntime, jaRuntime)
    assertOutputsDoNotOverwriteReplay({replayPath, outputs: [agentDecisionsOut]})
    if (agentArtifactsDir) {
        writeRestAgentArtifactsIfRequested({agentArtifactsDir, runtime: zhRuntime, locale: 'zh-CN', stageId: 'translate-additions', replayPath})
        writeRestAgentArtifactsIfRequested({agentArtifactsDir, runtime: jaRuntime, locale: 'ja-JP', stageId: 'translate-additions-ja', replayPath})
        const combinedPath = path.join(agentArtifactsDir, 'agent-decisions.jsonl')
        assertOutputsDoNotOverwriteReplay({replayPath, outputs: [combinedPath]})
        fs.mkdirSync(agentArtifactsDir, {recursive: true})
        fs.writeFileSync(combinedPath, serializeAgentDecisionArtifactJsonl(artifactDecisions))
    }
    if (agentDecisionsOut) {
        fs.mkdirSync(path.dirname(path.resolve(agentDecisionsOut)), {recursive: true})
        fs.writeFileSync(agentDecisionsOut, serializeAgentDecisionArtifactJsonl(artifactDecisions))
    }
    return {changeSet: {...changeSet, entries: translated}, report, pending: result.pending, complete: true}
}

function translatableEntryCount(changeSet) {
    return changeSet.entries
        .filter(entry => TRANSLATABLE_KINDS.has(entry.kind) && entry.value && typeof entry.value === 'object').length
}

// Returns {changeSet, report, pending?, complete?}. Every REST source — the
// zilliz-cloud control plane and the milvus data plane alike — runs the
// shared zh-CN/ja-JP translation stage (H13: no legacy data-plane path).
async function translateChangeSet(options = {}) {
    const {changeSet} = options
    if (!changeSet) fail(usage())
    return translateChangeSetControlPlane(options)
}

async function main() {
    const args = parseArgs(process.argv.slice(2))
    const mode = resolveTranslationMode(args.get('mode'), {fallback: 'apply'})
    if (!args.get('change-set')) fail(usage())
    if (mode === 'report' || mode === 'publish') {
        if (!args.has('report') && !args.has('pending')) fail(usage())
    } else if (!args.get('out')) {
        fail(usage())
    }
    const replayPath = args.get('agent-decisions') ?? null
    assertOutputsDoNotOverwriteReplay({
        replayPath,
        outputs: [args.get('out'), args.get('report'), args.get('pending'), args.get('agent-decisions-out')],
    })
    const changeSet = JSON.parse(fs.readFileSync(args.get('change-set'), 'utf8'))
    const {changeSet: translated, report, pending} = await translateChangeSet({
        changeSet,
        baseUrl: args.get('base-url'),
        apiKeyEnv: args.get('api-key-env'),
        model: args.get('model'),
        timeoutMs: args.has('timeout-ms') ? Number(args.get('timeout-ms')) : DEFAULT_TIMEOUT_MS,
        retries: args.has('retries') ? Number(args.get('retries')) : DEFAULT_RETRIES,
        mode,
        sourceId: args.get('source') ?? null,
        agentDecisions: replayPath,
        agentDecisionsOut: args.get('agent-decisions-out') ?? null,
        agentArtifactsDir: args.get('agent-artifacts-dir') ?? null,
        limitArgs: args,
    })
    if (mode !== 'report' && mode !== 'publish') {
        fs.mkdirSync(path.dirname(path.resolve(args.get('out'))), {recursive: true})
        fs.writeFileSync(args.get('out'), `${JSON.stringify(translated, null, 2)}\n`)
    }
    if (args.get('report')) {
        fs.mkdirSync(path.dirname(path.resolve(args.get('report'))), {recursive: true})
        fs.writeFileSync(args.get('report'), `${JSON.stringify(report, null, 2)}\n`)
    }
    if (args.get('pending') && pending) {
        fs.mkdirSync(path.dirname(path.resolve(args.get('pending'))), {recursive: true})
        fs.writeFileSync(args.get('pending'), `${JSON.stringify(pending, null, 2)}\n`)
    }
    console.log(`translate (${mode}): ${report.translatedEntries} entr(ies) completed (${report.translatedNodes} node(s)); ${report.degraded.length} degraded; ${pending?.counts?.pending ?? 0} zh-CN pending, ${report.pendingJa?.length ?? 0} ja-JP pending -> ${args.get('out') ?? args.get('pending') ?? ''}`)
}

if (require.main === module) {
    main().catch(error => {
        console.error(error.message)
        process.exit(1)
    })
}

module.exports = {
    DATA_PLANE_SOURCE,
    PRIMARY_LOCALE,
    REST_TRANSLATION_LANE,
    REST_TRANSLATION_SCOPE,
    SECONDARY_LOCALE,
    collectRestTranslationState,
    missingLanguage,
    translateChangeSet,
    translateChangeSetControlPlane,
    translationPrompt,
}
