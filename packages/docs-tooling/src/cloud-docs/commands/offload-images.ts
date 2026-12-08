import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { lstat, mkdir, readdir, readFile, realpath, rmdir, unlink, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { promisify } from 'node:util'
import {
  uploadImageFiles,
  type OssLikeClient,
  type S3LikeClient,
  type UploadedImageRecord,
  type UploadImageFilesOptions,
} from '../adapters/image-uploader.ts'
import {
  ALL_OFFLOAD_GUARD_PREFIXES,
  formatOffloadSummaryMarkdown,
  isOffloadImagePath,
  isOffloadMarkdownPath,
  normalizeRepoRelativePath,
  planImageOffload,
  rewriteMarkdownImageUrls,
  type OffloadedImageSummaryEntry,
  type OffloadSite,
} from '../core/image-offload.ts'
import { validateMarkdownImages } from '../core/images.ts'
import { formatCloudDiagnostic } from '../core/types.ts'

const execFileAsync = promisify(execFile)

const SCANNED_REPO_SUBTREES = [
  'cloud-docs/guides',
  'localized-docs/zh-CN/guides',
  'config/guides/en',
  'config/guides/zh-CN',
] as const

export interface OffloadImagesOptions {
  base?: string
  head?: string
  siteMap?: 'auto'
  dryRun?: boolean
  summaryOut?: string
  repositoryRoot?: string
  branch?: string
  json?: boolean
  enBaseUrl?: string
  zhCnBaseUrl?: string
  enBucket?: string
  s3Client?: S3LikeClient
  ossClient?: OssLikeClient
  uploadImageFilesImpl?: (options: UploadImageFilesOptions) => Promise<UploadedImageRecord[]>
}

export function parseOffloadImagesArgs(argv: readonly string[]): OffloadImagesOptions {
  let base: string | undefined
  let head: string | undefined
  let siteMap: 'auto' = 'auto'
  let dryRun = false
  let summaryOut: string | undefined
  let repositoryRoot: string | undefined
  let branch: string | undefined
  let json = false

  const readValue = (index: number, flag: string): string => {
    const value = argv[index + 1]
    if (!value || value.startsWith('--')) {
      throw new Error(`Missing value for ${flag}`)
    }
    return value
  }

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--base') {
      base = readValue(i, '--base')
      i += 1
    } else if (arg === '--head') {
      head = readValue(i, '--head')
      i += 1
    } else if (arg === '--site-map') {
      const value = readValue(i, '--site-map')
      if (value !== 'auto') {
        throw new Error(`Unsupported --site-map value "${value}": expected auto`)
      }
      siteMap = 'auto'
      i += 1
    } else if (arg === '--dry-run') {
      dryRun = true
    } else if (arg === '--summary-out') {
      summaryOut = readValue(i, '--summary-out')
      i += 1
    } else if (arg === '--repository-root') {
      repositoryRoot = readValue(i, '--repository-root')
      i += 1
    } else if (arg === '--branch') {
      branch = readValue(i, '--branch')
      i += 1
    } else if (arg === '--json') {
      json = true
    } else {
      throw new Error(`Unknown or unsupported cloud-docs offload-images option: ${arg}`)
    }
  }

  if ((base && !head) || (!base && head)) {
    throw new Error('cloud-docs offload-images requires both --base and --head when comparing commits')
  }

  return {
    ...(base !== undefined ? { base } : {}),
    ...(head !== undefined ? { head } : {}),
    siteMap,
    ...(dryRun ? { dryRun: true } : {}),
    ...(summaryOut !== undefined ? { summaryOut } : {}),
    ...(repositoryRoot !== undefined ? { repositoryRoot } : {}),
    ...(branch !== undefined ? { branch } : {}),
    ...(json ? { json: true } : {}),
  }
}

function withinPath(parent: string, target: string): boolean {
  const rel = relative(parent, target)
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))
}

function assertSafeGitRef(ref: string, flag: string): void {
  if (!ref || ref.startsWith('-') || /[\0\r\n\s]/.test(ref)) {
    throw new Error(`Unsafe ${flag} ref: ${ref}`)
  }
}

async function gitOutput(repoRoot: string, args: readonly string[]): Promise<string> {
  const { stdout } = await execFileAsync('git', [...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
  return stdout
}

async function assertNoSymlinkedAncestors(targetPath: string, stopAtRoot?: string): Promise<void> {
  const resolved = resolve(targetPath)
  const stopReal = stopAtRoot ? await realpath(stopAtRoot) : undefined
  const ancestors: string[] = []
  for (let current = resolved; ; current = dirname(current)) {
    ancestors.push(current)
    if (stopReal && current === stopReal) break
    if (dirname(current) === current) break
  }
  for (const current of ancestors.reverse()) {
    try {
      const stat = await lstat(current)
      if (stat.isSymbolicLink()) {
        throw new Error(`Symbolic link is forbidden: ${current}`)
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') break
      throw error
    }
  }
}

async function collectRegularRepoFiles(
  repoRealRoot: string,
  subtreeRel: string,
  outSet: Set<string>,
): Promise<void> {
  const absSubtree = resolve(repoRealRoot, subtreeRel)
  if (!existsSync(absSubtree)) return
  await assertNoSymlinkedAncestors(absSubtree, repoRealRoot)

  const visit = async (absDir: string, relDir: string): Promise<void> => {
    const dirReal = await realpath(absDir)
    if (!withinPath(repoRealRoot, dirReal)) {
      throw new Error(`Directory escapes repository root: ${relDir}`)
    }
    const entries = await readdir(absDir, { withFileTypes: true })
    for (const entry of entries) {
      const absEntry = join(absDir, entry.name)
      const relEntry = `${relDir}/${entry.name}`
      const stat = await lstat(absEntry)
      if (stat.isSymbolicLink()) {
        throw new Error(`Symbolic link is forbidden in repository tree: ${relEntry}`)
      }
      const resolvedEntry = await realpath(absEntry)
      if (!withinPath(repoRealRoot, resolvedEntry)) {
        throw new Error(`Path escapes repository root: ${relEntry}`)
      }
      if (stat.isDirectory()) {
        await visit(absEntry, relEntry)
      } else if (stat.isFile()) {
        outSet.add(relEntry)
      }
    }
  }

  const rootStat = await lstat(absSubtree)
  if (rootStat.isSymbolicLink()) {
    throw new Error(`Symbolic link is forbidden in repository tree: ${subtreeRel}`)
  }
  if (rootStat.isDirectory()) {
    await visit(absSubtree, subtreeRel)
  }
}

async function removeEmptyAssetsDirectories(repoRealRoot: string, deletedImageRepoPath: string): Promise<void> {
  const parts = deletedImageRepoPath.split('/')
  const assetsIdx = parts.lastIndexOf('assets')
  if (assetsIdx < 0) return

  const assetsRelRoot = parts.slice(0, assetsIdx + 1).join('/')
  const absAssetsRoot = resolve(repoRealRoot, assetsRelRoot)
  let current = dirname(resolve(repoRealRoot, deletedImageRepoPath))

  while (withinPath(absAssetsRoot, current)) {
    try {
      const stat = await lstat(current)
      if (stat.isSymbolicLink() || !stat.isDirectory()) break
      const entries = await readdir(current)
      if (entries.length > 0) break
      await rmdir(current)
      if (current === absAssetsRoot) break
      current = dirname(current)
    } catch {
      break
    }
  }
}

export async function runOffloadImages(
  options: OffloadImagesOptions,
  write: (text: string) => void = text => process.stdout.write(text),
  writeError: (text: string) => void = text => process.stderr.write(text),
): Promise<number> {
  try {
    const resolvedRepoRoot = resolve(options.repositoryRoot ?? process.cwd())
    const repoRootStat = await lstat(resolvedRepoRoot)
    if (repoRootStat.isSymbolicLink()) {
      throw new Error(`Repository root must not be a symbolic link: ${resolvedRepoRoot}`)
    }
    if (!repoRootStat.isDirectory()) {
      throw new Error(`Repository root must be a directory: ${resolvedRepoRoot}`)
    }
    const repoRealRoot = await realpath(resolvedRepoRoot)

    const existingRepoFiles = new Set<string>()
    for (const subtree of SCANNED_REPO_SUBTREES) {
      await collectRegularRepoFiles(repoRealRoot, subtree, existingRepoFiles)
    }

    let candidateMarkdownPaths: string[] = []
    let changedImageFiles: string[] = []
    const extraMarkdownPaths: string[] = []

    if (options.base && options.head) {
      assertSafeGitRef(options.base, '--base')
      assertSafeGitRef(options.head, '--head')

      const resolvedHead = (await gitOutput(repoRealRoot, ['rev-parse', '--verify', `${options.head}^{commit}`])).trim()
      const currentHead = (await gitOutput(repoRealRoot, ['rev-parse', 'HEAD'])).trim()
      if (currentHead !== resolvedHead) {
        throw new Error(`Checked-out HEAD (${currentHead}) must match --head (${resolvedHead})`)
      }

      const resolvedBase = (await gitOutput(repoRealRoot, ['rev-parse', '--verify', `${options.base}^{commit}`])).trim()
      const comparisonBase = (await gitOutput(repoRealRoot, ['merge-base', resolvedBase, resolvedHead])).trim()
      const diffRaw = await gitOutput(repoRealRoot, [
        'diff',
        '--no-renames',
        '--diff-filter=d',
        '--name-only',
        '-z',
        comparisonBase,
        resolvedHead,
        '--',
        ...ALL_OFFLOAD_GUARD_PREFIXES,
      ])
      const changedFiles = diffRaw.split('\0').filter(Boolean)

      for (const relPath of changedFiles) {
        const normalized = normalizeRepoRelativePath(relPath)
        if (!normalized) {
          throw new Error(`Changed path escapes repository boundaries: ${relPath}`)
        }
        const absPath = resolve(repoRealRoot, normalized)
        await assertNoSymlinkedAncestors(absPath, repoRealRoot)
        if (!withinPath(repoRealRoot, await realpath(absPath))) {
          throw new Error(`Changed path escapes repository boundaries: ${normalized}`)
        }
        if (isOffloadImagePath(normalized)) {
          changedImageFiles.push(normalized)
        } else if (isOffloadMarkdownPath(normalized)) {
          candidateMarkdownPaths.push(normalized)
        }
      }

      const candidateSet = new Set(candidateMarkdownPaths)
      for (const existing of existingRepoFiles) {
        if (!candidateSet.has(existing) && isOffloadMarkdownPath(existing)) {
          extraMarkdownPaths.push(existing)
        }
      }
    } else {
      for (const existing of [...existingRepoFiles].sort()) {
        if (isOffloadImagePath(existing)) {
          changedImageFiles.push(existing)
        } else if (isOffloadMarkdownPath(existing)) {
          candidateMarkdownPaths.push(existing)
        }
      }
    }

    const markdownFiles = await Promise.all(
      candidateMarkdownPaths.sort().map(async repoPath => ({
        repoPath,
        content: await readFile(resolve(repoRealRoot, repoPath), 'utf8'),
      })),
    )

    const extraMarkdownFiles = await Promise.all(
      extraMarkdownPaths.sort().map(async repoPath => ({
        repoPath,
        content: await readFile(resolve(repoRealRoot, repoPath), 'utf8'),
      })),
    )

    const plan = planImageOffload({
      markdownFiles,
      changedImageFiles,
      existingRepoFiles,
      extraMarkdownFiles,
    })

    if (plan.errors.length > 0) {
      if (options.json) {
        write(
          `${JSON.stringify(
            {
              ok: false,
              dryRun: Boolean(options.dryRun),
              entries: [],
              rewrittenFiles: [],
              deletedFiles: [],
              errors: plan.errors,
            },
            null,
            2,
          )}\n`,
        )
      } else {
        for (const err of plan.errors) {
          writeError(`${formatCloudDiagnostic(err)}\n`)
        }
      }
      return 1
    }

    const uploader = options.uploadImageFilesImpl ?? uploadImageFiles
    const uploadRecordsByKey = new Map<string, UploadedImageRecord>()
    const enBaseUrl = (options.enBaseUrl || undefined) ?? (process.env.IMAGE_BED_URL || undefined)
    const zhCnBaseUrl = (options.zhCnBaseUrl || undefined) ?? (process.env.ZH_CN_IMAGE_BED_URL || undefined)

    for (const site of ['en', 'zh-CN'] as const satisfies readonly OffloadSite[]) {
      const items = plan.uploads.filter(item => item.site === site)
      if (items.length === 0) continue

      const absFiles = items.map(item => resolve(repoRealRoot, item.repoPath))
      for (const absFile of absFiles) {
        await assertNoSymlinkedAncestors(absFile, repoRealRoot)
      }

      const uploaded = await uploader({
        files: absFiles,
        site,
        dryRun: options.dryRun,
        baseUrl: site === 'en' ? enBaseUrl : zhCnBaseUrl,
        bucket: site === 'en' ? options.enBucket : undefined,
        s3Client: site === 'en' ? options.s3Client : undefined,
        ossClient: site === 'zh-CN' ? options.ossClient : undefined,
      })

      for (let i = 0; i < items.length; i += 1) {
        const item = items[i]
        const record = uploaded[i]
        if (!record || !record.url.startsWith('https://')) {
          throw Object.assign(
            new Error(`PUBLISH_IMAGE_UPLOAD_FAILED: Invalid upload response for ${item.repoPath}`),
            { code: 'PUBLISH_IMAGE_UPLOAD_FAILED' },
          )
        }
        uploadRecordsByKey.set(`${site}\0${item.repoPath}`, record)
      }
    }

    const rewrittenOutputs: Array<{ repoPath: string; site: OffloadSite; content: string }> = []
    for (const rewrite of plan.rewrites) {
      const replacements = rewrite.references.map(ref => {
        const record = uploadRecordsByKey.get(`${rewrite.site}\0${ref.imageRepoPath}`)
        if (!record) {
          throw new Error(`Missing uploaded image URL for ${ref.imageRepoPath}`)
        }
        return {
          start: ref.start,
          end: ref.end,
          replacementUrl: record.url,
        }
      })

      const updatedContent = rewriteMarkdownImageUrls(rewrite.originalContent, replacements)
      const postCheck = validateMarkdownImages(updatedContent, {
        site: rewrite.site,
        imageBedUrl: rewrite.site === 'en' ? enBaseUrl : zhCnBaseUrl,
        allowTemplateVariables: true,
        context: { file: rewrite.repoPath },
      })
      if (postCheck.errors.length > 0) {
        throw new Error(
          `Post-rewrite image validation failed for ${rewrite.repoPath}: ${postCheck.errors.map(formatCloudDiagnostic).join('; ')}`,
        )
      }
      rewrittenOutputs.push({
        repoPath: rewrite.repoPath,
        site: rewrite.site,
        content: updatedContent,
      })
    }

    // Apply filesystem writes and deletions only after all uploads and post-rewrite checks succeed.
    if (!options.dryRun) {
      for (const output of rewrittenOutputs) {
        const absFile = resolve(repoRealRoot, output.repoPath)
        await assertNoSymlinkedAncestors(absFile, repoRealRoot)
        if (!withinPath(repoRealRoot, await realpath(absFile))) {
          throw new Error(`Refusing write outside repository root: ${output.repoPath}`)
        }
        await writeFile(absFile, output.content, 'utf8')
      }

      for (const relImage of plan.deletes) {
        const absImage = resolve(repoRealRoot, relImage)
        await assertNoSymlinkedAncestors(absImage, repoRealRoot)
        if (!withinPath(repoRealRoot, await realpath(absImage))) {
          throw new Error(`Refusing delete outside repository root: ${relImage}`)
        }
        await unlink(absImage)
        await removeEmptyAssetsDirectories(repoRealRoot, relImage)
      }
    }

    const entries: OffloadedImageSummaryEntry[] = plan.uploads.map(item => {
      const record = uploadRecordsByKey.get(`${item.site}\0${item.repoPath}`)!
      return {
        originalPath: item.repoPath,
        site: item.site,
        url: record.url,
        sha256: record.sha256,
        uploaded: record.uploaded,
      }
    })

    const rewrittenFiles = rewrittenOutputs.map(item => item.repoPath)
    const deletedFiles = [...plan.deletes]

    if (options.summaryOut) {
      const resolvedSummaryOut = resolve(options.summaryOut)
      await assertNoSymlinkedAncestors(resolvedSummaryOut)
      await mkdir(dirname(resolvedSummaryOut), { recursive: true })
      const summaryMarkdown = formatOffloadSummaryMarkdown({
        branch: options.branch,
        entries,
        rewrittenMarkdownFiles: rewrittenFiles,
        deletedImageFiles: deletedFiles,
        commitRewritten: true,
      })
      await writeFile(resolvedSummaryOut, `${summaryMarkdown}\n`, 'utf8')
    }

    if (options.json) {
      write(
        `${JSON.stringify(
          {
            ok: true,
            dryRun: Boolean(options.dryRun),
            entries,
            rewrittenFiles,
            deletedFiles,
            errors: [],
          },
          null,
          2,
        )}\n`,
      )
      return 0
    }

    write(
      `Offloaded ${entries.length} image(s), rewrote ${rewrittenFiles.length} file(s), deleted ${deletedFiles.length} local image(s)${options.dryRun ? ' (dry-run)' : ''}.\n`,
    )
    return 0
  } catch (error) {
    const code = (error as { code?: string })?.code ?? 'CLOUD_IMAGE_OFFLOAD_FAILED'
    const message = error instanceof Error ? error.message : String(error)
    if (options.json) {
      write(
        `${JSON.stringify(
          {
            ok: false,
            dryRun: Boolean(options.dryRun),
            entries: [],
            rewrittenFiles: [],
            deletedFiles: [],
            errors: [{ code, message }],
          },
          null,
          2,
        )}\n`,
      )
    } else {
      writeError(`Error [${code}]: ${message}\n`)
    }
    return 1
  }
}
