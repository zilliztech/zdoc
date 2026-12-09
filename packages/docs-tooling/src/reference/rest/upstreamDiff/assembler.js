// Deterministic assembler for the decisions-first refresh pipeline (2026-10-29;
// 2026-10-30 merge model). Three lanes:
//   - AUTO (no stance): field mirrors (change.kind "schema") rebuild the field
//     subtree from the diff's own upstream bytes with local prose merged back
//     in; added fields/parameters become additions — into scenario branches
//     when the branch plan places them, else into the unbranched schema.
//   - STANCE (model): operation deprecation, parameter required booleans,
//     ledger attribution (upstream-added / fragment-only / unattributed).
//   - REPORT (human): prose drift, fragment-only fields upstream retired
//     (split by ledger source attribution into same-track and cross-track
//     lists), unplaced additions, relaxation-flagged mirrors, branch
//     reorganizations.
// The model never writes a path or a value: every structural byte derives from
// the diff entry itself. The applier and its gates stay the final authority;
// assembler output is a plain v1.0 change set so every existing binding/
// confirmation/normalization rule keeps applying unchanged.

const fs = require('node:fs')
const path = require('node:path')
const Ajv2020 = require('ajv/dist/2020')
const {diffDigestOf} = require('./changeSet')
const {mergeMirrorProse, refTargetOf, mirrorLocalView, undescribedNodes} = require('./mirror')
const {buildPlacementRecords, validatePlacements, branchLabelsForScope} = require('./branchPlan')
const {applicableAdjudications} = require('./adjudications')

const decisionsSchema = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'rest-upstream-decisions.schema.json'), 'utf8'))
const validateDecision = new Ajv2020({allErrors: true, strict: false}).compile(decisionsSchema)

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

// Scalar constraint leaves the diff may report on a field or parameter. Schema
// membership drift arrives as change.kind "required", never as this key.
const CONSTRAINT_KEYS = new Set([
    'type', 'format', 'minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum',
    'minLength', 'maxLength', 'pattern', 'minItems', 'maxItems', 'uniqueItems',
    'enum', 'default', 'nullable', 'deprecated',
])
const PROSE_KINDS = new Set(['description', 'summary'])
const MIRROR_KINDS = new Set(['schema'])
const LIFECYCLE_KEYS = new Set(['x-added-at', 'x-last-modified', 'x-deprecated-since'])
const ADOPTABLE_CATEGORIES = new Set(['upstream-modified'])
// The applier binds ledger drafts to operation-level drift only, so the
// assembler refuses them earlier with the same rule.
const LEDGERABLE_CATEGORIES = new Set(['upstream-added', 'fragment-only', 'unattributed'])
const DELETION_KINDS = new Set(['field-absent-upstream', 'param-absent-upstream'])

function validateDecisions(decisions) {
    for (const decision of decisions) {
        const shapeError = decisionShapeError(decision)
        if (shapeError) fail('REST_UPSTREAM_DECISION_INVALID', `${JSON.stringify(decision)}: ${shapeError}`)
    }
    const seen = new Set()
    for (const decision of decisions) {
        if (seen.has(decision.diffEntryId)) {
            fail('REST_UPSTREAM_DECISION_DUPLICATE', decision.diffEntryId)
        }
        seen.add(decision.diffEntryId)
    }
}

// Contract shape of a single decision line, for callers that must reject one
// bad line instead of failing a whole file (the batched decision stage).
function decisionShapeError(decision) {
    if (!validateDecision(decision)) {
        return validateDecision.errors.map(error => `${error.instancePath || '/'} ${error.message}`).join('; ')
    }
    if (decision.action === 'ledger' && decision.override !== undefined) return 'ledger decisions carry no override'
    if (decision.action === 'skip' && decision.override !== undefined) return 'skip decisions carry no override'
    // A skip routes to human review and cites nothing: an adjudication key on a
    // skip would render as "aligned" in the PR body while deciding nothing.
    if (decision.action === 'skip' && decision.adjudication !== undefined) return 'skip decisions carry no adjudication'
    if (decision.override !== true && decision.overrideReason !== undefined) return 'overrideReason without override'
    if (decision.deviationReason !== undefined && decision.adjudication === undefined) return 'deviationReason without adjudication'
    return null
}

function parseDecisions(text, label = 'decisions.jsonl') {
    const decisions = []
    for (const [index, line] of text.split('\n').entries()) {
        if (!line.trim()) continue
        let decision
        try {
            decision = JSON.parse(line)
        } catch (error) {
            fail('REST_UPSTREAM_DECISIONS_MALFORMED_JSON', `${label}:${index + 1}: ${error.message}`)
        }
        decisions.push(decision)
    }
    validateDecisions(decisions)
    return decisions
}

function loadDecisions(filePath) {
    return parseDecisions(fs.readFileSync(filePath, 'utf8'), path.basename(filePath))
}

function escapePointerToken(token) {
    return String(token).replace(/~/g, '~0').replace(/\//g, '~1')
}

function resolvePointer(document, pointer) {
    let current = document
    for (const raw of pointer.split('/').slice(1)) {
        const key = raw.replace(/~1/g, '/').replace(/~0/g, '~')
        current = current?.[key]
    }
    return current
}

function operationBasePath(opKey) {
    const space = opKey.indexOf(' ')
    if (space <= 0) fail('REST_UPSTREAM_ASSEMBLE_OPKEY_INVALID', opKey)
    const method = opKey.slice(0, space)
    const operationPath = opKey.slice(space + 1)
    return `/paths/${escapePointerToken(operationPath)}/${method}`
}

// Scenario branches are oneOf/anyOf members tagged x-tab-label; the diff names
// the branch, the fragment decides the container and the index. A branch may
// be a $ref to a shared component (storageIntegrations documents four tabs
// through one component): the writable locus is then the component definition,
// and every branch citing it mirrors idempotently onto the same bytes.
function schemaContainerPath({base, scope, responseStatus, branch, fragmentDocument}) {
    let schemaPath
    if (scope === 'requestBody') {
        schemaPath = `${base}/requestBody/content/application~1json/schema`
    } else if (scope === 'response') {
        schemaPath = `${base}/responses/${responseStatus || '200'}/content/application~1json/schema`
    } else {
        fail('REST_UPSTREAM_ASSEMBLE_SCOPE_UNSUPPORTED', scope)
    }
    let schema = resolvePointer(fragmentDocument, schemaPath)
    // A request/response schema may itself be a $ref to a component that
    // carries the content (milvus alter_properties requestBody $ref →
    // component properties) or the branches (milvus create: requestBody $ref →
    // CreateCollectionRequest oneOf → {$ref: QuickSetupCollection} members,
    // with the tab labels living inside the target components). Translate the
    // write into the component definition, same as the member-$ref
    // translation below.
    if (schema && typeof schema.$ref === 'string' && schema.$ref.startsWith('#/')) {
        const componentPath = `/${schema.$ref.slice(2).split('/').map(token => escapePointerToken(token.replace(/~1/g, '/').replace(/~0/g, '~'))).join('/')}`
        const component = resolvePointer(fragmentDocument, componentPath)
        if (!component) fail('REST_UPSTREAM_ASSEMBLE_BRANCH_REF_DANGLING', `${schemaPath}: ${schema.$ref}`)
        schemaPath = componentPath
        schema = component
    }
    if (!branch) return {schemaPath, container: schema}
    const containerName = schema && (schema.oneOf ? 'oneOf' : schema.anyOf ? 'anyOf' : null)
    if (!containerName) fail('REST_UPSTREAM_ASSEMBLE_BRANCH_CONTAINER_MISSING', `${schemaPath} branch=${branch}`)
    const members = schema[containerName]
    let branchIndex = members.findIndex(member => member && member['x-tab-label'] === branch)
    // diff.js labels unlabeled oneOf/anyOf members by position (branch-N,
    // 1-based) and the applier's branchLabelAt resolves the same fallback; a
    // positional citation may only land on a member that is still unlabeled.
    if (branchIndex < 0) {
        const positional = /^branch-([0-9]+)$/.exec(branch)
        const index = positional ? Number(positional[1]) - 1 : -1
        if (index >= 0) {
            // diff.js and the applier's branchLabelAt number positional
            // branches by PLAIN-OBJECT member rank (non-object members do not
            // count); resolve the same member here.
            const objectMembers = members.filter(member => member && typeof member === 'object' && !Array.isArray(member))
            if (index < objectMembers.length && objectMembers[index]['x-tab-label'] === undefined) {
                branchIndex = members.indexOf(objectMembers[index])
            }
        }
    }
    if (branchIndex < 0) fail('REST_UPSTREAM_ASSEMBLE_BRANCH_NOT_FOUND', `${schemaPath}/${containerName} has no branch ${branch}`)
    const member = members[branchIndex]
    if (typeof member?.$ref === 'string' && member.$ref.startsWith('#/')) {
        const componentPath = `/${member.$ref.slice(2).split('/').map(token => escapePointerToken(token.replace(/~1/g, '/').replace(/~0/g, '~'))).join('/')}`
        const component = resolvePointer(fragmentDocument, componentPath)
        if (!component) fail('REST_UPSTREAM_ASSEMBLE_BRANCH_REF_DANGLING', `${branch}: ${member.$ref}`)
        return {schemaPath: componentPath, container: component}
    }
    const branchPath = `${schemaPath}/${containerName}/${branchIndex}`
    return {schemaPath: branchPath, container: member}
}

function locateParameter({base, field, fragmentDocument}) {
    const separator = field.indexOf(':')
    if (separator <= 0) fail('REST_UPSTREAM_ASSEMBLE_FIELD_INVALID', field)
    const name = field.slice(0, separator)
    const rest = field.slice(separator + 1)
    // diff.js mints copy indexes for duplicated parameters (name:in#N, the
    // 0-based occurrence) and the applier compares with the suffix stripped;
    // resolve the same occurrence here.
    const hash = rest.indexOf('#')
    const where = (hash < 0 ? rest : rest.slice(0, hash)) || 'query'
    const copy = hash < 0 ? null : Number(rest.slice(hash + 1))
    const parameters = resolvePointer(fragmentDocument, `${base}/parameters`) || []
    const matches = []
    for (const [index, parameter] of parameters.entries()) {
        if (parameter && parameter.name === name && parameter.in === where) matches.push(index)
    }
    const position = copy ?? 0
    if (matches.length === 0 || position >= matches.length) {
        fail('REST_UPSTREAM_ASSEMBLE_PARAMETER_NOT_FOUND', `${base}/parameters name=${name} in=${where}${copy === null ? '' : ` copy=${copy}`}`)
    }
    return {parameterPath: `${base}/parameters/${matches[position]}`}
}

// Shared stance context: the drift coordinates and the fragment locus they
// resolve to. Lifecycle leaves attach to the same object the drift touched.
function stanceContext({entry, fragmentDocument}) {
    const base = operationBasePath(entry.opKey)
    const {scope, branch, responseStatus, field} = entry
    if (scope === 'parameter') {
        const {parameterPath} = locateParameter({base, field, fragmentDocument})
        return {base, scopePath: parameterPath, fieldObjectPath: parameterPath}
    }
    if (scope === 'operation') {
        return {base, scopePath: base, fieldObjectPath: base}
    }
    const {schemaPath, container} = schemaContainerPath({base, scope, responseStatus, branch, fragmentDocument})
    return {base, scopePath: schemaPath, container, fieldObjectPath: `${schemaPath}/properties/${field}`}
}

function evidenceBase(entry) {
    return [
        entry.opKey,
        entry.scope,
        entry.branch ? `branch '${entry.branch}'` : '',
        entry.field ? `field '${entry.field}'` : '',
    ].filter(Boolean).join(' ')
}

function mainEntry({decision, entry, context}) {
    const base = evidenceBase(entry)
    const change = entry.change || {}
    const override = decision.override === true
    const overrideFields = override ? {override: true, overrideReason: decision.overrideReason} : {override: false}

    if (PROSE_KINDS.has(change.kind)) {
        // Unreachable through the pipeline (prose is a report lane and the
        // decision gates reject it); kept fail-closed for hand-authored files.
        fail('REST_UPSTREAM_ASSEMBLE_PROSE_ADOPT', `${entry.id}: prose drift is never assembled; the fragments keep their own text`)
    }
    if (change.kind === 'required') {
        if (entry.scope === 'parameter') {
            // #946 semantics: parameter-level required is the boolean on the
            // parameter object itself; the applier locates and binds it.
            return {diffEntryId: entry.id, kind: 'constraint', targetFragment: entry.fragment,
                opPath: context.fieldObjectPath, value: change.after,
                evidence: `${base} required → ${change.after}`, ...overrideFields}
        }
        // #941 semantics: the landed value is the schema's current membership
        // plus/minus the cited field; the boolean itself is never written.
        const current = Array.isArray(context.container?.required) ? context.container.required : []
        const landed = change.after === true
            ? (current.includes(entry.field) ? current : [...current, entry.field])
            : current.filter(member => member !== entry.field)
        return {diffEntryId: entry.id, kind: 'constraint', targetFragment: entry.fragment,
            opPath: `${context.scopePath}/required`, value: landed,
            evidence: `${base} required ${change.after ? 'gains' : 'drops'} '${entry.field}' (membership derived from the fragment copy)`, ...overrideFields}
    }
    if (change.kind === 'constraint') {
        if (!CONSTRAINT_KEYS.has(change.key)) {
            fail('REST_UPSTREAM_ASSEMBLE_CHANGE_UNSUPPORTED', `${change.kind}(${change.key}) ${entry.id}`)
        }
        return {diffEntryId: entry.id, kind: 'constraint', targetFragment: entry.fragment,
            opPath: `${context.fieldObjectPath}/${change.key}`, value: change.after,
            evidence: `${base} ${change.key} ${JSON.stringify(change.before)} → ${JSON.stringify(change.after)}`, ...overrideFields}
    }
    if (change.kind === 'deprecated') {
        return {diffEntryId: entry.id, kind: 'constraint', targetFragment: entry.fragment,
            opPath: `${context.scopePath}/deprecated`, value: change.after,
            evidence: `${base} ${change.kind} ${JSON.stringify(change.before)} → ${JSON.stringify(change.after)}`, ...overrideFields}
    }
    fail('REST_UPSTREAM_ASSEMBLE_CHANGE_UNSUPPORTED', `${change.kind} ${entry.id}`)
}

// Rule 10: contract drift earns lifecycle writes; the diff derives the exact
// suggested leaves, the assembler copies them onto the drifted object. A
// schema-scope required drift anchors on the schema itself: the applier binds
// required-cited entries to the schema declaring the cited field (its
// .properties), so the field object is not a legal locus for them.
function lifecycleEntries({entry, context}) {
    const base = evidenceBase(entry)
    const change = entry.change || {}
    const anchor = entry.scope !== 'parameter' && entry.scope !== 'operation' && change.kind === 'required'
        ? context.scopePath
        : context.fieldObjectPath
    const leaves = Object.keys(entry.lifecycle || {}).filter(key => LIFECYCLE_KEYS.has(key))
    return leaves.map(leaf => ({diffEntryId: entry.id, kind: 'lifecycle', targetFragment: entry.fragment,
        opPath: `${anchor}/${leaf}`, value: entry.lifecycle[leaf],
        evidence: `${base} ${leaf}=${JSON.stringify(entry.lifecycle[leaf])} (diff-suggested lifecycle)`, override: false}))
}

function ledgerEntry({decision, entry}) {
    const base = evidenceBase(entry)
    return {diffEntryId: entry.id, kind: 'ledgerDraft',
        ledgerDraft: {opKey: entry.opKey, classification: decision.classification, reason: decision.reason, owner: 'rest-decision-stage', ...(entry.fragment ? {fragment: entry.fragment} : {})},
        evidence: `${base}: ledger proposal (${decision.reason})`}
}

// AUTO lane — mirror: the value is the upstream subtree with the fragment's
// prose merged back in, recomputed here from the fragment copy. The applier
// recomputes the same merge from the live fragment and refuses any deviation.
function mirrorEntry({entry, fragmentDocument, reports = null}) {
    const base = evidenceBase(entry)
    const context = stanceContext({entry, fragmentDocument})
    const current = resolvePointer(fragmentDocument, context.fieldObjectPath)
    if (!current || typeof current !== 'object') {
        fail('REST_UPSTREAM_ASSEMBLE_MIRROR_LOCUS_MISSING', `${entry.id}: ${context.fieldObjectPath}`)
    }
    // A `$ref` field documents a shared component: merge against the resolved
    // component so local prose at every node survives, and let the applier write
    // the merged definition back through the same reference (the field keeps
    // its `$ref`). Inline fields merge against their own node as before.
    const refTarget = refTargetOf(fragmentDocument, current)
    const mergeLocal = mirrorLocalView(fragmentDocument, current)
    const mergeOptions = {
        ...(entry.preserveLocalScalarConstraints ? {preserveLocalScalarConstraints: true} : {}),
        ...(entry.preserveLocalRequired ? {preserveLocalRequired: true} : {}),
    }
    const value = mergeMirrorProse(entry.change.after, mergeLocal, mergeOptions)
    if (reports) reportMissingDescriptions(reports, entry, value, refTarget ? refTarget.pointer : context.fieldObjectPath)
    // NOTE: preserveLocalScalarConstraints / preserveLocalRequired deliberately
    // do NOT ride the change-set entry — the contract's entry object is closed
    // (additionalProperties: false) and the applier reads the flags from the
    // cited diff entry, so a change-set copy would be dead weight that Ajv
    // rejects. The diffDigest binding keeps the two documents in lockstep.
    const mirror = {diffEntryId: entry.id, kind: 'mirror', targetFragment: entry.fragment,
        opPath: context.fieldObjectPath, value,
        requiredMembership: entry.requiredMembership ?? null,
        evidence: `${base} schema mirrored to upstream structure (local prose preserved at surviving nodes)${entry.droppedLocalFields?.length ? `; local fields retired: ${entry.droppedLocalFields.join(', ')}` : ''}`,
        override: false}
    const extra = entry.lifecycle ? lifecycleEntries({entry, context}) : []
    return [mirror, ...extra]
}

// AUTO lane — addition: value shape is {<field>: subtree} merged into the
// target branch's properties container, or the upstream parameter object
// appended to the operation's parameters.
function additionEntries({entry, targets, fragmentDocument, reports = null}) {
    const base = evidenceBase(entry)
    if (entry.category === 'upstream-added-param') {
        const parameter = structuredClone(entry.change.after)
        if (reports) reportMissingDescriptions(reports, entry, parameter, 'parameters')
        return [{diffEntryId: entry.id, kind: 'addition', targetFragment: entry.fragment,
            opPath: `${operationBasePath(entry.opKey)}/parameters`, value: parameter,
            evidence: `${base} parameter added from upstream (appended to parameters)`, override: false}]
    }
    const entries = []
    for (const target of targets) {
        const {schemaPath} = schemaContainerPath({base: operationBasePath(entry.opKey), scope: entry.scope,
            responseStatus: entry.responseStatus, branch: target, fragmentDocument})
        const propertiesPath = `${schemaPath}/properties`
        const where = target ? ` into branch '${target}'` : ''
        if (reports) reportMissingDescriptions(reports, entry, structuredClone(entry.change.after), `${propertiesPath}/${entry.field}`)
        entries.push({diffEntryId: entry.id, kind: 'addition', targetFragment: entry.fragment,
            opPath: propertiesPath, value: {[entry.field]: structuredClone(entry.change.after)},
            requiredMembership: entry.requiredMembership ?? null,
            evidence: `${base} added from upstream${where}`, override: false})
        if (entry.lifecycle) {
            entries.push(...lifecycleEntries({entry, context: {scopePath: propertiesPath, fieldObjectPath: `${propertiesPath}/${entry.field}`}}))
        }
    }
    return entries
}

// Step-0 visibility lane (2026-11-03): a mirror/addition may land schema nodes
// the upstream could not describe (the Go extractor emits structure only), and
// before the describe stage existed those gaps were silent — 109 of them rode
// one refresh unnoticed. Report every assembled value's prose-less nodes so
// the PR body shows what the describe stage will attempt and what it left.
// Paths use the undescribedNodes grammar, matching the describe stage's node
// addressing exactly.
function reportMissingDescriptions(reports, entry, subtree, locus) {
    const missing = undescribedNodes(subtree)
    if (missing.length === 0) return
    reports.missingDescriptions.push({id: entry.id, opKey: entry.opKey, scope: entry.scope,
        branch: entry.branch ?? null, field: entry.field ?? null, locus,
        paths: missing.map(node => node.path || '(root)')})
}

function buildReports() {
    return {
        descriptionDrift: [],
        deletions: [],
        crossTrackDeletions: [],
        crossTrackRequiredArrays: [],
        unplaced: [],
        pendingConfirmation: [],
        unresolvableSubtrees: [],
        supersededStances: [],
        placementsApplied: [],
        rejectedPlacements: [],
        reorganizations: [],
        missingDescriptions: [],
        adjudicationDeviations: [],
        // Settled local truth (fresh spec-divergence adjudications): the drift
        // is real but already resolved on the wire-truth side, so it is
        // reported once and never re-offered as a decision.
        specDivergences: [],
        // Bootstrap `external` operations the upstream spec now documents:
        // one reconciliation row per operation instead of every field drift.
        externalOperations: [],
    }
}

// Cross-track scoping (2026-11-16, #1258 follow-up): a zdoc-only field the
// current source's upstream lacks may belong to another source — the Zilliz
// Cloud import parameters live in control-plane-owned scenario branches, and
// the milvus-data-plane source has no standing to adjudicate their retirement
// (27 such entries rode the 2026-11-13 data-plane refresh as retirement
// candidates). When the ledger records the operation under another source and
// under no entry for the current source, the question moves out of the
// confirm list into the cross-track list naming the owning source. The ledger
// is append-only per (source, opKey); absence keeps the entry in deletions.
function crossTrackLedgerSource(source, ledger, opKey) {
    if (!ledger || !source) return null
    const entries = (ledger.entries ?? []).filter(entry => entry.opKey === opKey)
    if (entries.some(entry => entry.source === source)) return null
    const owners = [...new Set(entries.filter(entry => entry.source !== source).map(entry => entry.source))].sort()
    return owners.length ? owners.join(', ') : null
}

function reportDeletion(reports, entry, kind, source, ledger, field) {
    const ledgerSource = crossTrackLedgerSource(source, ledger, entry.opKey)
    const line = {id: entry.id, opKey: entry.opKey, scope: entry.scope, field, kind, ...(entry.freshness ? {freshness: entry.freshness} : {})}
    if (ledgerSource) reports.crossTrackDeletions.push({...line, ledgerSource})
    else reports.deletions.push(line)
}

function assembleChangeSet({diffDocument, decisions, fragmentLoader, branchPlan = null, ledger = null, adjudications = null}) {
    validateDecisions(decisions)
    const byId = new Map(diffDocument.entries.map(entry => [entry.id, entry]))
    // Invented decision ids are the hallucination path: every stance must cite
    // a diff entry that exists, even when the cited lane would ignore it.
    for (const decision of decisions) {
        if (!byId.has(decision.diffEntryId)) fail('REST_UPSTREAM_ASSEMBLE_DIFF_ENTRY_UNKNOWN', decision.diffEntryId)
    }
    const decisionById = new Map(decisions.map(decision => [decision.diffEntryId, decision]))
    const fragmentCache = new Map()
    const loader = fileName => {
        if (!fragmentCache.has(fileName)) fragmentCache.set(fileName, fragmentLoader(fileName))
        return fragmentCache.get(fileName)
    }
    const placementValidation = branchPlan
        ? validatePlacements(branchPlan, buildPlacementRecords(diffDocument, loader))
        : {placements: new Map(), rejected: []}
    const placements = placementValidation.placements
    const reports = buildReports()
    reports.rejectedPlacements = placementValidation.rejected
    reports.reorganizations = branchPlan?.reorganizations ?? []
    // Prior-adjudication citation gate (2026-11-23 design, 2026-11-25 review
    // condition 2): a settled field-level adjudication changes what a stance
    // must cite, not who decides. An adopt/ledger stance on an entry governed
    // by a fresh adjudication must cite its key, and contradicting the facts
    // additionally carries deviationReason — a silent stance flip cannot pass.
    // Omitted stances keep routing to human review, and stale adjudications
    // never gate: their questions re-open in the PR body instead.
    if (adjudications) {
        for (const decision of decisions) {
            const entry = byId.get(decision.diffEntryId)
            const applicable = applicableAdjudications(adjudications, diffDocument.source, entry)
            if (decision.deviationReason !== undefined) {
                reports.adjudicationDeviations.push({id: decision.diffEntryId,
                    adjudication: decision.adjudication ?? null, reason: decision.deviationReason})
            }
            if (applicable.keys.size === 0 || !['adopt', 'ledger'].includes(decision.action)) continue
            if (decision.adjudication === undefined || !applicable.keys.has(decision.adjudication)) {
                fail('REST_UPSTREAM_ADJUDICATION_UNCITED', `${decision.diffEntryId}: prior adjudication(s) ${[...applicable.keys].join(', ')} govern this entry; cite one via "adjudication" and add "deviationReason" when contradicting the recorded facts`)
            }
        }
    }
    const entries = []

    // Settled lanes (2026-12-06): a fresh spec-divergence adjudication and a
    // bootstrap `external` operation are both "already answered, report once"
    // states. A stance on either is a contradiction — reject it loudly rather
    // than silently dropping it.
    const settled = new Map()
    for (const entry of diffDocument.entries) {
        if ((entry.specDivergences?.length ?? 0) > 0) settled.set(entry.id, 'spec-divergence')
        else if (entry.ledgerClassification === 'external') settled.set(entry.id, 'external')
    }
    for (const decision of decisions) {
        const state = settled.get(decision.diffEntryId)
        if (!state) continue
        fail('REST_UPSTREAM_ASSEMBLE_SETTLED_STANCE', state === 'spec-divergence'
            ? `${decision.diffEntryId}: a fresh spec-divergence adjudication already settles this drift; no field stance is accepted`
            : `${decision.diffEntryId}: this operation is ledger-classified "external" and needs one operation-level reconciliation; no field stance is accepted`)
    }
    const externalByOp = new Map()

    for (const entry of diffDocument.entries) {
        const change = entry.change || {}
        const decision = decisionById.get(entry.id)

        // Settled local truth: report once, never assemble or re-ask.
        if ((entry.specDivergences?.length ?? 0) > 0) {
            reports.specDivergences.push({id: entry.id, opKey: entry.opKey, fragment: entry.fragment ?? null,
                scope: entry.scope, branch: entry.branch ?? null, responseStatus: entry.responseStatus ?? null,
                field: entry.field ?? null, category: entry.category, requiresConfirmation: entry.requiresConfirmation ?? null,
                change: {kind: change.kind ?? null, before: change.before ?? null, after: change.after ?? null},
                ...(entry.freshness ? {freshness: entry.freshness} : {}),
                divergences: entry.specDivergences})
            continue
        }
        // Bootstrap external operation: one reconciliation row per operation.
        if (entry.ledgerClassification === 'external') {
            const key = `${entry.fragment ?? ''}|${entry.opKey}`
            if (!externalByOp.has(key)) {
                externalByOp.set(key, {opKey: entry.opKey, fragment: entry.fragment ?? null,
                    entries: 0, fresh: 0, standing: 0, byCategory: {}, byKind: {}, firstSeenAt: null, decidedAt: null})
            }
            const row = externalByOp.get(key)
            row.entries += 1
            if (entry.freshness === 'new') row.fresh += 1
            else if (entry.freshness === 'standing') row.standing += 1
            row.byCategory[entry.category] = (row.byCategory[entry.category] ?? 0) + 1
            const kind = change.kind ?? 'unknown'
            row.byKind[kind] = (row.byKind[kind] ?? 0) + 1
            continue
        }

        // Report lanes: prose harvest and retirement review.
        if (PROSE_KINDS.has(change.kind)) {
            if (decision && decision.action === 'adopt') {
                fail('REST_UPSTREAM_ASSEMBLE_PROSE_ADOPT', `${entry.id}: prose drift is never assembled; the fragments keep their own text`)
            }
            reports.descriptionDrift.push({id: entry.id, opKey: entry.opKey, scope: entry.scope, branch: entry.branch ?? null,
                field: entry.field ?? null, before: change.before ?? null, after: change.after ?? null, templateProse: entry.templateProse === true, ...(entry.freshness ? {freshness: entry.freshness} : {})})
            continue
        }
        if (entry.category === 'zdoc-only' && DELETION_KINDS.has(change.kind)) {
            reportDeletion(reports, entry, change.kind, diffDocument.source, ledger, entry.field ?? null)
            continue
        }

        // Recursive upstream subtrees cannot be mirrored (no finite inlined
        // value): report for human follow-up and write nothing.
        if (entry.unresolvableSubtree) {
            reports.unresolvableSubtrees.push({id: entry.id, opKey: entry.opKey, scope: entry.scope, branch: entry.branch ?? null,
                field: entry.field ?? null, category: entry.category, requiresConfirmation: entry.requiresConfirmation ?? null, ...(entry.freshness ? {freshness: entry.freshness} : {})})
            continue
        }

        // AUTO lane: mirrors.
        if (change.kind === 'schema') {
            if (decision) {
                fail('REST_UPSTREAM_ASSEMBLE_AUTO_STANCE', `${entry.id}: ${change.kind} entries are assembled automatically; no stance is taken on them`)
            }
            if (entry.requiresConfirmation) {
                reports.pendingConfirmation.push({id: entry.id, opKey: entry.opKey, scope: entry.scope, branch: entry.branch ?? null,
                    field: entry.field ?? null, reason: entry.requiresConfirmation,
                    droppedLocalFields: entry.droppedLocalFields ?? [], ...(entry.freshness ? {freshness: entry.freshness} : {})})
                continue
            }
            // Retired local content rides the same human-review list as
            // upstream-absent fields, so a mirror can never drop prose or
            // constraints without a reviewer seeing it.
            for (const retired of entry.droppedLocalFields ?? []) {
                reportDeletion(reports, entry, 'mirror-retired-local', diffDocument.source, ledger, retired)
            }
            entries.push(...mirrorEntry({entry, fragmentDocument: loader(entry.fragment), reports}))
            continue
        }

        // AUTO lane: additions (parameters, and fields with a placement or an
        // unbranched target schema). Unplaced branched fields degrade to the
        // human-review list; an unattributed ledger stance stays legal there.
        if (entry.category === 'upstream-added-param') {
            if (decision) fail('REST_UPSTREAM_ASSEMBLE_AUTO_STANCE', `${entry.id}: added parameters are assembled automatically; no stance is taken on them`)
            entries.push(...additionEntries({entry, targets: [], fragmentDocument: loader(entry.fragment), reports}))
            continue
        }
        if (entry.category === 'upstream-added-field' || entry.category === 'unattributed') {
            if (decision && decision.action === 'adopt') {
                fail('REST_UPSTREAM_ASSEMBLE_AUTO_STANCE', `${entry.id}: added fields are assembled automatically; no stance is taken on them`)
            }
            if (decision && decision.action === 'ledger' && entry.category === 'upstream-added-field') {
                fail('REST_UPSTREAM_ASSEMBLE_LEDGER_TARGET_INVALID', `${entry.id}: ledger drafts must cite an operation-level drift (${[...LEDGERABLE_CATEGORIES].sort().join(', ')}), not ${entry.category}`)
            }
            const targets = placements.get(entry.id)
            if (targets) {
                if (decision && decision.action === 'ledger') {
                    reports.supersededStances.push({id: entry.id, action: decision.action, note: 'branch placement takes precedence over the ledger stance'})
                }
                reports.placementsApplied.push({id: entry.id, opKey: entry.opKey, field: entry.field, targets})
                entries.push(...additionEntries({entry, targets, fragmentDocument: loader(entry.fragment), reports}))
                continue
            }
            const branchInfo = entry.fragment ? branchLabelsForScope(loader(entry.fragment), entry) : null
            if (branchInfo) {
                reports.unplaced.push({id: entry.id, opKey: entry.opKey, scope: entry.scope, responseStatus: entry.responseStatus ?? null,
                    field: entry.field, branchLabels: branchInfo.labels, ...(entry.freshness ? {freshness: entry.freshness} : {})})
                if (entry.category === 'unattributed' && decision?.action === 'ledger') entries.push(ledgerEntry({decision, entry}))
                continue
            }
            if (entry.category === 'unattributed') {
                // unattributed entries only arise from branched fragment bodies;
                // without a ledger stance to fall back on, reaching here means
                // the fragment drifted from the diff.
                if (!decision || decision.action !== 'ledger') {
                    fail('REST_UPSTREAM_ASSEMBLE_UNATTRIBUTED_UNBRANCHED', `${entry.id}: unattributed field but the fragment schema has no scenario branches`)
                }
                entries.push(ledgerEntry({decision, entry}))
                continue
            }
            entries.push(...additionEntries({entry, targets: [null], fragmentDocument: loader(entry.fragment), reports}))
            continue
        }

        // Cross-track required-array scoping (2026-11-30, adjudication of the
        // milvus-data-plane import/list loop): the required-array tripwire
        // demands a human call, but an operation the ledger attributes to
        // another source is not this lane's to confirm — the [zilliz]-scoped
        // scenario branches carry those requireds and the owning lane has
        // standing over them (#1409 extension; the 2026-11-30 adjudication
        // keeps the clusterId requirement as intentional cloud-side content).
        // Without a ledger attribution the entry falls through to the stance
        // lanes unchanged.
        if (change.kind === 'required-array-missing-upstream') {
            const ledgerSource = crossTrackLedgerSource(diffDocument.source, ledger, entry.opKey)
            if (ledgerSource) {
                reports.crossTrackRequiredArrays.push({id: entry.id, opKey: entry.opKey, scope: entry.scope, ledgerSource, ...(entry.freshness ? {freshness: entry.freshness} : {})})
                continue
            }
        }

        // STANCE lanes: everything left needs an explicit decision to act.
        if (!decision) continue
        if (decision.action === 'skip') continue
        if (decision.action === 'ledger') {
            if (!LEDGERABLE_CATEGORIES.has(entry.category)) {
                fail('REST_UPSTREAM_ASSEMBLE_LEDGER_TARGET_INVALID', `${entry.id}: ledger drafts must cite an operation-level drift (${[...LEDGERABLE_CATEGORIES].sort().join(', ')}), not ${entry.category}`)
            }
            entries.push(ledgerEntry({decision, entry}))
            continue
        }
        if (!ADOPTABLE_CATEGORIES.has(entry.category)) {
            fail('REST_UPSTREAM_ASSEMBLE_ADOPT_TARGET_INVALID', `${entry.id}: only upstream-modified drift is mechanically adoptable (${entry.category} needs a ledger proposal or human content work)`)
        }
        const fragmentDocument = loader(entry.fragment)
        const context = stanceContext({entry, fragmentDocument})
        entries.push(mainEntry({decision, entry, context}))
        if (entry.lifecycle) entries.push(...lifecycleEntries({entry, context}))
    }

    // Materialize the external reconciliation rows with their ledger evidence:
    // one line per operation, stable order, so the PR body can show the single
    // question ("adopt the upstream shape, or keep the hand-authored one and
    // adjudicate the divergence?") instead of a field-by-field list.
    reports.externalOperations = [...externalByOp.values()]
        .map(row => {
            const ledgerEntry = (ledger?.entries ?? []).find(candidate => candidate.source === diffDocument.source && candidate.opKey === row.opKey)
            return {...row, ledgerStatus: ledgerEntry?.classification ?? null,
                ledgerDecidedAt: ledgerEntry?.decidedAt ?? null,
                ledgerReason: ledgerEntry?.reason ?? null}
        })
        .sort((left, right) => (left.opKey < right.opKey ? -1 : left.opKey > right.opKey ? 1 : 0))

    const orderIds = (left, right) => (left < right ? -1 : left > right ? 1 : 0)
    // Stable sort: equal (diffEntryId, kind) keep assembly order — lifecycle
    // leaves in LIFECYCLE_KEYS order, multi-branch additions in target order.
    entries.sort((left, right) => orderIds(left.diffEntryId, right.diffEntryId) || orderIds(left.kind, right.kind))
    const changeSet = {
        schemaVersion: '1.0',
        source: diffDocument.source,
        diffDigest: diffDigestOf(diffDocument),
        entries,
    }
    return {changeSet, reports}
}

// Assemblability of one stance from the diff entry alone (no fragment needed).
// The batched decision stage uses this to downgrade an out-of-grid stance to a
// per-line rejection instead of losing every other stance with the run; the
// assembler's own gates stay fail-closed and re-check everything.
function stanceError(decision, entry) {
    if (!decision || !entry) return 'unknown diff entry'
    if (decision.action === 'skip') return null
    const change = entry.change || {}
    if (PROSE_KINDS.has(change.kind)) return 'prose drift is a report lane; the fragments keep their own text'
    if (change.kind === 'schema') return 'field mirrors are assembled automatically; no stance is taken on them'
    if (['upstream-added-field', 'upstream-added-param'].includes(entry.category)) return 'added fields/parameters are assembled automatically; no stance is taken on them'
    if (decision.action === 'ledger') {
        if (!LEDGERABLE_CATEGORIES.has(entry.category)) {
            return `ledger drafts must cite an operation-level drift (${[...LEDGERABLE_CATEGORIES].sort().join(', ')}), not ${entry.category}`
        }
        return null
    }
    if (!ADOPTABLE_CATEGORIES.has(entry.category)) {
        return `only upstream-modified drift is mechanically adoptable (${entry.category} needs a ledger proposal or human content work)`
    }
    if (change.kind === 'deprecated' || change.kind === 'required') return null
    if (change.kind === 'constraint') {
        if (!CONSTRAINT_KEYS.has(change.key)) return `constraint key ${JSON.stringify(change.key)} is not mechanically writable`
        return null
    }
    return `change kind ${JSON.stringify(change.kind)} has no mechanical write`
}

module.exports = {parseDecisions, loadDecisions, assembleChangeSet, decisionShapeError, stanceError, CONSTRAINT_KEYS, LIFECYCLE_KEYS}
