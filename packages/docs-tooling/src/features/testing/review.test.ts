// @vitest-environment node
import { expect, it } from 'vitest'
import { reviewRelease } from '../adapters/review.ts'
import { alpha, pending, released, repository, samplePage } from './release-fixture.ts'

const path = 'repos/zilliztech/zdoc/pulls/42'
const reviewer = { type: 'User', id: 17 }
const author = { type: 'User', id: 12 }
function fixture(sites = '[en]') {
  const { root, commit } = repository()
  const base = commit({ ...samplePage, [alpha]: pending.replace('[en]', sites) })
  const head = commit({ [alpha]: released.replace('[en]', sites) })
  const pull = {
    number: 42, state: 'open', draft: false, user: author, head: { sha: head },
    base: { ref: 'master', sha: base, repo: { id: 660446555 } },
  }
  const approval = {
    id: 55, commit_id: head, state: 'APPROVED', user: reviewer,
    submitted_at: '2026-01-01T02:03:04Z', pull_request_url: 'https://api.github.com/' + path,
  }
  function inspect(rows: unknown[], leads = '17', request = pull, move = false) {
    let reads = 0
    return reviewRelease(root, 42, leads, async endpoint => {
      if (endpoint === path) return request
      if (endpoint.endsWith('/branches/master')) return { name: 'master', protected: true, commit: { sha: base } }
      if (endpoint === path + '/reviews?per_page=100&page=1') return move && reads++ ? [] : rows.slice(0, 100)
      if (endpoint === path + '/reviews?per_page=100&page=2') return rows.slice(100)
      throw new Error('Unexpected GitHub endpoint')
    })
  }
  return { base, head, approval, inspect, pull, commit }
}

it('binds the lead decision to the exact PR and head while retaining manual confirmation', async () => {
  const { inspect, approval, pull } = fixture()
  await expect(inspect([approval])).resolves.toMatchObject({
    decision: 'manual-confirmation-required', reviewIds: [55], reasons: [], stageOnly: true,
  })
  await expect(inspect([approval], '17', { ...pull, draft: true })).resolves.toMatchObject({ decision: 'hold' })
  await expect(inspect([approval], '')).rejects.toThrow(/trusted documentation leads/)
  await expect(inspect([approval], '17', pull, true)).rejects.toThrow(/changed/)
  await expect(inspect([{ ...approval, pull_request_url: 'https://example.invalid' }])).rejects.toThrow(/Unbound/)
  await expect(inspect([approval, approval])).rejects.toThrow(/inconsistent/)
})

it('stops on absent, stale, dismissed, self, bot and superseded approvals and on unresolved change requests', async () => {
  const { base, inspect, approval, pull, commit } = fixture()
  for (const rows of [
    [], [{ ...approval, commit_id: base }], [{ ...approval, user: author }],
    [{ ...approval, user: { ...reviewer, type: 'Bot' } }], [{ ...approval, user: { ...reviewer, id: 100 } }],
    [approval, { ...approval, id: 56, state: 'DISMISSED' }],
    [approval, { ...approval, id: 56, user: { ...reviewer, id: 9 }, state: 'CHANGES_REQUESTED' }],
  ]) await expect(inspect(rows, '12,17')).resolves.toMatchObject({ decision: 'hold' })

  const changed = commit({ 'other.md': 'extra' })
  const current = { ...pull, head: { sha: changed } }
  await expect(inspect([approval], '17', current)).resolves.toMatchObject({ decision: 'hold', reviewIds: [] })
  await expect(inspect([{ ...approval, commit_id: changed }], '17', current)).resolves.toMatchObject({
    decision: 'hold', reasons: ['manual-change-review'],
  })
})

it('holds a reviewed stage-only change outside the English Cloud pilot', async () => {
  const { inspect, approval } = fixture('[zh-CN]')
  await expect(inspect([approval])).resolves.toMatchObject({
    decision: 'hold', reasons: ['outside-feature-pilot'], stageOnly: true,
  })
})

it('reads the last page of reviews before deciding', async () => {
  const { inspect, approval } = fixture()
  const rows = [approval, ...Array.from({ length: 99 }, (_, i) => ({ ...approval, id: 100 + i, state: 'COMMENTED' }))]
  await expect(inspect(rows)).resolves.toMatchObject({ decision: 'manual-confirmation-required' })
  await expect(inspect([...rows, { ...approval, id: 200, state: 'CHANGES_REQUESTED' }]))
    .resolves.toMatchObject({ decision: 'hold' })
})
