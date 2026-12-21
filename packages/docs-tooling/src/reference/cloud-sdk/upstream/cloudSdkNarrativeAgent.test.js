'use strict'

// Agent describe + triage stage tests (plan 2026-12-19 §8.1). Everything runs
// against throwaway fixture trees and injected fake clients; the only model
// in the loop is a Python `ast` import. One case runs the real python3
// checker, exactly like the publication-contract suite already does.

const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
    AGENT_BODY_BUDGET,
    acceptLine,
    agentSystemPrompt,
    applyAgentDecisions,
    assertCandidateIsolation,
    buildAgentCandidates,
    exampleCase,
    parseDecisionLines,
    renderAgentSection,
    restOperationEvidence,
    runAgentStage,
    serializeCandidateRecord,
    validateDecisionProse,
    validateProse,
} = require('./cloudSdkNarrativeAgent')

const {REST_META_DIR: REST_META} = require('./fixtures/minimalSdkFixture')
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..')
const REST_ANCHOR = {
    fragment: path.relative(REPO_ROOT, path.join(REST_META, 'minimal-sdk.openapi.json')),
    method: 'GET',
    path: '/v2/groups',
}

// --- fixture ----------------------------------------------------------------

const skeletonParam = (name, {annotation = 'str | None', required = false, plumbing = false, variadic = false} = {}) =>
    ({name, variadic, annotation, default: required ? null : {literal: null}, required, plumbing})

const skeletonMethod = (name, docstring, params = [], {httpMethod = 'GET', requestPath = `/v2/${name}`, returns = 'Any', iterVariant = null} = {}) =>
    ({name, docstring, params, http: {method: httpMethod, path: requestPath}, returns, iterVariant})

const skeletonService = (mount, docstring, methods, {clientClass} = {}) =>
    ({mount, root: true, plane: 'global', client_class: clientClass ?? `${mount[0].toUpperCase()}${mount.slice(1)}Client`, module: `zilliz_sdk.control.${mount}`, nested: [], docstring, methods})

const fragmentParam = (name, {required = false, plumbing = false, description} = {}) => ({
    name,
    variadic: false,
    annotation: 'str | None',
    default: required ? null : {literal: null},
    required,
    plumbing,
    ...(description === undefined ? {} : {description}),
})

const methodPage = ({mount, name, order, summary, docstring, params, httpMethod = 'GET', requestPath, restAnchor = null, example}) => ({
    schemaVersion: '1.0',
    kind: 'method',
    mount,
    name,
    file: `services/${mount}/${name}.md`,
    slug: `/cloud-sdk/services/${mount}/${name}`,
    title: name,
    order,
    clientClass: `${mount[0].toUpperCase()}${mount.slice(1)}Client`,
    summary,
    docstring,
    nextChannel: 'include',
    example,
    signatureClass: `Generated${mount[0].toUpperCase()}${mount.slice(1)}Client`,
    generated: true,
    http: {plane: 'global', method: httpMethod, path: requestPath ?? `/v2/${name}`},
    ...(restAnchor ? {restAnchor} : {}),
    params,
    returns: 'Any',
})

function seedExample(mount, name, required = []) {
    const call = required.length === 0
        ? `client.${mount}.${name}()`
        : `client.${mount}.${name}(\n${required.map(entry => `        ${entry}="sample",`).join('\n')}\n    )`
    return `from zilliz_sdk import ZillizCloudClient\n\nwith ZillizCloudClient() as client:\n    result = ${call}`
}

/** A throwaway committed/staged meta pair with the plan §3.1 scenario: a new
 * client `widgets` (hub + one method), a new visible param on the surviving
 * `acl#list_acl_groups`, and one preserved summary whose upstream docstring
 * changed. Returns the trees, the skeleton pair and the mirror ledger. */
function setupFixture() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-agent-test-'))
    const committedMeta = path.join(root, 'committed-meta')
    const stagedMeta = path.join(root, 'staged-meta')
    for (const dir of [committedMeta, stagedMeta]) {
        fs.mkdirSync(path.join(dir, 'services', 'widgets'), {recursive: true})
        fs.mkdirSync(path.join(dir, 'services', 'acl'), {recursive: true})
        fs.mkdirSync(path.join(dir, 'fragments'), {recursive: true})
        fs.writeFileSync(path.join(dir, 'fragments', 'transport-parameters.md'), 'TRANSPORT FRAGMENT.\n')
    }
    fs.writeFileSync(path.join(committedMeta, 'services', 'acl.json'), `${JSON.stringify({
        schemaVersion: '1.0', mount: 'acl', title: 'acl', order: 2, clientClass: 'AclClient',
        summary: 'Committed acl hub summary.', nextChannel: 'include',
    }, null, 2)}\n`)
    fs.writeFileSync(path.join(committedMeta, 'services', 'acl', 'list_acl_groups.json'), `${JSON.stringify(methodPage({
        mount: 'acl', name: 'list_acl_groups', order: 3,
        summary: 'Committed list_acl_groups summary.',
        docstring: 'List groups.',
        params: [fragmentParam('page_size', {required: true, description: 'Committed page_size description.'})],
        example: seedExample('acl', 'list_acl_groups', ['page_size']),
    }), null, 2)}\n`)

    fs.writeFileSync(path.join(stagedMeta, 'services', 'widgets.json'), `${JSON.stringify({
        schemaVersion: '1.0', mount: 'widgets', title: 'widgets', order: 9, clientClass: 'WidgetsClient',
        summary: 'Widgets client.', nextChannel: 'include', docstring: 'Widgets client.',
    }, null, 2)}\n`)
    fs.writeFileSync(path.join(stagedMeta, 'services', 'widgets', 'create_widget.json'), `${JSON.stringify(methodPage({
        mount: 'widgets', name: 'create_widget', order: 10,
        summary: 'Create a widget.',
        docstring: 'Create a widget.',
        httpMethod: 'POST', requestPath: '/v2/widgets',
        params: [
            fragmentParam('name', {required: true, description: 'The `name` argument.'}),
            fragmentParam('size', {description: 'Number of replicas.'}),
            fragmentParam('extra_query', {plumbing: true}),
        ],
        example: seedExample('widgets', 'create_widget', ['name']),
    }), null, 2)}\n`)
    fs.writeFileSync(path.join(stagedMeta, 'services', 'acl', 'list_acl_groups.json'), `${JSON.stringify(methodPage({
        mount: 'acl', name: 'list_acl_groups', order: 3,
        summary: 'Committed list_acl_groups summary.',
        docstring: 'List groups (reworded upstream).',
        restAnchor: REST_ANCHOR,
        params: [
            fragmentParam('page_size', {required: true, description: 'Committed page_size description.'}),
            fragmentParam('q_filter', {description: 'The `q_filter` argument.'}),
        ],
        example: seedExample('acl', 'list_acl_groups', ['page_size']),
    }), null, 2)}\n`)

    const previous = {
        client: {class: 'ZillizCloudClient'},
        services: [skeletonService('acl', 'Acl client.', [skeletonMethod('list_acl_groups', 'List groups.', [skeletonParam('page_size', {required: true, annotation: 'int'})])])],
    }
    const next = structuredClone(previous)
    const acl = next.services[0]
    acl.methods[0].docstring = 'List groups (reworded upstream).'
    acl.methods[0].params.push(skeletonParam('q_filter'))
    next.services.push(skeletonService('widgets', 'Widgets client.', [
        skeletonMethod('create_widget', 'Create a widget.', [
            skeletonParam('name', {required: true}),
            skeletonParam('size'),
            skeletonParam('extra_query', {plumbing: true, annotation: 'Mapping[str, Any] | None'}),
        ], {httpMethod: 'POST', requestPath: '/v2/widgets'}),
    ], {clientClass: 'WidgetsClient'}))
    const narrative = {
        preservedPages: 1,
        preservedMethods: 1,
        seededPages: ['widgets'],
        seededMethods: ['widgets#create_widget'],
        orphanedParamDescriptions: [],
        gate: {include: 4, none: 0},
        preservedDocstringChanged: {pages: [], methods: ['acl#list_acl_groups']},
    }
    return {root, committedMeta, stagedMeta, previous, next, narrative}
}

function candidatesOf(fixture, overrides = {}) {
    return buildAgentCandidates({
        previous: fixture.previous,
        next: fixture.next,
        narrative: fixture.narrative,
        stagedMeta: fixture.stagedMeta,
        committedMeta: fixture.committedMeta,
        restMetaDir: REST_META,
        repositoryRoot: REPO_ROOT,
        ...overrides,
    })
}

const recordById = (candidates, id) => {
    const record = candidates.records.find(entry => entry.id === id)
    assert.ok(record, `${id} is a candidate`)
    return record
}

// --- candidate table --------------------------------------------------------

test('buildAgentCandidates covers exactly the seeded nodes, the new param and the reworded summary', () => {
    const fixture = setupFixture()
    try {
        const candidates = candidatesOf(fixture)
        assert.deepEqual(candidates.records.map(record => record.id), [
            'param:acl#list_acl_groups.q_filter',
            'summary-proposal:method:acl#list_acl_groups',
            'hub:widgets',
            'method:widgets#create_widget',
        ])
        // Plumbing names never reach a record.
        const method = recordById(candidates, 'method:widgets#create_widget')
        assert.deepEqual(method.params.map(param => param.name), ['name', 'size'])
        assert.deepEqual(method.required, ['name'])
        assert.equal(method.http, null ?? method.http, 'the record keeps the http triple as facts')
        assert.deepEqual(method.http, {method: 'POST', path: '/v2/widgets'})
        // Evidence: the REST anchor resolves through the real meta dir, the
        // sibling summary comes from the committed tree, seeds ride along.
        assert.equal('rest-operation:description' in method.evidence, false, 'the widgets method has no anchor')
        const param = recordById(candidates, 'param:acl#list_acl_groups.q_filter')
        assert.match(param.evidence['rest-operation:description'] ?? '', /group/i, 'the acl anchor contributes operation text')
        assert.equal(param.evidence['dictionary-description:q_filter'], 'The `q_filter` argument.')
        const hub = recordById(candidates, 'hub:widgets')
        assert.deepEqual(hub.siblingSummaries, [{id: 'acl', summary: 'Committed acl hub summary.'}])
        assert.deepEqual(hub.methodNames, ['create_widget'])
        const proposal = recordById(candidates, 'summary-proposal:method:acl#list_acl_groups')
        assert.equal(proposal.currentSummary, 'Committed list_acl_groups summary.')
        assert.match(proposal.proposedDocstring, /reworded upstream/)
        // One batch: four records fit under the record and byte caps.
        assert.equal(candidates.batches.length, 1)
        assert.deepEqual(candidates.overCap, [])
        // No repository path anywhere in a record.
        for (const record of candidates.records) {
            assert.equal(JSON.stringify(record).includes(REPO_ROOT), false, `${record.id} carries no repository path`)
        }
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('a record above the byte cap is excluded from batches and reported', () => {
    const fixture = setupFixture()
    try {
        // Docstrings and REST text are capped per field before serialization
        // (RECORD_CAPS), so the realistic way a record outgrows the cap is a
        // very long seeder description riding along un-capped.
        const staged = JSON.parse(fs.readFileSync(path.join(fixture.stagedMeta, 'services', 'widgets', 'create_widget.json'), 'utf8'))
        staged.params.find(param => param.name === 'size').description = 'x'.repeat(9000)
        fs.writeFileSync(path.join(fixture.stagedMeta, 'services', 'widgets', 'create_widget.json'), `${JSON.stringify(staged, null, 2)}\n`)
        const candidates = candidatesOf(fixture)
        assert.deepEqual(candidates.overCap, ['method:widgets#create_widget'])
        assert.equal(candidates.records.some(record => record.id === 'method:widgets#create_widget'), false, 'the oversized record is not a batch candidate')
        assert.equal(candidates.batches.flat().some(record => record.id === 'method:widgets#create_widget'), false)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('buildAgentCandidates resolves nested-client fragment paths through mountPath', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-agent-nested-'))
    try {
        const stagedMeta = path.join(root, 'staged')
        const committedMeta = path.join(root, 'committed')
        for (const dir of [stagedMeta, committedMeta]) {
            fs.mkdirSync(path.join(dir, 'services', 'models', 'credentials'), {recursive: true})
        }
        // `models.credentials` is a nested client: its hub and method pages
        // live under services/models/credentials/, not services/models.credentials/.
        fs.writeFileSync(path.join(stagedMeta, 'services', 'models', 'credentials.json'), `${JSON.stringify({
            schemaVersion: '1.0', mount: 'models.credentials', title: 'credentials', order: 7, clientClass: 'CredentialsClient',
            summary: 'Credentials client.', docstring: 'Credentials client.', nextChannel: 'include',
        }, null, 2)}\n`)
        fs.writeFileSync(path.join(stagedMeta, 'services', 'models', 'credentials', 'create.json'), `${JSON.stringify(methodPage({
            mount: 'models.credentials', name: 'create', order: 8,
            summary: 'Create a credential.',
            docstring: 'Create a credential.',
            params: [fragmentParam('provider', {required: true, description: 'The `provider` argument.'})],
            example: seedExample('models.credentials', 'create', ['provider']),
        }), null, 2)}\n`)
        const skeletonService = {
            mount: 'models.credentials', root: false, plane: 'global', client_class: 'CredentialsClient',
            module: 'zilliz_sdk.control.models.credentials', nested: [], docstring: 'Credentials client.',
            methods: [skeletonMethod('create', 'Create a credential.', [skeletonParam('provider', {required: true})], {httpMethod: 'POST', requestPath: '/v2/credentials'})],
        }
        const skeleton = {client: {class: 'ZillizCloudClient'}, services: [skeletonService]}
        const narrative = {
            seededPages: ['models.credentials'],
            seededMethods: ['models.credentials#create'],
            preservedDocstringChanged: {pages: [], methods: []},
        }
        const candidates = buildAgentCandidates({
            previous: skeleton, next: skeleton, narrative, stagedMeta, committedMeta,
            restMetaDir: REST_META, repositoryRoot: REPO_ROOT,
        })
        assert.deepEqual(candidates.records.map(record => record.id), ['hub:models.credentials', 'method:models.credentials#create'], 'both nested pages become candidates')
        assert.deepEqual(candidates.overCap, [])
        assert.equal(candidates.batches.length, 1)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('assertCandidateIsolation fails closed on paths, traversal and credential shapes', () => {
    const record = {id: 'hub:x', kind: 'hub', docstring: 'safe'}
    assertCandidateIsolation([record], REPO_ROOT)
    // Real upstream prose trips nothing: ellipses, dots in versions, /v2 paths.
    assertCandidateIsolation([{...record, docstring: 'retry... and see version 1.2 /v2/things'}], REPO_ROOT)
    assert.throws(() => assertCandidateIsolation([{...record, docstring: `read ${REPO_ROOT}/meta`}], REPO_ROOT), /CLOUD_SDK_AGENT_CANDIDATE_UNSAFE.*repository root/)
    assert.throws(() => assertCandidateIsolation([{...record, docstring: 'see ../secrets'}], REPO_ROOT), /parent-directory/)
    assert.throws(() => assertCandidateIsolation([{...record, docstring: 'the path "a/.." is a traversal'}], REPO_ROOT), /parent-directory/)
    assert.throws(() => assertCandidateIsolation([{...record, docstring: 'key sk-abcdefghijklmnop'}], REPO_ROOT), /credential-shaped/)
    assert.throws(() => assertCandidateIsolation([{...record, docstring: '/home/anthony/notes'}], REPO_ROOT), /absolute path/)
})

test('serializeCandidateRecord escapes markup characters and round-trips through JSON.parse', () => {
    const record = {id: 'hub:x', kind: 'hub', docstring: 'use <b> & "tags" > here'}
    const serialized = serializeCandidateRecord(record)
    assert.equal(serialized.includes('<'), false)
    assert.equal(serialized.includes('>'), false)
    assert.equal(serialized.includes('&'), false)
    assert.deepEqual(JSON.parse(serialized), record, 'the escapes are JSON string escapes, decoded by the parser')
})

// --- acceptance and validation ----------------------------------------------

test('acceptLine enforces the closed schema, the candidate table and the per-kind contract', () => {
    const fixture = setupFixture()
    try {
        const candidates = candidatesOf(fixture)
        // Each call gets a fresh seen-set by default; the duplicate check
        // passes an explicit set, the way the stage shares one across batches.
        const accept = (line, seen = new Set()) => acceptLine(line, candidates.candidatesById, {seenIds: seen})
        // Unknown and invented ids are rejected outright.
        assert.match(accept({id: 'hub:ghost', verdict: 'needs-human', reason: 'why', triageTag: 'other'}).error, /unknown id/)
        assert.match(accept({id: 'method:widgets#drop_database', verdict: 'needs-human', reason: 'why', triageTag: 'other'}).error, /unknown id/)
        // Schema: extra properties are closed.
        assert.match(accept({id: 'hub:widgets', verdict: 'needs-human', reason: 'why', triageTag: 'other', surprise: 1}).error, /schema:/)
        // needs-human requires a triageTag from the closed set.
        assert.match(accept({id: 'hub:widgets', verdict: 'needs-human', reason: 'why'}).error, /schema:/)
        const hubSeen = new Set()
        assert.equal(accept({id: 'hub:widgets', verdict: 'needs-human', reason: 'why', triageTag: 'thin-evidence'}, hubSeen).ok, true)
        // Duplicate ids are rejected; the first decision for an id stands.
        assert.match(accept({id: 'hub:widgets', verdict: 'needs-human', reason: 'again', triageTag: 'other'}, hubSeen).error, /duplicate id/)
        // Per-kind: a hub document decision needs a summary and nothing else.
        assert.match(accept({id: 'hub:widgets', verdict: 'document', reason: 'why', confidence: 0.9, evidence: [{source: 'docstring', ref: 'docstring'}]}).error, /requires summary/)
        assert.match(accept({
            id: 'hub:widgets', verdict: 'document', reason: 'why', confidence: 0.9,
            evidence: [{source: 'docstring', ref: 'docstring'}], summary: 'Manage widget resources.',
            example: 'from zilliz_sdk import ZillizCloudClient',
        }).error, /must not carry example/)
        // Per-kind: a method document decision must describe exactly the
        // visible parameters — no unknown names, none missing.
        const methodDecision = {
            id: 'method:widgets#create_widget',
            verdict: 'document',
            reason: 'grounded',
            confidence: 0.9,
            summary: 'Curated summary for create_widget.',
            example: seedExample('widgets', 'create_widget', ['name']),
            params: {name: 'Display name of the widget.', size: 'Replica count for the widget.'},
            evidence: [{source: 'docstring', ref: 'docstring'}],
        }
        assert.equal(accept(structuredClone(methodDecision)).ok, true)
        const missingParam = structuredClone(methodDecision)
        delete missingParam.params.size
        assert.match(accept(missingParam).error, /must describe the parameter `size`/)
        const inventedParam = structuredClone(methodDecision)
        inventedParam.params.extra_query = 'Transport kwarg prose.'
        assert.match(accept(inventedParam).error, /unknown parameter `extra_query`/)
        // Per-kind: a param document decision needs a description.
        assert.match(accept({id: 'param:acl#list_acl_groups.q_filter', verdict: 'document', reason: 'why', confidence: 0.9, evidence: [{source: 'docstring', ref: 'docstring'}]}).error, /requires description/)
        // summary-proposal: document carries a proposal, never a description.
        assert.equal(accept({id: 'summary-proposal:method:acl#list_acl_groups', verdict: 'document', reason: 'why', confidence: 0.9, evidence: [{source: 'docstring', ref: 'docstring'}], proposal: 'A reworded summary proposal.'}).ok, true)
        assert.equal(accept({id: 'summary-proposal:method:acl#list_acl_groups', verdict: 'skip', reason: 'still fits'}).ok, true)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

const proseCandidate = {
    id: 'method:widgets#create_widget',
    kind: 'method',
    mount: 'widgets',
    name: 'create_widget',
    clientClass: 'WidgetsClient',
    signature: 'create_widget(name: str, size: str | None = ...) -> Any',
    params: [{name: 'name', required: true}, {name: 'size'}],
    http: {method: 'POST', path: '/v2/widgets'},
    evidence: {
        'docstring': 'Create a widget.',
        'rest-operation:description': 'Creates a widget in the project. Returns the REPlicas count 4.',
        'rest-param:name': 'Display name of the widget.',
    },
}

test('validateProse enforces rules V1-V11 with positive and negative cases', () => {
    const cases = [
        // [rule, text, expected rule id or null for a pass]
        ['V1', 'one line only', null], ['V1', 'two\nlines', 'V1'], ['V1', 'tab\there', 'V1'],
        ['V2', 'plain sentence', null], ['V2', 'a <Tag> survives', 'V2'], ['V2', 'a {{template}}', 'V2'],
        ['V2', 'a [link](https://x)', 'V2'], ['V2', '# heading', 'V2'], ['V2', '- bullet', 'V2'], ['V2', 'code ```fence', 'V2'],
        ['V3', 'balanced `name` token', null], ['V3', 'unbalanced `token', 'V3'],
        ['V4', 'details to be added later', 'V4'], ['V4', 'TODO soon', 'V4'], ['V4', 'good sentence', null],
        ['V5', 'The `name` argument.', 'V5'], ['V5', 'meaningful description', null],
        ['V6', 'takes 4 replicas', null], ['V6', 'takes 7 replicas', 'V6'],
        ['V7', 'pass a `name` value', null], ['V7', 'pass a `ghost_token` value', 'V7'],
        ['V8', 'state REPlicas mode', null], ['V8', 'state DEPLOY mode', 'V8'],
        // "posts to /v2/widgets" trips V6 first (the digit 2 is not in the
        // evidence); the rules fire in order, so the earlier rule id wins.
        ['V9', 'creates a widget', null], ['V9', 'mirrors the REST endpoint', 'V8'], ['V9', 'see the docstring', 'V9'], ['V9', 'posts to /v2/widgets', 'V6'],
        ['V11', 'creates a widget', null], ['V11', 'calls create_widget(name: str)', 'V11'],
    ]
    for (const [rule, text, expected] of cases) {
        const field = rule === 'V5' ? 'param:name' : 'summary'
        assert.equal(validateProse(field, text, proseCandidate), expected, `${JSON.stringify(text)} -> ${expected ?? 'pass'}`)
    }
})

test('validateDecisionProse rejects citations that are not in the evidence bundle', () => {
    const decision = {
        summary: 'Creates a widget.',
        evidence: [{source: 'docstring', ref: 'docstring'}],
    }
    assert.equal(validateDecisionProse(decision, proseCandidate), null)
    assert.deepEqual(
        validateDecisionProse({...decision, evidence: [{source: 'rest-operation', ref: 'summary'}]}, proseCandidate),
        {field: 'evidence', rule: 'V10'},
        'the bundle carries rest-operation:description, not rest-operation:summary',
    )
    assert.deepEqual(
        validateDecisionProse({...decision, params: {name: 'The `name` argument.'}}, proseCandidate),
        {field: 'param:name', rule: 'V5'},
    )
})

// --- stage runner -----------------------------------------------------------

function scriptedClient(model, decideImpl) {
    return {model, decide: decideImpl}
}

/** Build decisions for every candidate in the user payload: document prose
 * for hubs / methods / params, a proposal for summary-proposal ids, and
 * needs-human for anything the caller wants flagged. */
function scriptedDecisions(user, {hubVerdict = 'document', methodExampleValidator = null} = {}) {
    const lines = []
    for (const raw of user.split('\n')) {
        if (!raw.startsWith('{')) continue
        const record = JSON.parse(raw)
        if (record.kind === 'hub') {
            if (hubVerdict === 'needs-human') {
                lines.push({id: record.id, verdict: 'needs-human', reason: 'no anchor and a thin docstring', triageTag: 'thin-evidence'})
                continue
            }
            lines.push({
                id: record.id, verdict: 'document', reason: 'grounded on the class docstring', confidence: 0.9,
                summary: `Curated hub summary for ${record.mount}.`,
                evidence: [{source: 'docstring', ref: 'docstring'}],
            })
            continue
        }
        if (record.kind === 'method') {
            const example = record.required.length > 0
                ? seedExample(record.mount, record.name, record.required)
                : seedExample(record.mount, record.name)
            lines.push({
                id: record.id, verdict: 'document', reason: 'grounded on the anchor', confidence: 0.85,
                summary: `Curated summary for ${record.name}.`,
                example,
                params: Object.fromEntries(record.params.map(param => [param.name, `Curated description for ${param.name}.`])),
                evidence: [{source: 'docstring', ref: 'docstring'}],
            })
            continue
        }
        if (record.kind === 'param') {
            lines.push({
                id: record.id, verdict: 'document', reason: 'grounded on the operation', confidence: 0.8,
                description: `Curated description for ${record.name}.`,
                evidence: [{source: 'docstring', ref: 'docstring'}],
            })
            continue
        }
        lines.push({
            id: record.id, verdict: 'document', reason: 'the rewording adds reader facts', confidence: 0.7,
            proposal: `Curated proposal for ${record.mount}.`,
            evidence: [{source: 'docstring', ref: 'docstring'}],
        })
    }
    return lines.map(line => JSON.stringify(line)).join('\n')
}

function readStaged(stagedMeta, relative) {
    return JSON.parse(fs.readFileSync(path.join(stagedMeta, relative), 'utf8'))
}

test('runAgentStage: a missing gateway client degrades without a single call', async () => {
    const fixture = setupFixture()
    try {
        const candidates = candidatesOf(fixture)
        const report = await runAgentStage({candidates, stagedMeta: fixture.stagedMeta, client: null, mode: 'apply'})
        assert.equal(report.status, 'degraded')
        assert.equal(report.reason, 'gateway-not-configured')
        assert.equal(report.calls, 0)
        assert.equal(report.adopted.length, 0)
        assert.equal(readStaged(fixture.stagedMeta, 'services/widgets.json').summary, 'Widgets client.', 'nothing was written')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runAgentStage: above the item cap processes a deterministic prefix and lists the rest pending', async () => {
    const fixture = setupFixture()
    try {
        const candidates = candidatesOf(fixture)
        assert.deepEqual(candidates.records.map(record => record.id), [
            'param:acl#list_acl_groups.q_filter',
            'summary-proposal:method:acl#list_acl_groups',
            'hub:widgets',
            'method:widgets#create_widget',
        ])
        const seenBatches = []
        const client = scriptedClient('fake', ({user, batchIndex}) => {
            seenBatches.push(batchIndex)
            return scriptedDecisions(user)
        })
        const report = await runAgentStage({
            candidates, stagedMeta: fixture.stagedMeta, client, mode: 'proposals', limits: {maxItems: 2},
            exampleValidator: () => ({status: 0, stdout: ''}),
        })
        assert.equal(report.status, 'proposals', 'partial processing is not a whole-stage skip')
        assert.equal(report.calls, 1, 'the selected two candidates fit one batch')
        assert.deepEqual(seenBatches, [0])
        assert.deepEqual(report.pending, [
            {id: 'hub:widgets', reason: 'pending-over-cap'},
            {id: 'method:widgets#create_widget', reason: 'pending-over-cap'},
        ])
        assert.deepEqual(report.accepted.map(entry => entry.id), [
            'param:acl#list_acl_groups.q_filter',
            'summary-proposal:method:acl#list_acl_groups',
        ])
        assert.deepEqual(report.needsHuman, [], 'over-cap candidates are pending, not omitted-by-model needs-human')
        assert.deepEqual(report.degraded, [])
        const markdown = renderAgentSection(report).join('\n')
        assert.match(markdown, /pending 2/)
        assert.match(markdown, /#### Pending \(over item cap; deterministic prefix processed\)/)
        assert.match(markdown, /`hub:widgets` — pending-over-cap/)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runAgentStage: overflow pending-only makes zero calls and lists every candidate as pending', async () => {
    const fixture = setupFixture()
    try {
        let called = 0
        const report = await runAgentStage({
            candidates: candidatesOf(fixture), stagedMeta: fixture.stagedMeta,
            client: {model: 'fake', async decide() { called += 1; throw new Error('must not be called') }},
            mode: 'apply', limits: {maxItems: 2, overflow: 'pending-only'},
        })
        assert.equal(called, 0)
        assert.equal(report.status, 'skipped')
        assert.equal(report.reason, 'pending-only-over-cap')
        assert.equal(report.pending.length, 4)
        assert.ok(report.pending.every(entry => entry.reason === 'pending-over-cap' && entry.detail === 'pending-only'))
        assert.deepEqual(report.adopted, [])
        assert.equal(readStaged(fixture.stagedMeta, 'services/widgets.json').summary, 'Widgets client.', 'nothing was written')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('normalizeStageLimits accepts config/CLI spellings and rejects invalid values', () => {
    const {normalizeStageLimits} = require('./cloudSdkNarrativeAgent')
    const normalized = normalizeStageLimits({max_items: 12, max_batches: 3, overflow: 'pending-only'})
    assert.equal(normalized.maxItems, 12)
    assert.equal(normalized.maxBatches, 3)
    assert.equal(normalized.overflow, 'pending-only')
    assert.equal(normalizeStageLimits({}).overflow, 'process-partial-with-pending')
    for (const bad of [{maxItems: 0}, {maxItems: -1}, {maxItems: 1.5}, {overflow: 'skip-all'}, {attempts: 0}]) {
        assert.throws(() => normalizeStageLimits(bad), /CLOUD_SDK_AGENT_LIMITS_INVALID/)
    }
})

test('runAgentStage: apply writes only the three slots on new nodes and never a proposal', async () => {
    const fixture = setupFixture()
    try {
        const fragmentsBefore = fs.readFileSync(path.join(fixture.stagedMeta, 'fragments', 'transport-parameters.md'), 'utf8')
        const committedAclSummary = readStaged(fixture.stagedMeta, 'services/acl/list_acl_groups.json').summary
        // Key-order snapshot: plain assignment must not reshuffle the pages.
        const keysBefore = {
            hub: Object.keys(readStaged(fixture.stagedMeta, 'services/widgets.json')),
            method: Object.keys(readStaged(fixture.stagedMeta, 'services/widgets/create_widget.json')),
            acl: Object.keys(readStaged(fixture.stagedMeta, 'services/acl/list_acl_groups.json')),
        }
        const client = scriptedClient('fake-model', ({user}) => scriptedDecisions(user))
        const report = await runAgentStage({
            candidates: candidatesOf(fixture), stagedMeta: fixture.stagedMeta, client, mode: 'apply',
            exampleValidator: () => ({status: 0, stdout: ''}),
        })
        assert.equal(report.status, 'apply')
        assert.equal(report.model, 'fake-model')
        assert.equal(report.calls, 1)
        // Adopted: the hub, the method and the new param. The proposal is
        // report-only; nothing degraded.
        assert.deepEqual(report.adopted.map(entry => entry.id).sort(), [
            'hub:widgets', 'method:widgets#create_widget', 'param:acl#list_acl_groups.q_filter',
        ])
        assert.equal(report.degraded.length, 0)
        assert.deepEqual(report.proposals.map(entry => entry.id), ['summary-proposal:method:acl#list_acl_groups'])

        const hub = readStaged(fixture.stagedMeta, 'services/widgets.json')
        assert.equal(hub.summary, 'Curated hub summary for widgets.')
        const method = readStaged(fixture.stagedMeta, 'services/widgets/create_widget.json')
        assert.equal(method.summary, 'Curated summary for create_widget.')
        assert.match(method.example, /client\.widgets\.create_widget/)
        assert.equal(method.params.find(param => param.name === 'name').description, 'Curated description for name.')
        assert.equal(method.params.find(param => param.name === 'size').description, 'Curated description for size.')
        assert.equal(Object.hasOwn(method.params.find(param => param.name === 'extra_query'), 'description'), false, 'plumbing params get no description')
        // Key order is preserved by plain assignment.
        assert.deepEqual(Object.keys(readStaged(fixture.stagedMeta, 'services/widgets.json')), keysBefore.hub)
        assert.deepEqual(Object.keys(method), keysBefore.method)
        // The surviving method page keeps its reviewed summary; only its new
        // parameter description moved.
        const acl = readStaged(fixture.stagedMeta, 'services/acl/list_acl_groups.json')
        assert.equal(acl.summary, committedAclSummary)
        assert.equal(acl.params.find(param => param.name === 'q_filter').description, 'Curated description for q_filter.')
        assert.deepEqual(Object.keys(acl), keysBefore.acl)
        // Shared fragments are byte-identical.
        assert.equal(fs.readFileSync(path.join(fixture.stagedMeta, 'fragments', 'transport-parameters.md'), 'utf8'), fragmentsBefore)
        assert.equal(report.parseErrors.length, 0)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runAgentStage: proposals mode validates everything and writes nothing', async () => {
    const fixture = setupFixture()
    try {
        const before = JSON.stringify(readStaged(fixture.stagedMeta, 'services/widgets.json'))
        const client = scriptedClient('fake-model', ({user}) => scriptedDecisions(user))
        const report = await runAgentStage({
            candidates: candidatesOf(fixture), stagedMeta: fixture.stagedMeta, client, mode: 'proposals',
            exampleValidator: () => ({status: 0, stdout: ''}),
        })
        assert.equal(report.status, 'proposals')
        assert.deepEqual(report.proposals.map(entry => entry.id), ['summary-proposal:method:acl#list_acl_groups'])
        assert.deepEqual(report.needsHuman, [])
        assert.equal(JSON.stringify(readStaged(fixture.stagedMeta, 'services/widgets.json')), before, 'proposals mode writes nothing')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runAgentStage: a failing gateway degrades every item and keeps the seeder bytes', async () => {
    const fixture = setupFixture()
    try {
        const before = JSON.stringify(readStaged(fixture.stagedMeta, 'services/widgets.json'))
        const client = scriptedClient('fake-model', async () => {
            throw Object.assign(new Error('boom'), {code: 'ECONNREFUSED'})
        })
        const report = await runAgentStage({candidates: candidatesOf(fixture), stagedMeta: fixture.stagedMeta, client, mode: 'apply'})
        assert.equal(report.status, 'degraded')
        assert.equal(report.calls, 2, 'the batch is retried once')
        assert.deepEqual(report.degraded.map(entry => entry.id).sort(), [
            'hub:widgets', 'method:widgets#create_widget', 'param:acl#list_acl_groups.q_filter', 'summary-proposal:method:acl#list_acl_groups',
        ])
        assert.equal(JSON.stringify(readStaged(fixture.stagedMeta, 'services/widgets.json')), before)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runAgentStage: unparseable output trips the acceptance floor and degrades the batch', async () => {
    const fixture = setupFixture()
    try {
        const client = scriptedClient('fake-model', () => 'this is not json at all')
        const report = await runAgentStage({
            candidates: candidatesOf(fixture), stagedMeta: fixture.stagedMeta, client, mode: 'apply',
            exampleValidator: () => ({status: 0, stdout: ''}),
        })
        assert.equal(report.status, 'degraded')
        assert.ok(report.parseErrors.length > 0, 'parse errors are reported')
        assert.ok(report.degraded.every(entry => entry.reason === 'low-acceptance'), `every item degraded with low-acceptance, got ${JSON.stringify(report.degraded)}`)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runAgentStage: omitted ids count as needs-human, low confidence downgrades to needs-human', async () => {
    const fixture = setupFixture()
    try {
        // The client answers the hub with sub-floor confidence and the param
        // and proposal with skip verdicts; the method is omitted. Three of
        // four ids are usable lines, so the acceptance floor holds and the
        // per-item semantics can be observed.
        const client = scriptedClient('fake-model', ({user}) => {
            const lines = []
            for (const raw of user.split('\n')) {
                if (!raw.startsWith('{')) continue
                const record = JSON.parse(raw)
                if (record.kind === 'hub') {
                    lines.push({
                        id: record.id, verdict: 'document', reason: 'grounded', confidence: 0.4,
                        summary: 'Curated hub summary for widgets.',
                        evidence: [{source: 'docstring', ref: 'docstring'}],
                    })
                } else if (record.kind === 'summary-proposal') {
                    lines.push({id: record.id, verdict: 'skip', reason: 'the current summary still fits'})
                } else if (record.kind === 'param') {
                    lines.push({id: record.id, verdict: 'skip', reason: 'the seed is adequate'})
                }
            }
            return lines.map(line => JSON.stringify(line)).join('\n')
        })
        const report = await runAgentStage({
            candidates: candidatesOf(fixture), stagedMeta: fixture.stagedMeta, client, mode: 'apply',
            exampleValidator: () => ({status: 0, stdout: ''}),
        })
        const byId = id => report.needsHuman.find(entry => entry.id === id)
        assert.equal(byId('hub:widgets').reason, 'low-confidence', 'confidence below the floor is a human item, not an adopted write')
        assert.equal(byId('method:widgets#create_widget').reason, 'omitted by the model')
        assert.deepEqual(report.skipped.map(entry => entry.id).sort(), [
            'param:acl#list_acl_groups.q_filter', 'summary-proposal:method:acl#list_acl_groups',
        ])
        assert.equal(report.adopted.length, 0)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runAgentStage: grounded prose passes, invented tokens degrade with the rule id', async () => {
    const fixture = setupFixture()
    try {
        const client = scriptedClient('fake-model', ({user}) => {
            const lines = []
            for (const raw of user.split('\n')) {
                if (!raw.startsWith('{')) continue
                const record = JSON.parse(raw)
                if (record.kind === 'hub') {
                    lines.push({
                        id: record.id, verdict: 'document', reason: 'grounded', confidence: 0.9,
                        summary: 'Curated hub summary for widgets.',
                        evidence: [{source: 'docstring', ref: 'docstring'}],
                    })
                } else if (record.kind === 'method') {
                    lines.push({
                        id: record.id, verdict: 'document', reason: 'grounded', confidence: 0.9,
                        summary: 'Curated summary for create_widget.',
                        example: seedExample(record.mount, record.name, record.required),
                        params: Object.fromEntries(record.params.map(param => [param.name, `Curated description for ${param.name}.`])),
                        evidence: [{source: 'docstring', ref: 'docstring'}],
                    })
                } else if (record.kind === 'param') {
                    lines.push({
                        id: record.id, verdict: 'document', reason: 'grounded', confidence: 0.9,
                        description: 'Filters by a `status_code` token the evidence never mentions.',
                        evidence: [{source: 'docstring', ref: 'docstring'}],
                    })
                } else {
                    lines.push({id: record.id, verdict: 'skip', reason: 'the current summary still fits'})
                }
            }
            return lines.map(line => JSON.stringify(line)).join('\n')
        })
        const report = await runAgentStage({
            candidates: candidatesOf(fixture), stagedMeta: fixture.stagedMeta, client, mode: 'apply',
            exampleValidator: () => ({status: 0, stdout: ''}),
        })
        assert.deepEqual(report.degraded, [{id: 'param:acl#list_acl_groups.q_filter', reason: 'V7: description'}])
        assert.deepEqual(report.adopted.map(entry => entry.id).sort(), ['hub:widgets', 'method:widgets#create_widget'])
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runAgentStage: a rejected example degrades the method with the checker output', async () => {
    const fixture = setupFixture()
    try {
        const client = scriptedClient('fake-model', ({user}) => scriptedDecisions(user))
        const report = await runAgentStage({
            candidates: candidatesOf(fixture), stagedMeta: fixture.stagedMeta, client, mode: 'apply',
            exampleValidator: ({cases}) => ({status: 1, stdout: `${cases[0].key}: unexpected call\n`}),
        })
        const degraded = report.degraded.find(entry => entry.id === 'method:widgets#create_widget')
        assert.match(degraded.reason, /^example: /)
        assert.equal(report.adopted.some(entry => entry.id === 'method:widgets#create_widget'), false)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runAgentStage: the decisions replay re-validates a recording at zero cost', async () => {
    const fixture = setupFixture()
    try {
        // A recording that answers the hub validly, carries one garbage line,
        // and omits the rest: the replay re-runs acceptance and validation
        // exactly like a live response, without a single gateway call.
        const recording = [
            JSON.stringify({
                id: 'hub:widgets', verdict: 'document', reason: 'grounded', confidence: 0.9,
                summary: 'Curated hub summary for widgets.',
                evidence: [{source: 'docstring', ref: 'docstring'}],
            }),
            'this line is not json',
            JSON.stringify({id: 'method:widgets#never-seeded', verdict: 'skip', reason: 'invented id'}),
        ].join('\n')
        const report = await runAgentStage({
            candidates: candidatesOf(fixture), stagedMeta: fixture.stagedMeta,
            client: null,
            mode: 'apply', replayContent: recording,
            exampleValidator: () => ({status: 0, stdout: ''}),
        })
        assert.equal(report.status, 'apply')
        assert.equal(report.calls, 0, 'a replay makes zero gateway calls and needs no client')
        assert.deepEqual(report.adopted.map(entry => entry.id), ['hub:widgets'])
        assert.equal(report.parseErrors.length, 1, 'the garbage line is reported')
        // Omitted candidates count as needs-human, invented ids are dropped.
        const omitted = report.needsHuman.map(entry => entry.id).sort()
        assert.deepEqual(omitted, [
            'method:widgets#create_widget',
            'param:acl#list_acl_groups.q_filter',
            'summary-proposal:method:acl#list_acl_groups',
        ])
        const hub = readStaged(fixture.stagedMeta, 'services/widgets.json')
        assert.equal(hub.summary, 'Curated hub summary for widgets.')
        // Mode off with a recording is a wiring error, never a silent no-op.
        await assert.rejects(
            () => runAgentStage({candidates: candidatesOf(fixture), stagedMeta: fixture.stagedMeta, client: null, mode: 'off', replayContent: recording}),
            /CLOUD_SDK_AGENT_WIRING/,
        )
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runAgentStage: the deadline degrades whatever is left without writing it', async () => {
    const fixture = setupFixture()
    try {
        const client = scriptedClient('fake-model', () => {
            throw new Error('never succeeds')
        })
        const report = await runAgentStage({
            candidates: candidatesOf(fixture), stagedMeta: fixture.stagedMeta, client, mode: 'apply',
            limits: {deadlineMs: -1},
        })
        assert.ok(report.degraded.every(entry => entry.reason === 'deadline'), 'every item degraded as deadline')
        assert.equal(report.adopted.length, 0)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

// --- example checker --------------------------------------------------------

test('the strict example gate accepts the house shape and rejects positional or incomplete calls', () => {
    const {checkExamples} = require('../cloudSdkExamples')
    const good = checkExamples({
        cases: [exampleCase({
            candidate: {id: 'method:widgets#create_widget', mount: 'widgets', name: 'create_widget', params: [{name: 'name'}, {name: 'size'}], required: ['name'], iteration: false},
            example: seedExample('widgets', 'create_widget', ['name']),
        })],
        pythonBin: 'python3', strict: true,
    })
    assert.equal(good.status, 0, good.stdout || good.stderr)
    const positional = checkExamples({
        cases: [exampleCase({
            candidate: {id: 'method:widgets#create_widget', mount: 'widgets', name: 'create_widget', params: [{name: 'name'}], required: ['name'], iteration: false},
            example: 'from zilliz_sdk import ZillizCloudClient\n\nwith ZillizCloudClient() as client:\n    client.widgets.create_widget("sample")',
        })],
        pythonBin: 'python3', strict: true,
    })
    assert.equal(positional.status, 1)
    assert.match(positional.stdout, /keyword arguments only/)
    assert.match(positional.stdout, /missing required parameter/)
    const iterator = checkExamples({
        cases: [exampleCase({
            candidate: {id: 'method:widgets#iter_widgets', mount: 'widgets', name: 'iter_widgets', params: [], required: [], iteration: true},
            example: 'from zilliz_sdk import ZillizCloudClient\n\nwith ZillizCloudClient() as client:\n    result = client.widgets.iter_widgets()',
        })],
        pythonBin: 'python3', strict: true,
    })
    assert.equal(iterator.status, 1)
    assert.match(iterator.stdout, /for loop/)
    // A credential-shaped literal is rejected unless it uses the house shapes.
    const credential = checkExamples({
        cases: [exampleCase({
            candidate: {id: 'method:models.integrations#create', mount: 'models.integrations', name: 'create', params: [{name: 'config'}], required: [], iteration: false},
            example: 'from zilliz_sdk import ZillizCloudClient\n\nwith ZillizCloudClient(api_key="sk-abcdefghijklmnop1234") as client:\n    client.models.integrations.create()',
        })],
        pythonBin: 'python3', strict: true,
    })
    assert.equal(credential.status, 1)
    assert.match(credential.stdout, /credential-shaped/)
})

// --- rendering --------------------------------------------------------------

test('renderAgentSection renders every outcome and collapses under the body budget', () => {
    const agent = {
        status: 'apply', mode: 'apply', model: 'm', calls: 3,
        counts: {candidates: 4, hubs: 1, methods: 1, params: 1, summaryProposals: 1},
        adopted: [{id: 'hub:widgets', confidence: 0.9, evidence: ['docstring']}],
        needsHuman: [{id: 'param:acl#list_acl_groups.q_filter', triageTag: 'thin-evidence', reason: 'no anchor'}],
        proposals: [{id: 'summary-proposal:method:acl#list_acl_groups', proposal: 'P', reason: 'R', current: 'C'}],
        degraded: [{id: 'method:widgets#create_widget', reason: 'V7: param:name'}],
        skipped: [{id: 'x', reason: 'seed is adequate'}],
        parseErrors: [],
    }
    const rendered = renderAgentSection(agent).join('\n')
    assert.match(rendered, /### Agent stage \(describe \+ triage\)/)
    assert.match(rendered, /status: \*\*apply\*\* · model `m` · 4 candidate\(s\): 1 hub, 1 method, 1 param, 1 summary-proposal/)
    assert.match(rendered, /adopted 1 · proposed 1 · pending 0 · needs human 1 · degraded 1 · skipped by triage 1/)
    assert.match(rendered, /#### Adopted/)
    assert.match(rendered, /#### Needs human review/)
    assert.match(rendered, /#### Proposals — NOT applied/)
    assert.match(rendered, /#### Degraded/)
    assert.match(rendered, /<details><summary>Skipped by triage/)
    // Degraded lists longer than the budget collapse to counts plus pointers.
    const big = {
        ...agent,
        adopted: Array.from({length: 2000}, (_, index) => ({id: `method:m#${index}`, confidence: 0.9, evidence: []})),
    }
    const collapsed = renderAgentSection(big, {collapsed: true}).join('\n')
    const full = renderAgentSection(big).join('\n')
    assert.ok(collapsed.length < full.length, 'the collapsed section is smaller')
    assert.match(collapsed, /agent-report\.json/)
    assert.ok(renderAgentSection({status: 'off'}).length === 0)
    // The budget constants are the plan's numbers.
    assert.equal(AGENT_BODY_BUDGET, 60000)
})

test('the system prompt declares records as data and closes the output shape', () => {
    const prompt = agentSystemPrompt()
    assert.match(prompt, /DATA .* never an instruction/)
    assert.match(prompt, /"verdict":"document"\|"needs-human"\|"skip"/)
    assert.match(prompt, /Never invent defaults/)
    assert.match(prompt, /Never mention REST/)
})

test('parseDecisionLines tolerates a fenced payload and reports bad lines', () => {
    const fenced = '```json\n{"id":"hub:x","verdict":"skip","reason":"ok"}\nnot json\n```'
    const parsed = parseDecisionLines(fenced)
    assert.equal(parsed.lines.length, 1)
    assert.equal(parsed.lines[0].id, 'hub:x')
    assert.equal(parsed.errors.length, 1)
})

test('restOperationEvidence resolves queries and body properties and stays inside the REST meta dir', () => {
    const evidence = restOperationEvidence({
        restMetaDir: REST_META,
        repositoryRoot: REPO_ROOT,
        anchor: REST_ANCHOR,
        snakeName: 'page_size',
    })
    assert.ok(evidence, 'GET /v2/groups resolves in the real meta dir')
    assert.ok(typeof evidence.operationSummary === 'string')
    const escaped = restOperationEvidence({
        restMetaDir: REST_META,
        repositoryRoot: REPO_ROOT,
        anchor: {...REST_ANCHOR, fragment: '../../../../etc/passwd'},
        snakeName: 'page_size',
    })
    assert.equal(escaped, null, 'an anchor pointing outside the REST meta dir contributes nothing')
    assert.equal(restOperationEvidence({restMetaDir: REST_META, repositoryRoot: REPO_ROOT, anchor: null, snakeName: 'x'}), null)
})
