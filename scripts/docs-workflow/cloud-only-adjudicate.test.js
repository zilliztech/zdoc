'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const test = require('node:test')
const {stableItemId} = require('../../packages/docs-tooling/src/reference/common/upstream/cloud-only-adjudication')
const {applyDecisions, buildLaneSnapshot} = require('./cloud-only-adjudicate')

const ROOT = path.resolve(__dirname, '..', '..')

function git(cwd, args) {
  return execFileSync('git', args, {cwd, encoding: 'utf8'}).trim()
}

function initRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-only-adjudicate-'))
  git(dir, ['init'])
  git(dir, ['config', 'user.name', 'test'])
  git(dir, ['config', 'user.email', 'test@example.com'])
  return dir
}

function write(dir, relative, value) {
  const file = path.join(dir, relative)
  fs.mkdirSync(path.dirname(file), {recursive: true})
  fs.writeFileSync(file, typeof value === 'string' ? value : `${JSON.stringify(value, null, 2)}\n`)
}

test('REST reject reclassifies a deferred ledger draft derived from the merge base', () => {
  const dir = initRepo()
  const ledgerRel = 'packages/docs-tooling/src/reference/rest/meta/upstream/ledger.json'
  const baseLedger = JSON.parse(fs.readFileSync(path.join(ROOT, ledgerRel), 'utf8'))
  write(dir, ledgerRel, baseLedger)
  git(dir, ['add', '.'])
  git(dir, ['commit', '-m', 'base'])
  const base = git(dir, ['rev-parse', 'HEAD'])

  const opKey = 'post /v2/adjudicate-fixture'
  const next = JSON.parse(JSON.stringify(baseLedger))
  next.entries.push({
    opKey,
    source: 'zilliz-cloud-control-plane',
    firstSeenPin: '3e8a1f2b0394100bd4d423911c9d178e69d2c270',
    firstSeenAt: '2026-12-26',
    classification: 'deferred',
    reason: 'New upstream operation post /v2/adjudicate-fixture; operation field absent from fragments — needs placement review',
    owner: 'rest-upstream',
    decidedAt: '2026-12-26',
  })
  next.entries.sort((left, right) => (left.source === right.source
    ? (left.opKey < right.opKey ? -1 : 1)
    : (left.source < right.source ? -1 : 1)))
  write(dir, ledgerRel, next)
  git(dir, ['add', '.'])
  git(dir, ['commit', '-m', 'refresh'])
  const head = git(dir, ['rev-parse', 'HEAD'])

  const {snapshot} = buildLaneSnapshot({
    workdir: dir,
    headSha: head,
    baseSha: base,
    lane: 'rest',
    source: 'zilliz-cloud-control-plane',
  })
  assert.equal(snapshot.items.length, 1)
  assert.equal(snapshot.items[0].natural_key, opKey)
  assert.equal(snapshot.items[0].id, stableItemId('rest', opKey))

  applyDecisions({
    workdir: dir,
    snapshot,
    decisions: [{id: snapshot.items[0].id, action: 'reject', natural_key: opKey, reason: 'not shipping'}],
    actor: 'AnthonyTsu1984',
    decidedAt: '2026-12-26T00:00:00.000Z',
  })
  const ledger = JSON.parse(fs.readFileSync(path.join(dir, ledgerRel), 'utf8'))
  const entry = ledger.entries.find(item => item.opKey === opKey)
  assert.equal(entry.classification, 'rejected')
  assert.equal(entry.reason, 'not shipping')
})

test('REST data-plane accept fails closed without an injected spec', () => {
  const dir = initRepo()
  const ledgerRel = 'packages/docs-tooling/src/reference/rest/meta/upstream/ledger.json'
  const lockRel = 'packages/docs-tooling/src/reference/rest/meta/upstream/rest-upstream-lock.json'
  const baseLedger = JSON.parse(fs.readFileSync(path.join(ROOT, ledgerRel), 'utf8'))
  write(dir, ledgerRel, baseLedger)
  write(dir, lockRel, JSON.parse(fs.readFileSync(path.join(ROOT, lockRel), 'utf8')))
  git(dir, ['add', '.'])
  git(dir, ['commit', '-m', 'base'])
  const base = git(dir, ['rev-parse', 'HEAD'])
  const opKey = 'post /v2/adjudicate-dataplane-fixture'
  const next = JSON.parse(JSON.stringify(baseLedger))
  next.entries.push({
    opKey,
    source: 'milvus-data-plane',
    firstSeenPin: '08a91922b5b76a556598b162eadf008545658945',
    firstSeenAt: '2026-12-26',
    classification: 'deferred',
    reason: 'deferred',
    owner: 'rest-upstream',
    decidedAt: '2026-12-26',
  })
  write(dir, ledgerRel, next)
  git(dir, ['add', '.'])
  git(dir, ['commit', '-m', 'refresh'])
  const head = git(dir, ['rev-parse', 'HEAD'])
  const {snapshot} = buildLaneSnapshot({
    workdir: dir,
    headSha: head,
    baseSha: base,
    lane: 'rest',
    source: 'milvus-data-plane',
  })
  assert.throws(() => applyDecisions({
    workdir: dir,
    snapshot,
    decisions: [{id: snapshot.items[0].id, action: 'accept', natural_key: opKey}],
    actor: 'AnthonyTsu1984',
    decidedAt: '2026-12-26T00:00:00.000Z',
  }), /source-tree pin/)
})

test('Terraform reject fails closed because skeleton coverage requires the seeded page', () => {
  const dir = initRepo()
  write(dir, 'packages/docs-tooling/src/reference/terraform/meta/resources/.keep', '')
  git(dir, ['add', '.'])
  git(dir, ['commit', '-m', 'base'])
  const base = git(dir, ['rev-parse', 'HEAD'])
  write(dir, 'packages/docs-tooling/src/reference/terraform/meta/resources/zillizcloud_demo.json', {
    kind: 'resource',
    name: 'zillizcloud_demo',
    summary: 'demo',
  })
  git(dir, ['add', '.'])
  git(dir, ['commit', '-m', 'refresh'])
  const head = git(dir, ['rev-parse', 'HEAD'])
  const {snapshot} = buildLaneSnapshot({
    workdir: dir,
    headSha: head,
    baseSha: base,
    lane: 'terraform',
    source: 'zillizcloud-provider',
  })
  assert.equal(snapshot.items[0].natural_key, 'resource:zillizcloud_demo')
  assert.throws(() => applyDecisions({
    workdir: dir,
    snapshot,
    decisions: [{
      id: snapshot.items[0].id,
      action: 'reject',
      natural_key: 'resource:zillizcloud_demo',
      reason: 'drop it',
    }],
    actor: 'AnthonyTsu1984',
    decidedAt: '2026-12-26T00:00:00.000Z',
  }), /parity gate/)
})

test('Terraform accept records the review without removing the seeded page', () => {
  const dir = initRepo()
  write(dir, 'packages/docs-tooling/src/reference/terraform/meta/resources/.keep', '')
  git(dir, ['add', '.'])
  git(dir, ['commit', '-m', 'base'])
  const base = git(dir, ['rev-parse', 'HEAD'])
  const pageRel = 'packages/docs-tooling/src/reference/terraform/meta/resources/zillizcloud_demo.json'
  write(dir, pageRel, {kind: 'resource', name: 'zillizcloud_demo', summary: 'demo'})
  git(dir, ['add', '.'])
  git(dir, ['commit', '-m', 'refresh'])
  const head = git(dir, ['rev-parse', 'HEAD'])
  const {snapshot} = buildLaneSnapshot({
    workdir: dir,
    headSha: head,
    baseSha: base,
    lane: 'terraform',
    source: 'zillizcloud-provider',
  })
  const outcomes = applyDecisions({
    workdir: dir,
    snapshot,
    decisions: [{id: snapshot.items[0].id, action: 'accept', natural_key: 'resource:zillizcloud_demo'}],
    actor: 'AnthonyTsu1984',
    decidedAt: '2026-12-26T00:00:00.000Z',
  })
  assert.match(outcomes[0].detail, /kept/)
  assert.equal(fs.existsSync(path.join(dir, pageRel)), true)
})
