'use strict'

// Contract tests for the stale-proposal reminder (CA-WP10). The nightly watchdog hands this
// script the open-PR list; the tests pin the three properties the lane depends on: only
// proposal branches are classified, "waiting on a human" is decided by an empty ledger plus
// age (not by the PR's own title or comments), and an unreadable ledger is reported instead of
// guessed.

const test = require('node:test')
const assert = require('node:assert')

const { classifyBranch, decisionsIn, renderReminders, summarizeProposalPrs } = require('./shared-docs-proposal-reminders')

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
        prs: [pr(20, 'shared-docs-cloud-pages/node-aaaaaaaaaaaa', 9), pr(21, 'shared-docs-update/node-bbbbbbbbbbbb', 9)],
        repo: 'o/r',
        now: NOW,
        thresholdDays: 0,
        readLedger: ({ path: file }) => (file.includes('cloud-pages') ? undefined : 'not json'),
    })
    assert.equal(summary.unreadable, 2)
    assert.equal(summary.awaiting, 0)
    assert.equal(summary.rows.every(row => row.state === 'unreadable'), true)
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
    assert.match(rendered, /\| node \| 4 \| 0 \| awaiting \|/)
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