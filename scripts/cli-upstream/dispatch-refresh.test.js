'use strict'

// The zilliz-cli adapter on the shared dispatch engine (design/14 §2.2). The
// lane is release-pinned, so its trigger is a newer published version, its
// TOCTOU compare is the lock's release.version, and its dispatch input is
// `release=<to>`.

const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {run, refreshBranchRegex, validatePlan, FAILURE_BACKOFF_MS} = require('./dispatch-refresh')
const {fetchStub, jsonResponse, recordingFetch} = require(path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'testing'))

const NOW_MS = Date.parse('2026-12-06T04:43:00.000Z')
const TO = '2.0.6'
const PIN = 'a'.repeat(40)

function writeJson(dir, name, value) {
    const filePath = path.join(dir, name)
    fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`)
    return filePath
}

function lockSource({version = '2.0.5', commit = PIN} = {}) {
    return {id: 'zilliz-cli', release: {version, tag: `zilliz-v${version}`, tagRepository: 'zilliztech/zilliz-cli'}, pin: {commit}}
}

function lock(overrides = {}) {
    return {schemaVersion: '1.0', sources: [lockSource(overrides)]}
}

function reportSource(overrides = {}) {
    return {
        id: 'zilliz-cli',
        repository: 'zilliztech/zilliz-cloud',
        trackedRef: 'vdc/zilliz-cli',
        pin: PIN,
        head: 'c'.repeat(40),
        status: 'drift',
        drift: {kind: 'new-release', from: '2.0.5', to: TO},
        details: {
            pinRelease: {version: '2.0.5', tag: 'zilliz-v2.0.5'},
            latestRelease: {version: TO, tag: 'zilliz-v2.0.6', tagRepository: 'zilliztech/zilliz-cli'},
            unreleasedChanges: false,
            latestTrackedRefCommit: PIN,
        },
        ...overrides,
    }
}

function watchdogReport(sources = [reportSource()]) {
    return {schemaVersion: '2.0', lane: 'cli', generatedOn: '2026-12-06T04:43:00.000Z', sources}
}

function routesFor({headRefs = [], failedRunUpdated_at = null, masterLock} = {}) {
    const failedRuns = failedRunUpdated_at
        ? [{status: 'completed', conclusion: 'failure', updated_at: failedRunUpdated_at}]
        : []
    return [
        // Real /pulls shape: the branch lives at head.ref.
        ['/repos/o/r/pulls?', jsonResponse(headRefs.map(ref => ({head: {ref}})))],
        ['/repos/o/r/actions/workflows/', jsonResponse({workflow_runs: failedRuns})],
        ['/repos/o/r/contents/', jsonResponse({
            encoding: 'base64',
            content: Buffer.from(JSON.stringify(masterLock ?? lock())).toString('base64'),
        })],
    ]
}

async function runScenario({argv, routes, env = {}, nowMs = NOW_MS, dispatchCalls = []}) {
    return run({
        argv,
        env: {GITHUB_REPOSITORY: 'o/r', GH_TOKEN: 't'.repeat(20), ...env},
        fetchImpl: fetchStub(routes ?? routesFor()),
        nowMs,
        dispatchFn: call => dispatchCalls.push(call),
    })
}

async function writeInputsAndRun(dir, {report = watchdogReport(), lockBody = lock(), argvExtra = [], routes, env, nowMs, dispatchCalls} = {}) {
    const outPath = path.join(dir, 'dispatch-plan.json')
    return runScenario({
        argv: [
            '--report', writeJson(dir, 'watchdog-report.json', report),
            '--lock', writeJson(dir, 'lock.json', lockBody),
            '--out', outPath,
            '--repo', 'o/r',
            '--now-ms', String(nowMs ?? NOW_MS),
            ...argvExtra,
        ],
        routes,
        env,
        nowMs,
        dispatchCalls,
    })
}

test('the branch regex anchors the hex tail so a prefix-extended slug never collides', () => {
    const regex = refreshBranchRegex('zilliz-cli')
    assert.ok(regex.test('cli-upstream-refresh/zilliz-cli-47bf1fe'))
    assert.ok(regex.test('cli-upstream-refresh/zilliz-cli-47bf1fe181930de0a160636dc1c98c63e31e5216'))
    assert.ok(!regex.test('cli-upstream-refresh/zilliz-cli-v2-47bf1fe'))
    assert.ok(!regex.test('cli-upstream-refresh/zilliz-cli'))
    assert.ok(!regex.test('cli-upstream-refresh/zilliz-cli2-47bf1fe'))
})

test('a drifting release is dispatchable and the plan carries the v2 envelope', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-dispatch-'))
    try {
        const {plan, summary} = await writeInputsAndRun(dir)
        assert.equal(plan.schemaVersion, 2)
        assert.equal(plan.lane, 'cli')
        assert.match(plan.generatedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
        assert.equal(plan.repository, 'o/r')
        assert.equal(plan.verification, 'full')
        assert.equal(plan.failureBackoffHours, 24)
        const source = plan.sources[0]
        assert.equal(source.id, 'zilliz-cli')
        assert.equal(source.from, '2.0.5')
        assert.equal(source.to, TO)
        assert.equal(source.dispatchable, true)
        assert.equal(source.reason, 'drift-with-no-open-refresh-pr')
        assert.match(summary, /1 dispatchable/)
        const markdown = fs.readFileSync(path.join(dir, 'dispatch-plan.md'), 'utf8')
        assert.match(markdown, /^## CLI upstream auto-refresh dispatch — /m)
        assert.match(markdown, /release `2\.0\.5` -> `2\.0\.6`/)
        assert.doesNotThrow(() => validatePlan(plan))
    } finally {
        fs.rmSync(dir, {recursive: true, force: true})
    }
})

test('a current pin never dispatches', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-dispatch-'))
    try {
        const {plan} = await writeInputsAndRun(dir, {
            report: watchdogReport([reportSource({status: 'no-drift', drift: undefined})]),
        })
        assert.equal(plan.sources[0].dispatchable, false)
        assert.equal(plan.sources[0].reason, 'no-drift')
        assert.match(fs.readFileSync(path.join(dir, 'dispatch-plan.md'), 'utf8'), /release `2\.0\.5` current/)
    } finally {
        fs.rmSync(dir, {recursive: true, force: true})
    }
})

test('an open same-source refresh PR blocks the dispatch; other branches do not', async () => {
    const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-dispatch-'))
    try {
        const blocked = await writeInputsAndRun(workDir, {
            routes: routesFor({headRefs: [
                'ga4-404-remediation/2026-11-08-42535483643',
                'cli-upstream-refresh/zilliz-cli-47bf1fe',
                'cli-upstream-refresh/zilliz-cli-v2-47bf1fe',
            ]}),
        })
        assert.equal(blocked.plan.sources[0].dispatchable, false)
        assert.equal(blocked.plan.sources[0].reason, 'open-refresh-pr')
        assert.equal(blocked.plan.sources[0].openPullBranch, 'cli-upstream-refresh/zilliz-cli-47bf1fe')
    } finally {
        fs.rmSync(workDir, {recursive: true, force: true})
    }
})

test('a refresh run that failed inside the backoff window blocks; an old failure does not', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-dispatch-'))
    try {
        const blocked = await writeInputsAndRun(dir, {
            routes: routesFor({failedRunUpdated_at: new Date(NOW_MS - FAILURE_BACKOFF_MS / 2).toISOString()}),
        })
        assert.equal(blocked.plan.sources[0].reason, 'recent-refresh-failure')

        const stale = await writeInputsAndRun(dir, {
            routes: routesFor({failedRunUpdated_at: new Date(NOW_MS - FAILURE_BACKOFF_MS - 60 * 1000).toISOString()}),
        })
        assert.equal(stale.plan.sources[0].dispatchable, true)
    } finally {
        fs.rmSync(dir, {recursive: true, force: true})
    }
})

test('a token-less dry run stays valid but marks the drifting release unverified', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-dispatch-'))
    try {
        const {plan} = await writeInputsAndRun(dir, {env: {GH_TOKEN: ''}})
        assert.equal(plan.verification, 'partial')
        assert.equal(plan.sources[0].dispatchable, false)
        assert.equal(plan.sources[0].reason, 'unverified-no-token')
    } finally {
        fs.rmSync(dir, {recursive: true, force: true})
    }
})

test('--execute dispatches the refresh with the release input and skips an already-refreshed lock', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-dispatch-'))
    try {
        const dispatchCalls = []
        const {plan, dispatchedCount} = await writeInputsAndRun(dir, {
            argvExtra: ['--execute'],
            dispatchCalls,
        })
        assert.equal(dispatchCalls.length, 1)
        assert.deepEqual(dispatchCalls[0].inputs, [['source', 'zilliz-cli'], ['release', TO], ['base_ref', 'master'], ['draft_pr', 'true']])
        assert.equal(plan.sources[0].dispatched, true)
        assert.equal(dispatchedCount, 1)

        // A refresh PR merged between the scan and the execute: the master lock
        // already carries the target release. The compare is version-based, so a
        // different pin commit does not defeat it.
        const skippedCalls = []
        const skipped = await writeInputsAndRun(dir, {
            argvExtra: ['--execute'],
            routes: routesFor({masterLock: lock({version: TO, commit: 'd'.repeat(40)})}),
            dispatchCalls: skippedCalls,
        })
        assert.deepEqual(skippedCalls, [])
        assert.equal(skipped.plan.sources[0].dispatchable, false)
        assert.equal(skipped.plan.sources[0].reason, 'already-refreshed-at-target')
    } finally {
        fs.rmSync(dir, {recursive: true, force: true})
    }
})

test('a failing dispatcher fails the run but the plan lands with the failure evidence', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-dispatch-'))
    try {
        const outPath = path.join(dir, 'plan.json')
        await assert.rejects(() => run({
            argv: [
                '--report', writeJson(dir, 'report.json', watchdogReport()),
                '--lock', writeJson(dir, 'lock.json', lock()),
                '--out', outPath,
                '--repo', 'o/r',
                '--execute',
            ],
            env: {GH_TOKEN: 't'.repeat(20)},
            fetchImpl: fetchStub(routesFor()),
            nowMs: NOW_MS,
            dispatchFn: () => {
                throw new Error('DISPATCH_FAILED: gh workflow run for zilliz-cli: 403')
            },
        }), /DISPATCH_FAILED/)
        const plan = JSON.parse(fs.readFileSync(outPath, 'utf8'))
        assert.equal(plan.sources[0].dispatchable, false)
        assert.equal(plan.sources[0].reason, 'dispatch-failed')
    } finally {
        fs.rmSync(dir, {recursive: true, force: true})
    }
})

test('malformed reports fail closed before any GitHub call', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-dispatch-'))
    try {
        const lockPath = writeJson(dir, 'lock.json', lock())
        const cases = [
            {report: {...watchdogReport(), schemaVersion: '1.0'}, error: /schemaVersion must be 2\.0/},
            {report: watchdogReport([reportSource({id: 'zilliz-sdk'})]), error: /absent from the lock/},
            {report: watchdogReport([reportSource({drift: {kind: 'new-release', from: '2.0.5'}})]), error: /no from\/to release pair/},
        ]
        for (const [index, {report, error}] of cases.entries()) {
            const reportPath = writeJson(dir, `bad-report-${index}.json`, report)
            await assert.rejects(() => runScenario({
                argv: ['--report', reportPath, '--lock', lockPath, '--out', path.join(dir, `plan-${index}.json`), '--repo', 'o/r'],
                routes: [[() => true, () => {
                    throw new Error('unexpected fetch')
                }]],
            }), error)
        }
    } finally {
        fs.rmSync(dir, {recursive: true, force: true})
    }
})

test('a release-pin report may carry head:null; the pin and the target release are what matter', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-dispatch-'))
    try {
        const {plan} = await writeInputsAndRun(dir, {
            report: watchdogReport([reportSource({head: null})]),
        })
        assert.equal(plan.sources[0].dispatchable, true)
    } finally {
        fs.rmSync(dir, {recursive: true, force: true})
    }
})

test('the plan never marks a source dispatchable without full verification', () => {
    const plan = {
        schemaVersion: 2,
        lane: 'cli',
        generatedAt: new Date(NOW_MS).toISOString(),
        repository: 'o/r',
        verification: 'partial',
        sources: [{id: 'zilliz-cli', from: '2.0.5', to: TO, dispatchable: true, reason: 'drift-with-no-open-refresh-pr'}],
    }
    assert.throws(() => validatePlan(plan), /partial verification plan/)
})

test('an unknown skip reason fails plan validation', () => {
    const plan = {
        schemaVersion: 2,
        lane: 'cli',
        generatedAt: new Date(NOW_MS).toISOString(),
        repository: 'o/r',
        verification: 'full',
        sources: [{id: 'zilliz-cli', dispatchable: false, reason: 'looks-fine-to-me'}],
    }
    assert.throws(() => validatePlan(plan), /unknown reason/)
})

// Characterisation of the lane's GitHub access: the CLI lane sends Accept and
// the bearer token only (no X-GitHub-Api-Version), walks the open-pull listing
// by page number, names failures with the lane's own error code, and asks the
// refresh-runs API about cli-upstream-refresh.yml.
const TOKEN = 't'.repeat(20)
const CLI_HEADERS = {Accept: 'application/vnd.github+json', Authorization: `Bearer ${TOKEN}`}
const PULLS = 'https://api.github.com/repos/o/r/pulls?state=open&per_page=100'

test('the dispatch reads through the shared reader with the CLI lane headers and workflow file', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-dispatch-'))
    try {
        const requests = []
        await run({
            argv: [
                '--report', writeJson(dir, 'report.json', watchdogReport()),
                '--lock', writeJson(dir, 'lock.json', lock()),
                '--out', path.join(dir, 'plan.json'),
                '--repo', 'o/r',
            ],
            env: {GITHUB_REPOSITORY: 'o/r', GH_TOKEN: TOKEN},
            fetchImpl: recordingFetch(fetchStub(routesFor()), requests),
            nowMs: NOW_MS,
            dispatchFn: () => {},
        })
        assert.deepEqual(requests, [
            {url: `${PULLS}&page=1`, headers: CLI_HEADERS},
            {url: 'https://api.github.com/repos/o/r/actions/workflows/cli-upstream-refresh.yml/runs?per_page=50', headers: CLI_HEADERS},
        ])
    } finally {
        fs.rmSync(dir, {recursive: true, force: true})
    }
})

test('a failed GitHub request names the URL and status under the CLI error code', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-dispatch-'))
    try {
        await assert.rejects(() => run({
            argv: [
                '--report', writeJson(dir, 'report.json', watchdogReport()),
                '--lock', writeJson(dir, 'lock.json', lock()),
                '--out', path.join(dir, 'plan.json'),
                '--repo', 'o/r',
            ],
            env: {GITHUB_REPOSITORY: 'o/r', GH_TOKEN: TOKEN},
            fetchImpl: async () => ({ok: false, status: 403}),
            nowMs: NOW_MS,
            dispatchFn: () => {},
        }), {message: `CLI_UPSTREAM_GITHUB_API_FAILED: ${PULLS}&page=1 -> 403`})
    } finally {
        fs.rmSync(dir, {recursive: true, force: true})
    }
})

test('the TOCTOU re-read fails closed when the master lock lacks the source', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-dispatch-'))
    try {
        const dispatchCalls = []
        await assert.rejects(() => writeInputsAndRun(dir, {
            argvExtra: ['--execute'],
            routes: routesFor({masterLock: {sources: [{id: 'zilliz-sdk', release: {version: '0.1.0'}}]}}),
            dispatchCalls,
        }), /CLI_UPSTREAM_GITHUB_API_FAILED: master lock has no source zilliz-cli/)
        assert.deepEqual(dispatchCalls, [])
    } finally {
        fs.rmSync(dir, {recursive: true, force: true})
    }
})