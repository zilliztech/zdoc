// @vitest-environment node
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { parseCloudPrCheckArgs, runPrCheck } from '../commands/pr-check.ts'

const repoRoot = resolve(import.meta.dirname, '../../../../..')
const cliEntry = resolve(repoRoot, 'scripts/docs-tooling.js')
const tempDirs: string[] = []

function makeTempDir(prefix: string): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)))
  tempDirs.push(dir)
  return dir
}

function git(cwd: string, args: string[]): string {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'Test Author',
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test Committer',
      GIT_COMMITTER_EMAIL: 'test@example.com',
    },
  }).trim()
}

function writeFiles(root: string, files: Record<string, string | Uint8Array>): void {
  for (const [relPath, content] of Object.entries(files)) {
    const abs = join(root, relPath)
    mkdirSync(dirname(abs), { recursive: true })
    writeFileSync(abs, content)
  }
}

function setupCloudRepo(
  baseFiles: Record<string, string | Uint8Array>,
  headFiles: Record<string, string | Uint8Array>,
) {
  const repoDir = makeTempDir('cloud-pr-check-repo-')
  git(repoDir, ['init', '--initial-branch=master'])
  writeFiles(repoDir, {
    'config/guides/en/Variables.json': JSON.stringify({ product_name: 'Zilliz Cloud' }),
    ...baseFiles,
  })
  git(repoDir, ['add', '.'])
  git(repoDir, ['commit', '-m', 'base'])
  const baseSha = git(repoDir, ['rev-parse', 'HEAD'])

  git(repoDir, ['checkout', '-b', 'feat/cloud-pr'])
  writeFiles(repoDir, headFiles)
  git(repoDir, ['add', '.'])
  git(repoDir, ['commit', '-m', 'pr change'])
  const headSha = git(repoDir, ['rev-parse', 'HEAD'])

  return { repoDir, baseSha, headSha }
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  }
})

describe('cloud-docs pr-check command', () => {
  it('passes valid text/CDN-image PRs and emits dual-manual x dual-channel preview artifacts', async () => {
    const cdnUrl = 'https://zdoc-images.s3.us-west-2.amazonaws.com/shared/0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef.png'
    const { repoDir, baseSha, headSha } = setupCloudRepo(
      {},
      {
        'cloud-docs/guides/pages/sample-page/page.yaml': `schema_version: 1
publish:
  - manual: guides
    path: tutorials/sample-page
  - manual: guides-byoc
    path: tutorials/sample-page
`,
        'cloud-docs/guides/pages/sample-page/source.md': `# Sample Page

Use {{var.product_name}} cleanly.

![Diagram](${cdnUrl})

<NextChannel action="exclude">
Current channel text.
</NextChannel>

<NextChannel action="include">
Next channel text.
</NextChannel>
`,
      },
    )

    const previewOut = join(makeTempDir('cloud-preview-'), 'out')
    const stdout: string[] = []
    const stderr: string[] = []
    const checkedUrls: string[] = []

    const options = parseCloudPrCheckArgs([
      '--base', baseSha,
      '--head', headSha,
      '--root', join(repoDir, 'cloud-docs/guides'),
      '--repository-root', repoDir,
      '--preview-out', previewOut,
    ])

    const exitCode = await runPrCheck(
      {
        ...options,
        fetchImpl: async url => {
          checkedUrls.push(String(url))
          return { ok: true, status: 200, headers: { get: () => 'image/png' } }
        },
      },
      text => stdout.push(text),
      text => stderr.push(text),
    )

    expect(exitCode, stderr.join('')).toBe(0)
    expect(checkedUrls).toEqual([cdnUrl])

    const guidesCurrent = readFileSync(join(previewOut, 'guides/current/sample-page.mdx'), 'utf8')
    const guidesNext = readFileSync(join(previewOut, 'guides/next/sample-page.mdx'), 'utf8')
    const byocCurrent = readFileSync(join(previewOut, 'guides-byoc/current/sample-page.mdx'), 'utf8')
    const byocNext = readFileSync(join(previewOut, 'guides-byoc/next/sample-page.mdx'), 'utf8')

    expect(guidesCurrent).toContain('Current channel text.')
    expect(guidesCurrent).not.toContain('Next channel text.')
    expect(guidesNext).toContain('Next channel text.')
    expect(guidesNext).not.toContain('Current channel text.')
    expect(byocCurrent).toContain('| BYOC')
    expect(byocNext).toContain('| BYOC')

    const report = JSON.parse(readFileSync(join(previewOut, 'report.json'), 'utf8'))
    expect(report.ok).toBe(true)
    expect(report.pages).toHaveLength(1)
    expect(report.pages[0].manuals).toHaveLength(2)
    expect(existsSync(join(previewOut, 'summary.md'))).toBe(true)
  })

  it('blocks CLOUD_LOCAL_IMAGE_FORBIDDEN, CLOUD_UNTRUSTED_IMAGE_URL, CLOUD_IMAGE_UNREACHABLE, and CLOUD_FORK_IMAGE_OFFLOAD_UNSUPPORTED', async () => {
    const validYaml = `schema_version: 1
publish:
  - manual: guides
    path: tutorials/bad-page
`
    // 1. Local image path + binary image + fork flag -> CLOUD_LOCAL_IMAGE_FORBIDDEN & CLOUD_FORK_IMAGE_OFFLOAD_UNSUPPORTED
    const localRepo = setupCloudRepo(
      {},
      {
        'cloud-docs/guides/pages/bad-page/page.yaml': validYaml,
        'cloud-docs/guides/pages/bad-page/source.md': '# Bad\n\n![Local](assets/local.png)\n',
        'cloud-docs/guides/pages/bad-page/assets/local.png': Uint8Array.from([0x89, 0x50, 0x4e, 0x47]),
      },
    )
    const localStdout: string[] = []
    const localExit = await runPrCheck(
      {
        root: join(localRepo.repoDir, 'cloud-docs/guides'),
        repositoryRoot: localRepo.repoDir,
        base: localRepo.baseSha,
        head: localRepo.headSha,
        fork: true,
        json: true,
      },
      text => localStdout.push(text),
    )
    expect(localExit).toBe(1)
    const localCodes = JSON.parse(localStdout.join('')).errors.map((e: { code: string }) => e.code)
    expect(localCodes).toContain('CLOUD_LOCAL_IMAGE_FORBIDDEN')
    expect(localCodes).toContain('CLOUD_FORK_IMAGE_OFFLOAD_UNSUPPORTED')

    // 2. Untrusted image URL -> CLOUD_UNTRUSTED_IMAGE_URL
    const untrustedRepo = setupCloudRepo(
      {},
      {
        'cloud-docs/guides/pages/bad-page/page.yaml': validYaml,
        'cloud-docs/guides/pages/bad-page/source.md': '# Bad\n\n![Untrusted](https://evil.example.com/pic.png)\n',
      },
    )
    const untrustedStdout: string[] = []
    const untrustedExit = await runPrCheck(
      {
        root: join(untrustedRepo.repoDir, 'cloud-docs/guides'),
        repositoryRoot: untrustedRepo.repoDir,
        base: untrustedRepo.baseSha,
        head: untrustedRepo.headSha,
        json: true,
      },
      text => untrustedStdout.push(text),
    )
    expect(untrustedExit).toBe(1)
    const untrustedCodes = JSON.parse(untrustedStdout.join('')).errors.map((e: { code: string }) => e.code)
    expect(untrustedCodes).toContain('CLOUD_UNTRUSTED_IMAGE_URL')

    // 3. Added trusted URL returning 404 -> CLOUD_IMAGE_UNREACHABLE (existing unchanged URL is NOT re-checked)
    const existingUrl = 'https://zdoc-images.s3.us-west-2.amazonaws.com/shared/0000000000000000000000000000000000000000000000000000000000000000.png'
    const newBrokenUrl = 'https://zdoc-images.s3.us-west-2.amazonaws.com/shared/ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff.png'
    const reachRepo = setupCloudRepo(
      {
        'cloud-docs/guides/pages/bad-page/page.yaml': validYaml,
        'cloud-docs/guides/pages/bad-page/source.md': `# Page\n\n![Existing](${existingUrl})\n`,
      },
      {
        'cloud-docs/guides/pages/bad-page/source.md': `# Page\n\n![Existing](${existingUrl})\n\n![New](${newBrokenUrl})\n`,
      },
    )
    const reachStdout: string[] = []
    const reachChecked: string[] = []
    const reachExit = await runPrCheck(
      {
        root: join(reachRepo.repoDir, 'cloud-docs/guides'),
        repositoryRoot: reachRepo.repoDir,
        base: reachRepo.baseSha,
        head: reachRepo.headSha,
        json: true,
        fetchImpl: async url => {
          reachChecked.push(String(url))
          return { ok: false, status: 404, headers: { get: () => 'text/plain' } }
        },
      },
      text => reachStdout.push(text),
    )
    expect(reachExit).toBe(1)
    expect(reachChecked).toEqual([newBrokenUrl])
    const reachReport = JSON.parse(reachStdout.join(''))
    expect(reachReport.errors.map((e: { code: string }) => e.code)).toContain('CLOUD_IMAGE_UNREACHABLE')
  })

  it('emits prominent PUBLISH_PATH_CHANGED warning when publish[].path changes on an existing page', async () => {
    const { repoDir, baseSha, headSha } = setupCloudRepo(
      {
        'cloud-docs/guides/pages/path-page/page.yaml': `schema_version: 1
publish:
  - manual: guides
    path: tutorials/old-path
`,
        'cloud-docs/guides/pages/path-page/source.md': '# Path Page\n\nContent.\n',
      },
      {
        'cloud-docs/guides/pages/path-page/page.yaml': `schema_version: 1
publish:
  - manual: guides
    path: tutorials/new-path
`,
      },
    )

    const previewOut = join(makeTempDir('cloud-path-warn-'), 'out')
    const stderr: string[] = []
    const exitCode = await runPrCheck(
      {
        root: join(repoDir, 'cloud-docs/guides'),
        repositoryRoot: repoDir,
        base: baseSha,
        head: headSha,
        previewOut,
      },
      () => {},
      text => stderr.push(text),
    )

    expect(exitCode).toBe(0)
    expect(stderr.join('')).toContain('PUBLISH_PATH_CHANGED')
    const summaryMd = readFileSync(join(previewOut, 'summary.md'), 'utf8')
    expect(summaryMd).toContain('tutorials/old-path')
    expect(summaryMd).toContain('tutorials/new-path')
    expect(summaryMd).toContain('ja-JP')

    // Regression: symlinked parent directory (like macOS /var -> /private/var) still resolves repo-relative git paths cleanly
    const symlinkContainer = makeTempDir('cloud-path-symlink-parent-')
    const symlinkRepo = join(symlinkContainer, 'linked-repo')
    symlinkSync(repoDir, symlinkRepo)
    const symlinkStderr: string[] = []
    const symlinkExit = await runPrCheck(
      {
        root: join(symlinkRepo, 'cloud-docs/guides'),
        repositoryRoot: symlinkRepo,
        base: baseSha,
        head: headSha,
      },
      () => {},
      text => symlinkStderr.push(text),
    )
    expect(symlinkExit).toBe(0)
    expect(symlinkStderr.join('')).toContain('PUBLISH_PATH_CHANGED')
  })

  it('passes cleanly via cli-main when cloud-docs/guides root is missing', () => {
    const dir = makeTempDir('cloud-pr-missing-root-')
    writeFiles(dir, {
      'config/guides/en/Variables.json': '{"product_name":"Zilliz Cloud"}\n',
    })
    const res = spawnSync(
      process.execPath,
      [
        cliEntry,
        'cloud-docs',
        'pr-check',
        '--root',
        join(dir, 'cloud-docs/guides'),
        '--repository-root',
        dir,
        '--json',
      ],
      { cwd: repoRoot, encoding: 'utf8', env: process.env },
    )
    expect(res.status, res.stderr).toBe(0)
    const parsed = JSON.parse(res.stdout)
    expect(parsed.ok).toBe(true)
    expect(parsed.skipped_reason).toBe('root-missing')
  })
})
