'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {loadProjection} = require('../../packages/docs-tooling/src/reference/terraform/upstream/verifyTerraformSkeleton')
const {runLaneOverlay} = require('./translate-overlay-adapter')

function tempDir(prefix) {
    return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function writeJson(file, value) {
    fs.mkdirSync(path.dirname(file), {recursive: true})
    fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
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
        out.nested_type = {nesting_mode: attr.nesting, attributes: {}}
    } else {
        out.type = attr.elementType == null ? attr.type : [attr.type, attr.elementType]
    }
    return out
}

function entityBlock(entity) {
    return {
        attributes: Object.fromEntries((entity.attributes || []).map(item => [item.name, schemaAttribute(item)])),
    }
}

function makeSchema() {
    const resourceBlock = {
        attributes: {
            id: {type: 'string', computed: true, description: 'Resource ID'},
            name: {type: 'string', required: true, description: 'The name of the cluster.'},
        },
    }
    const dataSourceBlock = {
        attributes: {
            id: {type: 'string', computed: true, description: 'Resource ID'},
            name: {type: 'string', computed: true, description: 'The name of the cluster.'},
            kms_key_url: {type: 'string', optional: true, sensitive: true, description: 'Existing Azure AES Key Vault key URL without a version, for example https://customer-kms.vault.azure.net/keys/cmek-key. Requires encrypt, decrypt and get permissions.'},
        },
    }
    return {
        format_version: '1.0',
        provider_schemas: {
            'registry.terraform.io/zilliztech/zillizcloud': {
                provider: {version: 0, block: {attributes: {api_key: {type: 'string', optional: true, sensitive: true, description: 'Zilliz Cloud API Key'}}}},
                resource_schemas: {zillizcloud_cluster: {version: 0, block: resourceBlock}},
                data_source_schemas: {zillizcloud_cluster: {version: 0, block: dataSourceBlock}},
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
    }))
    writeJson(path.join(root, 'data-sources', 'zillizcloud_cluster.json'), pageFrom('data-source', 'zillizcloud_cluster', projected.dataSources.zillizcloud_cluster, 1, {
        summary: 'Reviewed data source summary',
    }))
    writeJson(path.join(root, 'i18n', 'zh-CN.json'), {
        locale: 'zh-CN',
        summaries: {
            '/terraform': '提供商',
            '/terraform/resources/zillizcloud_cluster': '集群资源',
            '/terraform/data-sources/zillizcloud_cluster': '集群数据源',
        },
        descriptions: {
            'Resource ID': '资源 ID',
            'The name of the cluster.': '集群名称。',
            'Zilliz Cloud API Key': 'Zilliz Cloud API 密钥',
            'Existing Azure AES Key Vault key URL without a version, for example https://customer-kms.vault.azure.net/keys/cmek-key. Requires encrypt, decrypt and get permissions.': '现有 Azure AES Key Vault 密钥 URL（不带版本）。需要 encrypt、decrypt 和 get 权限。',
        },
    })
    writeJson(path.join(root, 'fragment-inventory.json'), {schemaVersion: '1.0', pageCount: 0, locales: {}, pages: []})
    fs.mkdirSync(path.join(root, 'upstream'), {recursive: true})
}

function makeClient({translations = null} = {}) {
    return {
        model: 'translate-model',
        async decide({user}) {
            const payload = JSON.parse(user)
            const items = payload.items
            const resolved = typeof translations === 'function' ? translations(items) : null
            const body = {
                translations: items
                    // With a translations function, only the ids it resolves
                    // come back — omitted ids stay pending (incomplete run).
                    .filter(item => !resolved || typeof resolved[item.id] === 'string')
                    .map(item => ({
                        id: item.id,
                        translation: resolved ? resolved[item.id] : `日文:${item.text}`,
                    })),
            }
            return JSON.stringify(body)
        },
    }
}

// The stage accepts an explicit client without provider wiring; production
// wiring (env + createClient, identical to the refresh CLI) is covered by the
// report-mode tests below, which must never construct a client at all.
function translationWiring(client) {
    return {
        ...(client ? {client} : {createClient: () => {
            throw new Error('the runner must never construct a client in report mode')
        }}),
        totalBudgetUsd: 5,
        limits: {maxItems: 600},
    }
}

test('report mode lists pending ja keys with zero model calls and zero repo writes', async () => {
    const metaRoot = tempDir('tf-overlay-')
    await writeMeta(metaRoot, makeSchema())
    const result = await runLaneOverlay({
        locale: 'ja-JP',
        mode: 'report',
        metaRoot,
        translation: translationWiring(null),
    })
    assert.equal(result.status, 'reported')
    assert.equal(result.lane, 'terraform')
    assert.equal(result.locale, 'ja-JP')
    // 3 page summaries + 6 attribute descriptions = 9 pending keys. The
    // pending list carries human-readable labels and collapses the two shared
    // "Resource ID"/"The name of the cluster." description labels, so it has
    // 7 unique entries.
    assert.equal(result.pendingCount, 9)
    assert.deepEqual(result.pending, [
        '/terraform summary',
        '/terraform/data-sources/zillizcloud_cluster summary',
        '/terraform/resources/zillizcloud_cluster summary',
        'description:Existing Azure AES Key Vault key URL without a version, for example https://customer-kms.vault.azure.net/keys/cmek-key. Requires encrypt, decrypt and get permissions.',
        'description:Resource ID',
        'description:The name of the cluster.',
        'description:Zilliz Cloud API Key',
    ])
    assert.deepEqual(result.writtenPaths, [])
    assert.equal(fs.existsSync(path.join(metaRoot, 'i18n', 'ja-JP.json')), false)
})

test('a complete zh report run has zero pending keys against the committed fixture', async () => {
    const metaRoot = tempDir('tf-overlay-')
    await writeMeta(metaRoot, makeSchema())
    const result = await runLaneOverlay({
        locale: 'zh-CN',
        mode: 'report',
        metaRoot,
        translation: translationWiring(null),
    })
    assert.equal(result.status, 'reported')
    assert.equal(result.pendingCount, 0)
    assert.deepEqual(result.pending, [])
})

test('a complete apply writes the ja overlay and provenance with identity keys and translated provenance', async () => {
    const metaRoot = tempDir('tf-overlay-')
    await writeMeta(metaRoot, makeSchema())
    const zhBefore = fs.readFileSync(path.join(metaRoot, 'i18n', 'zh-CN.json'), 'utf8')
    const result = await runLaneOverlay({
        locale: 'ja-JP',
        mode: 'apply',
        metaRoot,
        translation: translationWiring(makeClient()),
    })
    assert.equal(result.status, 'complete')
    assert.deepEqual(result.writtenPaths, ['i18n/ja-JP.json', 'i18n/ja-JP.provenance.json'])
    const overlay = JSON.parse(fs.readFileSync(path.join(metaRoot, 'i18n', 'ja-JP.json'), 'utf8'))
    assert.equal(overlay.locale, 'ja-JP')
    assert.equal(overlay.identityDescriptions, true)
    assert.deepEqual(Object.keys(overlay.summaries).sort(), [
        '/terraform',
        '/terraform/data-sources/zillizcloud_cluster',
        '/terraform/resources/zillizcloud_cluster',
    ])
    assert.equal(Object.keys(overlay.descriptions).length, 6)
    for (const [key, value] of Object.entries(overlay.descriptions)) {
        assert.ok(key.includes('#'), `description keys must be identity keys, got ${key}`)
        assert.notEqual(value, '')
    }
    const provenance = JSON.parse(fs.readFileSync(path.join(metaRoot, 'i18n', 'ja-JP.provenance.json'), 'utf8'))
    assert.equal(provenance.locale, 'ja-JP')
    assert.equal(provenance.descriptionsKey, 'identity')
    assert.equal(Object.keys(provenance.descriptions).length, 6)
    for (const group of [provenance.summaries, provenance.descriptions]) {
        for (const entry of Object.values(group)) {
            assert.equal(entry.provenance, 'translated')
            assert.match(entry.sourceHash, /^[0-9a-f]{64}$/)
        }
    }
    assert.equal(fs.readFileSync(path.join(metaRoot, 'i18n', 'zh-CN.json'), 'utf8'), zhBefore)
    assert.equal(fs.existsSync(path.join(metaRoot, 'i18n', 'zh-CN.provenance.json')), false)
})

test('an incomplete apply writes nothing into the lane meta tree and reports the pending keys', async () => {
    const metaRoot = tempDir('tf-overlay-')
    await writeMeta(metaRoot, makeSchema())
    const before = fs.readdirSync(path.join(metaRoot, 'i18n')).sort()
    const result = await runLaneOverlay({
        locale: 'ja-JP',
        mode: 'apply',
        metaRoot,
        translation: translationWiring(makeClient({
            // Only the first two items (page summaries) get translations; the
            // rest stay pending and the run must fail closed.
            translations: items => Object.fromEntries(items.slice(0, 2).map(item => [item.id, `日文:${item.text}`])),
        })),
    })
    assert.equal(result.status, 'incomplete')
    assert.equal(result.pendingCount, 7)
    assert.deepEqual(result.pending, [
        '/terraform/data-sources/zillizcloud_cluster summary',
        'description:Existing Azure AES Key Vault key URL without a version, for example https://customer-kms.vault.azure.net/keys/cmek-key. Requires encrypt, decrypt and get permissions.',
        'description:Resource ID',
        'description:The name of the cluster.',
        'description:Zilliz Cloud API Key',
    ])
    // Each pending key carries its stage reason so the run evidence is
    // self-explaining (execution reasons from the runtime's unresolved
    // entries, deduplicated per label+reason row in artifact order).
    assert.deepEqual(
        result.pendingEntries.map(entry => `${entry.label} — ${entry.reason}`),
        [
            '/terraform/data-sources/zillizcloud_cluster summary — omitted-by-model',
            'description:Zilliz Cloud API Key — omitted-by-model',
            'description:Resource ID — omitted-by-model',
            'description:The name of the cluster. — omitted-by-model',
            'description:Existing Azure AES Key Vault key URL without a version, for example https://customer-kms.vault.azure.net/keys/cmek-key. Requires encrypt, decrypt and get permissions. — omitted-by-model',
        ],
    )
    assert.deepEqual(result.writtenPaths, [])
    assert.deepEqual(fs.readdirSync(path.join(metaRoot, 'i18n')).sort(), before)
})

test('validation rejections surface their validator reason in the pending evidence', async () => {
    const metaRoot = tempDir('tf-overlay-')
    await writeMeta(metaRoot, makeSchema())
    const result = await runLaneOverlay({
        locale: 'ja-JP',
        mode: 'apply',
        metaRoot,
        translation: translationWiring(makeClient({
            // Every item translates, except the URL-bearing description whose
            // translation drops the URL — the shared validator rejects it
            // deterministically (reference-token-mismatch) after retries.
            translations: items => Object.fromEntries(items.map(item => [
                item.id,
                /Azure AES Key Vault key URL/.test(item.text) ? '日文:（URL 已丢失）' : `日文:${item.text}`,
            ])),
        })),
    })
    assert.equal(result.status, 'incomplete')
    const rejected = result.pendingEntries.find(entry => entry.label.includes('Azure AES Key Vault key URL'))
    assert.ok(rejected, 'the URL-bearing description must be pending')
    assert.equal(rejected.reason, 'validation-failed')
    assert.match(rejected.detail, /reference-token-mismatch/)
})

test('the adapter refuses locales outside the terraform translation set', async () => {
    await assert.rejects(
        () => runLaneOverlay({locale: 'fr-FR', mode: 'report'}),
        error => error.code === 'TERRAFORM_TRANSLATION_LOCALE_UNSUPPORTED',
    )
})

test('the adapter defaults its meta root to the committed terraform meta tree', async () => {
    // State-independent default-root pin: the committed zh overlay is complete
    // (kept permanently true by test:terraform-publication-contract), so a
    // zh report run resolves the committed tree with zero pending keys; the
    // ja report run must resolve the same tree regardless of whether the ja
    // overlay has landed yet.
    const zh = await runLaneOverlay({
        locale: 'zh-CN',
        mode: 'report',
        translation: translationWiring(null),
    })
    assert.equal(zh.status, 'reported')
    assert.equal(zh.pendingCount, 0)
    const ja = await runLaneOverlay({
        locale: 'ja-JP',
        mode: 'report',
        translation: translationWiring(null),
    })
    assert.equal(ja.status, 'reported')
})

test('the adapter retains the shared-stage cache for the runner to persist', async () => {
    const metaRoot = tempDir('tf-overlay-')
    await writeMeta(metaRoot, makeSchema())
    const complete = await runLaneOverlay({
        locale: 'ja-JP',
        mode: 'apply',
        metaRoot,
        translation: translationWiring(makeClient()),
    })
    assert.equal(complete.status, 'complete')
    const cache = complete.cache
    assert.ok(cache && cache.entries && cache.entries['ja-JP'], 'the stage cache must come back for cross-run persistence')
    for (const entry of Object.values(cache.entries['ja-JP'])) {
        assert.match(entry.sourceHash, /^[0-9a-f]{64}$/)
        assert.equal(entry.provenance, 'translated')
    }
})
