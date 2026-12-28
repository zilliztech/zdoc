// @vitest-environment node
import { symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { cloudPublicationPath, cloudReceiptPath, type CloudPublicationAuthority } from '../../cloud-docs/core/handoff/receipt.ts'
import { sha256Hex, type CloudPageReceipt } from '../../cloud-docs/core/types.ts'
import { repository } from '../../features/testing/release-fixture.ts'
import { readAuthority, readGuideOutputs } from '../outputs.ts'
import type { GuideSource } from '../types.ts'

const manifest = cloudPublicationPath()
const record = cloudReceiptPath('sample')
const saas = 'content/en/guides/tutorials/sample.md'
const byoc = 'content/en/byoc/tutorials/sample.md'
const gated = '# Limits\n\n<NextChannel action="include">\nPreview\n</NextChannel>\n'
const plain = '# Limits\n'
const mdx = (body: string, channel = '') =>
  `---\ntitle: Sample\nslug: /sample\n${channel ? 'channel: ' + channel + '\n' : ''}---\n\n${body}`
const source: GuideSource = {
  page: 'sample', file: 'cloud-docs/guides/pages/sample/source.md', sourceSha256: sha256Hex('source'),
  publish: [{ manual: 'guides', path: 'tutorials/sample' }, { manual: 'guides-byoc', path: 'tutorials/sample' }],
  channel: null, activeFeatures: { current: [], next: ['alpha'] }, bindings: [],
}

function publication(receipt: CloudPageReceipt): CloudPublicationAuthority {
  return {
    schema_version: 1, locale: 'en', group: 'guides', master_commit: 'c'.repeat(40),
    dev_baseline_commit: 'd'.repeat(40), cache_eligible: true,
    pages: [{
      page_url: 'tutorials/sample', page: source.page, record, status: 'published',
      outputs: receipt.outputs.map(({ manual, path, sha256 }) => ({ manual, path, sha256 })),
    }],
  }
}

function fixture() {
  const repo = repository()
  const channels = { current_sha256: sha256Hex('before'), next_sha256: sha256Hex('after') }
  const receipt: CloudPageReceipt = {
    schema_version: 1, page_id: source.page, master_sha: 'a'.repeat(40), dev_commit: 'b'.repeat(40),
    channel: null, source_sha256: source.sourceSha256, shared_config_sha256: sha256Hex('config'),
    active_features: source.activeFeatures,
    outputs: [
      { manual: 'guides-byoc', path: byoc, sha256: sha256Hex(mdx(plain)), channels },
      { manual: 'guides', path: saas, sha256: sha256Hex(mdx(gated)), channels },
    ],
  }
  const evidence = () => ({ [record]: JSON.stringify(receipt), [manifest]: JSON.stringify(publication(receipt)) })
  const publish = (files: Record<string, string> = {}) =>
    repo.commit({ [saas]: mdx(gated), [byoc]: mdx(plain), ...evidence(), ...files })
  return { ...repo, receipt, publish, evidence }
}

it('reads the pinned product blobs even after HEAD moves and compares visible text despite differing compiler hashes', () => {
  const { root, publish, commit } = fixture()
  const dev = publish()
  expect(readGuideOutputs(root, 'HEAD', source).map(row => row.status)).toEqual(['unverified', 'unverified'])
  commit({ [record]: 'changed', [saas]: 'changed', [manifest]: 'changed' })
  const authority = readAuthority(root, dev)
  expect(authority?.master_commit).toBe('c'.repeat(40))
  expect(readGuideOutputs(root, dev, source, authority)).toEqual([
    { manual: 'guides', path: saas, status: 'verified', current: plain + '\n', next: plain + '\nPreview\n' },
    { manual: 'guides-byoc', path: byoc, status: 'verified', current: plain, next: plain },
  ])
})

it.each(['next', 'retire-in-next'] as const)('honors whole-page %s even with identical channel digests', channel => {
  const { root, receipt, publish } = fixture()
  const text = mdx("import Tabs from '@theme/Tabs';\n\n" + plain, '"' + channel + '" # visibility')
  receipt.channel = channel
  delete receipt.active_features
  for (const output of receipt.outputs) {
    output.sha256 = sha256Hex(text)
    output.channels.next_sha256 = output.channels.current_sha256
  }
  const dev = publish({ [byoc]: text, [saas]: text })
  const selected = { ...source, channel, activeFeatures: { current: [], next: [] } }
  const results = readGuideOutputs(root, dev, selected)
  const view = { status: 'verified', current: channel === 'next' ? '' : plain, next: channel === 'next' ? plain : '' }
  expect(results).toEqual([{ ...view, manual: 'guides', path: saas }, { ...view, manual: 'guides-byoc', path: byoc }])
  const [first, second] = selected.publish
  const mixed = readGuideOutputs(root, dev, { ...selected, publish: [first, { ...second, routeChannel: null }] })
  expect(mixed).toMatchObject([view, { status: 'verified', current: plain, next: plain }])
})

it('projects the effective product route while verifying the shared receipt channel', () => {
  const { root, publish } = fixture()
  const [first, second] = source.publish
  const selected: GuideSource = { ...source, publish: [{ ...first, routeChannel: 'next' }, second] }
  const rows = readGuideOutputs(root, publish(), selected)
  expect(rows).toMatchObject([
    { status: 'verified', current: '', next: plain + '\nPreview\n' },
    { status: 'verified', current: plain, next: plain },
  ])
})

it('rejects absent, malformed, duplicate, misbound and fallback publication rows despite intact receipts', () => {
  const { root, receipt, publish, commit } = fixture()
  publish()
  const authority = publication(receipt)
  const [row] = authority.pages
  const records = [
    [], [row, { ...row, page_url: 'other' }], [{ ...row, record: cloudReceiptPath('other') }],
    [{ ...row, status: 'fallback', reason: root + '/secret' }],
  ]
  for (const text of [null, '{', ...records.map(pages => JSON.stringify({ ...authority, pages }))]) {
    const dev = commit({ [manifest]: text })
    const rows = readGuideOutputs(root, dev, source)
    expect(rows.map(item => item.status)).toEqual(['unverified', 'unverified'])
    expect(JSON.stringify(rows)).not.toContain('secret')
  }
})

it('isolates missing, duplicate or contradictory publication output claims by manual', () => {
  const { root, receipt, publish } = fixture()
  const authority = publication(receipt)
  const [row] = authority.pages
  const [output, valid] = row.outputs
  for (const claims of [[], [output, output], [{ ...output, sha256: 'invalid' }],
    [output, { ...output, sha256: 'invalid' }], [{ ...output, path: 'content/en/byoc/wrong.md' }],
    [{ ...output, sha256: sha256Hex('different') }]]) {
    row.outputs = [valid, ...claims]
    const dev = publish({ [manifest]: JSON.stringify(authority) })
    expect(readGuideOutputs(root, dev, source).map(item => item.status)).toEqual(['verified', 'unverified'])
  }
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
  const { root, receipt, publish, commit, evidence } = fixture()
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
  for (const text of [mdx('secret', 'next # preview'), mdx('secret', '[next]'), 'secret',
    '---\nchannel: current\n---broken\nsecret', mdx('<NextChannel action="include">secret')]) {
    output.sha256 = sha256Hex(text)
    check(publish({ [byoc]: text }))
  }
  check(commit({ [byoc]: null }))
  symlinkSync('secret', join(root, byoc))
  output.sha256 = sha256Hex('secret')
  check(commit(evidence()))
})

it('rejects missing, duplicate, malformed and misrouted claims for the affected manual only', () => {
  const { root, receipt, publish } = fixture()
  const [output, valid] = receipt.outputs
  const authority = JSON.stringify(publication(receipt))
  const wrong = 'content/en/byoc/secret.md'
  for (const claims of [[], [output, output], [{ ...output, sha256: 'invalid' }],
    [output, { ...output, sha256: 'invalid' }], [{ ...output, path: wrong }],
    [{ ...output, channels: { ...output.channels, next_sha256: 'invalid' } }]]) {
    receipt.outputs = [valid, ...claims]
    const rows = readGuideOutputs(root, publish({ [wrong]: mdx(plain), [manifest]: authority }), source)
    expect(rows.map(row => row.status)).toEqual(['verified', 'unverified'])
    expect(JSON.stringify(rows[1])).not.toContain('secret')
  }
})
