// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { releaseReport } from '../report.ts'

it('previews a single feature across body and navigation without editing state', () => {
  const root = mkdtempSync(join(tmpdir(), 'feature-report-'))
  const write = (file: string, text: string) => {
    mkdirSync(dirname(join(root, file)), { recursive: true })
    writeFileSync(join(root, file), text)
  }
  try {
    const a = 'releases/features/accounts.yaml'
    const b = 'releases/features/backup.yaml'
    const source = 'cloud-docs/guides/pages/help/source.md'
    const toc = 'toc/zh-CN/guides/access.yaml'
    write(a, 'id: accounts\nstage: next\nsummary: Accounts')
    write(b, 'id: backup\nstage: next\nsummary: Backup\ndepends_on: [accounts]')
    write(source, '<Feature id="accounts">Add user.</Feature>\n\n<Feature id="backup">Restore.</Feature>')
    write(toc, 'pages: [{group: 控制台, pages: [{page: users, feature: accounts}]}]')
    expect(() => releaseReport(root, 'backup')).toThrow(/FEATURE_DEPENDENCY_ORDER_INVALID/)
    expect(() => releaseReport(root, 'absent')).toThrow(/FEATURE_UNKNOWN_ID/)
    const preview = releaseReport(root, 'accounts')
    expect(preview.features).toMatchObject([
      { id: 'accounts', stage: 'current', body: [source], navigation: [{ file: toc, page: 'users', binding: 'feature' }] },
      { id: 'backup', stage: 'next', body: [source], navigation: [] },
    ])
    expect(preview.changedCurrentBodies).toEqual([source])
    expect(readFileSync(join(root, a), 'utf8')).toContain('stage: next')
    expect(releaseReport(root).features[0].stage).toBe('next')
    const accounts = readFileSync(join(root, a), 'utf8')
    const backup = readFileSync(join(root, b), 'utf8')
    write(a, accounts + '\nsites: [en]')
    expect(() => releaseReport(root)).toThrow(/FEATURE_UNKNOWN_ID.*zh-CN/)
    write(a, accounts + '\ndepends_on: [backup]')
    expect(() => releaseReport(root)).toThrow(/FEATURE_DEPENDENCY_CYCLE/)
    write(a, accounts.replace('stage: next', 'stage: current'))
    write(b, backup.replace('stage: next', 'stage: current'))
    expect(releaseReport(root).features.map(f => f.stage)).toEqual(['current', 'current'])
    write(a, accounts)
    expect(() => releaseReport(root)).toThrow(/FEATURE_DEPENDENCY_ORDER_INVALID/)
    write(b, backup)
    write(toc, 'pages: [{page: users, retired_by: absent}]')
    expect(() => releaseReport(root)).toThrow(/FEATURE_UNKNOWN_ID/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
