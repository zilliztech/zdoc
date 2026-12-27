'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
    diffSkeletons,
    renderRefreshReportMarkdown,
    runRefresh,
} = require('./terraformUpstreamRefresh')
const {loadProjection, sha256Hex} = require('./verifyTerraformSkeleton')

function makeSchema(resourceNames) {
    const resource_schemas = {}
    for (const name of resourceNames) {
        resource_schemas[name] = {
            version: 0,
            block: {
                attributes: {
                    id: {type: 'string', computed: true},
                    name: {type: 'string', required: true},
                },
            },
        }
    }
    return {
        format_version: '1.0',
        provider_schemas: {
            'registry.terraform.io/zilliztech/zillizcloud': {
                provider: {version: 0, block: {attributes: {api_key: {type: 'string', required: true}}}},
                resource_schemas,
                data_source_schemas: {},
            },
        },
    }
}

async function setupFixture({pinnedVersion = '0.6.47', nextVersion = '0.6.48', nextResources = ['zillizcloud_cluster', 'zillizcloud_byoc']} = {}) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-refresh-test-'))
    const lockPath = path.join(root, 'terraform-upstream-lock.json')
    const skeletonPath = path.join(root, 'terraform-upstream-skeleton.json')
    const outDir = path.join(root, 'out')

    const projection = await loadProjection()
    const baseSchema = makeSchema(['zillizcloud_cluster'])
    const baseSkeleton = projection.skeletonFromProjection(projection.projectSchema(baseSchema))
    const nextSchema = makeSchema(nextResources)

    const lock = {
        schemaVersion: '1.0',
        source: {
            id: 'zillizcloud-provider',
            repository: 'zilliztech/terraform-provider-zillizcloud',
            provider: 'zillizcloud',
            release: {
                version: pinnedVersion,
                tag: `v${pinnedVersion}`,
                asset: {
                    name: `terraform-provider-zillizcloud_${pinnedVersion}_SHA256SUMS`,
                    sha256: 'a'.repeat(64),
                },
            },
            pin: {commit: '9f67b4c80443b497c0604e6cdef4590930895bc2'},
            trackedRef: `v${pinnedVersion}`,
            lastVerifiedAt: '2026-12-10T10:02:00Z',
            provenance: {
                kind: 'release-tag',
                ref: `zilliztech/terraform-provider-zillizcloud/releases/tag/v${pinnedVersion}`,
            },
        },
    }
    fs.writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`)
    fs.writeFileSync(skeletonPath, `${JSON.stringify(baseSkeleton, null, 2)}\n`)

    const zipBytes = Buffer.from('fake-zip-bytes')
    const zipSha = sha256Hex(zipBytes)
    const zipName = `terraform-provider-zillizcloud_${nextVersion}_linux_amd64.zip`
    const sumsName = `terraform-provider-zillizcloud_${nextVersion}_SHA256SUMS`
    const sumsText = `${zipSha}  ${zipName}\n`
    const sumsSha = sha256Hex(Buffer.from(sumsText))

    const tagsPayload = [
        {name: `v${nextVersion}-rc1`, commit: {sha: 'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee'}},
        {name: `v${nextVersion}`, commit: {sha: '1111111111111111111111111111111111111111'}},
        {name: `v${pinnedVersion}`, commit: {sha: '9f67b4c80443b497c0604e6cdef4590930895bc2'}},
    ]

    const fetchImpl = async url => {
        const text = String(url)
        if (text.includes('/tags?')) {
            return {ok: true, status: 200, headers: new Headers(), json: async () => tagsPayload}
        }
        if (text.endsWith(`/releases/tags/v${nextVersion}`)) {
            return {
                ok: true,
                status: 200,
                headers: new Headers(),
                json: async () => ({
                    assets: [
                        {name: sumsName, browser_download_url: `https://example.invalid/${sumsName}`},
                        {name: zipName, browser_download_url: `https://example.invalid/${zipName}`},
                    ],
                }),
            }
        }
        if (text.endsWith(`/${sumsName}`)) {
            return {ok: true, status: 200, headers: new Headers(), arrayBuffer: async () => Buffer.from(sumsText)}
        }
        if (text.endsWith(`/${zipName}`)) {
            return {ok: true, status: 200, headers: new Headers(), arrayBuffer: async () => zipBytes}
        }
        return {ok: false, status: 404, headers: new Headers(), text: async () => 'not found'}
    }

    const exec = async (bin, args) => {
        if (bin === 'unzip') {
            const destIndex = args.indexOf('-d')
            const dest = args[destIndex + 1]
            fs.writeFileSync(path.join(dest, `terraform-provider-zillizcloud_v${nextVersion}`), '#!/bin/sh\n')
            return {stdout: '', stderr: ''}
        }
        if (bin === 'terraform') {
            return {stdout: JSON.stringify(nextSchema), stderr: ''}
        }
        throw new Error(`unexpected exec: ${bin}`)
    }

    return {root, lockPath, skeletonPath, outDir, fetchImpl, exec, sumsName, sumsSha, nextVersion}
}

test('runRefresh: returns current when pinned version is already latest stable', async () => {
    const fixture = await setupFixture({pinnedVersion: '0.6.48', nextVersion: '0.6.48'})
    try {
        const report = await runRefresh({
            lockPath: fixture.lockPath,
            skeletonPath: fixture.skeletonPath,
            outDir: fixture.outDir,
            platform: 'linux_amd64',
            fetchImpl: fixture.fetchImpl,
            exec: fixture.exec,
            now: new Date('2026-12-14T00:00:00Z'),
        })
        assert.equal(report.status, 'current')
        assert.equal(report.to, null)
        assert.ok(fs.existsSync(path.join(fixture.outDir, 'refresh-plan.json')))
        assert.ok(fs.existsSync(path.join(fixture.outDir, 'refresh-plan.md')))
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh: dry-run reports refresh-available and diff without modifying lock or skeleton', async () => {
    const fixture = await setupFixture()
    try {
        const lockBefore = fs.readFileSync(fixture.lockPath, 'utf8')
        const skeletonBefore = fs.readFileSync(fixture.skeletonPath, 'utf8')
        const report = await runRefresh({
            lockPath: fixture.lockPath,
            skeletonPath: fixture.skeletonPath,
            outDir: fixture.outDir,
            platform: 'linux_amd64',
            fetchImpl: fixture.fetchImpl,
            exec: fixture.exec,
            now: new Date('2026-12-14T00:00:00Z'),
        })
        assert.equal(report.status, 'refresh-available')
        assert.equal(report.to.version, '0.6.48')
        assert.deepEqual(report.diff.resources.added, ['zillizcloud_byoc'])
        assert.equal(fs.readFileSync(fixture.lockPath, 'utf8'), lockBefore)
        assert.equal(fs.readFileSync(fixture.skeletonPath, 'utf8'), skeletonBefore)
        const markdown = renderRefreshReportMarkdown(report)
        assert.match(markdown, /`zillizcloud_byoc`/)
        assert.match(markdown, /### UAT3 validation checklist/)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('renderRefreshReportMarkdown: UAT3 checklist tracks added or changed resources only', () => {
    const base = {
        schemaVersion: '1.0',
        generatedAt: '2026-12-14T00:00:00Z',
        status: 'applied',
        source: {id: 'zillizcloud-provider', repository: 'zilliztech/terraform-provider-zillizcloud'},
        from: {version: '0.6.47', tag: 'v0.6.47', commit: '9f67b4c80443b497c0604e6cdef4590930895bc2'},
    }
    const emptyDiff = {added: [], removed: [], changed: []}
    const dataOnly = renderRefreshReportMarkdown({
        ...base,
        diff: {providerChanged: false, resources: emptyDiff, dataSources: {added: ['zillizcloud_new'], removed: [], changed: []}},
    })
    assert.doesNotMatch(dataOnly, /UAT3 validation checklist/)
    const changedResource = renderRefreshReportMarkdown({
        ...base,
        diff: {providerChanged: false, resources: {added: [], removed: [], changed: ['zillizcloud_cluster']}, dataSources: emptyDiff},
    })
    assert.match(changedResource, /### UAT3 validation checklist/)
    assert.match(changedResource, /- \[ \] L1: `terraform plan` with a missing required attribute/)
    assert.match(changedResource, /- \[ \] L1: `terraform plan` with an out-of-enum value/)
    assert.match(changedResource, /- \[ \] L2: minimal apply \+ destroy in a UAT3 window/)
    assert.match(changedResource, /- BYOC-class resources stay not verifiable in UAT3/)
    const removedOnly = renderRefreshReportMarkdown({
        ...base,
        diff: {providerChanged: false, resources: {added: [], removed: ['zillizcloud_old'], changed: []}, dataSources: emptyDiff},
    })
    assert.doesNotMatch(removedOnly, /UAT3 validation checklist/)
    const noDiff = renderRefreshReportMarkdown({...base})
    assert.doesNotMatch(noDiff, /UAT3 validation checklist/)
})

test('renderRefreshReportMarkdown: the ja slice adds per-locale pending lines only while enabled (PR-11)', () => {
    const base = {
        schemaVersion: '1.0',
        generatedAt: '2026-12-21T00:00:00Z',
        status: 'applied',
        source: {id: 'zillizcloud-provider', repository: 'zilliztech/terraform-provider-zillizcloud'},
        from: {version: '0.6.47', tag: 'v0.6.47', commit: '9f67b4c80443b497c0604e6cdef4590930895bc2'},
        diff: {providerChanged: false, resources: {added: [], removed: [], changed: []}, dataSources: {added: [], removed: [], changed: []}},
    }
    const zhOnly = renderRefreshReportMarkdown({
        ...base,
        narrative: {
            preservedPages: 47, seededPages: [], removedPages: [],
            pendingTranslations: ['zillizcloud_cluster summary'],
            translationsComplete: false,
            translation: {mode: 'report', complete: false},
            removedTranslations: {summaries: [], descriptions: []},
            translationLocales: ['zh-CN'],
            localeRuns: {'zh-CN': {pendingTranslations: ['zillizcloud_cluster summary'], complete: false, counts: null, removedKeys: {summaries: [], descriptions: []}}},
        },
    })
    assert.match(zhOnly, /pending zh-CN overlay keys .*: 1/)
    assert.match(zhOnly, /## How to adjudicate/)
    // seededPages is empty here: the how-to announces the empty lane instead of
    // teaching commands that would have no target.
    assert.match(zhOnly, /No adjudicable items in this candidate/)
    assert.doesNotMatch(zhOnly, /\/adjudicate accept all/)
    assert.doesNotMatch(zhOnly, /ja-JP/)
    const withJa = renderRefreshReportMarkdown({
        ...base,
        narrative: {
            preservedPages: 47, seededPages: [], removedPages: [],
            pendingTranslations: [],
            translationsComplete: false,
            translation: {mode: 'report', complete: true},
            removedTranslations: {summaries: [], descriptions: []},
            translationLocales: ['zh-CN', 'ja-JP'],
            localeRuns: {
                'zh-CN': {pendingTranslations: [], complete: true, counts: null, removedKeys: {summaries: [], descriptions: []}},
                'ja-JP': {pendingTranslations: ['zillizcloud_cluster summary', 'zillizcloud_cluster#name description'], complete: false, counts: null, removedKeys: {summaries: [], descriptions: []}},
            },
        },
    })
    assert.match(withJa, /pending ja-JP overlay keys .*: 2/)
    assert.match(withJa, /- \[ \] pending ja-JP overlay keys listed above are completed in the same refresh before merge/)
    assert.doesNotMatch(withJa, /pending ja translations.*zillizcloud_project/)
})

test('runRefresh: --apply atomically updates lock and skeleton together', async () => {
    const fixture = await setupFixture()
    try {
        const report = await runRefresh({
            lockPath: fixture.lockPath,
            skeletonPath: fixture.skeletonPath,
            outDir: fixture.outDir,
            apply: true,
            platform: 'linux_amd64',
            fetchImpl: fixture.fetchImpl,
            exec: fixture.exec,
            now: new Date('2026-12-14T00:00:00Z'),
        })
        assert.equal(report.status, 'applied')
        const nextLock = JSON.parse(fs.readFileSync(fixture.lockPath, 'utf8'))
        assert.equal(nextLock.source.release.version, '0.6.48')
        assert.equal(nextLock.source.release.tag, 'v0.6.48')
        assert.equal(nextLock.source.release.asset.name, fixture.sumsName)
        assert.equal(nextLock.source.release.asset.sha256, fixture.sumsSha)
        assert.equal(nextLock.source.pin.commit, '1111111111111111111111111111111111111111')
        const nextSkeleton = JSON.parse(fs.readFileSync(fixture.skeletonPath, 'utf8'))
        assert.ok(nextSkeleton.resources.zillizcloud_byoc)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh: apply with a real meta tree reconciles fragments and writes the lock last', async () => {
    const fixture = await setupFixture({nextResources: ['zillizcloud_cluster']})
    const metaDir = path.join(fixture.root, 'meta')
    const lockPath = path.join(metaDir, 'upstream', 'terraform-upstream-lock.json')
    const skeletonPath = path.join(metaDir, 'upstream', 'terraform-upstream-skeleton.json')
    fs.mkdirSync(path.dirname(lockPath), {recursive: true})
    fs.copyFileSync(fixture.lockPath, lockPath)
    fs.copyFileSync(fixture.skeletonPath, skeletonPath)
    const projection = await loadProjection()
    const schema = makeSchema(['zillizcloud_cluster'])
    schema.provider_schemas['registry.terraform.io/zilliztech/zillizcloud'].data_source_schemas = {
        zillizcloud_cluster: {version: 0, block: {attributes: {id: {type: 'string', computed: true}}}},
    }
    const projected = projection.projectSchema(schema)
    const page = (kind, name, entry, order) => ({
        schemaVersion: '1.0',
        kind,
        name,
        title: kind === 'provider' ? 'zillizcloud Provider' : kind === 'resource' ? `${name} (Resource)` : `${name} (Data Source)`,
        slug: kind === 'provider' ? '/terraform' : `/terraform/${kind === 'resource' ? 'resources' : 'data-sources'}/${name}`,
        file: kind === 'provider' ? 'index.md' : `${kind === 'resource' ? 'resources' : 'data-sources'}/${name}.md`,
        order,
        summary: `${name} summary`,
        lifecycle: {beta: false, addedSince: false},
        attributes: entry.attributes,
        ...(entry.blocks ? {blocks: entry.blocks} : {}),
    })
    fs.mkdirSync(path.join(metaDir, 'resources'), {recursive: true})
    fs.mkdirSync(path.join(metaDir, 'data-sources'), {recursive: true})
    fs.writeFileSync(path.join(metaDir, 'categories.json'), `${JSON.stringify({
        schemaVersion: '1.0',
        landing: {documentId: 'terraform/index', labels: {en: 'zillizcloud Provider', 'zh-CN': 'zillizcloud Provider'}},
        categories: [
            {dir: 'resources', labels: {en: 'Resources', 'zh-CN': '资源'}},
            {dir: 'data-sources', labels: {en: 'Data Sources', 'zh-CN': '数据源'}},
        ],
    }, null, 2)}\n`)
    fs.writeFileSync(path.join(metaDir, 'provider.json'), `${JSON.stringify(page('provider', 'zillizcloud', projected.provider, 0), null, 2)}\n`)
    fs.writeFileSync(path.join(metaDir, 'resources', 'zillizcloud_cluster.json'), `${JSON.stringify({...page('resource', 'zillizcloud_cluster', projected.resources.zillizcloud_cluster, 1), summary: 'Reviewed cluster summary'}, null, 2)}\n`)
    fs.writeFileSync(path.join(metaDir, 'data-sources', 'zillizcloud_cluster.json'), `${JSON.stringify(page('data-source', 'zillizcloud_cluster', projected.dataSources.zillizcloud_cluster, 1), null, 2)}\n`)
    fs.writeFileSync(path.join(metaDir, 'fragment-inventory.json'), `${JSON.stringify({schemaVersion: '1.0', pageCount: 0, locales: {}, pages: []}, null, 2)}\n`)
    fs.mkdirSync(path.join(metaDir, 'i18n'), {recursive: true})
    fs.writeFileSync(path.join(metaDir, 'i18n', 'zh-CN.json'), `${JSON.stringify({
        locale: 'zh-CN',
        summaries: {
            '/terraform': '提供商概览。',
            '/terraform/resources/zillizcloud_cluster': '集群资源。',
            '/terraform/data-sources/zillizcloud_cluster': '集群数据源。',
        },
        descriptions: {},
    }, null, 2)}\n`)
    fs.writeFileSync(skeletonPath, `${JSON.stringify(projection.skeletonFromProjection(projected), null, 2)}\n`)
    try {
        const report = await runRefresh({
            lockPath,
            skeletonPath,
            metaDir,
            outDir: fixture.outDir,
            apply: true,
            platform: 'linux_amd64',
            fetchImpl: fixture.fetchImpl,
            exec: async (bin, args) => {
                if (bin === 'terraform') {
                    const next = makeSchema(['zillizcloud_cluster'])
                    next.provider_schemas['registry.terraform.io/zilliztech/zillizcloud'].data_source_schemas = schema.provider_schemas['registry.terraform.io/zilliztech/zillizcloud'].data_source_schemas
                    return {stdout: JSON.stringify(next), stderr: ''}
                }
                return fixture.exec(bin, args)
            },
            now: new Date('2026-12-14T00:00:00Z'),
        })
        assert.equal(report.status, 'applied')
        assert.equal(JSON.parse(fs.readFileSync(path.join(metaDir, 'resources', 'zillizcloud_cluster.json'), 'utf8')).summary, 'Reviewed cluster summary')
        assert.equal(JSON.parse(fs.readFileSync(path.join(metaDir, 'i18n', 'zh-CN.json'), 'utf8')).summaries['/terraform'], '提供商概览。')
        const lockStat = fs.statSync(lockPath)
        const fragmentStat = fs.statSync(path.join(metaDir, 'resources', 'zillizcloud_cluster.json'))
        assert.ok(lockStat.mtimeMs >= fragmentStat.mtimeMs)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh: apply fails closed when zh overlay is missing and leaves the meta tree untouched', async () => {
    const fixture = await setupFixture({nextResources: ['zillizcloud_cluster']})
    const metaDir = path.join(fixture.root, 'meta')
    const lockPath = path.join(metaDir, 'upstream', 'terraform-upstream-lock.json')
    const skeletonPath = path.join(metaDir, 'upstream', 'terraform-upstream-skeleton.json')
    fs.mkdirSync(path.dirname(lockPath), {recursive: true})
    fs.copyFileSync(fixture.lockPath, lockPath)
    fs.copyFileSync(fixture.skeletonPath, skeletonPath)
    const projection = await loadProjection()
    const schema = makeSchema(['zillizcloud_cluster'])
    schema.provider_schemas['registry.terraform.io/zilliztech/zillizcloud'].data_source_schemas = {
        zillizcloud_cluster: {version: 0, block: {attributes: {id: {type: 'string', computed: true}}}},
    }
    const projected = projection.projectSchema(schema)
    const page = (kind, name, entry, order) => ({
        schemaVersion: '1.0', kind, name,
        title: kind === 'provider' ? 'zillizcloud Provider' : kind === 'resource' ? `${name} (Resource)` : `${name} (Data Source)`,
        slug: kind === 'provider' ? '/terraform' : `/terraform/${kind === 'resource' ? 'resources' : 'data-sources'}/${name}`,
        file: kind === 'provider' ? 'index.md' : `${kind === 'resource' ? 'resources' : 'data-sources'}/${name}.md`,
        order, summary: `${name} summary`, lifecycle: {beta: false, addedSince: false}, attributes: entry.attributes,
        ...(entry.blocks ? {blocks: entry.blocks} : {}),
    })
    fs.mkdirSync(path.join(metaDir, 'resources'), {recursive: true})
    fs.mkdirSync(path.join(metaDir, 'data-sources'), {recursive: true})
    fs.writeFileSync(path.join(metaDir, 'categories.json'), `${JSON.stringify({
        schemaVersion: '1.0',
        landing: {documentId: 'terraform/index', labels: {en: 'zillizcloud Provider', 'zh-CN': 'zillizcloud Provider'}},
        categories: [
            {dir: 'resources', labels: {en: 'Resources', 'zh-CN': '资源'}},
            {dir: 'data-sources', labels: {en: 'Data Sources', 'zh-CN': '数据源'}},
        ],
    }, null, 2)}\n`)
    fs.writeFileSync(path.join(metaDir, 'provider.json'), `${JSON.stringify(page('provider', 'zillizcloud', projected.provider, 0), null, 2)}\n`)
    fs.writeFileSync(path.join(metaDir, 'resources', 'zillizcloud_cluster.json'), `${JSON.stringify(page('resource', 'zillizcloud_cluster', projected.resources.zillizcloud_cluster, 1), null, 2)}\n`)
    fs.writeFileSync(path.join(metaDir, 'data-sources', 'zillizcloud_cluster.json'), `${JSON.stringify(page('data-source', 'zillizcloud_cluster', projected.dataSources.zillizcloud_cluster, 1), null, 2)}\n`)
    fs.writeFileSync(path.join(metaDir, 'fragment-inventory.json'), `${JSON.stringify({schemaVersion: '1.0', pageCount: 0, locales: {}, pages: []}, null, 2)}\n`)
    fs.writeFileSync(skeletonPath, `${JSON.stringify(projection.skeletonFromProjection(projected), null, 2)}\n`)
    const lockBefore = fs.readFileSync(lockPath, 'utf8')
    try {
        await assert.rejects(
            () => runRefresh({
                lockPath, skeletonPath, metaDir, outDir: fixture.outDir, apply: true,
                platform: 'linux_amd64', fetchImpl: fixture.fetchImpl, exec: fixture.exec,
                now: new Date('2026-12-14T00:00:00Z'),
                translation: {env: {}},
            }),
            /TRANSLATION_INCOMPLETE/,
        )
        assert.equal(fs.readFileSync(lockPath, 'utf8'), lockBefore)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh: refuses pre-release targets (D10) and downgrades', async () => {
    const fixture = await setupFixture()
    try {
        await assert.rejects(
            () => runRefresh({
                lockPath: fixture.lockPath,
                skeletonPath: fixture.skeletonPath,
                targetVersion: '0.6.48-rc1',
                platform: 'linux_amd64',
                fetchImpl: fixture.fetchImpl,
                exec: fixture.exec,
            }),
            /TERRAFORM_UPSTREAM_RELEASE_INVALID/,
        )
        await assert.rejects(
            () => runRefresh({
                lockPath: fixture.lockPath,
                skeletonPath: fixture.skeletonPath,
                targetVersion: '0.6.46',
                platform: 'linux_amd64',
                fetchImpl: async () => ({
                    ok: true,
                    status: 200,
                    headers: new Headers(),
                    json: async () => [{name: 'v0.6.46', commit: {sha: '2222222222222222222222222222222222222222'}}],
                }),
                exec: fixture.exec,
            }),
            /TERRAFORM_UPSTREAM_RELEASE_OLDER/,
        )
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('agent stage off keeps Terraform refresh outputs byte-identical to a run without the agent', async () => {
    const first = await setupFixture({nextResources: ['zillizcloud_cluster']})
    const second = await setupFixture({nextResources: ['zillizcloud_cluster']})
    try {
        const common = fixture => ({
            lockPath: fixture.lockPath,
            skeletonPath: fixture.skeletonPath,
            outDir: fixture.outDir,
            apply: true,
            platform: 'linux_amd64',
            fetchImpl: fixture.fetchImpl,
            exec: fixture.exec,
            now: new Date('2026-12-14T00:00:00Z'),
        })
        const baseline = await runRefresh(common(first))
        const withOff = await runRefresh({...common(second), agent: {env: {}, artifactDir: path.join(second.root, 'agent-out')}})
        assert.equal(withOff.narrative?.agent, undefined)
        assert.equal(withOff.agent, undefined)
        assert.deepEqual(withOff, baseline)
        assert.equal(fs.readFileSync(second.lockPath, 'utf8'), fs.readFileSync(first.lockPath, 'utf8'))
        assert.equal(fs.readFileSync(second.skeletonPath, 'utf8'), fs.readFileSync(first.skeletonPath, 'utf8'))
        assert.equal(fs.readFileSync(path.join(second.outDir, 'refresh-plan.json'), 'utf8'), fs.readFileSync(path.join(first.outDir, 'refresh-plan.json'), 'utf8'))
        assert.equal(fs.readFileSync(path.join(second.outDir, 'refresh-plan.md'), 'utf8'), fs.readFileSync(path.join(first.outDir, 'refresh-plan.md'), 'utf8'))
        assert.equal(fs.existsSync(path.join(second.root, 'agent-out')), false)
    } finally {
        fs.rmSync(first.root, {recursive: true, force: true})
        fs.rmSync(second.root, {recursive: true, force: true})
    }
})

test('enabled Terraform prose-patch agent applies on staged pages, renders the PR section and installs decisions store', async () => {
    const fixture = await setupFixture({nextResources: ['zillizcloud_cluster']})
    const metaDir = path.join(fixture.root, 'meta')
    const lockPath = path.join(metaDir, 'upstream', 'terraform-upstream-lock.json')
    const skeletonPath = path.join(metaDir, 'upstream', 'terraform-upstream-skeleton.json')
    fs.mkdirSync(path.dirname(lockPath), {recursive: true})
    fs.copyFileSync(fixture.lockPath, lockPath)
    fs.copyFileSync(fixture.skeletonPath, skeletonPath)
    const projection = await loadProjection()
    const schema = makeSchema(['zillizcloud_cluster'])
    const projected = projection.projectSchema(schema)
    const page = (kind, name, entry, order, summary) => ({
        schemaVersion: '1.0', kind, name,
        title: kind === 'provider' ? 'zillizcloud Provider' : `${name} (Resource)`,
        slug: kind === 'provider' ? '/terraform' : `/terraform/resources/${name}`,
        file: kind === 'provider' ? 'index.md' : `resources/${name}.md`,
        order, summary, lifecycle: {beta: false, addedSince: false},
        ...(entry.blocks ? {blocks: entry.blocks} : {}),
        attributes: entry.attributes,
    })
    fs.mkdirSync(path.join(metaDir, 'resources'), {recursive: true})
    fs.writeFileSync(path.join(metaDir, 'categories.json'), `${JSON.stringify({
        schemaVersion: '1.0',
        landing: {documentId: 'terraform/index', labels: {en: 'zillizcloud Provider', 'zh-CN': 'zillizcloud Provider'}},
        categories: [{dir: 'resources', labels: {en: 'Resources', 'zh-CN': '资源'}}],
    }, null, 2)}\n`)
    fs.writeFileSync(path.join(metaDir, 'provider.json'), `${JSON.stringify(page('provider', 'zillizcloud', projected.provider, 0, 'Provider summary'), null, 2)}\n`)
    fs.writeFileSync(path.join(metaDir, 'resources', 'zillizcloud_cluster.json'), `${JSON.stringify(page('resource', 'zillizcloud_cluster', projected.resources.zillizcloud_cluster, 1, 'Reviewed cluster summary'), null, 2)}\n`)
    fs.writeFileSync(path.join(metaDir, 'fragment-inventory.json'), `${JSON.stringify({schemaVersion: '1.0', pageCount: 0, locales: {}, pages: []}, null, 2)}\n`)
    fs.mkdirSync(path.join(metaDir, 'i18n'), {recursive: true})
    const descriptions = {}
    const collect = attributes => {
        for (const attribute of attributes || []) {
            if (attribute.description) descriptions[attribute.description] = '译文'
            if (attribute.attributes) collect(attribute.attributes)
            if (attribute.blocks) collect(attribute.blocks)
        }
    }
    collect(projected.provider.attributes)
    collect(projected.resources.zillizcloud_cluster.attributes)
    fs.writeFileSync(path.join(metaDir, 'i18n', 'zh-CN.json'), `${JSON.stringify({
        locale: 'zh-CN',
        summaries: {'/terraform': '提供商概览。', '/terraform/resources/zillizcloud_cluster': '集群资源。'},
        descriptions,
    }, null, 2)}\n`)
    fs.writeFileSync(skeletonPath, `${JSON.stringify(projection.skeletonFromProjection(projected), null, 2)}\n`)

    const agentCalls = []
    const translationCalls = []
    try {
        const report = await runRefresh({
            lockPath,
            skeletonPath,
            metaDir,
            outDir: fixture.outDir,
            apply: true,
            platform: 'linux_amd64',
            fetchImpl: fixture.fetchImpl,
            exec: fixture.exec,
            now: new Date('2026-12-14T00:00:00Z'),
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
        assert.equal(report.status, 'applied')
        assert.equal(agentCalls.length, 1)
        assert.equal(report.narrative.agent.status, 'apply')
        assert.equal(report.narrative.agent.counts.applied, 1)
        assert.equal(report.narrative.agentDecisionStore.written, 1)
        assert.ok(translationCalls.some(call => call.includes('/terraform/resources/zillizcloud_cluster summary')))
        const installed = JSON.parse(fs.readFileSync(path.join(metaDir, 'resources', 'zillizcloud_cluster.json'), 'utf8'))
        assert.equal(installed.summary, 'Managed Zilliz Cloud cluster.')
        assert.equal(installed.attributes.find(attribute => attribute.name === 'name').description, 'The cluster display name.')
        const overlay = JSON.parse(fs.readFileSync(path.join(metaDir, 'i18n', 'zh-CN.json'), 'utf8'))
        assert.equal(overlay.summaries['/terraform/resources/zillizcloud_cluster'], '译:Managed Zilliz Cloud cluster.')
        // PR-9 (H13): apply migrates the overlay to identity keys; the
        // agent-updated attribute follows its stable page/attribute identity.
        assert.equal(overlay.identityDescriptions, true)
        assert.equal(overlay.descriptions['/terraform/resources/zillizcloud_cluster#name'], '译:The cluster display name.')
        const decisionsPath = path.join(metaDir, 'upstream', 'decisions.jsonl')
        const records = fs.readFileSync(decisionsPath, 'utf8').trim().split('\n').map(line => JSON.parse(line))
        assert.equal(records.length, 1)
        assert.equal(records[0].lane, 'terraform')
        assert.equal(records[0].outcome, 'applied')
        for (const artifact of ['agent-report.json', 'agent-candidates.json', 'agent-decisions.jsonl', 'prose-patch.proposals.json']) {
            assert.equal(fs.existsSync(path.join(fixture.outDir, artifact)), true, artifact)
        }
        const markdown = renderRefreshReportMarkdown(report)
        assert.match(markdown, /### Agent \(prose-patch\)/)
        assert.match(markdown, /applied: `resource:zillizcloud_cluster`/)
        assert.match(markdown, /prose-patch agent applied entries/)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('diffSkeletons reports added, removed, changed resources and provider changes', () => {
    const diff = diffSkeletons(
        {provider: {a: 1}, resources: {r1: {x: 1}, r2: {x: 1}}, dataSources: {}},
        {provider: {a: 2}, resources: {r1: {x: 2}, r3: {x: 1}}, dataSources: {d1: {}}},
    )
    assert.equal(diff.providerChanged, true)
    assert.deepEqual(diff.resources, {added: ['r3'], removed: ['r2'], changed: ['r1']})
    assert.deepEqual(diff.dataSources, {added: ['d1'], removed: [], changed: []})
})
