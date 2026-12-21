// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { loadFeatureCatalog } from '../adapters/catalog.ts'

it('keeps a declaration pinned across an uncommitted promotion and rejects unsafe inputs', () => {
  const root = mkdtempSync(join(tmpdir(), 'feature-catalog-'))
  const git = (...args: string[]) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim()
  try {
    git('init', '-q')
    expect(loadFeatureCatalog(root).size).toBe(0)
    const dir = join(root, 'releases/features')
    mkdirSync(dir, { recursive: true })
    const file = join(dir, 'accounts.yaml')
    const declaration = 'id: accounts\nstage: next\nsummary: Account management\n'
    writeFileSync(file, declaration)
    git('add', 'releases')
    git('-c', 'user.name=fixture', '-c', 'user.email=test@example.org', 'commit', '--no-gpg-sign', '-qm', 'fixture')
    const commit = git('rev-parse', 'HEAD')
    writeFileSync(file, declaration.replace('next', 'current'))
    expect(loadFeatureCatalog(root).get('accounts')?.stage).toBe('current')
    expect(loadFeatureCatalog(root, commit).get('accounts')?.stage).toBe('next')
    expect(() => loadFeatureCatalog(root, 'HEAD')).toThrow(/pinned/)
    symlinkSync(file, join(dir, 'link.yaml'))
    expect(() => loadFeatureCatalog(root)).toThrow(/FEATURE_SCHEMA_INVALID/)
    git('add', 'releases')
    expect(() => loadFeatureCatalog(root, git('write-tree'))).toThrow(/FEATURE_SCHEMA_INVALID/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
