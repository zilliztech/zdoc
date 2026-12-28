// @vitest-environment node
import { symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { cloudReceiptPath } from '../../cloud-docs/core/receipt.ts'
import { repository } from '../../features/testing/release-fixture.ts'
import { localizedReceiptPath, type LocalizedReceipt } from '../../localized-docs/core/handoff/receipt.ts'
import { computeChannelDigests } from '../../localized-docs/core/sections.ts'
import { sha256Hex, type BaselineJson } from '../../localized-docs/core/types.ts'
import { scanLocalizedGuides } from '../localized-guides.ts'

const dir = 'localized-docs/zh-CN/guides/pages/sample/'
const toc = 'toc/zh-CN/guides/access.yaml'
const record = localizedReceiptPath('zh-CN', 'guides', 'sample')
const saas = 'content/zh-CN/guides/tutorials/sample.md'
const byoc = 'content/zh-CN/byoc/other/sample.md'
const plain = '# 示例\n'
const gate = '<NextChannel action="include">新增</NextChannel>\n'
const code = '> ~~~js\n> // current-channel-next-line\n> old()\n> ~~~\n'
const enPath = 'content/en/guides/tutorials/original.md'
const enRecord = cloudReceiptPath('original')
const before = 'a'.repeat(40)

function fixture({ source = plain + gate, channel = null, english }: {
  source?: string; channel?: LocalizedReceipt['channel']; english?: string
} = {}) {
  const { root, commit, git } = repository()
  const digests = computeChannelDigests(plain)
  const baseline: BaselineJson = {
    schema_version: 1, page_id: 'sample',
    en_baseline: {
      manual: 'guides', cloud_page: 'original', dev_commit: before, manifest_path: enRecord,
      en_path: enPath, file_sha256: sha256Hex(plain),
      channels: { current_sha256: digests.currentSha256, next_sha256: digests.nextSha256 },
    },
    zh_reviewed: { source_sha256: sha256Hex(source), reviewed_pr: 1, updated_at: '2026-12-28T00:00:00Z' },
    last_notified_en_sha: null, sections: [],
  }
  const inputs = {
    'config/guides/zh-CN/Variables.json': '{}',
    [dir + 'source.md']: source,
    [dir + 'page.yaml']: JSON.stringify({
      schema_version: 1, publish: [{ manual: 'guides', path: 'tutorials/sample' }, { manual: 'guides-byoc', path: 'other/sample' }],
      ...(english ? { mode: 'incremental', en_source: { manual: 'guides', cloud_page: 'original' } } : { mode: 'zh_only' }),
    }),
    ...(english && { [dir + '.baseline.json']: JSON.stringify(baseline) }),
  }
  const master = commit({
    ...inputs,
    'toc/zh-CN/guides/index.yaml': 'sections: [{group: 指南, file: access.yaml}]',
    [toc]: channel ? 'pages: [{group: 组, channel: ' + channel + ', pages: [sample]}]' : 'pages: [sample]',
  })
  const shell = '---\ntitle: 示例\n' + (channel ? 'channel: ' + channel + '\n' : '') + "---\n\nimport Tabs from '@theme/Tabs';\n\n"
  const receipt: LocalizedReceipt = {
    schema_version: 1, locale: 'zh-CN', group: 'guides', page: 'sample', page_url: 'tutorials/sample',
    inputs: {
      master_commit: before, dev_commit: before, md2md_version: '1.3.0', images: [],
      navigation_digest: sha256Hex('nav'), image_base_url: 'https://example.org',
      source_files: Object.entries(inputs).map(([path, text]) => ({ path, sha256: sha256Hex(text) })),
    },
    output: { path: saas, sha256: sha256Hex(shell + source) }, channel, fetch_run_id: '123',
  }
  receipt.outputs = [
    { ...receipt.output, manual: 'guides' },
    { manual: 'guides-byoc', path: byoc, sha256: sha256Hex(shell + plain) },
  ]
  const publish = (overrides: Record<string, string | null> = {}) => commit({
    [record]: JSON.stringify(receipt), [saas]: shell + source, [byoc]: shell + plain,
    ...(english && {
      [enPath]: english,
      [enRecord]: JSON.stringify({
        schema_version: 1, page_id: 'original', master_sha: before, dev_commit: before,
        channel: english.includes('channel: next') ? 'next' : null,
        source_sha256: sha256Hex(english), shared_config_sha256: sha256Hex('config'),
        outputs: [{ manual: 'guides', path: enPath, sha256: sha256Hex(english), channels: baseline.en_baseline.channels }],
      }),
    }),
    ...overrides,
  })
  const scan = (dev: string, pin = master) => scanLocalizedGuides(root, pin, dev)
  return { root, commit, git, scan, publish, receipt, baseline, master }
}

it('scans Chinese-only gates from pinned inputs and keeps equivalent BYOC evidence', () => {
  const { commit, git, scan, publish } = fixture()
  const dev = publish()
  commit({ [dir + 'source.md']: 'dirty', [saas]: 'other', [toc]: 'invalid' })
  const status = git(['status', '--porcelain'])
  const result = scan(dev)
  expect(result).toMatchObject({ source: '中文指南', scanned: 1, issues: [], candidates: [
    { id: 'zh-CN/guides/sample', file: dir + 'source.md', views: [
      { product: 'SaaS', language: 'zh-CN', path: saas, status: 'verified', current: plain, next: plain + '新增\n' },
      { product: 'BYOC', language: 'zh-CN', path: byoc, status: 'verified', current: plain, next: plain },
    ] },
  ] })
  expect(result.candidates[0].evidence.join(' ')).toMatch(/zh_only/)
  expect(scan(dev)).toEqual(result)
  expect(git(['status', '--porcelain'])).toBe(status)
})

it('finds quoted code directives but ignores comments, examples and English-only gates', () => {
  const { scan, publish } = fixture({ source: plain + code })
  const [item] = scan(publish()).candidates
  expect(item.evidence.join(' ')).toContain('current-channel-next-line')
  expect(item.views[0]).toMatchObject({
    current: plain + '> ~~~js\n> old()\n> ~~~\n', next: plain + '> ~~~js\n> ~~~\n',
  })
  const examples = plain + '<!-- ' + gate + ' -->\n~~~md\n' + gate + '~~~\n'
  const ignored = fixture({ source: examples, english: plain + gate })
  expect(ignored.scan(ignored.publish())).toMatchObject({ scanned: 1, issues: [], candidates: [] })
})

it.each(['next', 'retire-in-next'] as const)('honors inherited %s even without body gates', channel => {
  const { scan, publish } = fixture({ source: plain, channel })
  const [item] = scan(publish()).candidates
  expect(item.evidence.join(' ')).toContain(toc)
  expect(item.views[0]).toMatchObject({
    status: 'verified', current: channel === 'next' ? '' : plain, next: channel === 'next' ? plain : '',
  })
})

it('compares the linked English page by product and separates baseline facts from published scope', () => {
  const { scan, publish } = fixture({ english: plain })
  const [item] = scan(publish()).candidates
  const evidence = item.evidence.join(' ')
  expect(evidence).toContain('original')
  expect(evidence).toContain('英文基线')
  expect(evidence).toContain('中英文范围不同')
  expect(item.views[0].status).toBe('verified')
  for (const dev of [publish({ [enRecord]: null }), publish({ [enPath]: 'secret' })]) {
    const [unknown] = scan(dev).candidates
    expect(unknown.evidence.join(' ')).toContain('待核实')
    expect(unknown.evidence.join(' ')).not.toContain('中英文范围不同')
    expect(unknown.views[0].status).toBe('verified')
  }
})

it('does not infer a whole-page mismatch from identical English baseline body hashes', () => {
  const english = '---\nchannel: next\n---\n\n' + plain
  const { scan, publish } = fixture({ source: plain, channel: 'next', english })
  const [item] = scan(publish()).candidates
  expect(item.evidence.join(' ')).not.toContain('中英文范围不同')
  const different = fixture({ english })
  expect(different.scan(different.publish()).candidates[0].evidence.join(' ')).toContain('中英文范围不同')
})

it('keeps missing or invalid inputs distinct from stale master source and TOC state', () => {
  const { root, commit, receipt, scan, publish } = fixture()
  const dev = publish()
  const statuses = (pin: string) => scan(dev, pin).candidates[0].views.map(view => view.status)
  expect(statuses(commit({ [dir + 'source.md']: plain + code }))).toEqual(['waiting-sync', 'waiting-sync'])
  expect(statuses(commit({ [dir + 'source.md']: plain, [toc]: 'pages: [{page: sample, channel: next}]' })))
    .toEqual(['waiting-sync', 'waiting-sync'])
  receipt.inputs.source_files = receipt.inputs.source_files.filter(file => !file.path.endsWith('page.yaml'))
  for (const revision of [publish(), publish({ [record]: null }), publish({ [record]: root + '/secret' })]) {
    const [item] = scan(revision).candidates
    expect(item.views).toMatchObject([{ status: 'unverified', path: saas }, { status: 'unverified', path: byoc }])
    expect(JSON.stringify(item)).not.toContain(root)
    expect(JSON.stringify(item)).not.toContain('secret')
  }
})

it('checks baseline source and page identity before reporting English scope', () => {
  const { scan, publish, baseline, commit } = fixture({ english: plain })
  const dev = publish()
  for (const value of [null, JSON.stringify({ ...baseline, page_id: 'other' }), JSON.stringify({
    ...baseline, zh_reviewed: { ...baseline.zh_reviewed, source_sha256: sha256Hex('wrong') },
  })]) {
    const [item] = scan(dev, commit({ [dir + '.baseline.json']: value })).candidates
    expect(item.views[0].status).toBe('unverified')
    expect(item.evidence.join(' ')).not.toContain('中英文范围不同')
  }
})

it('isolates missing, corrupt, misrouted or symlinked publication evidence to the affected product', () => {
  const { root, commit, scan, publish, receipt } = fixture()
  const check = (dev: string) => {
    const [item] = scan(dev).candidates
    expect(item.views).toMatchObject([{ status: 'verified' }, { status: 'unverified', path: byoc }])
    expect(JSON.stringify(item)).not.toContain('secret')
  }
  check(publish({ [byoc]: 'secret' }))
  for (const text of ['---\nchannel: next\n---\nsecret', '<NextChannel action="exclude">secret']) {
    receipt.outputs![1].sha256 = sha256Hex(text)
    check(publish({ [byoc]: text }))
  }
  check(commit({ [byoc]: null }))
  symlinkSync('secret', join(root, byoc))
  check(commit())
  receipt.outputs![1].path = 'content/zh-CN/byoc/secret.md'
  check(commit({ [record]: JSON.stringify(receipt) }))
  receipt.outputs!.push(receipt.outputs![1])
  check(commit({ [record]: JSON.stringify(receipt) }))
})

it('uses the linked shared source to resolve inherited paths and supports single-output receipts', () => {
  const { scan, publish, commit, receipt, baseline } = fixture({ english: plain })
  const config = 'schema_version: 1\nmode: incremental\nen_source: {manual: guides, shared_page: other}'
  const { cloud_page: _, ...fields } = baseline.en_baseline
  const manifest = 'generated/en/manifests/shared-pages/guides/other.json'
  const body = JSON.stringify({ ...baseline, en_baseline: { ...fields, shared_page: 'other', manifest_path: manifest } })
  const pin = commit({
    [dir + 'page.yaml']: config, [dir + '.baseline.json']: body,
    'shared-docs/guides/pages/other/page.yaml': 'publish: [{manual: guides, path: tutorials/sample}]',
  })
  for (const file of receipt.inputs.source_files) {
    if (file.path.endsWith('/page.yaml')) file.sha256 = sha256Hex(config)
    if (file.path.endsWith('/.baseline.json')) file.sha256 = sha256Hex(body)
  }
  delete receipt.outputs
  const dev = publish()
  const [item] = scan(dev, pin).candidates
  expect(item.views).toEqual([{ status: 'verified', language: 'zh-CN', path: saas, product: 'SaaS',
    current: plain, next: plain + '新增\n' }])
  expect(item.evidence).toContain(manifest)
  expect(item.evidence.join(' ')).toContain('待核实')
  expect(item.evidence.join(' ')).not.toContain('中英文范围不同')
  const missing = scan(dev, commit({ 'shared-docs/guides/pages/other/page.yaml': null }))
  expect(missing.candidates[0].views[0]).toMatchObject({ product: 'SaaS', status: 'unverified' })
  expect(missing.candidates[0].views[0].path).toBeUndefined()
})

it('respects hidden mounts, group overrides, product restrictions and stale whole-page gates', () => {
  const { scan, publish, commit } = fixture({ source: plain })
  const dev = publish()
  const pin = commit({ [toc]: 'pages: [{page: sample, channel: next, targets: [saas]}]' })
  expect(scan(dev, pin).candidates[0].views).toMatchObject([{ status: 'waiting-sync', path: saas }])
  for (const section of ['{page: sample, status: hidden, channel: next}',
    '{group: Access, channel: next, pages: [{page: sample, channel: current}]}']) {
    expect(scan(dev, commit({ [toc]: 'pages: [' + section + ']' })).candidates).toEqual([])
  }
})

it('reports invalid Chinese inputs without exposing source text or treating them as a verified empty scan', () => {
  const { scan, publish, commit, receipt } = fixture()
  const dup = '{"page":"sample",' + JSON.stringify(receipt).slice(1)
  const dev = publish({ [record]: dup })
  expect(scan(dev).candidates[0].views[0].status).toBe('unverified')
  for (const text of ['<NextChannel action="include">secret', '<Feature id="x">secret</Feature>']) {
    const result = scan(dev, commit({ [dir + 'source.md']: text }))
    expect(result.issues).toContainEqual({ file: dir + 'source.md', reason: expect.any(String) })
    expect(JSON.stringify(result)).not.toContain('secret')
  }
})

it('flags a localized publication fallback despite a matching baseline receipt', () => {
  const { scan, publish, commit } = fixture()
  publish()
  const dev = commit({ 'generated/zh-CN/manifests/localized-pages/guides/_publication.json': JSON.stringify({
    schema_version: 1, pages: [{ page: 'sample' }], fallbacks: [{ page: 'sample' }],
  }) })
  expect(scan(dev).candidates[0].views.every(v => v.status === 'unverified')).toBe(true)
})

it('finds a separate SaaS mount without requiring a localized body gate', () => {
  const { scan, publish, commit } = fixture({ source: plain })
  const dev = publish()
  const mixed = commit({ [toc]: 'pages: [{page: sample, targets: [saas], channel: next}, {page: sample, targets: [paas]}]' })
  expect(scan(dev, mixed).candidates).toMatchObject([{ views: [
    { product: 'SaaS', status: 'waiting-sync' }, { product: 'BYOC', status: 'verified' },
  ] }])
  expect(scan(mixed, mixed).candidates).toMatchObject([{ views: [
    { product: 'SaaS', status: 'verified', current: '' }, { product: 'BYOC', status: 'verified', current: plain },
  ] }])
})
