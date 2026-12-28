// @vitest-environment node
import { symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { sha256Hex } from '../../cloud-docs/core/types.ts'
import { alpha, beta, pending, released, repository } from '../../features/testing/release-fixture.ts'
import { scanGuides } from '../sources.ts'

const toc = 'toc/en/guides/access.yaml'
const path = (page: string, name = 'source.md') => `cloud-docs/guides/pages/${page}/${name}`
const navigation = (pages: string) => ({
  'toc/en/guides/index.yaml': 'sections: [{group: Access, file: access.yaml}]',
  [toc]: 'pages:\n' + pages,
})
const page = (id: string, body = '', both = false) => ({
  [path(id)]: '# Same title\n\n' + body,
  [path(id, 'page.yaml')]: 'schema_version: 1\npublish:\n  - {manual: guides, path: tutorials/' + id + '}\n' +
    (both ? '  - {manual: guides-byoc, path: other/' + id + '}\n' : ''),
})
const block = (id: string) => '<Feature id="' + id + '">Private preview</Feature>'

it('scans one fixed commit, keeping every pending body binding and the full receipt feature lists', () => {
  const { root, commit, git } = repository()
  const source = ['---', 'title: Sample', '---', '', block('live'), '', block('alpha'), '', block('beta')].join('\n')
  const master = commit({
    [alpha]: pending, [beta]: pending.replace('alpha', 'beta'),
    'releases/features/live.yaml': released.replace('alpha', 'live'),
    ...navigation('  - first\n  - second\n  - public'),
    ...page('first', '', true), [path('first')]: source,
    ...page('second', block('alpha')), ...page('public', block('live')),
  })
  commit({ [alpha]: released, [toc]: 'pages: []' })
  writeFileSync(join(root, path('first')), 'work in progress')
  writeFileSync(join(root, path('first', 'page.yaml')), 'invalid')
  const before = git(['status', '--porcelain'])
  const result = scanGuides(root, master)
  expect(result.issues).toEqual([])
  expect(result.pagesScanned).toBe(3)
  expect(result.sources.map(item => item.page)).toEqual(['first', 'second'])
  expect(result.sources[0]).toEqual({
    page: 'first', file: path('first'), sourceSha256: sha256Hex(source), channel: null,
    publish: [{ manual: 'guides', path: 'tutorials/first' }, { manual: 'guides-byoc', path: 'other/first' }],
    activeFeatures: { current: ['live'], next: ['live', 'alpha', 'beta'] },
    bindings: [
      { kind: 'feature', file: path('first'), line: 7, feature: 'alpha' },
      { kind: 'feature', file: path('first'), line: 9, feature: 'beta' },
    ],
  })
  expect(result.sources[1].bindings).toEqual([{ kind: 'feature', file: path('second'), line: 3, feature: 'alpha' }])
  expect(JSON.stringify(result)).not.toContain('Private preview')
  expect(scanGuides(root, master)).toEqual(result)
  expect(git(['status', '--porcelain'])).toBe(before)
})

it('uses the effective channel of visible mounts, including group indexes, overrides and retirement', () => {
  const { root, commit } = repository()
  const master = commit({
    [alpha]: pending, [beta]: released.replace('alpha', 'beta'),
    ...navigation(`  - {page: added, feature: alpha}
  - {page: old, retired_by: alpha}
  - {page: live, feature: beta}
  - {page: gone, retired_by: beta}
  - {page: hidden, status: hidden, channel: next}
  - {page: moved, channel: retire-in-next, nav_only: true}
  - group: Access
    channel: next
    index: landing
    pages: [child, {page: stable, channel: current}]
  - {page: shared, channel: next}
  - {label: Sample, link: https://example.org, channel: next}`),
    ...page('added', '', true), ...page('old'), ...page('live'), ...page('gone'), ...page('hidden'),
    ...page('moved'), ...page('landing'), ...page('child'), ...page('stable'),
    'shared-docs/guides/pages/shared/page.yaml': 'publish: [{manual: guides, path: tutorials/shared}]',
  })
  const result = scanGuides(root, master)
  expect(result.issues).toEqual([])
  expect(result.pagesScanned).toBe(9)
  expect(result.sources.map(({ page, channel, bindings }) => ({ page, channel, bindings }))).toEqual([
    { page: 'added', channel: 'next', bindings: [{ kind: 'feature', file: toc, feature: 'alpha', line: 2 }] },
    { page: 'child', channel: 'next', bindings: [{ kind: 'channel', file: toc, line: 8, tocNode: '/pages/6' }] },
    { page: 'landing', channel: 'next', bindings: [{ kind: 'channel', file: toc, line: 8, tocNode: '/pages/6' }] },
    { page: 'old', channel: 'retire-in-next', bindings: [{ kind: 'retired_by', file: toc, feature: 'alpha', line: 3 }] },
  ])
  expect(result.sources[0].activeFeatures).toEqual({ current: [], next: [] })
  expect(result.sources[0].publish).toHaveLength(2)
})

it('locates valid legacy gates and code directives while ignoring examples, comments and strings', () => {
  const { root, commit } = repository()
  const tag = '<NextChannel action="exclude">Old</NextChannel>'
  const examples = ['<!-- ' + block('missing') + ' -->', '`' + tag + '`', '~~~js', tag,
    'const example = "next-channel-next-line"', '~~~'].join('\n')
  const result = scanGuides(root, commit({
    ...navigation('  - legacy\n  - examples'), ...page('examples', examples),
    ...page('legacy', tag + '\n\n> ~~~js\n> // current-channel-next-line\n> old()\n> ~~~'),
  }))
  expect(result.issues).toEqual([])
  expect(result.sources).toMatchObject([{ page: 'legacy', channel: null, bindings: [
    { kind: 'NextChannel', file: path('legacy'), line: 3 },
    { kind: 'code-directive', file: path('legacy'), line: 6 },
  ] }])
})

it('preserves successor evidence and repeated references without duplicating the publication target', () => {
  const { root, commit } = repository()
  const result = scanGuides(root, commit({
    ...navigation('  - sample'), [alpha]: released, [beta]: pending.replace('alpha', 'beta') + 'depends_on: [alpha]\n',
    ...page('sample', '<Feature id="alpha">\n<Current>Old</Current>\n<Next>Live</Next>\n' +
      '<Next id="beta">Future</Next>\n</Feature>\n\n' + block('beta')),
  }))
  expect(result.issues).toEqual([])
  expect(result.sources).toMatchObject([{
    page: 'sample', activeFeatures: { current: ['alpha'], next: ['alpha', 'beta'] },
    bindings: [{ feature: 'beta', line: 6 }, { feature: 'beta', line: 9 }],
  }])
})

it('isolates invalid bodies, missing files, unknown features and broken mounts from valid siblings', () => {
  const { root, commit } = repository()
  const master = commit({
    ...navigation(`  - {page: good, channel: next}
  - {page: absent, channel: next}
  - {page: unbound, feature: missing}
  - unknown
  - invalid
  - broken
  - incomplete`),
    ...page('good'), ...page('unbound'), ...page('unknown', block('missing')),
    ...page('invalid', '<Feature id="/private/secret">private body</Feature>'),
    ...page('broken'), [path('broken', 'page.yaml')]: 'schema_version: 1\npublish: /private/secret',
    [path('incomplete', 'page.yaml')]: page('incomplete')[path('incomplete', 'page.yaml')],
  })
  const result = scanGuides(root, master)
  expect(result.sources).toMatchObject([{ page: 'good', channel: 'next' }])
  expect(result.issues).toEqual(expect.arrayContaining([
    { file: toc, reason: expect.stringContaining('absent') },
    { file: toc, reason: expect.stringContaining('FEATURE_UNKNOWN_ID') },
    { file: path('unknown'), reason: expect.stringContaining('FEATURE_UNKNOWN_ID') },
    { file: path('invalid'), reason: expect.stringContaining('FEATURE_TAG_INVALID') },
    { file: path('broken', 'page.yaml'), reason: expect.any(String) },
    { file: path('incomplete'), reason: expect.any(String) },
  ]))
  expect(JSON.stringify(result)).not.toMatch(/private|secret/)
  expect(JSON.stringify(result)).not.toContain(root)
})

it('reports conflicting whole-page bindings, invalid channel syntax and non-regular sources separately', () => {
  const { root, commit } = repository()
  commit({
    [alpha]: pending,
    ...navigation(`  - {page: conflict, targets: [saas], feature: alpha}
  - {page: conflict, targets: [paas], channel: next}
  - invalid
  - link
  - {page: valid, channel: retire-in-next}`),
    ...page('conflict', '', true), ...page('invalid', '<NextChannel>invalid'),
    ...page('valid'), [path('link', 'page.yaml')]: page('link')[path('link', 'page.yaml')],
  })
  symlinkSync('page.yaml', join(root, path('link')))
  const result = scanGuides(root, commit())
  expect(result.sources).toMatchObject([{ page: 'valid', channel: 'retire-in-next' }])
  expect(result.issues).toEqual(expect.arrayContaining([
    { file: expect.any(String), reason: expect.stringContaining('TOC_CHANNEL_AMBIGUOUS') },
    { file: path('invalid'), reason: expect.stringContaining('CHANNEL_TAG_INVALID') },
    { file: path('link'), reason: expect.any(String) },
  ]))
})

it('rejects mutable or unavailable revisions without leaking Git command errors', () => {
  const { root, commit, git } = repository()
  commit({ ...navigation('  - sample'), ...page('sample') })
  for (const input of ['HEAD', 'f'.repeat(40), git(['rev-parse', 'HEAD^{tree}'])]) {
    expect(() => scanGuides(root, input)).toThrow(/^Expected an exact .*commit$/)
  }
})

it('keeps valid nested siblings when a gate or individual source is malformed', () => {
  const { root, commit } = repository()
  const result = scanGuides(root, commit({
    ...navigation(`  - group: Parent
    pages:
      - {page: valid, channel: next}
      - {page: wrong, channel: /private/secret}
      - {page: empty, channel: next}
      - {page: mixed, channel: retire-in-next}`),
    ...page('valid'), ...page('wrong'), ...page('empty'), [path('empty')]: '  ',
    ...page('mixed', '<NextChannel action="include">Preview</NextChannel>'),
  }))
  expect(result.sources).toMatchObject([{ page: 'valid', bindings: [{ file: toc, line: 4 }] }])
  expect(result.issues).toEqual(expect.arrayContaining([
    { file: toc, reason: expect.stringContaining('TOC_SCHEMA_INVALID') },
    { file: path('empty'), reason: expect.any(String) },
    { file: toc, reason: expect.stringContaining('RETIRE_IN_NEXT_WITH_NEXT_CHANNEL') },
  ]))
  expect(JSON.stringify(result)).not.toMatch(/private|secret/)
})

it('does not let an unrelated file or invalid directory erase other targets or leak arbitrary names', () => {
  const { root, commit } = repository()
  const result = scanGuides(root, commit({
    ...navigation('  - {page: valid, channel: next}'), ...page('valid'),
    [path('Sensitive-Name')]: 'Not a page', [path('valid', 'secret.tmp')]: 'Not a source',
  }))
  expect(result.sources).toMatchObject([{ page: 'valid' }])
  expect(result.issues).toHaveLength(2)
  expect(JSON.stringify(result)).not.toMatch(/Sensitive|secret/)
})

it('restricts publish targets to active compiled mounts for whole-page and body gates', () => {
  const { root, commit } = repository()
  const result = scanGuides(root, commit({
    [alpha]: pending,
    ...navigation(`  - {page: preview, targets: [saas], channel: next}
  - {page: preview, targets: [paas], status: hidden}
  - {group: BYOC, targets: [paas], pages: [body]}`),
    ...page('preview', '', true), ...page('body', block('alpha'), true),
  }))
  expect(result.issues).toEqual([])
  expect(result.sources.map(({ page, channel, publish }) => ({ page, channel, publish }))).toEqual([
    { page: 'body', channel: null, publish: [{ manual: 'guides-byoc', path: 'other/body' }] },
    { page: 'preview', channel: 'next', publish: [{ manual: 'guides', path: 'tutorials/preview' }] },
  ])
})

it('retains product-specific page gates when the shared receipt channel is current', () => {
  const { root, commit } = repository()
  const result = scanGuides(root, commit({
    ...navigation(`  - {page: added, targets: [saas], channel: next}
  - {page: added, targets: [paas], channel: current}
  - {page: swapped, targets: [paas], channel: retire-in-next}
  - {page: swapped, targets: [saas], channel: next}`),
    ...page('added', '', true), ...page('swapped', '', true),
  }))
  expect(result.issues).toEqual([])
  expect(result.sources.map(({ page, channel, publish, bindings }) => ({ page, channel, publish, bindings }))).toEqual([
    {
      page: 'added', channel: null, bindings: [{ kind: 'channel', file: toc, line: 2, tocNode: '/pages/0' }],
      publish: [{ manual: 'guides', path: 'tutorials/added', routeChannel: 'next' },
        { manual: 'guides-byoc', path: 'other/added' }],
    },
    {
      page: 'swapped', channel: null,
      bindings: [{ kind: 'channel', file: toc, line: 4, tocNode: '/pages/2' }, { kind: 'channel', file: toc, line: 5, tocNode: '/pages/3' }],
      publish: [{ manual: 'guides', path: 'tutorials/swapped', routeChannel: 'next' },
        { manual: 'guides-byoc', path: 'other/swapped', routeChannel: 'retire-in-next' }],
    },
  ])
})

it('distinguishes gated routes from navigation-only retirements, paired moves and shortcuts', () => {
  const { root, commit } = repository()
  const result = scanGuides(root, commit({
    ...navigation(`  - {page: retiring, targets: [saas], channel: retire-in-next}
  - {page: retiring, targets: [paas], channel: retire-in-next, nav_only: true}
  - {page: moved, channel: retire-in-next}
  - {page: moved, channel: next}
  - {page: linked, channel: retire-in-next}
  - {label: Moved, link: linked, targets: [saas], channel: next}
  - {group: Hosted, targets: [saas], channel: next, pages: [mixed]}
  - {group: Self, targets: [paas], channel: retire-in-next, pages: [mixed]}
  - {page: mixed, targets: [paas], channel: next}`),
    ...page('retiring', '', true), ...page('moved'), ...page('linked'), ...page('mixed', '', true),
  }))
  expect(result.issues).toEqual([])
  expect(result.sources.map(({ page, channel, publish, bindings }) => ({ page, channel, publish, bindings }))).toEqual([
    {
      page: 'mixed', channel: null, bindings: [{ kind: 'channel', file: toc, line: 8, tocNode: '/pages/6' }],
      publish: [{ manual: 'guides', path: 'tutorials/mixed', routeChannel: 'next' },
        { manual: 'guides-byoc', path: 'other/mixed' }],
    },
    {
      page: 'retiring', channel: 'retire-in-next', bindings: [{ kind: 'channel', file: toc, line: 2, tocNode: '/pages/0' }],
      publish: [{ manual: 'guides', path: 'tutorials/retiring' },
        { manual: 'guides-byoc', path: 'other/retiring', routeChannel: null }],
    },
  ])
})

it('optionally looks up requested active ungated pages without inventing bindings or reviving hidden pages', () => {
  const { root, commit } = repository()
  const master = commit({
    [alpha]: released,
    ...navigation(`  - {page: plain, targets: [paas]}
  - {page: preview, channel: next}
  - {page: hidden, status: hidden}
  - other`),
    ...page('plain', block('alpha'), true), ...page('preview'), ...page('hidden'), ...page('other'), ...page('orphan'),
  })
  const normal = scanGuides(root, master)
  expect(normal.sources.map(item => item.page)).toEqual(['preview'])
  const result = scanGuides(root, master, new Set(['plain', 'preview', 'hidden', 'missing', 'orphan']))
  expect(result.issues).toEqual([])
  expect(result.pagesScanned).toBe(normal.pagesScanned)
  expect(result.sources.map(item => item.page)).toEqual(['plain', 'preview'])
  expect(result.sources[0]).toMatchObject({
    channel: null, bindings: [], activeFeatures: { current: ['alpha'], next: ['alpha'] },
    publish: [{ manual: 'guides-byoc', path: 'other/plain' }],
  })
  expect(result.sources[1]).toEqual(normal.sources[0])
})

it('keeps a BYOC preview separate from a SaaS-only release sidebar move', () => {
  const { root, commit } = repository()
  const result = scanGuides(root, commit({
    ...navigation('  - {page: release, targets: [paas], channel: next}'),
    'toc/en/guides/index.yaml': 'sections: [{group: Access, file: access.yaml}]\nextra_sidebars: {releasesSidebar: releases.yaml}',
    'toc/en/guides/releases.yaml': 'pages: [{page: release, channel: retire-in-next, nav_only: true}]',
    ...page('release', '', true),
  }))
  expect(result.issues).toEqual([])
  expect(result.sources).toMatchObject([{
    page: 'release', channel: null, bindings: [{ kind: 'channel', file: toc, line: 2, tocNode: '/pages/0' }],
    publish: [{ manual: 'guides' }, { manual: 'guides-byoc', routeChannel: 'next' }],
  }])
})

it('keeps independent gates on a single YAML line distinct from an inherited group gate', () => {
  const { root, commit } = repository()
  const result = scanGuides(root, commit({
    ...navigation('  [{page: one, channel: next}, {page: two, channel: next}, {group: Group, channel: next, pages: [three, four]}]'),
    ...page('one'), ...page('two'), ...page('three'), ...page('four'),
  }))
  expect(result.issues).toEqual([])
  const gate = (id: string) => result.sources.find(source => source.page === id)!.bindings[0]
  expect(gate('one').line).toBe(gate('two').line)
  expect(gate('one').tocNode).not.toBe(gate('two').tocNode)
  expect(gate('three').tocNode).toBe(gate('four').tocNode)
  expect(gate('three').tocNode).not.toBe(gate('two').tocNode)
})
