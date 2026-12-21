'use strict'

// Controlled marker-only upstream Draft PR delivery CLI (PR-6 / H.9). Fake GitHub/git
// adapters only: no test may touch a real upstream, push a branch or open a PR.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const test = require('node:test')

const { createSharedDocsDecisionRecord } = require('../../packages/docs-tooling/src/reference/common/upstream/decision-store')
const { markerKey } = require('../../packages/docs-tooling/src/reference/common/upstream/marker-delivery')
const { deliverMarkerCli, parseArgs, usage } = require('./shared-docs-deliver-marker-pr')

const SOURCE_FILE = 'API_Reference/milvus-sdk-node/v3.0.x/Collections/createCollection.md'
const SECOND_FILE = 'API_Reference/milvus-sdk-node/v3.0.x/Collections/dropCollection.md'
const BASE_TEXT = [
  '# createCollection()',
  '',
  'Creates a collection.',
  '',
].join('\n')
const SECOND_BASE_TEXT = [
  '# dropCollection()',
  '',
  'Drops a collection.',
  '',
].join('\n')

function markerRecord(overrides = {}) {
  const request = {
    repository: 'milvus-io/web-content',
    file: SOURCE_FILE,
    anchor_heading: 'createCollection()',
    proposed_block_id: 'cloud-create-collection',
    transform_draft: {operation: 'add', position: 'after'},
    ...overrides.request,
  }
  return createSharedDocsDecisionRecord({
    group: overrides.group ?? 'node',
    kind: 'propose_upstream_marker',
    page: overrides.page ?? 'Collections/createCollection.md',
    outcome: overrides.outcome ?? 'accepted',
    actor: overrides.actor ?? {type: 'human', id: 'docs-reviewer'},
    reason: 'Approved to add a stable upstream injection point',
    inputHash: overrides.inputHash ?? 'a'.repeat(64),
    decidedAt: '2026-12-21T00:00:00.000Z',
    details: {
      kind: 'propose_upstream_marker',
      page: overrides.page ?? 'Collections/createCollection.md',
      action: 'accept',
      upstream_marker_request: request,
    },
  })
}

async function temp(prefix) {
  const root = await fs.promises.mkdtemp(path.join(path.resolve(os.tmpdir()), prefix))
  return {root, cleanup: () => fs.rmSync(root, {recursive: true, force: true})}
}

async function makeGroupFixture(root, decisions) {
  const groupDir = path.join(root, 'shared-docs', 'node')
  await fs.promises.mkdir(groupDir, {recursive: true})
  await fs.promises.writeFile(path.join(groupDir, 'manual.yaml'), 'manual: node\n')
  const lines = decisions.map(record => JSON.stringify(record))
  if (lines.length > 0) {
    await fs.promises.writeFile(path.join(groupDir, 'decisions.jsonl'), `${lines.join('\n')}\n`)
  }
  return groupDir
}

async function makeUpstreamFixture(root) {
  const repo = path.join(root, 'upstream')
  for (const [file, text] of [[SOURCE_FILE, BASE_TEXT], [SECOND_FILE, SECOND_BASE_TEXT]]) {
    const filePath = path.join(repo, file)
    await fs.promises.mkdir(path.dirname(filePath), {recursive: true})
    await fs.promises.writeFile(filePath, text)
  }
  spawnSync('git', ['init', '--quiet', '--initial-branch=master'], {cwd: repo, encoding: 'utf8'})
  spawnSync('git', ['add', '.'], {cwd: repo, encoding: 'utf8'})
  spawnSync('git', ['commit', '--quiet', '-m', 'base'], {cwd: repo, encoding: 'utf8'})
  return repo
}

const executingSpawn = calls => (command, args) => {
  calls.push({command, args: [...args]})
  const joined = `${command} ${args.join(' ')}`
  if (joined.includes('gh pr list') && args.includes('length')) return {status: 0, stdout: '0\n', stderr: ''}
  if (joined.includes('git ls-remote --exit-code --heads')) return {status: 0, stdout: '', stderr: ''}
  if (joined.includes('diff --cached --name-only')) {
    // Echo exactly what the preceding `git add` staged.
    const add = [...calls].reverse().find(call => call.command === 'git' && call.args.includes('add'))
    const staged = add ? add.args.slice(add.args.indexOf('--') + 1) : []
    return {status: 0, stdout: `${staged.filter(Boolean).join('\n')}${staged.length > 0 ? '\n' : ''}`, stderr: ''}
  }
  if (joined.includes('rev-parse HEAD')) return {status: 0, stdout: `${'e'.repeat(40)}\n`, stderr: ''}
  if (joined.includes('gh pr create')) return {status: 0, stdout: 'https://github.com/milvus-io/web-content/pull/9001\n', stderr: ''}
  return {status: 0, stdout: '', stderr: ''}
}

const ORIGINAL_SPAWN = require('node:child_process').spawnSync

function withSpawn(spawn, fn) {
  require('node:child_process').spawnSync = spawn
  try {
    return fn()
  } finally {
    require('node:child_process').spawnSync = ORIGINAL_SPAWN
  }
}

test('parseArgs keeps the modes mutually exclusive and fails on unknown options', () => {
  assert.deepEqual(parseArgs(['--shared-docs', 'x', '--decision-id', 'd']), {['shared-docs']: 'x', ['decision-id']: 'd'})
  assert.deepEqual(parseArgs(['--shared-docs', 'x', '--all-approved', '--execute']), {['shared-docs']: 'x', ['all-approved']: true, execute: true})
  assert.throws(() => parseArgs(['--shared-docs', 'x', '--decision-id', 'd', '--all-approved']), /mutually exclusive/)
  assert.throws(() => parseArgs(['--shared-docs', 'x', '--bogus', 'y']), /unknown option/)
  assert.match(usage(), /UPSTREAM_MARKER_PAT/)
})

test('plan mode is the default and needs no token; agent proposals and deferred decisions stay blocked', async () => {
  const {root, cleanup} = await temp('marker-cli-plan-')
  try {
    const groupDir = await makeGroupFixture(root, [
      markerRecord({actor: {type: 'agent', id: 'agent:propose'}, inputHash: 'b'.repeat(64)}),
      markerRecord({outcome: 'deferred', inputHash: 'c'.repeat(64)}),
    ])
    const result = deliverMarkerCli([
      '--shared-docs', groupDir,
      '--all-approved',
      '--source-repository', 'milvus-io/web-content',
      '--report-out', path.join(root, 'report.json'),
    ])
    assert.equal(result.plan.blocked.length, 2)
    assert.deepEqual(result.plan.blocked.map(entry => entry.reason), ['APPROVAL_REQUIRED', 'APPROVAL_REQUIRED'])
    assert.equal(result.plan.deliveries.length, 0)
    assert.equal(result.results, undefined)
    const report = JSON.parse(fs.readFileSync(path.join(root, 'report.json'), 'utf8'))
    assert.equal(report.kind, 'shared-docs-marker-delivery')
    assert.equal(report.blocked.length, 2)
    assert.equal(report.deliveries.length, 0)
  } finally {
    cleanup()
  }
})

test('--execute fails closed without UPSTREAM_MARKER_PAT and never spawns git or gh', async () => {
  const {root, cleanup} = await temp('marker-cli-nopat-')
  const spawned = []
  try {
    const groupDir = await makeGroupFixture(root, [markerRecord()])
    const upstream = await makeUpstreamFixture(root)
    assert.throws(
      () => withSpawn((command, args) => {
        spawned.push({command, args})
        return ORIGINAL_SPAWN(command, args, {encoding: 'utf8'})
      }, () => deliverMarkerCli([
        '--shared-docs', groupDir, '--all-approved', '--repo', upstream, '--execute',
      ], {})),
      /delivery token env UPSTREAM_MARKER_PAT is not set/,
    )
    assert.equal(spawned.length, 0, 'a missing PAT must abort before any branch, push or PR')
  } finally {
    cleanup()
  }
})

test('--all-approved batches approved markers, delivers one Draft PR per upstream and persists batch state', async () => {
  const {root, cleanup} = await temp('marker-cli-batch-')
  try {
    const groupDir = await makeGroupFixture(root, [
      markerRecord(),
      markerRecord({
        request: {
          repository: 'milvus-io/web-content',
          file: SECOND_FILE,
          anchor_heading: 'dropCollection()',
          proposed_block_id: 'cloud-drop-collection',
          transform_draft: {operation: 'add', position: 'after'},
        },
        page: 'Collections/dropCollection.md',
        inputHash: 'd'.repeat(64),
      }),
    ])
    const upstream = await makeUpstreamFixture(root)
    const calls = []
    withSpawn(executingSpawn(calls), () => {
      const result = deliverMarkerCli([
        '--shared-docs', groupDir,
        '--all-approved',
        '--repo', upstream,
        '--execute', '--token-env', 'UPSTREAM_MARKER_PAT',
      ], {UPSTREAM_MARKER_PAT: 'test-token'})
      assert.equal(result.plan.deliveries.length, 1)
      const delivery = result.plan.deliveries[0]
      assert.equal(delivery.batch, true)
      assert.match(delivery.branch, /^cloud-marker\/batch-[0-9a-f]{10}$/)
      assert.equal(result.results.length, 1)
      assert.equal(result.results[0].status, 'opened')
      assert.equal(result.results[0].prUrl, 'https://github.com/milvus-io/web-content/pull/9001')
      assert.ok(calls.some(call => call.command === 'gh' && call.args.includes('--draft')))
      assert.ok(!calls.some(call => `${call.command} ${call.args.join(' ')}`.includes('--force')))
      const state = JSON.parse(fs.readFileSync(path.join(groupDir, 'upstream-markers.json'), 'utf8'))
      assert.equal(state.entries.length, 2)
      for (const entry of state.entries) {
        assert.equal(entry.status, 'open')
        assert.equal(entry.pr_url, 'https://github.com/milvus-io/web-content/pull/9001')
        assert.equal(entry.head_sha, 'e'.repeat(40))
        assert.equal(entry.batch_id, delivery.batch_id)
      }
      // Re-planning the same group dedupes both markers onto the open PR.
      const deduped = deliverMarkerCli(['--shared-docs', groupDir, '--all-approved', '--repo', upstream])
      assert.equal(deduped.plan.deliveries.length, 0)
      assert.deepEqual(deduped.plan.handled.map(entry => entry.status), ['open', 'open'])
    })
  } finally {
    cleanup()
  }
})

test('--refresh-open-state transitions a closed-unmerged upstream PR and --notify-rejected posts one deduped issue', async () => {
  const {root, cleanup} = await temp('marker-cli-notify-')
  const groupDir = await makeGroupFixture(root, [markerRecord()])
  try {
    // Seed a planned+open marker entry through the CLI's own delivery path with fakes.
    const upstream = await makeUpstreamFixture(root)
    let prViewResponse = {state: 'OPEN', mergedAt: null, url: '', mergeCommit: null}
    const spawn = (command, args) => {
      const joined = `${command} ${args.join(' ')}`
      if (joined.includes('gh pr view')) return {status: 0, stdout: `${JSON.stringify(prViewResponse)}\n`, stderr: ''}
      if (joined.includes('gh pr list') && args.includes('length')) return {status: 0, stdout: '0\n', stderr: ''}
      if (joined.includes('gh issue list')) return {status: 0, stdout: '[]', stderr: ''}
      if (joined.includes('gh issue create')) return {status: 0, stdout: 'https://github.com/zilliztech/zdoc/issues/77\n', stderr: ''}
      if (joined.includes('git ls-remote --exit-code --heads')) return {status: 0, stdout: '', stderr: ''}
      if (joined.includes('diff --cached --name-only')) return {status: 0, stdout: `${SOURCE_FILE}\n`, stderr: ''}
      if (joined.includes('rev-parse HEAD')) return {status: 0, stdout: `${'a'.repeat(40)}\n`, stderr: ''}
      if (joined.includes('gh pr create')) return {status: 0, stdout: 'https://github.com/milvus-io/web-content/pull/960\n', stderr: ''}
      return {status: 0, stdout: '', stderr: ''}
    }
    withSpawn(spawn, () => {
      const delivered = deliverMarkerCli([
        '--shared-docs', groupDir, '--decision-id', markerRecord().id,
        '--repo', upstream, '--execute', '--token-env', 'UPSTREAM_MARKER_PAT',
      ], {UPSTREAM_MARKER_PAT: 't'})
      assert.equal(delivered.results[0].status, 'opened')

      // Upstream closes the PR without merging: refresh records the rejection.
      prViewResponse = {state: 'CLOSED', mergedAt: null, url: 'https://github.com/milvus-io/web-content/pull/960', mergeCommit: null}
      deliverMarkerCli(['--shared-docs', groupDir, '--decision-id', markerRecord().id, '--refresh-open-state'])
      const statePath = path.join(groupDir, 'upstream-markers.json')
      const entry = JSON.parse(fs.readFileSync(statePath, 'utf8')).entries[0]
      assert.equal(entry.status, 'rejected')
      assert.equal(entry.no_auto_reopen, true)
      // A rejected marker must never be re-planned.
      const replanned = deliverMarkerCli(['--shared-docs', groupDir, '--decision-id', markerRecord().id, '--repo', upstream])
      assert.equal(replanned.plan.status, 'rejected')
      assert.equal(replanned.plan.noAutoReopen, true)

      // Notify once: creates the issue and records it; the second run is a no-op.
      const first = deliverMarkerCli(
        ['--shared-docs', groupDir, '--notify-rejected'],
        {GH_TOKEN: 't', GITHUB_REPOSITORY: 'zilliztech/zdoc'},
      )
      assert.equal(first.notifications.length, 1)
      assert.equal(first.notifications[0].created, true)
      assert.equal(first.notifications[0].issue_url, 'https://github.com/zilliztech/zdoc/issues/77')
      const second = deliverMarkerCli(
        ['--shared-docs', groupDir, '--notify-rejected'],
        {GH_TOKEN: 't', GITHUB_REPOSITORY: 'zilliztech/zdoc'},
      )
      assert.equal(second.notifications.length, 0)
    })
  } finally {
    cleanup()
  }
})

test('--state-restore merges a previous run artifact into the durable state (newest entry wins)', async () => {
  const {root, cleanup} = await temp('marker-cli-restore-')
  try {
    const groupDir = await makeGroupFixture(root, [markerRecord()])
    const statePath = path.join(groupDir, 'upstream-markers.json')
    const restoredPath = path.join(root, 'restore', 'marker-state', 'upstream-markers.json')
    await fs.promises.mkdir(path.dirname(restoredPath), {recursive: true})
    // The restored artifact carries an older rejected entry for the same key (e.g. the run
    // that recorded the upstream rejection posted its state, but the notification failed).
    await fs.promises.writeFile(restoredPath, `${JSON.stringify({
      schema_version: 1,
      kind: 'shared-docs-upstream-marker-delivery',
      entries: [{
        key: markerKey({repository: 'milvus-io/web-content', file: SOURCE_FILE, proposed_block_id: 'cloud-create-collection'}),
        group: 'node',
        repository: 'milvus-io/web-content',
        file: SOURCE_FILE,
        block_id: 'cloud-create-collection',
        decision_id: markerRecord().id,
        status: 'rejected',
        reason: 'UPSTREAM_PR_CLOSED_UNMERGED',
        no_auto_reopen: true,
        updated_at: '2026-12-20T00:00:00.000Z',
      }],
    }, null, 2)}\n`)
    deliverMarkerCli([
      '--shared-docs', groupDir, '--all-approved', '--state', statePath, '--state-restore', restoredPath,
    ])
    const entry = JSON.parse(fs.readFileSync(statePath, 'utf8')).entries[0]
    assert.equal(entry.status, 'rejected', 'the restored rejection must survive the merge and block re-delivery')
    assert.equal(entry.no_auto_reopen, true)
    const replanned = deliverMarkerCli(['--shared-docs', groupDir, '--all-approved', '--state', statePath])
    assert.equal(replanned.plan.deliveries.length, 0, 'a restored rejected marker is never re-planned')
    const issues = []
    const originalSpawn = require('node:child_process').spawnSync
    require('node:child_process').spawnSync = (command, args) => {
      const joined = `${command} ${args.join(' ')}`
      if (joined.includes('gh issue list')) return {status: 0, stdout: '[]', stderr: ''}
      if (joined.includes('gh issue create')) {
        issues.push(joined)
        return {status: 0, stdout: 'https://github.com/zilliztech/zdoc/issues/80\n', stderr: ''}
      }
      return ORIGINAL_SPAWN(command, args, {encoding: 'utf8'})
    }
    try {
      const notified = deliverMarkerCli(
        ['--shared-docs', groupDir, '--notify-rejected', '--state', statePath],
        {GH_TOKEN: 't', GITHUB_REPOSITORY: 'zilliztech/zdoc'},
      )
      assert.equal(notified.notifications.length, 1, 'a restored rejection without a notification record is notified exactly once')
    } finally {
      require('node:child_process').spawnSync = originalSpawn
    }
    const after = JSON.parse(fs.readFileSync(statePath, 'utf8')).entries[0]
    assert.equal(after.notification.issue_url, 'https://github.com/zilliztech/zdoc/issues/80')
  } finally {
    cleanup()
  }
})

test('a single approved decision is delivered from the canonical record alone', async () => {
  const {root, cleanup} = await temp('marker-cli-single-')
  try {
    const record = markerRecord()
    const groupDir = await makeGroupFixture(root, [record])
    const upstream = await makeUpstreamFixture(root)
    const calls = []
    withSpawn(executingSpawn(calls), () => {
      const result = deliverMarkerCli([
        '--shared-docs', groupDir, '--decision-id', record.id,
        '--repo', upstream, '--execute', '--token-env', 'UPSTREAM_MARKER_PAT',
      ], {UPSTREAM_MARKER_PAT: 't'})
      assert.equal(result.results[0].status, 'opened')
      assert.equal(result.results[0].batch, false)
      assert.equal(result.plan.branch, 'cloud-marker/cloud-create-collection')
      const inserted = fs.readFileSync(path.join(upstream, SOURCE_FILE), 'utf8')
        .split('\n').filter(line => !line.includes('doc:block:'))
      assert.equal(inserted.join('\n'), BASE_TEXT)
    })
  } finally {
    cleanup()
  }
})
