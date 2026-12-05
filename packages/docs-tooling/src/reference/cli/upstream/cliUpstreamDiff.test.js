'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const {DEFAULT_POLICY, buildUpstreamGapReport, hasDrift, renderGapReportMarkdown} = require('./cliUpstreamDiff')

const SOURCE = {
    repository: 'zilliztech/zilliz-cloud',
    commit: 'a'.repeat(40),
    paths: ['vdc/zilliz-cli'],
    release: '2.0.5',
}

function option(name, extra = {}) {
    return {name: name.replace(/^--/, '').replace(/-/g, '_'), kind: 'option', type: 'string', required: false, opts: [name], ...extra}
}

function argument(name, extra = {}) {
    return {name, kind: 'argument', type: 'string', required: true, ...extra}
}

function node(name, parentPath, {params = [], subcommands = [], hidden = false} = {}) {
    return {name, path: [...parentPath, name], hidden, help: null, params, subcommands}
}

function skeleton(children) {
    const root = node('zilliz', [], {params: [option('--output', {opts: ['--output', '-o']}), option('--query', {opts: ['--query', '-q']}), option('--api-key')]})
    root.subcommands = children
    return {schemaVersion: '1.0', source: SOURCE, cli: {name: 'zilliz', entrypoint: 'zilliz_cli.cli:entry', commands: [root]}}
}

function fragment(command, options = []) {
    return {command, options, lifecycle: {}, summary: '', synopsis: '', examples: [], 'x-i18n': {}}
}

// One fixture that exercises every finding class at once.
const FIXTURE_SKELETON = skeleton([
    node('demo', ['zilliz'], {
        subcommands: [
            node('keep', ['zilliz', 'demo'], {
                params: [option('--shared'), option('--wait'), option('--output', {opts: ['--output', '-o']})],
            }),
            node('drift', ['zilliz', 'demo'], {
                params: [
                    option('--shared'),
                    option('--upstream-only'),
                    option('--req', {required: true}),
                    option('--typed'),
                    option('--cond', {requiredUnless: 'body'}),
                    option('--hidden-flag', {hidden: true}),
                    option('--wait'),
                ],
            }),
            node('new', ['zilliz', 'demo'], {params: [option('--flag')]}),
            node('secret', ['zilliz', 'demo'], {params: [option('--flag')], hidden: true}),
            node('became-group', ['zilliz', 'demo'], {subcommands: [node('inner', ['zilliz', 'demo', 'became-group'])]}),
            node('with-arg', ['zilliz', 'demo'], {params: [argument('ITEM')]}),
        ],
    }),
])

const FIXTURE_FRAGMENTS = [
    fragment('zilliz demo keep', [
        {kind: 'option', flag: '--shared', aliases: [], type: 'string', required: false},
        {kind: 'option', flag: '--wait', aliases: [], type: 'boolean', required: false},
        {kind: 'option', flag: '--output', aliases: ['-o'], type: 'string', required: false},
    ]),
    fragment('zilliz demo drift', [
        {kind: 'option', flag: '--shared', aliases: [], type: 'string', required: false},
        {kind: 'option', flag: '--doc-only', aliases: [], type: 'string', required: false},
        {kind: 'option', flag: '--req', aliases: [], type: 'string', required: false},
        {kind: 'option', flag: '--typed', aliases: [], type: 'array', required: false},
        {kind: 'option', flag: '--cond', aliases: [], type: 'string', required: false, requiredUnless: null},
    ]),
    fragment('zilliz demo gone', []),
    fragment('zilliz demo became-group', []),
    fragment('zilliz demo with-arg', [{kind: 'argument', flag: 'ITEM', type: 'string', required: true}]),
]

test('the gap report classifies new, hidden, removed, reshaped and drifted commands', () => {
    const report = buildUpstreamGapReport({skeleton: FIXTURE_SKELETON, fragments: FIXTURE_FRAGMENTS})
    assert.deepEqual(report.summary, {
        documentedCommands: 5,
        upstreamLeafCommands: 6,
        matchedCommands: 3,
        newVisibleCommands: 2,
        newHiddenCommands: 1,
        rejectedCommands: 0,
        removedCommands: 1,
        shapeChanges: 1,
        driftedCommands: 1,
        hiddenDocumentedCommands: 0,
        typeNotes: 1,
    })
    assert.deepEqual(report.newCommands, [
        {command: 'zilliz demo became-group inner', group: 'demo', hidden: false},
        {command: 'zilliz demo new', group: 'demo', hidden: false},
        {command: 'zilliz demo secret', group: 'demo', hidden: true},
    ])
    assert.deepEqual(report.removedCommands, [{command: 'zilliz demo gone'}])
    assert.deepEqual(report.shapeChanges, [{command: 'zilliz demo became-group', shape: 'group', subcommands: ['zilliz demo became-group inner']}])
})

test('parameter drift separates upstream-only, doc-only and required flips', () => {
    const report = buildUpstreamGapReport({skeleton: FIXTURE_SKELETON, fragments: FIXTURE_FRAGMENTS})
    assert.equal(report.drift.length, 1)
    const [entry] = report.drift
    assert.equal(entry.command, 'zilliz demo drift')
    assert.deepEqual(entry.missingInDocs, [{flag: '--upstream-only', kind: 'option'}])
    assert.deepEqual(entry.missingInUpstream, [{flag: '--doc-only', kind: 'option'}])
    assert.deepEqual(entry.requiredMismatches, [{flag: '--req', documented: false, upstream: true}])
    assert.deepEqual(entry.requiredUnlessMismatches, [{flag: '--cond', documented: null, upstream: 'body'}])
})

test('hidden upstream options are not reported as drift', () => {
    const report = buildUpstreamGapReport({skeleton: FIXTURE_SKELETON, fragments: FIXTURE_FRAGMENTS})
    const flags = report.drift.flatMap(entry => entry.missingInDocs.map(item => item.flag))
    assert.equal(flags.includes('--hidden-flag'), false)
})

test('two parameters collapsing onto one canonical flag fail closed', () => {
    const fragments = [
        fragment('zilliz demo keep', [
            {kind: 'option', flag: '--shared', aliases: [], type: 'string', required: false},
            {kind: 'option', flag: '--shared', aliases: [], type: 'string', required: true},
        ]),
    ]
    assert.throws(() => buildUpstreamGapReport({skeleton: FIXTURE_SKELETON, fragments}), /CLI_UPSTREAM_GAP_INPUT_INVALID: .*--shared is declared twice/)
})

test('global and systematic options are excluded per command but counted once', () => {
    const report = buildUpstreamGapReport({skeleton: FIXTURE_SKELETON, fragments: FIXTURE_FRAGMENTS})
    const flags = report.drift.flatMap(entry => [...entry.missingInDocs, ...entry.missingInUpstream].map(item => item.flag))
    for (const excluded of DEFAULT_POLICY.globalOptions) assert.equal(flags.includes(excluded), false, `${excluded} must not be reported per command`)
    for (const excluded of DEFAULT_POLICY.systematicOptions) assert.equal(flags.includes(excluded), false, `${excluded} must not be reported per command`)
    assert.deepEqual(report.systematic, [{option: '--wait', upstreamCommands: 2, documentedCommands: 1}])
})

test('type differences are informational notes, not drift', () => {
    const report = buildUpstreamGapReport({skeleton: FIXTURE_SKELETON, fragments: FIXTURE_FRAGMENTS})
    assert.deepEqual(report.typeNotes, [{command: 'zilliz demo drift', flag: '--typed', documented: 'array', upstream: 'string'}])
    assert.equal(report.summary.driftedCommands, 1)
})

test('arguments that exist on both sides do not drift', () => {
    const report = buildUpstreamGapReport({skeleton: FIXTURE_SKELETON, fragments: FIXTURE_FRAGMENTS})
    assert.equal(report.drift.some(entry => entry.command === 'zilliz demo with-arg'), false)
})

test('a report with no findings is not drift and renders its zero counts', () => {
    const clean = buildUpstreamGapReport({
        skeleton: skeleton([node('demo', ['zilliz'], {subcommands: [node('keep', ['zilliz', 'demo'], {params: [option('--shared')]})]})]),
        fragments: [fragment('zilliz demo keep', [{kind: 'option', flag: '--shared', aliases: [], type: 'string', required: false}])],
    })
    assert.equal(hasDrift(clean), false)
    const markdown = renderGapReportMarkdown(clean)
    assert.match(markdown, /documented commands: 1/)
    assert.doesNotMatch(markdown, /### New upstream commands/)
})

test('the report is deterministic and the markdown names every finding', () => {
    const first = buildUpstreamGapReport({skeleton: FIXTURE_SKELETON, fragments: FIXTURE_FRAGMENTS})
    const second = buildUpstreamGapReport({skeleton: JSON.parse(JSON.stringify(FIXTURE_SKELETON)), fragments: JSON.parse(JSON.stringify(FIXTURE_FRAGMENTS))})
    assert.equal(JSON.stringify(first), JSON.stringify(second))

    const markdown = renderGapReportMarkdown(first)
    assert.match(markdown, /### New upstream commands \(no page yet\)[\s\S]*zilliz demo new/)
    assert.match(markdown, /### New hidden commands[\s\S]*zilliz demo secret/)
    assert.match(markdown, /### Documented commands gone upstream[\s\S]*zilliz demo gone/)
    assert.match(markdown, /### Commands that changed shape upstream[\s\S]*zilliz demo became-group/)
    assert.match(markdown, /### Parameter drift on documented commands[\s\S]*upstream-only: --upstream-only; doc-only: --doc-only/)
    assert.match(markdown, /\| `--wait` \| 2 \| 1 \|/)
})

test('fragments may be the loadFragmentGroups shape or a bare array', () => {
    const viaGroups = buildUpstreamGapReport({skeleton: FIXTURE_SKELETON, fragments: {groups: [{file: 'x.json', category: 'C', group: 'G', commands: FIXTURE_FRAGMENTS}]}})
    const viaArray = buildUpstreamGapReport({skeleton: FIXTURE_SKELETON, fragments: FIXTURE_FRAGMENTS})
    assert.deepEqual(viaGroups, viaArray)
})

test('invalid inputs fail with a named contract error', () => {
    assert.throws(() => buildUpstreamGapReport({skeleton: {cli: {commands: []}}, fragments: []}), /CLI_UPSTREAM_GAP_INPUT_INVALID/)
    assert.throws(() => buildUpstreamGapReport({skeleton: FIXTURE_SKELETON, fragments: {}}), /CLI_UPSTREAM_GAP_INPUT_INVALID/)
})
test('a hidden group hides its leaves until the ledger adopts them', () => {
    const hiddenGroup = {...node('acl', ['zilliz'], {subcommands: [node('role list', ['zilliz', 'acl'])]}), hidden: true}
    const withoutLedger = buildUpstreamGapReport({skeleton: skeleton([hiddenGroup]), fragments: []})
    assert.equal(withoutLedger.summary.newVisibleCommands, 0)
    assert.equal(withoutLedger.summary.newHiddenCommands, 1)
    assert.equal(withoutLedger.newCommands[0].hiddenByGroup, true)

    const adopted = buildUpstreamGapReport({
        skeleton: skeleton([hiddenGroup]),
        fragments: [],
        ledger: {entries: [{command: 'zilliz acl role list', decision: 'adopted'}]},
    })
    assert.equal(adopted.summary.newVisibleCommands, 1)
    assert.equal(adopted.summary.newHiddenCommands, 0)
    assert.equal(adopted.newCommands[0].adopted, true)
})

test('rejected and external ledger decisions leave the backlog; deferred keeps it', () => {
    const shaded = skeleton([node('demo', ['zilliz'])])
    for (const decision of ['rejected', 'external']) {
        const report = buildUpstreamGapReport({
            skeleton: shaded,
            fragments: [],
            ledger: {entries: [{command: 'zilliz demo', decision, reason: 'not published'}]},
        })
        assert.equal(report.summary.newVisibleCommands, 0)
        assert.equal(report.summary.newHiddenCommands, 0)
        assert.equal(report.summary.rejectedCommands, 1)
        assert.equal(report.rejectedCommands[0].decision, decision)
        assert.equal(hasDrift(report), false)
    }
    const deferred = buildUpstreamGapReport({
        skeleton: shaded,
        fragments: [],
        ledger: {entries: [{command: 'zilliz demo', decision: 'deferred'}]},
    })
    assert.equal(deferred.summary.newVisibleCommands, 1)
    assert.equal(deferred.summary.rejectedCommands, 0)
})
