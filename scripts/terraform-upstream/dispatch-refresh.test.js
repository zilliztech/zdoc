'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {lane, refreshBranchRegex, run} = require('./dispatch-refresh')

function writeJson(filePath, value) {
    fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`)
}

function makeFixture({drifting = true, toVersion = '0.6.48'} = {}) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-dispatch-test-'))
    const lockPath = path.join(dir, 'lock.json')
    const reportPath = path.join(dir, 'report.json')
    const outPath = path.join(dir, 'dispatch-plan.json')
    const lock = {
        schemaVersion: '1.0',
        source: {
            id: 'zillizcloud-provider',
            repository: 'zilliztech/terraform-provider-zillizcloud',
            release: {version: '0.6.47', tag: 'v0.6.47'},
            pin: {commit: '9f67b4c80443b497c0604e6cdef4590930895bc2'},
        },
    }
    const report = {
        schemaVersion: '2.0',
        lane: 'terraform',
        generatedOn: '2026-12-14',
        sources: [{
            id: 'zillizcloud-provider',
            repository: 'zilliztech/terraform-provider-zillizcloud',
            trackedRef: 'v0.6.47',
            pin: '9f67b4c80443b497c0604e6cdef4590930895bc2',
            head: '1111111111111111111111111111111111111111',
            status: drifting ? 'drift' : 'no-drift',
            ...(drifting ? {drift: {kind: 'new-release', from: '0.6.47', to: toVersion}} : {}),
            details: {pinRelease: {version: '0.6.47', tag: 'v0.6.47'}},
        }],
    }
    writeJson(lockPath, lock)
    writeJson(reportPath, report)
    return {dir, lock, lockPath, reportPath, outPath}
}

test('refreshBranchRegex matches only terraform-upstream-refresh/<slug>-<hex>', () => {
    const regex = refreshBranchRegex('zillizcloud-provider')
    assert.ok(regex.test('terraform-upstream-refresh/zillizcloud-provider-1111111'))
    assert.ok(!regex.test('terraform-upstream-refresh/zillizcloud-provider-extra-1111111'))
    assert.ok(!regex.test('cli-upstream-refresh/zillizcloud-provider-1111111'))
})

test('run: dispatches when drifting with no open PR and no recent failure', async () => {
    const fixture = makeFixture({drifting: true})
    const dispatched = []
    try {
        const masterLock = Buffer.from(JSON.stringify(fixture.lock)).toString('base64')
        const result = await run({
            argv: ['--report', fixture.reportPath, '--lock', fixture.lockPath, '--out', fixture.outPath, '--repo', 'zilliztech/zdoc', '--token-env', 'GH_TOKEN', '--execute'],
            env: {GH_TOKEN: 'test-token'},
            nowMs: Date.parse('2026-12-14T06:00:00Z'),
            fetchImpl: async url => {
                const text = String(url)
                if (text.includes('/pulls?')) return {ok: true, status: 200, headers: new Headers(), json: async () => []}
                if (text.includes('/actions/workflows/')) return {ok: true, status: 200, headers: new Headers(), json: async () => ({workflow_runs: []})}
                if (text.includes('/contents/')) return {ok: true, status: 200, headers: new Headers(), json: async () => ({encoding: 'base64', content: masterLock})}
                return {ok: false, status: 404, headers: new Headers(), text: async () => 'not found'}
            },
            dispatchFn: call => dispatched.push(call),
        })
        assert.equal(result.dispatchedCount, 1)
        assert.equal(dispatched.length, 1)
        assert.equal(dispatched[0].lane, lane.id)
        assert.deepEqual(dispatched[0].inputs, [
            ['source', 'zillizcloud-provider'],
            ['release', '0.6.48'],
            ['base_ref', 'master'],
            ['draft_pr', 'true'],
        ])
    } finally {
        fs.rmSync(fixture.dir, {recursive: true, force: true})
    }
})

test('run: skips dispatch when master lock already pins target release (TOCTOU)', async () => {
    const fixture = makeFixture({drifting: true, toVersion: '0.6.48'})
    const dispatched = []
    try {
        const updatedMaster = {
            ...fixture.lock,
            source: {...fixture.lock.source, release: {version: '0.6.48', tag: 'v0.6.48'}},
        }
        const masterLock = Buffer.from(JSON.stringify(updatedMaster)).toString('base64')
        const result = await run({
            argv: ['--report', fixture.reportPath, '--lock', fixture.lockPath, '--out', fixture.outPath, '--repo', 'zilliztech/zdoc', '--token-env', 'GH_TOKEN', '--execute'],
            env: {GH_TOKEN: 'test-token'},
            nowMs: Date.parse('2026-12-14T06:00:00Z'),
            fetchImpl: async url => {
                const text = String(url)
                if (text.includes('/pulls?')) return {ok: true, status: 200, headers: new Headers(), json: async () => []}
                if (text.includes('/actions/workflows/')) return {ok: true, status: 200, headers: new Headers(), json: async () => ({workflow_runs: []})}
                if (text.includes('/contents/')) return {ok: true, status: 200, headers: new Headers(), json: async () => ({encoding: 'base64', content: masterLock})}
                return {ok: false, status: 404, headers: new Headers(), text: async () => 'not found'}
            },
            dispatchFn: call => dispatched.push(call),
        })
        assert.equal(result.dispatchedCount, 0)
        assert.equal(dispatched.length, 0)
        assert.equal(result.plan.sources[0].reason, 'already-refreshed-at-target')
    } finally {
        fs.rmSync(fixture.dir, {recursive: true, force: true})
    }
})

test('run: skips dispatch when an open refresh PR exists (single-flight)', async () => {
    const fixture = makeFixture({drifting: true})
    try {
        const result = await run({
            argv: ['--report', fixture.reportPath, '--lock', fixture.lockPath, '--out', fixture.outPath, '--repo', 'zilliztech/zdoc', '--token-env', 'GH_TOKEN'],
            env: {GH_TOKEN: 'test-token'},
            nowMs: Date.parse('2026-12-14T06:00:00Z'),
            fetchImpl: async url => {
                const text = String(url)
                if (text.includes('/pulls?')) {
                    return {ok: true, status: 200, headers: new Headers(), json: async () => [{head: {ref: 'terraform-upstream-refresh/zillizcloud-provider-1111111'}}]}
                }
                if (text.includes('/actions/workflows/')) return {ok: true, status: 200, headers: new Headers(), json: async () => ({workflow_runs: []})}
                return {ok: false, status: 404, headers: new Headers(), text: async () => 'not found'}
            },
        })
        assert.equal(result.dispatchableCount, 0)
        assert.equal(result.plan.sources[0].reason, 'open-refresh-pr')
    } finally {
        fs.rmSync(fixture.dir, {recursive: true, force: true})
    }
})
