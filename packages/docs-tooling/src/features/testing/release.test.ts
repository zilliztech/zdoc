// @vitest-environment node
import { chmodSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { compareRelease, planRelease } from '../adapters/release.ts'
import { alpha, beta, pending, released, repository, samplePage } from './release-fixture.ts'

it('applies a single stage change, preserves comments and a pending sibling, and withdraws byte for byte', () => {
  const { git, commit, root } = repository()
  const other = pending.replace('alpha', 'beta')
  const base = commit({ ...samplePage, [alpha]: pending, [beta]: other })
  const promote = planRelease(root, base, 'alpha', 'current')
  expect(git(['status', '--porcelain'])).toBe('')
  git(['apply', '--check', '-'], promote.patch)
  git(['apply', '-'], promote.patch)
  const head = commit()
  expect(readFileSync(join(root, alpha), 'utf8')).toBe(released)
  expect(readFileSync(join(root, beta), 'utf8')).toBe(other)
  expect(compareRelease(root, base, head)).toMatchObject({
    stageOnly: true, needsLead: true, changes: [{ kind: 'promote', id: 'alpha' }],
  })
  git(['apply', '-'], planRelease(root, head, 'alpha', 'next').patch)
  const back = commit()
  expect(compareRelease(root, head, back)).toMatchObject({ stageOnly: true, changes: [{ kind: 'withdraw' }] })
  expect(git(['diff', '--name-only', base, back])).toBe('')
  expect(() => compareRelease(root, head, base)).toThrow()
})

it('distinguishes direct current, edits, ID changes, deletion and preview creation', () => {
  const { root, commit } = repository()
  const base = commit()
  const added = commit({ [alpha]: released })
  const modified = commit({ [alpha]: released.replace('Sample', 'Another') })
  const renamed = commit({ [alpha]: null, [beta]: released.replace('alpha', 'beta').replace('Sample', 'Another') })
  const deleted = commit({ [beta]: null })
  const preview = commit({ [alpha]: pending })
  for (const [from, to, kind] of [
    [base, added, 'add-current'], [added, modified, 'edit'], [modified, renamed, 'rename'], [renamed, deleted, 'delete'],
    [deleted, preview, 'add-preview'],
  ]) {
    expect(compareRelease(root, from, to)).toMatchObject({
      stageOnly: false, needsLead: kind !== 'add-preview', changes: [{ kind }],
    })
  }
})

it('rejects mixed paths, changed summaries and file modes even on a valid promotion', () => {
  const { root, commit } = repository()
  const base = commit({ [alpha]: pending })
  const mixed = commit({ [alpha]: released, 'other.md': 'Also changed' })
  const edited = commit({ [alpha]: released.replace('Sample', 'Another'), 'other.md': null })
  chmodSync(join(root, alpha), 0o755)
  const mode = commit({ [alpha]: released })
  for (const head of [mixed, edited, mode]) {
    expect(compareRelease(root, base, head)).toMatchObject({ stageOnly: false, needsLead: true })
  }
})

it('uses pinned data and rejects missing or ambiguous declarations, symlinks and invalid dependencies', () => {
  const { root, commit } = repository()
  const base = commit({ [alpha]: pending, [beta]: pending.replace('alpha', 'beta') + 'depends_on: [alpha]\n' })
  writeFileSync(join(root, alpha), 'dirty working copy')
  expect(() => planRelease(root, base, 'beta', 'current')).toThrow(/DEPENDENCY_ORDER/)
  expect(() => planRelease(root, base, 'alpha', 'next')).toThrow()
  expect(() => planRelease(root, 'HEAD', 'alpha', 'current')).toThrow(/exact/)
  expect(() => planRelease(root, base, 'absent', 'current')).toThrow()
  const promoted = commit({ [alpha]: released, [beta]: released.replace('alpha', 'beta') + 'depends_on: [alpha]\n' })
  expect(() => planRelease(root, promoted, 'alpha', 'next')).toThrow(/DEPENDENCY_ORDER/)
  const quoted = commit({ [alpha]: pending.replace('next', '"next"'), [beta]: null })
  expect(() => planRelease(root, quoted, 'alpha', 'current')).toThrow(/plain/)
  symlinkSync('alpha.yaml', join(root, beta))
  expect(() => planRelease(root, commit(), 'alpha', 'current')).toThrow(/invalid entry/)
})
