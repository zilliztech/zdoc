'use strict'

// cloud-sdk dispatch adapter tests. The shared engine owns
// single-flight/backoff/TOCTOU; these tests pin the lane predicates and the
// live dispatch path through the shared engine (the lane descriptor itself is
// the lanes.js registry entry, asserted by lanes.test.js and lane-contract).

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
    adapter,
    lane,
    refreshBranchRegex,
    run,
    validatePlan,
} = require('../../../../../../scripts/cloud-sdk-upstream/dispatch-refresh')
const {loadCloudSdkUpstreamLock} = require('./cloudSdkUpstreamRelease')

const LOCK = path.join(__dirname, '..', 'meta', 'upstream', 'cloud-sdk-upstream-lock.json')

// These runs read the committed lock, and that lock moves through reviewed
// refresh PRs, so the fixtures track whatever is pinned.
const PINNED = loadCloudSdkUpstreamLock(LOCK).source
const PINNED_VERSION = PINNED.release.version
const [MAJOR, MINOR, PATCH] = PINNED_VERSION.split('.').map(Number)
const NEXT_VERSION = `${MAJOR}.${MINOR}.${PATCH + 1}`

test('the adapter rides the registered lane', () => {
    assert.equal(lane.id, 'cloud-sdk')
    assert.equal(lane.refreshWorkflow, 'cloud-sdk-upstream-refresh.yml')
    assert.equal(lane.lockApiPath, 'packages/docs-tooling/src/reference/cloud-sdk/meta/upstream/cloud-sdk-upstream-lock.json')
})

test('the branch shape matches the lane prefix and a 7-40 hex commit suffix', () => {
    // branchShapeRegex builds `<prefix>/<slug>-<7..40 hex>`; the caller passes
    // the slug *without* the commit (dispatch appends it).
    assert.match('cloud-sdk-upstream-refresh/zilliz-sdk-ec51f7a', refreshBranchRegex('zilliz-sdk'))
    assert.doesNotMatch('cloud-sdk-upstream-refresh/zilliz-sdk', refreshBranchRegex('zilliz-sdk'))
    assert.doesNotMatch('terraform-upstream-refresh/zilliz-sdk-ec51f7a', refreshBranchRegex('zilliz-sdk'))
})

test('validateReport rejects a source absent from the lock or a drifting pair without from/to', () => {
    const lockSourceIds = new Set(['zilliz-sdk'])
    assert.throws(
        () => adapter.validateReport({sources: [{id: 'ghost', pin: 'a'.repeat(40), status: 'no-drift'}]}, {lockSourceIds}),
        /absent from the lock/,
    )
    assert.throws(
        () => adapter.validateReport({sources: [{id: 'zilliz-sdk', pin: 'a'.repeat(40), status: 'drift', drift: {from: '0.1.2'}}]}, {lockSourceIds}),
        /no from\/to release pair/,
    )
    assert.doesNotThrow(() => adapter.validateReport({
        sources: [{id: 'zilliz-sdk', pin: 'a'.repeat(40), status: 'drift', drift: {from: '0.1.2', to: '0.2.0'}}],
    }, {lockSourceIds}))
})

test('alreadyAtTarget compares the master lock release version', () => {
    const source = {id: 'zilliz-sdk', drift: {to: '0.2.0'}}
    assert.equal(adapter.alreadyAtTarget({source: {id: 'zilliz-sdk', release: {version: '0.2.0'}}}, source), true)
    assert.equal(adapter.alreadyAtTarget({source: {id: 'zilliz-sdk', release: {version: '0.1.2'}}}, source), false)
    assert.throws(() => adapter.alreadyAtTarget({source: {id: 'other', release: {version: '0.2.0'}}}, source), /has no source/)
})

test('dispatchInputs carry the refresh workflow contract inputs', () => {
    const inputs = adapter.dispatchInputs({id: 'zilliz-sdk', drift: {to: '0.2.0'}})
    assert.deepEqual(inputs, [
        ['source', 'zilliz-sdk'],
        ['release', '0.2.0'],
        ['base_ref', 'master'],
        ['draft_pr', 'true'],
    ])
})

test('a plan entry without a target release is rejected as dispatchable', () => {
    assert.throws(
        () => validatePlan({
            schemaVersion: 2,
            lane: 'cloud-sdk',
            verification: 'full',
            sources: [{id: 'zilliz-sdk', dispatchable: true, reason: 'drift-with-no-open-refresh-pr'}],
        }),
        /without a target release/,
    )
    // A well-formed skip plan validates.
    assert.doesNotThrow(() => validatePlan({
        schemaVersion: 2,
        lane: 'cloud-sdk',
        sources: [{id: 'zilliz-sdk', dispatchable: false, reason: 'no-drift'}],
    }))
})

function writeJson(filePath, value) {
    fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`)
}

// A drifting report against the committed lock, plus the single-source lock
// the dispatch engine re-reads from master (TOCTOU).
function makeFixture({drifting = true, toVersion = NEXT_VERSION} = {}) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-dispatch-test-'))
    const lockPath = path.join(dir, 'lock.json')
    const reportPath = path.join(dir, 'report.json')
    const outPath = path.join(dir, 'dispatch-plan.json')
    const lock = JSON.parse(fs.readFileSync(LOCK, 'utf8'))
    const report = {
        schemaVersion: '2.0',
        lane: 'cloud-sdk',
        generatedOn: '2026-12-17',
        sources: [{
            id: PINNED.id,
            repository: PINNED.repository,
            trackedRef: PINNED.trackedRef,
            pin: PINNED.pin.commit,
            head: 'b'.repeat(40),
            status: drifting ? 'drift' : 'no-drift',
            ...(drifting ? {drift: {kind: 'new-release', from: PINNED_VERSION, to: toVersion}} : {}),
            details: {pinRelease: {version: PINNED_VERSION, tag: PINNED.release.tag}},
        }],
    }
    writeJson(lockPath, lock)
    writeJson(reportPath, report)
    return {dir, lock, lockPath, reportPath, outPath}
}

// A GitHub double: the open-pull listing, the refresh-run listing and the
// master lock contents endpoint.
function githubFetch({openHeadRefs = [], recentFailure = false, masterLock} = {}) {
    const masterLockB64 = Buffer.from(JSON.stringify(masterLock)).toString('base64')
    return async url => {
        const text = String(url)
        if (text.includes('/pulls?')) return {ok: true, status: 200, headers: new Headers(), json: async () => openHeadRefs.map(ref => ({head: {ref}}))}
        if (text.includes('/actions/workflows/')) {
            return {
                ok: true,
                status: 200,
                headers: new Headers(),
                json: async () => ({workflow_runs: recentFailure ? [{status: 'completed', conclusion: 'failure', updated_at: '2026-12-17T00:00:00Z'}] : []}),
            }
        }
        if (text.includes('/contents/')) return {ok: true, status: 200, headers: new Headers(), json: async () => ({encoding: 'base64', content: masterLockB64})}
        return {ok: false, status: 404, headers: new Headers(), text: async () => 'not found'}
    }
}

test('run: dispatches one cloud-sdk-upstream-refresh run when drifting with no open PR and no recent failure', async () => {
    const fixture = makeFixture()
    const dispatched = []
    try {
        const result = await run({
            argv: ['--report', fixture.reportPath, '--lock', fixture.lockPath, '--out', fixture.outPath, '--repo', 'zilliztech/zdoc', '--token-env', 'GH_TOKEN', '--execute'],
            env: {GH_TOKEN: 'test-token'},
            nowMs: Date.parse('2026-12-17T06:00:00Z'),
            fetchImpl: githubFetch({masterLock: fixture.lock}),
            dispatchFn: call => dispatched.push(call),
        })
        assert.equal(result.dispatchableCount, 1)
        assert.equal(result.dispatchedCount, 1)
        assert.equal(dispatched.length, 1)
        assert.equal(dispatched[0].lane, lane.id)
        assert.deepEqual(dispatched[0].inputs, [
            ['source', PINNED.id],
            ['release', NEXT_VERSION],
            ['base_ref', 'master'],
            ['draft_pr', 'true'],
        ])
        const plan = JSON.parse(fs.readFileSync(fixture.outPath, 'utf8'))
        assert.equal(plan.schemaVersion, 2)
        assert.equal(plan.verification, 'full')
        assert.deepEqual(plan.sources[0], {
            id: PINNED.id,
            from: PINNED_VERSION,
            to: NEXT_VERSION,
            dispatchable: true,
            reason: 'drift-with-no-open-refresh-pr',
            dispatched: true,
        })
    } finally {
        fs.rmSync(fixture.dir, {recursive: true, force: true})
    }
})

test('run: skips dispatch when the master lock already pins the target release (TOCTOU)', async () => {
    const fixture = makeFixture()
    const dispatched = []
    try {
        const updatedMaster = {...fixture.lock, source: {...fixture.lock.source, release: {version: NEXT_VERSION, tag: `zilliz-sdk-v${NEXT_VERSION}`}}}
        const result = await run({
            argv: ['--report', fixture.reportPath, '--lock', fixture.lockPath, '--out', fixture.outPath, '--repo', 'zilliztech/zdoc', '--token-env', 'GH_TOKEN', '--execute'],
            env: {GH_TOKEN: 'test-token'},
            nowMs: Date.parse('2026-12-17T06:00:00Z'),
            fetchImpl: githubFetch({masterLock: updatedMaster}),
            dispatchFn: call => dispatched.push(call),
        })
        assert.equal(result.dispatchedCount, 0)
        assert.equal(dispatched.length, 0)
        assert.equal(result.plan.sources[0].reason, 'already-refreshed-at-target')
    } finally {
        fs.rmSync(fixture.dir, {recursive: true, force: true})
    }
})

test('run: skips dispatch on an open refresh PR (single-flight) and inside the failure backoff window', async () => {
    for (const [options, reason] of [
        [{openHeadRefs: [`cloud-sdk-upstream-refresh/${PINNED.id}-1111111`]}, 'open-refresh-pr'],
        [{recentFailure: true}, 'recent-refresh-failure'],
    ]) {
        const fixture = makeFixture()
        try {
            const result = await run({
                argv: ['--report', fixture.reportPath, '--lock', fixture.lockPath, '--out', fixture.outPath, '--repo', 'zilliztech/zdoc', '--token-env', 'GH_TOKEN', '--execute'],
                env: {GH_TOKEN: 'test-token'},
                nowMs: Date.parse('2026-12-17T06:00:00Z'),
                fetchImpl: githubFetch({masterLock: fixture.lock, ...options}),
            })
            assert.equal(result.dispatchableCount, 0, reason)
            assert.equal(result.plan.sources[0].reason, reason)
        } finally {
            fs.rmSync(fixture.dir, {recursive: true, force: true})
        }
    }
})

test('run: without a token the plan is computed unverified and --execute is refused', async () => {
    const fixture = makeFixture()
    try {
        const result = await run({
            argv: ['--report', fixture.reportPath, '--lock', fixture.lockPath, '--out', fixture.outPath, '--repo', 'zilliztech/zdoc', '--token-env', 'GH_TOKEN'],
            env: {},
            nowMs: Date.parse('2026-12-17T06:00:00Z'),
            fetchImpl: async () => { throw new Error('no token: nothing may be fetched') },
        })
        assert.equal(result.plan.verification, 'partial')
        assert.equal(result.plan.sources[0].reason, 'unverified-no-token')
        await assert.rejects(
            () => run({
                argv: ['--report', fixture.reportPath, '--lock', fixture.lockPath, '--out', fixture.outPath, '--repo', 'zilliztech/zdoc', '--token-env', 'GH_TOKEN', '--execute'],
                env: {},
            }),
            /--execute requires a token/,
        )
    } finally {
        fs.rmSync(fixture.dir, {recursive: true, force: true})
    }
})
