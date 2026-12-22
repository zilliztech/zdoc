'use strict'

// Contract tests for the H.3 exact-head write-reviewer approval gate (PR-5).
//
// The gate decides whether generated shared-docs / cloud-sdk English curation candidates carry
// a native human approval on the exact current head. Everything safety-relevant is pinned here
// against stubbed GitHub API fixtures:
//   - gating: only lane/curation branch shapes and labels are gated; any other PR is
//     `not-required` so the check can be required on the base branch without side effects;
//   - identity: bot and author reviews never count, latest opinion per reviewer wins,
//     DISMISSED removes a verdict, and a review pinned to an older head is stale;
//   - permission: only admin/write/maintain collaborators can satisfy the gate;
//   - CHANGES_REQUESTED at the head fails with a distinct reason;
//   - fail-closed: missing head identity, moved head, API failure — all failing verdicts.

const test = require('node:test')
const assert = require('node:assert/strict')
const {
    classifyApproval,
    isGatedCandidate,
    candidateReviewsAtHead,
    runCheck,
} = require('./write-review-approval')

const HEAD = 'a'.repeat(40)
const OLD_HEAD = '1'.repeat(40)

const reviewer = (id, login, overrides = {}) => ({ id, login, type: 'User', ...overrides })

const pullFixture = (overrides = {}) => ({
    number: 2346,
    head: { ref: 'shared-docs-cloud-pages/node-abc123def456', sha: HEAD },
    base: { ref: 'master', sha: 'b'.repeat(40) },
    user: { id: 1, login: 'github-actions[bot]', type: 'Bot' },
    labels: [{ name: 'shared-docs-lane' }],
    ...overrides,
})

const reviewFixture = (overrides = {}) => ({
    user: reviewer(2, 'alice'),
    state: 'APPROVED',
    commit_id: HEAD,
    submitted_at: '2026-12-21T00:00:00Z',
    ...overrides,
})

const permissionOf = map => login => map[login]

test('gating matches lane candidate branches and lane labels only', () => {
    assert.equal(isGatedCandidate({ headRefName: 'shared-docs-update/node-abc123def456' }), true)
    assert.equal(isGatedCandidate({ headRefName: 'shared-docs-promote/cpp-abc123def456' }), true)
    assert.equal(isGatedCandidate({ headRefName: 'shared-docs-cloud-pages/node-multi-abc123def456' }), true)
    assert.equal(isGatedCandidate({ headRefName: 'feature/manual-tweaks', labels: [{ name: 'shared-docs-lane' }] }), true)
    assert.equal(isGatedCandidate({ headRefName: 'cloud-sdk-english-curation/123', labels: [{ name: 'cloud-sdk-english-curation' }] }), true)
    assert.equal(isGatedCandidate({ headRefName: 'shared-docs-update/node' }), false, 'a branch without a candidate hash is not a lane branch')
    assert.equal(isGatedCandidate({ headRefName: 'feature/x', labels: [{ name: 'bug' }] }), false)
    assert.equal(isGatedCandidate({ headRefName: undefined }), false)
})

test('an approval at the exact head from a write reviewer satisfies the gate', () => {
    const verdict = classifyApproval({
        pull: pullFixture(),
        reviews: [reviewFixture()],
        permissionOf: permissionOf({ alice: 'write' }),
    })
    assert.deepEqual(verdict, {
        required: true,
        status: 'approved',
        reason: 'approved at the current head by alice (write)',
        reviewer: 'alice',
    })
    for (const permission of ['admin', 'maintain']) {
        assert.equal(classifyApproval({ pull: pullFixture(), reviews: [reviewFixture()], permissionOf: permissionOf({ alice: permission }) }).status, 'approved')
    }
})

test('bot, author, read-permission and unresolvable reviewers never satisfy the gate', () => {
    const base = { pull: pullFixture(), permissionOf: permissionOf({ 'renovate[bot]': 'write', alice: 'read' }) }
    assert.equal(classifyApproval({ ...base, reviews: [reviewFixture({ user: reviewer(3, 'renovate[bot]', { type: 'Bot' }) })] }).status, 'pending')
    assert.equal(classifyApproval({ ...base, reviews: [reviewFixture({ user: reviewer(1, 'github-actions[bot]', { type: 'Bot' }) })] }).status, 'pending')
    assert.equal(classifyApproval({ ...base, reviews: [reviewFixture()] }).status, 'pending', 'read permission is not a write review')
    assert.equal(classifyApproval({ ...base, reviews: [reviewFixture()], permissionOf: permissionOf({}) }).status, 'pending', 'an unresolved permission cannot approve')
    assert.equal(classifyApproval({ ...base, reviews: [reviewFixture({ user: reviewer(1, 'author', { type: 'User' }) })], pull: pullFixture({ user: { id: 1, login: 'author', type: 'User' } }) }).status, 'pending', 'the author cannot approve their own pull request')
})

test('stale approvals and dismissals do not count; latest opinion per reviewer wins', () => {
    const pull = pullFixture()
    const base = { pull, permissionOf: permissionOf({ alice: 'write' }) }
    assert.equal(classifyApproval({ ...base, reviews: [reviewFixture({ commit_id: OLD_HEAD })] }).status, 'pending', 'a review pinned to an older head is stale')
    assert.equal(
        classifyApproval({ ...base, reviews: [reviewFixture(), reviewFixture({ state: 'DISMISSED' })] }).status,
        'pending',
        'a dismissal removes the earlier approval',
    )
    assert.equal(
        classifyApproval({ ...base, reviews: [reviewFixture({ state: 'CHANGES_REQUESTED' }), reviewFixture({ submitted_at: '2026-12-21T01:00:00Z' })] }).status,
        'approved',
        'a later approval supersedes changes-requested from the same reviewer',
    )
    // A COMMENT state never replaces a verdict.
    assert.equal(
        classifyApproval({ ...base, reviews: [reviewFixture(), reviewFixture({ state: 'COMMENTED' })] }).status,
        'approved',
    )
})

test('changes requested at the current head fails with a distinct reason until re-review', () => {
    const verdict = classifyApproval({
        pull: pullFixture(),
        reviews: [reviewFixture({ state: 'CHANGES_REQUESTED' })],
        permissionOf: permissionOf({ alice: 'write' }),
    })
    assert.equal(verdict.status, 'changes-requested')
    assert.match(verdict.reason, /requested changes at the current head/)
    // A stale CHANGES_REQUESTED is not a blocker; the check reports pending instead.
    const stale = classifyApproval({
        pull: pullFixture(),
        reviews: [reviewFixture({ state: 'CHANGES_REQUESTED', commit_id: OLD_HEAD })],
        permissionOf: permissionOf({ alice: 'write' }),
    })
    assert.equal(stale.status, 'pending')
})

test('unrelated pull requests are not-required and every unverifiable shape fails closed', () => {
    const unrelated = classifyApproval({
        pull: pullFixture({ head: { ref: 'feature/docs-tweak', sha: HEAD }, labels: [] }),
        reviews: [],
        permissionOf: () => undefined,
    })
    assert.deepEqual(unrelated, { required: false, status: 'not-required', reason: 'the pull request is not a shared-docs candidate or cloud-sdk English curation surface' })

    const writeAlice = permissionOf({ alice: 'write' })
    assert.equal(
        classifyApproval({ pull: { head: { ref: 'shared-docs-update/node-abc123def456' } }, reviews: [reviewFixture()], permissionOf: writeAlice }).status,
        'unverifiable',
        'a pull record without an exact head sha cannot be graded',
    )
    assert.equal(classifyApproval({ pull: pullFixture(), reviews: 'nope', permissionOf: writeAlice }).status, 'unverifiable')
    assert.equal(classifyApproval({ pull: pullFixture({ user: undefined }), reviews: [reviewFixture()], permissionOf: writeAlice }).status, 'unverifiable')
})

test('candidateReviewsAtHead reduces the review list to head-pinned candidate verdicts', () => {
    const pull = pullFixture()
    const candidates = candidateReviewsAtHead(pull, [
        reviewFixture({ commit_id: OLD_HEAD }),
        reviewFixture(),
        reviewFixture({ user: reviewer(3, 'bob'), state: 'CHANGES_REQUESTED', submitted_at: '2026-12-21T02:00:00Z' }),
        reviewFixture({ user: reviewer(3, 'bob'), state: 'APPROVED', submitted_at: '2026-12-21T03:00:00Z' }),
        reviewFixture({ user: reviewer(4, 'bot', { type: 'Bot' }) }),
    ])
    assert.deepEqual(candidates.map(entry => `${entry.login}:${entry.state}`), ['alice:APPROVED', 'bob:APPROVED'])
})

// `check` with a stubbed transport: same shapes the REST API returns, including pagination.
function routesFetch(routes) {
    const calls = []
    // Longest prefix wins, so `/pulls/N/reviews` never resolves to the `/pulls/N` route.
    const ordered = [...routes].sort((left, right) => right[0].length - left[0].length)
    const fetchImpl = async url => {
        const path = new URL(url).pathname + new URL(url).search
        calls.push(path)
        const route = ordered.find(([pattern]) => path.startsWith(pattern))
        if (!route) throw new Error(`unexpected fetch: ${path}`)
        const [, body] = route
        return { ok: true, json: async () => typeof body === 'function' ? body(path) : body }
    }
    return { fetchImpl, calls }
}

test('runCheck approves from live API shapes and stays pending without reviews', async () => {
    const { fetchImpl, calls } = routesFetch([
        ['/repos/o/r/pulls/2346', pullFixture()],
        ['/repos/o/r/pulls/2346/reviews', [reviewFixture()]],
        ['/repos/o/r/collaborators/alice/permission', { permission: 'write' }],
    ])
    const verdict = await runCheck({
        fetchImpl,
        argv: ['--pr', '2346', '--repo', 'o/r', '--token-env', 'T', '--head-sha', HEAD],
        env: { T: 'token' },
    })
    assert.equal(verdict.status, 'approved')
    assert.ok(calls.some(path => path.includes('/reviews?per_page=100&page=1')))

    const failing = await runCheck({
        fetchImpl: routesFetch([
            ['/repos/o/r/pulls/2346', pullFixture()],
            ['/repos/o/r/pulls/2346/reviews', []],
        ]).fetchImpl,
        argv: ['--pr', '2346', '--repo', 'o/r', '--token-env', 'T'],
        env: { T: 'token' },
    })
    assert.equal(failing.status, 'pending')
    assert.match(failing.reason, /no reviewer with write permission has approved/)
})

test('runCheck fails closed when the head moved or the API breaks', async () => {
    const moved = await runCheck({
        fetchImpl: routesFetch([['/repos/o/r/pulls/2346', pullFixture({ head: { ref: 'shared-docs-update/node-abc123def456', sha: 'e'.repeat(40) } })]]).fetchImpl,
        argv: ['--pr', '2346', '--repo', 'o/r', '--token-env', 'T', '--head-sha', HEAD],
        env: { T: 'token' },
    })
    assert.equal(moved.status, 'unverifiable')
    assert.match(moved.reason, /head moved/)

    await assert.rejects(
        runCheck({
            fetchImpl: async () => { throw new Error('socket down') },
            argv: ['--pr', '2346', '--repo', 'o/r', '--token-env', 'T'],
            env: { T: 'token' },
        }),
        /GITHUB_API_FAILED: pull 2346: socket down/,
    )

    // changes-requested from an admin reviewer yields the failing verdict (the workflow turns
    // it into a non-zero exit), not an exception.
    const changes = await runCheck({
        fetchImpl: routesFetch([
            ['/repos/o/r/pulls/2346', pullFixture()],
            ['/repos/o/r/pulls/2346/reviews', [reviewFixture({ user: reviewer(3, 'bob'), state: 'CHANGES_REQUESTED' })]],
            ['/repos/o/r/collaborators/bob/permission', { permission: 'admin' }],
        ]).fetchImpl,
        argv: ['--pr', '2346', '--repo', 'o/r', '--token-env', 'T'],
        env: { T: 'token' },
    })
    assert.equal(changes.status, 'changes-requested')
})
