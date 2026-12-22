// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { featureImpact } from '../impact.ts'

const a = 'releases/features/a.yaml'
const b = 'releases/features/b.yaml'
const body = 'cloud-docs/guides/pages/accounts/source.md'
const toc = 'toc/zh-CN/guides/accounts.yaml'
const inputs = {
  'cloud-docs/guides/pages/accounts/page.yaml': 'schema_version: 1\npublish: [{manual: guides, path: tutorials/accounts}]',
  'toc/en/guides/index.yaml': 'sections: [{group: Access, file: access.yaml}]',
  'toc/en/guides/access.yaml': 'pages: [accounts]',
  'toc/zh-CN/guides/index.yaml': 'sections: [{group: Access, file: access.yaml}]',
  'toc/zh-CN/guides/access.yaml': 'pages: [accounts]',
}
const pending = 'id: a\nsummary: Accounts\nstage: next\nsites: [en]\n'
const current = pending.replace('stage: next', 'stage: current')

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'feature-impact-'))
  onTestFinished(() => rmSync(root, { recursive: true, force: true }))
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
  git('init', '-q')
  function write(file: string, text: string) {
    mkdirSync(dirname(join(root, file)), { recursive: true })
    writeFileSync(join(root, file), text)
  }
  function commit(files: Record<string, string | null>) {
    for (const [file, text] of Object.entries(files)) {
      if (text === null) rmSync(join(root, file))
      else write(file, text)
    }
    git('add', '.')
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'test feature state')
    return git('rev-parse', 'HEAD')
  }
  return { root, commit, write }
}

it('pins both inputs, including UTF-8 bodies, and never uses a dirty working copy', () => {
  const { root, commit, write } = fixture()
  const base = commit({ ...inputs, [a]: pending, [body]: '# 文档\n\n<Feature id="a">Preview.</Feature>' })
  const head = commit({ [a]: current })
  const back = commit({ [a]: pending })
  write(a, 'invalid')
  write(body, 'No references')
  for (const [from, to] of [[base, head], [head, back]]) {
    expect(featureImpact(root, from, to)).toMatchObject({
      base: from, head: to, experiment: 'english-body-only', fallbackReasons: [],
      bodyManuals: [{ file: body, manuals: ['guides'] }],
      bodies: [body], featureIds: ['a'], navigation: [], production: 'unchanged',
    })
  }
  expect(() => featureImpact(root, 'HEAD', head)).toThrow(/pinned commit/)
  expect(() => featureImpact(root, head, base)).toThrow(/ancestor/)
})

it('keeps both sides of a rename and includes removed bindings and deleted sources', () => {
  const { root, commit } = fixture()
  const base = commit({ [a]: pending.replace('[en]', '[en, zh-CN]'), [body]: '<Feature id="a">Old.</Feature>',
    [toc]: 'pages: [{page: old, retired_by: a}]' })
  const head = commit({ [a]: null, [b]: pending.replace('id: a', 'id: b'), [body]: null, [toc]: null })
  expect(featureImpact(root, base, head)).toMatchObject({
    experiment: 'full', featureIds: ['a', 'b'], bodies: [body], navigation: [toc],
    mounts: { base: [{ featureId: 'a', file: toc, page: 'old', binding: 'retired_by' }], head: [] },
    fallbackReasons: expect.arrayContaining(['added-or-removed', 'navigation', 'site-scope', 'other-files-changed']),
  })
  const removed = commit({ [b]: null })
  expect(featureImpact(root, head, removed).fallbackReasons).toContain('added-or-removed')
})

it('keeps old and new mounts in the same table distinct', () => {
  const { root, commit } = fixture()
  const base = commit({ [a]: pending.replace('[en]', '[en, zh-CN]'), [toc]: 'pages: [{page: old, retired_by: a}]' })
  const head = commit({ [toc]: 'pages: [{page: new, feature: a}]' })
  expect(featureImpact(root, base, head).mounts).toEqual({
    base: [{ featureId: 'a', file: toc, page: 'old', binding: 'retired_by' }],
    head: [{ featureId: 'a', file: toc, page: 'new', binding: 'feature' }],
  })
})

it('walks old and new dependencies transitively and keeps full checks for site changes', () => {
  const { root, commit } = fixture()
  const second = pending.replace('id: a', 'id: b')
  const base = commit({ [a]: pending, [b]: second + 'depends_on: [a]',
    'releases/features/c.yaml': pending.replace('id: a', 'id: c') + 'depends_on: [b]',
    [body]: '<Feature id="c">C.</Feature>' })
  const head = commit({ [a]: current })
  expect(featureImpact(root, base, head)).toMatchObject({
    experiment: 'full', featureIds: ['a', 'b', 'c'], bodies: [body], fallbackReasons: expect.arrayContaining(['dependency']),
  })
  const detached = commit({ [b]: second })
  expect(featureImpact(root, head, detached).fallbackReasons).toContain('not-stage-only')
  const multi = commit({ [a]: current.replace('[en]', '[en, zh-CN]') })
  expect(featureImpact(root, detached, multi).fallbackReasons).toContain('site-scope')
  const invalid = commit({ [a]: 'id: a' })
  expect(() => featureImpact(root, multi, invalid)).toThrow(/FEATURE_SCHEMA_INVALID/)
})

it('keeps the full build for incomplete inputs and ignores nested archives as live pages', () => {
  const { root, commit } = fixture()
  const nested = 'cloud-docs/guides/pages/accounts/archive/source.md'
  const text = '<Feature id="a">Preview.</Feature>'
  const base = commit({ [a]: pending, [body]: text, [nested]: text })
  const head = commit({ [a]: current })
  expect(featureImpact(root, base, head)).toMatchObject({
    experiment: 'full', bodies: [body],
    fallbackReasons: ['missing-page-config', 'missing-toc-index', 'unsupported-page-path'],
  })
})

it('reports both sides of a manual change without treating it as a stage edit', () => {
  const { root, commit } = fixture()
  const config = 'cloud-docs/guides/pages/accounts/page.yaml'
  const base = commit({ ...inputs, [a]: pending, [body]: '<Feature id="a">Preview.</Feature>' })
  const head = commit({ [config]: inputs[config].replace('manual: guides,', 'manual: guides-byoc,') })
  expect(featureImpact(root, base, head)).toMatchObject({
    experiment: 'full', featureIds: ['a'], bodyManuals: [{ file: body, manuals: ['guides', 'guides-byoc'] }],
  })
})
