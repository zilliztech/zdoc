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
  const base = commit({ [a]: pending, [body]: '# 文档\n\n<Feature id="a">Preview.</Feature>' })
  const head = commit({ [a]: current })
  const back = commit({ [a]: pending })
  write(a, 'invalid')
  write(body, 'No references')
  for (const [from, to] of [[base, head], [head, back]]) {
    expect(featureImpact(root, from, to)).toMatchObject({
      base: from, head: to, experiment: 'english-body-only', fallbackReasons: [],
      bodies: [body], featureIds: ['a'], navigation: [], production: 'unchanged',
    })
  }
  expect(() => featureImpact(root, 'HEAD', head)).toThrow(/pinned commit/)
  expect(() => featureImpact(root, head, base)).toThrow()
})

it('keeps both sides of a rename and includes removed bindings and deleted sources', () => {
  const { root, commit } = fixture()
  const base = commit({ [a]: pending.replace('[en]', '[en, zh-CN]'), [body]: '<Feature id="a">Old.</Feature>',
    [toc]: 'pages: [{page: old, retired_by: a}]' })
  const head = commit({ [a]: null, [b]: pending.replace('id: a', 'id: b'), [body]: null, [toc]: null })
  expect(featureImpact(root, base, head)).toMatchObject({
    experiment: 'full', featureIds: ['a', 'b'], bodies: [body], navigation: [toc],
    fallbackReasons: expect.arrayContaining(['added-or-removed', 'navigation', 'site-scope', 'other-files-changed']),
  })
  const removed = commit({ [b]: null })
  expect(featureImpact(root, head, removed).fallbackReasons).toContain('added-or-removed')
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
