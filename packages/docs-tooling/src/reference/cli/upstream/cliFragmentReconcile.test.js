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

test('new documentable commands are seeded without English zh-CN text and pending zh keys are listed', () => {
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
    assert.equal(report.translationPending.lane, 'cli')
    const seeded = loadFragmentGroups(path.join(stageRoot, 'commands'), {allowIncompleteI18n: true}).groups[0].commands.find(item => item.command === 'zilliz cluster describe')
    assert.equal(seeded.summary, 'describe help')
    assert.equal(seeded.baseName, 'Cluster-describe')
    assert.equal(seeded['x-i18n']['zh-CN'], undefined, 'English seed text is never written as zh-CN')
    assert.equal(seeded['x-i18n']['ja-JP'].summary, 'describe help', 'ja-JP keeps its independent legacy seed')
    assert.equal(seeded['x-i18n']['ja-JP'].provenance, 'seed')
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

function pendingRepository(metaRoot, stageRoot) {
    writeMeta(metaRoot)
    return reconcileCliFragments({
        metaRoot,
        skeleton: skeleton([
            leaf('list', ['zilliz', 'cluster']),
            leaf('describe', ['zilliz', 'cluster'], {
                params: [{name: 'output', opts: ['--output'], kind: 'option', type: 'string', required: false, hidden: false, requiredUntil: null}],
            }),
        ]),
        version: '2.0.6',
        generatedAt: '2026-12-20T00:00:00Z',
        stageRoot,
    })
}

test('apply mode translates missing zh-CN keys via the shared stage and preserves reviewed ones', async () => {
    const metaRoot = tempDir('cli-reconcile-translate-')
    const stageRoot = path.join(tempDir('cli-reconcile-translate-stage-'), 'meta')
    writeMeta(metaRoot)
    const calls = []
    const client = fakeTranslationClient({calls, translations: text => `译:${text.trim()}`})
    const report = await reconcileCliFragments({
        metaRoot,
        skeleton: skeleton([
            leaf('list', ['zilliz', 'cluster']),
            leaf('describe', ['zilliz', 'cluster']),
        ]),
        version: '2.0.6',
        generatedAt: '2026-12-20T00:00:00Z',
        stageRoot,
        translationMode: 'apply',
        translation: {client},
    })
    assert.equal(report.translationsComplete, true)
    assert.deepEqual(report.pendingTranslations, [])
    // PR-9 (H14): two shared-stage batches in the same run — one for the
    // missing zh-CN keys, one for the ja-JP seed/missing keys.
    assert.equal(calls.length, 2)
    const groups = loadFragmentGroups(path.join(stageRoot, 'commands')).groups
    const surviving = groups[0].commands.find(item => item.command === 'zilliz cluster list')
    assert.equal(surviving['x-i18n']['zh-CN'].summary, '列出集群。', 'reviewed zh-CN is preserved verbatim')
    assert.equal(surviving['x-i18n']['ja-JP'].summary, 'クラスターを一覧します。')
    const seeded = groups[0].commands.find(item => item.command === 'zilliz cluster describe')
    assert.equal(seeded['x-i18n']['zh-CN'].summary, '译:describe help')
    assert.notEqual(seeded['x-i18n']['zh-CN'].summary, seeded.summary)
    assert.equal(seeded['x-i18n']['zh-CN'].provenance, 'translated')
    // ja is not a seed-only legacy path: the shared stage translated the
    // mechanical seed in the same run and stamped provenance=translated.
    assert.equal(seeded['x-i18n']['ja-JP'].summary, '译:describe help')
    assert.equal(seeded['x-i18n']['ja-JP'].provenance, 'translated')
    // The zh stage only receives the missing zh-CN key, never the reviewed one.
    assert.match(calls[0], /zilliz cluster describe zh-CN summary/)
    assert.doesNotMatch(calls[0], /zilliz cluster list zh-CN summary/)
    // The ja stage receives the ja keys for the same fields.
    assert.match(calls[1], /zilliz cluster describe ja-JP summary/)
    assert.doesNotMatch(calls[1], /zilliz cluster list ja-JP summary/)
    assert.equal(report.generation.pages, 4, 'apply mode generates en + zh-CN pages for both commands')
    // The per-key provenance sidecar lands next to the staged fragments.
    const sidecar = JSON.parse(fs.readFileSync(path.join(stageRoot, 'upstream', 'i18n-provenance.json'), 'utf8'))
    assert.equal(sidecar.schemaVersion, '1.0')
    const zhRecords = sidecar.locales['zh-CN']
    assert.match(Object.keys(zhRecords).join(' '), /zilliz cluster describe zh-CN summary/)
    const zhRecord = Object.entries(zhRecords).find(([key]) => key.includes('zilliz cluster describe zh-CN summary'))[1]
    assert.equal(zhRecord.provenance, 'translated')
    assert.match(zhRecord.sourceHash, /^[0-9a-f]{64}$/u)
    assert.ok(sidecar.locales['ja-JP'], 'the ja sidecar records its own per-key provenance')
})

test('report and publish modes list pending without calling a model; publish fails closed', async () => {
    const metaRoot = tempDir('cli-reconcile-report-')
    writeMeta(metaRoot)
    const stageRoot = path.join(tempDir('cli-reconcile-report-stage-'), 'meta')
    let called = 0
    const client = {model: 'x', async decide() { called += 1; throw new Error('must not call model in report mode') }}
    const report = await reconcileCliFragments({
        metaRoot,
        skeleton: skeleton([
            leaf('list', ['zilliz', 'cluster']),
            leaf('describe', ['zilliz', 'cluster']),
        ]),
        version: '2.0.6',
        generatedAt: '2026-12-20T00:00:00Z',
        stageRoot,
        translationMode: 'report',
        translation: {client},
    })
    assert.equal(called, 0)
    assert.equal(report.translationsComplete, false)
    assert.ok(report.pendingTranslations.includes('zilliz cluster describe zh-CN summary'))
    assert.equal(report.translationPending.complete, false)
    await assert.rejects(
        () => reconcileCliFragments({
            metaRoot,
            skeleton: skeleton([leaf('list', ['zilliz', 'cluster']), leaf('describe', ['zilliz', 'cluster'])]),
            version: '2.0.6',
            generatedAt: '2026-12-20T00:00:00Z',
            stageRoot: path.join(tempDir('cli-reconcile-publish-'), 'meta'),
            translationMode: 'publish',
        }),
        error => {
            assert.match(error.message, /TRANSLATION_INCOMPLETE/)
            assert.equal(error.pending.lane, 'cli')
            return true
        },
    )
})

test('apply/stage fail closed when pending zh-CN keys remain and never count legacy seeds as reviewed', async () => {
    const metaRoot = tempDir('cli-reconcile-fail-')
    const stageRoot = path.join(tempDir('cli-reconcile-fail-stage-'), 'meta')
    writeMeta(metaRoot)
    await assert.rejects(
        () => reconcileCliFragments({
            metaRoot,
            skeleton: skeleton([leaf('list', ['zilliz', 'cluster']), leaf('describe', ['zilliz', 'cluster'])]),
            version: '2.0.6',
            generatedAt: '2026-12-20T00:00:00Z',
            stageRoot,
            translationMode: 'apply',
            translation: {client: null, env: {}},
        }),
        error => {
            assert.match(error.message, /TRANSLATION_INCOMPLETE/)
            assert.equal(error.pending.lane, 'cli')
            return true
        },
    )

    const seededMeta = tempDir('cli-reconcile-seed-zh-')
    writeMeta(seededMeta, [command({'x-i18n': {
        'zh-CN': {summary: 'Lists clusters.', options: {'--output': '    Output format.'}, provenance: 'seed'},
        'ja-JP': {summary: 'クラスターを一覧します。', options: {'--output': '    出力形式。'}},
    }})])
    const seededReport = reconcileCliFragments({
        metaRoot: seededMeta,
        skeleton: skeleton([leaf('list', ['zilliz', 'cluster'])]),
        version: '2.0.6',
        generatedAt: '2026-12-20T00:00:00Z',
        stageRoot: path.join(tempDir('cli-reconcile-seed-zh-stage-'), 'meta'),
    })
    assert.equal(seededReport.translationsComplete, false)
    assert.ok(seededReport.pendingTranslations.includes('zilliz cluster list zh-CN summary'))
    assert.equal(seededReport.translationPending.pending.every(item => item.reason === 'seed-unreviewed'), true)
})

test('stage mode writes translations into the isolated tree and fails closed without a provider', async () => {
    const metaRoot = tempDir('cli-reconcile-stage-')
    const stageRoot = path.join(tempDir('cli-reconcile-stage-only-'), 'meta')
    writeMeta(metaRoot)
    await assert.rejects(
        () => reconcileCliFragments({
            metaRoot,
            skeleton: skeleton([leaf('list', ['zilliz', 'cluster']), leaf('describe', ['zilliz', 'cluster'])]),
            version: '2.0.6',
            generatedAt: '2026-12-20T00:00:00Z',
            stageRoot,
            translationMode: 'stage',
            translation: {env: {}},
        }),
        /TRANSLATION_INCOMPLETE/,
    )
    writeMeta(metaRoot)
    const report = await reconcileCliFragments({
        metaRoot,
        skeleton: skeleton([leaf('list', ['zilliz', 'cluster']), leaf('describe', ['zilliz', 'cluster'])]),
        version: '2.0.6',
        generatedAt: '2026-12-20T00:00:00Z',
        stageRoot,
        translationMode: 'stage',
        translation: {client: fakeTranslationClient()},
    })
    assert.equal(report.translationsComplete, true)
    assert.equal(JSON.parse(fs.readFileSync(path.join(metaRoot, 'commands', 'CloudManagement-Cluster.json'), 'utf8')).commands.length, 1)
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

test('agent stage off is byte-identical to an absent agent stage and enabled proposals never mutate the tree', async () => {
    const metaRoot = tempDir('cli-reconcile-agent-off-')
    writeMeta(metaRoot)
    const skeletonValue = skeleton([
        leaf('list', ['zilliz', 'cluster']),
        leaf('describe', ['zilliz', 'cluster']),
    ])
    const plainRoot = path.join(tempDir('cli-reconcile-agent-plain-'), 'meta')
    const offRoot = path.join(tempDir('cli-reconcile-agent-off-stage-'), 'meta')
    const common = {
        metaRoot,
        skeleton: skeletonValue,
        version: '2.0.6',
        generatedAt: '2026-12-20T00:00:00Z',
    }
    const plain = reconcileCliFragments({...common, stageRoot: plainRoot})
    const off = await reconcileCliFragments({...common, stageRoot: offRoot, agent: {env: {}, artifactDir: path.join(tempDir('cli-reconcile-agent-off-art-'), 'out')}})
    assert.equal(off.agent, undefined)
    assert.equal(off.agentDecisionStore, undefined)
    assert.deepEqual(off, plain)
    assert.deepEqual(treeBytes(offRoot), treeBytes(plainRoot))

    let called = 0
    const client = {
        model: 'test-agent-model',
        async decide({user}) {
            called += 1
            const id = JSON.parse(user).items[0].id
            return JSON.stringify({decisions: [{id, summary: 'Proposed summary.'}]})
        },
    }
    const proposalsRoot = path.join(tempDir('cli-reconcile-agent-proposals-'), 'meta')
    const artifactDir = tempDir('cli-reconcile-agent-proposals-out-')
    const proposals = await reconcileCliFragments({
        ...common,
        stageRoot: proposalsRoot,
        translationMode: 'apply',
        translation: {client: fakeTranslationClient()},
        agent: {mode: 'proposals', client, artifactDir},
    })
    assert.equal(called, 1)
    assert.equal(proposals.agent.status, 'proposals')
    assert.equal(proposals.agent.counts.proposals, 1)
    assert.equal(fs.existsSync(path.join(proposalsRoot, 'upstream', 'decisions.jsonl')), false)
    assert.equal(fs.readFileSync(path.join(artifactDir, 'agent-report.json'), 'utf8').includes('"status": "proposals"'), true)
    const seeded = loadFragmentGroups(path.join(proposalsRoot, 'commands'), {allowIncompleteI18n: true}).groups[0].commands.find(item => item.command === 'zilliz cluster describe')
    assert.equal(seeded.summary, 'describe help', 'proposals mode does not write the staged tree')
})

test('enabled agent apply writes the staged decision store, changes only prose, and feeds translation', async () => {
    const metaRoot = tempDir('cli-reconcile-agent-apply-')
    writeMeta(metaRoot)
    const stageRoot = path.join(tempDir('cli-reconcile-agent-apply-stage-'), 'meta')
    const artifactDir = tempDir('cli-reconcile-agent-apply-out-')
    const agentCalls = []
    const agentClient = {
        model: 'test-agent-model',
        async decide({user}) {
            agentCalls.push(user)
            const id = JSON.parse(user).items[0].id
            return JSON.stringify({decisions: [{id, summary: 'Describes a cluster in detail.'}]})
        },
    }
    const translationCalls = []
    const translationClient = {
        model: 'test-translate-model',
        async decide({user}) {
            translationCalls.push(user)
            const parsed = JSON.parse(user)
            return JSON.stringify({translations: parsed.items.map(item => ({id: item.id, translation: `译:${item.text}`}))})
        },
    }
    const report = await reconcileCliFragments({
        metaRoot,
        skeleton: skeleton([
            leaf('list', ['zilliz', 'cluster']),
            leaf('describe', ['zilliz', 'cluster']),
        ]),
        version: '2.0.6',
        generatedAt: '2026-12-20T00:00:00Z',
        stageRoot,
        translationMode: 'apply',
        translation: {client: translationClient},
        agent: {mode: 'apply', client: agentClient, artifactDir},
    })
    assert.equal(agentCalls.length, 1)
    assert.equal(report.agent.status, 'apply')
    assert.equal(report.agent.counts.applied, 1)
    assert.equal(report.agentDecisionStore.written, 1)
    const staged = loadFragmentGroups(path.join(stageRoot, 'commands')).groups[0].commands.find(item => item.command === 'zilliz cluster describe')
    assert.equal(staged.summary, 'Describes a cluster in detail.')
    assert.equal(staged['x-i18n']['zh-CN'].summary, '译:Describes a cluster in detail.')
    assert.ok(translationCalls.some(call => call.includes('zilliz cluster describe zh-CN summary')))
    const records = fs.readFileSync(path.join(stageRoot, 'upstream', 'decisions.jsonl'), 'utf8').trim().split('\n').map(line => JSON.parse(line))
    assert.equal(records.length, 1)
    assert.equal(records[0].lane, 'cli')
    assert.equal(records[0].outcome, 'applied')
})

test('the per-key provenance sidecar flips changed English prose back to pending and re-translates it', async () => {
    const metaRoot = tempDir('cli-reconcile-sidecar-')
    const stageRoot = path.join(tempDir('cli-reconcile-sidecar-stage-'), 'meta')
    writeMeta(metaRoot)
    const {sha256Hex} = require('../../common/upstream/translation-stage')
    const changedSummary = 'Lists all clusters in scope.'
    writeJson(path.join(metaRoot, 'upstream', 'i18n-provenance.json'), {
        schemaVersion: '1.0',
        locales: {
            'zh-CN': {
                'zilliz cluster list zh-CN summary': {sourceHash: sha256Hex('an older English summary'), provenance: 'translated'},
            },
            'ja-JP': {
                'zilliz cluster list ja-JP summary': {sourceHash: sha256Hex('an older English summary'), provenance: 'translated'},
            },
        },
    })
    // The English summary changed outside any reconciliation run: the hash
    // mismatch must flip the key to `changed` in both locales even though the
    // fragments still carry reviewed-looking translations.
    const changedMeta = tempDir('cli-reconcile-sidecar-changed-')
    writeMeta(changedMeta, [command({summary: changedSummary})])
    fs.cpSync(path.join(metaRoot, 'upstream', 'i18n-provenance.json'), path.join(changedMeta, 'upstream', 'i18n-provenance.json'))
    const report = reconcileCliFragments({
        metaRoot: changedMeta,
        skeleton: skeleton([leaf('list', ['zilliz', 'cluster'])]),
        version: '2.0.6',
        generatedAt: '2026-12-20T00:00:00Z',
        stageRoot,
    })
    assert.equal(report.translationsComplete, false)
    const zhPending = report.translations['zh-CN']
    assert.deepEqual(zhPending.pending.pending.map(entry => entry.key), ['zilliz cluster list zh-CN summary'])
    assert.equal(zhPending.pending.pending[0].reason, 'changed')
    assert.equal(report.translations['ja-JP'].pending.pending[0].reason, 'changed')

    // apply mode re-translates the changed keys and refreshes the sidecar
    // hashes against the new English source.
    const calls = []
    const client = fakeTranslationClient({calls, translations: text => `译:${text.trim()}`})
    const applyRoot = path.join(tempDir('cli-reconcile-sidecar-apply-'), 'meta')
    const applied = await reconcileCliFragments({
        metaRoot: changedMeta,
        skeleton: skeleton([leaf('list', ['zilliz', 'cluster'])]),
        version: '2.0.6',
        generatedAt: '2026-12-20T00:00:00Z',
        stageRoot: applyRoot,
        translationMode: 'apply',
        translation: {client},
    })
    assert.equal(applied.translationsComplete, true)
    assert.ok(calls.some(call => call.includes('zilliz cluster list zh-CN summary')))
    assert.ok(calls.some(call => call.includes('zilliz cluster list ja-JP summary')))
    const sidecar = JSON.parse(fs.readFileSync(path.join(applyRoot, 'upstream', 'i18n-provenance.json'), 'utf8'))
    assert.equal(sidecar.locales['zh-CN']['zilliz cluster list zh-CN summary'].sourceHash, sha256Hex(changedSummary))
    assert.equal(sidecar.locales['zh-CN']['zilliz cluster list zh-CN summary'].provenance, 'translated')
    assert.equal(sidecar.locales['ja-JP']['zilliz cluster list ja-JP summary'].sourceHash, sha256Hex(changedSummary))
    // installCliMetaTree carries the sidecar into the meta tree.
    const targetRoot = tempDir('cli-reconcile-sidecar-install-')
    installCliMetaTree({from: applyRoot, to: targetRoot, lockPath: path.join(targetRoot, 'upstream', 'cli-upstream-lock.json'), lock: {schemaVersion: '1.0', sources: []}})
    assert.ok(fs.existsSync(path.join(targetRoot, 'upstream', 'i18n-provenance.json')))
})

test('a matching sidecar hash keeps a reviewed translation complete', () => {
    const metaRoot = tempDir('cli-reconcile-sidecar-clean-')
    const stageRoot = path.join(tempDir('cli-reconcile-sidecar-clean-stage-'), 'meta')
    writeMeta(metaRoot)
    const {sha256Hex} = require('../../common/upstream/translation-stage')
    writeJson(path.join(metaRoot, 'upstream', 'i18n-provenance.json'), {
        schemaVersion: '1.0',
        locales: {
            'zh-CN': {
                'zilliz cluster list zh-CN summary': {sourceHash: sha256Hex('Lists clusters.'), provenance: 'translated'},
            },
            'ja-JP': {
                'zilliz cluster list ja-JP summary': {sourceHash: sha256Hex('Lists clusters.'), provenance: 'translated'},
            },
        },
    })
    const report = reconcileCliFragments({
        metaRoot,
        skeleton: skeleton([leaf('list', ['zilliz', 'cluster'])]),
        version: '2.0.6',
        generatedAt: '2026-12-20T00:00:00Z',
        stageRoot,
    })
    assert.equal(report.translationsComplete, true)
    assert.deepEqual(report.translations['zh-CN'].pendingTranslations, [])
    assert.deepEqual(report.translations['ja-JP'].pendingTranslations, [])
})

test('publish fail-closes an unreviewed ja-JP seed as an independent per-locale gate', async () => {
    const seededJaMeta = tempDir('cli-reconcile-seed-ja-')
    writeMeta(seededJaMeta, [command({'x-i18n': {
        'zh-CN': {summary: '列出集群。', options: {'--output': '    输出格式。'}},
        'ja-JP': {summary: 'Lists clusters.', options: {'--output': '    Output format.'}, provenance: 'seed'},
    }})])
    await assert.rejects(
        () => reconcileCliFragments({
            metaRoot: seededJaMeta,
            skeleton: skeleton([leaf('list', ['zilliz', 'cluster'])]),
            version: '2.0.6',
            generatedAt: '2026-12-20T00:00:00Z',
            stageRoot: path.join(tempDir('cli-reconcile-seed-ja-stage-'), 'meta'),
            translationMode: 'publish',
        }),
        error => {
            assert.match(error.message, /TRANSLATION_INCOMPLETE/)
            assert.equal(error.pending.locale, 'ja-JP')
            assert.equal(error.pending.pending[0].reason, 'seed-unreviewed')
            return true
        },
    )
})
