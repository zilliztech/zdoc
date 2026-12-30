// @vitest-environment node
import { readFileSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { sha256Hex } from '../../cloud-docs/core/types.ts'
import { repository } from '../../features/testing/release-fixture.ts'
import { sharedReceiptPath, type SharedReceipt } from '../../shared-docs/core/handoff/source-state.ts'
import { guideStatus } from '../guide-status.ts'
import { scanSharedGuides } from '../shared-guides.ts'

const dir = 'shared-docs/guides/pages/sample/'
const source = 'site/en/sample.md'
const record = sharedReceiptPath('guides', 'sample')
const saas = 'content/en/guides/tutorials/sample.md'
const byoc = 'content/en/byoc/tutorials/sample.md'
const current = 'a'.repeat(40)
const plain = '# Sample\n'
const gate = '<NextChannel action="include">Preview</NextChannel>'
const toc = 'toc/en/guides/access.yaml'

function fixture({ next = 'b'.repeat(40), transform = '', content = '', channel = null }: {
  next?: string; transform?: string; content?: string; channel?: SharedReceipt['channel']
} = {}) {
  const { root, commit } = repository()
  const files = {
    'shared-docs/guides/source.yaml': 'schema_version: 1\nrepository: https://github.com/milvus-io/milvus-docs\ntrack: main\n',
    'shared-docs/guides/links.yaml': '{}',
    'shared-docs/guides/presentation/cloud-sdk-tabs.yaml': '{}',
    'config/guides/en/Variables.json': '{}',
    'config/guides/en/product-names.yaml': '{}',
    [dir + 'lock.yaml']: JSON.stringify({ schema_version: 1, current, next }),
    [dir + 'page.yaml']: JSON.stringify({
      schema_version: 1, source: { file: source },
      publish: [{ manual: 'guides', path: 'tutorials/sample' }, { manual: 'guides-byoc', path: 'tutorials/sample' }],
      transforms: [{ operation: 'replace', target: { block: 'note' }, content: { file: 'note.md' },
        ...(transform && { channel: transform }) }],
    }),
    [dir + 'note.md']: content || 'Note',
  }
  const master = commit({
    ...files, 'toc/en/guides/index.yaml': 'sections: [{group: Access, file: access.yaml}]',
    [toc]: channel ? 'pages: [{group: Group, channel: ' + channel + ', pages: [sample]}]' : 'pages: [sample]',
  })
  const receipt: SharedReceipt = {
    schema_version: 1, page: 'sample', token: 'shared-sample', channel, notes: [],
    inputs: {
      milvus_docs: { repository: 'milvus-io/milvus-docs', current, next,
        files: [{ path: source, current: sha256Hex('old'), next: sha256Hex(next === current ? 'old' : 'new') }] },
      zdoc: { repository: 'zilliztech/zdoc', commit: master,
        files: Object.entries(files).map(([path, text]) => ({ path, sha256: sha256Hex(text) })) },
      dev: { commit: master, files: [] }, fetch: { navigation: sha256Hex('nav'), image_base_url: 'https://example.org' },
      tools: { zdoc: master, md2md: '1' }, images: [],
    },
    outputs: [],
  }
  function publish(body = plain, overrides: Record<string, string | null> = {}) {
    const shell = '---\ntoken: shared-sample\n' + (channel ? 'channel: ' + channel + '\n' : '') + '---\n\n'
    receipt.outputs = [
      { manual: 'guides', path: saas, sha256: sha256Hex(shell + body) },
      { manual: 'guides-byoc', path: byoc, sha256: sha256Hex(shell + plain) },
    ]
    return commit({ [saas]: shell + body, [byoc]: shell + plain, [record]: JSON.stringify(receipt), ...overrides })
  }
  const scan = (dev: string, pin = master) => scanSharedGuides(root, pin, dev)
  const query = async (selected: string, output: string, deployed = output) => {
    const routes = ['/docs/sample', '/docs/byoc/sample']
    const result = await guideStatus(root, ['--master', selected, '--dev', output, '--target', 'en/shared/sample',
      '--check-uat'], async () => Response.json({
      schemaVersion: 1, site: 'en', repository: 'zdoc', workingTree: 'clean', commit: deployed,
      artifactHash: 'd'.repeat(64), routeInventories: { en: routes },
    }))
    return JSON.parse(result).pages[0].products
  }
  return { root, commit, receipt, publish, scan, query, files, master }
}

it('compares the published views despite different upstream versions and unrelated changes to the overlay', () => {
  const { commit, receipt, publish, scan } = fixture()
  receipt.inputs.zdoc.files.push({ path: dir.replace('sample', 'other') + 'note.md', sha256: sha256Hex('other') })
  const dev = publish()
  const unrelated = commit({ 'other.txt': 'new' })
  commit({ [dir + 'lock.yaml']: 'broken', [saas]: 'changed', [record]: null })
  const result = scan(dev, unrelated)
  expect(result).toMatchObject({ source: '共享指南', scanned: 1, issues: [], candidates: [
    { id: 'en/shared/sample', views: [
      { language: 'en', product: 'SaaS', path: saas, status: 'verified', current: plain, next: plain },
      { language: 'en', product: 'BYOC', path: byoc, status: 'verified', current: plain, next: plain },
    ] },
  ] })
  expect(result.candidates[0].evidence.join(' ')).toContain(current)
  expect(scan(dev)).toEqual(result)
})

it.each(['current', 'next'])('finds %s-only transforms with equal locks and preserves product differences', transform => {
  const { publish, scan } = fixture({ next: current, transform })
  const [item] = scan(publish(plain + gate + '\n')).candidates
  expect(item.evidence.join(' ')).toContain('channel: ' + transform)
  expect(item.views).toMatchObject([
    { status: 'verified', current: plain, next: plain + 'Preview\n' },
    { status: 'verified', current: plain, next: plain },
  ])
})

it('detects handwritten tags and fenced directives, excluding examples, comments and ordinary overlays', () => {
  const examples = '<!-- ' + gate + ' -->\n`' + gate + '`\n~~~md\n' + gate + '\n~~~'
  const ignored = fixture({ next: current, content: examples })
  expect(ignored.scan(ignored.publish())).toMatchObject({ scanned: 1, issues: [], candidates: [] })
  for (const content of [gate, '~~~js\n// current-channel-next-line\nold()\n~~~']) {
    const { scan, publish } = fixture({ next: current, content })
    const [item] = scan(publish(plain + content + '\n')).candidates
    expect(item.file).toBe(dir + 'note.md')
    expect(item.evidence.join(' ')).toContain(content === gate ? 'NextChannel' : 'current-channel-next-line')
    expect(item.views[0]).toMatchObject({ status: 'verified' })
    if (item.views[0].status === 'verified') expect(item.views[0].current).not.toBe(item.views[0].next)
  }
})

it.each(['next', 'retire-in-next'] as const)('uses an inherited whole-page %s gate', channel => {
  const { scan, publish } = fixture({ next: current, channel })
  const [item] = scan(publish()).candidates
  expect(item.evidence.join(' ')).toContain(toc)
  expect(item.views[0]).toMatchObject({ current: channel === 'next' ? '' : plain, next: channel === 'next' ? plain : '' })
})

it('keeps both target paths unverified when the receipt or either upstream source digest is missing', () => {
  const { receipt, publish, scan } = fixture()
  const upstream = receipt.inputs.milvus_docs
  const check = (dev: string) => expect(scan(dev).candidates[0].views).toMatchObject([
    { status: 'unverified', path: saas, reason: expect.any(String) }, { status: 'unverified', path: byoc },
  ])
  publish()
  check(publish(plain, { [record]: null }))
  upstream.files[0].next = null
  check(publish())
  upstream.files = []
  check(publish())
})

it('distinguishes a changed overlay or lock from incomplete local proof', () => {
  const { commit, receipt, publish, scan } = fixture()
  const dev = publish()
  const changed = commit({ [dir + 'note.md']: 'Edited' })
  expect(scan(dev, changed).candidates[0].views.map(v => v.status)).toEqual(['waiting-sync', 'waiting-sync'])
  receipt.inputs.milvus_docs.next = 'c'.repeat(40)
  expect(scan(publish()).candidates[0].views[0]).toMatchObject({ status: 'waiting-sync', path: saas })
  receipt.inputs.milvus_docs.next = 'b'.repeat(40)
  receipt.inputs.zdoc.files = receipt.inputs.zdoc.files.filter(f => f.path !== dir + 'page.yaml')
  expect(scan(publish()).candidates[0].views[0].status).toBe('unverified')
})

it('isolates missing, forged, malformed and misrouted BYOC evidence', () => {
  const { root, commit, receipt, publish, scan } = fixture()
  const check = (dev: string) => {
    const { views } = scan(dev).candidates[0]
    expect(views).toMatchObject([{ status: 'verified' }, { status: 'unverified', path: byoc }])
    expect(JSON.stringify(views)).not.toContain('secret')
  }
  check(publish(plain, { [byoc]: 'secret' }))
  check(commit({ [byoc]: null }))
  symlinkSync('secret', join(root, byoc))
  check(commit())
  commit({ [byoc]: null })
  for (const body of ['---\ntoken: shared-sample\n---\n<NextChannel action="include">secret',
    '---\ntoken: shared-sample\nchannel: next\n---\nsecret', '---\ntoken: shared-other\n---\nsecret']) {
    receipt.outputs[1].sha256 = sha256Hex(body)
    check(commit({ [record]: JSON.stringify(receipt), [byoc]: body }))
  }
  publish()
  receipt.outputs[1].path = 'content/en/byoc/secret.md'
  check(commit({ [record]: JSON.stringify(receipt) }))
  publish()
  receipt.outputs.push(receipt.outputs[1])
  check(commit({ [record]: JSON.stringify(receipt) }))
})

it('checks shared settings, missing overlay files, malformed source markers and changed TOC state', () => {
  const { scan, publish, commit } = fixture()
  const dev = publish()
  const status = (files: Record<string, string | null>) => scan(dev, commit(files)).candidates[0].views[0].status
  expect(status({ [toc]: 'pages: [{page: sample, channel: next}]' })).toBe('waiting-sync')
  expect(status({ [toc]: 'pages: [sample]', 'config/guides/en/Variables.json': '{"name": "new"}' })).toBe('waiting-sync')
  expect(status({ [dir + 'note.md']: '<NextChannel action="include">' })).toBe('unverified')
  expect(status({ [dir + 'note.md']: null })).toBe('unverified')
  expect(status({ [dir + 'note.md']: 'Note', 'shared-docs/guides/links.yaml': null })).toBe('unverified')
})

it('rejects inconsistent pinned evidence even when both versions have the same upstream commit', () => {
  const { receipt, publish, scan, commit } = fixture({ next: current, transform: 'next' })
  const sourceProof = receipt.inputs.milvus_docs.files[0]
  sourceProof.next = sha256Hex('wrong')
  expect(scan(publish()).candidates[0].views[0].status).toBe('unverified')
  sourceProof.next = sourceProof.current
  const dev = publish()
  const bad = scan(dev, commit({ [dir + 'lock.yaml']: 'not a lock' }))
  expect(bad.issues).toContainEqual({ file: dir + 'lock.yaml', reason: 'LOCK_INVALID' })
  expect(bad.candidates[0].views[0].status).toBe('unverified')
  const duplicateKey = '{"page":"sample",' + JSON.stringify(receipt).slice(1)
  expect(scan(commit({ [record]: duplicateKey })).candidates[0].views[0].status).toBe('unverified')
})

it('checks a permanent navigation record and each render target without trusting a valid-looking sibling', () => {
  const { receipt, publish, scan } = fixture()
  const nav = { record_id: 'rec1', table_id: 'table1', slug: 'sample', source_kind: 'shared-page',
    shared_page: { group: 'guides', page: 'sample' } }
  const fetch = receipt.inputs.fetch
  fetch.navigation = { navigationRecords: [nav], tableDigests: {} }
  fetch.render_targets = { schema_version: 1, targets: ['guides', 'guides-byoc'].map(manual => ({
    manual, path: 'tutorials/sample', extension: '.md', channel: 'current',
    navigation: { sidebar_label: 'Example', sidebar_position: 1 },
  })) }
  const statuses = () => scan(publish()).candidates[0].views.map(v => v.status)
  expect(statuses()).toEqual(['verified', 'verified'])
  fetch.render_targets.targets[1].path = 'tutorials/other'
  expect(statuses()).toEqual(['verified', 'unverified'])
  nav.shared_page.page = 'other'
  expect(statuses()).toEqual(['unverified', 'unverified'])
})

it('does not treat an old shared receipt retained by a fallback as a fresh comparison', () => {
  const { scan, publish, commit, receipt } = fixture()
  publish()
  const id = 'recSample12345'
  const outputs = receipt.outputs.map(({ path, sha256 }) => ({ path, sha256 }))
  const dev = commit({ 'generated/en/manifests/shared-pages/guides/_publication.json': JSON.stringify({
    schema_version: 1, active: { pages: [{ page: 'sample', record: id }] },
    fallbacks: [{ record: { record_id: id }, outputs }],
  }) })
  for (const view of scan(dev).candidates[0].views) {
    expect(view).toMatchObject({ status: 'unverified', reason: expect.stringContaining('回退') })
  }
})

it('discovers a product-specific whole-page gate even with identical locks', () => {
  const { scan, publish, commit } = fixture({ next: current })
  const scoped = { [toc]: 'pages: [{page: sample, targets: [saas], channel: next}, {page: sample, targets: [paas]}]' }
  const dev = publish()
  const mixed = commit(scoped)
  expect(scan(dev, mixed).candidates).toMatchObject([{ views: [
    { product: 'SaaS', status: 'waiting-sync' }, { product: 'BYOC', status: 'verified' },
  ] }])
  expect(scan(mixed, mixed).candidates).toMatchObject([{ views: [
    { product: 'SaaS', status: 'verified', current: '' }, { product: 'BYOC', status: 'verified', current: plain },
  ] }])
})

it.each(['lock', 'transform', 'handwritten', 'code'] as const)(
  'retains the last %s gate until the dev receipt catches up, even without a visible difference', kind => {
    const content = kind === 'handwritten' ? gate : kind === 'code' ? '~~~js\n// next-channel-next-line\npreview()\n~~~' : ''
    const { scan, publish, commit, receipt, files, master } = fixture({
      next: kind === 'lock' ? 'b'.repeat(40) : current, transform: kind === 'transform' ? 'current' : '', content,
    })
    const dev = publish()
    const file = dir + (kind === 'lock' ? 'lock.yaml' : kind === 'transform' ? 'page.yaml' : 'note.md')
    const updated = kind === 'lock' ? JSON.stringify({ schema_version: 1, current, next: current })
      : kind === 'transform' ? files[file].replace(',"channel":"current"', '') : 'Public'
    const pin = commit({ [file]: updated })
    for (const revision of [dev, pin]) {
      const { candidates } = scan(revision, pin)
      expect(candidates).toMatchObject([{ id: 'en/shared/sample', file, views: [
        { product: 'SaaS', status: 'waiting-sync', path: saas }, { product: 'BYOC', status: 'waiting-sync', path: byoc },
      ] }])
      expect(candidates[0].revision).toBe(revision === dev ? dev : master)
      expect(JSON.stringify(candidates)).not.toContain('preview()')
    }
    receipt.inputs.zdoc.commit = receipt.inputs.tools.zdoc = pin
    receipt.inputs.zdoc.files.find(entry => entry.path === file)!.sha256 = sha256Hex(updated)
    receipt.inputs.milvus_docs.next = current
    receipt.inputs.milvus_docs.files[0].next = receipt.inputs.milvus_docs.files[0].current
    expect(scan(publish(), pin)).toMatchObject({ candidates: [], issues: [] })
  },
)

it('retains a removed SaaS-only gate or route independently until the dev TOC catches up', () => {
  const { publish, scan, commit } = fixture({ next: current })
  const dev = publish(plain, {
    [toc]: 'pages: [{page: sample, targets: [saas], channel: next}, {page: sample, targets: [paas]}]',
  })
  for (const pages of ['[sample]', '[{page: sample, targets: [paas]}]']) {
    const pin = commit({ [toc]: 'pages: ' + pages })
    const { candidates } = scan(dev, pin)
    expect(candidates).toMatchObject([{ revision: dev, file: toc }])
    expect(candidates[0].evidence.join(' ')).toContain('SaaS · next')
    expect(candidates[0].views).toEqual(expect.arrayContaining([
      expect.objectContaining({ product: 'SaaS', status: 'waiting-sync', path: saas }),
      expect.objectContaining({ product: 'BYOC', status: 'verified', current: plain, next: plain }),
    ]))
    expect(scan(pin, pin).candidates).toEqual([])
  }
})

it('keeps an old whole-page gate visible when its page has been removed from master', () => {
  const { publish, scan, commit } = fixture({ channel: 'retire-in-next', next: current })
  const dev = publish()
  const pin = commit({ [toc]: 'pages: []', [dir + 'page.yaml']: null, [dir + 'lock.yaml']: null, [dir + 'note.md']: null })
  expect(scan(dev, pin).candidates).toMatchObject([{ revision: dev, file: toc, views: [
    { status: 'waiting-sync', path: saas }, { status: 'waiting-sync', path: byoc },
  ] }])
})

it('retains unequal upstream pins reported by dev when the local overlays are already equal', () => {
  const { publish, scan, receipt } = fixture({ next: current })
  receipt.inputs.milvus_docs.next = 'c'.repeat(40)
  const dev = publish()
  const [candidate] = scan(dev).candidates
  expect(candidate).toMatchObject({ revision: dev, file: record, views: [
    { status: 'waiting-sync', path: saas }, { status: 'waiting-sync', path: byoc },
  ] })
  receipt.inputs.milvus_docs.next = current
  expect(scan(publish()).candidates).toHaveLength(0)
})

it('looks up unmarked guides without adding them to the promotion inventory', async () => {
  const { root, master, publish, scan, commit, receipt } = fixture({ next: current })
  const dev = publish()
  expect(scan(dev).candidates).toHaveLength(0)
  const report = JSON.parse(await guideStatus(root, ['--master', master, '--dev', dev, '--target', 'en/shared/sample']))
  expect(report.pages).toMatchObject([{ source: 'present', products: [
    { manual: 'guides', generated: 'verified' }, { manual: 'guides-byoc', generated: 'verified' },
  ] }])
  const status = (pin: string, sha: string) =>
    scanSharedGuides(root, pin, sha, new Set(['sample'])).candidates[0].views.map(v => v.status)
  expect(status(master, dev)).toEqual(['verified', 'verified'])
  // A new page input is absent from a complete old receipt. A missing
  // original input instead means the evidence itself is incomplete.
  const edited = commit({ [dir + 'addition.md']: 'More detail' })
  expect(status(edited, dev)).toEqual(['waiting-sync', 'waiting-sync'])
  receipt.inputs.zdoc.files = receipt.inputs.zdoc.files.filter(f => f.path !== dir + 'note.md')
  expect(status(edited, commit({ [record]: JSON.stringify(receipt) }))).toEqual(['unverified', 'unverified'])
})

it('checks both shared pins against their own files even when the selected source matches the receipt', async () => {
  const { master, publish, commit, receipt, scan, query } = fixture({ next: current })
  const dev = publish()
  const later = commit({ [dir + 'addition.md']: 'New input' })
  const repin = (sha: string) => {
    receipt.inputs.zdoc.commit = receipt.inputs.tools.zdoc = sha
    return commit({ [record]: JSON.stringify(receipt) })
  }
  const broken = repin(later)
  for (const selected of [master, later]) {
    const validState = selected === master ? 'verified' : 'waiting-sync'
    const products = await query(selected, dev, broken)
    expect(products.map((p: { generated: string }) => p.generated)).toEqual([validState, validState])
    for (const product of products) expect(product.uat).toEqual({ status: 'unverified' })
    expect(await query(selected, broken, broken)).toMatchObject(['guides', 'guides-byoc'].map(manual => ({
      manual, generated: 'unverified', uat: { status: 'unverified' },
    })))
  }
  expect(scan(broken).candidates).toEqual([])
}, 20_000)

it('requires the recorded TOC to publish each claimed manual before reporting a match or drift', async () => {
  const { root, master, publish, commit, receipt, scan, query } = fixture({ next: current })
  publish()
  // A retained receipt can have a Markdown output for Cloud and MDX for BYOC.
  receipt.outputs[1].path = byoc + 'x'
  const dev = commit({ [byoc + 'x']: readFileSync(join(root, byoc), 'utf8'), [byoc]: null, [record]: JSON.stringify(receipt) })
  const saasOnly = commit({ [toc]: 'pages: [{page: sample, targets: [saas]}]' })
  receipt.inputs.zdoc.commit = receipt.inputs.tools.zdoc = saasOnly
  const broken = commit({ [toc]: 'pages: [sample]', [record]: JSON.stringify(receipt) })
  const later = commit({ [dir + 'addition.md']: 'New input' })

  const valid = { generated: 'verified', uat: { status: 'matches' } }
  expect(await query(master, dev)).toMatchObject([valid, valid])
  for (const output of [dev, broken]) {
    const products = await query(master, output, broken)
    expect(products).toMatchObject([valid, { manual: 'guides-byoc', generated: output === dev ? 'verified' : 'unverified' }])
    expect(products[1].uat).toEqual({ status: 'unverified' })
  }
  expect(await query(later, broken)).toMatchObject([
    { generated: 'waiting-sync', uat: { status: 'inputs-differ' } },
    { generated: 'unverified', uat: { status: 'unverified' } },
  ])
  expect(scan(broken).candidates).toEqual([])
}, 20_000)

it('rejects an output at a different path from the same manual at the receipt pin', () => {
  const { root, master, publish, commit, receipt, files } = fixture()
  publish()
  const config = dir + 'page.yaml'
  const page = JSON.parse(files[config])
  page.publish[1].path = 'tutorials/archive/sample'
  const moved = JSON.stringify(page)
  receipt.inputs.zdoc.commit = receipt.inputs.tools.zdoc = commit({ [config]: moved })
  receipt.inputs.zdoc.files.find(file => file.path === config)!.sha256 = sha256Hex(moved)
  const dev = commit({ [config]: files[config], [record]: JSON.stringify(receipt) })
  const [item] = scanSharedGuides(root, master, dev, new Set(['sample'])).candidates
  expect(item.views).toMatchObject([
    { product: 'SaaS', status: 'waiting-sync' }, { product: 'BYOC', status: 'unverified' },
  ])
})

it('rejects a mismatched shared overlay, lock or common config at the recorded commit', () => {
  const { root, master, publish, commit, receipt, files } = fixture()
  const dev = publish()
  const statuses = (sha: string) =>
    scanSharedGuides(root, master, sha, new Set(['sample'])).candidates[0].views.map(v => v.status)
  expect(statuses(dev)).toEqual(['verified', 'verified'])
  for (const [path, text] of [
    [dir + 'note.md', 'Changed'], [dir + 'lock.yaml', JSON.stringify({ schema_version: 1, current, next: current })],
    ['config/guides/en/Variables.json', '{"a":"b"}'],
  ]) {
    const pin = commit({ ...files, [path]: text })
    receipt.inputs.zdoc.commit = receipt.inputs.tools.zdoc = pin
    expect(statuses(commit({ [record]: JSON.stringify(receipt) }))).toEqual(['unverified', 'unverified'])
  }
}, 20_000)
