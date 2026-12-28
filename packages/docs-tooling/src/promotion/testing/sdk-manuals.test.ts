// @vitest-environment node
import { expect, it, vi } from 'vitest'
import { buildManualRecord, manualRecordPath, type ManualRecordInput, type RecordChannel } from '../../shared-docs/core/records/manual-record.ts'
import { readFiles } from '../git.ts'
import { scanSdkManuals } from '../sdk-manuals.ts'

vi.mock('../git.ts', () => ({ readFiles: vi.fn() }))

const master = '1'.repeat(40)
const dev = '2'.repeat(40)
const current = 'a'.repeat(40)
const next = 'b'.repeat(40)
const repository = 'https://github.com/milvus-io/web-content'
const preview = '<NextChannel action="include">Preview</NextChannel>'
const fenced = '~~~js\n// current-channel-next-line\nold()\n// next-channel-start\nnew()\n// next-channel-end\n~~~'
const common = '# Sample\n'
const root = '/pinned'

interface Page {
  name: string
  body?: string
  cloud?: string
  channel?: RecordChannel
  front?: string
}

function fixture(pages: Page[], pin = next, config: object = {}, group = 'cpp') {
  const dir = 'shared-docs/' + group + '/'
  const path = 'generated/en/' + manualRecordPath(group)
  const base = group === 'node' ? 'content/en/reference/api/nodejs/nodejs/' : 'content/en/reference/api/cpp/cpp/'
  const files: Record<string, string> = {
    'source.yaml': JSON.stringify({ schema_version: 1, track: 'master', repository }),
    'Variables.json': '{}',
    'product-names.yaml': 'check: [localhost]',
  }
  const source = new Map<string, string>()
  const published = new Map<string, string>()
  const entries: ManualRecordInput['pages'][number][] = []
  const cloudPages: Record<string, object> = {}
  for (const { name, body = common, cloud, channel = 'current', front } of pages) {
    const logical = 'Api/' + name + '.md'
    const file = name + '.md'
    const id = 'Api-' + name
    if (cloud !== undefined) {
      files['content/' + file] = cloud
      cloudPages[logical] = { file, channel }
    }
    const fm = channel === 'current' ? '' : 'channel: ' + channel + '\nsidebar_custom_props:\n  channel: ' + channel + '\n'
    const mdx = '---\ntoken: shared-' + id + '\n' + (front ?? fm) + '---\n\n' + body
    published.set(base + 'Api/' + id + '.md', mdx)
    entries.push({
      logical, channel, output: { path: group + '/Api/' + id + '.md', mdx },
      source: cloud !== undefined ? { kind: 'cloud', file: 'content/' + file } : {
        kind: 'upstream', file: 'sdk/' + logical,
        commit: channel === 'current' ? null : channel === 'next' ? pin : current,
      },
    })
  }
  files['manual.yaml'] = JSON.stringify({
    schema_version: 1, source: { dir: 'sdk' }, publish: { manual: group }, cloud_pages: cloudPages, ...config,
  })
  for (const [name, text] of Object.entries(files)) source.set(dir + name, text)
  source.set(dir + 'lock.yaml', JSON.stringify({ schema_version: 1, current, next: pin }))
  const record = buildManualRecord({
    group, manual: group, tools: { zdoc: 'c'.repeat(40) }, images: [], pages: entries,
    upstream: { repository, dir: 'sdk', current, next: pin },
    config: { files: Object.entries(files).map(([path, text]) => ({ path, text })) },
  })
  published.set(path, JSON.stringify(record))
  const scan = () => scanAll(source, published).find(result => result.source === 'C++ SDK')!
  return { source, published, scan, record, path, dir, output: (name: string) => base + 'Api/Api-' + name + '.md' }
}

function scanAll(source: Map<string, string>, published: Map<string, string>) {
  vi.mocked(readFiles).mockImplementation((cwd, pin, paths, include = () => true) => {
    if (cwd !== root || (pin !== master && pin !== dev)) throw new Error('Unexpected input')
    const selected = new Map([...(pin === master ? source : published)].filter(([path]) =>
      paths.some(p => path === p || path.startsWith(p + (p.endsWith('/') ? '' : '/'))) && include(path)))
    if ([...selected.values()].includes('\0')) throw new Error('Expected a text file')
    return selected
  })
  return scanSdkManuals(root, master, dev)
}

it('compares actual upstream pages under one lock and keeps the cloud gates bundled with the manual', () => {
  const { scan, published, output } = fixture([
    { name: 'Stable' }, { name: 'Alter', body: common + preview },
    { name: 'Import', cloud: common, channel: 'next' }, { name: 'Normal', cloud: common },
  ])
  published.set('content/en/reference/api/cpp/cpp/cpp.md', preview)
  const result = scan()
  expect(result).toMatchObject({ scanned: 4, issues: [], candidates: [
    { id: 'en/sdk/cpp/Api/Alter.md', views: [{ status: 'verified', language: 'en', path: output('Alter'),
      current: common.trimEnd(), next: common + 'Preview' }] },
    { label: 'Api/Import.md', views: [{ status: 'verified', current: '', next: common }] },
    { label: 'Api/Stable.md', views: [{ status: 'verified', current: common, next: common }] },
  ] })
  for (const item of result.candidates) {
    expect(item.evidence.join(' ')).toContain('整本提升会联动 1 个云端整页通道')
    expect(item.evidence.join(' ')).toContain(current + ' → ' + next)
  }
  expect(scan()).toEqual(result)
})

it('finds next and retirement on both upstream and cloud pages and verifies the one-sided pin', () => {
  const { scan, published, record, path } = fixture([
    { name: 'Add', channel: 'next' }, { name: 'Drop', channel: 'retire-in-next' },
    { name: 'Local', cloud: common, channel: 'retire-in-next' },
  ])
  expect(scan().candidates.map(c => c.views[0])).toMatchObject([
    { current: '', next: common }, { current: common, next: '' }, { current: common, next: '' },
  ])
  record.pages[0].source = { kind: 'upstream', file: 'sdk/Api/Add.md', commit: current }
  published.set(path, JSON.stringify(record))
  expect(scan().candidates.map(c => c.views[0].status)).toEqual(['unverified', 'verified', 'verified'])
})

it('finds configured and generated markers with equal pins, including handwritten gates handled separately', () => {
  const { scan } = fixture([
    { name: 'Cloud', cloud: common + preview, body: common + preview },
    { name: 'Code', body: common + fenced }, { name: 'Gate', channel: 'next', cloud: common },
    { name: 'Old', channel: 'retire-in-next', cloud: common }, { name: 'Rule' },
  ], current, { transforms: { 'Api/Rule.md': [{ operation: 'remove', target: { block: 'demo' }, channel: 'current' }] } })
  const items = scan().candidates
  expect(items).toHaveLength(5)
  expect(items[0].file).toBe('shared-docs/cpp/content/Cloud.md')
  expect(items[0].evidence.join(' ')).toContain('单独处理')
  expect(items[1].evidence.join(' ')).toContain('next-channel-start')
  expect(items[1].views[0]).toMatchObject({ current: common + '~~~js\nold()\n~~~', next: common + '~~~js\nnew()\n~~~' })
  expect(items[2].views[0]).toMatchObject({ current: '', next: common })
  expect(items[3].views[0]).toMatchObject({ current: common, next: '' })
  expect(items[4].evidence.join(' ')).toContain('transforms[0] channel: current')
  expect(items[4].views[0]).toMatchObject({ current: common, next: common })
})

it('separates a verified zero from missing evidence and ignores literal markers, excluded metadata and orphaned content', () => {
  const body = common + '<!-- ' + preview + ' -->\n~~~md\n' + preview + '\npchannel: str\n~~~'
  const { scan, published, path, source, dir } = fixture([{ name: 'Stable', body }], current, {
    metadata: { 'Removed/Old.md': {} }, exclude: ['Removed/'],
  })
  source.set(dir + 'content/orphan.md', preview)
  expect(scan()).toMatchObject({ scanned: 1, candidates: [], issues: [] })
  published.delete(path)
  expect(scan().issues.length).toBeGreaterThan(0)
})

it('preserves each page with lost, malformed, duplicated or misdirected evidence without exposing unrelated text', () => {
  const { published, path, scan, output, record } = fixture([{ name: 'Bad' }, { name: 'Good' }])
  const check = () => {
    const result = scan()
    expect(result.candidates.map(c => c.views[0].status)).toEqual(['unverified', 'verified'])
    expect(JSON.stringify(result)).not.toContain('SECRET')
  }
  const text = published.get(output('Bad'))!
  published.delete(output('Bad'))
  check()
  published.set(output('Bad'), '\0')
  check()
  published.set(output('Bad'), 'SECRET')
  check()
  published.set(output('Bad'), text)
  for (const alter of [
    { pages: record.pages.slice(1) },
    { outputs: record.outputs.slice(1) },
    { outputs: [...record.outputs, record.outputs[0]] },
    { pages: [...record.pages, record.pages[0]] },
    { pages: [{ ...record.pages[0], output: { path: '../SECRET.md', sha256: record.outputs[0].sha256 } }, record.pages[1]] },
  ]) {
    published.set(path, JSON.stringify({ ...record, ...alter }))
    check()
  }
})

it.each([
  { body: '' }, { body: common + '<NextChannel action="include">SECRET' },
  { body: common + '~~~\n# next-channel-start\nSECRET\n~~~' }, { front: 'channel: next\n' },
  { front: 'sidebar_custom_props:\n  channel: retire-in-next\n' }, { front: 'token: duplicate\n' },
])('does not trust malformed published text even if the digest matches (%#)', bad => {
  const result = fixture([{ name: 'Bad', ...bad }]).scan()
  expect(result.candidates[0].views[0].status).toBe('unverified')
  expect(JSON.stringify(result)).not.toContain('SECRET')
})

it('preserves configured cloud gates when the receipt is missing, invalid, incomplete or stale', () => {
  const { scan, source, published, dir, record, path } = fixture([{ name: 'Local', cloud: common, channel: 'next' }])
  const status = () => scan().candidates[0].views[0].status
  published.delete(path)
  expect(status()).toBe('unverified')
  for (const invalid of ['{', '{"kind":"one","kind":"two"}', JSON.stringify({ ...record, group: 'java' }),
    JSON.stringify({ ...record, pages: [] })]) {
    published.set(path, invalid)
    expect(status()).toBe('unverified')
  }
  published.set(path, JSON.stringify(record))
  source.set(dir + 'content/Local.md', common + preview)
  expect(status()).toBe('unverified')
  source.set(dir + 'content/Local.md', common + 'Edited')
  expect(status()).toBe('waiting-sync')
  source.delete(dir + 'content/Local.md')
  expect(status()).toBe('unverified')
})

it('reports damaged page evidence ahead of a stale lock without downgrading intact siblings', () => {
  const { source, dir, scan, output, published, record, path } = fixture([
    { name: 'AlterCollectionProperties', body: common + preview },
    { name: 'BrokenTag', body: common + '<NextChannel action="include">SECRET' },
    { name: 'Channel', front: 'channel: next\n' },
    { name: 'Corrupt' }, { name: 'Duplicate' }, { name: 'MissingRow' },
    { name: 'Valid', body: common + preview }, { name: 'ValidNext', channel: 'next' },
  ])
  source.set(dir + 'lock.yaml', JSON.stringify({ schema_version: 1, current: next, next }))
  published.delete(output('AlterCollectionProperties'))
  published.set(output('Corrupt'), 'SECRET')
  record.outputs.push(record.outputs.find(item => item.path.endsWith('-Duplicate.md'))!)
  record.pages = record.pages.filter(item => item.logical !== 'Api/MissingRow.md')
  published.set(path, JSON.stringify(record))

  const result = scan()
  const views = new Map(result.candidates.map(item => [item.label, item.views[0]]))
  expect(result.issues).toMatchObject([{ file: path, reason: expect.stringContaining('尚未同步') }])
  for (const name of ['AlterCollectionProperties', 'MissingRow']) {
    expect(views.get('Api/' + name + '.md')).toMatchObject({
      status: 'unverified', path: output(name), reason: expect.stringContaining('缺少'),
    })
  }
  for (const name of ['BrokenTag', 'Channel', 'Corrupt', 'Duplicate']) {
    expect(views.get('Api/' + name + '.md')).toMatchObject({ status: 'unverified', path: output(name) })
  }
  for (const name of ['Valid', 'ValidNext']) expect(views.get('Api/' + name + '.md')?.status).toBe('waiting-sync')
  expect(JSON.stringify(result)).not.toContain('SECRET')
})

it('checks individual input claims even when the upstream lock is stale', () => {
  const { source, dir, published, record, path, scan } = fixture([
    { name: 'Cloud', cloud: common }, { name: 'Other' }, { name: 'Transformed' },
  ], next, { transforms: { 'Api/Transformed.md': [
    { operation: 'replace', target: { block: 'demo' }, content: { file: 'Cloud.md' } },
  ] } })
  source.set(dir + 'lock.yaml', JSON.stringify({ schema_version: 1, current: next, next }))
  record.inputs.config.files = record.inputs.config.files.filter(file => file.path !== 'content/Cloud.md')
  published.set(path, JSON.stringify(record))
  expect(scan().candidates.map(item => item.views[0].status)).toEqual(['unverified', 'waiting-sync', 'unverified'])
})

it('keeps a previous gate visible after a lock change and isolates broken manuals from a valid Node.js publication', () => {
  const cpp = fixture([{ name: 'Before', body: common + preview }])
  cpp.source.set(cpp.dir + 'lock.yaml', JSON.stringify({ schema_version: 1, current: next, next }))
  expect(cpp.scan().candidates[0].views[0].status).toBe('waiting-sync')
  cpp.source.set(cpp.dir + 'manual.yaml', 'invalid: [')
  const node = fixture([{ name: 'After', body: common + preview }], current, {}, 'node')
  const results = scanAll(new Map([...cpp.source, ...node.source]), new Map([...cpp.published, ...node.published]))
  expect(results.map(r => r.source)).toEqual(['C++ SDK', 'Go SDK', 'Java SDK', 'Node.js SDK', 'Python SDK', 'Rust SDK'])
  expect(results.filter(r => r.issues.length)).toHaveLength(5)
  expect(results[3].candidates[0].views[0]).toMatchObject({ status: 'verified', path: node.output('After') })
})

it('retains an old cloud page as waiting for sync when its manual registration disappears', () => {
  const { source, dir, scan, published, output } = fixture([{ name: 'Local', cloud: common, channel: 'next' }], current)
  source.set(dir + 'manual.yaml', JSON.stringify({ schema_version: 1, source: { dir: 'sdk' }, publish: { manual: 'cpp' } }))
  const [item] = scan().candidates
  expect(item.views[0].status).toBe('waiting-sync')
  expect(item.file).toBe(dir + 'manual.yaml')
  expect(item.evidence.join(' ')).toContain('上次回执为云端页面')
  published.delete(output('Local'))
  expect(scan().candidates[0].views[0].status).toBe('unverified')
})

it('finds channel directives in a line transform and does not claim an unchanged view with no matching receipt digest', () => {
  const { scan, path, record, published } = fixture([{ name: 'Code', body: common + fenced }], current, {
    transforms: { 'Api/Code.md': [{ operation: 'replace', target: { block: 'demo', language: 'js', lines: 'old()' },
      content: { lines: '// next-channel-next-line\nnew()' } }] },
  })
  expect(scan().candidates[0].evidence.join(' ')).toContain('transforms[0] · next-channel-next-line')
  record.inputs.config.files = record.inputs.config.files.filter(file => file.path !== 'manual.yaml')
  published.set(path, JSON.stringify(record))
  expect(scan().candidates[0].views[0].status).toBe('unverified')
})
