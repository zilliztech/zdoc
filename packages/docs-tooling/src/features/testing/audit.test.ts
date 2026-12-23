// @vitest-environment node
import { symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { auditRelease } from '../adapters/audit.ts'
import { compareReplacements, inspectPage } from '../hotfix.ts'
import { parseFeatureCatalog } from '../schema.ts'
import { alpha, beta, pending, released, repository, samplePage, samplePath } from './release-fixture.ts'

const file = samplePath + 'source.md'
const other = 'cloud-docs/guides/pages/other/source.md'
const next = (id: string) => pending.replace('alpha', id) + 'depends_on: [alpha]\n'
const catalog = (a = pending, b = next('beta')) => parseFeatureCatalog(new Map([
  [alpha, a], [beta, b], ['releases/features/gamma.yaml', next('gamma')],
]))
const block = (old: string, planned = 'Future', successor = '', id = 'beta') =>
  '<Feature id="alpha"><Current>' + old + '</Current><Next>' + planned + '</Next>' +
  (successor ? '<Next id="' + id + '">' + successor + '</Next>' : '') + '</Feature>'
const read = (body: string, features = catalog(), page = file) =>
  inspectPage(page, '# Sample\n\n' + body, features).replacements
const changes = (before: string, after: string) => compareReplacements(read(before), read(after))

it('locates a current-only correction, even at EOF, in a table with front matter', () => {
  const page = (value: string) => inspectPage(file,
    '---\ntitle: Sample\n---\n\n# Sample\n\n## Access\n\n| A | B |\n| - | - |\n' + value, catalog())
  const before = page(block('| Was | 1 |', '| Later | 2 |'))
  const after = page(block('| Now | 1 |', '| Later | 2 |') + '\n')
  expect(after.summary.surfaces).toContain('table')
  expect(compareReplacements(before.replacements, after.replacements)).toEqual([{
    file, line: 11, anchor: 'access', feature: 'alpha', reason: 'current-only', check: ['alpha'],
  }])
})

it('distinguishes the active branch and reports only pending branches that stayed unchanged', () => {
  const old = block('Old', 'A', 'B')
  expect(changes(old, block('New', 'A', 'B'))[0].check).toEqual(['alpha', 'beta'])
  expect(changes(old, block('New', 'A2', 'B'))[0].check).toEqual(['beta'])
  expect(changes(old, block('New', 'A', 'B2'))[0].check).toEqual(['alpha'])
  expect(changes(old, block('New', 'A2', 'B2'))).toEqual([])
  const a = catalog(released)
  expect(compareReplacements(read(old, a), read(block('Old', 'A2', 'B'), a))[0].check).toEqual(['beta'])
  expect(compareReplacements(read(old, a), read(block('Old2', 'A', 'B'), a))).toEqual([])
  expect(compareReplacements(read(old), read(old, a))).toEqual([])
  expect(compareReplacements(read(old), read(block('New', 'A', 'B'), a))[0].reason).toBe('ambiguous')
  const all = catalog(released, next('beta').replace('stage: next', 'stage: current'))
  expect(compareReplacements(read(old, all), read(block('New', 'A2', 'B'), all))).toEqual([])
  expect(changes(old, block('New', 'A', 'C', 'gamma'))[0].reason).toBe('ambiguous')
})

it('keeps insertions, moves, outside edits and examples quiet even with repeated IDs', () => {
  const one = block('one'), two = block('two')
  const original = '## Red\n\n' + one + '\n\n## Blue\n\n' + two
  expect(changes(original, 'other text\n\n' + original)).toEqual([])
  expect(changes(original, '## Blue\n\n' + two + '\n\n## Red\n\n' + one)).toEqual([])
  expect(changes(original, block('new') + '\n\n' + original)).toEqual([])
  expect(changes(original, original.replace('one', 'fixed'))).toMatchObject([{ anchor: 'red', reason: 'current-only' }])
  expect(compareReplacements(read(one), read(one, catalog(), other))).toEqual([])
  expect(read('<!-- ' + one + ' -->\n\n~~~md\n' + two + '\n~~~\n\n<Feature id="alpha">Notice</Feature>')).toEqual([])
  expect(changes(one, block('x', 'also fixed'))).toEqual([])
})

it('leaves ambiguous matches for review instead of silently picking a copy or a position', () => {
  const old = read(block('old'))
  const copy = read(block('old'), catalog(), other)
  const changed = read(block('fixed'))
  expect(compareReplacements(old, [...copy, ...changed])).toEqual([
    expect.objectContaining({ file, reason: 'ambiguous' }),
  ])
  const first = block('one') + '\n\n' + block('two')
  const second = block('three') + '\n\n' + block('four')
  const inserted = '## Red\n\n' + block('insert', 'other') + '\n\n## Blue\n\n' + block('fix')
  expect(changes('## Red\n\n' + block('old'), inserted)).toContainEqual(
    expect.objectContaining({ anchor: 'blue', reason: 'ambiguous' }))
  expect(changes(first, second).map(row => row.reason)).toEqual(['ambiguous', 'ambiguous'])
  expect(changes(first, block('two') + '\n\n' + block('one'))).toEqual([])
  expect(changes(first, block('two') + '\n\n' + block('fixed'))).toMatchObject([{ reason: 'current-only' }])
})

it('keeps a current edit visible when its section is renamed and another page keeps the old block', () => {
  const original = read('## Original\n\n' + block('old', 'Pending'))
  const copy = read(block('old', 'Pending'), catalog(), other)
  const edited = read('## Renamed\n\n' + block('fixed', 'Pending'))
  for (const rows of [[...copy, ...edited], [...edited, ...copy]]) {
    expect(compareReplacements(original, rows)).toEqual([
      expect.objectContaining({ file, anchor: 'renamed', reason: 'ambiguous', check: ['alpha'] }),
    ])
  }
  const unrelated = read('## Other\n\n' + block('unrelated', 'New copy'))
  expect(compareReplacements(original, [...copy, ...unrelated])).toEqual([])
  const moved = read('## Renamed\n\n' + block('old', 'Pending'))
  expect(compareReplacements(original, [...moved, ...copy])).toEqual([])
  const local = read('## Local copy\n\n' + block('old', 'Pending'))
  for (const rows of [[...local, ...copy, ...edited], [...edited, ...copy, ...local], [...local, ...edited]]) {
    expect(compareReplacements(original, rows)).toEqual([
      expect.objectContaining({ file, anchor: 'renamed', reason: 'ambiguous', check: ['alpha'] }),
    ])
  }
})

it('keeps competing current and pending text visible across sections and pages', () => {
  const original = read('## Red\n\n' + block('old', 'N'))
  const atOrigin = read('## Red\n\n' + block('old', 'N2'))
  for (const target of [file, other]) {
    const moved = read('## Blue\n\n' + block('corrected', 'N'), catalog(), target)
    const issues = compareReplacements(original, [...atOrigin, ...moved])
    expect(issues).toHaveLength(2)
    expect(issues).toContainEqual(expect.objectContaining({ file: target, anchor: 'blue', reason: 'ambiguous' }))
    expect(issues).toContainEqual(expect.objectContaining({ file, anchor: 'red', reason: 'ambiguous' }))
  }
})

it('retains heading inventory for current Features even when both views match', () => {
  const scan = (body: string) => inspectPage(file, '# Sample\n\n' + body, catalog(released)).summary.surfaces
  const wrap = (text: string) => '<Feature id="alpha">\n\n' + text + '\n\n</Feature>'
  expect(scan(wrap('## Released section'))).toContain('heading')
  expect(scan(block('## Former section', 'Current text'))).toContain('heading')
  expect(scan(wrap('~~~md\n## Example\n~~~'))).not.toContain('heading')
  expect(scan('## Unrelated\n\n' + wrap('A paragraph'))).not.toContain('heading')
})

it('keeps inline code in anchors and counts GFM tables outside code samples', () => {
  const section = '## Use `count`\n\n'
  expect(changes(section + block('one'), section + block('two'))[0].anchor).toBe('use-count')
  const scan = (body: string) => inspectPage(file, '# Page\n\n' + body, catalog()).summary.surfaces
  expect(scan('~~~md\n| X | Y |\n| - | - |\n| a | b |\n~~~\n\n' + block('old'))).not.toContain('table')
  expect(scan('X | Y\n--- | ---\n' + block('a | b', 'c | d'))).toContain('table')
  expect(scan(block('## Old', '## New'))).toContain('heading')
})

it('classifies only effective legacy syntax and rejects malformed or mixed input', () => {
  const inspect = (text: string) => inspectPage(file, '# Sample\n\n' + text, catalog()).summary
  const tag = '<NextChannel action="include">Preview</NextChannel>'
  const code = '~~~js\n// next-channel-next-line\nnewApi()\n~~~'
  expect(inspect('## ' + tag + '\n\n<include target="zilliz.saas">\n\n' + code + '\n\n</include>')).toMatchObject({
    legacy: ['NextChannel', 'code-directive'], surfaces: expect.arrayContaining(['heading', 'product', 'code']),
  })
  expect(inspect('`' + tag + '`\n\n~~~xml\n' + tag + '\n~~~\n\n<!-- ' + tag + ' -->').legacy).toEqual([])
  expect(inspect('~~~js\nconst example = "next-channel-next-line";\n~~~').legacy).toEqual([])
  expect(() => inspect('<NextChannel>bad')).toThrow()
  expect(() => inspect(tag + '\n\n' + block('was'))).toThrow()
})

const toc = 'toc/en/guides/access.yaml'
const fixture = {
  ...samplePage, [alpha]: pending, [file]: '# Sample\n\n' + block('old'),
  'toc/en/guides/index.yaml': 'sections: [{group: Access, file: access.yaml}]',
  [toc]: 'pages: [{page: other, channel: next}, {page: limited, feature: alpha}, sample, {label: External, link: https://example.com/info, channel: next}]',
}
it('reads only fixed Git objects, separates TOC bindings and never emits prose or modifies the checkout', () => {
  const { git, root, commit } = repository()
  const base = commit(fixture)
  const head = commit({ [file]: '# Sample\n\n' + block('private corrected wording') })
  writeFileSync(join(root, file), 'local work\n')
  const status = git(['status', '--porcelain'])
  const result = auditRelease(root, base, head)
  expect(result).toMatchObject({
    base, head, inventory: { pagesScanned: 1, pages: [{ file, features: ['alpha'] }],
      navigation: [{ file: toc, page: 'other', channel: 'next' }, { file: toc, page: 'limited', feature: 'alpha' },
        { file: toc, link: 'https://example.com/info', channel: 'next' }] },
    hotfix: { checked: true, warnings: [{ feature: 'alpha', line: 3, reason: 'current-only' }] },
  })
  expect(JSON.stringify(result)).not.toContain('private corrected wording')
  expect(auditRelease(root, base, head, true).hotfix).toEqual({ checked: false, warnings: [] })
  expect(auditRelease(root, head, head).hotfix.warnings).toEqual([])
  expect(git(['status', '--porcelain'])).toBe(status)
  expect(git(['rev-parse', 'HEAD'])).toBe(head)
  expect(() => auditRelease(root, head, base)).toThrow()
  expect(() => auditRelease(root, base, 'HEAD')).toThrow()
})

it('rejects absent, non-regular, invalid and incomplete candidate inputs', () => {
  const { root, commit } = repository()
  const base = commit(fixture)
  expect(() => auditRelease(root, base, commit({ [file]: null }))).toThrow()
  symlinkSync('page.yaml', join(root, file))
  expect(() => auditRelease(root, base, commit())).toThrow()
  commit({ [file]: null })
  expect(() => auditRelease(root, base, commit({ [file]: '# Page\n<Feature id="missing">x</Feature>' }))).toThrow()
  expect(() => auditRelease(root, base, commit({ ...fixture, [toc]: 'pages: []\ninvalid: true' }))).toThrow()
})
