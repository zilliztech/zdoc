#!/usr/bin/env node
'use strict'

// Describe stage for the 2026-11-03 describe lane: mirrors and additions may
// land schema nodes the upstream could not describe (the Go extractor emits
// structure only — 109 prose-less nodes rode the 2026-11-01 refresh
// unnoticed). This stage drafts the missing ENGLISH descriptions on the same
// gateway the decision/translation stages use, grounded on inlined evidence
// only — the node's own type/enum, the upstream Go field comment harvested
// onto the diff entry (upstreamComments), and reference descriptions the
// fragments already carry for the same property name elsewhere. The model
// never writes structure: it returns one string per cited node path, every
// line is validated (verbatim path, length, no placeholders, exact-case enum
// mentions), and a node whose description cannot be completed degrades to the
// PR human-review list — the entry still lands, exactly like a translation
// degrade. zh-CN/ja-JP are NOT produced here: the translate stage runs after
// this one and fills x-i18n for every description-bearing node.
//
// Behavior note for reviewers: an entry this stage described that the
// translate stage then cannot complete is dropped ENTIRELY by the translation
// gate (never half-translated) — including a mirror that would previously
// have landed undescribed. That is the accepted trade: a described node must
// not appear English-only on zh/ja sites, and the degraded entry rides the PR
// body for a re-dispatch.
//
// Grounding is anti-hallucination, not decoration: descriptions are factual
// claims about API behavior, so the prompt forbids inventing defaults, ranges,
// or behaviors absent from the evidence, and the validator rejects enum
// mentions that do not match the schema's enum exactly.

const fs = require('node:fs')
const path = require('node:path')

const TOOLING_ROOT = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'rest')
const {undescribedNodes, hasDescription} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'mirror'))
const {applicableAdjudications, canonicalKey, loadRestUpstreamAdjudications} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'adjudications'))
const {
    assertLegacyKeyPresentForWriteMode,
    assertOutputsDoNotOverwriteReplay,
    assertRestStageEnabledForSource,
    resolveRestLimits,
    resolveRestMode,
    restStageEnabledForSource,
    runRestAgentStage,
    writeJsonFile,
    writeRestAgentArtifacts,
} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'restAgentRuntime'))
const {serializeAgentDecisionArtifactJsonl} = require(path.join(TOOLING_ROOT, '..', 'common', 'upstream', 'production-schemas'))
const {chatCompletionsUrl, parseModelContent, parseArgs} = require('./decide-batches')

const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000
const DEFAULT_RETRIES = 3
const STAGE_ID = 'describe-additions'
const DESCRIBABLE_KINDS = new Set(['mirror', 'addition'])
const MAX_DESCRIPTION_LENGTH = 500
const REFERENCE_LIMIT = 2
// Placeholder-shaped text the fragments render as "(To be added soon)" — a
// draft that says the description is missing is worse than no draft.
const PLACEHOLDER_PATTERNS = /\b(to be added|tbd|todo|coming soon|placeholder)\b/i

function usage() {
    return 'Usage: node scripts/rest-upstream/describe-additions.js --change-set <path> --out <file> [--mode report|stage|apply] [--base-url <url>] [--api-key-env <NAME>] [--model <id>] [--report <path>] [--diff <path>] [--adjudications <path>] [--fragments <dir>] [--timeout-ms 300000] [--retries 3] [--agent-decisions <path>] [--agent-decisions-out <path>] [--agent-artifacts-dir <dir>] [--max-items N] [--max-batches N] [--deadline-ms N] [--batch-size N] [--max-concurrency N] [--max-cost-usd N] [--source <id>]'
}

function fail(message) {
    throw new Error(message)
}

function descriptionSystemPrompt() {
    return [
        'You draft REST API reference field descriptions. For each item you receive an evidence object; you return one concise English description of that schema field.',
        'Output strict JSON only: {"descriptions":[{"p":"<the p value copied verbatim>","en":"<description>"}]} with every input p present exactly once.',
        'Rules:',
        '1. Ground every claim on the provided evidence only (upstream comment, reference descriptions, type, enum). Never invent defaults, value ranges, constraints, or behaviors the evidence does not state.',
        '2. When evidence includes an enum, you may list its values exactly as written. When the node carries no enum, do NOT enumerate possible values.',
        '3. One to three sentences of technical reference prose. Use backticks for field names and enum values. No markdown headings, no HTML, no bullet lists.',
        '4. Reference descriptions are how OTHER schemas document the same property name. Use them silently for terminology and claims — NEVER mention references, schemas, or the evidence itself in the output. The reader sees API documentation, not its sources.',
        '5. Write what the field MEANS for an API caller. Never describe schema mechanics: no "root schema", no "an item in the oneOf list", no "references X", no restating the JSON shape the type already shows.',
        '6. A field inside an array (p ends with []) describes ONE element; write it in the singular.',
        '7. Copy p values verbatim. Never invent, shorten, or reformat a p value.',
        '8. Never output placeholder text (to be added, TBD, TODO); when evidence is thin, describe conservatively what the field name and type imply and nothing more.',
    ].join('\n')
}

// Node-level evidence for the prompt: what the schema itself asserts.
function nodeEvidence(node) {
    const evidence = {}
    if (node.type) evidence.type = node.type
    if (node.format) evidence.format = node.format
    if (Array.isArray(node.enum)) evidence.enum = node.enum.map(String)
    if (Array.isArray(node.required)) evidence.required = node.required
    if (node.$ref) evidence.ref = node.$ref
    return evidence
}

function pathFieldName(nodePath) {
    const tail = nodePath.split(/[./]/).filter(Boolean).pop() ?? nodePath
    return tail.replace(/\[\]|\{\}/g, '')
}

// Validation of one model line: verbatim path, non-placeholder prose, length
// cap, and exact-case enum mentions (a backticked token that matches an enum
// member case-insensitively but not exactly is a misspelled value).
function descriptionRejection({node, en}) {
    if (typeof en !== 'string') return 'en is not a string'
    const text = en.trim()
    if (!text) return 'en is empty'
    if (text.length > MAX_DESCRIPTION_LENGTH) return `en exceeds ${MAX_DESCRIPTION_LENGTH} characters`
    if (PLACEHOLDER_PATTERNS.test(text)) return 'en contains placeholder-shaped text'
    if (/^#|<\w+[>/]|\n\s*[-*]\s/.test(text)) return 'en uses markup (headings/HTML/bullets) the contract forbids'
    // Fragments serve BOTH publication targets; prose cannot carry the
    // include-span gating that protects target-specific wording, so drafted
    // descriptions must be product-neutral. The reference pool contains
    // zilliz-flavored text inside include spans — a paraphrase that drops the
    // span leaks it onto milvus.io.
    if (/\b(zilliz cloud|zilliz|dedicated clusters?|serverless clusters?)\b/i.test(text)) return 'en uses publication-target vocabulary (Zilliz Cloud / dedicated cluster / serverless cluster); descriptions must be product-neutral'
    if (Array.isArray(node?.enum)) {
        for (const mention of text.matchAll(/`([^`]+)`/g)) {
            const token = mention[1]
            const lower = token.toLowerCase()
            const caseInsensitive = node.enum.some(value => String(value).toLowerCase() === lower)
            const caseExact = node.enum.some(value => String(value) === token)
            if (caseInsensitive && !caseExact) return `en mentions enum value \`${token}\` with wrong casing (schema enum has the exact form)`
        }
    } else if (/\b(possible values|valid values|allowed values|supported values|values include|values are)\b/i.test(text)) {
        // A node whose own schema declares no enum must not enumerate values in
        // prose: the family's reference enums can be target-gated (x-include
        // markup hides values per publication target), and prose cannot — a
        // listed value would render on every site. The right fix for such
        // fields is copying the enum into the schema, by hand.
        return 'en enumerates possible values the node schema does not declare'
    }
    return null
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
                    {role: 'system', content: descriptionSystemPrompt()},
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

function parseDescriptions(content) {
    const parsed = parseModelContent(content)
    if (!parsed || !Array.isArray(parsed.descriptions)) fail('REST_UPSTREAM_DESCRIBE_RESPONSE_INVALID: response has no descriptions array')
    const byPath = new Map()
    for (const line of parsed.descriptions) {
        if (!line || typeof line !== 'object' || typeof line.p !== 'string' || typeof line.en !== 'string') continue
        if (!byPath.has(line.p)) byPath.set(line.p, line.en)
    }
    return byPath
}

// Property-name → reference descriptions the fragments already carry for that
// name elsewhere (the same field documented in a sibling schema is the
// highest-quality grounding there is).
function buildReferenceIndex(fragmentsDir) {
    const index = new Map()
    if (!fragmentsDir) return index
    for (const file of fs.readdirSync(fragmentsDir).filter(name => name.endsWith('.json')).sort()) {
        let document
        try {
            document = JSON.parse(fs.readFileSync(path.join(fragmentsDir, file), 'utf8'))
        } catch {
            continue
        }
        const walk = node => {
            if (Array.isArray(node)) {
                node.forEach(walk)
                return
            }
            if (!node || typeof node !== 'object') return
            const properties = node.properties
            if (properties && typeof properties === 'object') {
                for (const [name, property] of Object.entries(properties)) {
                    if (property && typeof property === 'object' && hasDescription(property)) {
                        const entry = {description: property.description, enum: Array.isArray(property.enum) ? property.enum.map(String) : undefined}
                        const list = index.get(name) || []
                        if (!list.some(existing => existing.description === entry.description)) list.push(entry)
                        index.set(name, list)
                    }
                }
            }
            for (const [key, child] of Object.entries(node)) {
                if (key.startsWith('x-')) continue
                if (child && typeof child === 'object') walk(child)
            }
        }
        walk(document)
    }
    return index
}

function referencesFor(referenceIndex, fieldName) {
    const list = referenceIndex.get(fieldName) || []
    return list.slice(0, REFERENCE_LIMIT)
}

// Operation summary lookup for prompt context ("POST /v2/... — Create ...").
function operationSummary(fragmentsDir, opKey) {
    if (!fragmentsDir || !opKey) return null
    const space = opKey.indexOf(' ')
    if (space <= 0) return null
    const method = opKey.slice(0, space).toLowerCase()
    const operationPath = opKey.slice(space + 1)
    for (const file of fs.readdirSync(fragmentsDir).filter(name => name.endsWith('.json')).sort()) {
        let document
        try {
            document = JSON.parse(fs.readFileSync(path.join(fragmentsDir, file), 'utf8'))
        } catch {
            continue
        }
        const operation = document.paths?.[operationPath]?.[method]
        if (operation && typeof operation.summary === 'string') return operation.summary
    }
    return null
}

// The addressable subtree(s) of a change-set entry: mirrors carry the field
// subtree directly; field additions wrap it once ({field: subtree});
// parameter additions carry the parameter object itself.
function entrySubtree(entry) {
    if (!entry.value || typeof entry.value !== 'object') return null
    if (entry.kind === 'mirror') return {subtree: entry.value, field: entry.opPath?.split('/').pop() ?? null}
    if (typeof entry.value.name === 'string' && typeof entry.value.in === 'string') {
        return {subtree: entry.value, field: entry.value.name}
    }
    const keys = Object.keys(entry.value)
    if (keys.length !== 1) return null
    return {subtree: entry.value[keys[0]], field: keys[0]}
}

function pendingReason(pending, fallback = 'model returned no usable descriptions') {
    if (!pending) return fallback
    if (pending.reason === 'omitted-by-model') return fallback
    if (typeof pending.detail === 'string' && pending.detail.trim()) return pending.detail
    return pending.reason ?? fallback
}

function buildDescribeStage({pendingByItemId, context}) {
    return {
        id: STAGE_ID,
        defaultMode: 'apply',
        missingKey: 'degrade',
        renderPrompt: ({batch}) => {
            const items = batch.flatMap(item => pendingByItemId.get(item.id).pending.map(entry => entry.evidence))
            const contexts = batch.map(item => pendingByItemId.get(item.id).context)
            const contextText = contexts.length === 1 ? contexts[0] : contexts.join('; ')
            return {
                system: descriptionSystemPrompt(),
                user: `Draft descriptions for these ${items.length} schema field(s). Context: ${contextText}\n\n${items.map(item => JSON.stringify(item)).join('\n')}`,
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
            const byPath = parseDescriptions(content)
            const batchItems = parseContext.batch ?? []
            return {
                decisions: batchItems.map(item => {
                    const record = pendingByItemId.get(item.id)
                    const descriptions = record.pending
                        .map(entry => ({p: entry.path, en: byPath.get(entry.path)}))
                        .filter(entry => typeof entry.en === 'string')
                    return {id: item.id, descriptions}
                }),
                rejected: [],
            }
        },
        decisionId: decision => decision?.id,
        validateDecision: (decision, validationContext) => {
            if (!decision || typeof decision !== 'object' || Array.isArray(decision)) return {ok: false, reason: 'invalid-decision'}
            if (decision.id !== validationContext.item.id) return {ok: false, reason: 'id-mismatch'}
            if (!Array.isArray(decision.descriptions)) return {ok: false, reason: 'descriptions-required'}
            const descriptions = decision.descriptions
                .filter(entry => entry && typeof entry === 'object' && typeof entry.p === 'string' && typeof entry.en === 'string')
                .map(entry => ({p: entry.p, en: entry.en}))
            return {ok: true, decision: {id: decision.id, descriptions}}
        },
        apply: ({accepted}) => ({applied: accepted.map(entry => ({id: entry.id})), proposals: []}),
    }
}

// Returns {changeSet, report}: the change set with descriptions filled on
// prose-less mirror/addition nodes, minus nothing — degraded nodes simply stay
// undescribed and ride the report back to the PR body.
async function describeChangeSet({
    changeSet,
    diff = null,
    fragmentsDir = null,
    adjudicationsPath = null,
    baseUrl,
    apiKeyEnv,
    model,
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
    if (!changeSet) fail(usage())
    if (sourceId && !restStageEnabledForSource(sourceId, STAGE_ID)) {
        if (effectiveMode !== 'report') assertRestStageEnabledForSource(sourceId, STAGE_ID)
        const skippedReport = {model: model ?? null, mode: effectiveMode, skipped: true, reason: 'stage-not-enabled-for-source', describedEntries: 0, describedNodes: 0, degraded: [], pending: [], grounding: {upstreamCommentsUsed: 0, referencesUsed: 0, upstreamValidationUsed: 0, priorAdjudicationsUsed: 0}}
        return {changeSet, report: skippedReport}
    }
    const upstreamCommentsByEntry = new Map((diff?.entries ?? []).map(entry => [entry.id, entry.upstreamComments ?? {}]))
    const upstreamValidationByEntry = new Map((diff?.entries ?? []).map(entry => [entry.id, entry.upstreamValidation ?? []]))
    // Change-set entries carry opPath but not opKey; the diff entry has it.
    const opKeyByEntry = new Map((diff?.entries ?? []).map(entry => [entry.id, entry.opKey ?? null]))
    // Settled field-level facts (2026-11-23 design): fresh prior adjudications
    // ground the entry's nodes the same way upstreamValidation does — entry
    // level, every node — so the drafted prose cannot re-draft a vocabulary a
    // human adjudication already corrected. Stale adjudications are excluded
    // by the same verdict the decision stage uses.
    const adjudications = adjudicationsPath ? loadRestUpstreamAdjudications(adjudicationsPath) : null
    const priorAdjudicationsByEntry = new Map(adjudications && diff
        ? diff.entries.map(entry => [entry.id, applicableAdjudications(adjudications, changeSet.source, entry).fresh])
        : [])
    const referenceIndex = buildReferenceIndex(fragmentsDir)
    const report = {
        model: model ?? null,
        mode: effectiveMode,
        describedEntries: 0,
        describedNodes: 0,
        degraded: [],
        pending: [],
        replay: {used: false, source: null, lineCount: 0},
        grounding: {upstreamCommentsUsed: 0, referencesUsed: 0, upstreamValidationUsed: 0, priorAdjudicationsUsed: 0},
    }
    const items = []
    const pendingByItemId = new Map()
    const usedItemIds = new Set()
    for (const [entryIndex, entry] of changeSet.entries.entries()) {
        if (!DESCRIBABLE_KINDS.has(entry.kind)) continue
        const located = entrySubtree(entry)
        if (!located) continue
        // Live references into entry.value: descriptions are written straight
        // onto these nodes, no splice-back step.
        const nodes = undescribedNodes(located.subtree)
        if (nodes.length === 0) continue
        let itemId = typeof entry.diffEntryId === 'string' && entry.diffEntryId ? entry.diffEntryId : `entry-${entryIndex}`
        if (usedItemIds.has(itemId)) itemId = `${itemId}#${entryIndex}`
        usedItemIds.add(itemId)
        const pending = nodes.map(({node, path: nodePath}) => {
            const fieldName = pathFieldName(nodePath) || located.field || nodePath
            const upstreamComment = upstreamCommentsByEntry.get(entry.diffEntryId)?.[nodePath]
            const references = referencesFor(referenceIndex, fieldName)
            const upstreamValidation = upstreamValidationByEntry.get(entry.diffEntryId) ?? []
            const priorAdjudications = priorAdjudicationsByEntry.get(entry.diffEntryId) ?? []
            if (upstreamComment) report.grounding.upstreamCommentsUsed += 1
            if (references.length > 0) report.grounding.referencesUsed += 1
            if (upstreamValidation.length > 0) report.grounding.upstreamValidationUsed += 1
            if (priorAdjudications.length > 0) report.grounding.priorAdjudicationsUsed += 1
            const evidence = {p: nodePath, field: fieldName, ...nodeEvidence(node)}
            if (upstreamComment) evidence.upstreamComment = upstreamComment
            if (references.length > 0) evidence.references = references
            if (upstreamValidation.length > 0) evidence.upstreamValidation = upstreamValidation
            if (priorAdjudications.length > 0) {
                evidence.priorAdjudications = priorAdjudications.map(record => ({
                    key: canonicalKey(record), decision: record.decision, facts: record.facts, decidedAt: record.decidedAt,
                }))
            }
            return {node, path: nodePath, evidence}
        })
        const opKey = opKeyByEntry.get(entry.diffEntryId) ?? null
        const summary = operationSummary(fragmentsDir, opKey)
        const context = `operation ${opKey ?? 'unknown'}${summary ? ` (${summary})` : ''}`
        items.push({id: itemId, diffEntryId: entry.diffEntryId, kind: entry.kind, context})
        pendingByItemId.set(itemId, {entry, located, pending, context})
    }
    const resolvedLimits = resolveRestLimits({
        stageId: STAGE_ID,
        args: limitArgs,
        env,
        overrides: limits ?? {},
        legacy: {retries, timeoutMs},
    })
    const replayPath = replayDecisionsPath ?? agentDecisions ?? null
    const replayInput = replayPath ? fs.readFileSync(replayPath, 'utf8') : null
    const context = {
        diff,
        changeSet,
        sourceId: sourceId ?? changeSet.source,
        scope: 'rest',
    }
    const runtimeReport = await runRestAgentStage({
        stage: buildDescribeStage({pendingByItemId, context}),
        stageId: STAGE_ID,
        items,
        context,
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
            legacyCode: 'REST_UPSTREAM_DESCRIBE_API_KEY_MISSING',
        }),
    })
    if (runtimeReport.skipped) return {changeSet, report: {...report, skipped: true, reason: 'stage-not-enabled-for-source'}}
    if (replayPath) {
        runtimeReport.replay = {used: true, source: replayPath, lineCount: replayInput.split('\n').filter(line => line.trim().length > 0).length}
    }
    const pendingById = new Map(runtimeReport.results.pending.map(entry => [entry.id, entry]))
    const acceptedById = new Map(runtimeReport.results.accepted.map(entry => [entry.id, entry.decision]))
    report.model = runtimeReport.model ?? model ?? null
    report.pending = runtimeReport.results.pending
    report.replay = runtimeReport.replay
    report.agent = {
        status: runtimeReport.status,
        reason: runtimeReport.reason,
        replayed: runtimeReport.replayed,
        counts: runtimeReport.counts,
        usage: runtimeReport.usage,
        deadline: runtimeReport.deadline,
        accounting: runtimeReport.accounting,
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
    for (const item of items) {
        const record = pendingByItemId.get(item.id)
        const pending = pendingById.get(item.id)
        const decision = acceptedById.get(item.id)
        let filled = 0
        if (pending || !decision) {
            const reason = pendingReason(pending, decision ? 'model returned no usable descriptions' : 'model returned no usable descriptions')
            for (const entry of record.pending) {
                report.degraded.push({diffEntryId: record.entry.diffEntryId, kind: record.entry.kind, path: entry.path, reason})
            }
            continue
        }
        const byPath = new Map((decision.descriptions ?? []).map(line => [line.p, line.en]))
        for (const entry of record.pending) {
            const en = byPath.get(entry.path)
            const rejection = en === undefined ? 'no line for this path' : descriptionRejection({node: entry.node, en})
            if (rejection) {
                report.degraded.push({diffEntryId: record.entry.diffEntryId, kind: record.entry.kind, path: entry.path, reason: rejection})
                continue
            }
            entry.node.description = en.trim()
            filled += 1
        }
        if (filled === 0) continue
        report.describedEntries += 1
        report.describedNodes += filled
    }

    // All-degraded guard, same shape as the translate stage: every pending
    // node failing while none was described is a gateway/contract problem, not
    // content judgment — fail loudly instead of shipping a silent no-op.
    // `report` mode degrades to an explicit pending list instead.
    const pendingNodes = report.describedNodes + report.degraded.length
    if (pendingNodes > 0 && report.describedNodes === 0 && effectiveMode !== 'report') {
        fail('REST_UPSTREAM_DESCRIBE_ALL_DEGRADED: every mirror/addition node failed description; the describe report artifact lists them — restore the gateway and re-run')
    }
    return {changeSet, report}
}

async function main() {
    const args = parseArgs(process.argv.slice(2))
    const mode = resolveRestMode(args.get('mode'), {fallback: 'apply'})
    if (!args.get('change-set')) fail(usage())
    if (mode !== 'report' && !args.get('out')) fail(usage())
    const replayPath = args.get('agent-decisions') ?? null
    assertOutputsDoNotOverwriteReplay({
        replayPath,
        outputs: [args.get('out'), args.get('report'), args.get('agent-decisions-out')],
    })
    const changeSet = JSON.parse(fs.readFileSync(args.get('change-set'), 'utf8'))
    const diff = args.get('diff') ? JSON.parse(fs.readFileSync(args.get('diff'), 'utf8')) : null
    const {changeSet: described, report} = await describeChangeSet({
        changeSet,
        diff,
        fragmentsDir: args.get('fragments') ?? null,
        adjudicationsPath: args.get('adjudications') ?? null,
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
    if (mode !== 'report' && args.get('out')) {
        fs.mkdirSync(path.dirname(path.resolve(args.get('out'))), {recursive: true})
        fs.writeFileSync(args.get('out'), `${JSON.stringify(described, null, 2)}\n`)
    }
    if (args.get('report')) writeJsonFile(args.get('report'), report)
    console.log(`describe: ${report.describedNodes} node(s) across ${report.describedEntries} entr(ies); ${report.degraded.length} degraded to human review -> ${mode === 'report' ? (args.get('report') ?? '(report only)') : args.get('out')}`)
}

if (require.main === module) {
    main().catch(error => {
        console.error(error.message)
        process.exit(1)
    })
}

module.exports = {describeChangeSet, descriptionSystemPrompt, descriptionRejection, entrySubtree, buildReferenceIndex, nodeEvidence, pathFieldName, parseDescriptions, MAX_DESCRIPTION_LENGTH}
