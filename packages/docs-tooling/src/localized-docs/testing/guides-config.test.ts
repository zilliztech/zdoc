// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { SHARED_CONFIG_LEGACY_DRIFT } from '../../shared-docs/adapters/guides-config.ts'
import { readLocalizedGroup } from '../adapters/fs-reader.ts'
import { runCheck } from '../commands/check.ts'
import { runBuild } from '../commands/build.ts'

const dirs: string[] = []
function tempRepo(): string {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'localized-guides-config-'))
  dirs.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function write(root: string, rel: string, content = '') {
  const full = join(root, rel)
  mkdirSync(join(full, '..'), { recursive: true })
  writeFileSync(full, content)
}

function seedLocalizedPage(repo: string, sourceMd = '# 示例页面\n\n使用 {{var.product_name}}。\n') {
  const pageDir = 'localized-docs/zh-CN/guides/pages/sample-page'
  const sourceSha = createHash('sha256').update(sourceMd).digest('hex')
  write(repo, `${pageDir}/page.yaml`, 'schema_version: 1\nmode: manual\nen_source:\n  manual: guides\n  shared_page: sample-page\n')
  write(repo, `${pageDir}/source.md`, sourceMd)
  write(repo, `${pageDir}/.baseline.json`, JSON.stringify({
    schema_version: 1,
    page_id: 'sample-page',
    en_baseline: {
      manual: 'guides',
      shared_page: 'sample-page',
      dev_commit: 'a'.repeat(40),
      en_path: 'content/en/guides/sample-page.mdx',
      manifest_path: 'generated/en/manifests/shared-pages/guides/sample-page.json',
      file_sha256: 'b'.repeat(64),
      channels: { current_sha256: 'c'.repeat(64), next_sha256: 'd'.repeat(64) },
    },
    zh_reviewed: {
      source_sha256: sourceSha,
      reviewed_pr: 1,
      updated_at: '2026-01-01T00:00:00Z',
    },
    last_notified_en_sha: null,
    sections: [],
  }, null, 2))
}

describe('localized-docs shared config resolution & legacy drift', () => {
  it('resolves config/guides/zh-CN/Variables.json and falls back safely when config/guides/zh-CN/fragments/ is absent', async () => {
    const repo = tempRepo()
    write(repo, 'config/guides/zh-CN/Variables.json', '{"product_name":"Zilliz Cloud"}\n')
    seedLocalizedPage(repo)

    const group = await readLocalizedGroup({
      root: join(repo, 'localized-docs/zh-CN/guides'),
      repositoryRoot: repo,
    })
    expect(group.errors).toEqual([])
    expect(group.sharedConfigPath).toBe('config/guides/zh-CN')
    expect(group.hasFragmentsDir).toBe(false)
    expect(group.variables).toEqual({ product_name: 'Zilliz Cloud' })

    let stdout = ''
    let stderr = ''
    const checkStatus = await runCheck(
      { root: join(repo, 'localized-docs/zh-CN/guides'), repositoryRoot: repo },
      text => { stdout += text },
      text => { stderr += text },
    )
    expect(checkStatus, stderr).toBe(0)
    expect(stdout).toContain('[sample-page] status: ready')

    const outDir = join(repo, 'out')
    const buildStatus = await runBuild(
      { root: join(repo, 'localized-docs/zh-CN/guides'), out: outDir, repositoryRoot: repo },
      () => {},
      text => { stderr += text },
    )
    expect(buildStatus, stderr).toBe(0)
  })

  it('uses config/guides/zh-CN/fragments/ when present', async () => {
    const repo = tempRepo()
    write(repo, 'config/guides/zh-CN/Variables.json', '{"product_name":"Zilliz Cloud"}\n')
    write(repo, 'config/guides/zh-CN/fragments/tip.md', '片段内容：{{var.product_name}}\n')
    seedLocalizedPage(repo, '# 示例页面\n\n{{fragments/tip.md}}\n')

    const group = await readLocalizedGroup({
      root: join(repo, 'localized-docs/zh-CN/guides'),
      repositoryRoot: repo,
    })
    expect(group.errors).toEqual([])
    expect(group.hasFragmentsDir).toBe(true)

    let stderr = ''
    const status = await runCheck(
      { root: join(repo, 'localized-docs/zh-CN/guides'), repositoryRoot: repo },
      () => {},
      text => { stderr += text },
    )
    expect(status, stderr).toBe(0)
  })

  it('fails closed with SHARED_CONFIG_LEGACY_DRIFT when both config/guides/zh-CN/ and localized-docs/zh-CN/guides/ config exist', async () => {
    const repo = tempRepo()
    write(repo, 'config/guides/zh-CN/Variables.json', '{"product_name":"Zilliz Cloud"}\n')
    write(repo, 'localized-docs/zh-CN/guides/Variables.json', '{"product_name":"Legacy"}\n')
    seedLocalizedPage(repo)

    const group = await readLocalizedGroup({
      root: join(repo, 'localized-docs/zh-CN/guides'),
      repositoryRoot: repo,
    })
    expect(group.errors.some(err => err.code === SHARED_CONFIG_LEGACY_DRIFT)).toBe(true)

    let stderr = ''
    const checkStatus = await runCheck(
      { root: join(repo, 'localized-docs/zh-CN/guides'), repositoryRoot: repo },
      () => {},
      text => { stderr += text },
    )
    expect(checkStatus).toBe(1)
    expect(stderr).toContain(SHARED_CONFIG_LEGACY_DRIFT)
  })
})
