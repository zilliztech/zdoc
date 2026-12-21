#!/usr/bin/env node
'use strict'

// Translation gate for the 2026-10-30 merge model: mirrors and additions
// introduce upstream prose that the fragments never authored, so zh-CN/ja-JP
// must be complete BEFORE anything lands.
//
// US-08C / PR-8b (D1): control-plane zh-CN follows the shared translation
// stage. Missing or changed x-i18n zh-CN keys are planned, validated and
// written back in the same refresh/PR; existing reviewed zh-CN values are
// preserved. `report` lists the exact pending keys without calling a model or
// writing; `stage`/`apply`/`publish` fail closed while any zh-CN key is
// pending. ja-JP stays independent (it is still filled on the same gateway so
// the existing applier completeness gate keeps working). The milvus data-plane
// source keeps its existing behavior unchanged.

const fs = require('node:fs')
const path = require('node:path')

const TOOLING_ROOT = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'rest')
const COMMON_ROOT = path.join(TOOLING_ROOT, '..', 'common', 'upstream')
const {proseNodes, isTranslationComplete} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'mirror'))
const {chatCompletionsUrl, parseModelContent, parseArgs} = require('./decide-batches')
const {runLaneTranslation} = require(path.join(COMMON_ROOT, 'lane-translation'))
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
    runRestAgentStage,
    writeRestAgentArtifacts,
} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'restAgentRuntime'))
const {serializeAgentDecisionArtifactJsonl} = require(path.join(COMMON_ROOT, 'production-schemas'))

const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000
const DEFAULT_RETRIES = 3
const TRANSLATABLE_KINDS = new Set(['mirror', 'addition'])
const REST_TRANSLATION_LANE = 'rest'
const REST_TRANSLATION_SCOPE = 'x-i18n'
const DATA_PLANE_SOURCE = 'milvus-data-plane'

function usage() {
    return 'Usage: node scripts/rest-upstream/translate-additions.js --change-set <path> --out <file> [--mode report|stage|apply|publish] [--base-url <url>] [--api-key-env <NAME>] [--model <id>] [--report <path>] [--pending <path>] [--timeout-ms 300000] [--retries 3] [--agent-decisions <path>] [--agent-decisions-out <path>] [--agent-artifacts-dir <dir>] [--max-items N] [--max-batches N] [--deadline-ms N] [--batch-size N] [--max-concurrency N] [--max-cost-usd N] [--source <id>]'
}

function fail(message) {
    throw new Error(message)
}

const missingLanguage = (node, lang) => (node['x-i18n']?.[lang]?.description ?? '').trim() ? false : true

function translationPrompt() {
    return [
        'You translate REST API reference prose. For each item you receive an index and an English description from an OpenAPI schema; you return the Simplified Chinese (zh) and Japanese (ja) translations.',
        'Output strict JSON only: {"translations":[{"i":<index>,"zh":"...","ja":"..."}]} with every input index present exactly once.',
        'Rules:',
        '1. Translate for API documentation: concise, technical, no additions or commentary.',
        '2. Keep markdown links, backticks, field names, enum values, and placeholders (e.g. {CLUSTER_ID}) exactly as written.',
        '3. Keep product terms the docs keep in English (Volume, Cluster, Collection, Partition, Pipeline, Stage, and similar) unless the sentence reads unnaturally without translating them.',
        '4. Never leave an empty string; if the text is pure punctuation or a lone symbol, repeat it.',
    ].join('\n')
}

function jaTranslationPrompt() {
    return [
        'You translate REST API reference prose into Japanese. For each item you receive an English description from an OpenAPI schema.',
        'Output strict JSON only: {"translations":[{"id":"<id copied verbatim>","translation":"<Japanese text>"}]} with every input id present exactly once.',
        'Rules:',
        '1. Translate for API documentation: concise, technical, no additions or commentary.',
        '2. Keep markdown links, backticks, field names, enum values, and placeholders (e.g. {CLUSTER_ID}) exactly as written.',
        '3. Keep product terms the docs keep in English (Volume, Cluster, Collection, Partition, Pipeline, Stage, and similar) unless the sentence reads unnaturally without translating them.',
        '4. Never leave an empty string; if the text is pure punctuation or a lone symbol, repeat it.',
    ].join('\n')
}

async function callModel({items, baseUrl, apiKey, model, timeoutMs, fetchImpl}) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
        const response = await fetchImpl(chatCompletionsUrl(baseUrl), {
            method: 'POST',
            headers: {'content-type': 'application/json', authorization: `Bearer ${apiKey}`},
            body: JSON.stringify({
                model,
                temperature: 0,
                response_format: {type: 'json_object'},
                messages: [
                    {role: 'system', content: translationPrompt()},
                    {role: 'user', content: `Translate these ${items.length} API description(s).\n\n${items.map(item => JSON.stringify(item)).join('\n')}`},
                ],
            }),
            signal: controller.signal,
        })
        if (!response.ok) throw new Error(`HTTP ${response.status}: ${(await response.text()).slice(0, 300)}`)
        const body = await response.json()
        return body.choices?.[0]?.message?.content
    } finally {
        clearTimeout(timer)
    }
}

function parseTranslations(content) {
    const parsed = parseModelContent(content)
    if (!parsed || !Array.isArray(parsed.translations)) fail('REST_UPSTREAM_TRANSLATE_RESPONSE_INVALID: response has no translations array')
    const byIndex = new Map()
    for (const line of parsed.translations) {
        if (!line || typeof line !== 'object' || !Number.isInteger(line.i)) continue
        if (typeof line.zh !== 'string' || !line.zh.trim() || typeof line.ja !== 'string' || !line.ja.trim()) continue
        byIndex.set(line.i, {zh: line.zh.trim(), ja: line.ja.trim()})
    }
    return byIndex
}

// Legacy data-plane translator (unchanged behavior): zh copies upstream
// x-i18n when present; everything else (and all Japanese) is translated here;
// entries whose prose cannot be completed are dropped to human review.
async function translateChangeSetLegacy({changeSet, baseUrl, apiKeyEnv, model, timeoutMs = DEFAULT_TIMEOUT_MS, retries = DEFAULT_RETRIES, fetchImpl = globalThis.fetch}) {
    if (!changeSet || !baseUrl || !apiKeyEnv || !model) fail(usage())
    const apiKey = process.env[apiKeyEnv]
    if (!apiKey) fail(`REST_UPSTREAM_TRANSLATE_API_KEY_MISSING: --api-key-env ${apiKeyEnv} is not set`)
    const report = {model, mode: 'legacy', translatedEntries: 0, translatedNodes: 0, degraded: []}
    const translated = []
    for (const entry of changeSet.entries) {
        if (!TRANSLATABLE_KINDS.has(entry.kind) || !entry.value || typeof entry.value !== 'object') {
            translated.push(entry)
            continue
        }
        const nodes = proseNodes(entry.value)
        const pending = []
        nodes.forEach((node, index) => {
            const needZh = missingLanguage(node, 'zh-CN')
            const needJa = missingLanguage(node, 'ja-JP')
            if (needZh || needJa) pending.push({i: index, text: node.description, needZh, needJa})
        })
        if (pending.length === 0) {
            translated.push(entry)
            continue
        }
        let byIndex = null
        let lastError = null
        for (let attempt = 0; attempt < retries && !byIndex; attempt++) {
            try {
                byIndex = parseTranslations(await callModel({items: pending, baseUrl, apiKey, model, timeoutMs, fetchImpl}))
            } catch (error) {
                lastError = error.message
            }
        }
        let complete = Boolean(byIndex)
        if (complete) {
            for (const item of pending) {
                const line = byIndex.get(item.i)
                if (!line) {
                    complete = false
                    break
                }
                const node = nodes[item.i]
                node['x-i18n'] = node['x-i18n'] || {}
                if (item.needZh) node['x-i18n']['zh-CN'] = {...(node['x-i18n']['zh-CN'] || {}), description: line.zh}
                if (item.needJa) node['x-i18n']['ja-JP'] = {...(node['x-i18n']['ja-JP'] || {}), description: line.ja}
            }
        }
        if (!complete) {
            report.degraded.push({diffEntryId: entry.diffEntryId, kind: entry.kind, opPath: entry.opPath ?? null,
                pendingNodes: pending.length, reason: lastError ?? 'model returned incomplete translations'})
            continue
        }
        report.translatedEntries += 1
        report.translatedNodes += pending.length
        translated.push(entry)
    }
    // Post-verify: the landed set must be translation-complete (defense in
    // depth on top of the fill loop).
    for (const entry of translated) {
        if (!TRANSLATABLE_KINDS.has(entry.kind) || !entry.value || typeof entry.value !== 'object') continue
        for (const node of proseNodes(entry.value)) {
            if (missingLanguage(node, 'zh-CN') || missingLanguage(node, 'ja-JP')) {
                fail(`REST_UPSTREAM_TRANSLATE_INCOMPLETE: ${entry.diffEntryId} still carries untranslated prose after the translation stage`)
            }
        }
    }
    const translatableCount = changeSet.entries
        .filter(entry => TRANSLATABLE_KINDS.has(entry.kind) && entry.value && typeof entry.value === 'object').length
    if (translatableCount > 0 && report.translatedEntries === 0 && report.degraded.length > 0) {
        fail('REST_UPSTREAM_TRANSLATE_ALL_DEGRADED: every mirror/addition entry failed translation; the translate report artifact lists the pending entries — restore the gateway and re-run')
    }
    return {changeSet: {...changeSet, entries: translated}, report}
}

function collectRestTranslationState(changeSet, {changedKeys = []} = {}) {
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
            const zh = node['x-i18n']?.['zh-CN']
            if (zh && typeof zh.description === 'string' && zh.description.trim() !== '') {
                existingTranslations[key] = zh.description
                provenanceByKey[key] = ['reviewed', 'translated', 'seed', 'pending'].includes(zh.provenance) ? zh.provenance : 'reviewed'
            }
        })
    }
    return {sourceEntries, existingTranslations, provenanceByKey, changedKeys: [...changedSet].sort(), descriptors, orderedNodes}
}

function applyRestZhAccepted(state, accepted = []) {
    let applied = 0
    for (const entry of accepted) {
        const descriptor = state.descriptors.get(entry.key)
        if (!descriptor) continue
        const translation = typeof entry.translation === 'string' ? entry.translation : entry.text
        if (typeof translation !== 'string' || translation.length === 0) continue
        const node = descriptor.node
        node['x-i18n'] = node['x-i18n'] || {}
        const existing = node['x-i18n']['zh-CN'] && typeof node['x-i18n']['zh-CN'] === 'object' ? node['x-i18n']['zh-CN'] : {}
        node['x-i18n']['zh-CN'] = {...existing, description: translation}
        applied += 1
    }
    return applied
}

function parseJaTranslations(content, batch) {
    const parsed = parseModelContent(content)
    const byId = new Map()
    if (!parsed) return byId
    const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.translations) ? parsed.translations : [])
    for (const line of list) {
        if (!line || typeof line !== 'object') continue
        const value = typeof line.ja === 'string' ? line.ja : (typeof line.translation === 'string' ? line.translation : null)
        if (!value || !value.trim()) continue
        if (typeof line.id === 'string' && line.id) byId.set(line.id, value.trim())
        else if (Number.isInteger(line.i) && batch[line.i]) byId.set(batch[line.i].id, value.trim())
    }
    return byId
}

function buildJaTranslationStage({state, account}) {
    return {
        id: 'translate-additions-ja',
        defaultMode: 'apply',
        missingKey: 'degrade',
        renderPrompt: ({batch}) => ({
            system: jaTranslationPrompt(),
            user: `\n\n${JSON.stringify({items: batch.map(item => ({id: item.id, text: item.text}))})}`,
        }),
        parse: async (content, parseContext) => {
            if (parseContext.replay) {
                const decisions = []
                for (const [index, line] of String(content ?? '').split('\n').entries()) {
                    if (!line.trim()) continue
                    let parsed
                    try {
                        parsed = JSON.parse(line)
                    } catch (error) {
                        throw new Error(`REST_UPSTREAM_REPLAY_MALFORMED_JSON: ${index + 1}: ${error.message}`)
                    }
                    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && typeof parsed.id === 'string') {
                        decisions.push(parsed)
                    }
                }
                return {decisions, rejected: []}
            }
            const byId = parseJaTranslations(content, parseContext.batch ?? [])
            if (byId.size === 0) throw new Error('model returned no Japanese translations')
            return {
                decisions: [...byId.entries()].map(([id, translation]) => ({id, translation})),
                rejected: [],
            }
        },
        decisionId: decision => decision?.id,
        validateDecision: (decision, validationContext) => {
            if (!decision || typeof decision !== 'object' || Array.isArray(decision)) return {ok: false, reason: 'invalid-translation-decision'}
            if (decision.id !== validationContext.item.id) return {ok: false, reason: 'id-mismatch'}
            const translation = typeof decision.translation === 'string' ? decision.translation : null
            if (!translation || !translation.trim()) return {ok: false, reason: 'invalid-translation'}
            return {ok: true, decision: {id: decision.id, translation: translation.trim()}}
        },
        apply: ({accepted}) => {
            let translated = 0
            for (const entry of accepted) {
                const descriptor = state.descriptors.get(entry.id)
                if (!descriptor) continue
                const translation = entry.decision?.translation
                if (typeof translation !== 'string' || !translation.trim()) continue
                descriptor.node['x-i18n'] = descriptor.node['x-i18n'] || {}
                const existing = descriptor.node['x-i18n']['ja-JP'] && typeof descriptor.node['x-i18n']['ja-JP'] === 'object'
                    ? descriptor.node['x-i18n']['ja-JP'] : {}
                descriptor.node['x-i18n']['ja-JP'] = {...existing, description: translation}
                translated += 1
            }
            return {applied: accepted.map(entry => ({id: entry.id, translated: translated > 0})), proposals: []}
        },
    }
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
    if (sourceId && !restStageEnabledForSource(sourceId, 'translate-additions')) {
        if (effectiveMode !== 'report') assertRestStageEnabledForSource(sourceId, 'translate-additions')
        const state = collectRestTranslationState(changeSet, {changedKeys})
        const result = await runLaneTranslation({
            lane: REST_TRANSLATION_LANE,
            scope: REST_TRANSLATION_SCOPE,
            mode: 'report',
            sourceEntries: state.sourceEntries,
            existingTranslations: state.existingTranslations,
            provenanceByKey: state.provenanceByKey,
            changedKeys: state.changedKeys,
        })
        return {
            changeSet,
            report: {
                model: model ?? null, mode: effectiveMode, skipped: true, reason: 'stage-not-enabled-for-source',
                translatedEntries: 0, translatedNodes: 0, degraded: [], complete: result.complete,
                pending: result.pending, pendingJa: [],
            },
            pending: result.pending,
            complete: result.complete,
            skipped: true,
        }
    }
    const state = collectRestTranslationState(changeSet, {changedKeys})
    const translatableEntries = changeSet.entries
        .filter(entry => TRANSLATABLE_KINDS.has(entry.kind) && entry.value && typeof entry.value === 'object')
    if (effectiveMode === 'report' || effectiveMode === 'publish') {
        const result = await runLaneTranslation({
            lane: REST_TRANSLATION_LANE,
            scope: REST_TRANSLATION_SCOPE,
            mode: effectiveMode,
            sourceEntries: state.sourceEntries,
            existingTranslations: state.existingTranslations,
            provenanceByKey: state.provenanceByKey,
            changedKeys: state.changedKeys,
        })
        const report = {
            model: model ?? client?.model ?? null,
            mode: effectiveMode,
            translatedEntries: 0,
            translatedNodes: 0,
            degraded: [],
            complete: result.complete,
            pending: result.pending,
            pendingJa: state.orderedNodes
                .filter(descriptor => missingLanguage(descriptor.node, 'ja-JP'))
                .map(descriptor => descriptor.key)
                .sort(),
            replay: {used: false, source: null, lineCount: 0},
        }
        return {changeSet, report, pending: result.pending, complete: result.complete}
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
    const result = await runLaneTranslation({
        lane: REST_TRANSLATION_LANE,
        scope: REST_TRANSLATION_SCOPE,
        mode: effectiveMode,
        stageId: 'translate-additions',
        missingKey: 'fail',
        sourceEntries: state.sourceEntries,
        existingTranslations: state.existingTranslations,
        provenanceByKey: state.provenanceByKey,
        changedKeys: state.changedKeys,
        ...(activeClient ? {client: activeClient} : {}),
        model: model ?? activeClient?.model ?? null,
        limits: resolvedLimits,
        account: effectiveAccount,
        pricing,
        totalBudgetUsd,
        scopeBudgetsUsd,
        replayContent: replayPath ? replaySplit.zhContent : null,
        replayDecisionsPath: null,
        ...(now ? {now} : {}),
        ...(sleep ? {sleep} : {}),
        hooks,
        estimateCostUsd,
        buildPrompt: ({batch}) => ({
            system: translationPrompt(),
            user: `\n\n${JSON.stringify({items: batch.map((item, index) => ({i: index, id: item.id, text: item.text}))})}`,
        }),
        parseResponse: (content, parseContext) => {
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
                    : typeof line.zh === 'string' ? line.zh : null
                let id = typeof line.id === 'string' && line.id ? line.id : null
                if (!id && Number.isInteger(line.i)) id = batchItems[line.i]?.id ?? null
                if (!id || typeof translation !== 'string' || !translation.trim()) {
                    rejected.push({id: id ?? null, reason: 'invalid-translation-line'})
                    continue
                }
                decisions.push({id, translation})
            }
            return {decisions, rejected}
        },
        writeBack: ({accepted}) => {
            const applied = applyRestZhAccepted(state, accepted)
            return {appliedKeys: accepted.map(entry => entry.key), applied}
        },
    })
    const zhRuntime = result.stage?.runtime ?? null
    if (replayPath && zhRuntime) {
        zhRuntime.replay = {used: true, source: replayPath, lineCount: replaySplit.lineCount}
    }
    const jaPendingDescriptors = state.orderedNodes.filter(descriptor => missingLanguage(descriptor.node, 'ja-JP'))
    const jaItems = jaPendingDescriptors.map(descriptor => ({id: descriptor.key, text: descriptor.node.description}))
    let jaRuntimeReport = null
    if (jaItems.length > 0) {
        jaRuntimeReport = await runRestAgentStage({
            stage: buildJaTranslationStage({state}),
            stageId: 'translate-additions',
            items: jaItems,
            context: {scope: 'rest', translationScope: REST_TRANSLATION_SCOPE, locale: 'ja-JP'},
            mode: effectiveMode,
            sourceId,
            env,
            client: activeClient,
            limits: resolvedLimits,
            account: effectiveAccount,
            pricing,
            totalBudgetUsd,
            scopeBudgetsUsd,
            replayContent: replayPath ? replaySplit.jaContent : null,
            replayDecisionsPath: null,
            ...(now ? {now} : {}),
            ...(sleep ? {sleep} : {}),
            hooks,
            estimateCostUsd,
        })
        if (replayPath && jaRuntimeReport) {
            jaRuntimeReport.replay = {used: true, source: replayPath, lineCount: replaySplit.lineCount}
        }
    }
    const jaTranslated = new Set((jaRuntimeReport?.results?.applied ?? []).map(entry => entry.id))
    const touchedNodes = new Set([
        ...(result.stage?.applied ?? []).map(entry => entry.key),
        ...jaTranslated,
    ])
    const jaPendingEntries = jaRuntimeReport?.results?.pending ?? []
    let jaError = null
    if (jaPendingEntries.length > 0) {
        const first = jaPendingEntries[0]
        jaError = first.reason === 'omitted-by-model'
            ? 'model returned incomplete translations'
            : (first.detail ?? first.reason ?? 'model returned incomplete translations')
    }
    const reportDegraded = []
    for (const entry of translatableEntries) {
        if (!entry.value || typeof entry.value !== 'object') continue
        const nodes = proseNodes(entry.value)
        let missing = false
        for (const node of nodes) {
            if (missingLanguage(node, 'zh-CN') || missingLanguage(node, 'ja-JP')) {
                missing = true
                break
            }
        }
        if (!missing) continue
        reportDegraded.push({
            diffEntryId: entry.diffEntryId, kind: entry.kind, opPath: entry.opPath ?? null,
            pendingNodes: nodes.length, reason: jaError ?? 'model returned incomplete translations',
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
        pending: result.pending,
        pendingJa: state.orderedNodes
            .filter(descriptor => missingLanguage(descriptor.node, 'ja-JP'))
            .map(descriptor => descriptor.key)
            .sort(),
        replay: replayPath
            ? {used: true, source: replayPath, lineCount: replaySplit.lineCount}
            : {used: false, source: null, lineCount: 0},
        agent: {
            zh: compactRuntimeSummary(zhRuntime),
            ja: compactRuntimeSummary(jaRuntimeReport),
        },
    }
    if (translatableEntries.length > 0 && report.translatedEntries === 0 && report.degraded.length > 0) {
        fail('REST_UPSTREAM_TRANSLATE_ALL_DEGRADED: every mirror/addition entry failed translation; the translate report artifact lists the pending entries — restore the gateway and re-run')
    }
    for (const entry of translated) {
        if (!TRANSLATABLE_KINDS.has(entry.kind) || !entry.value || typeof entry.value !== 'object') continue
        if (!isTranslationComplete(entry.value)) {
            fail(`REST_UPSTREAM_TRANSLATE_INCOMPLETE: ${entry.diffEntryId} still carries untranslated prose after the translation stage`)
        }
    }
    const artifactDecisions = translationArtifactDecisions(zhRuntime, jaRuntimeReport)
    assertOutputsDoNotOverwriteReplay({replayPath, outputs: [agentDecisionsOut]})
    if (agentArtifactsDir) {
        if (zhRuntime) {
            writeRestAgentArtifacts({
                outDir: path.join(agentArtifactsDir, 'zh-CN'),
                stageId: 'translate-additions',
                report: zhRuntime,
                replaySourcePath: replayPath,
            })
        }
        if (jaRuntimeReport) {
            writeRestAgentArtifacts({
                outDir: path.join(agentArtifactsDir, 'ja-JP'),
                stageId: 'translate-additions-ja',
                report: jaRuntimeReport,
                replaySourcePath: replayPath,
            })
        }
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

// Returns {changeSet, report, pending?, complete?}. Control-plane (default)
// uses the shared translation stage for zh-CN; the milvus data-plane source
// keeps the legacy path unchanged.
async function translateChangeSet(options = {}) {
    const {changeSet} = options
    if (!changeSet) fail(usage())
    if (changeSet.source === DATA_PLANE_SOURCE) {
        return translateChangeSetLegacy(options)
    }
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
    console.log(`translate (${mode}): ${report.translatedEntries} entr(ies) completed (${report.translatedNodes} node(s)); ${report.degraded.length} degraded; ${pending?.counts?.pending ?? 0} zh-CN pending -> ${args.get('out') ?? args.get('pending') ?? ''}`)
}

if (require.main === module) {
    main().catch(error => {
        console.error(error.message)
        process.exit(1)
    })
}

module.exports = {
    REST_TRANSLATION_LANE,
    REST_TRANSLATION_SCOPE,
    collectRestTranslationState,
    missingLanguage,
    translateChangeSet,
    translateChangeSetControlPlane,
    translateChangeSetLegacy,
    translationPrompt,
}
