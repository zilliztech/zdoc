const test = require('node:test')
const assert = require('node:assert/strict')
const {diffSpecifications} = require('./diff')
const {downgradeDocument} = require('./oasDowngrade')

const SHA = 'c'.repeat(40)
const RULESET = {internalFieldDenylist: ['accessKey', 'secretKey', 'token', 'innerCall']}
const SOURCE = {id: 'zilliz-cloud-control-plane', publicationTarget: 'zilliz'}
const EMPTY_LEDGER = {schemaVersion: '1.0', entries: []}

// Synthetic stand-in for 11-import-operations-v2.json: four scenario branches that
// deliberately repeat parameters per scenario, a milvus-only operation, and a
// success/failure response pair.
function importFragment() {
    return {
        openapi: '3.0.1',
        info: {title: 'REST', version: 'v2'},
        components: {schemas: {Common: {properties: {clusterId: {type: 'string', description: 'Target cluster.'}}}}},
        paths: {
            '/v2/vectordb/jobs/import/create': {
                post: {
                    summary: 'Import Data',
                    description: 'Create an import job.',
                    requestBody: {content: {'application/json': {schema: {oneOf: [
                        {'x-tab-label': 'Volume (Serving)', type: 'object', required: ['clusterId'], properties: {
                            clusterId: {$ref: '#/components/schemas/Common/properties/clusterId'},
                            volumeName: {type: 'string'},
                        }},
                        {'x-tab-label': 'Volume (On-demand)', type: 'object', required: ['projectId'], properties: {
                            projectId: {type: 'string'},
                            volumeName: {type: 'string'},
                        }},
                        {'x-tab-label': 'External storage (Serving)', type: 'object', properties: {
                            clusterId: {$ref: '#/components/schemas/Common/properties/clusterId'},
                            objectUrl: {type: 'string', maxLength: 128},
                            files: {type: 'array'},
                        }},
                        {'x-tab-label': 'External storage (On-demand)', type: 'object', properties: {
                            projectId: {type: 'string'},
                            objectUrl: {type: 'string', maxLength: 128},
                        }},
                    ]}}}},
                    responses: {'200': {description: 'ok', content: {'application/json': {schema: {oneOf: [
                        {'x-tab-label': 'success', type: 'object', properties: {code: {type: 'integer'}, data: {type: 'object', properties: {jobId: {type: 'string'}}}}},
                        {'x-tab-label': 'failure', type: 'object', properties: {code: {type: 'integer'}, message: {type: 'string'}}},
                    ]}}}}},
                },
            },
            '/v2/vectordb/jobs/import/abort': {
                post: {summary: 'Abort Import', 'x-include-target': ['milvus'], responses: {'200': {description: 'ok'}}},
            },
            '/v2/projects/{projectId}/regions/{regionId}': {
                delete: {summary: 'Remove Project Region', responses: {'200': {description: 'ok'}}},
            },
        },
    }
}

// Upstream merged object (what a generated control-plane spec looks like): the
// union of all branch fields plus internal fields, with no required array.
function importUpstream() {
    return downgradeDocument({
        openapi: '3.1.0',
        info: {title: 'Cloud-Controller-API', version: 'v1'},
        paths: {
            '/v2/vectordb/jobs/import/create': {
                post: {
                    summary: 'Import Data',
                    description: 'Create an import job.',
                    requestBody: {content: {'application/json': {schema: {type: 'object', properties: {
                        clusterId: {type: 'string', description: 'Target cluster.'},
                        projectId: {type: 'string'},
                        volumeName: {type: 'string'},
                        objectUrl: {type: 'string', maxLength: 256},
                        stageName: {type: 'string'},
                        accessKey: {type: 'string'},
                        innerCall: {type: 'boolean'},
                    }}}}},
                    responses: {'200': {description: 'ok', content: {'application/json': {schema: {type: 'object', properties: {
                        code: {type: 'integer'}, data: {type: 'object', properties: {jobId: {type: 'string'}}}, requestId: {type: 'string'},
                    }}}}}},
                },
            },
            '/v2/vectordb/jobs/import/get_progress': {
                post: {summary: 'Get Import Progress', responses: {'200': {description: 'ok'}}},
            },
        },
    })
}

function run(overrides = {}) {
    return diffSpecifications({
        source: SOURCE,
        upstreamPin: SHA,
        upstream: importUpstream(),
        fragments: new Map([['11-import-operations-v2.json', importFragment()]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
        ...overrides,
    })
}

function ids(result, predicate = () => true) {
    return result.entries.filter(predicate).map(entry => entry.id)
}

// create-collection shape: a scenario-branched body whose nested `schema`
// parameter documents a shared component through a single-member combinator,
// with the custom-setup branch narrowed to omit the external-collection fields
// its external-setup sibling carries.
function narrowedCollectionFragment(wrapper) {
    const lifecycle = {'x-added-at': '2.6.x', 'x-last-modified': '2.6.x', 'x-deprecated-since': null}
    const schemaParameter = target => ({[wrapper]: [{$ref: `#/components/schemas/${target}`}], description: 'Schema.'})
    return {
        openapi: '3.0.0',
        info: {title: 'fixture', version: '1'},
        paths: {'/v2/vectordb/collections/create': {post: {
            summary: 'Create Collection',
            requestBody: {content: {'application/json': {schema: {oneOf: [
                {'x-tab-label': 'custom setup', type: 'object', properties: {collectionName: {type: 'string'}, schema: schemaParameter('CustomCollectionSchema')}},
                {'x-tab-label': 'external setup', type: 'object', properties: {collectionName: {type: 'string'}, schema: schemaParameter('CollectionSchema')}},
            ]}}}},
            responses: {'200': {description: 'OK'}},
        }}},
        components: {schemas: {
            CollectionSchema: {type: 'object', ...lifecycle, properties: {
                autoID: {type: 'boolean'},
                fields: {type: 'array', items: {$ref: '#/components/schemas/FieldSchema'}},
                externalSource: {type: 'string'},
            }},
            FieldSchema: {type: 'object', ...lifecycle, properties: {fieldName: {type: 'string'}, externalField: {type: 'string'}}},
            CustomCollectionSchema: {type: 'object', ...lifecycle, properties: {
                autoID: {$ref: '#/components/schemas/CollectionSchema/properties/autoID'},
                fields: {type: 'array', items: {$ref: '#/components/schemas/CustomFieldSchema'}},
            }},
            CustomFieldSchema: {type: 'object', ...lifecycle, properties: {fieldName: {$ref: '#/components/schemas/FieldSchema/properties/fieldName'}}},
        }},
    }
}

function collectionUpstream(fieldProperties) {
    return {
        openapi: '3.0.0',
        info: {title: 'upstream', version: '1'},
        paths: {'/v2/vectordb/collections/create': {post: {
            summary: 'Create Collection',
            requestBody: {content: {'application/json': {schema: {type: 'object', properties: {
                collectionName: {type: 'string'},
                schema: {type: 'object', properties: {
                    autoID: {type: 'boolean'},
                    fields: {type: 'array', items: {type: 'object', properties: fieldProperties}},
                    externalSource: {type: 'string'},
                }, description: 'Schema.'},
            }}}}},
            responses: {'200': {description: 'OK'}},
        }}},
    }
}

function runCollection(wrapper, fieldProperties) {
    return diffSpecifications({
        source: SOURCE,
        upstreamPin: SHA,
        upstream: collectionUpstream(fieldProperties),
        fragments: new Map([['05-collection-operations-v2.json', narrowedCollectionFragment(wrapper)]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
}

const schemaMirrors = result => result.entries.filter(entry => entry.field === 'schema' && entry.change.kind === 'schema')

test('a single-member wrapper around a nested schema parameter is not drift', () => {
    // Both OAS idioms for documenting a referenced schema compare equal to the
    // upstream's plain object; before the fix the oneOf form proposed a mirror
    // on every run.
    for (const wrapper of ['oneOf', 'allOf']) {
        const result = runCollection(wrapper, {fieldName: {type: 'string'}, externalField: {type: 'string'}})
        assert.deepEqual(schemaMirrors(result).map(entry => entry.id), [], `${wrapper} wrapper`)
    }
})

test('a narrowed scenario branch keeps its deliberate omissions when upstream changes the shared structure', () => {
    for (const wrapper of ['oneOf', 'allOf']) {
        const result = runCollection(wrapper, {fieldName: {type: 'string'}, externalField: {type: 'string'}, nullable: {type: 'boolean'}})
        const mirrors = new Map(schemaMirrors(result).map(entry => [entry.branch, entry.change.after]))
        // the external branch documents the full structure and takes the addition
        assert.deepEqual(Object.keys(mirrors.get('external setup').properties).sort(), ['autoID', 'externalSource', 'fields'], wrapper)
        assert.deepEqual(Object.keys(mirrors.get('external setup').properties.fields.items.properties).sort(), ['externalField', 'fieldName', 'nullable'], wrapper)
        // the custom branch takes the genuine addition without re-adding what
        // its external-setup sibling documents and it deliberately omits
        assert.deepEqual(Object.keys(mirrors.get('custom setup').properties).sort(), ['autoID', 'fields'], wrapper)
        assert.deepEqual(Object.keys(mirrors.get('custom setup').properties.fields.items.properties).sort(), ['fieldName', 'nullable'], wrapper)
        assert.deepEqual(mirrors.get('custom setup').droppedLocalFields ?? [], [], wrapper)
    }
})

test('scenario branches are documentation assets: deliberate omissions stay silent, uncovered fields become unattributed', () => {
    const result = run()
    const create = entry => entry.opKey === 'post /v2/vectordb/jobs/import/create'

    // projectId is absent from the two Serving branches on purpose: never proposed there.
    assert.deepEqual(ids(result, entry => create(entry) && entry.field === 'projectId'), [])
    // volumeName is absent from the External storage branches on purpose: never proposed there.
    assert.deepEqual(ids(result, entry => create(entry) && entry.field === 'volumeName'), [])
    // stageName is covered by no branch: exactly one union-level ledger candidate.
    assert.deepEqual(ids(result, entry => create(entry) && entry.field === 'stageName'),
        ['unattributed|post /v2/vectordb/jobs/import/create|11-import-operations-v2.json|requestBody|||stageName|field-uncovered|'])
    // Internal fields never surface anywhere.
    assert.deepEqual(ids(result, entry => ['accessKey', 'innerCall'].includes(entry.field)), [])
    // objectUrl maxLength drifted: each documenting branch gets ONE mirror
    // entry whose after is the resolved upstream subtree (structure follows
    // upstream; local prose merges back in the assembler).
    const objectUrl = result.entries.filter(entry => create(entry) && entry.field === 'objectUrl')
    assert.deepEqual(objectUrl.map(entry => [entry.branch, entry.change.kind, entry.change.key, entry.change.before, entry.change.after]), [
        ['External storage (On-demand)', 'schema', 'mirror', null, {type: 'string', maxLength: 256}],
        ['External storage (Serving)', 'schema', 'mirror', null, {type: 'string', maxLength: 256}],
    ])
    assert.equal(objectUrl[0].evidence, '/paths/~1v2~1vectordb~1jobs~1import~1create/post')
    // files exists only in the fragment: informational zdoc-only entry on its branch.
    assert.deepEqual(ids(result, entry => create(entry) && entry.field === 'files'),
        ['zdoc-only|post /v2/vectordb/jobs/import/create|11-import-operations-v2.json|requestBody|External storage (Serving)||files|field-absent-upstream|'])
    // Upstream lacks required arrays entirely: one confirmation item per operation, not per branch.
    const confirmation = result.entries.filter(entry => entry.requiresConfirmation === 'required-array')
    assert.equal(confirmation.length, 1)
    assert.equal(confirmation[0].scope, 'requestBody')
})

test('responses match the best-overlapping branch and report uncovered fields once', () => {
    const result = run()
    const response = result.entries.filter(entry => entry.scope === 'response')
    assert.deepEqual(response.map(entry => [entry.category, entry.branch, entry.field]), [
        ['upstream-added-field', undefined, 'requestId'],
    ])
})

// springdoc now models a response envelope as a top-level oneOf: the named
// success schema plus an error alternative. The container owns no properties,
// so comparing against the container itself retired every local field.
function topLevelOneOfEnvelopeUpstream() {
    return downgradeDocument({
        openapi: '3.1.0',
        info: {title: 'upstream', version: 'v1'},
        components: {schemas: {
            SuccessEnvelope: {type: 'object', required: ['code', 'data'], properties: {
                code: {type: 'integer', format: 'int32', const: 0},
                data: {type: ['object', 'null'], const: null},
                // Upstream-only field: keeps the success tab's overlap below the
                // error tab's perfect match, so tab selection cannot lean on scores.
                requestId: {type: 'string'},
            }},
            ErrorEnvelope: {type: 'object', required: ['code', 'message'], properties: {
                code: {type: 'integer', format: 'int32', not: {const: 0}},
                message: {type: 'string'},
            }},
            // Success is the SECOND member: matching must not rely on member order.
            Envelope: {type: 'object', oneOf: [
                {$ref: '#/components/schemas/ErrorEnvelope'},
                {$ref: '#/components/schemas/SuccessEnvelope'},
            ]},
        }},
        paths: {'/v2/things/{thingId}': {delete: {summary: 'Delete Thing', responses: {'200': {description: 'ok',
            content: {'application/json': {schema: {$ref: '#/components/schemas/Envelope'}}}}}}}},
    })
}

test('a top-level oneOf response matches its success tab, not the better-matching failure tab', () => {
    const fragment = {openapi: '3.0.1', info: {title: 'REST', version: 'v2'}, paths: {
        '/v2/things/{thingId}': {delete: {summary: 'Delete Thing', responses: {'200': {description: 'ok',
            content: {'application/json': {schema: {oneOf: [
                // Failure tab first and perfectly matching the error alternative:
                // score-only selection would track this tab and silently drop the
                // success drift.
                {'x-tab-label': 'error', type: 'object', required: ['code', 'message'], properties: {
                    code: {type: 'integer', format: 'int32'}, message: {type: 'string'},
                }},
                {'x-tab-label': 'success', type: 'object', required: ['code', 'data'], properties: {
                    // Matches the success alternative exactly; the error alternative's
                    // `code` differs (not-const-0), so a comparison that drifted onto
                    // the sibling alternative would fabricate a mirror here.
                    code: {type: 'integer', format: 'int32', enum: [0]},
                    data: {type: 'object'},
                }},
            ]}}}}}}},
    }}
    const result = run({upstream: topLevelOneOfEnvelopeUpstream(), fragments: new Map([['01-things-v2.json', fragment]])})
    const response = result.entries.filter(entry => entry.scope === 'response')
    // No retirement on the success envelope, and the untouched error tab is never compared.
    assert.deepEqual(response.filter(entry => entry.change.kind === 'field-absent-upstream'), [])
    assert.deepEqual(response.filter(entry => entry.branch === 'error'), [])
    assert.deepEqual(response.filter(entry => entry.field === 'code'), [])
    // `type: ["object", "null"]` survives the downgrade as a retained property:
    // the mirror carries the success alternative's null constraint, proving the
    // field was compared rather than reported absent.
    const data = response.find(entry => entry.field === 'data')
    assert.deepEqual([data.category, data.branch, data.change.kind], ['upstream-modified', 'success', 'schema'])
    assert.deepEqual(data.change.after, {type: 'object', nullable: true, enum: [null]})
    // The success alternative's own uncovered field is reported once, not the
    // error alternative's `message`.
    assert.deepEqual(response.filter(entry => entry.category === 'upstream-added-field')
        .map(entry => [entry.field, entry.change.kind, entry.requiredMembership]), [
        ['requestId', 'field-uncovered', false],
    ])
})

test('a success field the success alternative dropped is a retirement, not a sibling mirror', () => {
    const fragment = {openapi: '3.0.1', info: {title: 'REST', version: 'v2'}, paths: {
        '/v2/things/{thingId}': {delete: {summary: 'Delete Thing', responses: {'200': {description: 'ok',
            content: {'application/json': {schema: {oneOf: [
                {'x-tab-label': 'error', type: 'object', required: ['code', 'message'], properties: {
                    code: {type: 'integer', format: 'int32'}, message: {type: 'string'},
                }},
                {'x-tab-label': 'success', type: 'object', required: ['code', 'data'], properties: {
                    code: {type: 'integer', format: 'int32', enum: [0]},
                    data: {type: 'object'},
                    // The error alternative still documents `message`; the success
                    // alternative does not, so this is a success retirement rather
                    // than a field to mirror from the sibling.
                    message: {type: 'string'},
                }},
            ]}}}}}}},
    }}
    const result = run({upstream: topLevelOneOfEnvelopeUpstream(), fragments: new Map([['01-things-v2.json', fragment]])})
    const response = result.entries.filter(entry => entry.scope === 'response')
    assert.deepEqual(response.filter(entry => entry.branch === 'error'), [])
    const retirement = response.find(entry => entry.branch === 'success' && entry.field === 'message')
    assert.deepEqual([retirement.category, retirement.change.kind], ['zdoc-only', 'field-absent-upstream'])
    // The sibling's `message` schema never rides a success mirror.
    assert.equal(response.some(entry => entry.branch === 'success' && entry.change.kind === 'schema' && entry.field === 'message'), false)
})

test('a plain response object compares with its matched alternative, required array intact', () => {
    const fragment = {openapi: '3.0.1', info: {title: 'REST', version: 'v2'}, paths: {
        '/v2/things/{thingId}': {delete: {summary: 'Delete Thing', responses: {'200': {description: 'ok',
            content: {'application/json': {schema: {type: 'object', required: ['code', 'data'], properties: {
                code: {type: 'integer', format: 'int32', enum: [0]},
                data: {type: 'object', nullable: true, enum: [null]},
            }}}}}}}},
    }}
    const result = run({upstream: topLevelOneOfEnvelopeUpstream(), fragments: new Map([['01-things-v2.json', fragment]])})
    const response = result.entries.filter(entry => entry.scope === 'response')
    assert.deepEqual(response.filter(entry => entry.change.kind === 'field-absent-upstream'), [])
    // The matched alternative's required array is the truth: no fabricated
    // required-array-missing-upstream, and the error-only `message` is not
    // auto-merged into the flat object.
    assert.deepEqual(response.filter(entry => entry.change.kind === 'required-array-missing-upstream'), [])
    assert.deepEqual(response.map(entry => [entry.category, entry.field, entry.change.kind]), [
        ['upstream-added-field', 'requestId', 'field-uncovered'],
    ])
})

test('container-level properties beside oneOf stay in every alternative', () => {
    const upstream = downgradeDocument({
        openapi: '3.1.0',
        info: {title: 'upstream', version: 'v1'},
        components: {schemas: {
            DataEnvelope: {type: 'object', properties: {data: {type: 'object'}}},
            ErrorEnvelope: {type: 'object', properties: {message: {type: 'string'}}},
            Envelope: {type: 'object', required: ['code'],
                properties: {code: {type: 'integer', format: 'int32'}},
                oneOf: [
                    {$ref: '#/components/schemas/DataEnvelope'},
                    {$ref: '#/components/schemas/ErrorEnvelope'},
                ]},
        }},
        paths: {'/v2/things/{thingId}': {delete: {summary: 'Delete Thing', responses: {'200': {description: 'ok',
            content: {'application/json': {schema: {$ref: '#/components/schemas/Envelope'}}}}}}}},
    })
    const fragment = {openapi: '3.0.1', info: {title: 'REST', version: 'v2'}, paths: {
        '/v2/things/{thingId}': {delete: {summary: 'Delete Thing', responses: {'200': {description: 'ok',
            content: {'application/json': {schema: {oneOf: [
                {'x-tab-label': 'success', type: 'object', required: ['code'], properties: {
                    code: {type: 'integer', format: 'int32'},
                    data: {type: 'object'},
                }},
                {'x-tab-label': 'error', type: 'object', properties: {
                    code: {type: 'integer', format: 'int32'}, message: {type: 'string'},
                }},
            ]}}}}}}},
    }}
    const result = run({upstream, fragments: new Map([['01-things-v2.json', fragment]])})
    const response = result.entries.filter(entry => entry.scope === 'response')
    assert.deepEqual(response.filter(entry => entry.change.kind === 'field-absent-upstream'), [])
    assert.deepEqual(response.filter(entry => entry.field === 'code'), [])
})

test('a weak failure overlap never reserves the success tab\'s alternative', () => {
    // Polymorphic success alternatives and no error alternative: the failure tab
    // shares `code` with SuccessV1, but the success tab matches it perfectly.
    const upstream = downgradeDocument({
        openapi: '3.1.0',
        info: {title: 'upstream', version: 'v1'},
        components: {schemas: {
            SuccessV1: {type: 'object', properties: {code: {type: 'integer'}, data: {type: 'object'}}},
            SuccessV2: {type: 'object', properties: {code: {type: 'integer'}, items: {type: 'array'}}},
            Envelope: {type: 'object', oneOf: [
                {$ref: '#/components/schemas/SuccessV1'},
                {$ref: '#/components/schemas/SuccessV2'},
            ]},
        }},
        paths: {'/v2/things': {get: {summary: 'List Things', responses: {'200': {description: 'ok',
            content: {'application/json': {schema: {$ref: '#/components/schemas/Envelope'}}}}}}}},
    })
    const fragment = {openapi: '3.0.1', info: {title: 'REST', version: 'v2'}, paths: {
        '/v2/things': {get: {summary: 'List Things', responses: {'200': {description: 'ok',
            content: {'application/json': {schema: {oneOf: [
                {'x-tab-label': 'success', type: 'object', properties: {
                    code: {type: 'integer'}, data: {type: 'object'},
                }},
                {'x-tab-label': 'failure', type: 'object', properties: {
                    code: {type: 'integer'}, message: {type: 'string'},
                }},
            ]}}}}}}},
    }}
    const result = run({upstream, fragments: new Map([['01-things-v2.json', fragment]])})
    const response = result.entries.filter(entry => entry.scope === 'response')
    // The success tab keeps SuccessV1: no retirement on `data`, no failure drift.
    assert.deepEqual(response.filter(entry => entry.change.kind === 'field-absent-upstream'), [])
    assert.deepEqual(response.filter(entry => entry.branch === 'failure'), [])
    assert.deepEqual(response.filter(entry => entry.field === 'data'), [])
    // SuccessV2's `items` is the only uncovered upstream field.
    assert.deepEqual(response.map(entry => [entry.category, entry.field, entry.change.kind]), [
        ['upstream-added-field', 'items', 'field-uncovered'],
    ])
})

test('an all-failure response keeps its own matched error alternative', () => {
    const upstream = downgradeDocument({
        openapi: '3.1.0',
        info: {title: 'upstream', version: 'v1'},
        components: {schemas: {
            ErrA: {type: 'object', properties: {code: {type: 'integer'}, message: {type: 'string'}}},
            ErrB: {type: 'object', properties: {code: {type: 'integer'}, detail: {type: 'string'}}},
            Envelope: {type: 'object', oneOf: [
                {$ref: '#/components/schemas/ErrA'},
                {$ref: '#/components/schemas/ErrB'},
            ]},
        }},
        paths: {'/v2/things': {post: {summary: 'Do Thing', responses: {'400': {description: 'bad',
            content: {'application/json': {schema: {$ref: '#/components/schemas/Envelope'}}}}}}}},
    })
    const fragment = {openapi: '3.0.1', info: {title: 'REST', version: 'v2'}, paths: {
        '/v2/things': {post: {summary: 'Do Thing', responses: {'400': {description: 'bad',
            content: {'application/json': {schema: {oneOf: [
                {'x-tab-label': 'failure-a', type: 'object', properties: {
                    code: {type: 'integer'}, message: {type: 'string'},
                }},
                {'x-tab-label': 'failure-b', type: 'object', properties: {
                    code: {type: 'integer'}, message: {type: 'string'},
                }},
            ]}}}}}}},
    }}
    const result = run({upstream, fragments: new Map([['01-things-v2.json', fragment]])})
    const response = result.entries.filter(entry => entry.scope === 'response')
    // Both tabs match ErrA; without non-failure tabs there is nothing to reserve
    // and the target tab must not be re-scored onto ErrB.
    assert.deepEqual(response.filter(entry => entry.change.kind === 'field-absent-upstream'), [])
    assert.deepEqual(response.filter(entry => entry.change.kind === 'schema'), [])
    assert.deepEqual(response.map(entry => [entry.category, entry.field, entry.change.kind]), [
        ['upstream-added-field', 'detail', 'field-uncovered'],
    ])
})

test('operation inventory: upstream-added needs a ledger decision, milvus-only fragments are out of scope, in-scope fragment-only ops need a decision', () => {
    const result = run()
    const operations = result.entries.filter(entry => entry.scope === 'operation')
    assert.deepEqual(operations.map(entry => [entry.category, entry.opKey, entry.ledgerStatus]), [
        ['fragment-only', 'delete /v2/projects/{projectId}/regions/{regionId}', 'pending'],
        ['upstream-added', 'post /v2/vectordb/jobs/import/get_progress', 'pending'],
    ])
    assert.deepEqual(result.summary, {'fragment-only': 1, 'unattributed': 1, 'upstream-added': 1, 'upstream-added-field': 1, 'upstream-modified': 3, 'zdoc-only': 1})

    const ledger = {schemaVersion: '1.0', entries: [{
        opKey: 'post /v2/vectordb/jobs/import/get_progress', source: SOURCE.id, firstSeenPin: SHA, firstSeenAt: '2026-10-28',
        classification: 'deferred', reason: 'await PM', owner: 'doc-team', decidedAt: '2026-10-28',
    }]}
    const classified = run({ledger})
    assert.equal(classified.entries.find(entry => entry.category === 'upstream-added').ledgerStatus, 'classified')
})

test('matched operations outside the source publication target are not pair-diffed', () => {
    // The zilliz lane must not adjudicate an operation only milvus publishes,
    // even when the cloud upstream happens to carry the same route: before the
    // gate the 2026-11-21 cloud refresh (PR #1405) mirrored cloud-only request
    // fields into the milvus-only get_progress alias route and erased its
    // hand-authored deprecated flag, on a route no zilliz page renders.
    const fragment = {openapi: '3.0.1', paths: {'/v2/vectordb/jobs/import/get_progress': {
        post: {summary: 'Get Import Progress', deprecated: true, 'x-include-target': ['milvus'],
            requestBody: {content: {'application/json': {schema: {type: 'object', properties: {
                jobId: {type: 'string'},
            }}}}},
            responses: {'200': {description: 'ok'}},
        }}},
    }
    const upstream = {openapi: '3.1.0', paths: {'/v2/vectordb/jobs/import/get_progress': {
        post: {summary: 'Get Import Progress',
            requestBody: {content: {'application/json': {schema: {type: 'object', properties: {
                jobId: {type: 'string'}, clusterId: {type: 'string'}, projectId: {type: 'string'}, regionId: {type: 'string'},
            }}}}},
            responses: {'200': {description: 'ok'}},
        }}},
    }
    const fragments = new Map([['11-import-operations-v2.json', fragment]])
    const zilliz = run({upstream, fragments})
    assert.deepEqual(zilliz.entries.map(entry => entry.id), [])

    // The milvus lane owns the route and still pairs it: the cloud-only fields
    // and the deprecation divergence stay visible to the lane that publishes it.
    const milvus = run({source: {...SOURCE, id: 'milvus-data-plane', publicationTarget: 'milvus'}, upstream, fragments})
    assert.deepEqual(milvus.entries.map(entry => [entry.category, entry.field, entry.change.kind]), [
        ['upstream-added-field', 'clusterId', 'field-uncovered'],
        ['upstream-added-field', 'projectId', 'field-uncovered'],
        ['upstream-added-field', 'regionId', 'field-uncovered'],
        ['upstream-modified', undefined, 'deprecated'],
    ])
})

test('non-branched bodies report field-level drift directly', () => {
    const fragment = {openapi: '3.0.1', paths: {'/v2/projects': {post: {
        summary: 'Create Project',
        requestBody: {content: {'application/json': {schema: {type: 'object', required: ['projectName'], properties: {
            projectName: {type: 'string', description: 'Name.'}, legacyFlag: {type: 'boolean'},
        }}}}},
        responses: {'200': {description: 'ok'}},
    }}}}
    const upstream = {openapi: '3.0.3', paths: {'/v2/projects': {post: {
        summary: 'Create Project',
        deprecated: true,
        requestBody: {content: {'application/json': {schema: {type: 'object', required: ['projectName', 'plan'], properties: {
            projectName: {type: 'string', maxLength: 50, description: 'Project name.'}, plan: {type: 'string'},
        }}}}},
        responses: {'200': {description: 'ok'}},
    }}}}
    const result = run({upstream, fragments: new Map([['21-project-operations-v2.json', fragment]])})
    assert.deepEqual(result.entries.map(entry => [entry.category, entry.scope, entry.field, entry.change.kind, entry.change.key]), [
        ['upstream-added-field', 'requestBody', 'plan', 'field-uncovered', undefined],
        ['upstream-modified', 'operation', undefined, 'deprecated', undefined],
        ['upstream-modified', 'requestBody', 'projectName', 'schema', 'mirror'],
        ['zdoc-only', 'requestBody', 'legacyFlag', 'field-absent-upstream', undefined],
    ])
    // the mirror carries the upstream subtree (maxLength + upstream description
    // ride along; the assembler merges the local prose back in)
    const mirror = result.entries.find(entry => entry.field === 'projectName')
    assert.deepEqual(mirror.change.after, {type: 'string', maxLength: 50, description: 'Project name.'})
})

test('output is deterministic, sorted, and entry ids are unique', () => {
    const first = JSON.stringify(run())
    const second = JSON.stringify(run())
    assert.equal(first, second)
    const idsSorted = run().entries.map(entry => entry.id)
    assert.deepEqual(idsSorted, [...idsSorted].sort())
    assert.equal(new Set(idsSorted).size, idsSorted.length)
})

test('duplicated parameter copies (x-base-url-target gating) get distinct entry ids', () => {
    const fragment = {openapi: '3.0.1', paths: {'/v2/x': {post: {summary: 'X', parameters: [
        {name: 'Authorization', in: 'header', required: true, description: 'token for clusters', 'x-base-url-target': ['cluster']},
        {name: 'Authorization', in: 'header', required: true, description: 'token for on-demand', 'x-base-url-target': ['on-demand-compute']},
    ], responses: {'200': {description: 'ok'}}}}}}
    const upstream = {openapi: '3.0.3', paths: {'/v2/x': {post: {summary: 'X', parameters: [
        {name: 'Authorization', in: 'header', required: true, description: 'token'},
    ], responses: {'200': {description: 'ok'}}}}}}
    const result = run({upstream, fragments: new Map([['21-project-operations-v2.json', fragment]])})
    assert.deepEqual(result.entries.map(entry => [entry.id, entry.copyIndex]), [
        ['upstream-modified|post /v2/x|21-project-operations-v2.json|parameter|||Authorization:header#0|description|', 0],
        ['upstream-modified|post /v2/x|21-project-operations-v2.json|parameter|||Authorization:header#1|description|', 1],
    ])

    // Both copies absent upstream: reported once, not once per copy.
    const noAuthUpstream = {openapi: '3.0.3', paths: {'/v2/x': {post: {summary: 'X', responses: {'200': {description: 'ok'}}}}}}
    const absent = run({upstream: noAuthUpstream, fragments: new Map([['21-project-operations-v2.json', fragment]])})
    assert.deepEqual(absent.entries.map(entry => entry.id), ['zdoc-only|post /v2/x|21-project-operations-v2.json|parameter|||Authorization:header|param-absent-upstream|'])
})

test('ruleset without a denylist fails closed', () => {
    assert.throws(() => run({ruleset: {}}), /REST_UPSTREAM_RULESET_INVALID/)
})

test('fragment-only is scoped to the source api surface; matched operations compare across surfaces', () => {
    const dataPlaneFragment = {openapi: '3.0.1', paths: {
        '/v2/vectordb/collections/list': {post: {summary: 'List Collections', responses: {'200': {description: 'ok'}}}},
        '/v2/vectordb/jobs/import/create': {post: {summary: 'Import Data (old)', responses: {'200': {description: 'ok'}}}},
    }}
    const controlPlaneFragment = {openapi: '3.0.1', paths: {
        '/v2/projects/{projectId}/regions/{regionId}': {delete: {summary: 'Remove Project Region', responses: {'200': {description: 'ok'}}}},
    }}
    const upstream = {openapi: '3.0.3', paths: {
        '/v2/vectordb/jobs/import/create': {post: {summary: 'Import Data', responses: {'200': {description: 'ok'}}}},
    }}
    const fragments = new Map([['05-collection-operations-v2.json', dataPlaneFragment], ['21-project-operations-v2.json', controlPlaneFragment]])
    const fragmentSurfaces = new Map([['05-collection-operations-v2.json', 'data-plane'], ['21-project-operations-v2.json', 'control-plane']])
    const result = run({upstream, fragments, fragmentSurfaces, source: {...SOURCE, apiSurface: 'control-plane'}})
    assert.deepEqual(result.entries.map(entry => [entry.category, entry.opKey]), [
        ['fragment-only', 'delete /v2/projects/{projectId}/regions/{regionId}'],
        ['upstream-modified', 'post /v2/vectordb/jobs/import/create'],
    ])
    assert.throws(
        () => run({upstream, fragments, fragmentSurfaces: new Map([['21-project-operations-v2.json', 'control-plane']]), source: {...SOURCE, apiSurface: 'control-plane'}}),
        /REST_UPSTREAM_FRAGMENT_SURFACE_UNKNOWN.*05-collection-operations-v2.json/,
    )
})

test('ids carry the fragment file and response status, so shared field names never collide', () => {
    const responses = (okText, badText) => ({
        '200': {description: 'ok', content: {'application/json': {schema: {type: 'object', properties: {message: {type: 'string', description: okText}}}}}},
        '400': {description: 'bad', content: {'application/json': {schema: {type: 'object', properties: {message: {type: 'string', description: badText}}}}}},
    })
    const fragment = {openapi: '3.0.1', paths: {'/x': {post: {summary: 'X', responses: responses('ok msg', 'bad msg')}}}}
    const upstream = {openapi: '3.0.3', paths: {'/x': {post: {summary: 'X', responses: responses('ok message', 'bad message')}}}}
    const result = run({upstream, fragments: new Map([['21-project-operations-v2.json', fragment], ['22-cluster-operations-v2.json', structuredClone(fragment)]])})
    const ids = result.entries.map(entry => entry.id)
    assert.equal(new Set(ids).size, ids.length)
    assert.deepEqual(ids, [
        'upstream-modified|post /x|21-project-operations-v2.json|response||200|message|description|',
        'upstream-modified|post /x|21-project-operations-v2.json|response||400|message|description|',
        'upstream-modified|post /x|22-cluster-operations-v2.json|response||200|message|description|',
        'upstream-modified|post /x|22-cluster-operations-v2.json|response||400|message|description|',
    ])
    assert.deepEqual(result.entries.map(entry => entry.responseStatus), ['200', '400', '200', '400'])
})

test('relaxing a requirement is flagged for R&D confirmation; tightening is adoptable as-is', () => {
    const body = required => ({content: {'application/json': {schema: {type: 'object', required, properties: {a: {type: 'string'}, b: {type: 'string'}}}}}})
    const fragment = {openapi: '3.0.1', paths: {'/x': {post: {summary: 'X', parameters: [{name: 'p', in: 'query', required: true}],
        requestBody: body(['a']), responses: {'200': {description: 'ok'}}}}}}
    const upstream = {openapi: '3.0.3', paths: {'/x': {post: {summary: 'X', parameters: [{name: 'p', in: 'query', required: false}],
        requestBody: body(['b']), responses: {'200': {description: 'ok'}}}}}}
    const result = run({upstream, fragments: new Map([['21-project-operations-v2.json', fragment]])})
    assert.deepEqual(result.entries.map(entry => [entry.field, entry.change.kind, entry.change.after, entry.requiresConfirmation]), [
        ['p:query', 'required', false, 'required-relaxation'],
        ['a', 'required', false, 'required-relaxation'],
        ['b', 'required', true, undefined],
    ])
})


test('structure-only mirrors keep fragment scalar constraints; nested required relaxations confirm-gate', () => {
    const upstream = treeUpstream()
    // structure change (new nested field) triggers a mirror on dbName...
    upstream.components.schemas.CollectionNameReq.properties.dbName = {type: 'object', properties: {id: {type: 'string'}}, required: ['id']}
    const fragment = treeFragment()
    // ...while the fragment carries an extrapolated maxLength and a nested
    // required member the upstream no longer lists
    fragment.paths['/v2/vectordb/collections/list'].post.requestBody.content['application/json'].schema.properties.dbName = {
        type: 'object', maxLength: 255, properties: {id: {type: 'string'}, legacy: {type: 'string'}}, required: ['id', 'legacy'],
    }
    const result = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', fragment]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
    const mirror = result.entries.find(entry => entry.field === 'dbName' && entry.change.kind === 'schema')
    assert.ok(mirror, 'expected a dbName mirror')
    // the preserve flag rides the entry so assembler AND applier merge with
    // the same mode (P1-2)
    assert.equal(mirror.preserveLocalScalarConstraints, true)
    // nested required relaxation is confirmation-gated (P1-3), and the
    // dropped content rides the same entry
    assert.equal(mirror.requiresConfirmation, 'required-relaxation')
    assert.deepEqual(mirror.droppedLocalFields, ['legacy', 'legacy'])
})

test('spec-file mirrors treat upstream silence on required as no opinion and keep the local array', () => {
    const fragment = importFragment()
    fragment.paths['/v2/vectordb/jobs/import/create'].post.requestBody.content['application/json'].schema.oneOf[2].properties.objectUrl = {
        type: 'object', properties: {url: {type: 'string'}}, required: ['url'],
    }
    const upstream = importUpstream()
    upstream.paths['/v2/vectordb/jobs/import/create'].post.requestBody.content['application/json'].schema.properties.objectUrl = {
        type: 'object', properties: {url: {type: 'string'}},
    }
    const result = run({upstream, fragments: new Map([['11-import-operations-v2.json', fragment]])})
    // The upstream DTO states no required array for objectUrl at all: that is
    // silence, not a relaxation. The fragment's array is preserved by the
    // mirror merge, so there is nothing for the refresh to propose.
    const mirror = result.entries.find(entry => entry.field === 'objectUrl' && entry.change.kind === 'schema'
        && entry.branch === 'External storage (Serving)')
    assert.equal(mirror, undefined)
})

test('spec-file mirrors still gate an explicit upstream required relaxation', () => {
    const fragment = importFragment()
    fragment.paths['/v2/vectordb/jobs/import/create'].post.requestBody.content['application/json'].schema.oneOf[2].properties.objectUrl = {
        type: 'object', properties: {url: {type: 'string'}}, required: ['url'],
    }
    const upstream = importUpstream()
    // required: [] is an explicit upstream statement that nothing is required.
    upstream.paths['/v2/vectordb/jobs/import/create'].post.requestBody.content['application/json'].schema.properties.objectUrl = {
        type: 'object', properties: {url: {type: 'string'}}, required: [],
    }
    const result = run({upstream, fragments: new Map([['11-import-operations-v2.json', fragment]])})
    const mirror = result.entries.find(entry => entry.field === 'objectUrl' && entry.change.kind === 'schema'
        && entry.branch === 'External storage (Serving)')
    assert.ok(mirror)
    assert.equal(mirror.requiresConfirmation, 'required-relaxation')
    assert.deepEqual(mirror.droppedLocalFields, ['url'])
})

test('a mirror triggered by a real shape change preserves upstream-silent required and constraints', () => {
    const fragment = importFragment()
    fragment.paths['/v2/vectordb/jobs/import/create'].post.requestBody.content['application/json'].schema.oneOf[2].properties.objectUrl = {
        type: 'object', properties: {url: {type: 'string', maxLength: 2048}, region: {type: 'string'}},
        required: ['url'],
    }
    const upstream = importUpstream()
    // The only real difference is the upstream's added property; required,
    // maxProperties, and any local-only enum/format stay local.
    upstream.paths['/v2/vectordb/jobs/import/create'].post.requestBody.content['application/json'].schema.properties.objectUrl = {
        type: 'object', properties: {url: {type: 'string'}, region: {type: 'string'}, prefix: {type: 'string'}},
    }
    const result = run({upstream, fragments: new Map([['11-import-operations-v2.json', fragment]])})
    const mirror = result.entries.find(entry => entry.field === 'objectUrl' && entry.change.kind === 'schema'
        && entry.branch === 'External storage (Serving)')
    assert.ok(mirror)
    // Silence on required/constraints is preserved by the merge, so the entry
    // carries the preserve flags and the deletion list does not retire them.
    assert.equal(mirror.requiresConfirmation, undefined)
    assert.equal(mirror.preserveLocalRequired, true)
    assert.equal(mirror.preserveLocalScalarConstraints, true)
    assert.deepEqual(mirror.droppedLocalFields, [])
})

// --- Source-tree structure-only mode (design §6) ----------------------------

const TREE_SOURCE = {id: 'milvus-data-plane', repository: 'milvus-io/milvus', apiSurface: 'data-plane', publicationTarget: 'milvus', artifact: {kind: 'source-tree'}}

function treeFragment() {
    return {
        openapi: '3.0.1',
        info: {title: 'REST', version: 'v2'},
        paths: {
            '/v2/vectordb/collections/list': {
                post: {
                    summary: 'List Collections',
                    description: 'Lists all collections.',
                    parameters: [{name: 'Authorization', in: 'header', required: true}],
                    requestBody: {content: {'application/json': {schema: {type: 'object', required: ['collectionName'], properties: {
                        dbName: {type: 'string', description: 'The name of the database.', maxLength: 255},
                        collectionName: {type: 'string'},
                        projection: {type: 'object'},
                    }}}}},
                    responses: {'200': {description: 'ok', content: {'application/json': {schema: {type: 'object', properties: {code: {type: 'integer'}}}}}}},
                },
            },
        },
    }
}

// What the Go extractor converts to: no prose, no parameters, no responses.
function treeUpstream() {
    return {
        openapi: '3.0.3',
        info: {title: 'REST upstream source-tree skeleton', version: '/v2/vectordb'},
        components: {schemas: {CollectionNameReq: {type: 'object', properties: {
            dbName: {type: 'string'},
            collectionName: {type: 'string'},
            projection: {type: 'object'},
        }, required: ['collectionName']}}},
        paths: {
            '/v2/vectordb/collections/list': {
                post: {
                    'x-milvus-handler': 'listCollections',
                    'x-milvus-request-struct': 'CollectionNameReq',
                    requestBody: {content: {'application/json': {schema: {$ref: '#/components/schemas/CollectionNameReq'}}}},
                },
            },
        },
    }
}

test('structure-only sources compare request bodies but skip prose, parameters, and responses', () => {
    const result = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream: treeUpstream(),
        fragments: new Map([['05-collection-operations-v2.json', treeFragment()]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
    const categories = new Set(result.entries.map(entry => entry.category))
    // Field-level truth still compares: fragment maxLength is zdoc-only design,
    // the upstream union covers every documented field, and required matches.
    assert.deepEqual(result.summary, {'zdoc-only': 1})
    assert.deepEqual(result.entries.map(entry => [entry.scope, entry.field, entry.change.kind]), [
        ['requestBody', 'dbName', 'constraint'],
    ])
    assert.ok(!categories.has('upstream-modified'))
})

test('structure-only sources still report operation presence, deprecation, shape, and required drift', () => {
    const upstream = treeUpstream()
    upstream.paths['/v2/vectordb/collections/list'].post.deprecated = true
    upstream.components.schemas.CollectionNameReq.required = ['dbName']
    upstream.components.schemas.CollectionNameReq.properties.projection = {type: 'array', items: {type: 'string'}}
    const result = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', treeFragment()]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
    // Structure-only mirrors fire on shape keys only (type/items/properties/
    // required): the extractor cannot speak to scalar constraints, so the
    // fragment-side maxLength stays and the zdoc-only lane reports it.
    const projection = result.entries.find(entry => entry.field === 'projection')
    assert.equal(projection.change.kind, 'schema')
    assert.deepEqual(projection.change.after, {type: 'array', items: {type: 'string'}})
    assert.deepEqual(result.entries.filter(entry => entry.change.kind !== 'schema').map(entry => [entry.category, entry.scope, entry.field ?? null, entry.change.kind, entry.change.after, entry.requiresConfirmation ?? null]), [
        ['upstream-modified', 'operation', null, 'deprecated', true, null],
        ['upstream-modified', 'requestBody', 'collectionName', 'required', false, 'required-relaxation'],
        ['upstream-modified', 'requestBody', 'dbName', 'required', true, null],
        ['zdoc-only', 'requestBody', 'dbName', 'constraint', null, null],
    ])
})

test('recursive upstream subtrees are flagged for human follow-up instead of failing the diff', () => {
    // The real milvus skeleton self-references FieldSchema (nested struct
    // fields) and SearchAggregationReq (sub-aggregations); no finite inlined
    // mirror value exists for either.
    const upstream = treeUpstream()
    upstream.components.schemas.SearchAggregationReq = {type: 'object', properties: {
        fields: {type: 'array', items: {type: 'string'}},
        subAggregation: {$ref: '#/components/schemas/SearchAggregationReq'},
    }}
    upstream.components.schemas.CollectionNameReq.properties.searchAggregation = {$ref: '#/components/schemas/SearchAggregationReq'}
    const fragment = treeFragment()
    fragment.paths['/v2/vectordb/collections/list'].post.requestBody.content['application/json'].schema.properties.searchAggregation = {
        type: 'object', properties: {fields: {type: 'array', items: {type: 'string'}}},
    }
    const result = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', fragment]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
    const mirror = result.entries.find(entry => entry.field === 'searchAggregation' && entry.change.kind === 'schema')
    assert.ok(mirror, 'expected a searchAggregation mirror entry')
    assert.equal(mirror.unresolvableSubtree, true)
    assert.equal(mirror.change.after, null)
    // the flag is conditional: unaffected entries carry no residue
    assert.ok(result.entries.filter(entry => entry.field !== 'searchAggregation').every(entry => entry.unresolvableSubtree === undefined))

    // a recursive ADDED field is flagged the same way and carries no subtree
    upstream.components.schemas.CollectionNameReq.properties.nestedAggregation = {$ref: '#/components/schemas/SearchAggregationReq'}
    const added = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', fragment]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    }).entries.find(entry => entry.field === 'nestedAggregation' && entry.change.kind === 'field-uncovered')
    assert.ok(added, 'expected a nestedAggregation added-field entry')
    assert.equal(added.unresolvableSubtree, true)
    assert.equal(added.change.after, null)
})

// The comparison-only resolver must not re-fire on recursive shapes that are
// structurally equal: a fragment may model the recursion through its own
// component name, wrap it in the one-member combinator used to attach prose,
// and list required members in prose order while the extractor sorts them.
test('structurally equal recursive subtrees emit no mirror entry', () => {
    const upstream = treeUpstream()
    upstream.components.schemas.SearchAggregationReq = {type: 'object', properties: {
        fields: {type: 'array', items: {type: 'string'}},
        subAggregation: {$ref: '#/components/schemas/SearchAggregationReq'},
    }, required: ['fields', 'subAggregation']}
    upstream.components.schemas.CollectionNameReq.properties.searchAggregation = {$ref: '#/components/schemas/SearchAggregationReq'}

    const fragment = treeFragment()
    fragment.components = {schemas: {FragmentAggregation: {type: 'object', properties: {
        fields: {type: 'array', items: {type: 'string'}},
        subAggregation: {$ref: '#/components/schemas/FragmentAggregation'},
    }, required: ['subAggregation', 'fields']}}}
    fragment.paths['/v2/vectordb/collections/list'].post.requestBody.content['application/json'].schema.properties.searchAggregation = {
        description: 'Aggregation.',
        oneOf: [{$ref: '#/components/schemas/FragmentAggregation'}],
    }

    const result = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', fragment]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
    assert.equal(result.entries.filter(entry => entry.field === 'searchAggregation').length, 0)
    assert.deepEqual(result.summary, {'zdoc-only': 1})
})

test('opaque pass-through maps stay local-authority inside recursive subtrees', () => {
    const upstream = treeUpstream()
    upstream.components.schemas.SearchAggregationReq = {type: 'object', properties: {
        fields: {type: 'array', items: {type: 'string'}},
        params: {type: 'object', 'x-milvus-opaque': true},
        subAggregation: {$ref: '#/components/schemas/SearchAggregationReq'},
    }}
    upstream.components.schemas.CollectionNameReq.properties.searchAggregation = {$ref: '#/components/schemas/SearchAggregationReq'}

    const fragment = treeFragment()
    fragment.components = {schemas: {FragmentAggregation: {type: 'object', properties: {
        fields: {type: 'array', items: {type: 'string'}},
        params: {type: 'object', properties: {enableDynamicField: {type: 'boolean'}}},
        subAggregation: {$ref: '#/components/schemas/FragmentAggregation'},
    }}}}
    fragment.paths['/v2/vectordb/collections/list'].post.requestBody.content['application/json'].schema.properties.searchAggregation = {$ref: '#/components/schemas/FragmentAggregation'}

    const result = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', fragment]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
    assert.equal(result.entries.filter(entry => entry.field === 'searchAggregation').length, 0)
})

test('required arrays compare as membership sets, never by order', () => {
    const upstream = treeUpstream()
    upstream.components.schemas.CollectionNameReq.properties.filter = {
        type: 'object', properties: {a: {type: 'string'}, b: {type: 'string'}}, required: ['a', 'b'],
    }
    const fragment = treeFragment()
    fragment.paths['/v2/vectordb/collections/list'].post.requestBody.content['application/json'].schema.properties.filter = {
        type: 'object', properties: {a: {type: 'string'}, b: {type: 'string'}}, required: ['b', 'a'],
    }
    const result = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', fragment]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
    assert.equal(result.entries.filter(entry => entry.field === 'filter').length, 0)
})

test('a real difference below a matching recursion head stays human review', () => {
    // Matching first levels are not enough: the fragment resolves the second
    // level through a different component that carries an extra property, so
    // the comparison must keep descending and flag the entry (null value; the
    // recursive shape is still not auto-mirrorable).
    const upstream = treeUpstream()
    upstream.components.schemas.Outer = {type: 'object', properties: {
        kind: {type: 'string'},
        child: {$ref: '#/components/schemas/Outer'},
    }}
    upstream.components.schemas.CollectionNameReq.properties.nested = {$ref: '#/components/schemas/Outer'}

    const fragment = treeFragment()
    fragment.components = {schemas: {
        FragOuter: {type: 'object', properties: {kind: {type: 'string'}, child: {$ref: '#/components/schemas/FragInner'}}},
        FragInner: {type: 'object', properties: {kind: {type: 'string'}, extra: {type: 'string'}, child: {$ref: '#/components/schemas/FragInner'}}},
    }}
    fragment.paths['/v2/vectordb/collections/list'].post.requestBody.content['application/json'].schema.properties.nested = {$ref: '#/components/schemas/FragOuter'}

    const result = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', fragment]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
    const mirror = result.entries.find(entry => entry.field === 'nested' && entry.change.kind === 'schema')
    assert.ok(mirror, 'expected the nested difference to stay a human-review entry')
    assert.equal(mirror.unresolvableSubtree, true)
    assert.equal(mirror.change.after, null)
})

test('branched bodies compare recursive properties per branch', () => {
    const upstream = treeUpstream()
    upstream.components.schemas.Agg = {type: 'object', properties: {
        fields: {type: 'array', items: {type: 'string'}},
        child: {$ref: '#/components/schemas/Agg'},
    }}
    upstream.paths['/v2/vectordb/collections/list'].post.requestBody.content['application/json'].schema = {oneOf: [
        {'x-tab-label': 'a', type: 'object', properties: {
            dbName: {type: 'string'}, collectionName: {type: 'string'},
            searchAggregation: {$ref: '#/components/schemas/Agg'},
        }},
        {'x-tab-label': 'b', type: 'object', properties: {
            collectionName: {type: 'string'},
            searchAggregation: {$ref: '#/components/schemas/Agg'},
        }},
    ]}

    const fragment = treeFragment()
    fragment.components = {schemas: {FragAgg: {type: 'object', properties: {
        fields: {type: 'array', items: {type: 'string'}},
        child: {$ref: '#/components/schemas/FragAgg'},
    }}}}
    fragment.paths['/v2/vectordb/collections/list'].post.requestBody.content['application/json'].schema = {oneOf: [
        {'x-tab-label': 'a', type: 'object', properties: {
            dbName: {type: 'string'}, collectionName: {type: 'string'},
            searchAggregation: {$ref: '#/components/schemas/FragAgg'},
        }},
        {'x-tab-label': 'b', type: 'object', properties: {
            collectionName: {type: 'string'},
            searchAggregation: {$ref: '#/components/schemas/FragAgg'},
        }},
    ]}

    const result = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', fragment]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
    assert.equal(result.entries.filter(entry => entry.field === 'searchAggregation').length, 0)
})

test('opaque pass-through maps are local-authority: hand-authored params are never retired', () => {
    // The real retirement that must never happen again: the skeleton sees
    // `params map[string]interface{}` as a bare object, while the fragment
    // documents the pass-through parameters (enableDynamicField arrives in
    // the params map and is forwarded to gRPC; max_length rides elementType-
    // Params). The mirror must keep the fragment content and stay silent.
    const upstream = treeUpstream()
    upstream.components.schemas.CollectionNameReq.properties.params = {type: 'object', 'x-milvus-opaque': true}
    const fragment = treeFragment()
    fragment.paths['/v2/vectordb/collections/list'].post.requestBody.content['application/json'].schema.properties.params = {
        type: 'object', description: 'Extra parameters.',
        properties: {enableDynamicField: {type: 'boolean', description: 'Whether to enable dynamic field.'}},
    }
    const result = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', fragment]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
    assert.deepEqual(result.entries.filter(entry => entry.field === 'params'), [])
    // a genuinely new sibling field next to the blind spot still mirrors,
    // and its value keeps the local content below the blind spot while
    // stripping the tooling marker
    upstream.components.schemas.CollectionNameReq.properties.extraParams = {type: 'object', 'x-milvus-opaque': true}
    upstream.components.schemas.CollectionNameReq.properties.partitionNames = {type: 'array', items: {type: 'string'}}
    const withDrift = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', fragment]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
    const addedPlain = withDrift.entries.find(entry => entry.field === 'partitionNames' && entry.change.kind === 'field-uncovered')
    assert.ok(addedPlain, 'expected the plain added field')
    assert.deepEqual(addedPlain.change.after, {type: 'array', items: {type: 'string'}})
    const addedOpaque = withDrift.entries.find(entry => entry.field === 'extraParams' && entry.change.kind === 'field-uncovered')
    assert.ok(addedOpaque, 'expected the opaque added field')
    assert.deepEqual(addedOpaque.change.after, {type: 'object'})
    assert.equal(addedOpaque.change.after['x-milvus-opaque'], undefined)
    // a mirror whose subtree holds a blind spot carries the fragment content
    // below the boundary and no marker: the struct gains a VISIBLE field the
    // extractor can see, while the map field inside stays fragment-authored
    upstream.components.schemas.CollectionNameReq.properties.params = {type: 'object', properties: {
        allowInsertNonBM25: {type: 'boolean'},
        extra: {type: 'object', 'x-milvus-opaque': true},
    }}
    fragment.paths['/v2/vectordb/collections/list'].post.requestBody.content['application/json'].schema.properties.params = {
        type: 'object', description: 'Extra parameters.',
        properties: {
            allowInsertNonBM25: {type: 'boolean', description: 'Whether to allow it.'},
            extra: {type: 'object', properties: {enableDynamicField: {type: 'boolean', description: 'Whether to enable dynamic field.'}}},
        },
    }
    upstream.components.schemas.CollectionNameReq.properties.params.properties.newVisibleField = {type: 'string'}
    const mirrorEntry = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', fragment]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    }).entries.find(entry => entry.field === 'params' && entry.change.kind === 'schema')
    assert.ok(mirrorEntry, 'expected a params mirror for the visible-field addition')
    // the after value carries upstream structure; doc-owned prose at VISIBLE
    // nodes is merged back at assemble time — but the fragment content below
    // the opaque boundary rides the value whole (descriptions included)
    assert.deepEqual(mirrorEntry.change.after, {
        type: 'object',
        properties: {
            allowInsertNonBM25: {type: 'boolean'},
            newVisibleField: {type: 'string'},
            extra: {type: 'object', properties: {enableDynamicField: {type: 'boolean', description: 'Whether to enable dynamic field.'}}},
        },
    })
    assert.deepEqual(mirrorEntry.droppedLocalFields, [])
})

test('unattributed fields work for structure-only branched bodies', () => {
    const fragment = treeFragment()
    fragment.paths['/v2/vectordb/collections/list'].post.requestBody.content['application/json'].schema = {oneOf: [
        {'x-tab-label': 'quick', type: 'object', required: ['collectionName'], properties: {collectionName: {type: 'string'}}},
        {'x-tab-label': 'custom', type: 'object', properties: {dbName: {type: 'string'}}},
    ]}
    const result = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream: treeUpstream(),
        fragments: new Map([['05-collection-operations-v2.json', fragment]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
    // Branch-level upstream-only fields stay silent; the union-level gap is
    // one `unattributed` ledger candidate (requestBody scope).
    assert.deepEqual(result.entries.map(entry => [entry.category, entry.branch ?? null, entry.field ?? null, entry.change.kind]), [
        ['unattributed', null, 'projection', 'field-uncovered'],
    ])
})

test('cross-fragment component references resolve through the shared view; API-truth conflicts fail closed', () => {
    const donor = {
        openapi: '3.0.1',
        components: {schemas: {Commons: {type: 'object', properties: {dbName: {type: 'string', description: 'Database name.'}}}}},
        paths: {},
    }
    const borrower = {
        openapi: '3.0.1',
        paths: {'/v2/vectordb/collections/drop': {post: {
            requestBody: {content: {'application/json': {schema: {$ref: '#/components/schemas/Commons'}}}},
            responses: {},
        }}},
    }
    const upstream = {
        openapi: '3.0.3',
        components: {schemas: {Commons: {type: 'object', properties: {dbName: {type: 'string'}}}}},
        paths: {'/v2/vectordb/collections/drop': {post: {
            requestBody: {content: {'application/json': {schema: {$ref: '#/components/schemas/Commons'}}}},
        }}},
    }
    const resolved = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', donor], ['07-index-operations-v2.json', borrower]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
    // The shared view resolves the borrower's dangling ref: dbName matches, no drift.
    assert.deepEqual(resolved.entries, [])

    const conflicting = structuredClone(donor)
    conflicting.components.schemas.Commons.properties.dbName = {type: 'integer'}
    assert.throws(() => diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', donor], ['08-partition-operations-v2.json', conflicting], ['07-index-operations-v2.json', borrower]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    }), /REST_UPSTREAM_SHARED_SCHEMA_CONFLICT/)
})

test('doc-design-only component variants are interchangeable donors', () => {
    const plain = {
        openapi: '3.0.1',
        components: {schemas: {EmptyResponse: {type: 'object', properties: {code: {type: 'integer'}, message: {type: 'string'}}}}},
        paths: {},
    }
    const labelled = structuredClone(plain)
    labelled.components.schemas.EmptyResponse['x-tab-label'] = 'success'
    labelled.components.schemas.EmptyResponse.properties.code.description = '响应代码。'
    const upstream = {
        openapi: '3.0.3',
        components: {schemas: {EmptyResponse: {type: 'object', properties: {code: {type: 'integer'}, message: {type: 'string'}}}}},
        paths: {'/v2/vectordb/collections/truncate': {post: {
            requestBody: {content: {'application/json': {schema: {$ref: '#/components/schemas/EmptyResponse'}}}},
        }}},
    }
    const consumer = structuredClone(plain)
    consumer.paths = {'/v2/vectordb/collections/truncate': {post: {
        requestBody: {content: {'application/json': {schema: {$ref: '#/components/schemas/EmptyResponse'}}}},
        responses: {},
    }}}
    const result = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', labelled], ['37-file-resource-operations-v2.json', consumer]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
    assert.deepEqual(result.entries, [])
})

// Design §6.3: data-plane sources can derive lifecycle suggestions when a
// managed track is supplied; without one the output stays byte-identical.
const TRACK = '3.0.x'

function lifecycleFragment(overrides = {}) {
    return {
        openapi: '3.0.1',
        info: {title: 'REST', version: 'v2'},
        paths: {
            '/v2/vectordb/collections/describe': {
                post: {
                    summary: 'Describe Collection',
                    'x-added-at': '2.6.x', 'x-last-modified': '2.6.x', 'x-deprecated-since': null,
                    requestBody: {content: {'application/json': {schema: {type: 'object', properties: {
                        collectionName: {type: 'string', maxLength: 256, 'x-added-at': '2.6.x', 'x-last-modified': '2.6.x', 'x-deprecated-since': null},
                    }}}}},
                    responses: {'200': {description: 'ok'}},
                },
            },
            '/v2/vectordb/collections/rename': {
                post: {
                    summary: 'Rename Collection',
                    'x-added-at': '2.6.x', 'x-last-modified': '2.6.x', 'x-deprecated-since': null,
                    ...(overrides && overrides.renameOperation),
                    requestBody: {content: {'application/json': {schema: {type: 'object', required: ['collectionName', 'newCollectionName'], properties: {
                        collectionName: {type: 'string'},
                        newCollectionName: {type: 'string'},
                    }}}}},
                    responses: {'200': {description: 'ok'}},
                },
            },
        },
    }
}

function lifecycleUpstream() {
    return {
        openapi: '3.0.3',
        info: {title: 'REST upstream source-tree skeleton', version: '/v2/vectordb'},
        paths: {
            '/v2/vectordb/collections/describe': {
                post: {
                    requestBody: {content: {'application/json': {schema: {type: 'object', properties: {
                        collectionName: {type: 'string', maxLength: 128},
                        dbName: {type: 'string'},
                    }}}}},
                    responses: {'200': {description: 'ok'}},
                },
            },
            '/v2/vectordb/collections/rename': {
                post: {
                    deprecated: true,
                    requestBody: {content: {'application/json': {schema: {type: 'object', required: ['collectionName'], properties: {
                        collectionName: {type: 'string'},
                        newCollectionName: {type: 'string'},
                    }}}}},
                    responses: {'200': {description: 'ok'}},
                },
            },
            '/v2/vectordb/collections/compact': {
                post: {
                    requestBody: {content: {'application/json': {schema: {type: 'object', properties: {collectionName: {type: 'string'}}}}}},
                    responses: {'200': {description: 'ok'}},
                },
            },
        },
    }
}

function lifecycleRun({fragmentOverride = null, ...rest} = {}) {
    return diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream: lifecycleUpstream(),
        fragments: new Map([['05-collection-operations-v2.json', lifecycleFragment(fragmentOverride)]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
        ...rest,
    })
}

test('lifecycle suggestions attach to contract drift on data-plane sources when a track is supplied', () => {
    const result = lifecycleRun({lifecycleTrack: TRACK})
    const byKind = new Map(result.entries.map(entry => [entry.id, entry]))
    const constraint = byKind.get('upstream-modified|post /v2/vectordb/collections/describe|05-collection-operations-v2.json|requestBody|||collectionName|constraint|maxLength')
    assert.deepEqual(constraint.lifecycle, {'x-last-modified': TRACK})
    const addedField = byKind.get('upstream-added-field|post /v2/vectordb/collections/describe|05-collection-operations-v2.json|requestBody|||dbName|field-uncovered|')
    assert.deepEqual(addedField.lifecycle, {'x-added-at': TRACK, 'x-last-modified': TRACK, 'x-deprecated-since': null})
    const deprecation = byKind.get('upstream-modified|post /v2/vectordb/collections/rename|05-collection-operations-v2.json|operation||||deprecated|')
    assert.deepEqual(deprecation.lifecycle, {'x-last-modified': TRACK, 'x-deprecated-since': TRACK})
    const relaxation = byKind.get('upstream-modified|post /v2/vectordb/collections/rename|05-collection-operations-v2.json|requestBody|||newCollectionName|required|')
    assert.deepEqual(relaxation.lifecycle, {'x-last-modified': TRACK})
    assert.ok(relaxation.requiresConfirmation === 'required-relaxation')
    const addedOp = byKind.get('upstream-added|post /v2/vectordb/collections/compact||operation||||operation-absent-in-fragments|')
    assert.deepEqual(addedOp.lifecycle, {'x-added-at': TRACK, 'x-last-modified': TRACK, 'x-deprecated-since': null})
    // structure-only sources skip prose entirely: no summary entry, hence nothing to suggest for
    const summary = byKind.get('upstream-modified|post /v2/vectordb/collections/describe|05-collection-operations-v2.json|operation||||summary|')
    assert.ok(!summary)
    // entry ids are untouched by the suggestion
    assert.ok(!constraint.id.includes('lifecycle'))
})

test('without a lifecycle track the diff output is byte-identical to the pre-lifecycle behavior', () => {
    const without = lifecycleRun()
    for (const entry of without.entries) assert.ok(!('lifecycle' in entry), entry.id)
    // and the id set matches the tracked run exactly: suggestions never change identity
    const withTrack = lifecycleRun({lifecycleTrack: TRACK})
    assert.deepEqual(
        withTrack.entries.map(entry => entry.id).sort(),
        without.entries.map(entry => entry.id).sort(),
    )
})

test('lifecycle suggestions fail closed when the fragment side is already on a newer track', () => {
    assert.throws(
        () => lifecycleRun({lifecycleTrack: TRACK, fragmentOverride: {renameOperation: {'x-added-at': '3.1.x'}}}),
        /REST_UPSTREAM_LIFECYCLE_ORDER/,
    )
})

test('a deprecation suggestion below the recorded x-deprecated-since would rewrite history and fails closed', () => {
    // fragment already records deprecation at 3.2.x; a 3.0.x flip suggestion
    // must not move that marker backwards (§1.10: FIRST deprecated track).
    assert.throws(
        () => lifecycleRun({lifecycleTrack: TRACK, fragmentOverride: {renameOperation: {'x-deprecated-since': '3.2.x'}}}),
        /would move the fragment deprecation marker 3.2.x backwards/,
    )
})

test('lifecycle tracks reject control-plane sources and malformed values', () => {
    assert.throws(() => lifecycleRun({lifecycleTrack: '3.0'}), /REST_UPSTREAM_LIFECYCLE_TRACK_INVALID/)
    assert.throws(
        () => lifecycleRun({lifecycleTrack: TRACK, source: SOURCE}),
        /REST_UPSTREAM_LIFECYCLE_TRACK_REJECTED/,
    )
})

test('upstream Go comments are harvested onto entries and never ride change.after', () => {
    const upstream = treeUpstream()
    upstream.components.schemas.CollectionNameReq.properties.dbName['x-upstream-comment'] = 'DbName selects the database scope.'
    upstream.components.schemas.CollectionNameReq.properties.newField = {type: 'string', 'x-upstream-comment': 'NewField toggles the fast path.'}
    // Validation literals ride the operation's bare $ref request-schema node
    // — pre-resolution, exactly where the extractor attaches them.
    upstream.paths['/v2/vectordb/collections/list'].post.requestBody.content['application/json'].schema['x-upstream-validation'] = [
        'toProto: collectionName is required',
        'toProto: projection must be an object',
    ]
    const result = diffSpecifications({
        source: TREE_SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', treeFragment()]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
    const added = result.entries.find(entry => entry.field === 'newField')
    assert.ok(added, 'the uncovered field is reported')
    assert.deepEqual(added.upstreamComments, {'': 'NewField toggles the fast path.'})
    assert.equal(JSON.stringify(added.change.after).includes('x-upstream-comment'), false)
    // The existing dbName mirror carries its harvested comment keyed by root path
    const mirror = result.entries.find(entry => entry.field === 'dbName')
    assert.equal(JSON.stringify(mirror.change.after).includes('x-upstream-comment'), false)
    // Entries without comments carry no upstreamComments key at all (byte-stable output)
    const uncommented = result.entries.filter(entry => !('upstreamComments' in entry))
    assert.ok(uncommented.length > 0, 'some entries carry no comment key at all')
    // Validation literals are entry-level: every entry of the operation sees
    // the same verbatim lines, and no marker survives into any value.
    for (const entry of result.entries) {
        assert.deepEqual(entry.upstreamValidation, ['toProto: collectionName is required', 'toProto: projection must be an object'])
        assert.equal(JSON.stringify(entry.change.after).includes('x-upstream-validation'), false)
    }
})

test('a spec-file upstream with no validation marker keeps diff output byte-stable', () => {
    const upstream = treeUpstream()
    delete upstream.paths['/v2/vectordb/collections/list'].post['x-milvus-handler']
    delete upstream.paths['/v2/vectordb/collections/list'].post['x-milvus-request-struct']
    const result = diffSpecifications({
        source: SOURCE,
        upstreamPin: SHA,
        upstream,
        fragments: new Map([['05-collection-operations-v2.json', treeFragment()]]),
        ledger: EMPTY_LEDGER,
        ruleset: RULESET,
    })
    for (const entry of result.entries) assert.equal('upstreamValidation' in entry, false)
})

test('a fresh response-scope spec-divergence fact annotates the drift and pins the status', () => {
    const fragment = {openapi: '3.0.1', info: {title: 'REST', version: 'v2'}, paths: {
        '/v2/jobs/{id}/cancel': {post: {summary: 'Cancel', responses: {
            201: {description: 'created', content: {'application/json': {schema: {type: 'object', properties: {code: {type: 'integer'}}}}}},
        }}},
    }}
    const upstream = downgradeDocument({openapi: '3.1.0', info: {title: 'upstream', version: 'v1'}, paths: {
        '/v2/jobs/{id}/cancel': {post: {summary: 'Cancel', responses: {
            200: {description: 'ok', content: {'application/json': {schema: {type: 'object', properties: {code: {type: 'integer'}}}}}},
        }}},
    }})
    const fact = extra => ({schemaVersion: 1, adjudications: [{
        source: SOURCE.id, opKey: 'post /v2/jobs/{id}/cancel', scope: 'response', responseStatus: '201', fieldPath: '201',
        decision: 'spec-divergence', facts: ['HttpStatus.CREATED'],
        evidence: {upstreamIssue: 'https://github.com/zilliztech/zilliz-cloud/issues/1'},
        decidedAt: '2026-12-06', decidedBy: 'code-verification', ...extra,
    }]})
    const run = adjudications => diffSpecifications({source: SOURCE, upstreamPin: SHA, upstream,
        fragments: new Map([['01-jobs-v2.json', fragment]]), ledger: EMPTY_LEDGER, ruleset: RULESET, adjudications})

    const diff = run(fact())
    const entry = diff.entries.find(candidate => candidate.change.kind === 'response-absent-upstream')
    assert.ok(entry, 'the 201 status is local-only and must be reported')
    assert.equal(entry.specDivergences.length, 1)
    assert.equal(entry.specDivergences[0].upstreamIssue, 'https://github.com/zilliztech/zilliz-cloud/issues/1')
    assert.equal(diff.specDivergences, 1)

    // The same fact on 200 must not settle the 201 drift.
    const wrong = run(fact({responseStatus: '200', fieldPath: '200'}))
    assert.equal(wrong.entries.find(candidate => candidate.change.kind === 'response-absent-upstream').specDivergences, undefined)
    assert.equal(wrong.specDivergences, undefined)
})

test('branch-level x-include-target keeps the other publication\'s branch fields out of this lane', () => {
    const fragment = {openapi: '3.0.1', info: {title: 'REST', version: 'v2'}, paths: {
        '/v2/things': {post: {summary: 'Create Thing', requestBody: {content: {'application/json': {schema: {oneOf: [
            {'x-tab-label': 'Cloud', 'x-include-target': ['zilliz'], type: 'object', properties: {alpha: {type: 'string'}}},
            {'x-tab-label': 'Milvus', 'x-include-target': ['milvus'], type: 'object', properties: {beta: {type: 'string'}}},
        ]}}}}, responses: {200: {description: 'ok'}}}},
    }}
    const upstream = downgradeDocument({openapi: '3.1.0', info: {title: 'upstream', version: 'v1'}, paths: {
        '/v2/things': {post: {summary: 'Create Thing', requestBody: {content: {'application/json': {schema: {
            type: 'object', properties: {alpha: {type: 'string'}, gamma: {type: 'string'}},
        }}}}, responses: {200: {description: 'ok'}}}},
    }})
    const diff = diffSpecifications({source: SOURCE, upstreamPin: SHA, upstream,
        fragments: new Map([['01-things-v2.json', fragment]]), ledger: EMPTY_LEDGER, ruleset: RULESET})
    const fields = diff.entries.map(entry => `${entry.category}:${entry.field}`)
    assert.ok(!fields.includes('zdoc-only:beta'), 'the milvus-only branch must not surface as zdoc-only drift for zilliz')
    assert.ok(fields.includes('unattributed:gamma'), 'an upstream-only field no published branch covers stays a placement/ledger decision')
    assert.ok(!fields.includes('upstream-added-field:alpha'), 'the zilliz branch covers alpha')
})

test('a ledger-external operation tags its field-level drift for the reconciliation lane', () => {
    const fragment = {openapi: '3.0.1', info: {title: 'REST', version: 'v2'}, paths: {
        '/v2/groups': {get: {summary: 'List Groups', responses: {200: {description: 'ok', content: {'application/json': {schema: {oneOf: [
            {'x-tab-label': 'success', type: 'object', required: ['count'], properties: {count: {type: 'integer'}, groups: {type: 'array', items: {type: 'object'}}}},
            {'x-tab-label': 'failure', type: 'object', properties: {code: {type: 'integer'}, message: {type: 'string'}}},
        ]}}}}}}},
    }}
    const upstream = downgradeDocument({openapi: '3.1.0', info: {title: 'upstream', version: 'v1'}, paths: {
        '/v2/groups': {get: {summary: 'List SCIM Groups', responses: {200: {description: 'ok', content: {'application/json': {schema: {
            type: 'object', properties: {code: {type: 'integer'}, data: {type: 'object', properties: {count: {type: 'integer'}, groups: {type: 'array'}}}},
        }}}}}}},
    }})
    const ledger = {schemaVersion: '1.0', entries: [{source: SOURCE.id, opKey: 'get /v2/groups', classification: 'external', decidedAt: '2026-10-28'}]}
    const diff = diffSpecifications({source: SOURCE, upstreamPin: SHA, upstream,
        fragments: new Map([['01-acl-v2.json', fragment]]), ledger, ruleset: RULESET})
    const fieldEntries = diff.entries.filter(entry => entry.scope !== 'operation')
    assert.ok(fieldEntries.length > 0)
    assert.ok(fieldEntries.every(entry => entry.ledgerClassification === 'external'))
})
