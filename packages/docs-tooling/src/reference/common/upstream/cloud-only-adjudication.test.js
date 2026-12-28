'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')
const {
  buildSnapshot,
  describeBranch,
  gateComment,
  makeItem,
  parseAdjudicationCommandReply,
  renderHowToAdjudicate,
  resolveAllowlist,
  stableItemId,
} = require('./cloud-only-adjudication')


function restSnapshot() {
  return buildSnapshot({
    lane: 'rest',
    source: 'zilliz-cloud-control-plane',
    headSha: 'a'.repeat(40),
    baseSha: 'b'.repeat(40),
    items: [
      makeItem({
        lane: 'rest',
        kind: 'new-operation',
        naturalKey: 'post /v2/clusters/knnSearch',
        mode: 'report',
        summary: 'deferred',
      }),
      makeItem({
        lane: 'rest',
        kind: 'new-operation',
        naturalKey: 'get /v2/foo',
        mode: 'report',
        summary: 'deferred',
      }),
    ],
  })
}

test('branch shapes map to the four cloud-only lanes', () => {
  assert.deepEqual(describeBranch('rest-upstream-refresh/zilliz-cloud-control-plane-3e8a1f2'), {
    lane: 'rest',
    source: 'zilliz-cloud-control-plane',
    pin: '3e8a1f2',
    branch: 'rest-upstream-refresh/zilliz-cloud-control-plane-3e8a1f2',
  })
  assert.equal(describeBranch('cli-upstream-refresh/zilliz-cli-47bf1fe181').lane, 'cli')
  assert.equal(describeBranch('terraform-upstream-refresh/zillizcloud-provider-abcdef0').lane, 'terraform')
  assert.equal(describeBranch('cloud-sdk-upstream-refresh/zilliz-sdk-1234567').lane, 'cloud-sdk')
  assert.match(describeBranch('shared-docs-update/foo-abcdef0').error, /not a cloud-only/)
})

test('allowlist falls back to the shared-docs variable', () => {
  assert.deepEqual(resolveAllowlist({dedicated: '', fallback: 'AnthonyTsu1984,liyun95'}), {
    allowlist: ['anthonytsu1984', 'liyun95'],
    source: 'SHARED_DOCS_ADJUDICATION_ALLOWLIST',
  })
  assert.equal(resolveAllowlist({}).allowlist.length, 0)
})

test('gate is fail-closed on allowlist, bots, forks, and non-lane branches', () => {
  const base = {
    branch: 'rest-upstream-refresh/milvus-data-plane-e10b538f40',
    commentAuthor: 'AnthonyTsu1984',
    commentType: 'User',
    headRepository: 'zilliztech/zdoc',
    repository: 'zilliztech/zdoc',
    fallbackAllowlist: 'AnthonyTsu1984',
    commentBody: '/adjudicate defer rest-aaaaaaaaaaaa',
  }
  assert.equal(gateComment(base).proceed, true)
  assert.match(gateComment({...base, fallbackAllowlist: ''}).reason, /disabled/)
  assert.match(gateComment({...base, commentAuthor: 'github-actions[bot]', commentType: 'Bot'}).reason, /bot/)
  assert.match(gateComment({...base, headRepository: 'someone/fork'}).reason, /fork|not zilliztech/)
  assert.match(gateComment({...base, commentAuthor: 'someone-else'}).reason, /allowlist/)
  assert.match(gateComment({...base, commentBody: 'Proposal adjudication applied (comment `1`).'}).reason, /executor output/)
  assert.match(gateComment({...base, commentBody: 'looks good'}).reason, /no \/adjudicate/)
})

test('short commands resolve hashed ids, quoted natural keys, and all', () => {
  const snapshot = restSnapshot()
  const first = snapshot.items[0]
  const parsed = parseAdjudicationCommandReply(`/adjudicate accept ${first.id}`, {snapshot})
  assert.equal(parsed.decisions[0].natural_key, first.natural_key)

  const quoted = parseAdjudicationCommandReply('/adjudicate defer "post /v2/clusters/knnSearch"', {snapshot})
  assert.equal(quoted.decisions[0].id, first.id)

  const all = parseAdjudicationCommandReply('/adjudicate reject all reason="not ready"', {snapshot})
  assert.equal(all.decisions.length, 2)
  assert.equal(all.decisions[0].reason, 'not ready')
})

test('parser refuses missing reject reason, unknown ids, and duplicate decisions', () => {
  const snapshot = restSnapshot()
  assert.match(parseAdjudicationCommandReply('/adjudicate reject all', {snapshot}).errors.join(' '), /reason/)
  assert.match(parseAdjudicationCommandReply('/adjudicate defer missing-id', {snapshot}).errors.join(' '), /unknown id/)
  const id = snapshot.items[0].id
  assert.match(parseAdjudicationCommandReply(`/adjudicate defer ${id}\n/adjudicate accept ${id}`, {snapshot}).errors.join(' '), /more than once/)
})

test('hashed ids are stable and the how-to section lists them', () => {
  const id = stableItemId('rest', 'post /v2/clusters/knnSearch')
  assert.match(id, /^rest-[0-9a-f]{12}$/)
  const markdown = renderHowToAdjudicate(restSnapshot())
  assert.match(markdown, /## How to adjudicate/)
  assert.match(markdown, new RegExp(id))
  assert.match(markdown, /post \/v2\/clusters\/knnSearch/)
})

test('an empty candidate leads with the notice instead of the command guide', () => {
  const markdown = renderHowToAdjudicate(buildSnapshot({
    lane: 'rest',
    source: 'zilliz-cloud-control-plane',
    headSha: 'a'.repeat(40),
    baseSha: 'b'.repeat(40),
    items: [],
  }))
  assert.match(markdown, /## How to adjudicate/)
  assert.match(markdown, /\*\*Status:\*\* 0 new operations\./)
  assert.match(markdown, /No adjudicable items in this candidate/)
  // Nothing below responds to commands, so the how-to must not teach any.
  assert.doesNotMatch(markdown, /To land one item/)
  assert.doesNotMatch(markdown, /Publish nothing new/)
  assert.doesNotMatch(markdown, /\/adjudicate accept <id>/)
  assert.doesNotMatch(markdown, /accept all/)
  assert.doesNotMatch(markdown, /Ids are stable/)
  assert.doesNotMatch(markdown, /Editing this pull request body does nothing/)
  assert.doesNotMatch(markdown, /```/)
})

test('the how-to section surfaces status, copyable defaults and the inert-body rule', () => {
  const rest = renderHowToAdjudicate(restSnapshot())
  assert.match(rest, /\*\*Status:\*\* 2 new operations\./)
  assert.match(rest, /\/adjudicate defer all/)
  assert.match(rest, /\/adjudicate reject <id> reason="why"/)
  assert.match(rest, /Editing this pull request body does nothing/)
  assert.match(rest, /invalidates earlier replies/)
  assert.match(rest, /Publish nothing new/)

  const cli = renderHowToAdjudicate(buildSnapshot({
    lane: 'cli',
    source: 'zilliz-cli',
    headSha: 'a'.repeat(40),
    baseSha: 'b'.repeat(40),
    items: [
      makeItem({
        lane: 'cli',
        kind: 'seeded-command',
        naturalKey: 'zilliz cluster describe',
        mode: 'staging',
        summary: 'seeded from the new skeleton',
      }),
    ],
  }))
  assert.match(cli, /\*\*Status:\*\* 1 seeded command · 0 hidden commands\./)
  assert.match(cli, /\/adjudicate accept all/)
  assert.match(cli, /already in this pull request's diff/)

  const terraform = renderHowToAdjudicate(buildSnapshot({
    lane: 'terraform',
    source: 'zillizcloud-provider',
    headSha: 'a'.repeat(40),
    baseSha: 'b'.repeat(40),
    items: [
      makeItem({
        lane: 'terraform',
        kind: 'seeded-page',
        naturalKey: 'resource:zillizcloud_demo',
        mode: 'staging',
        summary: 'seeded from the new schema',
      }),
    ],
  }))
  assert.match(terraform, /\/adjudicate accept all/)
  assert.match(terraform, /fails closed/)
  assert.match(terraform, /Editing this pull request body does nothing/)
})
