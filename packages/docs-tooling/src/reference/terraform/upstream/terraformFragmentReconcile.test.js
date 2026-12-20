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
