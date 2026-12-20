'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {loadFragmentGroups} = require('../cliFragments')
const {installCliMetaTree, reconcileCliFragments} = require('./cliFragmentReconcile')

function tempDir(prefix) {
    return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function writeJson(file, value) {
    fs.mkdirSync(path.dirname(file), {recursive: true})
    fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
}

function command(overrides = {}) {
    return {
        command: 'zilliz cluster list',
        h1: 'list',
        dir: 'CloudManagement/CloudManagement-Cluster',
        baseName: 'Cluster-list',
        slug: '/cli/cli/Cluster-list',
        sidebarLabel: 'list',
        title: 'list | Cloud',
        order: 1,
        lifecycle: {addedSince: 'v2.0.x', lastModified: false, deprecatedSince: false, beta: false},
        summary: 'Lists clusters.',
        synopsis: 'zilliz cluster list\n[--output <value>]',
        examples: 'zilliz cluster list',
        options: [
            {kind: 'option', flag: '--output', aliases: [], type: 'string', required: false, requiredUnless: null, description: '    Output format.'},
        ],
        'x-i18n': {
            'zh-CN': {summary: '列出集群。', options: {'--output': '    输出格式。'}},
            'ja-JP': {summary: 'クラスターを一覧します。', options: {'--output': '    出力形式。'}},
        },
        ...overrides,
    }
}

function writeMeta(root, commands = [command()]) {
    writeJson(path.join(root, 'categories.json'), {
        schemaVersion: '1.0',
        landing: {documentId: 'cli/cli/Overview', labels: {en: 'Overview', 'zh-CN': '概述'}},
        categories: [{label: 'Cloud Management', dir: 'CloudManagement', groups: [{label: 'Cluster', dir: 'CloudManagement-Cluster'}]}],
    })
    writeJson(path.join(root, 'commands', 'CloudManagement-Cluster.json'), {
        schemaVersion: '1.0',
        category: 'CloudManagement',
        group: 'Cluster',
        commands,
    })
    writeJson(path.join(root, 'fragment-inventory.json'), {schemaVersion: '1.0', pageCount: 0, locales: {}, pages: []})
    fs.mkdirSync(path.join(root, 'upstream'), {recursive: true})
}

function leaf(name, parent, extra = {}) {
    return {
        name,
        path: [...parent, name],
        hidden: false,
        help: `${name} help`,
        params: [],
        subcommands: [],
        ...extra,
    }
}

function skeleton(leaves) {
    return {
        schemaVersion: '1.0',
        source: {repository: 'zilliztech/zilliz-cloud', commit: 'a'.repeat(40), paths: ['vdc/zilliz-cli'], release: '2.0.6'},
        cli: {
            name: 'zilliz',
            entrypoint: 'zilliz_cli.cli:main',
            commands: [{
                name: 'zilliz',
                path: ['zilliz'],
                hidden: false,
                help: null,
                params: [],
                subcommands: [{
                    name: 'cluster',
                    path: ['zilliz', 'cluster'],
                    hidden: false,
                    help: null,
                    params: [],
                    subcommands: leaves,
                }],
            }],
        },
    }
}

test('surviving commands keep reviewed prose and i18n while mechanical option flags follow the skeleton', () => {
    const metaRoot = tempDir('cli-reconcile-')
    const stageRoot = path.join(tempDir('cli-reconcile-stage-'), 'meta')
    writeMeta(metaRoot)
    const report = reconcileCliFragments({
        metaRoot,
        skeleton: skeleton([leaf('list', ['zilliz', 'cluster'], {
            params: [{name: 'output', opts: ['--output'], kind: 'option', type: 'string', required: true, hidden: false, requiredUnless: null}],
        })]),
        version: '2.0.6',
        generatedAt: '2026-12-20T00:00:00Z',
        stageRoot,
    })
    const {groups} = loadFragmentGroups(path.join(stageRoot, 'commands'))
    const surviving = groups[0].commands[0]
    assert.equal(surviving.summary, 'Lists clusters.')
    assert.equal(surviving.examples, 'zilliz cluster list')
    assert.equal(surviving['x-i18n']['zh-CN'].summary, '列出集群。')
    assert.equal(surviving.options[0].required, true)
    assert.equal(report.preservedCommands, 1)
    assert.deepEqual(report.seededCommands, [])
    assert.equal(report.translationsComplete, true)
    assert.equal(report.generation.pages, 1)
})

test('new documentable commands are seeded and pending x-i18n keys are listed', () => {
    const metaRoot = tempDir('cli-reconcile-')
    const stageRoot = path.join(tempDir('cli-reconcile-stage-'), 'meta')
    writeMeta(metaRoot)
    const report = reconcileCliFragments({
        metaRoot,
        skeleton: skeleton([
            leaf('list', ['zilliz', 'cluster']),
            leaf('describe', ['zilliz', 'cluster']),
        ]),
        version: '2.0.6',
        generatedAt: '2026-12-20T00:00:00Z',
        stageRoot,
    })
    assert.deepEqual(report.seededCommands, ['zilliz cluster describe'])
    assert.ok(report.pendingTranslations.includes('zilliz cluster describe zh-CN summary'))
    assert.equal(report.translationsComplete, false)
    const seeded = loadFragmentGroups(path.join(stageRoot, 'commands')).groups[0].commands.find(item => item.command === 'zilliz cluster describe')
    assert.equal(seeded.summary, 'describe help')
    assert.equal(seeded.baseName, 'Cluster-describe')
})

test('hidden commands stay ledger-gated and new unmapped groups fail closed', () => {
    const metaRoot = tempDir('cli-reconcile-')
    const stageRoot = path.join(tempDir('cli-reconcile-stage-'), 'meta')
    writeMeta(metaRoot)
    const hidden = reconcileCliFragments({
        metaRoot,
        skeleton: skeleton([
            leaf('list', ['zilliz', 'cluster']),
            leaf('secret', ['zilliz', 'cluster'], {hidden: true}),
        ]),
        version: '2.0.6',
        generatedAt: '2026-12-20T00:00:00Z',
        stageRoot,
    })
    assert.deepEqual(hidden.skippedHiddenCommands, ['zilliz cluster secret'])
    assert.deepEqual(hidden.seededCommands, [])

    const unmappedRoot = tempDir('cli-reconcile-unmapped-')
    writeMeta(unmappedRoot)
    assert.throws(
        () => reconcileCliFragments({
            metaRoot: unmappedRoot,
            skeleton: {
                ...skeleton([leaf('list', ['zilliz', 'cluster'])]),
                cli: {
                    name: 'zilliz',
                    entrypoint: 'zilliz_cli.cli:main',
                    commands: [{
                        name: 'zilliz',
                        path: ['zilliz'],
                        hidden: false,
                        help: null,
                        params: [],
                        subcommands: [
                            {
                                name: 'cluster',
                                path: ['zilliz', 'cluster'],
                                hidden: false,
                                help: null,
                                params: [],
                                subcommands: [leaf('list', ['zilliz', 'cluster'])],
                            },
                            {
                                name: 'widget',
                                path: ['zilliz', 'widget'],
                                hidden: false,
                                help: null,
                                params: [],
                                subcommands: [leaf('list', ['zilliz', 'widget'])],
                            },
                        ],
                    }],
                },
            },
            version: '2.0.6',
            generatedAt: '2026-12-20T00:00:00Z',
            stageRoot: path.join(tempDir('cli-reconcile-unmapped-stage-'), 'meta'),
        }),
        /CLI_UPSTREAM_GROUP_UNMAPPED/,
    )
})

test('reconciling the committed tree against the pinned skeleton preserves reviewed narrative and documented flags', () => {
    const metaRoot = path.join(__dirname, '..', 'meta')
    const skeleton = JSON.parse(fs.readFileSync(path.join(metaRoot, 'upstream', 'cli-upstream-skeleton.json'), 'utf8'))
    const ledger = JSON.parse(fs.readFileSync(path.join(metaRoot, 'upstream', 'ledger.json'), 'utf8'))
    const stageRoot = path.join(tempDir('cli-reconcile-committed-'), 'meta')
    const report = reconcileCliFragments({
        metaRoot,
        skeleton,
        ledger,
        version: skeleton.source.release,
        generatedAt: '2026-12-20T00:00:00Z',
        stageRoot,
    })
    assert.deepEqual(report.seededCommands, [])
    assert.deepEqual(report.removedCommands, [])
    assert.deepEqual(report.seededOptions, [])
    assert.equal(report.translationsComplete, true)
    const before = loadFragmentGroups(path.join(metaRoot, 'commands'))
    const after = loadFragmentGroups(path.join(stageRoot, 'commands'))
    const afterByCommand = new Map(after.groups.flatMap(group => group.commands.map(command => [command.command, command])))
    assert.equal(afterByCommand.size, before.commandsByPath.size)
    for (const group of before.groups) {
        for (const previous of group.commands) {
            const next = afterByCommand.get(previous.command)
            assert.equal(next.summary, previous.summary, previous.command)
            assert.equal(next.title, previous.title, previous.command)
            assert.equal(next.order, previous.order, previous.command)
            assert.equal(next.examples, previous.examples, previous.command)
            assert.equal(next['x-i18n']['zh-CN'].summary, previous['x-i18n']['zh-CN'].summary, previous.command)
            assert.deepEqual((next.options || []).map(option => option.flag), (previous.options || []).map(option => option.flag), previous.command)
        }
    }
    assert.equal(
        fs.readFileSync(path.join(stageRoot, 'fragment-inventory.json'), 'utf8'),
        fs.readFileSync(path.join(metaRoot, 'fragment-inventory.json'), 'utf8'),
    )
})

test('surviving commands do not auto-document inherited globals or factory flags', () => {
    const metaRoot = tempDir('cli-reconcile-globals-')
    const stageRoot = path.join(tempDir('cli-reconcile-globals-stage-'), 'meta')
    writeMeta(metaRoot, [command({
        options: [
            {kind: 'option', flag: '--output', aliases: [], type: 'string', required: false, requiredUnless: null, description: '    Output format.'},
        ],
    })])
    const report = reconcileCliFragments({
        metaRoot,
        skeleton: skeleton([leaf('list', ['zilliz', 'cluster'], {
            params: [
                {name: 'output', opts: ['--output'], kind: 'option', type: 'string', required: false, hidden: false, requiredUnless: null},
                {name: 'api_key', opts: ['--api-key'], kind: 'option', type: 'string', required: false, hidden: false, requiredUnless: null},
                {name: 'wait', opts: ['--wait'], kind: 'option', type: 'boolean', required: false, hidden: false, requiredUnless: null},
            ],
        })]),
        version: '2.0.6',
        generatedAt: '2026-12-20T00:00:00Z',
        stageRoot,
    })
    const surviving = loadFragmentGroups(path.join(stageRoot, 'commands')).groups[0].commands[0]
    assert.deepEqual(surviving.options.map(option => option.flag), ['--output'])
    assert.deepEqual(report.seededOptions, [])
})

test('install writes fragments and inventory before the lock', () => {
    const from = tempDir('cli-install-from-')
    const to = tempDir('cli-install-to-')
    writeMeta(from)
    writeMeta(to)
    const lockPath = path.join(to, 'upstream', 'cli-upstream-lock.json')
    writeJson(path.join(from, 'upstream', 'cli-upstream-skeleton.json'), {schemaVersion: '1.0'})
    installCliMetaTree({
        from,
        to,
        lockPath,
        lock: {schemaVersion: '1.0', sources: []},
    })
    assert.equal(JSON.parse(fs.readFileSync(lockPath, 'utf8')).schemaVersion, '1.0')
    assert.ok(fs.existsSync(path.join(to, 'fragment-inventory.json')))
})
