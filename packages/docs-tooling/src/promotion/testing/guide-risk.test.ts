// @vitest-environment node
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { alpha, pending, released, repository } from '../../features/testing/release-fixture.ts'
import { guideRisk } from '../guide-risk.ts'

const toc = 'toc/en/guides/access.yaml'
const index = 'toc/en/guides/index.yaml'
const file = (id: string, name = 'source.md') => 'cloud-docs/guides/pages/' + id + '/' + name
const nav = (items: string) => ({
  [index]: 'sections: [{group: Access, file: access.yaml}]',
  [toc]: 'pages: [' + items + ']',
})
function page(id: string, text = 'Some text', both = false) {
  return {
    [file(id)]: '# ' + id + '\n\n' + text + '\n',
    [file(id, 'page.yaml')]: 'schema_version: 1\npublish:\n  - {manual: guides, path: tutorials/' + id + '}\n' +
      (both ? '  - {manual: guides-byoc, path: other/' + id + '}\n' : ''),
  }
}
const drop = (id: string) => ({ [file(id)]: null, [file(id, 'page.yaml')]: null })

it('compares pinned pages before checking gates, separating a correction from new pages on both deployments', () => {
  const { root, commit, git } = repository()
  const base = commit({ ...nav('old, stable'), ...page('old', 'Tyo'), ...page('stable') })
  const head = commit({
    ...nav('public, old, {page: preview, channel: next}, stable'),
    ...page('old', 'Typo'), ...page('public', 'confidential-text'), ...page('preview', 'private-text'),
  })
  commit(nav('stable'))
  writeFileSync(join(root, file('public')), 'work in progress')
  writeFileSync(join(root, index), 'invalid')
  const state = () => [git(['show-ref']), git(['status', '--porcelain']), git(['diff'])]
  const initial = state()
  const result = guideRisk(root, base, head)
  expect(result.issues).toEqual([])
  expect(result.items).toMatchObject([
    { page: 'old', kind: 'body', status: 'review', current: true, next: true, file: file('old') },
    { page: 'preview', kind: 'new-page', status: 'preview', current: false, next: true },
    { page: 'public', kind: 'new-page', status: 'review', current: true, next: true, site: 'en', product: 'SaaS',
      tocFiles: [toc], fix: expect.stringMatching(/channel: next.*逐项/) },
  ])
  expect(JSON.stringify(result)).not.toMatch(/confidential|private-text|work in progress|Typo|approved/i)
  expect(JSON.stringify(result)).not.toContain(root)
  expect(JSON.parse(JSON.stringify(result))).toEqual(result)
  expect(guideRisk(root, base, head)).toEqual(result)
  expect(state()).toEqual(initial)
})

it('checks effective routes for inherited gates, overrides, paired moves, hidden mounts, and mixed products', () => {
  const { root, commit } = repository()
  const base = commit({ ...nav('old'), ...page('old') })
  const head = commit({
    ...nav(`old, {group: Trial, channel: next, pages: [child, {page: override, channel: current}]},
      {page: paired, channel: retire-in-next}, {page: paired, channel: next},
      {page: mixed, channel: next, targets: [saas]}, {page: mixed, targets: [paas]},
      {page: hidden, status: hidden}, {page: retiring, channel: retire-in-next}`),
    ...page('child'), ...page('override'), ...page('paired'), ...page('mixed', 'Scope', true),
    ...page('hidden'), ...page('retiring'),
  })
  const result = guideRisk(root, base, head)
  expect(result.issues).toEqual([])
  expect(result.items).toMatchObject([
    { page: 'child', current: false, next: true },
    { page: 'mixed', product: 'SaaS', current: false, next: true },
    { page: 'mixed', product: 'BYOC', current: true, next: true },
    { page: 'override', current: true, next: true },
    { page: 'paired', current: true, next: true },
    { page: 'retiring', current: true, next: false },
  ])
  expect(new Set(result.items.map(row => row.id)).size).toBe(result.items.length)
})

it('uses actual legacy and Feature projections for added steps, examples and release-only changes', () => {
  const { root, commit } = repository()
  const base = commit({
    ...nav('body, legacy, code, mixed, correction, deletion, {page: hidden, channel: next}'), [alpha]: pending,
    ...page('body'), ...page('legacy'), ...page('code', '~~~js\nrun()\n~~~'), ...page('mixed'),
    ...page('correction', 'Old\n\n<Feature id="alpha">Unchanged</Feature>'),
    ...page('deletion', 'Keep\n\nRemove'), ...page('hidden'),
  })
  const head = commit({
    ...nav('body, legacy, code, mixed, correction, deletion, {page: hidden, channel: next}, {page: native, feature: alpha}'),
    ...page('body', 'Some text\n\n<Feature id="alpha">early-body</Feature>'),
    ...page('legacy', 'Some text\n\n<NextChannel action="include">early-legacy</NextChannel>'),
    ...page('code', '~~~js\nrun()\n// next-channel-next-line\nsecretCall()\n~~~'),
    ...page('mixed', 'Some text\n\nPublic step\n\n<Feature id="alpha">Secret</Feature>'),
    ...page('correction', 'New\n\n<Feature id="alpha">Unchanged</Feature>'),
    ...page('deletion', 'Keep'), ...page('hidden', 'Add a step'), ...page('native'),
  })
  const result = guideRisk(root, base, head)
  expect(result.issues).toEqual([])
  expect(result.items).toMatchObject([
    { page: 'body', kind: 'body', current: false, next: true },
    { page: 'code', kind: 'body', current: false, next: true },
    { page: 'correction', kind: 'body', current: true, next: true },
    { page: 'hidden', kind: 'body', current: false, next: true },
    { page: 'legacy', kind: 'body', current: false, next: true },
    { page: 'mixed', kind: 'body', current: true, next: true },
    { page: 'native', kind: 'new-page', current: false, next: true },
  ])
  expect(JSON.stringify(result)).not.toMatch(/Secret|early-/i)
  const live = commit({ [alpha]: released })
  expect(guideRisk(root, head, live).items).toMatchObject([
    { page: 'body', kind: 'body', current: true, next: false },
    { page: 'correction', kind: 'body', current: true, next: false },
    { page: 'mixed', kind: 'body', current: true, next: false },
    { page: 'native', kind: 'visibility', current: true, next: true },
  ])
})

it('filters prose and example additions for the corresponding product before comparing channels', () => {
  const { root, commit } = repository()
  const base = commit({
    ...nav('one, two, three'), ...page('one', 'A', true), ...page('two', '~~~py\na()\n~~~', true),
    ...page('three', 'Same', true),
  })
  const head = commit({
    ...page('one', 'A\n\n<include target="paas">\nAdded\n</include>', true),
    ...page('two', '~~~py\na()\n# include-next-line saas\nb()\n~~~', true),
    ...page('three', 'Same\n\n<NextChannel action="exclude">CURRENT only</NextChannel>', true),
  })
  const result = guideRisk(root, base, head)
  expect(result.issues).toEqual([])
  expect(result.items).toMatchObject([
    { page: 'one', product: 'BYOC', kind: 'body', current: true, next: true },
    { page: 'three', product: 'SaaS', current: true, next: false },
    { page: 'three', product: 'BYOC', current: true, next: false },
    { page: 'two', product: 'SaaS', current: true, next: true },
  ])
})

it('tracks relocation, product expansion and contraction without calling the same page new', () => {
  const { root, commit } = repository()
  const base = commit({
    ...nav('moved, {page: add, targets: [saas]}, narrow, path, {page: inactive, status: hidden}'),
    ...page('moved'), ...page('add', 'old', true), ...page('narrow', 'old', true), ...page('path'), ...page('inactive'),
  })
  const head = commit({
    ...nav('{group: Sub, pages: [moved]}, add, {page: narrow, targets: [paas]}, path, inactive'),
    [file('path', 'page.yaml')]: page('path')[file('path', 'page.yaml')].replace('tutorials/', 'new/'),
  })
  const result = guideRisk(root, base, head)
  expect(result.issues).toEqual([])
  expect(result.items).toMatchObject([
    { page: 'add', kind: 'product-added', product: 'BYOC', current: true, next: true },
    { page: 'inactive', kind: 'product-added', product: 'SaaS' },
    { page: 'moved', kind: 'moved', product: 'SaaS' },
    { page: 'narrow', kind: 'product-removed', product: 'SaaS', current: false, next: false },
    { page: 'path', kind: 'moved', product: 'SaaS' },
  ])
})

it('matches unique renames, keeping a widened route visible and distinguishing copies and ambiguous matches', () => {
  const { root, commit } = repository()
  const base = commit({
    ...nav('{page: old, channel: next}, kept, a, b'), ...page('old', 'Unique'), ...page('kept'),
    ...page('a'), ...page('b'), [file('b')]: page('a')[file('a')],
  })
  const head = commit({
    ...nav('renamed, kept, copy, ambiguous'), ...drop('old'), ...drop('a'), ...drop('b'),
    ...page('renamed'), [file('renamed')]: page('old', 'Unique')[file('old')],
    ...page('copy'), [file('copy')]: page('kept')[file('kept')],
    ...page('ambiguous'), [file('ambiguous')]: page('a')[file('a')],
  })
  const { items, issues } = guideRisk(root, base, head)
  expect(items.filter(item => item.page === 'renamed')).toMatchObject([
    { kind: 'renamed', previousPage: 'old', current: true, next: true },
    { kind: 'visibility', previousPage: 'old', before: { current: false, next: true }, current: true, next: true },
  ])
  expect(items.filter(item => item.kind === 'new-page').map(item => item.page)).toEqual(['ambiguous', 'copy'])
  expect(issues).toMatchObject([{ file: file('ambiguous'), reason: expect.stringContaining('待核实') }])
})

it('keeps identity independent from revisions and unrelated edits, with no backfill decision', () => {
  const { root, commit } = repository()
  const base = commit({ ...nav('old'), ...page('old') })
  const first = commit({ ...nav('added, old'), ...page('added') })
  const more = commit({ ...page('added', 'Some text\nMore') })
  const unrelated = commit({ ...nav('other, added, old'), ...page('other') })
  const gated = commit(nav('other, {page: added, channel: next}, old'))
  const row = (head: string) => guideRisk(root, base, head).items.find(item => item.page === 'added')!
  const original = row(first)
  expect(original.fingerprint).toMatch(/^[a-f0-9]{64}$/)
  expect(row(more).id).toBe(original.id)
  expect(row(more).fingerprint).not.toBe(original.fingerprint)
  expect(row(unrelated)).toEqual(row(more))
  expect(row(gated).id).toBe(original.id)
  expect(row(gated).fingerprint).not.toBe(row(more).fingerprint)
  expect(guideRisk(root, first, first)).toEqual({ items: [], issues: [] })
})

it('reports incomplete evidence without exposing private input or misclassifying broken mounts as deletions', () => {
  const { root, commit } = repository()
  const base = commit({ ...nav('broken, bad'), ...page('broken'), ...page('bad') })
  const head = commit({
    ...nav('broken, {page: bad, feature: missing}, valid, filter'),
    ...page('broken', '<NextChannel>private-text'), ...page('valid'),
    ...page('filter', 'X\n<include target="saas">\nprivate-text'), ...page('orphan'),
  })
  const result = guideRisk(root, base, head)
  expect(result.items.map(item => item.page)).toEqual(['valid'])
  expect(result.issues.map(issue => issue.file)).toEqual(expect.arrayContaining([
    toc, file('broken'), file('filter'), file('orphan'),
  ]))
  expect(result.issues.every(issue => issue.reason.includes('待核实'))).toBe(true)
  expect(JSON.stringify(result)).not.toMatch(/private-text|\/Users\//)
  const invalid = commit({ [alpha]: 'private-text' })
  expect(guideRisk(root, head, invalid)).toMatchObject({
    items: [], issues: expect.arrayContaining([{ file: 'releases/features', reason: expect.stringContaining('待核实') }]),
  })
})

it('rejects refs, missing objects and non-commit objects for either input', () => {
  const { root, commit, git } = repository()
  const head = commit({ ...nav('active-page'), ...page('active-page') })
  for (const bad of ['HEAD', 'f'.repeat(40), git(['rev-parse', 'HEAD^{tree}'])]) {
    expect(() => guideRisk(root, bad, head)).toThrow(/base commit/)
    expect(() => guideRisk(root, head, bad)).toThrow(/head commit/)
  }
})

it('detects the first mount of an existing unlisted source and actual sibling reordering, ignoring insertions', () => {
  const { root, commit } = repository()
  const base = commit({
    ...nav('one, two, three'), ...page('one'), ...page('two'), ...page('three'), ...page('orphan'),
  })
  const head = commit(nav('orphan, two, one, three'))
  expect(guideRisk(root, base, head)).toMatchObject({
    issues: [], items: [
      { page: 'one', kind: 'moved' },
      { page: 'orphan', kind: 'product-added', current: true, next: true },
      { page: 'two', kind: 'moved' },
    ],
  })
})

it('separates a changed product gate from an independent body edit during a section move', () => {
  const { root, commit } = repository()
  const base = commit({
    ...nav('{page: target, targets: [saas]}, {page: target, targets: [paas], channel: next}'),
    ...page('target', 'Existing text', true),
  })
  const head = commit({
    [index]: 'sections: [{group: Access, file: access.yaml}, {group: Other, file: other.yaml}]',
    [toc]: 'pages: [{page: target, targets: [saas]}]',
    'toc/en/guides/other.yaml': 'pages: [{page: target, targets: [paas]}]',
    ...page('target', 'Existing text\n\n<include target="paas">\nNew text\n</include>', true),
  })
  const { items, issues } = guideRisk(root, base, head)
  expect(issues).toEqual([])
  expect(items).toMatchObject([
    { product: 'BYOC', kind: 'moved', tocFiles: [toc, 'toc/en/guides/other.yaml'] },
    { product: 'BYOC', kind: 'visibility', current: true, next: true },
    { product: 'BYOC', kind: 'body', current: true, next: true },
  ])
})

it('does not accept a body-only gate, released feature or literal example as an effective whole-page restriction', () => {
  const { root, commit } = repository()
  const base = commit({ ...nav('old'), ...page('old') })
  const head = commit({
    [alpha]: released, ...nav('old, {page: live, feature: alpha}, partial'),
    ...page('old', 'Some text\n\n`<NextChannel action="include">example</NextChannel>`'),
    ...page('live'), ...page('partial', '<NextChannel action="include">Gated text</NextChannel>'),
  })
  expect(guideRisk(root, base, head)).toMatchObject({
    issues: [], items: [
      { page: 'live', kind: 'new-page', status: 'review', current: true, next: true },
      { page: 'old', kind: 'body', status: 'review', current: true, next: true },
      { page: 'partial', kind: 'new-page', status: 'review', current: true, next: true },
    ],
  })
})
