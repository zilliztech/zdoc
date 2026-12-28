// @vitest-environment node
import { expect, it } from 'vitest'
import { alpha, beta, pending, repository } from '../../features/testing/release-fixture.ts'
import { inventoryCommand } from '../inventory.ts'

const nav = (nodes: string) => ({
  'toc/en/guides/index.yaml': 'sections: [{group: Test, file: test.yaml}]',
  'toc/en/guides/test.yaml': 'pages: [' + nodes + ']',
})
const page = (id: string, body: string, both = false) => ({
  ['cloud-docs/guides/pages/' + id + '/source.md']: '# Demo\n\n' + body + '\n',
  ['cloud-docs/guides/pages/' + id + '/page.yaml']: 'schema_version: 1\npublish:\n  - {manual: guides, path: ' + id + '}\n' +
    (both ? '  - {manual: guides-byoc, path: ' + id + '}\n' : ''),
})
const plan = 'config/promotion/groups/demo.yaml'
const units = [
  'schema_version: 1', 'mode: standalone', 'id: demo', 'summary: Demo', 'bindings:',
  '  - {kind: toc-page, site: en, page: intro, key: one, owners: [alice]}',
  '  - {kind: toc-page, site: en, page: start, key: two, owners: [bob]}', 'units:',
  '  - {id: overview, bindings: [one]}', '  - {id: guide, bindings: [two]}',
].join('\n')
const select = (master: string, ...ids: string[]) => ['preview-guides', '--master', master, ...ids.flatMap(id => ['--unit', id])]

it('compares only the selected native switch across products, retaining the second feature on the same page', () => {
  const { root, commit, git } = repository()
  const master = commit({
    [alpha]: pending, [beta]: pending.replace('alpha', 'beta'),
    ...nav('demo'), ...page('demo', '<Feature id="alpha">Public step</Feature>\n\n<Feature id="beta">Other step</Feature>', true),
  })
  const state = () => [git(['status', '--porcelain']), git(['show-ref'])]
  const before = state()
  const args = select(master, 'alpha/switch/feature/alpha')
  const text = inventoryCommand(root, args)
  const report = JSON.parse(text)
  expect(report.issues).toEqual([])
  expect(report.changes).toHaveLength(2)
  expect(report.changes[0].diff.unifiedDiff).toContain('Public step')
  expect(text).not.toContain('Other step')
  expect(inventoryCommand(root, args)).toEqual(text)
  expect(state()).toEqual(before)
}, 20_000)

it('does not expand a selection to follow a hidden quickstart link', () => {
  const { root, commit } = repository()
  const master = commit({ ...nav('{page: intro, channel: next}, {page: start, channel: next}'),
    ...page('intro', '[Get started](/docs/start)'), ...page('start', 'Private target'), [plan]: units })
  const args = select(master, 'demo/unit/overview')
  const report = JSON.parse(inventoryCommand(root, args))
  expect(report.changes).toMatchObject([{ page: 'intro', manual: 'guides' }])
  expect(report.issues.some((row: { code: string }) => row.code === 'link')).toBe(true)
  const Markdown = inventoryCommand(root, [...args, '--format', 'markdown'])
  expect(Markdown).toContain('start')
  expect(Markdown).not.toContain('Private target')
  expect(JSON.parse(inventoryCommand(root, [...args, '--unit', 'demo/unit/guide'])).issues).toEqual([])
}, 20_000)

it('lists the full effects and owners of a shared switch when only one of its pages was requested', () => {
  const { root, commit } = repository()
  const linked = units.split('units:')[0] + 'units:\n  - {id: both, bindings: [one, two]}'
  const master = commit({ ...nav('{group: Demo, channel: next, pages: [intro, start]}'),
    ...page('intro', 'Hello'), ...page('start', 'Step'), [plan]: linked })
  const args = select(master, 'demo/unit/both')
  const report = JSON.parse(inventoryCommand(root, [...args, '--target', 'en/cloud/intro']))
  expect(report.issues).toContainEqual(expect.objectContaining({ code: 'extra', target: 'en/cloud/start' }))
  expect(report.changes.map((row: { page: string }) => row.page)).toEqual(['intro', 'start'])
  expect(report.selected[0]).toMatchObject({ id: 'demo/unit/both', owners: ['alice', 'bob'] })
  expect(JSON.parse(inventoryCommand(root, args)).issues).toEqual([])
}, 20_000)

it('reports unresolved dependencies and unknown selections, and rejects mutable inputs or write options', () => {
  const { root, commit } = repository()
  const master = commit({ ...nav('{page: intro, channel: next}, {page: start, channel: next}'),
    ...page('intro', 'Overview'), ...page('start', 'Step'),
    [plan]: units.replace('bindings: [two]', 'bindings: [two], depends_on: [overview]') })
  const args = select(master, 'demo/unit/guide', 'unknown')
  const report = JSON.parse(inventoryCommand(root, args))
  expect(report.issues.map((row: { code: string }) => row.code).sort()).toEqual(['dependency', 'unknown'])
  expect(report.changes).toMatchObject([{ page: 'start' }])
  expect(() => inventoryCommand(root, [...args, '--write'])).toThrow()
  expect(() => inventoryCommand(root, select('HEAD', 'demo/unit/guide'))).toThrow()
  expect(() => inventoryCommand(root, [...args, '--master', master])).toThrow()
})

it('explains the exact TOC mount, expands templates, and never promotes a deferred body block with its page', () => {
  const { root, commit } = repository()
  const group = units.split('  - {kind: toc-page, site: en, page: start')[0]
  const master = commit({ ...nav('{page: intro, targets: [saas], channel: next}, {page: intro, targets: [paas]}'),
    ...page('intro', 'Hello {{var.title}}\n\n<NextChannel action="include">Deferred</NextChannel>', true),
    'config/guides/en/Variables.json': '{"title":"Cloud"}', [plan]: group })
  const args = select(master, 'demo/switch/toc/en/cloud/intro')
  const report = JSON.parse(inventoryCommand(root, args))
  expect(report.changes).toMatchObject([{ page: 'intro', manual: 'guides', diff: {
    unifiedDiff: expect.stringContaining('Hello Cloud'),
  } }])
  expect(report.issues).toEqual([])
  expect(report.switches).toMatchObject([{ file: 'toc/en/guides/test.yaml', tocNode: '/pages/0', line: 1 }])
  const text = inventoryCommand(root, [...args, '--format', 'markdown'])
  expect(text).toContain('toc/en/guides/test.yaml')
  expect(text).not.toMatch(/Deferred|BYOC/)
}, 20_000)

it('keeps an unresolved upper gate in place without silently expanding a page selection', () => {
  const { root, commit } = repository()
  const master = commit({ ...nav('{group: Upper, channel: next, pages: [{page: intro, channel: next}, start]}'),
    ...page('intro', 'Hidden'), ...page('start', 'Other'),
    [plan]: units.split('  - {kind: toc-page, site: en, page: start')[0] })
  const report = JSON.parse(inventoryCommand(root, select(master, 'demo/switch/toc/en/cloud/intro')))
  expect(report.changes).toEqual([])
  expect(report.issues.map((row: { code: string }) => row.code)).toContain('dependency')
})
