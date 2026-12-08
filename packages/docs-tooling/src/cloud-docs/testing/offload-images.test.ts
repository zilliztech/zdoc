// @vitest-environment node
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { OssLikeClient, S3LikeClient } from '../adapters/image-uploader.ts'
import { parseOffloadImagesArgs, runOffloadImages } from '../commands/offload-images.ts'

const repoRoot = resolve(import.meta.dirname, '../../../../..')
const cliEntry = resolve(repoRoot, 'scripts/docs-tooling.js')
const tempDirs: string[] = []

function makeTempDir(prefix: string): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)))
  tempDirs.push(dir)
  return dir
}

function sha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex')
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

function createFakeS3Client(shouldFail = false) {
  const objects = new Map<string, Uint8Array>()
  const client: S3LikeClient = {
    async send(command: unknown) {
      if (shouldFail) {
        throw new Error('Simulated S3 outage')
      }
      const cmd = command as { constructor?: { name?: string }; input?: { Key?: string; Body?: Uint8Array } }
      const name = cmd.constructor?.name
      const key = cmd.input?.Key ?? ''
      if (name === 'GetObjectCommand') {
        const stored = objects.get(key)
        if (!stored) {
          throw Object.assign(new Error('NoSuchKey'), { name: 'NoSuchKey', $metadata: { httpStatusCode: 404 } })
        }
        return { Body: { async transformToByteArray() { return stored } } }
      }
      if (name === 'PutObjectCommand') {
        objects.set(key, new Uint8Array(cmd.input?.Body ?? new Uint8Array()))
        return {}
      }
      throw new Error(`Unexpected S3 command ${name}`)
    },
  }
  return { client, objects }
}

function createFakeOssClient(shouldFail = false) {
  const objects = new Map<string, Uint8Array>()
  const client: OssLikeClient = {
    async get(key: string) {
      if (shouldFail) throw new Error('Simulated OSS outage')
      const stored = objects.get(key)
      if (!stored) throw Object.assign(new Error('NoSuchKey'), { status: 404, code: 'NoSuchKey' })
      return { content: Buffer.from(stored) }
    },
    async put(key: string, file: Buffer | Uint8Array) {
      if (shouldFail) throw new Error('Simulated OSS outage')
      objects.set(key, new Uint8Array(file))
      return {}
    },
  }
  return { client, objects }
}

function setupPrRepo(files: Record<string, string | Uint8Array>) {
  const workdir = makeTempDir('cloud-offload-repo-')
  git(workdir, ['init', '--initial-branch=master'])
  writeFileSync(join(workdir, 'README.md'), 'base\n', 'utf8')
  git(workdir, ['add', 'README.md'])
  git(workdir, ['commit', '-m', 'base'])
  const baseSha = git(workdir, ['rev-parse', 'HEAD'])

  git(workdir, ['checkout', '-b', 'feat/add-images'])
  for (const [relPath, content] of Object.entries(files)) {
    const abs = join(workdir, relPath)
    mkdirSync(dirname(abs), { recursive: true })
    writeFileSync(abs, content)
  }
  git(workdir, ['add', '.'])
  git(workdir, ['commit', '-m', 'add docs with local images'])
  const headSha = git(workdir, ['rev-parse', 'HEAD'])
  return { workdir, baseSha, headSha }
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  }
})

describe('cloud-docs offload-images command', () => {
  it('routes EN to S3 and ZH-CN to OSS, rewrites markdown, deletes local images + empty assets/, and writes summary', async () => {
    const enBytes = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 10, 20, 30])
    const zhBytes = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 40, 50, 60])
    const enDigest = sha256(enBytes)
    const zhDigest = sha256(zhBytes)

    const { workdir, baseSha, headSha } = setupPrRepo({
      'cloud-docs/guides/pages/sample/source.md':
        '# Sample\n\n![EN Shot](assets/en-shot.png "EN Title")\n\n```md\n![Keep](assets/en-shot.png)\n```\n',
      'cloud-docs/guides/pages/sample/assets/en-shot.png': enBytes,
      'localized-docs/zh-CN/guides/pages/sample/source.md':
        '# 示例\n\n<img src="assets/zh-shot.png" alt="中文截图" />\n',
      'localized-docs/zh-CN/guides/pages/sample/assets/zh-shot.png': zhBytes,
    })

    const fakeS3 = createFakeS3Client()
    const fakeOss = createFakeOssClient()
    const summaryOut = join(makeTempDir('cloud-offload-summary-'), 'summary.md')
    const stdout: string[] = []
    const stderr: string[] = []

    const options = parseOffloadImagesArgs([
      '--base', baseSha,
      '--head', headSha,
      '--site-map', 'auto',
      '--branch', 'feat/add-images',
      '--summary-out', summaryOut,
      '--repository-root', workdir,
    ])

    const exitCode = await runOffloadImages(
      {
        ...options,
        enBaseUrl: 'https://zdoc-images.s3.us-west-2.amazonaws.com',
        enBucket: 'test-bucket',
        zhCnBaseUrl: 'https://zdoc-images.zilliz.com.cn',
        s3Client: fakeS3.client,
        ossClient: fakeOss.client,
      },
      text => stdout.push(text),
      text => stderr.push(text),
    )

    expect(exitCode, stderr.join('')).toBe(0)
    expect(stderr).toEqual([])

    const expectedEnUrl = `https://zdoc-images.s3.us-west-2.amazonaws.com/shared/${enDigest}.png`
    const expectedZhUrl = `https://zdoc-images.zilliz.com.cn/shared/${zhDigest}.png`

    expect(fakeS3.objects.has(`shared/${enDigest}.png`)).toBe(true)
    expect(fakeOss.objects.has(`shared/${zhDigest}.png`)).toBe(true)

    const updatedEn = readFileSync(join(workdir, 'cloud-docs/guides/pages/sample/source.md'), 'utf8')
    expect(updatedEn).toContain(`![EN Shot](${expectedEnUrl} "EN Title")`)
    expect(updatedEn).toContain('![Keep](assets/en-shot.png)')

    const updatedZh = readFileSync(join(workdir, 'localized-docs/zh-CN/guides/pages/sample/source.md'), 'utf8')
    expect(updatedZh).toContain(`<img src="${expectedZhUrl}" alt="中文截图" />`)

    // Local images AND empty assets/ directories are removed
    expect(existsSync(join(workdir, 'cloud-docs/guides/pages/sample/assets'))).toBe(false)
    expect(existsSync(join(workdir, 'localized-docs/zh-CN/guides/pages/sample/assets'))).toBe(false)

    const summaryText = readFileSync(summaryOut, 'utf8')
    expect(summaryText).toContain(expectedEnUrl)
    expect(summaryText).toContain(expectedZhUrl)
    expect(summaryText).toContain('git fetch origin && git rebase origin/feat/add-images')
    expect(summaryText).toContain('single clean commit')
  })

  it('aborts atomically on PUBLISH_IMAGE_UPLOAD_FAILED without rewriting markdown or deleting any local image', async () => {
    const enBytes = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3])
    const zhBytes = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 4, 5, 6])
    const enMarkdown = '# Sample\n\n![EN](assets/en.png)\n'
    const zhMarkdown = '# 示例\n\n![ZH](assets/zh.png)\n'

    const { workdir, baseSha, headSha } = setupPrRepo({
      'cloud-docs/guides/pages/sample/source.md': enMarkdown,
      'cloud-docs/guides/pages/sample/assets/en.png': enBytes,
      'localized-docs/zh-CN/guides/pages/sample/source.md': zhMarkdown,
      'localized-docs/zh-CN/guides/pages/sample/assets/zh.png': zhBytes,
    })

    const fakeS3 = createFakeS3Client(false)
    const failingOss = createFakeOssClient(true)
    const stderr: string[] = []

    const exitCode = await runOffloadImages(
      {
        base: baseSha,
        head: headSha,
        repositoryRoot: workdir,
        enBaseUrl: 'https://zdoc-images.s3.us-west-2.amazonaws.com',
        enBucket: 'test-bucket',
        zhCnBaseUrl: 'https://zdoc-images.zilliz.com.cn',
        s3Client: fakeS3.client,
        ossClient: failingOss.client,
      },
      () => {},
      text => stderr.push(text),
    )

    expect(exitCode).toBe(1)
    expect(stderr.join('')).toContain('PUBLISH_IMAGE_UPLOAD_FAILED')
    expect(readFileSync(join(workdir, 'cloud-docs/guides/pages/sample/source.md'), 'utf8')).toBe(enMarkdown)
    expect(readFileSync(join(workdir, 'localized-docs/zh-CN/guides/pages/sample/source.md'), 'utf8')).toBe(zhMarkdown)
    expect(existsSync(join(workdir, 'cloud-docs/guides/pages/sample/assets/en.png'))).toBe(true)
    expect(existsSync(join(workdir, 'localized-docs/zh-CN/guides/pages/sample/assets/zh.png'))).toBe(true)
  })

  it('rejects orphaned unreferenced images and symlinks cleanly without uploading', async () => {
    const imgBytes = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 7, 8, 9])
    const { workdir, baseSha, headSha } = setupPrRepo({
      'cloud-docs/guides/pages/sample/source.md': '# Clean\n\nNo images here.\n',
      'cloud-docs/guides/pages/sample/assets/unused.png': imgBytes,
    })

    const stderr: string[] = []
    const exitCode = await runOffloadImages(
      {
        base: baseSha,
        head: headSha,
        repositoryRoot: workdir,
        dryRun: true,
      },
      () => {},
      text => stderr.push(text),
    )
    expect(exitCode).toBe(1)
    expect(stderr.join('')).toContain('CLOUD_ORPHANED_LOCAL_IMAGE')
    expect(stderr.join('')).toContain('unused.png')

    // Symlink rejection
    const symDir = makeTempDir('cloud-offload-symlink-')
    const targetImg = join(symDir, 'outside.png')
    writeFileSync(targetImg, imgBytes)
    mkdirSync(join(symDir, 'repo/cloud-docs/guides/pages/sample/assets'), { recursive: true })
    writeFileSync(join(symDir, 'repo/cloud-docs/guides/pages/sample/source.md'), '# Sym\n\n![Sym](assets/sym.png)\n')
    symlinkSync(targetImg, join(symDir, 'repo/cloud-docs/guides/pages/sample/assets/sym.png'))
    const symStderr: string[] = []
    const symCode = await runOffloadImages(
      { repositoryRoot: join(symDir, 'repo'), dryRun: true },
      () => {},
      text => symStderr.push(text),
    )
    expect(symCode).toBe(1)
    expect(symStderr.join('')).toMatch(/Symbolic link/i)
  })

  it('runs cloud-docs offload-images --dry-run --json via cli-main without mutating files', () => {
    const imgBytes = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 1, 1, 1])
    const { workdir, baseSha, headSha } = setupPrRepo({
      'config/guides/en/fragments/note.md': 'Note: ![Frag](assets/frag.png)\n',
      'config/guides/en/fragments/assets/frag.png': imgBytes,
    })

    const res = spawnSync(
      process.execPath,
      [
        cliEntry,
        'cloud-docs',
        'offload-images',
        '--repository-root',
        workdir,
        '--base',
        baseSha,
        '--head',
        headSha,
        '--site-map',
        'auto',
        '--dry-run',
        '--json',
      ],
      { cwd: repoRoot, encoding: 'utf8', env: process.env },
    )
    expect(res.status, res.stderr).toBe(0)
    const parsed = JSON.parse(res.stdout)
    expect(parsed.ok).toBe(true)
    expect(parsed.dryRun).toBe(true)
    expect(parsed.entries).toHaveLength(1)
    expect(parsed.entries[0].site).toBe('en')
    expect(parsed.entries[0].url).toBe(`https://zdoc-images.s3.us-west-2.amazonaws.com/shared/${sha256(imgBytes)}.png`)
    expect(existsSync(join(workdir, 'config/guides/en/fragments/assets/frag.png'))).toBe(true)
  })

  it('honors custom IMAGE_BED_URL / ZH_CN_IMAGE_BED_URL env vars and treats empty strings as unset without falling back zh-CN to S3', () => {
    const enBytes = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 2, 2, 2])
    const zhBytes = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 3, 3, 3])
    const { workdir, baseSha, headSha } = setupPrRepo({
      'cloud-docs/guides/pages/sample/source.md': '# EN\n\n![EN](assets/en.png)\n',
      'cloud-docs/guides/pages/sample/assets/en.png': enBytes,
      'localized-docs/zh-CN/guides/pages/sample/source.md': '# ZH\n\n![ZH](assets/zh.png)\n',
      'localized-docs/zh-CN/guides/pages/sample/assets/zh.png': zhBytes,
    })

    // 1. Custom IMAGE_BED_URL + ZH_CN_IMAGE_BED_URL pass post-rewrite validation and produce expected CDN URLs
    const customRes = spawnSync(
      process.execPath,
      [
        cliEntry,
        'cloud-docs',
        'offload-images',
        '--repository-root',
        workdir,
        '--base',
        baseSha,
        '--head',
        headSha,
        '--site-map',
        'auto',
        '--dry-run',
        '--json',
      ],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        env: {
          ...process.env,
          IMAGE_BED_URL: 'https://cdn-en.example.com/',
          ZH_CN_IMAGE_BED_URL: 'https://cdn-cn.example.com/',
        },
      },
    )
    expect(customRes.status, customRes.stderr).toBe(0)
    const customParsed = JSON.parse(customRes.stdout)
    expect(customParsed.ok).toBe(true)
    expect(customParsed.entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          site: 'en',
          url: `https://cdn-en.example.com/shared/${sha256(enBytes)}.png`,
        }),
        expect.objectContaining({
          site: 'zh-CN',
          url: `https://cdn-cn.example.com/shared/${sha256(zhBytes)}.png`,
        }),
      ]),
    )

    // 2. Empty string "" (from unset GitHub Actions vars) falls back cleanly to defaults,
    //    and zh-CN NEVER falls back to an S3 IMAGE_BED_URL.
    const emptyVarsRes = spawnSync(
      process.execPath,
      [
        cliEntry,
        'cloud-docs',
        'offload-images',
        '--repository-root',
        workdir,
        '--base',
        baseSha,
        '--head',
        headSha,
        '--site-map',
        'auto',
        '--dry-run',
        '--json',
      ],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        env: {
          ...process.env,
          IMAGE_BED_URL: '',
          ZH_CN_IMAGE_BED_URL: '',
        },
      },
    )
    expect(emptyVarsRes.status, emptyVarsRes.stderr).toBe(0)
    const emptyParsed = JSON.parse(emptyVarsRes.stdout)
    expect(emptyParsed.ok).toBe(true)
    expect(emptyParsed.entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          site: 'en',
          url: `https://zdoc-images.s3.us-west-2.amazonaws.com/shared/${sha256(enBytes)}.png`,
        }),
        expect.objectContaining({
          site: 'zh-CN',
          url: `https://zdoc-images.zilliz.com.cn/shared/${sha256(zhBytes)}.png`,
        }),
      ]),
    )

    const s3EnOnlyRes = spawnSync(
      process.execPath,
      [
        cliEntry,
        'cloud-docs',
        'offload-images',
        '--repository-root',
        workdir,
        '--base',
        baseSha,
        '--head',
        headSha,
        '--site-map',
        'auto',
        '--dry-run',
        '--json',
      ],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        env: {
          ...process.env,
          IMAGE_BED_URL: 'https://zdoc-images.s3.us-west-2.amazonaws.com',
          ZH_CN_IMAGE_BED_URL: '',
        },
      },
    )
    expect(s3EnOnlyRes.status, s3EnOnlyRes.stderr).toBe(0)
    const s3EnOnlyParsed = JSON.parse(s3EnOnlyRes.stdout)
    expect(s3EnOnlyParsed.entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          site: 'zh-CN',
          url: `https://zdoc-images.zilliz.com.cn/shared/${sha256(zhBytes)}.png`,
        }),
      ]),
    )
  })
})
