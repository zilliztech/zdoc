#!/usr/bin/env node
'use strict'

// Branch-placement stage caller for the 2026-10-30 merge model, migrated to
// the shared agent runtime (US-09 / PR-9). The prompt, response contract,
// closed branch-label validation and report shapes stay unchanged; batching,
// caps, deadline, retries, budget accounting, missing-key degrade/fail,
// `--agent-decisions` replay and mode handling come from the shared runtime.

const fs = require('node:fs')
const path = require('node:path')

const TOOLING_ROOT = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'rest')
const {buildPlacementRecords, parseBranchPlan, validatePlacements} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'branchPlan'))
const {
    assertLegacyKeyPresentForWriteMode,
    assertOutputsDoNotOverwriteReplay,
    assertRestStageEnabledForSource,
    getRestSourceConfig,
    parseLimitOverrides,
    resolveRestLimits,
    resolveRestMode,
    restStageEnabledForSource,
    runRestAgentStage,
    writeJsonFile,
    writeRestAgentArtifacts,
} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'restAgentRuntime'))
const {serializeAgentDecisionArtifactJsonl} = require(path.join(TOOLING_ROOT, '..', 'common', 'upstream', 'production-schemas'))
const {chatCompletionsUrl, parseModelContent} = require('./decide-batches')

const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000
const DEFAULT_RETRIES = 3
const STAGE_ID = 'branch-plan'

function usage() {
    return 'Usage: node scripts/rest-upstream/branch-plan.js --diff <path> --fragments <dir> --out <branch-plan.json> [--mode report|stage|apply] [--base-url <url>] [--api-key-env <NAME>] [--model <id>] [--report <path>] [--timeout-ms 300000] [--retries 3] [--agent-decisions <path>] [--agent-decisions-out <path>] [--agent-artifacts-dir <dir>] [--max-items N] [--max-batches N] [--deadline-ms N] [--batch-size N] [--max-concurrency N] [--max-cost-usd N] [--source <id>]'
}

function fail(message) {
    throw new Error(message)
}

function parseArgs(argv) {
    const args = new Map()
    let index = 0
    while (index < argv.length) {
        const key = argv[index]
        const next = argv[index + 1]
        if (!key.startsWith('--')) fail(usage())
        if (next === undefined || next.startsWith('--')) {
            args.set(key.slice(2), 'true')
            index += 1
        } else {
            args.set(key.slice(2), next)
            index += 2
        }
    }
    return args
}

function branchPlanPrompt() {
    return [
        'You are the REST documentation branch-placement stage. Scenario oneOf/anyOf tabs are documentation assets: when the upstream API grows a field on a request/response body that the docs render as scenario tabs, you decide which existing tab(s) document the new field.',
        'Output strict JSON only: {"placements":[...],"reorganizations":[]}',
        'Each placement is exactly {"diffEntryId":"<the record id copied verbatim>","targets":["<branch label from the record\'s branchLabels>"],"reason":"<short why>"}.',
        'reorganizations may propose branch splits/relabels as {"opKey":"...","scope":"requestBody|response","action":"split|relabel|merge|note","reason":"...","branches":[{"xTabLabel":"...","fields":["..."]}]} — proposals only; the pipeline never executes them.',
        'Rules:',
        '1. Copy diffEntryId values verbatim. Never invent, shorten, or reformat an id.',
        '2. targets must be branch labels copied from that record\'s branchLabels — never new names.',
        '3. Place the field in every tab whose scenario genuinely exhibits it; do not spread it into tabs that do not. A field shared by all scenarios belongs in all of them.',
        '4. Judge by the branch field lists, the upstream field name, and the upstream description. Volume/Serving vs On-demand, storage backends, and pipeline kinds are distinct scenarios.',
        '5. Omit a record entirely when genuinely unsure — omissions become human-review items, wrong placements ship wrong docs.',
    ].join('\n')
}

async function callModel({records, baseUrl, apiKey, model, timeoutMs, fetchImpl}) {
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
                    {role: 'system', content: branchPlanPrompt()},
                    {role: 'user', content: `Place these ${records.length} upstream field(s) into the existing scenario tabs. Each record is a JSON object: "diffEntryId" is the id to copy verbatim, "branchLabels" is the closed set of allowed targets, "branchFields" lists what each tab already documents, "field" and "upstreamDescription" describe the new field.\n\n${records.map(record => JSON.stringify(record)).join('\n')}`},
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

function buildBranchPlanStage({context}) {
    return {
        id: STAGE_ID,
        defaultMode: 'apply',
        missingKey: 'degrade',
        renderPrompt: ({batch}) => {
            const records = batch.map(item => item.record)
            return {
                system: branchPlanPrompt(),
                user: `Place these ${records.length} upstream field(s) into the existing scenario tabs. Each record is a JSON object: "diffEntryId" is the id to copy verbatim, "branchLabels" is the closed set of allowed targets, "branchFields" lists what each tab already documents, "field" and "upstreamDescription" describe the new field.\n\n${records.map(record => JSON.stringify(record)).join('\n')}`,
            }
        },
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
                    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) decisions.push(parsed)
                }
                return {decisions, rejected: []}
            }
            const parsed = parseModelContent(content)
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('response is not a JSON object')
            parseBranchPlan(JSON.stringify(parsed))
            context.reorganizationsByBatch.set(parseContext.batchIndex, Array.isArray(parsed.reorganizations) ? parsed.reorganizations : [])
            return {
                decisions: (parsed.placements ?? []).map(placement => ({
                    id: placement.diffEntryId,
                    ...(placement.targets !== undefined ? {targets: placement.targets} : {}),
                    ...(placement.reason !== undefined ? {reason: placement.reason} : {}),
                })),
                rejected: [],
            }
        },
        decisionId: decision => decision?.id ?? decision?.diffEntryId,
        validateDecision: (decision, validationContext) => {
            if (!decision || typeof decision !== 'object' || Array.isArray(decision)) return {ok: false, reason: 'invalid-decision'}
            const id = decision.id ?? decision.diffEntryId
            if (id !== validationContext.item.id) return {ok: false, reason: 'id-mismatch'}
            if (!Array.isArray(decision.targets) || decision.targets.length === 0) {
                return {ok: false, reason: 'targets must be a non-empty array of branch labels'}
            }
            if (decision.targets.some(target => typeof target !== 'string' || target.length === 0)) {
                return {ok: false, reason: 'targets must be a non-empty array of branch labels'}
            }
            const labels = new Set(validationContext.item.record.branchLabels)
            const unknown = decision.targets.filter(target => !labels.has(target))
            if (unknown.length > 0) {
                return {ok: false, reason: `unknown branch label(s): ${unknown.join(', ')}`}
            }
            return {
                ok: true,
                decision: {
                    id,
                    diffEntryId: id,
                    targets: [...new Set(decision.targets)],
                    ...(decision.reason !== undefined ? {reason: decision.reason} : {}),
                },
            }
        },
        acceptance: ({accepted, batch}) => {
            if (accepted.length < Math.ceil(batch.length / 2)) {
                return {ok: false, reason: `placement coverage ${accepted.length}/${batch.length} below half`}
            }
            return true
        },
        apply: ({accepted}) => ({applied: accepted.map(entry => ({id: entry.id})), proposals: []}),
    }
}

async function planBranches({
    diffPath,
    fragmentsDir,
    outPath,
    baseUrl,
    apiKeyEnv,
    model,
    reportPath = null,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    retries = DEFAULT_RETRIES,
    fetchImpl = globalThis.fetch,
    client = null,
    mode = 'apply',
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
    estimateCostUsd = 0,
} = {}) {
    const effectiveMode = resolveRestMode(mode, {fallback: 'apply'})
    if (!diffPath || !fragmentsDir) fail(usage())
    if (effectiveMode !== 'report' && !outPath) fail(usage())
    if (sourceId && !restStageEnabledForSource(sourceId, STAGE_ID)) {
        if (effectiveMode !== 'report') assertRestStageEnabledForSource(sourceId, STAGE_ID)
        const skipped = {source: null, upstreamPin: null, model: model ?? null, mode: effectiveMode, skipped: true, reason: 'stage-not-enabled-for-source', records: 0, placements: 0, rejected: [], pending: []}
        if (reportPath) writeJsonFile(reportPath, skipped)
        return {records: 0, placements: 0, rejected: []}
    }
    const diff = JSON.parse(fs.readFileSync(diffPath, 'utf8'))
    const effectiveSourceId = sourceId ?? (getRestSourceConfig(diff.source) ? diff.source : null)
    if (effectiveSourceId && !restStageEnabledForSource(effectiveSourceId, STAGE_ID)) {
        if (effectiveMode !== 'report') assertRestStageEnabledForSource(effectiveSourceId, STAGE_ID)
        const skipped = {source: diff.source, upstreamPin: diff.upstreamPin, model: model ?? null, mode: effectiveMode, skipped: true, reason: 'stage-not-enabled-for-source', records: 0, placements: 0, rejected: [], pending: []}
        if (reportPath) writeJsonFile(reportPath, skipped)
        return {records: 0, placements: 0, rejected: []}
    }
    const fragmentCache = new Map()
    const fragmentLoader = fileName => {
        if (!fragmentCache.has(fileName)) {
            const filePath = path.join(fragmentsDir, fileName)
            if (!fs.existsSync(filePath)) fail(`REST_UPSTREAM_BRANCH_PLAN_FRAGMENT_MISSING: ${filePath}`)
            fragmentCache.set(fileName, JSON.parse(fs.readFileSync(filePath, 'utf8')))
        }
        return fragmentCache.get(fileName)
    }
    const records = buildPlacementRecords(diff, fragmentLoader)
    if (records.length === 0) {
        const empty = {placements: [], reorganizations: []}
        if (effectiveMode !== 'report' && outPath) writeJsonFile(outPath, empty)
        if (reportPath) writeJsonFile(reportPath, {source: diff.source, upstreamPin: diff.upstreamPin, model: model ?? null, mode: effectiveMode, records: 0, placements: 0, rejected: [], pending: [], replay: {used: false, source: null, lineCount: 0}})
        console.log('branch-plan: no placement-needing fields -> empty plan')
        return {records: 0, placements: 0, rejected: []}
    }
    const items = records.map(record => ({id: record.diffEntryId, record}))
    const flagOverrides = parseLimitOverrides({args: limitArgs, env})
    const explicitBatch = (limits && (limits.batchSize !== undefined || limits.batch_size !== undefined)) || flagOverrides.batchSize !== undefined
    const overrides = {...(limits ?? {})}
    if (!explicitBatch) overrides.batchSize = Math.max(1, records.length)
    const resolvedLimits = resolveRestLimits({
        stageId: STAGE_ID,
        args: limitArgs,
        env,
        overrides,
        legacy: {retries, timeoutMs},
    })
    const replayPath = replayDecisionsPath ?? agentDecisions ?? null
    const replayInput = replayPath ? fs.readFileSync(replayPath, 'utf8') : null
    const context = {
        diff,
        recordsById: new Map(records.map(record => [record.diffEntryId, record])),
        reorganizationsByBatch: new Map(),
        scope: 'rest',
    }
    const runtimeReport = await runRestAgentStage({
        stage: buildBranchPlanStage({context}),
        stageId: STAGE_ID,
        items,
        context,
        mode: effectiveMode,
        sourceId: effectiveSourceId,
        env,
        client,
        fetchImpl,
        baseUrl,
        apiKeyEnv,
        model,
        limits: resolvedLimits,
        replayContent: replayInput,
        replayDecisionsPath: null,
        now,
        sleep,
        hooks,
        pricing,
        totalBudgetUsd,
        scopeBudgetsUsd,
        account,
        estimateCostUsd,
        ensure: ({mode: effectiveModeCheck}) => assertLegacyKeyPresentForWriteMode({
            mode: effectiveModeCheck,
            apiKeyEnv,
            env,
            client,
            replay: Boolean(replayPath),
            legacyCode: 'REST_UPSTREAM_BRANCH_PLAN_API_KEY_MISSING',
        }),
    })
    if (runtimeReport.skipped) {
        return {records: records.length, placements: 0, rejected: []}
    }
    if (replayPath) {
        runtimeReport.replay = {used: true, source: replayPath, lineCount: replayInput.split('\n').filter(line => line.trim().length > 0).length}
    }
    const pendingEntries = runtimeReport.results.pending
    if (effectiveMode !== 'report' && pendingEntries.length > 0) {
        const first = pendingEntries[0]
        fail(`REST_UPSTREAM_BRANCH_PLAN_FAILED: ${first.reason}${first.detail ? ` (${first.detail})` : ''}`)
    }
    const accepted = runtimeReport.results.accepted
    const placements = accepted.map(entry => ({diffEntryId: entry.decision.diffEntryId ?? entry.id, targets: entry.decision.targets}))
    const rejected = runtimeReport.results.rejected.map(entry => ({diffEntryId: entry.id ?? null, reason: entry.reason}))
    const reorganizations = []
    for (const batchIndex of [...context.reorganizationsByBatch.keys()].sort((left, right) => left - right)) {
        reorganizations.push(...(context.reorganizationsByBatch.get(batchIndex) ?? []))
    }
    const plan = {
        placements,
        reorganizations,
    }
    const reportModel = runtimeReport.model ?? model ?? null
    const reportDocument = {
        source: diff.source,
        upstreamPin: diff.upstreamPin,
        model: reportModel,
        mode: effectiveMode,
        records: records.length,
        placements: placements.length,
        rejected,
        pending: pendingEntries,
        replay: runtimeReport.replay,
        agent: {
            status: runtimeReport.status,
            reason: runtimeReport.reason,
            replayed: runtimeReport.replayed,
            counts: runtimeReport.counts,
            usage: runtimeReport.usage,
            deadline: runtimeReport.deadline,
            accounting: runtimeReport.accounting,
        },
    }
    assertOutputsDoNotOverwriteReplay({replayPath, outputs: [outPath, reportPath, agentDecisionsOut]})
    if (effectiveMode !== 'report' && outPath) writeJsonFile(outPath, plan)
    if (reportPath) writeJsonFile(reportPath, reportDocument)
    if (agentArtifactsDir) {
        writeRestAgentArtifacts({
            outDir: agentArtifactsDir,
            stageId: STAGE_ID,
            report: runtimeReport,
            replaySourcePath: replayPath,
        })
    }
    if (agentDecisionsOut) {
        fs.mkdirSync(path.dirname(path.resolve(agentDecisionsOut)), {recursive: true})
        fs.writeFileSync(agentDecisionsOut, serializeAgentDecisionArtifactJsonl(runtimeReport.decisions))
    }
    console.log(`branch-plan: placed ${placements.length}/${records.length} field(s); ${rejected.length} rejected line(s) -> ${effectiveMode === 'report' ? (reportPath ?? '(report only)') : outPath}`)
    return {records: records.length, placements: placements.length, rejected}
}

async function main() {
    const args = parseArgs(process.argv.slice(2))
    const mode = resolveRestMode(args.get('mode'), {fallback: 'apply'})
    if (!args.get('diff') || !args.get('fragments')) fail(usage())
    if (mode !== 'report' && !args.get('out')) fail(usage())
    await planBranches({
        diffPath: args.get('diff'),
        fragmentsDir: args.get('fragments'),
        outPath: args.get('out') ?? null,
        baseUrl: args.get('base-url'),
        apiKeyEnv: args.get('api-key-env'),
        model: args.get('model'),
        reportPath: args.get('report') ?? null,
        timeoutMs: args.has('timeout-ms') ? Number(args.get('timeout-ms')) : DEFAULT_TIMEOUT_MS,
        retries: args.has('retries') ? Number(args.get('retries')) : DEFAULT_RETRIES,
        mode,
        sourceId: args.get('source') ?? null,
        agentDecisions: args.get('agent-decisions') ?? null,
        agentDecisionsOut: args.get('agent-decisions-out') ?? null,
        agentArtifactsDir: args.get('agent-artifacts-dir') ?? null,
        limitArgs: args,
    })
}

if (require.main === module) {
    main().catch(error => {
        console.error(error.message)
        process.exit(1)
    })
}

module.exports = {planBranches, branchPlanPrompt, parseArgs}
