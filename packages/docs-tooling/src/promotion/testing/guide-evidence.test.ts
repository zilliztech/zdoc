// @vitest-environment node
import { expect, it } from 'vitest'
import { repository } from '../../features/testing/release-fixture.ts'
import { guideScopes, publication } from '../guide-evidence.ts'

it('links shared fallback snapshots by record_id and does not taint neighboring pages', () => {
  const { root, commit } = repository()
  const dev = commit({ 'generated/en/manifests/shared-pages/guides/_publication.json': JSON.stringify({
    schema_version: 1, active: { pages: [{ page: 'one', record: 'rec1' }, { page: 'two', record: 'rec2' }] },
    fallbacks: [{ record: { record_id: 'rec1' }, outputs: [{ path: 'content/en/guides/one.md', sha256: 'a'.repeat(64) }] }],
  }) })
  const check = publication(root, dev, 'en')
  expect(check('one')).toContain('回退')
  expect(check('two')).toBeUndefined()
})

it('localizes a contradictory publication digest to the primary localized output', () => {
  const { root, commit } = repository()
  const dir = 'generated/zh-CN/manifests/localized-pages/guides/'
  const receipt = dir + 'sample.json'
  const dev = commit({
    [receipt]: JSON.stringify({ output: { sha256: 'a'.repeat(64) } }),
    [dir + '_publication.json']: JSON.stringify({
      schema_version: 1, pages: [{ page: 'sample', receipt, output_sha256: 'b'.repeat(64) }],
    }),
  })
  const check = guideScopes(root, dev, 'zh-CN', new Map(), () => new Map())('sample', 'current', [])
  expect(check('guides').issue?.status).toBe('unverified')
  expect(check('guides-byoc').issue).toBeUndefined()
})

it('checks the primary publication digest when only BYOC is mounted', () => {
  const { root, commit } = repository()
  const dir = 'generated/zh-CN/manifests/localized-pages/guides/'
  const receipt = dir + 'byoc-intro.json'
  const output = { path: 'content/zh-CN/byoc/tutorials/byoc-intro.md', sha256: 'a'.repeat(64) }
  const dev = commit({
    [receipt]: JSON.stringify({ output, outputs: [{ manual: 'guides-byoc', ...output }] }),
    [dir + '_publication.json']: JSON.stringify({
      schema_version: 1, pages: [{ page: 'byoc-intro', receipt, output_sha256: 'b'.repeat(64) }],
    }),
  })
  const check = guideScopes(root, dev, 'zh-CN', new Map(), () => new Map())('byoc-intro', 'current', [])
  expect(check('guides-byoc').issue?.status).toBe('unverified')
})
