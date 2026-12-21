'use strict'

// Offline contract tests for the REST zh-CN titles proposal stage (PR-9/H13):
// injected fake clients only, zero network and zero paid calls.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
    buildTitlesPendingArtifact,
    collectRestTitlesState,
    deterministicTitleProposals,
    englishSlugOf,
    proposeRestTitles,
} = require('./titles-proposals')

function writeSpecFixture(root, operations, {tags = [{name: 'cluster'}]} = {}) {
    fs.mkdirSync(root, {recursive: true})
    const document = {
        openapi: '3.0.0',
        info: {title: 'fixture', version: '1.0.0'},
        tags,
        paths: {},
    }
    for (const operation of operations) {
        document.paths[operation.url] = {
            ...(document.paths[operation.url] ?? {}),
            [operation.method]: {
                tags: ['cluster'],
                summary: operation.summary,
                ...(operation.zhSummary ? {'x-i18n': {'zh-CN': {summary: operation.zhSummary}}} : {}),
                responses: {200: {description: 'ok'}},
            },
        }
    }
    const file = '01-fixture-operations.json'
    fs.writeFileSync(path.join(root, file), `${JSON.stringify(document, null, 2)}\n`)
    return {file, document}
}

function fixtureTitles() {
    return {'查看集群': 'list-clusters'}
}

function fakeTitleClient(translated) {
    const calls = []
    return {
        calls,
        model: 'test-model',
        async decide({system, user}) {
            const parsed = JSON.parse(user)
            const items = parsed.items || []
            calls.push({system, items})
            return JSON.stringify({
                translations: items.map(item => ({
                    id: item.id,
                    translation: typeof translated === 'function' ? translated(item.text, item) : translated,
                })),
            })
        },
    }
}

test('englishSlugOf mirrors the generator derivation', () => {
    assert.equal(englishSlugOf('List cloud providers'), 'list-cloud-providers')
    assert.equal(englishSlugOf('Describe Cluster (V2)'), 'describe-cluster-v2')
    assert.equal(englishSlugOf('Create & attach'), 'create-and-attach')
})

test('collectRestTitlesState finds no missing mappings on a fully mapped fixture', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rest-titles-clean-'))
    writeSpecFixture(root, [
        {method: 'get', url: '/clusters', summary: 'List clusters', zhSummary: '查看集群'},
    ])
    const titles = {'查看集群': 'list-clusters'}
    const state = collectRestTitlesState({openapiDir: root, titles})
    assert.equal(state.descriptors.length, 1)
    assert.equal(state.missing.length, 0)
    assert.equal(state.conflicts.length, 0)
    assert.equal(buildTitlesPendingArtifact(state).complete, true)
})

test('report mode lists missing mappings per key without model calls or writes', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rest-titles-report-'))
    writeSpecFixture(root, [
        {method: 'get', url: '/clusters', summary: 'List clusters', zhSummary: '查看集群'},
        {method: 'post', url: '/vectors/search', summary: 'Search vectors', zhSummary: '搜索向量'},
        {method: 'post', url: '/jobs', summary: 'Create job'},
    ])
    const titles = {'查看集群': 'list-clusters'}
    const before = fs.readFileSync(path.join(root, '01-fixture-operations.json'), 'utf8')
    let called = 0
    const {report, titlesAfter} = await proposeRestTitles({
        openapiDir: root,
        titles,
        mode: 'report',
        client: {model: 'x', async decide() { called += 1; throw new Error('must not call report mode') }},
    })
    assert.equal(called, 0)
    assert.equal(report.pages, 3)
    assert.equal(report.missing, 2)
    assert.equal(report.complete, false)
    assert.equal(report.pending.locale, 'zh-CN')
    assert.equal(report.pending.scope, 'titles')
    assert.deepEqual(report.pending.pending.map(entry => entry.key).sort(), ['titles|post /jobs', 'titles|post /vectors/search'])
    assert.equal(report.pending.pending.every(entry => entry.reason === 'missing'), true)
    assert.deepEqual(titlesAfter, titles, 'report mode never writes titles')
    assert.equal(fs.readFileSync(path.join(root, '01-fixture-operations.json'), 'utf8'), before, 'report mode never writes fragments')
})

test('deterministic proposals cover operations that already carry a zh summary', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rest-titles-det-'))
    writeSpecFixture(root, [
        {method: 'post', url: '/vectors/search', summary: 'Search vectors', zhSummary: '搜索向量'},
    ])
    const state = collectRestTitlesState({openapiDir: root, titles: {}})
    const proposals = deterministicTitleProposals(state)
    assert.deepEqual(proposals, [{
        key: 'titles|post /vectors/search',
        file: '01-fixture-operations.json',
        method: 'post',
        url: '/vectors/search',
        zhTitle: '搜索向量',
        slug: 'search-vectors',
        source: 'deterministic',
    }])
})

test('apply mode lands deterministic mappings without model calls and updates titles.json bytes', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rest-titles-apply-'))
    writeSpecFixture(root, [
        {method: 'get', url: '/clusters', summary: 'List clusters', zhSummary: '查看集群'},
        {method: 'post', url: '/snapshots', summary: 'Create snapshot', zhSummary: '创建快照'},
    ])
    const titles = {'查看集群': 'list-clusters'}
    let called = 0
    const {report, titlesAfter} = await proposeRestTitles({
        openapiDir: root,
        titles,
        mode: 'apply',
        client: {model: 'x', async decide() { called += 1; throw new Error('must not call for deterministic proposals') }},
    })
    assert.equal(called, 0)
    assert.equal(report.complete, true)
    assert.deepEqual(titlesAfter['创建快照'], 'create-snapshot')
    assert.deepEqual(report.writtenTitles, [{zhTitle: '创建快照', slug: 'create-snapshot'}])
    assert.deepEqual(report.writtenFragments, [], 'deterministic proposals never touch fragments')
})

test('apply mode proposes model zh titles, writes x-i18n.zh-CN.summary, and serializes canonically', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rest-titles-model-'))
    const {file} = writeSpecFixture(root, [
        {method: 'post', url: '/jobs', summary: 'Create job'},
    ])
    const client = fakeTitleClient(() => '创建作业')
    const {report, titlesAfter} = await proposeRestTitles({
        openapiDir: root,
        titles: fixtureTitles(),
        mode: 'apply',
        client,
    })
    assert.equal(client.calls.length, 1)
    assert.deepEqual(titlesAfter, {'查看集群': 'list-clusters', '创建作业': 'create-job'})
    assert.equal(report.writtenTitles.length, 1)
    assert.equal(report.modelProposals.length, 1)
    assert.equal(report.modelProposals[0].source, 'model')
    const written = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'))
    assert.equal(written.paths['/jobs'].post['x-i18n']['zh-CN'].summary, '创建作业')
    // The fragment bytes stay canonical (rest-upstream-format gate).
    assert.equal(fs.readFileSync(path.join(root, file), 'utf8'), `${JSON.stringify(written, null, 2)}\n`)
    // The zh page title now resolves: a second run reports nothing missing.
    const rerun = await proposeRestTitles({openapiDir: root, titles: titlesAfter, mode: 'report'})
    assert.equal(rerun.report.missing, 0)
    assert.equal(rerun.report.complete, true)
})

test('apply mode fails closed when the model leaves a title proposal pending', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rest-titles-fail-'))
    writeSpecFixture(root, [{method: 'post', url: '/jobs', summary: 'Create job'}])
    await assert.rejects(
        () => proposeRestTitles({
            openapiDir: root,
            titles: fixtureTitles(),
            mode: 'apply',
            client: {model: 'x', async decide() { throw new Error('gateway down') }},
        }),
        /REST_TITLES_TRANSLATION_INCOMPLETE|gateway down|AGENT_/u,
    )
})

test('apply mode fails closed on conflicting zh titles and on slugs already claimed by another title', async () => {
    // Same zh summary, two different slugs: not auto-resolvable.
    const conflictRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'rest-titles-conflict-'))
    writeSpecFixture(conflictRoot, [
        {method: 'post', url: '/jobs/a', summary: 'Create job alpha'},
        {method: 'post', url: '/jobs/b', summary: 'Create job beta'},
    ])
    const conflictClient = fakeTitleClient(() => '创建作业')
    await assert.rejects(
        () => proposeRestTitles({openapiDir: conflictRoot, titles: fixtureTitles(), mode: 'apply', client: conflictClient}),
        /REST_TITLES_CONFLICT/,
    )
    // The derived slug is already claimed by a different mapping.
    const slugRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'rest-titles-slug-'))
    writeSpecFixture(slugRoot, [{method: 'post', url: '/clusters/x', summary: 'List clusters'}])
    await assert.rejects(
        () => proposeRestTitles({openapiDir: slugRoot, titles: fixtureTitles(), mode: 'apply', client: fakeTitleClient(() => '新标题')}),
        /REST_TITLES_CONFLICT/,
    )
})

test('report mode lists conflicts without failing and without writing', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rest-titles-conflict-report-'))
    writeSpecFixture(root, [
        {method: 'post', url: '/jobs/a', summary: 'Create job alpha', zhSummary: '创建作业'},
        {method: 'post', url: '/jobs/b', summary: 'Create job beta', zhSummary: '创建作业'},
    ])
    const {report, titlesAfter} = await proposeRestTitles({openapiDir: root, titles: fixtureTitles(), mode: 'report'})
    assert.equal(report.conflicts.length, 1)
    assert.match(report.conflicts[0].detail, /decide the mapping by hand/)
    assert.deepEqual(titlesAfter, fixtureTitles())
})
