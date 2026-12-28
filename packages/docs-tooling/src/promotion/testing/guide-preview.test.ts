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

const native = 'alpha/switch/feature/alpha'
const one = units.split('  - {kind: toc-page, site: en, page: start')[0]

it('accounts for shared pages affected by a Cloud feature even though it cannot preview their body', () => {
  const { root, commit } = repository()
  const master = commit({ [alpha]: pending, ...nav('intro, {page: shared, feature: alpha}'),
    ...page('intro', '<Feature id="alpha">A</Feature>'),
    'shared-docs/guides/pages/shared/page.yaml': 'publish: [{manual: guides, path: tutorials/shared}]' })
  const report = JSON.parse(inventoryCommand(root, [...select(master, native), '--target', 'en/cloud/intro']))
  expect(report.issues).toContainEqual(expect.objectContaining({ code: 'extra', target: 'en/shared/shared', manual: 'guides' }))
})

it('detects a shortcut newly exposed by a parent, even with a current child override', () => {
  const { root, commit } = repository()
  const master = commit({ ...nav('{group: Team, channel: next, pages: [intro, ' +
    '{link: start, label: Start, targets: [saas], channel: current}]}, {page: start, channel: next}'),
    ...page('intro', 'Intro'), ...page('start', 'Hidden'), [plan]: one })
  const report = JSON.parse(inventoryCommand(root, select(master, 'demo/switch/toc/en/cloud/intro')))
  expect(report.issues).toContainEqual(expect.objectContaining({ code: 'link', target: '/docs/start' }))
})

it('checks existing sidebar shortcuts into changed anchors', () => {
  const { root, commit } = repository()
  const master = commit({ [alpha]: pending, ...nav('intro, {link: "intro#step", label: Start, targets: [saas]}'),
    ...page('intro', '<Feature id="alpha" action="remove">\n\n## Step\n\n</Feature>') })
  const report = JSON.parse(inventoryCommand(root, select(master, native)))
  expect(report.issues).toContainEqual(expect.objectContaining({ code: 'link', target: '/docs/intro#step' }))
})

it('requires the native stage for native dependencies, not only a grouped page with that id', () => {
  const { root, commit } = repository()
  const master = commit({ [alpha]: pending, [beta]: pending.replace('alpha', 'beta') + 'depends_on: [alpha]\n',
    ...nav('start, {page: intro, channel: next}'), ...page('intro', 'Guide'),
    ...page('start', '<Feature id="beta">B</Feature>'),
    'config/promotion/groups/alpha.yaml': one.replace('standalone', 'extend').replace('demo', 'alpha').replace('summary: Demo\n', '') })
  const report = JSON.parse(inventoryCommand(root, select(master, 'alpha/switch/toc/en/cloud/intro', 'beta/switch/feature/beta')))
  expect(report.issues).toContainEqual(expect.objectContaining({ code: 'dependency', target: 'feature/alpha' }))
})

it('does not let one visible product hide an unresolved route gate in another', () => {
  const { root, commit } = repository()
  const master = commit({ [alpha]: pending, ...nav('{page: intro, targets: [saas], channel: next}, {page: intro, targets: [paas]}'),
    ...page('intro', '<Feature id="alpha">A</Feature>', true) })
  const report = JSON.parse(inventoryCommand(root, select(master, native)))
  expect(report.changes).toMatchObject([{ manual: 'guides-byoc' }])
  expect(report.issues).toContainEqual(expect.objectContaining({ code: 'dependency', target: 'en/cloud/intro', manual: 'guides' }))
})

it('compares retired pages with the hidden state and checks incoming links to them', () => {
  const { root, commit } = repository()
  const master = commit({ [alpha]: pending, ...nav('intro, {page: old, retired_by: alpha}'),
    ...page('intro', '[old](./old)'), ...page('old', 'Former text') })
  const report = JSON.parse(inventoryCommand(root, select(master, native)))
  expect(report.changes).toMatchObject([{ page: 'old', current: true, projected: false }])
  expect(report.issues).toMatchObject([{ code: 'link', page: 'intro', target: '/docs/old' }])
})

it('labels truncated Markdown diffs', () => {
  const { root, commit } = repository()
  const master = commit({ [alpha]: pending, ...nav('intro'),
    ...page('intro', '<Feature id="alpha">\n\n' + 'line\n'.repeat(202) + 'LAST\n\n</Feature>') })
  expect(inventoryCommand(root, [...select(master, native), '--format', 'markdown'])).toMatch(/已省略后续 \d+ 行/)
})

it('checks guide and navigation links into a retired shared route without projecting its body', () => {
  const { root, commit } = repository()
  const master = commit({ [alpha]: pending, ...nav('intro, {page: old, retired_by: alpha}, ' +
    '{link: /docs/old, label: Old, targets: [saas]}'),
    ...page('intro', '[old](./old)\n\n<Feature id="alpha">Update</Feature>'),
    'shared-docs/guides/pages/old/page.yaml': 'publish: [{manual: guides, path: tutorials/old}]' })
  const report = JSON.parse(inventoryCommand(root, select(master, native)))
  expect(report.changes).toMatchObject([{ page: 'intro' }])
  expect(report.issues).toContainEqual(expect.objectContaining({ code: 'extra', target: 'en/shared/old' }))
  expect(report.issues.filter((issue: { code: string }) => issue.code === 'link')).toHaveLength(2)
  expect(report.issues).toContainEqual(expect.objectContaining({ code: 'link', page: 'intro', target: '/docs/old' }))
})

it('distinguishes a reachable route from a still-hidden parent category for each product', () => {
  const { root, commit } = repository()
  const master = commit({ [alpha]: pending,
    ...nav('{group: Pending, channel: next, targets: [saas], pages: [{page: intro, feature: alpha}]}, ' +
      '{page: intro, feature: alpha, targets: [paas]}'), ...page('intro', 'Guide', true) })
  const report = JSON.parse(inventoryCommand(root, select(master, native)))
  expect(report.changes).toHaveLength(2)
  expect(report.issues).toMatchObject([{ code: 'dependency', target: 'en/cloud/intro', manual: 'guides' }])
})

it.each(['intro#first%2Dstep', '/docs/intro?tab=en#first-step', '/docs/intro/#first-step'])(
  'resolves a shortcut using its effective route and decoded fragment %s', link => {
    const { root, commit } = repository()
    const master = commit({ [alpha]: pending, ...nav('intro, {link: "' + link + '", label: Start, targets: [saas]}'),
      ...page('intro', '<Feature id="alpha" action="remove">\n\n## First Step\n\n</Feature>') })
    const report = JSON.parse(inventoryCommand(root, select(master, native)))
    expect(report.issues).toContainEqual(expect.objectContaining({ code: 'link', target: '/docs/intro#first-step' }))
  })

it('does not count product-filtered whitespace as a reader-visible change on BYOC', () => {
  const { root, commit } = repository()
  const master = commit({ [alpha]: pending, ...nav('intro'), ...page('intro', [
    'Existing', '', '<Feature id="alpha">', '', '<include target="saas">', '',
    'StructArray tip', '', '</include>', '', '</Feature>', '', 'Other content',
  ].join('\n'), true) })
  const report = JSON.parse(inventoryCommand(root, select(master, native)))
  expect(report.changes).toMatchObject([{ page: 'intro', manual: 'guides' }])
  expect(report.issues).toEqual([])
})
