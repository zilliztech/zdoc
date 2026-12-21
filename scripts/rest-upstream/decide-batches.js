#!/usr/bin/env node
'use strict'

// Batched decision-stage caller for the decisions-first refresh pipeline.
// US-09 (PR-9) routes every paid call through the shared agent runtime
// (budgets/deadline/caps/concurrency/missing-key replay/accounting) while the
// prompts, response validation, citation gate and assembler contract stay
// exactly as before. `mode=report` never writes the stage outputs or the
// decision store and lists pending work; `stage`/`apply` fail closed on any
// incomplete batch. `--agent-decisions` replays a recorded artifact offline
// with zero model calls and refuses to overwrite its input.

const fs = require('node:fs')
const path = require('node:path')

const TOOLING_ROOT = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'rest')
const {buildCandidateRecords, UNFRAGMENTED_OPERATIONS_BUCKET} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'candidates'))
const {decisionShapeError, stanceError} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'assembler'))
const {applicableAdjudications, canonicalKey, loadRestUpstreamAdjudications} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'adjudications'))
const {
  assertLegacyKeyPresentForWriteMode,
  assertOutputsDoNotOverwriteReplay,
  getRestSourceConfig,
  resolveRestLimits,
  resolveRestMode,
  restStageEnabledForSource,
  runRestAgentStage,
  writeJsonFile,
  writeRestAgentArtifacts,
  writeTextFile,
} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'restAgentRuntime'))
const {
  createRestStanceDecisionRecords,
  recordRestDecisions,
  writeRestDecisionArtifact,
} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'restDecisions'))
const {serializeAgentDecisionArtifactJsonl} = require(path.join(TOOLING_ROOT, '..', 'common', 'upstream', 'production-schemas'))

const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000
const DEFAULT_RETRIES = 3
const DEFAULT_MIN_COVERAGE = 0.5
const STAGE_ID = 'decide-batches'

function usage() {
    return 'Usage: node scripts/rest-upstream/decide-batches.js --diff <path> --out <decisions.jsonl> [--mode report|stage|apply] [--base-url <url>] [--api-key-env <NAME>] [--model <id>] [--adjudications <path>] [--report <path>] [--min-coverage 0.5] [--timeout-ms 300000] [--retries 3] [--agent-decisions <path>] [--agent-decisions-out <path>] [--agent-artifacts-dir <dir>] [--decisions-store <path>] [--rest-decisions-out <path>] [--max-items N] [--max-batches N] [--deadline-ms N] [--batch-size N] [--max-concurrency N] [--max-cost-usd N] [--source <id>]'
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

// Decision rules for the stance-only stage (2026-10-30 merge model). Structure
// is never requested: loci and values are derived downstream from the diff
// itself. Prose, field mirrors, and added fields/params never appear as
// candidates at all — structure follows upstream automatically, the fragments
// keep their own text, and branch placement of new fields runs in its own
// stage — so the model judges semantics only.
function decisionSystemPrompt() {
    return [
        'You are the REST documentation refresh decision stage. For every candidate drift entry you take at most one stance. You never write paths, values, or any structure: the pipeline derives them deterministically from the drift itself.',
        'Output strict JSON only: {"decisions":[...]} where each element is exactly one of',
        '{"diffEntryId":"<the candidate id copied verbatim>","action":"adopt"}',
        '{"diffEntryId":"<id>","action":"skip","reason":"<short why>"}',
        '{"diffEntryId":"<id>","action":"ledger","classification":"adopted|rejected|deferred|external","reason":"<short why>"}',
        'Candidates you omit entirely count as skip-for-human-review, so only emit lines you are confident about.',
        'Rules:',
        '1. upstream-modified with change=deprecated (operation-level deprecation flip): adopt.',
        '2. upstream-modified with change=required and after=true (upstream now requires the parameter): adopt.',
        '3. upstream-modified with change=required and after=false (upstream relaxed the parameter): omit whenever the summary shows requiresConfirmation=required-relaxation; otherwise adopt only when unambiguous.',
        '4. upstream-added (new operations) and unattributed (unplaced fields on scenario-branched bodies): emit a ledger proposal, classification deferred, reason naming the operation and field. Never adopt.',
        '5. fragment-only operations (retirement candidates): omit — retirement is a human content decision. Never adopt, never ledger.',
        '6. Description, summary, schema-mirror, and added-field/param drift never appear as candidates: prose stays local, structure follows upstream, and new fields are placed by a separate stage. If you believe upstream prose is materially better, note it in a skip reason.',
        '7. Copy diffEntryId values verbatim. Never invent, shorten, or reformat an id.',
        '8. A candidate line whose summary carries "|| prior adjudication(s) <key> — facts: …" records settled field-level facts from an earlier human adjudication. Align your stance with those facts: emit {"diffEntryId":"<id>","action":"adopt","adjudication":"<one key copied verbatim from the annotation>"}. To contradict a recorded fact you must carry the same "adjudication" key plus "deviationReason":"<why the facts no longer hold>". An annotation marked STALE means the upstream moved: never align with stale facts — skip with your reasoning or deviate explicitly, and never cite the stale key.',
    ].join('\n')
}

// Tolerant response parsing: json_object providers occasionally append a second
// object or commentary. Take the first balanced JSON object and parse it.
function parseModelContent(content) {
    if (typeof content !== 'string') fail('REST_UPSTREAM_DECIDE_RESPONSE_EMPTY')
    let text = content.trim()
    const fence = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/)
    if (fence) text = fence[1].trim()
    try {
        return JSON.parse(text)
    } catch { /* fall through to balanced-object scan */ }
    const start = text.indexOf('{')
    if (start < 0) fail(`REST_UPSTREAM_DECIDE_RESPONSE_UNPARSEABLE: no JSON object in: ${content.slice(0, 200)}`)
    let depth = 0
    let inString = false
    let escaped = false
    for (let index = start; index < text.length; index++) {
        const character = text[index]
        if (inString) {
            if (escaped) escaped = false
            else if (character === '\\') escaped = true
            else if (character === '"') inString = false
            continue
        }
        if (character === '"') inString = true
        else if (character === '{') depth += 1
        else if (character === '}') {
            depth -= 1
            if (depth === 0) {
                try {
                    return JSON.parse(text.slice(start, index + 1))
                } catch (error) {
                    fail(`REST_UPSTREAM_DECIDE_RESPONSE_UNPARSEABLE: ${error.message}`)
                }
            }
        }
    }
    fail(`REST_UPSTREAM_DECIDE_RESPONSE_UNPARSEABLE: unbalanced JSON in: ${content.slice(0, 200)}`)
}

// Post-validation of one model stance line. Returns {decision} when the line is
// a usable stance for this batch, or {rejected, reason} — a bad line never
// fails the batch on its own; the coverage gate and the assembler judge.
function acceptDecisionLine(line, candidateIds, entryById, applicableById = null) {
    if (!line || typeof line !== 'object' || Array.isArray(line)) return {rejected: 'not an object'}
    if (typeof line.diffEntryId !== 'string' || !candidateIds.has(line.diffEntryId)) return {rejected: `unknown or invented diffEntryId: ${JSON.stringify(line.diffEntryId)}`}
    const shapeError = decisionShapeError(line)
    if (shapeError) return {rejected: `contract: ${shapeError}`}
    const assemblabilityError = stanceError(line, entryById.get(line.diffEntryId))
    if (assemblabilityError) return {rejected: `not mechanically writable: ${assemblabilityError}`}
    const applicable = applicableById?.get(line.diffEntryId)
    if (line.deviationReason !== undefined && line.adjudication === undefined) return {rejected: 'deviationReason requires adjudication'}
    if (line.adjudication !== undefined && (!applicable || !applicable.keys.has(line.adjudication))) {
        return {rejected: `unknown, stale, or non-applicable adjudication key: ${JSON.stringify(line.adjudication)}`}
    }
    if (applicable && applicable.keys.size > 0 && ['adopt', 'ledger'].includes(line.action) && line.adjudication === undefined) {
        return {rejected: `prior adjudication(s) ${[...applicable.keys].join(', ')} govern this entry; cite one via "adjudication" or omit the line for human review`}
    }
    return {decision: line}
}

// The provisioned gateway vars (DEEPSEEK_BASE_URL and friends) follow the
// OpenAI SDK convention where the base URL already carries the /v1 prefix;
// accept both shapes so this never POSTs to a doubled /v1/v1 path again.
function chatCompletionsUrl(baseUrl) {
    return `${baseUrl.replace(/\/+$/, '').replace(/\/v1$/, '')}/v1/chat/completions`
}

async function callModel({candidates, baseUrl, apiKey, model, timeoutMs, fetchImpl}) {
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
                    {role: 'system', content: decisionSystemPrompt()},
                    {role: 'user', content: `Take stances on these ${candidates.length} candidates. Each line is a JSON object: field "d" is the id to copy verbatim, field "c" is the drift summary.\n\n${candidates.map(line => JSON.stringify(line)).join('\n')}`},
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

// The in-prompt carrier of prior adjudications (2026-11-23 design, 2026-11-25
// review conditions 1/2/4): the annotation restates the settled facts and the
// canonical key the stance must cite, and flags STALE entries so the model
// never aligns with facts the current upstream payload no longer confirms.
function candidateAdjudicationAnnotation(applicable) {
    if (!applicable) return ''
    const parts = []
    if (applicable.fresh.length > 0) {
        parts.push(`|| prior adjudication(s) ${applicable.fresh.map(entry => canonicalKey(entry)).join(' + ')} — facts: ${applicable.fresh.flatMap(entry => entry.facts).join(' ')} (evidence: ${evidenceLabel(applicable.fresh[0])}, decided ${applicable.fresh[0].decidedAt}); align and cite one key via "adjudication"`)
    }
    if (applicable.stale.length > 0) {
        parts.push(`|| prior adjudication(s) ${applicable.stale.map(entry => canonicalKey(entry)).join(' + ')} STALE this round — the recorded literals no longer hold in the upstream payload; re-adjudicate and never cite the stale key`)
    }
    return parts.length ? ` ${parts.join(' ')}` : ''
}

function evidenceLabel(entry) {
    const evidence = entry?.evidence ?? {}
    if (Number.isInteger(evidence.pr)) return `PR #${evidence.pr}`
    if (typeof evidence.upstreamIssue === 'string' && evidence.upstreamIssue) return evidence.upstreamIssue
    return 'adjudications.json'
}

function adjudicationKeyDetails(entry) {
    return {decidedAt: entry.decidedAt, pr: entry.evidence.pr ?? null,
        ...(entry.evidence.upstreamIssue ? {upstreamIssue: entry.evidence.upstreamIssue} : {}),
        ...(entry.evidence.commentUrl ? {commentUrl: entry.evidence.commentUrl} : {})}
}

const sortKeyEntries = (left, right) => (left[0] < right[0] ? -1 : left[0] > right[0] ? 1 : 0)

function summarizeAdjudications(stances, applicableById) {
    if (!applicableById) {
        return {applied: 0, deviated: 0, stale: [], details: {}}
    }
    const staleKeys = new Set()
    const keyDetails = new Map()
    for (const applicable of applicableById.values()) {
        for (const entry of applicable?.stale ?? []) {
            const key = canonicalKey(entry)
            staleKeys.add(key)
            keyDetails.set(key, adjudicationKeyDetails(entry))
        }
        for (const entry of applicable?.fresh ?? []) {
            keyDetails.set(canonicalKey(entry), adjudicationKeyDetails(entry))
        }
    }
    return {
        applied: stances.filter(stance => stance.adjudication !== undefined && stance.deviationReason === undefined).length,
        deviated: stances.filter(stance => stance.deviationReason !== undefined).length,
        stale: [...staleKeys].sort(),
        details: Object.fromEntries([...keyDetails].sort(sortKeyEntries)),
    }
}

function summarizeItemDecision({item, info, stances, rejected}) {
    const baseStances = stances.filter(stance => info.stanceBaseIds.has(stance.diffEntryId)).length
    const coverageBase = info.coverageBase
    const coverage = coverageBase === 0 ? 1 : baseStances / coverageBase
    return {
        id: item.id,
        fragment: info.fragment,
        candidates: info.candidates.length,
        omittableByRule: info.omittableCount,
        stanceBase: coverageBase,
        stances,
        rejected,
        coverage,
        adjudications: summarizeAdjudications(stances, info.applicableById),
    }
}

function buildDecideStage({minCoverage, context, replayUsed}) {
    return {
        id: STAGE_ID,
        defaultMode: 'apply',
        missingKey: 'degrade',
        renderPrompt: ({batch}) => {
            const candidates = batch.flatMap(item => context.batchInfoById.get(item.id).candidates)
            return {
                system: decisionSystemPrompt(),
                user: `Take stances on these ${candidates.length} candidates. Each line is a JSON object: field "d" is the id to copy verbatim, field "c" is the drift summary.\n\n${candidates.map(line => JSON.stringify(line)).join('\n')}`,
            }
        },
        parse: async (content, parseContext) => {
            if (parseContext.replay) {
                const lines = String(content ?? '').split('\n').filter(line => line.trim().length > 0)
                const records = []
                for (const [index, line] of lines.entries()) {
                    try {
                        records.push(JSON.parse(line))
                    } catch (error) {
                        throw new Error(`REST_UPSTREAM_REPLAY_MALFORMED_JSON: ${index + 1}: ${error.message}`)
                    }
                }
                if (records.length === 0) return {decisions: [], rejected: []}
                const itemIds = new Set(context.itemsById.keys())
                if (records.every(record => record && typeof record === 'object' && typeof record.id === 'string' && itemIds.has(record.id) && Array.isArray(record.stances))) {
                    return {decisions: records, rejected: []}
                }
                // Accept the historical raw stance lines too: group them by the
                // fragment bucket that owns the diffEntryId so replay still
                // validates every line against the same candidate set.
                const byItem = new Map()
                const unknownLines = []
                for (const record of records) {
                    const entryId = record && typeof record === 'object' ? record.diffEntryId : null
                    const ownerId = typeof entryId === 'string' ? context.itemIdByCandidateId.get(entryId) : null
                    if (!ownerId) {
                        unknownLines.push({id: typeof record?.id === 'string' ? record.id : null, reason: 'unknown-id'})
                        continue
                    }
                    if (!byItem.has(ownerId)) byItem.set(ownerId, [])
                    byItem.get(ownerId).push(record)
                }
                const decisions = []
                for (const item of context.itemsById.values()) {
                    if (!byItem.has(item.id)) continue
                    const info = context.batchInfoById.get(item.id)
                    const stances = []
                    const rejected = []
                    const seen = new Set()
                    for (const line of byItem.get(item.id)) {
                        const verdict = acceptDecisionLine(line, info.candidateIds, context.entryById, info.applicableById)
                        if (verdict.rejected) rejected.push({line, reason: verdict.rejected})
                        else if (seen.has(verdict.decision.diffEntryId)) rejected.push({line, reason: 'duplicate diffEntryId in one response'})
                        else {
                            seen.add(verdict.decision.diffEntryId)
                            stances.push(verdict.decision)
                        }
                    }
                    decisions.push(summarizeItemDecision({item, info, stances, rejected}))
                }
                return {decisions: decisions.length > 0 ? decisions : records, rejected: unknownLines}
            }
            const parsed = parseModelContent(content)
            if (!parsed || !Array.isArray(parsed.decisions)) throw new Error('response has no decisions array')
            const batchItems = parseContext.batch ?? []
            const decisions = []
            const seenUnknown = new Set()
            for (const [itemIndex, item] of batchItems.entries()) {
                const info = context.batchInfoById.get(item.id)
                const stances = []
                const rejected = []
                const seen = new Set()
                for (const line of parsed.decisions) {
                    const targetId = line && typeof line === 'object' && typeof line.diffEntryId === 'string'
                        ? context.itemIdByCandidateId.get(line.diffEntryId)
                        : null
                    if (targetId && targetId !== item.id) continue
                    if (!targetId && itemIndex > 0) continue
                    if (!targetId && line && typeof line === 'object' && typeof line.diffEntryId === 'string') {
                        if (seenUnknown.has(line.diffEntryId)) continue
                        seenUnknown.add(line.diffEntryId)
                    }
                    const verdict = acceptDecisionLine(line, info.candidateIds, context.entryById, info.applicableById)
                    if (verdict.rejected) {
                        rejected.push({line, reason: verdict.rejected})
                        continue
                    }
                    if (seen.has(verdict.decision.diffEntryId)) {
                        rejected.push({line, reason: 'duplicate diffEntryId in one response'})
                        continue
                    }
                    seen.add(verdict.decision.diffEntryId)
                    stances.push(verdict.decision)
                }
                decisions.push(summarizeItemDecision({item, info, stances, rejected}))
            }
            return {decisions, rejected: []}
        },
        decisionId: decision => decision?.id,
        validateDecision: (decision, validationContext) => {
            if (!decision || typeof decision !== 'object' || Array.isArray(decision)) return {ok: false, reason: 'invalid-decision'}
            if (decision.id !== validationContext.item.id) return {ok: false, reason: 'id-mismatch'}
            const info = context.batchInfoById.get(validationContext.item.id)
            if (!info) return {ok: false, reason: 'unknown-item'}
            if (!Array.isArray(decision.stances)) return {ok: false, reason: 'stances-required'}
            const stances = []
            const seen = new Set()
            for (const line of decision.stances) {
                const verdict = acceptDecisionLine(line, info.candidateIds, context.entryById, info.applicableById)
                if (verdict.rejected) return {ok: false, reason: verdict.rejected}
                if (seen.has(verdict.decision.diffEntryId)) return {ok: false, reason: 'duplicate diffEntryId in one response'}
                seen.add(verdict.decision.diffEntryId)
                stances.push(verdict.decision)
            }
            const rejected = Array.isArray(decision.rejected)
                ? decision.rejected.map(entry => ({line: entry?.line ?? null, reason: entry?.reason ?? 'rejected'}))
                : []
            return {ok: true, decision: summarizeItemDecision({item: validationContext.item, info, stances, rejected})}
        },
        acceptance: ({accepted, batch}) => {
            for (const entry of accepted) {
                const decision = entry.decision
                const info = context.batchInfoById.get(entry.id)
                const coverageBase = info?.coverageBase ?? decision.stanceBase ?? 0
                const baseStances = (decision.stances ?? []).filter(stance => info?.stanceBaseIds?.has(stance.diffEntryId)).length
                const coverage = coverageBase === 0 ? 1 : baseStances / coverageBase
                if (coverage < minCoverage) {
                    return {
                        ok: false,
                        reason: `stance coverage ${(coverage * 100).toFixed(1)}% < ${(minCoverage * 100).toFixed(1)}% (${baseStances}/${coverageBase})`,
                    }
                }
            }
            if (accepted.length < batch.length) {
                return {ok: false, reason: 'incomplete-batch'}
            }
            return true
        },
        apply: ({accepted}) => ({applied: accepted.map(entry => ({id: entry.id})), proposals: []}),
    }
}

function pendingFailureMessage(pending, {items, limits, callEvents}) {
    const itemIndex = items.findIndex(item => item.id === pending.id)
    const batchSize = limits?.batchSize ?? 1
    const batchIndex = itemIndex >= 0 ? Math.floor(itemIndex / batchSize) : -1
    const attempts = batchIndex >= 0
        ? Math.max(0, ...callEvents.filter(event => event.batchIndex === batchIndex).map(event => event.attempt ?? 0))
        : 0
    return `REST_UPSTREAM_DECIDE_BATCH_FAILED: ${pending.id} after ${attempts} attempt(s): ${pending.reason}${pending.detail ? ` (${pending.detail})` : ''}`
}

async function decideBatches({
    diffPath,
    outPath,
    baseUrl,
    apiKeyEnv,
    model,
    reportPath = null,
    adjudicationsPath = null,
    minCoverage = DEFAULT_MIN_COVERAGE,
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
    decisionsStorePath = null,
    restDecisionsOut = null,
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
    if (!diffPath) fail(usage())
    if (effectiveMode !== 'report' && !outPath) fail(usage())
    if (sourceId && !restStageEnabledForSource(sourceId, STAGE_ID)) {
        if (effectiveMode !== 'report') {
            const {assertRestStageEnabledForSource} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'restAgentRuntime'))
            assertRestStageEnabledForSource(sourceId, STAGE_ID)
        }
        const emptySummary = {candidates: 0, stances: 0, rejectedLines: 0, batches: 0, adjudications: {applied: 0, deviated: 0, stale: [], details: {}}}
        const skippedReport = {source: null, upstreamPin: null, model: model ?? null, mode: effectiveMode, skipped: true, reason: 'stage-not-enabled-for-source', summary: emptySummary, batches: [], pending: []}
        if (reportPath) writeJsonFile(reportPath, skippedReport)
        return {summary: emptySummary, batches: [], pending: [], report: skippedReport, skipped: true}
    }
    const diff = JSON.parse(fs.readFileSync(diffPath, 'utf8'))
    const effectiveSourceId = sourceId ?? (getRestSourceConfig(diff.source) ? diff.source : null)
    if (effectiveSourceId && !restStageEnabledForSource(effectiveSourceId, STAGE_ID)) {
        if (effectiveMode !== 'report') {
            const {assertRestStageEnabledForSource} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'restAgentRuntime'))
            assertRestStageEnabledForSource(effectiveSourceId, STAGE_ID)
        }
        const emptySummary = {candidates: 0, stances: 0, rejectedLines: 0, batches: 0, adjudications: {applied: 0, deviated: 0, stale: [], details: {}}}
        const skippedReport = {source: diff.source, upstreamPin: diff.upstreamPin, model: model ?? null, mode: effectiveMode, skipped: true, reason: 'stage-not-enabled-for-source', summary: emptySummary, batches: [], pending: []}
        if (reportPath) writeJsonFile(reportPath, skippedReport)
        return {summary: emptySummary, batches: [], pending: [], report: skippedReport, skipped: true}
    }
    const entryById = new Map(diff.entries.map(entry => [entry.id, entry]))
    const adjudications = adjudicationsPath ? loadRestUpstreamAdjudications(adjudicationsPath) : null
    const fragments = [...new Set(diff.entries.map(entry => entry.fragment ?? UNFRAGMENTED_OPERATIONS_BUCKET))].sort()
    const items = []
    const batchInfoById = new Map()
    const itemIdByCandidateId = new Map()
    const itemsById = new Map()
    for (const fragment of fragments) {
        const records = buildCandidateRecords(diff, {fragmentFilter: fragment})
        if (records.length === 0) continue
        const applicableById = new Map(records.map(record => {
            const entry = entryById.get(record.d)
            return [record.d, adjudications && entry ? applicableAdjudications(adjudications, diff.source, entry) : null]
        }))
        const candidates = records.map(record => ({d: record.d, c: record.c + candidateAdjudicationAnnotation(applicableById.get(record.d))}))
        const candidateIds = new Set(candidates.map(line => line.d))
        const stanceBaseIds = new Set(records.filter(record => record.stanceExpected).map(record => record.d))
        const item = {id: fragment, fragment}
        items.push(item)
        itemsById.set(item.id, item)
        for (const candidateId of candidateIds) itemIdByCandidateId.set(candidateId, item.id)
        batchInfoById.set(item.id, {
            fragment,
            candidates,
            candidateIds,
            applicableById,
            stanceBaseIds,
            coverageBase: stanceBaseIds.size,
            omittableCount: records.length - stanceBaseIds.size,
        })
    }
    const resolvedLimits = resolveRestLimits({
        stageId: STAGE_ID,
        args: limitArgs,
        env,
        overrides: limits ?? {},
        legacy: {retries, timeoutMs},
    })
    const replayPath = replayDecisionsPath ?? agentDecisions ?? null
    const context = {
        diff,
        entryById,
        adjudications,
        batchInfoById,
        itemsById,
        itemIdByCandidateId,
        sourceId: effectiveSourceId ?? diff.source,
        minCoverage,
        scope: 'rest',
    }
    const replayInput = replayPath ? fs.readFileSync(replayPath, 'utf8') : null
    const stageDefinition = buildDecideStage({minCoverage, context})
    const runtimeReport = await runRestAgentStage({
        stage: stageDefinition,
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
            legacyCode: 'REST_UPSTREAM_DECIDE_API_KEY_MISSING',
        }),
    })
    if (runtimeReport.skipped) {
        const emptySummary = {candidates: 0, stances: 0, rejectedLines: 0, batches: 0, adjudications: {applied: 0, deviated: 0, stale: [], details: {}}}
        return {summary: emptySummary, batches: [], pending: [], skipped: true}
    }
    if (replayPath) {
        runtimeReport.replay = {used: true, source: replayPath, lineCount: replayInput.split('\n').filter(line => line.trim().length > 0).length}
    }
    const acceptedEntries = runtimeReport.results.accepted
    const pendingEntries = runtimeReport.results.pending
    if (effectiveMode !== 'report' && pendingEntries.length > 0) {
        throw new Error(pendingFailureMessage(pendingEntries[0], {items, limits: resolvedLimits, callEvents: runtimeReport.callEvents}))
    }
    const itemOrder = new Map(items.map((item, index) => [item.id, index]))
    acceptedEntries.sort((left, right) => (itemOrder.get(left.id) ?? 0) - (itemOrder.get(right.id) ?? 0))
    const callEvents = runtimeReport.callEvents
    const batches = acceptedEntries.map(entry => {
        const decision = entry.decision
        const itemIndex = itemOrder.get(entry.id) ?? 0
        const batchIndex = Math.floor(itemIndex / resolvedLimits.batchSize)
        const attempts = runtimeReport.replay.used
            ? 0
            : Math.max(0, ...callEvents.filter(event => event.batchIndex === batchIndex).map(event => event.attempt ?? 0))
        return {
            fragment: decision.fragment,
            candidates: decision.candidates,
            omittableByRule: decision.omittableByRule,
            stanceBase: decision.stanceBase,
            stances: decision.stances.length,
            coverage: decision.coverage,
            attempts,
            rejected: decision.rejected ?? [],
            adjudications: decision.adjudications,
        }
    })
    const acceptedStances = acceptedEntries.flatMap(entry => entry.decision.stances ?? [])
    const summary = {
        candidates: batches.reduce((total, batch) => total + batch.candidates, 0),
        stances: acceptedStances.length,
        rejectedLines: batches.reduce((total, batch) => total + batch.rejected.length, 0),
        batches: batches.length,
        adjudications: {
            applied: batches.reduce((total, batch) => total + batch.adjudications.applied, 0),
            deviated: batches.reduce((total, batch) => total + batch.adjudications.deviated, 0),
            stale: [...new Set(batches.flatMap(batch => batch.adjudications.stale))].sort(),
            details: Object.fromEntries(batches.flatMap(batch => Object.entries(batch.adjudications.details)).sort(sortKeyEntries)),
        },
    }
    const reportModel = runtimeReport.model ?? model ?? null
    const reportDocument = {
        source: diff.source,
        upstreamPin: diff.upstreamPin,
        model: reportModel,
        mode: effectiveMode,
        summary,
        batches,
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
    assertOutputsDoNotOverwriteReplay({
        replayPath,
        outputs: [outPath, reportPath, decisionsStorePath, restDecisionsOut, agentDecisionsOut],
    })
    if (effectiveMode !== 'report' && outPath) {
        writeTextFile(outPath, `${acceptedStances.map(decision => JSON.stringify(decision)).join('\n')}\n`)
    }
    if (reportPath) writeJsonFile(reportPath, reportDocument)
    const decisionRecords = acceptedStances.length > 0
        ? createRestStanceDecisionRecords({
            source: diff.source,
            stances: acceptedStances,
            entryByDiffEntryId: entryById,
            upstreamPin: diff.upstreamPin,
            model: reportModel,
            stage: STAGE_ID,
        })
        : []
    if (effectiveMode !== 'report' && decisionsStorePath && decisionRecords.length > 0) {
        recordRestDecisions({storePath: decisionsStorePath, records: decisionRecords})
    }
    if (effectiveMode !== 'report' && restDecisionsOut) {
        writeRestDecisionArtifact({filePath: restDecisionsOut, records: decisionRecords, replaySourcePath: replayPath})
    }
    if (agentArtifactsDir) {
        writeRestAgentArtifacts({
            outDir: agentArtifactsDir,
            stageId: STAGE_ID,
            report: runtimeReport,
            replaySourcePath: replayPath,
        })
    }
    if (agentDecisionsOut) {
        writeTextFile(agentDecisionsOut, serializeAgentDecisionArtifactJsonl(runtimeReport.decisions))
    }
    console.log(`decided ${summary.stances}/${summary.candidates} candidate(s) across ${summary.batches} batch(es); ${summary.rejectedLines} rejected line(s); adjudications ${summary.adjudications.applied} aligned / ${summary.adjudications.deviated} deviated / ${summary.adjudications.stale.length} stale -> ${effectiveMode === 'report' ? (reportPath ?? '(report only)') : outPath}`)
    return {summary, batches, pending: pendingEntries, report: reportDocument, replay: runtimeReport.replay}
}

async function main() {
    const args = parseArgs(process.argv.slice(2))
    const mode = resolveRestMode(args.get('mode'), {fallback: 'apply'})
    if (mode !== 'report') {
        if (!args.get('diff') || !args.get('out')) fail(usage())
    } else if (!args.get('diff')) {
        fail(usage())
    }
    await decideBatches({
        diffPath: args.get('diff'),
        outPath: args.get('out') ?? null,
        baseUrl: args.get('base-url'),
        apiKeyEnv: args.get('api-key-env'),
        model: args.get('model'),
        reportPath: args.get('report') ?? null,
        adjudicationsPath: args.get('adjudications') ?? null,
        minCoverage: args.has('min-coverage') ? Number(args.get('min-coverage')) : DEFAULT_MIN_COVERAGE,
        timeoutMs: args.has('timeout-ms') ? Number(args.get('timeout-ms')) : DEFAULT_TIMEOUT_MS,
        retries: args.has('retries') ? Number(args.get('retries')) : DEFAULT_RETRIES,
        mode,
        sourceId: args.get('source') ?? null,
        agentDecisions: args.get('agent-decisions') ?? null,
        agentDecisionsOut: args.get('agent-decisions-out') ?? null,
        agentArtifactsDir: args.get('agent-artifacts-dir') ?? null,
        decisionsStorePath: args.get('decisions-store') ?? null,
        restDecisionsOut: args.get('rest-decisions-out') ?? null,
        limitArgs: args,
    })
}

if (require.main === module) {
    main().catch(error => {
        console.error(error.message)
        process.exit(1)
    })
}

module.exports = {decideBatches, parseModelContent, acceptDecisionLine, decisionSystemPrompt, chatCompletionsUrl, parseArgs, candidateAdjudicationAnnotation, DEFAULT_MIN_COVERAGE}
