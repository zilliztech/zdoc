'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {loadPages} = require('../terraformFragments')
const {loadProjection} = require('./verifyTerraformSkeleton')
const {reconcileTerraformFragments} = require('./terraformFragmentReconcile')

function schemaType(attr) {
    if (attr.elementType == null) return attr.type
    const inner = typeof attr.elementType === 'string' ? attr.elementType : schemaType(attr.elementType)
    return [attr.type, inner]
}

function schemaAttribute(attr) {
    const out = {
        required: attr.required === true,
        optional: attr.optional === true,
        computed: attr.computed === true,
        sensitive: attr.sensitive === true,
        deprecated: attr.deprecated === true,
        description: attr.description || '',
    }
    if (attr.nesting) {
        out.nested_type = {
            nesting_mode: attr.nesting,
            attributes: Object.fromEntries((attr.attributes || []).map(item => [item.name, schemaAttribute(item)])),
        }
        if (attr.blocks) out.nested_type.block_types = schemaBlocks(attr.blocks)
    } else {
        out.type = schemaType(attr)
    }
    return out
}

function schemaBlocks(blocks) {
    return Object.fromEntries((blocks || []).map(block => [block.name, {
        nesting_mode: block.nesting,
        min_items: block.required ? 1 : 0,
        deprecated: block.deprecated === true,
        block: {
            attributes: Object.fromEntries((block.attributes || []).map(item => [item.name, schemaAttribute(item)])),
            ...(block.blocks ? {block_types: schemaBlocks(block.blocks)} : {}),
        },
    }]))
}

function entityBlock(entity) {
    return {
        attributes: Object.fromEntries((entity.attributes || []).map(item => [item.name, schemaAttribute(item)])),
        ...(entity.blocks ? {block_types: schemaBlocks(entity.blocks)} : {}),
    }
}

function schemaFromSkeleton(skeleton) {
    return {
        format_version: '1.0',
        provider_schemas: {
            'registry.terraform.io/zilliztech/zillizcloud': {
                provider: {version: 0, block: entityBlock(skeleton.provider)},
                resource_schemas: Object.fromEntries(Object.entries(skeleton.resources).map(([name, entity]) => [name, {version: 0, block: entityBlock(entity)}])),
                data_source_schemas: Object.fromEntries(Object.entries(skeleton.dataSources).map(([name, entity]) => [name, {version: 0, block: entityBlock(entity)}])),
            },
        },
    }
}

function tempDir(prefix) {
    return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function writeJson(file, value) {
    fs.mkdirSync(path.dirname(file), {recursive: true})
    fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
}

function makeSchema({resources = ['zillizcloud_cluster'], dataSources = ['zillizcloud_cluster'], nameRequired = true} = {}) {
    const resource_schemas = {}
    for (const name of resources) {
        resource_schemas[name] = {
            version: 0,
            block: {
                attributes: {
                    id: {type: 'string', computed: true, description: 'Resource ID'},
                    name: {type: 'string', required: nameRequired, optional: !nameRequired, description: 'The name of the cluster.'},
                },
            },
        }
    }
    const data_source_schemas = {}
    for (const name of dataSources) {
        data_source_schemas[name] = {
            version: 0,
            block: {
                attributes: {
                    id: {type: 'string', computed: true, description: 'Resource ID'},
                    name: {type: 'string', computed: true, description: 'The name of the cluster.'},
                },
            },
        }
    }
    return {
        format_version: '1.0',
        provider_schemas: {
            'registry.terraform.io/zilliztech/zillizcloud': {
                provider: {version: 0, block: {attributes: {api_key: {type: 'string', optional: true, sensitive: true, description: 'Zilliz Cloud API Key'}}}},
                resource_schemas,
                data_source_schemas,
            },
        },
    }
}

function pageFrom(kind, name, entry, order, extras = {}) {
    return {
        schemaVersion: '1.0',
        kind,
        name,
        title: kind === 'provider' ? 'zillizcloud Provider' : kind === 'resource' ? `${name} (Resource)` : `${name} (Data Source)`,
        slug: kind === 'provider' ? '/terraform' : `/terraform/${kind === 'resource' ? 'resources' : 'data-sources'}/${name}`,
        file: kind === 'provider' ? 'index.md' : `${kind === 'resource' ? 'resources' : 'data-sources'}/${name}.md`,
        order,
        summary: extras.summary || `${name} summary`,
        lifecycle: {beta: false, addedSince: false},
        nextChannel: 'include',
        attributes: entry.attributes,
        ...(entry.blocks ? {blocks: entry.blocks} : {}),
        ...extras,
    }
}

async function writeMeta(root, schema) {
    const projection = await loadProjection()
    const projected = projection.projectSchema(schema)
    writeJson(path.join(root, 'categories.json'), {
        schemaVersion: '1.0',
        landing: {documentId: 'terraform/index', labels: {en: 'zillizcloud Provider', 'zh-CN': 'zillizcloud Provider'}},
        categories: [
            {dir: 'resources', labels: {en: 'Resources', 'zh-CN': '资源'}},
            {dir: 'data-sources', labels: {en: 'Data Sources', 'zh-CN': '数据源'}},
        ],
    })
    writeJson(path.join(root, 'provider.json'), pageFrom('provider', 'zillizcloud', projected.provider, 0, {summary: 'Provider summary'}))
    writeJson(path.join(root, 'resources', 'zillizcloud_cluster.json'), pageFrom('resource', 'zillizcloud_cluster', projected.resources.zillizcloud_cluster, 1, {
        summary: 'Reviewed cluster summary',
        example: {language: 'terraform', file: 'examples/resources/zillizcloud_cluster.tf'},
    }))
    writeJson(path.join(root, 'data-sources', 'zillizcloud_cluster.json'), pageFrom('data-source', 'zillizcloud_cluster', projected.dataSources.zillizcloud_cluster, 1, {
        summary: 'Reviewed data source summary',
    }))
    fs.mkdirSync(path.join(root, 'examples', 'resources'), {recursive: true})
    fs.writeFileSync(path.join(root, 'examples', 'resources', 'zillizcloud_cluster.tf'), 'resource "zillizcloud_cluster" "this" {}\n')
    const descriptions = {}
    const pages = [
        pageFrom('provider', 'zillizcloud', projected.provider, 0, {summary: 'Provider summary'}),
        pageFrom('resource', 'zillizcloud_cluster', projected.resources.zillizcloud_cluster, 1),
        pageFrom('data-source', 'zillizcloud_cluster', projected.dataSources.zillizcloud_cluster, 1),
    ]
    for (const page of pages) {
        for (const attribute of page.attributes) {
            if (attribute.description) descriptions[attribute.description] = '译文'
        }
    }
    writeJson(path.join(root, 'i18n', 'zh-CN.json'), {
        locale: 'zh-CN',
        summaries: {
            '/terraform': '提供商',
            '/terraform/resources/zillizcloud_cluster': '集群资源',
            '/terraform/data-sources/zillizcloud_cluster': '集群数据源',
        },
        descriptions,
    })
    writeJson(path.join(root, 'fragment-inventory.json'), {schemaVersion: '1.0', pageCount: 0, locales: {}, pages: []})
    fs.mkdirSync(path.join(root, 'upstream'), {recursive: true})
    return projection.skeletonFromProjection(projected)
}

test('surviving pages keep reviewed summaries, examples and nextChannel', async () => {
    const metaRoot = tempDir('tf-reconcile-')
    const stageRoot = path.join(tempDir('tf-reconcile-stage-'), 'meta')
    const schema = makeSchema({nameRequired: false})
    const skeleton = await writeMeta(metaRoot, makeSchema())
    const nextSkeleton = (await loadProjection()).skeletonFromProjection((await loadProjection()).projectSchema(schema))
    const report = await reconcileTerraformFragments({
        metaRoot,
        schema,
        skeleton: nextSkeleton,
        generatedAt: '2026-12-20T00:00:00.000Z',
        stageRoot,
    })
    const {byName} = loadPages(stageRoot)
    const resource = byName.get('resource:zillizcloud_cluster')
    assert.equal(resource.summary, 'Reviewed cluster summary')
    assert.equal(resource.nextChannel, 'include')
    assert.equal(resource.example.file, 'examples/resources/zillizcloud_cluster.tf')
    assert.equal(resource.attributes.find(attribute => attribute.name === 'name').required, false)
    assert.equal(report.preservedPages, 3)
    assert.deepEqual(report.seededPages, [])
    assert.equal(skeleton.provider.name, 'zillizcloud')
})

test('new pages are seeded, pending zh keys are listed, and missing provider source fails closed', async () => {
    const metaRoot = tempDir('tf-reconcile-')
    await writeMeta(metaRoot, makeSchema())
    const nextSchema = makeSchema({resources: ['zillizcloud_cluster', 'zillizcloud_byoc']})
    const projection = await loadProjection()
    const nextSkeleton = projection.skeletonFromProjection(projection.projectSchema(nextSchema))
    await assert.rejects(
        () => reconcileTerraformFragments({
            metaRoot,
            schema: nextSchema,
            skeleton: nextSkeleton,
            generatedAt: '2026-12-20T00:00:00.000Z',
            stageRoot: path.join(tempDir('tf-reconcile-missing-'), 'meta'),
        }),
        /TERRAFORM_UPSTREAM_PROVIDER_SOURCE_REQUIRED/,
    )

    const providerRepo = tempDir('tf-provider-')
    fs.mkdirSync(path.join(providerRepo, 'docs', 'resources'), {recursive: true})
    fs.mkdirSync(path.join(providerRepo, 'examples', 'resources', 'zillizcloud_byoc'), {recursive: true})
    fs.writeFileSync(path.join(providerRepo, 'docs', 'resources', 'byoc.md'), '---\ndescription: BYOC resource from provider docs\n---\n\n## Import\n\n```shell\nterraform import zillizcloud_byoc.this id\n```\n')
    fs.writeFileSync(path.join(providerRepo, 'examples', 'resources', 'zillizcloud_byoc', 'resource.tf'), 'resource "zillizcloud_byoc" "this" {}\n')

    const stageRoot = path.join(tempDir('tf-reconcile-new-'), 'meta')
    const report = await reconcileTerraformFragments({
        metaRoot,
        schema: nextSchema,
        skeleton: nextSkeleton,
        generatedAt: '2026-12-20T00:00:00.000Z',
        stageRoot,
        providerRepo,
    })
    assert.deepEqual(report.seededPages, ['resource:zillizcloud_byoc'])
    assert.ok(report.pendingTranslations.includes('/terraform/resources/zillizcloud_byoc summary'))
    assert.equal(report.translationsComplete, false)
    const seeded = loadPages(stageRoot).byName.get('resource:zillizcloud_byoc')
    assert.equal(seeded.summary, 'BYOC resource from provider docs')
    assert.equal(seeded.nextChannel, 'include')
    assert.equal(seeded.example.file, 'examples/resources/zillizcloud_byoc.tf')
    assert.equal(seeded.import.code.includes('terraform import'), true)
})

function fakeTranslationClient({translations = text => `译文:${text}`, calls = []} = {}) {
    return {
        model: 'test-translate-model',
        async decide({user}) {
            calls.push(user)
            const parsed = JSON.parse(user)
            const items = parsed.items || []
            return JSON.stringify({
                translations: items.map(item => ({
                    id: item.id,
                    translation: typeof translations === 'function' ? translations(item.text, item) : (translations[item.id] ?? `译文:${item.text}`),
                })),
            })
        },
    }
}

async function nextSchemaFixture(metaRoot) {
    const nextSchema = makeSchema({resources: ['zillizcloud_cluster', 'zillizcloud_byoc']})
    const projection = await loadProjection()
    const nextSkeleton = projection.skeletonFromProjection(projection.projectSchema(nextSchema))
    const providerRepo = tempDir('tf-provider-translate-')
    fs.mkdirSync(path.join(providerRepo, 'docs', 'resources'), {recursive: true})
    fs.mkdirSync(path.join(providerRepo, 'examples', 'resources', 'zillizcloud_byoc'), {recursive: true})
    fs.writeFileSync(path.join(providerRepo, 'docs', 'resources', 'byoc.md'), '---\ndescription: BYOC resource from provider docs\n---\n\n## Import\n\n```shell\nterraform import zillizcloud_byoc.this id\n```\n')
    fs.writeFileSync(path.join(providerRepo, 'examples', 'resources', 'zillizcloud_byoc', 'resource.tf'), 'resource "zillizcloud_byoc" "this" {}\n')
    return {nextSchema, nextSkeleton, providerRepo}
}

test('report mode lists pending zh keys without writing or calling a model', async () => {
    const metaRoot = tempDir('tf-reconcile-report-')
    await writeMeta(metaRoot, makeSchema())
    const {nextSchema, nextSkeleton, providerRepo} = await nextSchemaFixture(metaRoot)
    const stageRoot = path.join(tempDir('tf-reconcile-report-stage-'), 'meta')
    let called = 0
    const report = await reconcileTerraformFragments({
        metaRoot,
        schema: nextSchema,
        skeleton: nextSkeleton,
        generatedAt: '2026-12-20T00:00:00.000Z',
        stageRoot,
        providerRepo,
        translationMode: 'report',
        translation: {client: {model: 'x', async decide() { called += 1; throw new Error('must not call') }}},
    })
    assert.equal(called, 0)
    assert.equal(report.translationsComplete, false)
    assert.ok(report.pendingTranslations.includes('/terraform/resources/zillizcloud_byoc summary'))
    assert.equal(report.translationPending.lane, 'terraform')
    assert.equal(
        fs.readFileSync(path.join(stageRoot, 'i18n', 'zh-CN.json'), 'utf8'),
        fs.readFileSync(path.join(metaRoot, 'i18n', 'zh-CN.json'), 'utf8'),
        'report mode does not rewrite the overlay',
    )
})

test('apply mode translates new zh keys, preserves reviewed values and writes the full overlay', async () => {
    const metaRoot = tempDir('tf-reconcile-apply-')
    await writeMeta(metaRoot, makeSchema())
    const {nextSchema, nextSkeleton, providerRepo} = await nextSchemaFixture(metaRoot)
    const stageRoot = path.join(tempDir('tf-reconcile-apply-stage-'), 'meta')
    const calls = []
    const report = await reconcileTerraformFragments({
        metaRoot,
        schema: nextSchema,
        skeleton: nextSkeleton,
        generatedAt: '2026-12-20T00:00:00.000Z',
        stageRoot,
        providerRepo,
        translationMode: 'apply',
        translation: {client: fakeTranslationClient({calls, translations: text => `译:${text}`})},
    })
    assert.equal(report.translationsComplete, true)
    assert.deepEqual(report.pendingTranslations, [])
    assert.equal(calls.length, 1)
    assert.match(calls[0], /zillizcloud_byoc summary/)
    assert.doesNotMatch(calls[0], /zillizcloud_cluster summary/)
    const overlay = JSON.parse(fs.readFileSync(path.join(stageRoot, 'i18n', 'zh-CN.json'), 'utf8'))
    assert.deepEqual(Object.keys(overlay), ['locale', 'identityDescriptions', 'summaries', 'descriptions'])
    assert.equal(overlay.identityDescriptions, true, 'apply writes the identity-keyed overlay format (H13)')
    assert.equal(overlay.locale, 'zh-CN')
    assert.equal(overlay.summaries['/terraform/resources/zillizcloud_cluster'], '集群资源', 'reviewed value preserved verbatim')
    assert.equal(overlay.summaries['/terraform/resources/zillizcloud_byoc'], '译:BYOC resource from provider docs')
    assert.equal(Object.values(overlay.summaries).some(value => value === 'BYOC resource from provider docs'), false)
    // Legacy English-string description keys migrate to stable identity keys.
    assert.equal(overlay.descriptions['/terraform/resources/zillizcloud_cluster#name'], '译文')
    assert.equal(Object.values(overlay.descriptions).every(value => typeof value === 'string'), true)
    assert.equal(Object.keys(overlay.descriptions).every(key => key.includes('#')), true, 'description keys are <page-slug>#<attribute-path> identities')
    const provenance = JSON.parse(fs.readFileSync(path.join(stageRoot, 'i18n', 'zh-CN.provenance.json'), 'utf8'))
    assert.equal(provenance.locale, 'zh-CN')
    assert.equal(provenance.summaries['/terraform/resources/zillizcloud_byoc'].provenance, 'translated')
    assert.equal(provenance.summaries['/terraform/resources/zillizcloud_cluster'].provenance, 'reviewed')
    assert.equal(report.generation.pages, 4)
    assert.equal(fs.existsSync(path.join(path.dirname(stageRoot), 'generated', 'content', 'zh-CN', 'reference', 'terraform', 'resources', 'zillizcloud_byoc.md')), true, 'bilingual generation smoke renders zh-CN pages too')
})

test('apply/publish fail closed on pending zh keys without a provider', async () => {
    const metaRoot = tempDir('tf-reconcile-fail-')
    await writeMeta(metaRoot, makeSchema())
    const {nextSchema, nextSkeleton, providerRepo} = await nextSchemaFixture(metaRoot)
    const before = fs.readFileSync(path.join(metaRoot, 'i18n', 'zh-CN.json'), 'utf8')
    await assert.rejects(
        () => reconcileTerraformFragments({
            metaRoot,
            schema: nextSchema,
            skeleton: nextSkeleton,
            generatedAt: '2026-12-20T00:00:00.000Z',
            stageRoot: path.join(tempDir('tf-reconcile-fail-stage-'), 'meta'),
            providerRepo,
            translationMode: 'apply',
            translation: {env: {}},
        }),
        error => {
            assert.match(error.message, /TRANSLATION_INCOMPLETE/)
            assert.equal(error.pending.lane, 'terraform')
            return true
        },
    )
    assert.equal(fs.readFileSync(path.join(metaRoot, 'i18n', 'zh-CN.json'), 'utf8'), before)
    await assert.rejects(
        () => reconcileTerraformFragments({
            metaRoot,
            schema: nextSchema,
            skeleton: nextSkeleton,
            generatedAt: '2026-12-20T00:00:00.000Z',
            stageRoot: path.join(tempDir('tf-reconcile-publish-stage-'), 'meta'),
            providerRepo,
            translationMode: 'publish',
        }),
        /TRANSLATION_INCOMPLETE/,
    )
})

test('stale overlay keys are removed and changed summaries are re-translated', async () => {
    const metaRoot = tempDir('tf-reconcile-cleaning-')
    await writeMeta(metaRoot, makeSchema())
    const overlayPath = path.join(metaRoot, 'i18n', 'zh-CN.json')
    const overlay = JSON.parse(fs.readFileSync(overlayPath, 'utf8'))
    overlay.summaries['/terraform/removed-page'] = '移除页面'
    overlay.descriptions['Stale description.'] = '旧描述'
    fs.writeFileSync(overlayPath, `${JSON.stringify(overlay, null, 2)}\n`)
    const hash = require('node:crypto').createHash('sha256').update('Old summary source').digest('hex')
    writeJson(path.join(metaRoot, 'i18n', 'zh-CN.provenance.json'), {
        schemaVersion: '1.0',
        locale: 'zh-CN',
        summaries: {'/terraform': {sourceHash: hash, provenance: 'reviewed'}},
        descriptions: {},
    })
    const schema = makeSchema({nameRequired: false})
    const projection = await loadProjection()
    const nextSchema = makeSchema({nameRequired: false})
    const skeleton = projection.skeletonFromProjection(projection.projectSchema(nextSchema))
    const stageRoot = path.join(tempDir('tf-reconcile-cleaning-stage-'), 'meta')
    const calls = []
    const report = await reconcileTerraformFragments({
        metaRoot,
        schema,
        skeleton,
        generatedAt: '2026-12-20T00:00:00.000Z',
        stageRoot,
        translationMode: 'apply',
        translation: {client: fakeTranslationClient({calls, translations: text => `新译:${text}`})},
    })
    assert.ok(calls.length >= 1)
    const callsText = calls.join('\n')
    assert.match(callsText, /Provider summary/)
    assert.doesNotMatch(callsText, /集群资源/)
    assert.equal(report.removedTranslations.summaries.includes('/terraform/removed-page'), true)
    assert.equal(report.removedTranslations.descriptions.includes('Stale description.'), true)
    const staged = JSON.parse(fs.readFileSync(path.join(stageRoot, 'i18n', 'zh-CN.json'), 'utf8'))
    assert.equal('/terraform/removed-page' in staged.summaries, false)
    assert.equal('Stale description.' in staged.descriptions, false)
    assert.equal(staged.summaries['/terraform'], '新译:Provider summary')
    assert.equal(staged.summaries['/terraform/resources/zillizcloud_cluster'], '集群资源')
})

test('reconciling the committed tree against the pinned skeleton leaves fragments unchanged', async () => {
    const metaRoot = path.join(__dirname, '..', 'meta')
    const skeleton = JSON.parse(fs.readFileSync(path.join(metaRoot, 'upstream', 'terraform-upstream-skeleton.json'), 'utf8'))
    const stageRoot = path.join(tempDir('tf-reconcile-committed-'), 'meta')
    const report = await reconcileTerraformFragments({
        metaRoot,
        schema: schemaFromSkeleton(skeleton),
        skeleton,
        generatedAt: '2026-12-20T00:00:00.000Z',
        stageRoot,
    })
    assert.deepEqual(report.seededPages, [])
    assert.deepEqual(report.removedPages, [])
    assert.equal(report.translationsComplete, true)
    const files = ['provider.json', 'fragment-inventory.json']
    for (const directory of ['resources', 'data-sources']) {
        for (const name of fs.readdirSync(path.join(metaRoot, directory)).filter(item => item.endsWith('.json'))) {
            files.push(`${directory}/${name}`)
        }
    }
    for (const file of files) {
        assert.equal(
            fs.readFileSync(path.join(stageRoot, file), 'utf8'),
            fs.readFileSync(path.join(metaRoot, file), 'utf8'),
            file,
        )
    }
    const resource = loadPages(stageRoot).byName.get('resource:zillizcloud_cluster')
    assert.equal(resource.nextChannel, 'include')
    assert.equal(resource.example.file, 'examples/resources/zillizcloud_cluster.tf')
})

function treeBytes(root) {
    const entries = {}
    const visit = directory => {
        for (const entry of fs.readdirSync(directory, {withFileTypes: true}).sort((a, b) => (a.name < b.name ? -1 : 1))) {
            const full = path.join(directory, entry.name)
            if (entry.isDirectory()) visit(full)
            else entries[path.relative(root, full).split(path.sep).join('/')] = fs.readFileSync(full, 'utf8')
        }
    }
    visit(root)
    return entries
}

test('agent stage off is byte-identical to an absent agent stage and proposals never mutate staged pages', async () => {
    const metaRoot = tempDir('tf-reconcile-agent-off-')
    const schema = makeSchema()
    const skeleton = await writeMeta(metaRoot, schema)
    const plainStage = path.join(tempDir('tf-reconcile-agent-plain-'), 'meta')
    const offStage = path.join(tempDir('tf-reconcile-agent-off-stage-'), 'meta')
    const base = {
        metaRoot,
        schema,
        skeleton,
        generatedAt: '2026-12-20T00:00:00.000Z',
        translationMode: 'apply',
        translation: {client: fakeTranslationClient()},
    }
    const plain = await reconcileTerraformFragments({...base, stageRoot: plainStage})
    const off = await reconcileTerraformFragments({
        ...base,
        stageRoot: offStage,
        agent: {env: {}, artifactDir: path.join(tempDir('tf-reconcile-agent-off-out-'), 'out')},
    })
    assert.equal(off.agent, undefined)
    assert.equal(off.agentDecisionStore, undefined)
    const normalizePaths = report => JSON.parse(JSON.stringify(report, (key, value) => (key === 'skeleton' && typeof value === 'string' ? '<skeleton>' : value)))
    assert.deepEqual(normalizePaths(off), normalizePaths(plain))
    assert.deepEqual(treeBytes(offStage), treeBytes(plainStage))

    let called = 0
    const proposalsStage = path.join(tempDir('tf-reconcile-agent-proposals-'), 'meta')
    const artifactDir = tempDir('tf-reconcile-agent-proposals-out-')
    const proposals = await reconcileTerraformFragments({
        ...base,
        stageRoot: proposalsStage,
        agent: {
            mode: 'proposals',
            candidatePages: ['resource:zillizcloud_cluster'],
            artifactDir,
            client: {
                model: 'test-agent-model',
                async decide() {
                    called += 1
                    return JSON.stringify({decisions: [{id: 'resource:zillizcloud_cluster', summary: 'Proposed cluster summary.'}]})
                },
            },
        },
    })
    assert.equal(called, 1)
    assert.equal(proposals.agent.status, 'proposals')
    assert.equal(proposals.agent.counts.proposals, 1)
    assert.equal(loadPages(proposalsStage).byName.get('resource:zillizcloud_cluster').summary, 'Reviewed cluster summary')
    assert.equal(fs.existsSync(path.join(proposalsStage, 'upstream', 'decisions.jsonl')), false)
    assert.equal(fs.existsSync(path.join(artifactDir, 'prose-patch.proposals.json')), true)
})

test('enabled agent apply updates staged prose, feeds the zh overlay stage, and writes/copies the decision store', async () => {
    const metaRoot = tempDir('tf-reconcile-agent-apply-')
    const schema = makeSchema()
    const skeleton = await writeMeta(metaRoot, schema)
    const stageRoot = path.join(tempDir('tf-reconcile-agent-apply-stage-'), 'meta')
    const artifactDir = tempDir('tf-reconcile-agent-apply-out-')
    const agentCalls = []
    const translationCalls = []
    const report = await reconcileTerraformFragments({
        metaRoot,
        schema,
        skeleton,
        generatedAt: '2026-12-20T00:00:00.000Z',
        stageRoot,
        translationMode: 'apply',
        translation: {
            client: {
                model: 'test-translate-model',
                async decide({user}) {
                    translationCalls.push(user)
                    const parsed = JSON.parse(user)
                    return JSON.stringify({translations: parsed.items.map(item => ({id: item.id, translation: `译:${item.text}`}))})
                },
            },
        },
        agent: {
            mode: 'apply',
            candidatePages: ['resource:zillizcloud_cluster'],
            artifactDir,
            client: {
                model: 'test-agent-model',
                async decide({user}) {
                    agentCalls.push(user)
                    return JSON.stringify({
                        decisions: [{
                            id: 'resource:zillizcloud_cluster',
                            summary: 'Managed Zilliz Cloud cluster.',
                            descriptions: {name: 'The cluster display name.'},
                        }],
                    })
                },
            },
        },
    })
    assert.equal(agentCalls.length, 1)
    assert.equal(report.agent.status, 'apply')
    assert.equal(report.agent.counts.applied, 1)
    assert.equal(report.agentDecisionStore.written, 1)
    const page = loadPages(stageRoot).byName.get('resource:zillizcloud_cluster')
    assert.equal(page.summary, 'Managed Zilliz Cloud cluster.')
    assert.equal(page.attributes.find(attribute => attribute.name === 'name').description, 'The cluster display name.')
    const overlay = JSON.parse(fs.readFileSync(path.join(stageRoot, 'i18n', 'zh-CN.json'), 'utf8'))
    assert.equal(overlay.summaries['/terraform/resources/zillizcloud_cluster'], '译:Managed Zilliz Cloud cluster.')
    // The agent-changed attribute description follows its stable identity key.
    assert.equal(overlay.descriptions['/terraform/resources/zillizcloud_cluster#name'], '译:The cluster display name.')
    assert.ok(translationCalls.some(call => call.includes('/terraform/resources/zillizcloud_cluster summary')))
    const storePath = path.join(stageRoot, 'upstream', 'decisions.jsonl')
    const records = fs.readFileSync(storePath, 'utf8').trim().split('\n').map(line => JSON.parse(line))
    assert.equal(records.length, 1)
    assert.equal(records[0].lane, 'terraform')
    assert.equal(records[0].outcome, 'applied')

    const targetRoot = tempDir('tf-reconcile-agent-install-')
    fs.cpSync(metaRoot, targetRoot, {recursive: true})
    const lockPath = path.join(targetRoot, 'upstream', 'terraform-upstream-lock.json')
    fs.writeFileSync(lockPath, JSON.stringify({schemaVersion: '1.0'}, null, 2))
    const {installTerraformMetaTree} = require('./terraformFragmentReconcile')
    installTerraformMetaTree({from: stageRoot, to: targetRoot, lockPath, lock: {schemaVersion: '1.0'}})
    assert.equal(fs.readFileSync(path.join(targetRoot, 'upstream', 'decisions.jsonl'), 'utf8'), fs.readFileSync(storePath, 'utf8'))
})

// PR-11 (H14): ja-JP rides the same refresh/PR as zh-CN once the lane config
// enables it (translationLocales), with per-locale overlays, provenance,
// pending artifacts and the same fail-closed gates.

test('ja-JP translates in the same apply run: overlay, provenance and smoke pages land together', async () => {
    const metaRoot = tempDir('tf-reconcile-ja-')
    const schema = makeSchema()
    const skeleton = await writeMeta(metaRoot, schema)
    const nextSkeleton = (await loadProjection()).skeletonFromProjection((await loadProjection()).projectSchema(schema))
    const stageRoot = path.join(tempDir('tf-reconcile-ja-stage-'), 'meta')
    const calls = []
    const report = await reconcileTerraformFragments({
        metaRoot,
        schema,
        skeleton: nextSkeleton,
        generatedAt: '2026-12-20T00:00:00.000Z',
        stageRoot,
        translationMode: 'apply',
        translationLocales: ['zh-CN', 'ja-JP'],
        translation: {client: fakeTranslationClient({calls, translations: text => `訳:${text}`})},
    })
    assert.deepEqual(report.translationLocales, ['zh-CN', 'ja-JP'])
    assert.equal(report.translationsComplete, true, 'aggregate completeness is the AND over enabled locales')
    assert.equal(report.localeRuns['zh-CN'].complete, true)
    assert.equal(report.localeRuns['ja-JP'].complete, true)
    const jaOverlay = JSON.parse(fs.readFileSync(path.join(stageRoot, 'i18n', 'ja-JP.json'), 'utf8'))
    assert.equal(jaOverlay.locale, 'ja-JP')
    assert.equal(jaOverlay.identityDescriptions, true, 'ja overlay is written in the PR-9 identity format')
    assert.equal(jaOverlay.summaries['/terraform/resources/zillizcloud_cluster'], '訳:Reviewed cluster summary')
    assert.ok(Object.keys(jaOverlay.descriptions).length > 0)
    const jaProvenance = JSON.parse(fs.readFileSync(path.join(stageRoot, 'i18n', 'ja-JP.provenance.json'), 'utf8'))
    assert.equal(jaProvenance.locale, 'ja-JP')
    assert.equal(jaProvenance.descriptionsKey, 'identity')
    const nameKey = '/terraform/resources/zillizcloud_cluster#name'
    assert.equal(jaProvenance.descriptions[nameKey].sourceHash, require('node:crypto').createHash('sha256').update('The name of the cluster.').digest('hex'))
    // The zh overlay keeps its own reviewed bytes; ja never touches it.
    const zhOverlay = JSON.parse(fs.readFileSync(path.join(stageRoot, 'i18n', 'zh-CN.json'), 'utf8'))
    assert.equal(zhOverlay.summaries['/terraform/resources/zillizcloud_cluster'], '集群资源')
    // The smoke gate generated ja pages under the Docusaurus i18n tree.
    const generatedRoot = path.join(path.dirname(stageRoot), 'generated')
    const jaPages = []
    const visit = directory => {
        for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
            const full = path.join(directory, entry.name)
            if (entry.isDirectory()) visit(full)
            else jaPages.push(full)
        }
    }
    visit(path.join(generatedRoot, 'i18n'))
    assert.ok(jaPages.length > 0)
    assert.ok(jaPages.every(file => file.includes('docusaurus-plugin-content-docs-reference')))
})

test('an incomplete ja run fails stage/apply closed with the exact pending keys', async () => {
    const metaRoot = tempDir('tf-reconcile-ja-pending-')
    const schema = makeSchema()
    const skeleton = await writeMeta(metaRoot, schema)
    const nextSkeleton = (await loadProjection()).skeletonFromProjection((await loadProjection()).projectSchema(schema))
    const stageRoot = path.join(tempDir('tf-reconcile-ja-pending-stage-'), 'meta')
    // The fake client refuses ja items (its prompt payload carries the locale),
    // so the ja keys stay pending and the lane gate aborts the run.
    const calls = []
    const client = {
        model: 'test-translate-model',
        async decide({user}) {
            calls.push(user)
            const parsed = JSON.parse(user)
            if (parsed.locale === 'ja-JP') throw new Error('ja refused')
            return JSON.stringify({translations: (parsed.items || []).map(item => ({id: item.id, translation: `訳:${item.text}`}))})
        },
    }
    await assert.rejects(
        reconcileTerraformFragments({
            metaRoot,
            schema,
            skeleton: nextSkeleton,
            generatedAt: '2026-12-20T00:00:00.000Z',
            stageRoot,
            translationMode: 'apply',
            translationLocales: ['zh-CN', 'ja-JP'],
            translation: {client},
        }),
        error => {
            assert.equal(error.code, 'TRANSLATION_INCOMPLETE')
            assert.match(error.message, /terraform ja-JP full has \d+ pending key\(s\)/)
            assert.equal(error.pending?.locale, 'ja-JP', 'the pending artifact names the ja keys precisely')
            assert.equal(error.pending?.complete, false)
            assert.ok(error.pending?.pending.length > 0)
            return true
        },
    )
    // zh ran first: its staged overlay is complete even though the ja slice
    // aborted the run; nothing is installed because the refresh fails closed.
    const zhOverlay = JSON.parse(fs.readFileSync(path.join(stageRoot, 'i18n', 'zh-CN.json'), 'utf8'))
    assert.equal(zhOverlay.summaries['/terraform/resources/zillizcloud_cluster'], '集群资源')
    // No ja smoke pages are generated for a failed run.
    const generatedRoot = path.join(path.dirname(stageRoot), 'generated')
    assert.equal(fs.existsSync(path.join(generatedRoot, 'i18n')), false)
})

test('translationLocales fail closed on unknown values or a dropped primary locale', async () => {
    const metaRoot = tempDir('tf-reconcile-ja-invalid-')
    const schema = makeSchema()
    const skeleton = await writeMeta(metaRoot, schema)
    const nextSkeleton = (await loadProjection()).skeletonFromProjection((await loadProjection()).projectSchema(schema))
    const base = {
        metaRoot,
        schema,
        skeleton: nextSkeleton,
        generatedAt: '2026-12-20T00:00:00.000Z',
        stageRoot: path.join(tempDir('tf-reconcile-ja-invalid-stage-'), 'meta'),
    }
    await assert.rejects(
        () => reconcileTerraformFragments({...base, translationLocales: ['fr-FR']}),
        /TERRAFORM_TRANSLATION_LOCALES_INVALID/,
    )
    await assert.rejects(
        () => reconcileTerraformFragments({...base, translationLocales: ['ja-JP']}),
        /translationLocales must include the primary locale zh-CN/,
    )
    await assert.rejects(
        () => reconcileTerraformFragments({...base, translationLocales: ['zh-CN', 'zh-CN']}),
        /translationLocales must be unique/,
    )
})

test('the default run stays zh-only and reports no ja slice', async () => {
    const metaRoot = tempDir('tf-reconcile-ja-default-')
    const schema = makeSchema()
    const skeleton = await writeMeta(metaRoot, schema)
    const nextSkeleton = (await loadProjection()).skeletonFromProjection((await loadProjection()).projectSchema(schema))
    const stageRoot = path.join(tempDir('tf-reconcile-ja-default-stage-'), 'meta')
    const report = await reconcileTerraformFragments({
        metaRoot,
        schema,
        skeleton: nextSkeleton,
        generatedAt: '2026-12-20T00:00:00.000Z',
        stageRoot,
        translationMode: 'apply',
        translation: {client: fakeTranslationClient()},
    })
    assert.deepEqual(report.translationLocales, ['zh-CN'])
    assert.equal(report.localeRuns['ja-JP'], undefined)
    assert.equal(fs.existsSync(path.join(stageRoot, 'i18n', 'ja-JP.json')), false)
    assert.equal(report.translationsComplete, true)
})

test('report mode with ja enabled lists the ja pending keys without writing or calling a model', async () => {
    const metaRoot = tempDir('tf-reconcile-ja-report-')
    const schema = makeSchema()
    const skeleton = await writeMeta(metaRoot, schema)
    const nextSkeleton = (await loadProjection()).skeletonFromProjection((await loadProjection()).projectSchema(schema))
    const stageRoot = path.join(tempDir('tf-reconcile-ja-report-stage-'), 'meta')
    const calls = []
    const report = await reconcileTerraformFragments({
        metaRoot,
        schema,
        skeleton: nextSkeleton,
        generatedAt: '2026-12-20T00:00:00.000Z',
        stageRoot,
        translationMode: 'report',
        translationLocales: ['zh-CN', 'ja-JP'],
        translation: {client: fakeTranslationClient({calls})},
    })
    assert.equal(calls.length, 0, 'report mode never calls the model')
    assert.equal(report.translationsComplete, false, 'the missing ja overlay keeps the aggregate gate open')
    assert.equal(report.localeRuns['zh-CN'].complete, true)
    assert.equal(report.localeRuns['ja-JP'].complete, false)
    const jaPending = report.localeRuns['ja-JP'].pendingTranslations
    assert.ok(jaPending.some(label => label.includes('zillizcloud_cluster')), 'pending labels name the exact pages')
    assert.ok(jaPending.every(label => !label.startsWith('译文')), 'labels stay identity/source labels, not translations')
    assert.equal(fs.existsSync(path.join(stageRoot, 'i18n', 'ja-JP.json')), false, 'report mode writes nothing')
})
