// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import { validateCloudPageReceipt } from '../core/receipt.ts'

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 })

const fixturesRoot = fileURLToPath(new URL('./fixtures', import.meta.url))
const repoRoot = resolve(import.meta.dirname, '../../../../..')
const cliEntry = resolve(repoRoot, 'scripts/docs-tooling.js')

function runCli(args: string[]) {
  return spawnSync(process.execPath, [cliEntry, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: process.env,
  })
}

describe('cloud-docs and image CLI integration', () => {
  it('runs cloud-docs check --json via cli-main and exits 0 on valid synthetic pages', () => {
    const res = runCli(['cloud-docs', 'check', '--root', fixturesRoot, '--json'])
    expect(res.status, res.stderr).toBe(0)
    const parsed = JSON.parse(res.stdout)
    expect(parsed.ok).toBe(true)
    expect(parsed.pages.map((p: { pageId: string }) => p.pageId)).toEqual(['sample-guide', 'sibling-page'])
    expect(parsed.errors).toEqual([])
  })

  it('runs cloud-docs build via cli-main, emits MDX + receipts, and refuses non-empty output dirs', () => {
    const outBase = realpathSync(mkdtempSync(join(tmpdir(), 'cloud-build-cli-')))
    try {
      const outDir = join(outBase, 'dist')
      const res = runCli([
        'cloud-docs',
        'build',
        '--root',
        fixturesRoot,
        '--out',
        outDir,
        '--master-sha',
        'a'.repeat(40),
        '--dev-commit',
        'b'.repeat(40),
        '--channel',
        'next',
        '--json',
      ])
      expect(res.status, res.stderr).toBe(0)
      const parsed = JSON.parse(res.stdout)
      expect(parsed.ok).toBe(true)

      const guidesMdx = join(outDir, 'guides/get-started/sample-guide.mdx')
      const byocMdx = join(outDir, 'guides-byoc/get-started/sample-guide.mdx')
      const receiptPath = join(outDir, 'cloud-pages/sample-guide.json')
      expect(existsSync(guidesMdx)).toBe(true)
      expect(existsSync(byocMdx)).toBe(true)
      expect(existsSync(receiptPath)).toBe(true)

      const receipt = validateCloudPageReceipt(JSON.parse(readFileSync(receiptPath, 'utf8')), 'sample-guide')
      expect(receipt.channel).toBe('next')

      // Refuses non-empty output directory on subsequent invocation
      const rerun = runCli(['cloud-docs', 'build', '--root', fixturesRoot, '--out', outDir])
      expect(rerun.status).toBe(1)
      expect(rerun.stderr).toContain('empty or absent')

      // Fails without touching absent outDir on invalid page
      const brokenRoot = join(outBase, 'broken')
      mkdirSync(join(brokenRoot, 'pages/bad-link'), { recursive: true })
      writeFileSync(join(brokenRoot, 'Variables.json'), '{}')
      writeFileSync(
        join(brokenRoot, 'pages/bad-link/page.yaml'),
        'schema_version: 1\npublish:\n  - manual: guides\n    path: bad-link\n',
      )
      writeFileSync(join(brokenRoot, 'pages/bad-link/source.md'), '# Broken\n\n[Missing](./nope)\n')
      const absentOut = join(outBase, 'should-not-exist')
      const failedBuild = runCli(['cloud-docs', 'build', '--root', brokenRoot, '--out', absentOut, '--json'])
      expect(failedBuild.status).toBe(1)
      expect(existsSync(absentOut)).toBe(false)
      expect(JSON.parse(failedBuild.stdout).errors[0].code).toBe('CLOUD_BROKEN_LINK')
    } finally {
      rmSync(outBase, { recursive: true, force: true })
    }
  })

  it('runs cloud-docs check & build against config/guides/en without --shared-config (with and without --repository-root)', () => {
    const repoBase = realpathSync(mkdtempSync(join(tmpdir(), 'cloud-repo-layout-')))
    try {
      const cloudRoot = join(repoBase, 'cloud-docs/guides')
      const configDir = join(repoBase, 'config/guides/en')
      mkdirSync(join(cloudRoot, 'pages/repo-guide'), { recursive: true })
      mkdirSync(configDir, { recursive: true })
      writeFileSync(join(configDir, 'Variables.json'), JSON.stringify({ product_name: 'Zilliz Cloud' }))
      writeFileSync(
        join(cloudRoot, 'pages/repo-guide/page.yaml'),
        `schema_version: 1
publish:
  - manual: guides
    path: get-started/repo-guide
`,
      )
      writeFileSync(
        join(cloudRoot, 'pages/repo-guide/source.md'),
        `# Repo Layout Guide

Connect to {{var.product_name}}.
`,
      )

      // 1. Without --shared-config and without --repository-root (cwd is worktree root)
      const checkNoRepoFlag = runCli(['cloud-docs', 'check', '--root', cloudRoot, '--json'])
      expect(checkNoRepoFlag.status, checkNoRepoFlag.stderr).toBe(0)
      const checkJson = JSON.parse(checkNoRepoFlag.stdout)
      expect(checkJson.ok).toBe(true)
      expect(checkJson.pages.map((p: { pageId: string }) => p.pageId)).toEqual(['repo-guide'])

      // 2. Without --shared-config and with explicit --repository-root
      const outDir = join(repoBase, 'dist')
      const buildWithRepoFlag = runCli([
        'cloud-docs',
        'build',
        '--root',
        cloudRoot,
        '--repository-root',
        repoBase,
        '--out',
        outDir,
        '--json',
      ])
      expect(buildWithRepoFlag.status, buildWithRepoFlag.stderr).toBe(0)
      const mdxText = readFileSync(join(outDir, 'guides/get-started/repo-guide.mdx'), 'utf8')
      expect(mdxText).toContain('Connect to Zilliz Cloud.')
      expect(mdxText).toContain('token: cloud-repo-guide')

      // 3. SHARED_CONFIG_LEGACY_DRIFT is caught when both config/guides/en and shared-docs/guides carry Variables.json
      mkdirSync(join(repoBase, 'shared-docs/guides'), { recursive: true })
      writeFileSync(join(repoBase, 'shared-docs/guides/Variables.json'), '{}')
      const driftRes = runCli(['cloud-docs', 'check', '--root', cloudRoot, '--json'])
      expect(driftRes.status).toBe(1)
      const driftJson = JSON.parse(driftRes.stdout)
      expect(driftJson.errors.some((e: { code: string }) => e.code === 'SHARED_CONFIG_LEGACY_DRIFT')).toBe(true)
    } finally {
      rmSync(repoBase, { recursive: true, force: true })
    }
  })

  it('runs image upload --dry-run --json via cli-main for both en and zh-CN returning an array', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cloud-img-cli-'))
    try {
      const imgPath = join(dir, 'sample.png')
      writeFileSync(imgPath, Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 1, 2]))

      const enRes = runCli(['image', 'upload', imgPath, '--site', 'en', '--dry-run', '--json'])
      expect(enRes.status, enRes.stderr).toBe(0)
      const enJson = JSON.parse(enRes.stdout)
      expect(Array.isArray(enJson)).toBe(true)
      expect(enJson).toHaveLength(1)
      expect(enJson[0]).toMatchObject({
        file: imgPath,
        site: 'en',
        uploaded: false,
      })
      expect(enJson[0].url).toMatch(
        /^https:\/\/zdoc-images\.s3\.us-west-2\.amazonaws\.com\/shared\/[a-f0-9]{64}\.png$/,
      )

      const zhRes = runCli(['image', 'upload', imgPath, '--site', 'zh-CN', '--dry-run', '--json'])
      expect(zhRes.status, zhRes.stderr).toBe(0)
      const zhJson = JSON.parse(zhRes.stdout)
      expect(Array.isArray(zhJson)).toBe(true)
      expect(zhJson).toHaveLength(1)
      expect(zhJson[0]).toMatchObject({
        file: imgPath,
        site: 'zh-CN',
        uploaded: false,
      })
      expect(zhJson[0].url).toMatch(/^https:\/\/zdoc-images\.zilliz\.com\.cn\/shared\/[a-f0-9]{64}\.png$/)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
