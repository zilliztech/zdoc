// @vitest-environment node
import { symlinkSync, writeFileSync } from 'node:fs'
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

it('counts exposed MDX and HTML comments as additions without hiding literal code or reporting private edits', () => {
  const { root, commit } = repository()
  const base = commit({
    ...nav('exposed, html, private, example, literal, removed'),
    ...page('exposed', '{/*\nNew step\n*/}'), ...page('html', '<!--\nNew step\n-->'),
    ...page('private', '{/*\nPrivate note\n*/}'), ...page('example', '~~~jsx\n{/*\nold\n*/}\n~~~'),
    ...page('literal', '`{/* old */}`'), ...page('removed', 'Keep\nDelete me'),
  })
  const head = commit({
    ...page('exposed', 'New step'), ...page('html', 'New step'),
    ...page('private', '{/*\nAnother private note\n*/}'), ...page('example', '~~~jsx\n{/*\nnew\n*/}\n~~~'),
    ...page('literal', '`{/* new */}`'), ...page('removed', 'Keep'),
  })
  const result = guideRisk(root, base, head)
  expect(result.issues).toEqual([])
  expect(result.items.map(item => item.page)).toEqual(['example', 'exposed', 'html', 'literal'])
  expect(result.items.every(item => item.kind === 'body' && item.current && item.next)).toBe(true)
})

it('tracks which simultaneous TOC mount serves each channel even if the product route stays live', () => {
  const { root, commit } = repository()
  const paired = (a: string, b: string) => nav(`{group: X, pages: [{page: paired, channel: ${a}}]},
    {group: Y, pages: [{page: paired, channel: ${b}}]}, {page: other, channel: next}`)
  const base = commit({ ...paired('next', 'retire-in-next'), ...page('paired'), ...page('other') })
  const head = commit(paired('retire-in-next', 'next'))
  expect(guideRisk(root, base, head)).toMatchObject({ issues: [], items: [
    { page: 'paired', kind: 'moved', before: { current: true, next: true }, current: true, next: true },
  ] })
  const stable = commit({ [toc]: '# moved lines\n' + paired('retire-in-next', 'next')[toc] })
  expect(guideRisk(root, head, stable)).toEqual({ items: [], issues: [] })
})

const variables = 'config/guides/en/Variables.json'
const fragment = 'config/guides/en/fragments/part.md'
const nested = 'config/guides/en/fragments/notes/nested.md'

it('expands only referenced, pinned variables and nested fragments for each product and channel', () => {
  const { root, commit, git } = repository()
  const base = commit({
    ...nav('direct, snippet, preview, stable'),
    ...page('direct', 'Use {{var.NAME}}'), ...page('stable', 'Use {{var.other}}'),
    ...page('snippet', '<include target="paas">\n{{fragments/part.md}}\n</include>', true),
    ...page('preview', 'Test <NextChannel action="include">{{var.name}}</NextChannel>'),
    [variables]: '{"name":"before","other":"unchanged"}',
    [fragment]: 'Use {{fragments/notes/nested.md}}', [nested]: 'Old note',
  })
  const head = commit({ [variables]: '{"name":"confidential","other":"unchanged"}', [nested]: 'private-text' })
  const changed = commit({ [variables]: '{"name":"another","other":"unchanged"}', [nested]: 'More text' })
  const unused = commit({ [variables]: '{"name":"another","other":"unchanged","unused":3}',
    'config/guides/en/fragments/unused.md': 'ignored' })
  writeFileSync(join(root, variables), 'broken')
  writeFileSync(join(root, nested), 'dirty')
  const before = git(['status', '--porcelain'])
  const result = guideRisk(root, base, head)
  expect(result.issues).toEqual([])
  expect(result.items).toMatchObject([
    { page: 'direct', kind: 'body', current: true, next: true },
    { page: 'preview', kind: 'body', current: false, next: true },
    { page: 'snippet', kind: 'body', product: 'BYOC', current: true, next: true },
  ])
  const revised = guideRisk(root, base, changed)
  for (const [i, row] of result.items.entries()) {
    expect(revised.items[i].id).toBe(row.id)
    expect(revised.items[i].fingerprint).not.toBe(row.fingerprint)
  }
  expect(guideRisk(root, base, unused)).toEqual(revised)
  expect(guideRisk(root, changed, unused)).toEqual({ items: [], issues: [] })
  expect(JSON.stringify(result)).not.toMatch(/confidential|private-text|dirty/i)
  expect(git(['status', '--porcelain'])).toEqual(before)
})

it('isolates expansion failures by page, product and channel and never copies diagnostics containing template input', () => {
  const { root, commit } = repository()
  const base = commit({
    ...nav('bad, good, missing'),
    ...page('bad', '<include target="paas">\n<NextChannel action="include">{{fragments/part.md}}</NextChannel>\n</include>', true),
    ...page('missing', '{{var.privateName}}'), ...page('good', '{{var.valid}}'),
    [fragment]: 'Step', [variables]: '{"privateName":"before","valid":1}',
  })
  const head = commit({ [fragment]: '{{fragments/secret-file.md}}', [variables]: '{"valid":2}' })
  const result = guideRisk(root, base, head)
  expect(result.items).toMatchObject([{ page: 'good', current: true, next: true }])
  expect(result.issues).toEqual(expect.arrayContaining([
    { file: file('bad'), reason: expect.stringMatching(/head.*BYOC.*next.*待核实.*FRAGMENT_NOT_FOUND/) },
    { file: file('missing'), reason: expect.stringMatching(/head.*待核实.*VAR_MISSING/) },
  ]))
  expect(JSON.stringify(result)).not.toMatch(/privateName|secret-file|Variable is missing|Fragment is missing/i)
  const invalid = commit({ [variables]: '{"secret-value":' })
  const failed = guideRisk(root, base, invalid)
  expect(failed.issues).toContainEqual({ file: variables, reason: expect.stringContaining('待核实') })
  expect(JSON.stringify(failed)).not.toContain('secret-value')
})

it('reports unavailable fragment inputs without reading symlinks or losing unrelated changes', () => {
  const { root, commit } = repository()
  const base = commit({
    ...nav('symbolic, invalid, good'), ...page('symbolic'), ...page('invalid'), ...page('good', '{{fragments/part.md}}'),
    [fragment]: 'Before',
  })
  symlinkSync('part.md', join(root, 'config/guides/en/fragments/link.md'))
  const head = commit({
    ...page('symbolic', '{{fragments/link.md}}'),
    ...page('invalid', '{{fragments/' + 'private'.repeat(800) + '.md}}'),
    [fragment]: 'After',
  })
  const result = guideRisk(root, base, head)
  expect(result.items).toMatchObject([{ page: 'good', kind: 'body' }])
  expect(result.issues.map(issue => issue.file).sort()).toEqual([file('invalid'), file('symbolic')])
  expect(JSON.stringify(result)).not.toMatch(/private|guide-risk-|\/Users\//)
})

it('uses a unique authored TOC key across a slug, path and title rename but never guesses from labels alone', () => {
  const { root, commit } = repository()
  const base = commit({
    ...nav('{page: old, key: stable-entry, label: Setup}, {page: obsolete, label: Same}'),
    ...page('old', 'Step 1'), ...page('obsolete', 'Step 2'),
  })
  const head = commit({
    ...nav('{page: renamed, key: stable-entry, label: Setup}, {page: separate, label: Same}'),
    ...drop('old'), ...drop('obsolete'), ...page('renamed', 'Step 1'), ...page('separate', 'Step 2'),
  })
  const result = guideRisk(root, base, head)
  expect(result.issues).toEqual([])
  expect(result.items).toContainEqual(expect.objectContaining({ page: 'renamed', kind: 'renamed', previousPage: 'old' }))
  expect(result.items.filter(item => item.kind === 'new-page').map(item => item.page)).toEqual(['separate'])
  expect(result.items.some(item => item.page === 'old')).toBe(false)
  const duplicate = commit({ ...nav('{page: renamed, key: stable-entry}, {page: separate, key: stable-entry}') })
  const ambiguous = guideRisk(root, base, duplicate)
  expect(ambiguous.items.filter(item => item.kind === 'renamed')).toEqual([])
  expect(ambiguous.items.filter(item => item.kind === 'new-page').map(item => item.page)).toEqual(['renamed', 'separate'])
  expect(ambiguous.issues).toContainEqual({ file: file('renamed'), reason: expect.stringContaining('改名关系待核实') })
})

it('ignores a single trailing prose space left by an inline preview, preserving hard breaks and code spaces', () => {
  const { root, commit } = repository()
  const base = commit({
    ...nav('inline, feature, space, hard, code, indent'), [alpha]: pending,
    ...page('inline', 'Existing'), ...page('feature', 'Existing'), ...page('space', 'Existing'),
    ...page('hard', 'One\nTwo'), ...page('code', '~~~js\nrun()\n~~~'), ...page('indent', '    code'),
  })
  const head = commit({
    ...page('inline', 'Existing <NextChannel action="include">Preview</NextChannel>'),
    ...page('feature', 'Existing <Feature id="alpha">Preview</Feature>'),
    ...page('space', 'Existing '), ...page('hard', 'One  \nTwo'),
    ...page('code', '~~~js\nrun() \n~~~'), ...page('indent', '    code '),
  })
  expect(guideRisk(root, base, head)).toMatchObject({ issues: [], items: [
    { page: 'code', current: true, next: true },
    { page: 'feature', current: false, next: true },
    { page: 'hard', current: true, next: true },
    { page: 'indent', current: true, next: true },
    { page: 'inline', current: false, next: true },
  ] })
})

it('tracks a page retained by a link in another section, including link-only placement changes', () => {
  const { root, commit } = repository()
  const base = commit({ ...nav('{group: Old, pages: [demo]}'), ...page('demo') })
  const move = (group: string) => nav('{group: Old, pages: [{page: demo, channel: retire-in-next}]}, ' +
    '{group: ' + group + ', pages: [{link: demo, label: Demo, targets: [saas], channel: next}]}')
  const head = commit(move('New'))
  const third = commit(move('Elsewhere'))
  for (const [from, to] of [[base, head], [head, third]]) {
    expect(guideRisk(root, from, to)).toMatchObject({ issues: [], items: [
      { page: 'demo', kind: 'moved', current: true, next: true },
    ] })
  }
})

it('retains current-side exposure and placement evidence after a preview-specific template failure', () => {
  const { root, commit } = repository()
  const base = commit({ ...nav('demo'), ...page('demo') })
  const head = commit({ ...nav('{group: Other, pages: [demo]}'),
    ...page('demo', 'Some text\n\nNew step\n\n<NextChannel action="include">{{var.secret}}</NextChannel>') })
  const result = guideRisk(root, base, head)
  expect(result.issues).toContainEqual({ file: file('demo'), reason: expect.stringMatching(/next.*VAR_MISSING/) })
  expect(result.items).toMatchObject([{ kind: 'moved' }, { kind: 'body', current: true, next: false, incomplete: ['next'] }])
  expect(JSON.stringify(result)).not.toMatch(/secret|New step/)
})
