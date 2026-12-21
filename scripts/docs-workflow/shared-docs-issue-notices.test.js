'use strict'

// Contract tests for the read-only shared-docs issue surfaces (plan C8 / H.1).
//
// The renderers turn lane findings into dedupable issue bodies. What is pinned here:
//   - stable titles (exact-title dedupe in the workflows) and byte-deterministic bodies;
//   - the not-executable notice in every body: an issue is never a command surface;
//   - the blocked-removal recipe and pin identity, the marker request's human-only approval
//     path, and the cross-group advisory list with source/target groups;
//   - fail-closed on empty item lists (a notice without content would file a duplicate of an
//     issue that says nothing).

const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const {
    AWAITING_ADJUDICATION_LABEL,
    LANE_LABEL,
    NOT_EXECUTABLE_NOTE,
    blockedRemovalNotice,
    crossGroupNotice,
    markerRequestNotice,
} = require('./shared-docs-issue-notices')

const RUN_URL = 'https://github.com/zilliztech/zdoc/actions/runs/12345'

test('blocked removal carries the recipe, pins and the not-executable notice', () => {
    const notice = blockedRemovalNotice({
        group: 'node',
        runUrl: RUN_URL,
        fromPin: 'a'.repeat(40),
        toPin: 'b'.repeat(40),
        removedPublished: ['Client/Removed.md', 'Client/Another.md'],
        addedPending: ['Client/RenameTarget.md'],
    })
    assert.equal(notice.title, `[${LANE_LABEL}] node blocked: removed page(s) still published at the pin`)
    assert.match(notice.body, /Retiring a live route needs a human redirect decision/)
    assert.match(notice.body, /Tracking pin: `a{40}` → `b{40}`/)
    // Deterministic path order regardless of input order.
    const earlier = notice.body.indexOf('- `Client/Another.md`')
    assert.ok(earlier >= 0 && earlier < notice.body.indexOf('- `Client/Removed.md`'))
    assert.match(notice.body, /### Unadjudicated additions \(likely rename targets\)/)
    assert.match(notice.body, /- `Client\/RenameTarget.md`/)
    assert.match(notice.body, /- \*\*retire\*\*/)
    assert.match(notice.body, /- \*\*keep\*\*/)
    assert.match(notice.body, /- \*\*rename\*\*/)
    assert.match(notice.body, /re-run the lane \(`workflow_dispatch` → `update`, group `node`\)/)
    assert.ok(notice.body.includes(NOT_EXECUTABLE_NOTE))
    assert.match(notice.body, new RegExp(`${RUN_URL.replace(/[/.]/g, '\\$&')}`))
    assert.deepEqual(notice.labels, [LANE_LABEL])
    // Byte-deterministic: the same inputs render the identical body (a redelivered comment is a
    // reviewable no-op diff).
    const again = blockedRemovalNotice({
        group: 'node', runUrl: RUN_URL, fromPin: 'a'.repeat(40), toPin: 'b'.repeat(40),
        removedPublished: ['Client/Another.md', 'Client/Removed.md'], addedPending: ['Client/RenameTarget.md'],
    })
    assert.equal(again.body, notice.body)
})

test('blocked removal omits the additions section when there are none', () => {
    const notice = blockedRemovalNotice({
        group: 'cpp', runUrl: RUN_URL, fromPin: 'a'.repeat(40), toPin: 'b'.repeat(40),
        removedPublished: ['Client/Gone.md'],
    })
    assert.doesNotMatch(notice.body, /Unadjudicated additions/)
})

test('blocked removal fails closed without removable pages', () => {
    assert.throws(() => blockedRemovalNotice({ group: 'node', removedPublished: [] }), /at least one removed-but-published page/)
    assert.throws(() => blockedRemovalNotice({ group: '', removedPublished: ['x'] }), /requires --group/)
})

test('marker request lists items and routes approval to the controlled workflow, never the issue', () => {
    const notice = markerRequestNotice({
        group: 'python',
        runUrl: RUN_URL,
        items: [
            { id: 'mk-b', page: 'Client/session.md', summary: 'Cloud-only caveat missing upstream.' },
            { id: 'mk-a', page: 'Client/MilvusClient.md', summary: 'Second request.' },
        ],
    })
    assert.equal(notice.title, `[${LANE_LABEL}] python marker request: upstream marker proposal(s) awaiting a decision`)
    const first = notice.body.indexOf('- `mk-a` · `Client/MilvusClient.md`')
    assert.ok(first >= 0 && first < notice.body.indexOf('- `mk-b` · `Client/session.md`'), 'items render in stable page order')
    assert.match(notice.body, /marker-only upstream \*\*Draft\*\* PR/)
    assert.match(notice.body, /never auto-merged/)
    assert.ok(notice.body.includes(NOT_EXECUTABLE_NOTE))
    assert.deepEqual(notice.labels, [LANE_LABEL, AWAITING_ADJUDICATION_LABEL])
    assert.throws(() => markerRequestNotice({ group: 'python', items: [] }), /at least one item/)
})

test('cross-group suggestions aggregate targets and keep them advisory', () => {
    const notice = crossGroupNotice({
        runUrl: RUN_URL,
        items: [
            { id: 'cp-1', page: 'Client/A.md', source_group: 'node', placement_group: 'rust', placement_mode: 'cloud_page' },
            { id: 'cp-2', page: 'Session/B.md', source_group: 'node', placement_group: 'cpp', placement_mode: 'exclude' },
        ],
    })
    assert.equal(notice.title, `[${LANE_LABEL}] cross-group placement suggestions awaiting review`)
    assert.match(notice.body, /Cross-group placement is advisory only/)
    const cpp = notice.body.indexOf('`Session/B.md` → `cpp`')
    assert.ok(cpp >= 0 && cpp < notice.body.indexOf('`Client/A.md` → `rust`'), 'suggestions sort by target group')
    assert.match(notice.body, /target group's own lane is the only write path/)
    assert.ok(notice.body.includes(NOT_EXECUTABLE_NOTE))
    assert.deepEqual(notice.labels, [LANE_LABEL])
    assert.throws(() => crossGroupNotice({ items: [] }), /at least one item/)
})

test('the CLI writes {title, body} JSON and prints the dedupe title', testContext => {
    const root = fs.mkdtempSync(path.join(path.resolve(os.tmpdir()), 'issue-notices-'))
    testContext.after(() => fs.rmSync(root, { recursive: true, force: true }))
    const report = {
        group: 'node', from: 'a'.repeat(40), to: 'b'.repeat(40),
        removedPublished: ['Client/Removed.md'], addedPending: [],
    }
    const reportPath = path.join(root, 'report.json')
    fs.writeFileSync(reportPath, JSON.stringify(report))
    const outPath = path.join(root, 'nested', 'notice.json')
    const stdout = execFileSync('node', [
        'scripts/docs-workflow/shared-docs-issue-notices.js', 'blocked-removal',
        '--group', 'node', '--report', reportPath, '--run-url', RUN_URL, '--out', outPath,
    ], { encoding: 'utf8' })
    assert.equal(stdout.trim(), `[${LANE_LABEL}] node blocked: removed page(s) still published at the pin`)
    const written = JSON.parse(fs.readFileSync(outPath, 'utf8'))
    assert.equal(written.title, `[${LANE_LABEL}] node blocked: removed page(s) still published at the pin`)
    assert.ok(written.body.includes(NOT_EXECUTABLE_NOTE))

    const itemsPath = path.join(root, 'items.json')
    fs.writeFileSync(itemsPath, JSON.stringify([{ id: 'mk-1', page: 'Client/x.md', summary: 's' }]))
    const markerOut = path.join(root, 'marker.json')
    execFileSync('node', [
        'scripts/docs-workflow/shared-docs-issue-notices.js', 'marker-request',
        '--group', 'python', '--items', itemsPath, '--out', markerOut,
    ], { encoding: 'utf8' })
    const marker = JSON.parse(fs.readFileSync(markerOut, 'utf8'))
    assert.equal(marker.title, `[${LANE_LABEL}] python marker request: upstream marker proposal(s) awaiting a decision`)

    assert.throws(() => execFileSync('node', [
        'scripts/docs-workflow/shared-docs-issue-notices.js', 'blocked-removal',
        '--group', 'node', '--report', path.join(root, 'absent-report.json'), '--out', path.join(root, 'unused.json'),
    ], { encoding: 'utf8' }), /must name an existing file/)
})
