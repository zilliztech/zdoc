'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const { createSharedDocsDecisionRecord } = require('./decision-store')
const {
  closedUnmergedIssueContent,
  commitMarkerDeliveryPlan,
  deliverMarkerBatchPullRequest,
  deliverMarkerPullRequest,
  insertMarkerLines,
  isHumanApprovedMarkerDecision,
  loadMarkerState,
  markerKey,
  markerTransformGate,
  notifyRejectedMarkers,
  planMarkerDelivery,
  planMarkerDeliveryBatch,
  recordMarkerPullRequestOutcome,
  refreshOpenMarkerEntries,
  validateMarkerOnlyDiff,
  validateMarkerOnlyFileDiff,
} = require('./marker-delivery')

const SOURCE_FILE = 'API_Reference/milvus-sdk-node/v3.0.x/Collections/createCollection.md'
const BASE_TEXT = [
  '# createCollection()',
  '',
  'Creates a collection.',
  '',
  '## Parameters',
  '',
  '- `db_name` (*string*) -',
  '',
].join('\n')

function request(overrides = {}) {
  return {
    repository: 'milvus-io/web-content',
    file: SOURCE_FILE,
    anchor_heading: 'createCollection()',
    proposed_block_id: 'cloud-create-collection',
    transform_draft: {operation: 'add', position: 'after'},
    ...overrides,
  }
}

function markerDecision(overrides = {}) {
  const req = request(overrides.request)
  return createSharedDocsDecisionRecord({
    group: 'node',
    kind: 'propose_upstream_marker',
    page: 'Collections/createCollection.md',
    outcome: overrides.outcome ?? 'accepted',
    actor: overrides.actor ?? {type: 'human', id: 'docs-reviewer'},
    reason: 'Approved to add a stable upstream injection point',
    inputHash: 'a'.repeat(64),
    decidedAt: '2026-12-21T00:00:00.000Z',
    details: {upstream_marker_request: req},
  })
}

test('inserts exactly the paired markers at the declared anchor and rejects any non-marker diff', () => {
  const after = insertMarkerLines(BASE_TEXT, request())
  assert.equal(after.status, 'planned')
  assert.equal(after.text, [
    '# createCollection()',
    '<!-- doc:block:start id="cloud-create-collection" -->',
    '<!-- doc:block:end id="cloud-create-collection" -->',
    '',
    'Creates a collection.',
    '',
    '## Parameters',
    '',
    '- `db_name` (*string*) -',
    '',
  ].join('\n'))
  assert.equal(validateMarkerOnlyDiff({baseText: BASE_TEXT, nextText: after.text, request: request()}).ok, true)

  const before = insertMarkerLines(BASE_TEXT, request({transform_draft: {operation: 'add', position: 'before'}}))
  assert.equal(before.text.split('\n')[0], '<!-- doc:block:start id="cloud-create-collection" -->')
  assert.equal(validateMarkerOnlyDiff({baseText: BASE_TEXT, nextText: before.text, request: request({transform_draft: {operation: 'add', position: 'before'}})}).ok, true)

  // Cloud-side prose or an unrelated byte change is outside the whitelist.
  const withProse = BASE_TEXT.replace('# createCollection()\n', '# createCollection()\n<!-- doc:block:start id="cloud-create-collection" -->\n<!-- doc:block:end id="cloud-create-collection" -->\nCloud-only prose\n')
  const proseCheck = validateMarkerOnlyDiff({baseText: BASE_TEXT, nextText: withProse, request: request()})
  assert.equal(proseCheck.ok, false)
  assert.match(proseCheck.errors.join('; '), /diff must insert exactly the two marker lines|base lines outside/)

  const changedProse = after.text.replace('Creates a collection.', 'Cloud-only replacement prose.')
  const proseEdit = validateMarkerOnlyDiff({baseText: BASE_TEXT, nextText: changedProse, request: request()})
  assert.equal(proseEdit.ok, false)
  assert.match(proseEdit.errors.join('; '), /base lines outside the marker insertion/)

  const wrongMarker = after.text.replace('doc:block:end id="cloud-create-collection"', 'doc:block:end id="other-block"')
  assert.equal(validateMarkerOnlyDiff({baseText: BASE_TEXT, nextText: wrongMarker, request: request()}).ok, false)

  const moved = insertMarkerLines(BASE_TEXT, request({anchor_heading: 'Parameters', transform_draft: {operation: 'add', position: 'after'}}))
  assert.equal(validateMarkerOnlyDiff({baseText: BASE_TEXT, nextText: moved.text, request: request()}).ok, false, 'markers must stay at the declared anchor')

  // Already-present marker pairs are a dedupe skip, never rewritten.
  const already = insertMarkerLines(after.text, request())
  assert.equal(already.status, 'already-present')

  const fileDiff = validateMarkerOnlyFileDiff({files: [{path: SOURCE_FILE, baseText: BASE_TEXT, nextText: after.text}], request: request()})
  assert.equal(fileDiff.ok, true)
  const badFiles = validateMarkerOnlyFileDiff({
    files: [
      {path: SOURCE_FILE, baseText: BASE_TEXT, nextText: after.text},
      {path: 'README.md', baseText: 'a\n', nextText: 'b\n'},
    ],
    request: request(),
  })
  assert.equal(badFiles.ok, false)
  assert.match(badFiles.errors.join('; '), /changed 2 files/)
  const wrongPath = validateMarkerOnlyFileDiff({files: [{path: 'README.md', baseText: BASE_TEXT, nextText: after.text}], request: request()})
  assert.equal(wrongPath.ok, false)
  assert.match(wrongPath.errors.join('; '), /not the declared upstream file/)
})

test('approval gate blocks automatic upstream PRs and only human-approved decisions plan a marker-only Draft PR', () => {
  const agentDecision = markerDecision({actor: {type: 'agent', id: 'agent:propose'}})
  assert.equal(isHumanApprovedMarkerDecision(agentDecision), false)
  const unapproved = planMarkerDelivery({
    decision: agentDecision,
    sourceRepository: 'milvus-io/web-content',
    group: 'node',
    upstreamFileText: BASE_TEXT,
  })
  assert.equal(unapproved.status, 'blocked')
  assert.equal(unapproved.approved, false)
  assert.equal(unapproved.reason, 'APPROVAL_REQUIRED')
  assert.equal(unapproved.prArgs, undefined)

  const deferred = planMarkerDelivery({
    decision: markerDecision({outcome: 'deferred'}),
    sourceRepository: 'milvus-io/web-content',
    group: 'node',
    upstreamFileText: BASE_TEXT,
  })
  assert.equal(deferred.status, 'blocked')

  const approved = planMarkerDelivery({
    decision: markerDecision(),
    sourceRepository: 'milvus-io/web-content',
    group: 'node',
    upstreamFileText: BASE_TEXT,
    remoteBranchExists: true,
    now: '2026-12-21T01:00:00.000Z',
  })
  assert.equal(approved.status, 'approved')
  assert.equal(approved.approved, true)
  assert.equal(approved.draft, true)
  assert.equal(approved.noAutoMerge, true)
  assert.equal(approved.branch, 'cloud-marker/cloud-create-collection')
  assert.equal(approved.rearm.deleteRemoteBranch, true)
  assert.equal(approved.rearm.reason, 'stale-without-open-pr')
  assert.ok(approved.prArgs.includes('--draft'))
  assert.deepEqual(approved.prArgs.slice(approved.prArgs.indexOf('--label'), approved.prArgs.indexOf('--label') + 2), ['--label', 'cloud-marker'])
  assert.ok(approved.prArgs.includes('--repo') && approved.prArgs.includes('milvus-io/web-content'))
  assert.ok(!approved.prArgs.some(arg => /--auto|--merge/.test(arg)))
  assert.match(approved.nextText, /<!-- doc:block:start id="cloud-create-collection" -->/)
  assert.match(approved.prBody, /No Cloud-only prose, page content, transform fragment/)

  const alreadyPresent = planMarkerDelivery({
    decision: markerDecision(),
    sourceRepository: 'milvus-io/web-content',
    group: 'node',
    upstreamFileText: approved.nextText,
  })
  assert.equal(alreadyPresent.status, 'already-present')
  assert.equal(alreadyPresent.deduped, true)
  assert.equal(alreadyPresent.prArgs, undefined)
})

test('marker delivery persists PR URL/head/status, dedupes open PRs, rejects closed-unmerged without reopening, and gates transform on pin catch-up', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'marker-delivery-state-'))
  try {
    const statePath = path.join(dir, 'upstream-markers.json')
    const approved = planMarkerDelivery({
      decision: markerDecision(),
      sourceRepository: 'milvus-io/web-content',
      group: 'node',
      upstreamFileText: BASE_TEXT,
      now: '2026-12-21T01:00:00.000Z',
    })
    const committed = commitMarkerDeliveryPlan({plan: approved, statePath, now: '2026-12-21T01:00:00.000Z'})
    assert.equal(committed.written, true)
    const key = markerKey({repository: 'milvus-io/web-content', file: SOURCE_FILE, proposed_block_id: 'cloud-create-collection'})
    assert.equal(approved.key, key)
    assert.equal(loadMarkerState(statePath).state.entries[0].status, 'planned')

    const opened = recordMarkerPullRequestOutcome({
      statePath,
      key,
      outcome: 'open',
      prUrl: 'https://github.com/milvus-io/web-content/pull/777',
      prNumber: 777,
      headSha: 'b'.repeat(40),
      now: '2026-12-21T01:05:00.000Z',
    })
    assert.equal(opened.entry.status, 'open')
    assert.equal(opened.entry.pr_url, 'https://github.com/milvus-io/web-content/pull/777')
    assert.equal(opened.entry.head_sha, 'b'.repeat(40))

    const deduped = planMarkerDelivery({
      decision: markerDecision(),
      sourceRepository: 'milvus-io/web-content',
      group: 'node',
      upstreamFileText: BASE_TEXT,
      previousEntry: loadMarkerState(statePath).state.entries[0],
      openPullRequest: true,
    })
    assert.equal(deduped.status, 'open-existing')
    assert.equal(deduped.deduped, true)
    assert.equal(deduped.pr_url, 'https://github.com/milvus-io/web-content/pull/777')

    // Upstream closed without merging -> rejected, never auto-reopened.
    const closed = planMarkerDelivery({
      decision: markerDecision(),
      sourceRepository: 'milvus-io/web-content',
      group: 'node',
      upstreamFileText: BASE_TEXT,
      previousEntry: loadMarkerState(statePath).state.entries[0],
      upstreamPrState: {state: 'closed', merged: false, url: 'https://github.com/milvus-io/web-content/pull/777'},
      now: '2026-12-21T02:00:00.000Z',
    })
    assert.equal(closed.status, 'rejected')
    assert.equal(closed.noAutoReopen, true)
    assert.equal(closed.event, 'upstream-closed-unmerged')
    commitMarkerDeliveryPlan({plan: closed, statePath, now: '2026-12-21T02:00:00.000Z'})
    const afterReject = loadMarkerState(statePath).state.entries[0]
    assert.equal(afterReject.status, 'rejected')
    assert.equal(afterReject.no_auto_reopen, true)

    const noReopen = planMarkerDelivery({
      decision: markerDecision(),
      sourceRepository: 'milvus-io/web-content',
      group: 'node',
      upstreamFileText: BASE_TEXT,
      previousEntry: afterReject,
    })
    assert.equal(noReopen.status, 'rejected')
    assert.equal(noReopen.noAutoReopen, true)
    assert.equal(noReopen.prArgs, undefined)

    // Reset to open, then merge: local transform waits for the group's pin to catch up.
    recordMarkerPullRequestOutcome({statePath, key, outcome: 'open', prUrl: 'https://github.com/milvus-io/web-content/pull/778', headSha: 'c'.repeat(40)})
    const merged = planMarkerDelivery({
      decision: markerDecision(),
      sourceRepository: 'milvus-io/web-content',
      group: 'node',
      upstreamFileText: BASE_TEXT,
      previousEntry: loadMarkerState(statePath).state.entries[0],
      upstreamPrState: {state: 'closed', merged: true, url: 'https://github.com/milvus-io/web-content/pull/778', merge_commit_sha: 'd'.repeat(40)},
      now: '2026-12-21T03:00:00.000Z',
    })
    assert.equal(merged.status, 'merged')
    commitMarkerDeliveryPlan({plan: merged, statePath, now: '2026-12-21T03:00:00.000Z'})
    const mergedEntry = loadMarkerState(statePath).state.entries[0]
    assert.equal(mergedEntry.status, 'merged')
    assert.equal(mergedEntry.merge_commit_sha, 'd'.repeat(40))

    const markerText = insertMarkerLines(BASE_TEXT, request()).text
    const notCaughtUp = markerTransformGate({
      entry: mergedEntry,
      markerId: 'cloud-create-collection',
      pinCommit: 'c'.repeat(40),
      upstreamFileTextAtPin: BASE_TEXT,
    })
    assert.equal(notCaughtUp.ready, false)
    assert.equal(notCaughtUp.reason, 'PIN_NOT_CAUGHT_UP')
    const caughtUp = markerTransformGate({
      entry: mergedEntry,
      markerId: 'cloud-create-collection',
      pinCommit: 'd'.repeat(40),
      upstreamFileTextAtPin: markerText,
    })
    assert.equal(caughtUp.ready, true)
    assert.equal(caughtUp.reason, 'PIN_CAUGHT_UP')
    const markerMissingAtPin = markerTransformGate({
      entry: mergedEntry,
      markerId: 'cloud-create-collection',
      pinCommit: 'd'.repeat(40),
      upstreamFileTextAtPin: BASE_TEXT,
    })
    assert.equal(markerMissingAtPin.ready, false)
    assert.equal(markerMissingAtPin.reason, 'MARKER_NOT_AT_PIN')
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})


test('marker delivery uses the shared rearm helper before a non-forceful push and opens a Draft PR through the shared args', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'marker-delivery-exec-'))
  try {
    const repo = path.join(dir, 'upstream')
    const file = path.join(repo, SOURCE_FILE)
    fs.mkdirSync(path.dirname(file), {recursive: true})
    fs.writeFileSync(file, BASE_TEXT)
    const statePath = path.join(dir, 'upstream-markers.json')
    const plan = planMarkerDelivery({
      decision: markerDecision(),
      sourceRepository: 'milvus-io/web-content',
      group: 'node',
      upstreamFileText: BASE_TEXT,
      remoteBranchExists: true,
      now: '2026-12-21T01:00:00.000Z',
    })
    assert.equal(plan.status, 'approved')
    const calls = []
    const fakeSpawn = (command, args) => {
      calls.push({command, args: [...args]})
      const joined = `${command} ${args.join(' ')}`
      if (joined.includes('gh pr list') && args.includes('length')) return {status: 0, stdout: '0\n', stderr: ''}
      if (joined.includes('git ls-remote --exit-code --heads')) return {status: 0, stdout: '', stderr: ''}
      if (joined.includes('git -C') && joined.includes('diff --cached --name-only')) return {status: 0, stdout: `${SOURCE_FILE}\n`, stderr: ''}
      if (joined.includes('git -C') && joined.includes('rev-parse HEAD')) return {status: 0, stdout: `${'e'.repeat(40)}\n`, stderr: ''}
      if (joined.includes('gh pr create')) return {status: 0, stdout: 'https://github.com/milvus-io/web-content/pull/9001\n', stderr: ''}
      return {status: 0, stdout: '', stderr: ''}
    }
    const opened = deliverMarkerPullRequest({
      plan,
      upstreamRepoDir: repo,
      token: 'test-token',
      statePath,
      spawn: fakeSpawn,
      now: '2026-12-21T01:05:00.000Z',
    })
    assert.equal(opened.status, 'opened')
    assert.equal(opened.draft, true)
    assert.equal(opened.prUrl, 'https://github.com/milvus-io/web-content/pull/9001')
    assert.equal(opened.headSha, 'e'.repeat(40))
    assert.equal(fs.readFileSync(file, 'utf8'), plan.nextText)
    const inserted = plan.nextText.split('\n').filter(line => !line.includes('doc:block:'))
    assert.equal(inserted.join('\n'), BASE_TEXT)

    const prListIndex = calls.findIndex(call => `${call.command} ${call.args.join(' ')}`.includes('gh pr list'))
    const staleDeleteIndex = calls.findIndex(call => call.command === 'git' && call.args.includes('push') && call.args.includes('--delete'))
    const pushIndex = calls.findIndex(call => call.command === 'git' && call.args.includes('push') && !call.args.includes('--delete'))
    const createIndex = calls.findIndex(call => call.command === 'gh' && call.args[0] === 'pr' && call.args[1] === 'create')
    assert.ok(prListIndex >= 0 && staleDeleteIndex > prListIndex, 'shared rearm must query then delete the stale branch')
    assert.ok(pushIndex > staleDeleteIndex, 'fresh non-forceful push must follow stale-branch rearm')
    assert.ok(createIndex > pushIndex, 'Draft PR is created after pushing the marker branch')
    const createArgs = calls[createIndex].args
    assert.ok(createArgs.includes('--draft'))
    assert.deepEqual(createArgs.slice(createArgs.indexOf('--label'), createArgs.indexOf('--label') + 2), ['--label', 'cloud-marker'])
    assert.ok(createArgs.includes('milvus-io/web-content'))
    assert.ok(!createArgs.some(arg => /--auto|--merge/.test(arg)))
    assert.ok(!calls.some(call => call.command === 'git' && call.args.some(arg => arg === '--force' || arg === '-f' || arg === '--force-with-lease')))

    const state = loadMarkerState(statePath).state.entries[0]
    assert.equal(state.status, 'open')
    assert.equal(state.pr_url, 'https://github.com/milvus-io/web-content/pull/9001')
    assert.equal(state.head_sha, 'e'.repeat(40))

    // A base file changed after planning fails the whitelist/drift check before any delivery.
    const drifted = planMarkerDelivery({
      decision: markerDecision(),
      sourceRepository: 'milvus-io/web-content',
      group: 'node',
      upstreamFileText: BASE_TEXT,
    })
    fs.writeFileSync(file, `${BASE_TEXT}\nCloud-only edit\n`)
    assert.throws(() => deliverMarkerPullRequest({plan: drifted, upstreamRepoDir: repo, token: 'x', spawn: fakeSpawn}), /MARKER_BASE_DRIFT/)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

const SECOND_FILE = 'API_Reference/milvus-sdk-node/v3.0.x/Collections/dropCollection.md'
const SECOND_BASE_TEXT = [
  '# dropCollection()',
  '',
  'Drops a collection.',
  '',
  '## Parameters',
  '',
  '- `collection_name` (*string*) -',
  '',
].join('\n')

function secondDecision(overrides = {}) {
  const req = {
    repository: 'milvus-io/web-content',
    file: SECOND_FILE,
    anchor_heading: 'dropCollection()',
    proposed_block_id: 'cloud-drop-collection',
    transform_draft: {operation: 'add', position: 'after'},
    ...overrides.request,
  }
  return createSharedDocsDecisionRecord({
    group: 'node',
    kind: 'propose_upstream_marker',
    page: 'Collections/dropCollection.md',
    outcome: 'accepted',
    actor: {type: 'human', id: 'docs-reviewer'},
    reason: 'Approved to add a stable upstream injection point',
    inputHash: 'b'.repeat(64),
    decidedAt: '2026-12-21T00:00:00.000Z',
    details: {upstream_marker_request: req},
  })
}

test('same-upstream approved markers are batched onto one deterministic branch with one whitelist-validated diff', () => {
  const decisions = [markerDecision(), secondDecision()]
  const plan = planMarkerDeliveryBatch({
    decisions,
    sourceRepository: 'milvus-io/web-content',
    group: 'node',
    upstreamFileTexts: {
      [SOURCE_FILE]: BASE_TEXT,
      [SECOND_FILE]: SECOND_BASE_TEXT,
    },
    now: '2026-12-21T01:00:00.000Z',
  })
  assert.equal(plan.blocked.length, 0)
  assert.equal(plan.deliveries.length, 1)
  const delivery = plan.deliveries[0]
  assert.equal(delivery.batch, true)
  assert.match(delivery.batch_id, /^batch-[0-9a-f]{10}$/)
  assert.match(delivery.branch, /^cloud-marker\/batch-[0-9a-f]{10}$/)
  // Deterministic: the same inputs always map to the same branch.
  const replay = planMarkerDeliveryBatch({
    decisions: [secondDecision(), markerDecision()],
    sourceRepository: 'milvus-io/web-content',
    group: 'node',
    upstreamFileTexts: {[SOURCE_FILE]: BASE_TEXT, [SECOND_FILE]: SECOND_BASE_TEXT},
  })
  assert.equal(replay.deliveries[0].branch, delivery.branch)
  assert.equal(delivery.files.length, 2)
  assert.deepEqual(delivery.files.map(file => file.path), [SOURCE_FILE, SECOND_FILE].sort())
  assert.ok(delivery.prArgs.includes('--draft'))
  assert.deepEqual(delivery.prArgs.slice(delivery.prArgs.indexOf('--label'), delivery.prArgs.indexOf('--label') + 2), ['--label', 'cloud-marker'])
  assert.ok(!delivery.prArgs.some(arg => /--auto|--merge/.test(arg)))
  for (const file of delivery.files) {
    const inserted = file.nextText.split('\n').filter(line => !line.includes('doc:block:'))
    assert.equal(inserted.join('\n'), file.path === SOURCE_FILE ? BASE_TEXT : SECOND_BASE_TEXT, 'batch diff must only insert markers')
  }
  assert.equal(delivery.entries.length, 2)
  for (const entry of delivery.entries) {
    assert.equal(entry.status, 'planned')
    assert.equal(entry.batch_id, delivery.batch_id)
    assert.equal(entry.batch_branch, delivery.branch)
    assert.equal(entry.branch, delivery.branch)
  }
  // A single pending marker keeps the historical per-marker branch.
  const single = planMarkerDeliveryBatch({
    decisions: [markerDecision()],
    sourceRepository: 'milvus-io/web-content',
    group: 'node',
    upstreamFileTexts: {[SOURCE_FILE]: BASE_TEXT},
  })
  assert.equal(single.deliveries.length, 1)
  assert.equal(single.deliveries[0].batch, false)
  assert.equal(single.deliveries[0].branch, 'cloud-marker/cloud-create-collection')
})

test('batch planning blocks non-approved decisions, dedupes handled markers, and rejects marker mismatches', () => {
  const plan = planMarkerDeliveryBatch({
    decisions: [
      markerDecision({actor: {type: 'agent', id: 'agent:propose'}}),
      markerDecision({outcome: 'deferred'}),
      markerDecision({request: {repository: 'other-owner/other-repo'}}),
      markerDecision(),
      secondDecision(),
    ],
    sourceRepository: 'milvus-io/web-content',
    group: 'node',
    upstreamFileTexts: {
      [SOURCE_FILE]: insertMarkerLines(BASE_TEXT, request()).text,
      [SECOND_FILE]: insertMarkerLines(SECOND_BASE_TEXT, {
        repository: 'milvus-io/web-content',
        file: SECOND_FILE,
        anchor_heading: 'dropCollection()',
        proposed_block_id: 'cloud-drop-collection',
        transform_draft: {operation: 'add', position: 'after'},
      }).text,
    },
  })
  assert.deepEqual(plan.blocked.map(entry => entry.reason), ['APPROVAL_REQUIRED', 'APPROVAL_REQUIRED', 'MARKER_REPOSITORY_MISMATCH'])
  assert.equal(plan.blocked.every(entry => entry.decision_id), true)
  assert.equal(plan.deliveries.length, 0, 'an already-present marker must not be re-planned')
  const alreadyPresent = plan.handled.find(entry => entry.status === 'already-present')
  assert.equal(alreadyPresent.deduped, true)
  assert.equal(alreadyPresent.entry.status, 'already-present')

  const withState = planMarkerDeliveryBatch({
    decisions: [markerDecision(), secondDecision()],
    sourceRepository: 'milvus-io/web-content',
    group: 'node',
    upstreamFileTexts: {[SOURCE_FILE]: BASE_TEXT, [SECOND_FILE]: SECOND_BASE_TEXT},
    stateEntries: [
      {...planMarkerDelivery({decision: markerDecision(), sourceRepository: 'milvus-io/web-content', group: 'node', upstreamFileText: BASE_TEXT}).entry, status: 'open', pr_url: 'https://github.com/milvus-io/web-content/pull/811'},
    ],
  })
  assert.equal(withState.deliveries.length, 1, 'only the marker without prior state is planned')
  assert.equal(withState.deliveries[0].markers[0].block_id, 'cloud-drop-collection')
  const open = withState.handled.find(entry => entry.status === 'open')
  assert.equal(open.deduped, true)
  assert.equal(open.pr_url, 'https://github.com/milvus-io/web-content/pull/811')

  const rejected = planMarkerDeliveryBatch({
    decisions: [markerDecision()],
    sourceRepository: 'milvus-io/web-content',
    group: 'node',
    upstreamFileTexts: {[SOURCE_FILE]: BASE_TEXT},
    stateEntries: [{key: markerKey({repository: 'milvus-io/web-content', file: SOURCE_FILE, proposed_block_id: 'cloud-create-collection'}), status: 'rejected', no_auto_reopen: true}],
  })
  assert.equal(rejected.deliveries.length, 0)
  assert.equal(rejected.handled[0].noAutoReopen, true, 'a closed-unmerged marker must never be re-planned')

  // Two approved decisions naming the same marker deliver exactly one marker.
  const duplicated = planMarkerDeliveryBatch({
    decisions: [markerDecision(), secondDecision()],
    sourceRepository: 'milvus-io/web-content',
    group: 'node',
    upstreamFileTexts: {[SOURCE_FILE]: BASE_TEXT, [SECOND_FILE]: SECOND_BASE_TEXT},
  })
  assert.equal(duplicated.blocked.length, 0)
  assert.equal(duplicated.deliveries.length, 1)
  assert.equal(duplicated.deliveries[0].markers.length, 2, 'distinct markers still batch together')
  const twiceApproved = planMarkerDeliveryBatch({
    decisions: [markerDecision(), markerDecision({inputHash: 'c'.repeat(64)})],
    sourceRepository: 'milvus-io/web-content',
    group: 'node',
    upstreamFileTexts: {[SOURCE_FILE]: BASE_TEXT},
  })
  assert.equal(twiceApproved.deliveries.length, 1, 'a marker approved twice delivers once')
  assert.equal(twiceApproved.deliveries[0].markers.length, 1)
  assert.deepEqual(twiceApproved.handled.map(entry => entry.status), ['duplicate-decision'])
  assert.equal(twiceApproved.handled[0].deduped, true)
})

test('batch delivery pushes one commit with exactly the whitelisted files and persists batch identity on every entry', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'marker-batch-exec-'))
  try {
    const repo = path.join(dir, 'upstream')
    for (const [file, text] of [[SOURCE_FILE, BASE_TEXT], [SECOND_FILE, SECOND_BASE_TEXT]]) {
      const filePath = path.join(repo, file)
      fs.mkdirSync(path.dirname(filePath), {recursive: true})
      fs.writeFileSync(filePath, text)
    }
    const statePath = path.join(dir, 'upstream-markers.json')
    const plan = planMarkerDeliveryBatch({
      decisions: [markerDecision(), secondDecision()],
      sourceRepository: 'milvus-io/web-content',
      group: 'node',
      upstreamFileTexts: {[SOURCE_FILE]: BASE_TEXT, [SECOND_FILE]: SECOND_BASE_TEXT},
      remoteBranchExists: true,
      now: '2026-12-21T01:00:00.000Z',
    })
    const calls = []
    const fakeSpawn = (command, args) => {
      calls.push({command, args: [...args]})
      const joined = `${command} ${args.join(' ')}`
      if (joined.includes('gh pr list') && args.includes('length')) return {status: 0, stdout: '0\n', stderr: ''}
      if (joined.includes('git ls-remote --exit-code --heads')) return {status: 0, stdout: '', stderr: ''}
      if (joined.includes('diff --cached --name-only')) return {status: 0, stdout: `${SOURCE_FILE}\n${SECOND_FILE}\n`, stderr: ''}
      if (joined.includes('rev-parse HEAD')) return {status: 0, stdout: `${'f'.repeat(40)}\n`, stderr: ''}
      if (joined.includes('gh pr create')) return {status: 0, stdout: 'https://github.com/milvus-io/web-content/pull/9002\n', stderr: ''}
      return {status: 0, stdout: '', stderr: ''}
    }
    const opened = deliverMarkerBatchPullRequest({
      delivery: plan.deliveries[0],
      upstreamRepoDir: repo,
      token: 'test-token',
      statePath,
      spawn: fakeSpawn,
    })
    assert.equal(opened.status, 'opened')
    assert.equal(opened.batch, true)
    assert.equal(opened.prUrl, 'https://github.com/milvus-io/web-content/pull/9002')
    for (const file of plan.deliveries[0].files) {
      assert.equal(fs.readFileSync(path.join(repo, file.path), 'utf8'), file.nextText)
    }
    const addIndex = calls.findIndex(call => call.command === 'git' && call.args.includes('add'))
    assert.ok(addIndex >= 0)
    assert.deepEqual(calls[addIndex].args.slice(calls[addIndex].args.indexOf('add') + 1).filter(arg => arg !== '--'), [SOURCE_FILE, SECOND_FILE].sort(), 'only the whitelisted batch files may be staged')
    const createIndex = calls.findIndex(call => call.command === 'gh' && call.args[0] === 'pr' && call.args[1] === 'create')
    assert.ok(createIndex > calls.findIndex(call => call.command === 'git' && call.args.includes('push') && !call.args.includes('--delete')))
    assert.ok(!calls.some(call => call.command === 'git' && call.args.some(arg => arg === '--force' || arg === '-f')))
    const state = loadMarkerState(statePath).state
    assert.equal(state.entries.length, 2)
    for (const entry of state.entries) {
      assert.equal(entry.status, 'open')
      assert.equal(entry.pr_url, opened.prUrl)
      assert.equal(entry.head_sha, 'f'.repeat(40))
      assert.equal(entry.batch_id, plan.deliveries[0].batch_id)
      assert.equal(entry.branch, plan.deliveries[0].branch)
    }

    // Drift in ONE file aborts the whole batch before any write or push.
    fs.writeFileSync(path.join(repo, SECOND_FILE), `${SECOND_BASE_TEXT}\nCloud-only edit\n`)
    const replanned = planMarkerDeliveryBatch({
      decisions: [markerDecision()],
      sourceRepository: 'milvus-io/web-content',
      group: 'node',
      upstreamFileTexts: {[SOURCE_FILE]: BASE_TEXT},
      stateEntries: loadMarkerState(statePath).state.entries,
    })
    assert.equal(replanned.deliveries.length, 0, 'the open batch marker must dedupe, not re-plan')
    assert.throws(() => deliverMarkerBatchPullRequest({
      delivery: {
        ...plan.deliveries[0],
        files: plan.deliveries[0].files.map(file => file.path === SECOND_FILE ? {...file, baseText: SECOND_BASE_TEXT} : file),
        entries: plan.deliveries[0].entries,
        markers: plan.deliveries[0].markers,
      },
      upstreamRepoDir: repo,
      token: 'x',
      spawn: fakeSpawn,
    }), /MARKER_BASE_DRIFT/)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('refresh transitions open upstream PRs to merged or rejected and notification issues are idempotent and deduped', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'marker-notify-'))
  try {
    const statePath = path.join(dir, 'upstream-markers.json')
    const key = markerKey({repository: 'milvus-io/web-content', file: SOURCE_FILE, proposed_block_id: 'cloud-create-collection'})
    const firstPlan = planMarkerDelivery({
      decision: markerDecision(),
      sourceRepository: 'milvus-io/web-content',
      group: 'node',
      upstreamFileText: BASE_TEXT,
    })
    commitMarkerDeliveryPlan({plan: firstPlan, statePath, now: '2026-12-21T01:00:00.000Z'})
    const opened = recordMarkerPullRequestOutcome({
      statePath,
      key,
      outcome: 'open',
      prUrl: 'https://github.com/milvus-io/web-content/pull/950',
      prNumber: 950,
      headSha: 'c'.repeat(40),
    })
    const repository = opened.entry.repository
    let prState = {state: 'CLOSED', mergedAt: null, url: 'https://github.com/milvus-io/web-content/pull/950', mergeCommit: null}
    const fakeSpawn = (_command, args) => {
      assert.ok(args.some(arg => ['950', '951'].includes(String(arg))))
      return {status: 0, stdout: `${JSON.stringify(prState)}\n`, stderr: ''}
    }
    const rejected = refreshOpenMarkerEntries({statePath, spawn: fakeSpawn, now: '2026-12-21T02:00:00.000Z'})
    assert.equal(rejected.rejected.length, 1)
    const entry = loadMarkerState(statePath).state.entries[0]
    assert.equal(entry.status, 'rejected')
    assert.equal(entry.no_auto_reopen, true)
    assert.equal(entry.reason, 'UPSTREAM_PR_CLOSED_UNMERGED')

    const created = []
    const deduped = []
    const github = {
      findOpenIssueByTitle: title => (deduped.includes(title) ? {url: `https://github.com/zilliztech/zdoc/issues/41`, number: 41} : null),
      createIssue: ({title, body}) => {
        created.push({title, body})
        deduped.push(title)
        return {url: 'https://github.com/zilliztech/zdoc/issues/41', number: 41}
      },
    }
    const content = closedUnmergedIssueContent(entry)
    assert.equal(content.title, '[shared-docs] upstream marker PR closed unmerged: milvus-io/web-content cloud-create-collection')
    assert.match(content.body, /never reopens, re-pushes or merges/)

    const first = notifyRejectedMarkers({statePath, github, now: '2026-12-21T02:05:00.000Z'})
    assert.equal(first.length, 1)
    assert.equal(first[0].created, true)
    assert.equal(created.length, 1)
    assert.equal(loadMarkerState(statePath).state.entries[0].notification.issue_url, 'https://github.com/zilliztech/zdoc/issues/41')

    // Second run: the notification is recorded, so nothing is created again (no spam).
    const second = notifyRejectedMarkers({statePath, github, now: '2026-12-21T02:10:00.000Z'})
    assert.equal(second.length, 0)
    assert.equal(created.length, 1)

    // A rejected entry whose notification was never recorded converges onto the existing issue.
    const secondKey = markerKey({repository: 'milvus-io/web-content', file: SECOND_FILE, proposed_block_id: 'cloud-drop-collection'})
    const secondPlan = planMarkerDelivery({
      decision: secondDecision(),
      sourceRepository: 'milvus-io/web-content',
      group: 'node',
      upstreamFileText: SECOND_BASE_TEXT,
    })
    commitMarkerDeliveryPlan({plan: secondPlan, statePath, now: '2026-12-21T02:55:00.000Z'})
    recordMarkerPullRequestOutcome({statePath, key: secondKey, outcome: 'open', prUrl: 'https://github.com/milvus-io/web-content/pull/951', prNumber: 951, headSha: 'd'.repeat(40)})
    prState = {state: 'CLOSED', mergedAt: null, url: '', mergeCommit: null}
    refreshOpenMarkerEntries({statePath, spawn: fakeSpawn, now: '2026-12-21T03:00:00.000Z'})
    // The issue for this second marker already exists (e.g. posted by an earlier run whose
    // state write failed); the adapter finds it, so no duplicate issue is created.
    deduped.push(closedUnmergedIssueContent(loadMarkerState(statePath).state.entries[1]).title)
    const third = notifyRejectedMarkers({statePath, github, now: '2026-12-21T03:05:00.000Z'})
    assert.equal(third.length, 1)
    assert.equal(third[0].created, false, 'an existing open issue is reused, not duplicated')
    assert.equal(third[0].deduped, true)
    assert.equal(created.length, 1)
    assert.equal(loadMarkerState(statePath).state.entries[1].notification.issue_url, 'https://github.com/zilliztech/zdoc/issues/41')
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})
