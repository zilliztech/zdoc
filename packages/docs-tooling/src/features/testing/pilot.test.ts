// @vitest-environment node
import { expect, it } from 'vitest'
import { planRelease } from '../adapters/release.ts'
import { alpha, beta, pending, repository, samplePage, samplePath } from './release-fixture.ts'

it('requires an English-only feature with visible Cloud targets', () => {
  const { root, commit } = repository()
  for (const text of [pending.replace('sites: [en]', ''), pending.replace('[en]', '[zh-CN]')]) {
    const base = commit({ ...samplePage, [alpha]: text })
    expect(() => planRelease(root, base, 'alpha', 'current')).toThrow(/English-only/)
  }
  const absent = commit({ [alpha]: pending, [samplePath + 'source.md']: '# Other\n' })
  expect(() => planRelease(root, absent, 'alpha', 'current')).toThrow(/No English Cloud body targets/)
})

it('holds navigation additions and retirements even when a matching body exists', () => {
  const { root, commit } = repository()
  const nav = 'toc/en/guides/guide.yaml'
  for (const key of ['feature', 'retired_by']) {
    const input = 'pages:\n  - pages:\n      - page: another\n        ' + key + ': alpha\n'
    const sha = commit({ ...samplePage, [alpha]: pending, [nav]: input })
    expect(() => planRelease(root, sha, 'alpha', 'current')).toThrow(/Navigation changes/)
  }
  const unrelated = commit({ [nav]: 'pages: [{page: another, feature: beta}]\n', [beta]: pending.replace('alpha', 'beta') })
  expect(planRelease(root, unrelated, 'alpha', 'current').to).toBe('current')
})

it('refuses to infer positive markers for removal, replacement, duplicate or successor blocks', () => {
  const { root, commit } = repository()
  const chain = '<Feature id="alpha"><Current>Old</Current><Next>First</Next><Next id="beta">New</Next></Feature>'
  for (const body of [
    '<Feature id="alpha" action="remove">Old</Feature>',
    '<Feature id="alpha"><Current>Old</Current><Next>New</Next></Feature>',
    '<Feature id="alpha">First</Feature>\n\n<Feature id="alpha">Again</Feature>',
    chain,
  ]) {
    const base = commit({ ...samplePage, [alpha]: pending, [beta]: pending.replace('alpha', 'beta') + 'depends_on: [alpha]\n',
      [samplePath + 'source.md']: '# Sample\n\n' + body + '\n' })
    expect(() => planRelease(root, base, 'alpha', 'current')).toThrow(/additive feature block/)
  }
})
