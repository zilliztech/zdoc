#!/usr/bin/env node
'use strict'

// One-shot backfill (2026-11-03) for the EXISTING description gaps in the REST
// fragments — the 407 prose-less nodes the 2026-11-03 survey found (111
// "(To be added soon)" placeholders + 296 silent blanks across 176 of 240
// operations). PR-only by construction: it never runs inside a workflow, never
// commits, and defaults to a dry run — an operator (or an agent) invokes it
// with --write on a branch, reviews, and opens a PR; the fragments are
// master-authoritative and regenerate through the normal publication pipeline
// after merge.
//
// Same contract as the incremental describe stage
// (scripts/rest-upstream/describe-additions.js): grounding on inlined evidence
// only (node type/enum + reference descriptions the fragments already carry
// for the same property name), one validated string per node, per-node degrade
// on rejection. Because the backfill does NOT ride the refresh translate
// stage, each draft fills en description AND zh-CN/ja-JP x-i18n descriptions
// in the same call — a node that cannot complete all three stays untouched
// (never half-translated, the PR #964 lesson).

const fs = require('node:fs')
const path = require('node:path')

const TOOLING_ROOT = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'rest')
const {undescribedNodes} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'mirror'))
const {serializeDocument, assertCanonicalBytes} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'formatter'))
const {
    assertLegacyKeyPresentForWriteMode,
    assertOutputsDoNotOverwriteReplay,
    assertRestStageEnabledForSource,
    parseLimitOverrides,
    resolveRestLimits,
    resolveRestMode,
    restStageEnabledForSource,
    runRestAgentStage,
    writeJsonFile,
    writeRestAgentArtifacts,
} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'restAgentRuntime'))
const {serializeAgentDecisionArtifactJsonl} = require(path.join(TOOLING_ROOT, '..', 'common', 'upstream', 'production-schemas'))
const {chatCompletionsUrl, parseModelContent, parseArgs} = require('./decide-batches')
const {descriptionRejection, buildReferenceIndex, nodeEvidence, pathFieldName} = require('./describe-additions')

const DEFAULT_FRAGMENTS_DIR = path.join(TOOLING_ROOT, 'meta', 'openapi')
const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000
const DEFAULT_RETRIES = 3
const BATCH_NODES = 12
const REFERENCE_LIMIT = 2
const STAGE_ID = 'describe-backfill'

function usage() {
    return [
        'Usage: node scripts/rest-upstream/describe-backfill.js [--mode report|stage|apply]',
        '  [--base-url <url>] [--api-key-env <NAME>] [--model <id>]',
        '  [--fragments <dir>] [--report <path>] [--write] [--limit <nodes>] [--fragment <file.json>] [--batch-nodes 12]',
        '  [--timeout-ms 300000] [--retries 3] [--agent-decisions <path>] [--agent-decisions-out <path>] [--agent-artifacts-dir <dir>]',
        '  [--max-items N] [--max-batches N] [--deadline-ms N] [--batch-size N] [--max-concurrency N] [--max-cost-usd N] [--source <id>]',
        'Dry run by default: prints the plan and writes nothing. --write (or --mode apply) edits the fragment files in place (canonical bytes).',
    ].join('\n')
}

function fail(message) {
    throw new Error(message)
}

function backfillSystemPrompt() {
    return [
        'You draft REST API reference field descriptions. For each item you receive an evidence object; you return one concise description in English, Simplified Chinese, and Japanese.',
        'Output strict JSON only: {"descriptions":[{"p":"<the p value copied verbatim>","en":"...","zh":"...","ja":"..."}]} with every input p present exactly once.',
        'Rules:',
        '1. Ground every claim on the provided evidence only (reference descriptions, type, enum). Never invent defaults, value ranges, constraints, or behaviors the evidence does not state.',
        '2. When evidence includes an enum, you may list its values exactly as written. When the node carries no enum, do NOT enumerate possible values.',
        '3. One to three sentences of technical reference prose. Use backticks for field names and enum values. No markdown headings, no HTML, no bullet lists.',
        '4. Reference descriptions are how OTHER schemas document the same property name. Use them silently for terminology and claims — NEVER mention references, schemas, fields named like references, or the evidence itself in the output. The reader sees API documentation, not its sources.',
        '5. Write what the field MEANS for an API caller. Never describe schema mechanics: no "root schema", no "an item in the oneOf list", no "references X", no restating the JSON shape the type already shows.',
        '6. Generic envelope fields (code, data, message, status and similar) describe the envelope generically. The `where` context names the enclosing schema/operation — when it signals a generic or shared shape (e.g. EmptyResponse), do not import specifics from unrelated operations\' references.',
        '7. A field inside an array (p ends with []) describes ONE element; write it in the singular.',
        '8. zh and ja are faithful translations of en: keep backticks, field names, and enum values exactly. Product terms stay in English exactly as the docs keep them — Collection is NEVER translated (never 集合, never コレクション); Volume, Pipeline, Stage also stay; Partition stays; Cluster may become 集群/クラスター.',
        '9. Copy p values verbatim. Never invent, shorten, or reformat a p value. Never output placeholder text (to be added, TBD, TODO).',
    ].join('\n')
}

// Every addressable schema root of a fragment document: the components, each
// operation's request/response schemas, and its parameters. Label prefixes the
// node path for the human-readable report; the model only ever sees the
// undescribedNodes path (p).
function addressableRoots(document) {
    const roots = []
    for (const [name, schema] of Object.entries(document.components?.schemas ?? {})) {
        roots.push({label: `components/schemas/${name}`, node: schema, opKey: null})
    }
    for (const [route, item] of Object.entries(document.paths ?? {})) {
        for (const method of ['get', 'post', 'put', 'patch', 'delete', 'head', 'options']) {
            const operation = item?.[method]
            if (!operation) continue
            const opKey = `${method} ${route}`
            const summary = typeof operation.summary === 'string' ? operation.summary : null
            for (const parameter of operation.parameters ?? []) {
                roots.push({label: `${opKey} parameter ${parameter.name}:${parameter.in}`, node: parameter, opKey, summary})
            }
            // A bare $ref request/response schema resolves to its component,
            // which the components walk already plans — filling the $ref site
            // instead would write a sibling that overrides the component at
            // this usage only and duplicate the same logical row. Skip the
            // wrapper; the component root gets the description.
            const requestSchema = operation.requestBody?.content?.['application/json']?.schema
            if (requestSchema && !requestSchema.$ref) roots.push({label: `${opKey} requestBody`, node: requestSchema, opKey, summary})
            for (const [status, response] of Object.entries(operation.responses ?? {})) {
                const responseSchema = response?.content?.['application/json']?.schema
                if (responseSchema && !responseSchema.$ref) roots.push({label: `${opKey} response ${status}`, node: responseSchema, opKey, summary})
            }
        }
    }
    return roots
}

async function callModel({items, context, baseUrl, apiKey, model, timeoutMs, fetchImpl}) {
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
                    {role: 'system', content: backfillSystemPrompt()},
                    {role: 'user', content: `Draft descriptions for these ${items.length} schema field(s). Context: ${context}\n\n${items.map(item => JSON.stringify(item)).join('\n')}`},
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

function parseBackfill(content) {
    const parsed = parseModelContent(content)
    if (!parsed || !Array.isArray(parsed.descriptions)) fail('REST_UPSTREAM_BACKFILL_RESPONSE_INVALID: response has no descriptions array')
    const byPath = new Map()
    for (const line of parsed.descriptions) {
        if (!line || typeof line !== 'object' || typeof line.p !== 'string') continue
        if (typeof line.en !== 'string' || typeof line.zh !== 'string' || typeof line.ja !== 'string') continue
        if (!byPath.has(line.p)) byPath.set(line.p, {en: line.en.trim(), zh: line.zh.trim(), ja: line.ja.trim()})
    }
    return byPath
}

function validateBackfillDecision(decision, planItem) {
    if (!decision || typeof decision !== 'object' || Array.isArray(decision)) return {ok: false, reason: 'invalid-decision'}
    if (typeof decision.en !== 'string' || typeof decision.zh !== 'string' || typeof decision.ja !== 'string') {
        return {ok: false, reason: 'en, zh and ja translations are required'}
    }
    const rejection = descriptionRejection({node: planItem.node, en: decision.en})
        ?? (decision.zh ? null : 'zh translation is empty')
        ?? (decision.ja ? null : 'ja translation is empty')
        ?? (/集合/.test(decision.zh) ? 'zh translates Collection as 集合; the docs keep Collection in English' : null)
        ?? (/コレクション/.test(decision.ja) ? 'ja translates Collection as コレクション; the docs keep Collection in English' : null)
    if (rejection) return {ok: false, reason: rejection}
    return {ok: true, decision: {id: planItem.evidence.p, en: decision.en, zh: decision.zh, ja: decision.ja}}
}

function buildBackfillStage({planById}) {
    return {
        id: STAGE_ID,
        defaultMode: 'apply',
        missingKey: 'degrade',
        renderPrompt: ({batch}) => {
            const items = batch.map(item => item.evidence)
            const summary = batch.find(item => item.summary)?.summary ?? null
            const context = summary ? `fragment REST API reference (${summary} and neighbors)` : 'fragment REST API reference'
            return {
                system: backfillSystemPrompt(),
                user: `Draft descriptions for these ${items.length} schema field(s). Context: ${context}\n\n${items.map(item => JSON.stringify(item)).join('\n')}`,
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
            const byPath = parseBackfill(content)
            const batchItems = parseContext.batch ?? []
            const decisions = []
            for (const item of batchItems) {
                const line = byPath.get(item.id)
                if (!line) continue
                decisions.push({id: item.id, en: line.en, zh: line.zh, ja: line.ja})
            }
            return {decisions, rejected: []}
        },
        decisionId: decision => decision?.id,
        validateDecision: (decision, validationContext) => {
            if (!decision || typeof decision !== 'object' || Array.isArray(decision)) return {ok: false, reason: 'invalid-decision'}
            if (decision.id !== validationContext.item.id) return {ok: false, reason: 'id-mismatch'}
            const planItem = planById.get(validationContext.item.id)
            if (!planItem) return {ok: false, reason: 'unknown-item'}
            return validateBackfillDecision(decision, planItem)
        },
        apply: ({accepted}) => ({applied: accepted.map(entry => ({id: entry.id})), proposals: []}),
    }
}

function backfillPendingReason(pending) {
    if (!pending) return 'no line for this path'
    if (pending.reason === 'omitted-by-model') return 'no line for this path'
    if (typeof pending.detail === 'string' && pending.detail.trim()) return pending.detail
    if (pending.reason === 'validation-failed') return 'validation-failed'
    return pending.reason ?? 'model returned no usable translations'
}

// Returns {plan, described, degraded, changedFiles, documents, allDegraded}:
// mutates the loaded fragment documents in place; the caller decides whether
// to persist (--write / --mode apply).
async function backfillFragments({
    fragmentsDir = DEFAULT_FRAGMENTS_DIR,
    fragmentFilter = null,
    baseUrl,
    apiKeyEnv,
    model,
    limit = null,
    batchNodes = BATCH_NODES,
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
    if (sourceId && !restStageEnabledForSource(sourceId, STAGE_ID)) {
        if (effectiveMode !== 'report') assertRestStageEnabledForSource(sourceId, STAGE_ID)
        return {
            plan: [], described: [], degraded: [], changedFiles: [], documents: new Map(), allDegraded: false,
            pending: [], replay: {used: false, source: null, lineCount: 0}, mode: effectiveMode, skipped: true,
        }
    }
    const fileNames = fs.readdirSync(fragmentsDir).filter(name => name.endsWith('.json'))
        .filter(name => !fragmentFilter || name === fragmentFilter).sort()
    if (fileNames.length === 0) fail(`REST_UPSTREAM_BACKFILL_NO_FRAGMENTS: no fragment files in ${fragmentsDir}`)
    const referenceIndex = buildReferenceIndex(fragmentsDir)

    const documents = new Map()
    const plan = [] // {fileName, label, opKey, summary, node, nodePath, evidence}
    for (const fileName of fileNames) {
        const raw = fs.readFileSync(path.join(fragmentsDir, fileName), 'utf8')
        assertCanonicalBytes(raw, fileName)
        const document = JSON.parse(raw)
        documents.set(fileName, {raw, document})
        for (const root of addressableRoots(document)) {
            for (const {node, path: nodePath} of undescribedNodes(root.node)) {
                const structuralKeys = Object.keys(node).filter(key => !key.startsWith('x-'))
                if (structuralKeys.length === 1 && structuralKeys[0] === '$ref') continue
                const fieldName = pathFieldName(nodePath) || nodePath || '(root)'
                const references = (referenceIndex.get(fieldName) || []).slice(0, REFERENCE_LIMIT)
                const evidence = {p: `${root.label}#${nodePath || '(root)'}`, field: fieldName, where: root.label, ...nodeEvidence(node)}
                if (references.length > 0) evidence.references = references
                if (root.label.startsWith('parameter')) evidence.parameter = true
                plan.push({fileName, label: `${root.label} ${nodePath || '(root)'}`, opKey: root.opKey, summary: root.summary, node, evidence, references})
            }
        }
    }
    if (limit !== null) plan.splice(Math.max(limit, 0))
    const planById = new Map(plan.map(item => [item.evidence.p, item]))
    const items = plan.map(item => ({id: item.evidence.p, evidence: item.evidence, summary: item.summary ?? null}))
    const flagOverrides = parseLimitOverrides({args: limitArgs, env})
    const explicitBatch = (limits && (limits.batchSize !== undefined || limits.batch_size !== undefined)) || flagOverrides.batchSize !== undefined
    const overrides = {...(limits ?? {})}
    if (!explicitBatch) overrides.batchSize = Math.max(1, batchNodes)
    const resolvedLimits = resolveRestLimits({
        stageId: STAGE_ID,
        args: limitArgs,
        env,
        overrides,
        legacy: {retries, timeoutMs},
    })
    const replayPath = replayDecisionsPath ?? agentDecisions ?? null
    const replayInput = replayPath ? fs.readFileSync(replayPath, 'utf8') : null
    const runtimeReport = await runRestAgentStage({
        stage: buildBackfillStage({planById}),
        stageId: STAGE_ID,
        items,
        context: {fragmentsDir, scope: 'rest'},
        mode: effectiveMode,
        sourceId,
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
            legacyCode: 'REST_UPSTREAM_BACKFILL_API_KEY_MISSING',
        }),
    })
    if (runtimeReport.skipped) {
        return {
            plan, described: [], degraded: [], changedFiles: [], documents, allDegraded: plan.length > 0,
            pending: [], replay: {used: false, source: null, lineCount: 0}, mode: effectiveMode, skipped: true,
        }
    }
    if (replayPath) {
        runtimeReport.replay = {used: true, source: replayPath, lineCount: replayInput.split('\n').filter(line => line.trim().length > 0).length}
    }
    const pendingById = new Map(runtimeReport.results.pending.map(entry => [entry.id, entry]))
    const acceptedById = new Map(runtimeReport.results.accepted.map(entry => [entry.id, entry.decision]))
    const described = []
    const degraded = []
    const changedFiles = new Set()
    for (const item of plan) {
        const id = item.evidence.p
        const pending = pendingById.get(id)
        const decision = acceptedById.get(id)
        if (pending || !decision) {
            degraded.push({fragment: item.fileName, label: item.label, reason: backfillPendingReason(pending)})
            continue
        }
        item.node.description = decision.en
        item.node['x-i18n'] = {...(item.node['x-i18n'] ?? {})}
        if (!item.node['x-i18n']['zh-CN']?.description) {
            item.node['x-i18n']['zh-CN'] = {...(item.node['x-i18n']['zh-CN'] ?? {}), description: decision.zh}
        }
        if (!item.node['x-i18n']['ja-JP']?.description) {
            item.node['x-i18n']['ja-JP'] = {...(item.node['x-i18n']['ja-JP'] ?? {}), description: decision.ja}
        }
        described.push({fragment: item.fileName, label: item.label, en: decision.en, zh: decision.zh, ja: decision.ja})
        changedFiles.add(item.fileName)
    }
    assertOutputsDoNotOverwriteReplay({replayPath, outputs: [agentDecisionsOut]})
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
    // All-degraded is returned, not thrown: the failure reasons ARE the
    // evidence the caller needs in the report (a probe run against a broken
    // gateway is useless without them), and main fails after writing it.
    const allDegraded = plan.length > 0 && described.length === 0
    return {
        plan,
        described,
        degraded,
        changedFiles: [...changedFiles].sort(),
        documents,
        allDegraded,
        pending: runtimeReport.results.pending,
        replay: runtimeReport.replay,
        mode: effectiveMode,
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
}

async function main() {
    const args = parseArgs(process.argv.slice(2))
    const explicitMode = args.has('mode') ? resolveRestMode(args.get('mode'), {fallback: 'apply'}) : null
    if (explicitMode && explicitMode === 'report' && args.has('write')) {
        fail('REST_UPSTREAM_MODE_CONFLICT: --mode report conflicts with --write')
    }
    if (explicitMode && explicitMode === 'stage' && args.has('write')) {
        fail('REST_UPSTREAM_MODE_CONFLICT: --mode stage conflicts with --write')
    }
    const effectiveMode = explicitMode ?? 'apply'
    const write = explicitMode ? explicitMode === 'apply' : args.has('write')
    const replayPath = args.get('agent-decisions') ?? null
    assertOutputsDoNotOverwriteReplay({replayPath, outputs: [args.get('report'), args.get('agent-decisions-out')]})
    const model = args.get('model')
    const {
        plan, described, degraded, changedFiles, documents,
        allDegraded: allDegradedFlag, pending, replay, agent,
    } = await backfillFragments({
        fragmentsDir: args.get('fragments') ?? DEFAULT_FRAGMENTS_DIR,
        fragmentFilter: args.get('fragment') ?? null,
        baseUrl: args.get('base-url'),
        apiKeyEnv: args.get('api-key-env'),
        model,
        limit: args.has('limit') ? Number(args.get('limit')) : null,
        batchNodes: args.has('batch-nodes') ? Number(args.get('batch-nodes')) : BATCH_NODES,
        timeoutMs: args.has('timeout-ms') ? Number(args.get('timeout-ms')) : DEFAULT_TIMEOUT_MS,
        retries: args.has('retries') ? Number(args.get('retries')) : DEFAULT_RETRIES,
        mode: effectiveMode,
        sourceId: args.get('source') ?? null,
        agentDecisions: replayPath,
        agentDecisionsOut: args.get('agent-decisions-out') ?? null,
        agentArtifactsDir: args.get('agent-artifacts-dir') ?? null,
        limitArgs: args,
    })
    if (write) {
        const fragmentsDir = args.get('fragments') ?? DEFAULT_FRAGMENTS_DIR
        assertOutputsDoNotOverwriteReplay({
            replayPath,
            outputs: changedFiles.map(fileName => path.join(fragmentsDir, fileName)),
        })
        for (const fileName of changedFiles) {
            const {document} = documents.get(fileName)
            fs.writeFileSync(path.join(fragmentsDir, fileName), serializeDocument(document))
        }
    }
    // The report is the review artifact for a probe batch as much as for a
    // write run: drafted text is included in dry-run mode too (that is the
    // point of probing — judge quality before any file moves).
    const report = {model: agent?.model ?? model ?? null, mode: write ? 'write' : 'dry-run', runMode: effectiveMode, candidates: plan.length, described: described.length,
        degraded: degraded.length, changedFiles, pending: pending ?? [], replay: replay ?? null, agent: agent ?? null,
        degradedDetail: degraded.slice(0, 200), describedDetail: described.slice(0, 400)}
    if (args.get('report')) writeJsonFile(args.get('report'), report)
    console.log(`backfill (${report.mode}): ${described.length}/${plan.length} node(s) described, ${degraded.length} degraded; ${changedFiles.length} fragment file(s) ${write ? 'updated' : 'would update'}`)
    if (allDegradedFlag && effectiveMode !== 'report') fail('REST_UPSTREAM_BACKFILL_ALL_DEGRADED: every candidate node failed; the reasons are in the report — restore the gateway and re-run')
    for (const item of described.slice(0, 10)) console.log(`  + ${item.fragment}: ${item.label}`)
    for (const item of degraded.slice(0, 10)) console.log(`  - ${item.fragment}: ${item.label} — ${item.reason}`)
}

if (require.main === module) {
    main().catch(error => {
        console.error(error.message)
        process.exit(1)
    })
}

module.exports = {backfillFragments, backfillSystemPrompt, addressableRoots, parseBackfill}
