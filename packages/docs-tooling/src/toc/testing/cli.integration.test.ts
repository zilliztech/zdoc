// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { loadSidebarJsFile, parseSidebarJsModuleText, readDevSidebarBundle } from '../adapters/dev-sidebar-reader.ts'
import { normalizeTocRootPosix, readTocSiteFromGitRef, resolveGitCommitRef } from '../adapters/git-reader.ts'
import { parseTocBuildArgs, runTocBuild } from '../commands/build.ts'
import { parseTocExportFeishuArgs, runTocExportFeishu } from '../commands/export-feishu.ts'
import { parseTocPrDiffArgs, runTocPrDiff } from '../commands/pr-diff.ts'
import { parseTocValidateArgs, runTocValidate } from '../commands/validate.ts'

const require = createRequire(import.meta.url)
const { detectTocChanges } = require('../adapters/detect-changes.cjs') as {
  detectTocChanges: (
    env?: Record<string, string | undefined>,
    cwd?: string,
  ) => { changed: boolean; changedCount: number; changedPaths: string[]; comparisonBase: string }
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
    expect(res1).toEqual({ changed: false, changedCount: 0, changedPaths: [], comparisonBase: baseSha })
    const out1Text = readFileSync(githubOut1, 'utf8')
    expect(out1Text).toContain('changed=false\n')
    expect(out1Text).toContain(`comparison_base=${baseSha}\n`)

    // Watched TOC change -> changed=true
    mkdirSync(join(repo, 'toc/en/guides'), { recursive: true })
    writeFileSync(join(repo, 'toc/en/guides/index.yaml'), 'sections: []\n')
    git('add', 'toc/en/guides/index.yaml')
    git('commit', '-q', '-m', 'add toc index')
    const tocSha = git('rev-parse', 'HEAD')

    const githubOut2 = join(repo, '.gh-out-2')
    writeFileSync(githubOut2, '')
    const res2 = detectTocChanges({ SOURCE_SHA: tocSha, BASE_SHA: baseSha, GITHUB_OUTPUT: githubOut2 }, repo)
    expect(res2).toEqual({
      changed: true,
      changedCount: 1,
      changedPaths: ['toc/en/guides/index.yaml'],
      comparisonBase: baseSha,
    })
    const out2Text = readFileSync(githubOut2, 'utf8')
    expect(out2Text).toContain('changed=true\n')
    expect(out2Text).toContain(`comparison_base=${baseSha}\n`)

    const configs = [
      'cloud-docs/guides/pages/cloud/page.yaml',
      'localized-docs/zh-CN/guides/pages/local/page.yaml',
      'shared-docs/guides/pages/shared/page.yaml',
    ]
    for (const file of configs) {
      mkdirSync(join(repo, file, '..'), { recursive: true })
      writeFileSync(join(repo, file), 'schema_version: 1\n')
    }
    const body = 'localized-docs/zh-CN/guides/pages/local/source.md'
    writeFileSync(join(repo, body), '# 正文\n')
    git('add', ...configs, body)
    git('commit', '-q', '-m', 'change page configs only')
    const changed = detectTocChanges({ SOURCE_SHA: git('rev-parse', 'HEAD'), BASE_SHA: tocSha }, repo)
    expect(changed.changedPaths).toEqual(configs)

    const configSha = git('rev-parse', 'HEAD')
    const core = 'packages/docs-tooling/src/localized-docs/core'
    const publishInputs = ['config.ts', 'legacy-publish.ts', 'publish.ts'].map(name => `${core}/${name}`)
    mkdirSync(join(repo, core), { recursive: true })
    for (const file of [...publishInputs, `${core}/draft.ts`]) {
      writeFileSync(join(repo, file), 'export {}\n')
    }
    git('add', core)
    git('commit', '-q', '-m', 'change localized tooling without editing page.yaml or toc/')
    const tooling = detectTocChanges({ SOURCE_SHA: git('rev-parse', 'HEAD'), BASE_SHA: configSha }, repo)
    expect(tooling.changedPaths).toEqual(publishInputs)
  })

  it('runs toc pr-diff directly against a Git base ref via ls-tree/show, emits annotations + summary, skips absent base sites, and rejects malformed refs', async () => {
    const repo = makeTempDir('toc-pr-diff-cli-')
    const git = (...args: string[]) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim()
    git('init', '-q')
    git('config', 'user.email', 'test@example.invalid')
    git('config', 'user.name', 'Test')

    // Bootstrap commit before toc/ existed -> readTocSiteFromGitRef returns exists: false
    writeFileSync(join(repo, 'README.md'), 'init\n')
    git('add', 'README.md')
    git('commit', '-q', '-m', 'bootstrap without toc')
    const bootstrapSha = git('rev-parse', 'HEAD')
    expect(
      readTocSiteFromGitRef({
        repositoryRoot: repo,
        baseCommitSha: bootstrapSha,
        site: 'en',
        tocRootPosix: 'toc',
      }),
    ).toEqual({ exists: false, errors: [] })

    // Base commit: only EN TOC exists (no zh-CN TOC yet) plus a symlink inside toc/en/guides/
    mkdirSync(join(repo, 'toc/en/guides'), { recursive: true })
    writeFileSync(
      join(repo, 'toc/en/guides/index.yaml'),
      'sections:\n  - { group: Get Started, file: get-started.yaml }\nextra_sidebars:\n  releasesSidebar: releases.yaml\n',
    )
    writeFileSync(
      join(repo, 'toc/en/guides/get-started.yaml'),
      'pages:\n  - quick-start\n  - { page: promoted-page, channel: next }\n',
    )
    writeFileSync(join(repo, 'toc/en/guides/releases.yaml'), 'pages:\n  - release-2611\n')
    symlinkSync('get-started.yaml', join(repo, 'toc/en/guides/ignored-link.yaml'))
    git('add', '.')
    git('commit', '-q', '-m', 'base en toc with symlink')
    const baseSha = git('rev-parse', 'HEAD')

    // Verify git-reader skips 120000 symlink blobs cleanly and loads regular YAML blobs
    const baseRead = readTocSiteFromGitRef({
      repositoryRoot: repo,
      baseCommitSha: baseSha,
      site: 'en',
      tocRootPosix: 'toc',
    })
    expect(baseRead.exists).toBe(true)
    expect(baseRead.errors).toEqual([])
    expect(baseRead.tree?.allYamlFiles).toEqual(['get-started.yaml', 'index.yaml', 'releases.yaml'])

    // Remove the symlink from head working tree so fs-reader stays symlink-free
    rmSync(join(repo, 'toc/en/guides/ignored-link.yaml'))

    // Head working tree: add brand-new current page, promote next page, add next-group page, add release page, and add brand-new zh-CN site
    writeFileSync(
      join(repo, 'toc/en/guides/get-started.yaml'),
      [
        'pages:',
        '  - { page: quick-start, label: Quickstart }',
        '  - promoted-page',
        '  - accidental-new-prod',
        '  - group: Next Preview',
        '    channel: next',
        '    pages:',
        '      - safe-next-page',
        '',
      ].join('\n'),
    )
    writeFileSync(join(repo, 'toc/en/guides/releases.yaml'), 'pages:\n  - release-2612\n  - release-2611\n')
    mkdirSync(join(repo, 'toc/zh-CN/guides'), { recursive: true })
    writeFileSync(
      join(repo, 'toc/zh-CN/guides/index.yaml'),
      'sections:\n  - { group: 从这里开始, file: get-started.yaml }\n',
    )
    writeFileSync(join(repo, 'toc/zh-CN/guides/get-started.yaml'), 'pages:\n  - zh-quick-start\n')

    const summaryPath = join(repo, 'step-summary.md')
    let stdout = ''
    let stderr = ''
    const code = await runTocPrDiff(
      parseTocPrDiffArgs([
        '--site',
        'all',
        '--base-ref',
        baseSha,
        '--toc-root',
        'toc',
        '--repository-root',
        repo,
        '--emit-github-annotations',
        '--summary-file',
        summaryPath,
      ]),
      text => {
        stdout += text
      },
      text => {
        stderr += text
      },
    )

    expect(code).toBe(0)
    expect(stderr).toBe('')
    expect(stdout).toContain(
      '::warning file=toc/en/guides/get-started.yaml,line=4,title=New page publishes directly to Production (current)::Page "accidental-new-prod"',
    )
    expect(stdout).toContain(
      '::warning file=toc/en/guides/releases.yaml,line=2,title=New page publishes directly to Production (current)::Page "release-2612"',
    )
    expect(stdout).not.toContain('promoted-page')
    expect(stdout).not.toContain('safe-next-page')
    expect(stdout).toContain('new_current=2 promoted=1 skipped=zh-CN(missing-base)')

    const summaryMd = readFileSync(summaryPath, 'utf8')
    expect(summaryMd).toContain('#### New Production Pages (2)')
    expect(summaryMd).toContain('`accidental-new-prod`')
    expect(summaryMd).toContain('`release-2612`')
    expect(summaryMd).toContain('#### Promoted to Production (1)')
    expect(summaryMd).toContain('`promoted-page`')
    expect(summaryMd).toContain('- `zh-CN`: no base TOC at base commit')

    // JSON mode returns structured report with typed skippedSites
    let jsonOut = ''
    const jsonCode = await runTocPrDiff(
      parseTocPrDiffArgs(['--site', 'all', '--base-ref', baseSha, '--toc-root', 'toc', '--repository-root', repo, '--json']),
      text => {
        jsonOut += text
      },
    )
    expect(jsonCode).toBe(0)
    expect(JSON.parse(jsonOut)).toMatchObject({
      baseRef: baseSha,
      newCurrentCount: 2,
      promotedToCurrentCount: 1,
      skippedSites: [{ site: 'zh-CN', reason: 'missing-base' }],
    })

    // Invalid head YAML records invalid-head skip reason and summary does NOT claim clean 0 findings
    writeFileSync(join(repo, 'toc/en/guides/index.yaml'), 'not_valid: [unclosed\n')
    const invalidHeadSummary = join(repo, 'invalid-head-summary.md')
    let invalidHeadOut = ''
    let invalidHeadErr = ''
    const invalidHeadCode = await runTocPrDiff(
      parseTocPrDiffArgs([
        '--site',
        'en',
        '--base-ref',
        baseSha,
        '--toc-root',
        'toc',
        '--repository-root',
        repo,
        '--summary-file',
        invalidHeadSummary,
        '--json',
      ]),
      text => {
        invalidHeadOut += text
      },
      text => {
        invalidHeadErr += text
      },
    )
    expect(invalidHeadCode).toBe(0)
    expect(invalidHeadErr).toContain('[toc pr-diff] Skipping head en:')
    expect(JSON.parse(invalidHeadOut)).toMatchObject({
      sites: [],
      skippedSites: [{ site: 'en', reason: 'invalid-head' }],
    })
    const invalidHeadMd = readFileSync(invalidHeadSummary, 'utf8')
    expect(invalidHeadMd).toContain('Unable to compare any TOC sites against base')
    expect(invalidHeadMd).not.toContain('No new production (`current`) pages detected')
    expect(invalidHeadMd).toContain('head TOC could not be loaded or parsed')

    // When --toc-root is '.' (tocRootPosix === ''), annotations emit en/guides/... without a false toc/ prefix
    const dotRepo = makeTempDir('toc-pr-diff-dot-root-')
    const dotGit = (...args: string[]) => execFileSync('git', args, { cwd: dotRepo, encoding: 'utf8' }).trim()
    dotGit('init', '-q')
    dotGit('config', 'user.email', 'test@example.invalid')
    dotGit('config', 'user.name', 'Test')
    mkdirSync(join(dotRepo, 'en/guides'), { recursive: true })
    writeFileSync(join(dotRepo, 'en/guides/index.yaml'), 'sections:\n  - { group: Start, file: start.yaml }\n')
    writeFileSync(join(dotRepo, 'en/guides/start.yaml'), 'pages:\n  - intro\n')
    dotGit('add', '.')
    dotGit('commit', '-q', '-m', 'dot root base')
    const dotBaseSha = dotGit('rev-parse', 'HEAD')
    writeFileSync(join(dotRepo, 'en/guides/start.yaml'), 'pages:\n  - intro\n  - added-page\n')
    let dotOut = ''
    const dotCode = await runTocPrDiff(
      parseTocPrDiffArgs([
        '--site',
        'en',
        '--base-ref',
        dotBaseSha,
        '--toc-root',
        '.',
        '--repository-root',
        dotRepo,
        '--emit-github-annotations',
      ]),
      text => {
        dotOut += text
      },
    )
    expect(dotCode).toBe(0)
    expect(dotOut).toContain('::warning file=en/guides/start.yaml,line=3,')
    expect(dotOut).not.toContain('file=toc/en/guides/start.yaml')

    // git-reader helper validation: resolveGitCommitRef & normalizeTocRootPosix
    expect(normalizeTocRootPosix(repo, '.')).toBe('')
    expect(normalizeTocRootPosix(repo, 'toc/')).toBe('toc')
    expect(() => normalizeTocRootPosix(repo, '../outside')).toThrow(/must resolve inside repository root/)
    expect(() => resolveGitCommitRef(repo, '--all')).toThrow(/Invalid --base-ref/)
    expect(() => resolveGitCommitRef(repo, '-foo')).toThrow(/Invalid --base-ref/)
    expect(() => resolveGitCommitRef(repo, 'bad ref with space')).toThrow(/Invalid --base-ref/)
    expect(() => resolveGitCommitRef(repo, 'nonexistent-ref-999')).toThrow(/Unable to resolve --base-ref/)

    // Malformed CLI invocations and bad git refs fail with exit code 2 / parse error
    expect(() => parseTocPrDiffArgs(['--site', 'all'])).toThrow(/Missing required option --base-ref/)
    expect(() => parseTocPrDiffArgs(['--base-ref', '-evil'])).toThrow(/Invalid --base-ref/)
    let badRefErr = ''
    const badRefCode = await runTocPrDiff(
      parseTocPrDiffArgs(['--site', 'all', '--base-ref', 'nonexistent-ref-12345', '--repository-root', repo]),
      () => {},
      text => {
        badRefErr += text
      },
    )
    expect(badRefCode).toBe(2)
    expect(badRefErr).toContain('Unable to resolve --base-ref')
  })

  it('rejects executable JS in .sidebar.js files and rejects symlinked intermediate directories in devRoot', async () => {
    expect(() =>
      parseSidebarJsModuleText("module.exports = (() => { throw new Error('executed'); })()", 'evil.sidebar.js'),
    ).toThrow(/static JSON payload/)
    expect(() =>
      parseSidebarJsModuleText("const fs = require('node:fs'); module.exports = []", 'evil2.sidebar.js'),
    ).toThrow(/static JSON payload/)

    // Valid strict JSON with 'use strict' banner parses cleanly
    expect(
      parseSidebarJsModuleText("'use strict'\n\nmodule.exports = [\n  {\"type\":\"doc\",\"id\":\"a\",\"label\":\"A\"}\n];\n", 'ok.sidebar.js'),
    ).toEqual([{ type: 'doc', id: 'a', label: 'A' }])

    // Symlinked intermediate directory inside devRoot must be rejected
    const workspace = makeTempDir('toc-dev-symlink-')
    const devRoot = join(workspace, 'dev')
    const outside = join(workspace, 'outside')
    mkdirSync(join(devRoot, 'generated/en'), { recursive: true })
    mkdirSync(outside, { recursive: true })
    writeFileSync(join(outside, 'guides.sidebar.js'), 'module.exports = []\n')
    writeFileSync(join(outside, 'guides-byoc.sidebar.js'), 'module.exports = []\n')
    symlinkSync(outside, join(devRoot, 'generated/en/sidebars'))

    await expect(readDevSidebarBundle({ devRoot, site: 'en' })).rejects.toThrow(/Symbolic link is forbidden/)
  })

  it('applies real overrideCategories from guides.json and guides-byoc.json plus sidebarLables.json when --include-legacy-overrides is passed', async () => {
    const workspace = makeTempDir('toc-legacy-overrides-')
    const devRoot = join(workspace, 'dev')
    const repoRoot = join(workspace, 'repo')
    const tocOut = join(workspace, 'toc-out')

    mkdirSync(join(devRoot, 'generated/en/sidebars'), { recursive: true })
    mkdirSync(join(devRoot, 'sidebar-overrides/en'), { recursive: true })
    mkdirSync(join(devRoot, 'packages/docs-tooling/src/lark/meta'), { recursive: true })
    mkdirSync(join(repoRoot, 'cloud-docs/guides/pages/byoc-intro'), { recursive: true })
    mkdirSync(join(repoRoot, 'cloud-docs/guides/pages/quick-start'), { recursive: true })

    writeFileSync(
      join(repoRoot, 'cloud-docs/guides/pages/byoc-intro/page.yaml'),
      'schema_version: 1\npublish:\n  - manual: guides-byoc\n    path: tutorials/deployment/byoc-intro\n',
    )
    writeFileSync(join(repoRoot, 'cloud-docs/guides/pages/byoc-intro/source.md'), '# BYOC Overview\n')
    writeFileSync(
      join(repoRoot, 'cloud-docs/guides/pages/quick-start/page.yaml'),
      'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/get-started/quickstarts/quick-start\n  - manual: guides-byoc\n    path: tutorials/get-started/quickstarts/quick-start\n',
    )
    writeFileSync(join(repoRoot, 'cloud-docs/guides/pages/quick-start/source.md'), '# Quickstart\n')

    writeFileSync(
      join(devRoot, 'sidebar-overrides/en/guides.json'),
      JSON.stringify({
        overrideCategories: {
          Quickstarts: { customProps: { icon: 'quickstarts' }, collapsed: true },
        },
      }),
    )
    writeFileSync(
      join(devRoot, 'sidebar-overrides/en/guides-byoc.json'),
      JSON.stringify({
        overrideCategories: {
          Deployment: { customProps: { icon: 'deploy-byoc' }, collapsed: true },
        },
      }),
    )
    writeFileSync(
      join(devRoot, 'packages/docs-tooling/src/lark/meta/sidebarLables.json'),
      JSON.stringify({
        'quick-start': 'Legacy Quickstart Label',
      }),
    )

    writeFileSync(
      join(devRoot, 'generated/en/sidebars/guides.sidebar.js'),
      `module.exports = ${JSON.stringify([
        {
          type: 'category',
          label: 'Get Started',
          key: 'category:tutorials/get-started',
          items: [
            {
              type: 'category',
              label: 'Quickstarts',
              key: 'category:tutorials/get-started/quickstarts',
              items: [
                {
                  type: 'doc',
                  id: 'tutorials/get-started/quickstarts/quick-start',
                  label: 'Quickstart',
                  key: 'doc:tutorials/get-started/quickstarts/quick-start',
                },
              ],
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
              type: 'category',
              label: 'Quickstarts',
              key: 'category:tutorials/get-started/quickstarts',
              items: [
                {
                  type: 'doc',
                  id: 'tutorials/get-started/quickstarts/quick-start',
                  label: 'Quickstart',
                  key: 'doc:tutorials/get-started/quickstarts/quick-start',
                },
              ],
            },
          ],
        },
      ])};\n`,
    )

    const exitCode = await runTocExportFeishu(
      parseTocExportFeishuArgs([
        '--site',
        'en',
        '--dev-root',
        devRoot,
        '--out',
        tocOut,
        '--repository-root',
        repoRoot,
        '--include-legacy-overrides',
      ]),
      () => {},
      () => {},
    )
    expect(exitCode).toBe(0)
    const indexYaml = readFileSync(join(tocOut, 'index.yaml'), 'utf8')
    const getStartedYaml = readFileSync(join(tocOut, 'get-started.yaml'), 'utf8')
    expect(indexYaml).toContain('icon: deploy-byoc')
    expect(indexYaml).toContain('collapsed: true')
    expect(getStartedYaml).toContain('icon: quickstarts')
    expect(getStartedYaml).toContain('collapsed: true')
    expect(getStartedYaml).toContain('Legacy Quickstart Label')
  })

  it('refuses flat <tocRoot>/index.yaml fallback when --site all is requested', async () => {
    const workspace = makeTempDir('toc-flat-all-')
    const flatRoot = join(workspace, 'flat-toc')
    mkdirSync(flatRoot, { recursive: true })
    writeFileSync(join(flatRoot, 'index.yaml'), 'sections:\n  - { group: Get Started, file: get-started.yaml }\n')
    writeFileSync(join(flatRoot, 'get-started.yaml'), 'pages: []\n')

    let stdout = ''
    const code = await runTocValidate(
      parseTocValidateArgs(['--site', 'all', '--toc-root', flatRoot, '--repository-root', workspace, '--json']),
      text => {
        stdout += text
      },
    )
    expect(code).toBe(1)
    const report = JSON.parse(stdout)
    expect(report.ok).toBe(false)
    expect(report.errors.filter((e: { code: string }) => e.code === 'TOC_INDEX_FILE_MISMATCH')).toHaveLength(2)
  })
})
