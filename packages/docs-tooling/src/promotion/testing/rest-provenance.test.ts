// @vitest-environment node
import { createHash } from 'node:crypto'
import { expect, it } from 'vitest'
import { repository } from '../../features/testing/release-fixture.ts'
import { derivations } from '../rest-provenance.ts'

const file = 'packages/docs-tooling/src/reference/rest/meta/openapi/demo.json'
const files = new Map([[file, '{}']])
const manifest = (locale: string) => 'generated/' + locale + '/manifests/rest-derivation.json'

it('checks the exact locale, complete dev input set and the pinned producer independently', () => {
  const { root, commit } = repository()
  const toolingSha = commit({ [file]: '{}' })
  const data = {
    schemaVersion: 1, generatedAt: '2026-12-28T03:04:05.000Z', toolingSha,
    fragmentHashes: { 'demo.json': createHash('sha256').update('{}').digest('hex') },
  }
  const en = JSON.stringify({ ...data, locale: 'en' })
  const dev = commit({
    [manifest('en')]: en, [manifest('zh-CN')]: en,
    [manifest('ja-JP')]: JSON.stringify({ ...data, locale: 'ja-JP', fragmentHashes: { 'demo.json': '0'.repeat(64) } }),
  })
  const check = derivations(root, dev, files)
  expect(check('en-US')).toMatchObject({ status: 'verified', toolingSha })
  expect(check('zh-CN')).toMatchObject({ status: 'unverified' })
  expect(check('ja-JP')).toMatchObject({ status: 'waiting-sync' })
  expect(derivations(root, toolingSha, files)('en-US')).toMatchObject({ status: 'unverified' })
  const other = commit({ [file]: '{"new":1}' })
  const wrong = commit({ [manifest('en')]: JSON.stringify({ ...data, locale: 'en', toolingSha: other }) })
  expect(derivations(root, wrong, files)('en-US')).toMatchObject({ status: 'unverified' })
})
