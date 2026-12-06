'use strict'

// Contract tests for the stale-proposal reminder (CA-WP10). The nightly watchdog hands this
// script the open-PR list; the tests pin the properties the lane depends on: only proposal
// branches are classified, "waiting on a human" is decided by an empty (or absent) ledger plus
// age (not by the PR's own title or comments), and a ledger that cannot be read or parsed is
// reported instead of guessed.

const test = require('node:test')
const assert = require('node:assert')

const {
    classifyBranch,
    decisionsIn,
    ledgerReadFailure,
    renderReminders,
    summarizeProposalPrs,
} = require('./shared-docs-proposal-reminders')

const NOW = Date.parse('2026-12-05T00:00:00.000Z')
const daysAgo = days => new Date(NOW - days * 24 * 60 * 60 * 1000).toISOString()

const pr = (number, headRefName, ageDays) => ({
    number, title: `candidate ${number}`, url: `https://github.com/o/r/pull/${number}`,
    headRefName, createdAt: daysAgo(ageDays), updatedAt: daysAgo(ageDays),
})

test('classifies both proposal lanes and ignores unrelated branches', () => {
    assert.deepEqual(classifyBranch('shared-docs-cloud-pages/node-0123456789ab'), {
        lane: 'cloud-pages', group: 'node', ledger: 'shared-docs/node/cloud-pages-adjudication.json',
    })
    assert.deepEqual(classifyBranch('shared-docs-cloud-pages/node-multi-deadbeef1234'), {
        lane: 'cloud-pages', group: 'node', ledger: 'shared-docs/node/cloud-pages-adjudication.json',
    })
    assert.deepEqual(classifyBranch('shared-docs-update/rust-0123456789ab'), {
        lane: 'manual', group: 'rust', ledger: 'shared-docs/rust/cloud-proposals-adjudication.json',
    })
    assert.deepEqual(classifyBranch('shared-docs-promote/node-sdk-0123456789ab'), {
        lane: 'manual', group: 'node-sdk', ledger: 'shared-docs/node-sdk/cloud-proposals-adjudication.json',
    })
    for (const branch of ['master', 'fix/thing', 'shared-docs-cloud-pages/node', 'shared-docs-update/node-xyz', 'docs-translation-staging']) {
        assert.equal(classifyBranch(branch), null, branch)
    }
})

test('reports an old empty ledger as awaiting, a young one as waiting, and a decided one apart', () => {
    const ledgers = new Map([
        ['shared-docs/node/cloud-pages-adjudication.json', JSON.stringify({ decisions: [] })],
        ['shared-docs/rust/cloud-proposals-adjudication.json', JSON.stringify({ decisions: [] })],
        ['shared-docs/node/cloud-proposals-adjudication.json', JSON.stringify({ decisions: [{ action: 'accept' }] })],
    ])
    const readLedger = ({ path: file }) => ledgers.get(file)
    const summary = summarizeProposalPrs({
        prs: [
            pr(10, 'shared-docs-cloud-pages/node-aaaaaaaaaaaa', 5),
            pr(11, 'shared-docs-update/rust-bbbbbbbbbbbb', 1),
            pr(12, 'shared-docs-update/node-cccccccccccc', 9),
            pr(13, 'fix/unrelated', 30),
        ],
        repo: 'o/r',
        thresholdDays: 3,
        now: NOW,
        readLedger,
    })
    assert.equal(summary.checked, 3)
    assert.equal(summary.awaiting, 1)
    assert.equal(summary.waiting, 1)
    assert.equal(summary.adjudicated, 1)
    assert.deepEqual(summary.rows.map(row => row.number), [10, 11, 12])
    const awaiting = summary.rows.find(row => row.number === 10)
    assert.equal(awaiting.age_days, 5)
    assert.equal(awaiting.decisions, 0)
    assert.equal(awaiting.state, 'awaiting')
})

test('an unreadable or malformed ledger is reported, never treated as awaiting', () => {
    const summary = summarizeProposalPrs({
        prs: [pr(20, 'shared-docs-cloud-pages/node-aaaaaaaaaaaa', 9), pr(21, 'shared-docs-update/node-bbbbbbbbbbbb', 9),
            pr(22, 'shared-docs-update/rust-cccccccccccc', 9)],
        repo: 'o/r',
        now: NOW,
        thresholdDays: 0,
        readLedger: ({ path: file }) => (file.includes('cloud-pages')
            ? { error: 'gh: Server Error (HTTP 500)' }
            : 'not json'),
    })
    assert.equal(summary.unreadable, 3)
    assert.equal(summary.awaiting, 0)
    assert.equal(summary.rows.every(row => row.state === 'unreadable'), true)
})

test('a branch without a ledger snapshot ages into awaiting instead of unreadable', () => {
    const summary = summarizeProposalPrs({
        prs: [pr(50, 'shared-docs-update/node-aaaaaaaaaaaa', 5), pr(51, 'shared-docs-update/rust-bbbbbbbbbbbb', 1)],
        repo: 'o/r',
        now: NOW,
        thresholdDays: 3,
        readLedger: () => ({ absent: true }),
    })
    assert.equal(summary.checked, 2)
    assert.equal(summary.awaiting, 1)
    assert.equal(summary.waiting, 1)
    assert.equal(summary.unreadable, 0)
    assert.equal(summary.no_snapshot, 2)
    assert.deepEqual(summary.rows.map(row => row.ledger_state), ['none', 'none'])
    assert.deepEqual(summary.rows.map(row => row.decisions), [0, 0])
})

test('ledgerReadFailure separates a missing file from every other read failure', () => {
    assert.deepEqual(ledgerReadFailure({ status: 1, stderr: 'gh: Not Found (HTTP 404)\n' }), { absent: true })
    assert.deepEqual(ledgerReadFailure({ status: 1, stderr: 'gh: Server Error (HTTP 500)\n' }), {
        error: 'gh: Server Error (HTTP 500)',
    })
    assert.deepEqual(ledgerReadFailure({ status: 1, stderr: 'gh: API rate limit exceeded (HTTP 403)\n' }), {
        error: 'gh: API rate limit exceeded (HTTP 403)',
    })
    // A real spawn failure carries `status: null`, not `undefined`.
    assert.deepEqual(ledgerReadFailure({ status: null, code: 'ENOENT', message: 'spawnSync gh ENOENT' }), {
        error: 'spawnSync gh ENOENT',
    })
    assert.deepEqual(ledgerReadFailure({ code: 'ENOENT', message: 'spawnSync gh ENOENT' }), {
        error: 'spawnSync gh ENOENT',
    })
    // A 404 for the ref (deleted branch) is a read failure, not an absent ledger.
    assert.deepEqual(ledgerReadFailure({ status: 1, stderr: 'gh: No commit found for the ref gone (HTTP 404)\n' }), {
        error: 'gh: No commit found for the ref gone (HTTP 404)',
    })
    // Prose "not found" inside a 5xx body must not be read as an absent ledger.
    assert.deepEqual(ledgerReadFailure({ status: 1, stderr: 'gh: resource not found (HTTP 502)\n' }), {
        error: 'gh: resource not found (HTTP 502)',
    })
    assert.equal(Object.hasOwn(ledgerReadFailure({ status: 1, stderr: 'gh: Bad credentials (HTTP 401)\n' }), 'absent'), false)
})

test('renders the awaiting PR with its lane, group, age and decision count', () => {
    const summary = summarizeProposalPrs({
        prs: [pr(31, 'shared-docs-cloud-pages/node-aaaaaaaaaaaa', 4)],
        repo: 'o/r', now: NOW, thresholdDays: 3,
        readLedger: () => JSON.stringify({ decisions: [] }),
    })
    const rendered = renderReminders(summary)
    assert.match(rendered, /## Proposal PRs awaiting adjudication/)
    assert.match(rendered, /#31/)
    assert.match(rendered, /cloud-pages/)
    assert.match(rendered, /\| node \| 4 \| snapshot \| 0 \| awaiting \|/)
    assert.match(rendered, /Read-only reminder/)
})

test('an empty result says so instead of printing an empty table', () => {
    const rendered = renderReminders(summarizeProposalPrs({
        prs: [pr(40, 'fix/unrelated', 10)], repo: 'o/r', now: NOW, readLedger: () => undefined,
    }))
    assert.match(rendered, /No open proposal pull request was found/)
    assert.doesNotMatch(rendered, /\| PR \|/)
})

test('decisionsIn accepts only a decisions array', () => {
    assert.equal(decisionsIn('{"decisions":[{},{}]}'), 2)
    assert.equal(decisionsIn('{"decisions":[]}'), 0)
    assert.equal(decisionsIn('{"items":[]}'), undefined)
    assert.equal(decisionsIn('not json'), undefined)
    assert.equal(decisionsIn(undefined), undefined)
})