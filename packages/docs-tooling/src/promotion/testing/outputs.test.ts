// @vitest-environment node
import { symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { cloudReceiptPath } from '../../cloud-docs/core/receipt.ts'
import { sha256Hex, type CloudPageReceipt } from '../../cloud-docs/core/types.ts'
import { repository } from '../../features/testing/release-fixture.ts'
import { readGuideOutputs } from '../outputs.ts'
import type { GuideSource } from '../types.ts'

const record = cloudReceiptPath('sample')
const saas = 'content/en/guides/tutorials/sample.md'
const byoc = 'content/en/byoc/tutorials/sample.md'
const gated = '# Limits\n\n<NextChannel action="include">\nPreview\n</NextChannel>\n'
const plain = '# Limits\n'
const source: GuideSource = {
  page: 'sample', file: 'cloud-docs/guides/pages/sample/source.md', sourceSha256: sha256Hex('source'),
  publish: [{ manual: 'guides', path: 'tutorials/sample' }, { manual: 'guides-byoc', path: 'tutorials/sample' }],
  channel: null, activeFeatures: { current: [], next: ['alpha'] }, bindings: [],
}

function fixture() {
  const repo = repository()
  const channels = { current_sha256: sha256Hex('before'), next_sha256: sha256Hex('after') }
  const receipt: CloudPageReceipt = {
    schema_version: 1, page_id: source.page, master_sha: 'a'.repeat(40), dev_commit: 'b'.repeat(40),
    channel: null, source_sha256: source.sourceSha256, shared_config_sha256: sha256Hex('config'),
    active_features: source.activeFeatures,
    outputs: [
      { manual: 'guides-byoc', path: byoc, sha256: sha256Hex(plain), channels },
      { manual: 'guides', path: saas, sha256: sha256Hex(gated), channels },
    ],
  }
  const publish = (files: Record<string, string> = {}) =>
    repo.commit({ [saas]: gated, [byoc]: plain, [record]: JSON.stringify(receipt), ...files })
  return { ...repo, receipt, publish }
}

it('reads the pinned product blobs even after HEAD moves and compares visible text despite differing compiler hashes', () => {
  const { root, publish, commit } = fixture()
  const dev = publish()
  expect(readGuideOutputs(root, 'HEAD', source).map(row => row.status)).toEqual(['unverified', 'unverified'])
  commit({ [record]: 'changed', [saas]: 'changed' })
  expect(readGuideOutputs(root, dev, source)).toEqual([
    { manual: 'guides', path: saas, status: 'verified', current: plain + '\n', next: plain + '\nPreview\n' },
    { manual: 'guides-byoc', path: byoc, status: 'verified', current: plain, next: plain },
  ])
})

it.each(['next', 'retire-in-next'] as const)('honors whole-page %s even with identical channel digests', channel => {
  const { root, receipt, publish } = fixture()
  const mdx = `---\nchannel: ${channel}\n---\n\nimport Tabs from '@theme/Tabs';\n\n${plain}`
  receipt.channel = channel
  delete receipt.active_features
  for (const output of receipt.outputs) {
    output.sha256 = sha256Hex(mdx)
    output.channels.next_sha256 = output.channels.current_sha256
  }
  const dev = publish({ [byoc]: mdx, [saas]: mdx })
  const results = readGuideOutputs(root, dev, { ...source, channel, activeFeatures: { current: [], next: [] } })
  const view = { status: 'verified', current: channel === 'next' ? '' : plain, next: channel === 'next' ? plain : '' }
  expect(results).toEqual([{ ...view, manual: 'guides', path: saas }, { ...view, manual: 'guides-byoc', path: byoc }])
})

it('distinguishes stale source input from missing, invalid or inconsistent evidence', () => {
  const { root, publish, commit } = fixture()
  const dev = publish()
  const stale = readGuideOutputs(root, dev, { ...source, sourceSha256: sha256Hex('new') })
  expect(stale.map(row => row.status)).toEqual(['waiting-sync', 'waiting-sync'])
  for (const revision of [commit({ [record]: null }), commit({ [record]: root + '/secret' })]) {
    const rows = readGuideOutputs(root, revision, source)
    expect(rows.map(row => row.status)).toEqual(['unverified', 'unverified'])
    expect(JSON.stringify(rows)).not.toContain(root)
    expect(JSON.stringify(rows)).not.toContain('secret')
  }
})

it('checks the receipt channel and body feature activation against the selected source', () => {
  const { root, receipt, publish } = fixture()
  const dev = publish()
  const statuses = (selected: GuideSource) => readGuideOutputs(root, dev, selected).map(row => row.status)
  expect(statuses({ ...source, channel: 'next' })).toEqual(['waiting-sync', 'waiting-sync'])
  expect(statuses({ ...source, activeFeatures: { current: ['alpha'], next: ['alpha'] } }))
    .toEqual(['waiting-sync', 'waiting-sync'])
  delete receipt.active_features
  expect(readGuideOutputs(root, publish(), source).map(row => row.status)).toEqual(['unverified', 'unverified'])
})

it('keeps SaaS verified when the BYOC blob is missing, damaged or a symlink', () => {
  const { root, receipt, publish, commit } = fixture()
  const [output] = receipt.outputs
  const check = (dev: string) => {
    const rows = readGuideOutputs(root, dev, source)
    expect(rows).toMatchObject([
      { manual: 'guides', status: 'verified' },
      { manual: 'guides-byoc', path: byoc, status: 'unverified', reason: expect.any(String) },
    ])
    expect(JSON.stringify(rows[1])).not.toContain('secret')
  }
  publish()
  check(commit({ [byoc]: null }))
  check(publish({ [byoc]: 'secret changed bytes' }))
  for (const mdx of ['---\nchannel: next\n---\nsecret', '<NextChannel action="include">secret']) {
    output.sha256 = sha256Hex(mdx)
    check(publish({ [byoc]: mdx }))
  }
  check(commit({ [byoc]: null }))
  symlinkSync('secret', join(root, byoc))
  output.sha256 = sha256Hex('secret')
  check(commit({ [record]: JSON.stringify(receipt) }))
})

it('rejects missing, duplicate, malformed and misrouted claims for the affected manual only', () => {
  const { root, receipt, publish } = fixture()
  const [output, valid] = receipt.outputs
  const wrong = 'content/en/byoc/secret.md'
  for (const claims of [[], [output, output], [{ ...output, path: wrong }],
    [{ ...output, channels: { ...output.channels, next_sha256: 'invalid' } }]]) {
    receipt.outputs = [valid, ...claims]
    const rows = readGuideOutputs(root, publish({ [wrong]: plain }), source)
    expect(rows.map(row => row.status)).toEqual(['verified', 'unverified'])
    expect(JSON.stringify(rows[1])).not.toContain('secret')
  }
})
