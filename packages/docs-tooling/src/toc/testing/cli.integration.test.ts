// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { loadSidebarJsFile } from '../adapters/dev-sidebar-reader.ts'
import { parseTocBuildArgs, runTocBuild } from '../commands/build.ts'
import { parseTocExportFeishuArgs, runTocExportFeishu } from '../commands/export-feishu.ts'
import { parseTocValidateArgs, runTocValidate } from '../commands/validate.ts'

const require = createRequire(import.meta.url)
const { detectTocChanges } = require('../adapters/detect-changes.cjs') as {
  detectTocChanges: (
    env?: Record<string, string | undefined>,
    cwd?: string,
  ) => { changed: boolean; changedCount: number; changedPaths: string[] }
}

const tempDirs: string[] = []
function makeTempDir(prefix: string): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('toc CLI commands and detect-changes integration', () => {
  it('runs export-feishu -> validate -> build end-to-end and refuses non-empty or symlinked outputs', async () => {
    const workspace = makeTempDir('toc-cli-e2e-')
    const repoRoot = join(workspace, 'repo')
    const devRoot = join(workspace, 'dev')
    const tocOut = join(workspace, 'toc/en/guides')
    const buildOut = join(workspace, 'build-en')

    // Set up synthetic repo with 2 cloud-docs pages + ja-JP dictionary
    mkdirSync(join(repoRoot, 'cloud-docs/guides/pages/quick-start'), { recursive: true })
    writeFileSync(
      join(repoRoot, 'cloud-docs/guides/pages/quick-start/page.yaml'),
      `schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/get-started/quick-start\n  - manual: guides-byoc\n    path: tutorials/get-started/quick-start\n`,
    )
    writeFileSync(
      join(repoRoot, 'cloud-docs/guides/pages/quick-start/source.md'),
      `---\ntitle: "Quickstart"\n---\n\n# Quickstart\n\n## Overview\n\nHello.\n`,
    )

    mkdirSync(join(repoRoot, 'cloud-docs/guides/pages/byoc-intro'), { recursive: true })
    writeFileSync(
      join(repoRoot, 'cloud-docs/guides/pages/byoc-intro/page.yaml'),
      `schema_version: 1\npublish:\n  - manual: guides-byoc\n    path: tutorials/deployment/byoc-intro\n`,
    )
    writeFileSync(
      join(repoRoot, 'cloud-docs/guides/pages/byoc-intro/source.md'),
      `---\ntitle: "BYOC Overview"\n---\n\n# BYOC Overview\n`,
    )

    mkdirSync(join(repoRoot, 'config/translation'), { recursive: true })
    writeFileSync(
      join(repoRoot, 'config/translation/ja-JP-sidebar-labels.json'),
      JSON.stringify({
        schemaVersion: 1,
        labels: {
          'category:tutorials/deployment': 'デプロイ',
          'category:tutorials/get-started': 'はじめに',
          'ref:tutorials/get-started/quick-start-overview': '概要',
        },
      }),
    )

    // Set up synthetic devRoot sidebars
    mkdirSync(join(devRoot, 'generated/en/sidebars'), { recursive: true })
    writeFileSync(
      join(devRoot, 'generated/en/sidebars/guides.sidebar.js'),
      `module.exports = ${JSON.stringify([
        {
          type: 'category',
          label: 'Get Started',
          key: 'category:tutorials/get-started',
          items: [
            {
              type: 'doc',
              id: 'tutorials/get-started/quick-start',
              label: 'Quickstart',
              key: 'doc:tutorials/get-started/quick-start',
            },
            {
              type: 'link',
              href: '/docs/quick-start#overview',
              label: 'Overview Link',
              key: 'ref:tutorials/get-started/quick-start-overview',
            },
          ],
        },
      ])};\n`,
    )
    writeFileSync(
      join(devRoot, 'generated/en/sidebars/guides-byoc.sidebar.js'),
      `module.exports = ${JSON.stringify([
        {
          type: 'category',
          label: 'Deployment',
          key: 'category:tutorials/deployment',
          items: [
            {
              type: 'doc',
              id: 'tutorials/deployment/byoc-intro',
              label: 'BYOC Overview',
              key: 'doc:tutorials/deployment/byoc-intro',
            },
          ],
        },
        {
          type: 'category',
          label: 'Get Started',
          key: 'category:tutorials/get-started',
          items: [
            {
              type: 'doc',
              id: 'tutorials/get-started/quick-start',
              label: 'Quickstart',
              key: 'doc:tutorials/get-started/quick-start',
            },
            {
              type: 'link',
              href: '/docs/byoc/quick-start#overview',
              label: 'Overview Link',
              key: 'ref:tutorials/get-started/quick-start-overview',
            },
          ],
        },
      ])};\n`,
    )

    // 1. export-feishu
    let exportOut = ''
    const exportCode = await runTocExportFeishu(
      parseTocExportFeishuArgs([
        '--site',
        'en',
        '--dev-root',
        devRoot,
        '--out',
        tocOut,
        '--repository-root',
        repoRoot,
        '--json',
      ]),
      text => {
        exportOut += text
      },
    )
    expect(exportCode).toBe(0)
    expect(JSON.parse(exportOut)).toMatchObject({ ok: true, site: 'en' })
    expect(existsSync(join(tocOut, 'index.yaml'))).toBe(true)

    // Refuse overwriting non-empty output directory
    const overwriteCode = await runTocExportFeishu(
      { site: 'en', devRoot, out: tocOut, repositoryRoot: repoRoot },
      () => {},
      () => {},
    )
    expect(overwriteCode).toBe(1)

    // Refuse symlinked output path
    const realTarget = join(workspace, 'symlink-real')
    mkdirSync(realTarget, { recursive: true })
    const symlinkOut = join(workspace, 'symlink-out')
    symlinkSync(realTarget, symlinkOut)
    const symlinkCode = await runTocExportFeishu(
      { site: 'en', devRoot, out: symlinkOut, repositoryRoot: repoRoot },
      () => {},
      () => {},
    )
    expect(symlinkCode).toBe(1)

    // 2. validate
    let validateOut = ''
    const validateCode = await runTocValidate(
      parseTocValidateArgs([
        '--site',
        'en',
        '--toc-root',
        join(workspace, 'toc'),
        '--repository-root',
        repoRoot,
        '--check-orphans',
        '--json',
      ]),
      text => {
        validateOut += text
      },
    )
    expect(validateCode).toBe(0)
    expect(JSON.parse(validateOut)).toMatchObject({ ok: true, errors: [], warnings: [] })

    // 3. build
    let buildJson = ''
    const buildCode = await runTocBuild(
      parseTocBuildArgs([
        '--site',
        'en',
        '--toc-root',
        join(workspace, 'toc'),
        '--repository-root',
        repoRoot,
        '--out',
        buildOut,
        '--json',
      ]),
      text => {
        buildJson += text
      },
    )
    expect(buildCode).toBe(0)
    expect(JSON.parse(buildJson)).toMatchObject({
      ok: true,
      site: 'en',
      counts: { guidesSections: 1, guidesByocSections: 2, releasesItems: 0 },
    })

    const builtSaas = await loadSidebarJsFile(join(buildOut, 'guides.sidebar.js'))
    const builtByoc = await loadSidebarJsFile(join(buildOut, 'guides-byoc.sidebar.js'))
    const expectedSaas = await loadSidebarJsFile(join(devRoot, 'generated/en/sidebars/guides.sidebar.js'))
    const expectedByoc = await loadSidebarJsFile(join(devRoot, 'generated/en/sidebars/guides-byoc.sidebar.js'))
    expect(builtSaas).toEqual(expectedSaas)
    expect(builtByoc).toEqual(expectedByoc)
    expect(readFileSync(join(buildOut, 'release-channel-routes.txt'), 'utf8')).toBe('')
    expect(readFileSync(join(buildOut, 'release-channel-retired-routes.txt'), 'utf8')).toBe('')
  })

  it('detect-changes.cjs reports changed=true only for watched TOC paths and false for unrelated PRs', () => {
    const repo = makeTempDir('toc-detect-changes-')
    const git = (...args: string[]) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim()
    git('init', '-q')
    git('config', 'user.email', 'test@example.invalid')
    git('config', 'user.name', 'Test')

    writeFileSync(join(repo, 'README.md'), 'base\n')
    git('add', 'README.md')
    git('commit', '-q', '-m', 'base')
    const baseSha = git('rev-parse', 'HEAD')

    // Unrelated change -> changed=false
    writeFileSync(join(repo, 'README.md'), 'updated\n')
    git('add', 'README.md')
    git('commit', '-q', '-m', 'unrelated')
    const unrelatedSha = git('rev-parse', 'HEAD')

    const githubOut1 = join(repo, '.gh-out-1')
    writeFileSync(githubOut1, '')
    const res1 = detectTocChanges({ SOURCE_SHA: unrelatedSha, BASE_SHA: baseSha, GITHUB_OUTPUT: githubOut1 }, repo)
    expect(res1).toEqual({ changed: false, changedCount: 0, changedPaths: [] })
    expect(readFileSync(githubOut1, 'utf8')).toContain('changed=false\n')

    // Watched TOC change -> changed=true
    mkdirSync(join(repo, 'toc/en/guides'), { recursive: true })
    writeFileSync(join(repo, 'toc/en/guides/index.yaml'), 'sections: []\n')
    git('add', 'toc/en/guides/index.yaml')
    git('commit', '-q', '-m', 'add toc index')
    const tocSha = git('rev-parse', 'HEAD')

    const githubOut2 = join(repo, '.gh-out-2')
    writeFileSync(githubOut2, '')
    const res2 = detectTocChanges({ SOURCE_SHA: tocSha, BASE_SHA: baseSha, GITHUB_OUTPUT: githubOut2 }, repo)
    expect(res2).toEqual({ changed: true, changedCount: 1, changedPaths: ['toc/en/guides/index.yaml'] })
    expect(readFileSync(githubOut2, 'utf8')).toContain('changed=true\n')
  })
})
