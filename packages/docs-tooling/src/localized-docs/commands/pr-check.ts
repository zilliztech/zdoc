import * as z from 'zod'
import { execFile } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { lstat, mkdir, mkdtemp, readdir, readFile, realpath, rename, rm, rmdir, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { promisify } from 'node:util'
import { verifyImageUrlsReachable, type FetchLike } from '../../cloud-docs/adapters/image-reachability.ts'
import { findForbiddenImageFiles, validateMarkdownImages } from '../../cloud-docs/core/images.ts'
import { filterCodeVariants } from '../adapters/code-variant-filter.ts'
import {
  pathsOverlap,
  readLocalizedGroup,
  validateOutputDirectoryState,
  withinPath,
} from '../adapters/fs-reader.ts'
import type { ReadLocalizedGroupResult, ReadPageEntry } from '../adapters/fs-reader.ts'
import { createLocalizedPreprocessAdapter } from '../adapters/md2md.ts'
import { checkPythonSyntax } from '../adapters/python-syntax.ts'
import { localizedMdxAdapter } from '../adapters/mdx.ts'
import { assembleLocalizedPage } from '../core/assemble.ts'
import { parseBaselineJson, validateBaselineConsistency } from '../core/baseline.ts'
import { allowedActions, priorityLabel, reviewPriority } from '../core/review-policy.ts'
import {
  viaGitHub, withConfirmedItems, isOutstanding, needsDecision, pendingItems, reviewCounts, sameFinding, unsubstantiatedFixes, type ReviewItem,
} from '../core/review-state.ts'
import { validatePageId } from '../core/config.ts'
import { localizedPublishManuals } from '../core/publish.ts'
import { evaluateReviewTodos, projectDualChannelMdx } from '../core/review-gate.ts'
import type { ReviewTodosResult } from '../core/review-gate.ts'
import type { AdaptedLocalizedPage, BaselineJson, LocalizedDocsError } from '../core/types.ts'
import { formatDiagnostic, localizedError, sha256Hex } from '../core/types.ts'

const execFileAsync = promisify(execFile)

export const LEGACY_ZH_CN_IMAGE_ORIGINS: readonly string[] = [
  'https://zdoc-images.oss-cn-hangzhou.aliyuncs.com',
]

const identity = { head: z.string().regex(/^[a-f0-9]{40}$/), pr: z.number().int().positive() }
const translationReviewSchema = z.discriminatedUnion('state', [
  z.strictObject({ ...identity, state: z.literal('preview') }),
  z.strictObject({ ...identity, state: z.literal('approved'), reviewerId: z.number().int().positive(), reviewId: z.number().int().positive() }),
])
type TranslationReview = z.infer<typeof translationReviewSchema>

export interface PrCheckOptions {
  translationReview?: string
  root: string
  base?: string
  head?: string
  pages?: readonly string[]
  prBodyFile?: string
  previewOut?: string
  requireReviewTodos?: boolean
  sharedConfig?: string
  repositoryRoot?: string
  fork?: boolean
  imageBedUrl?: string
  allowedImageOrigins?: string[]
  skipImageReachability?: boolean
  fetchImpl?: FetchLike
  json?: boolean
}

export interface PrCheckPageSummary {
  pageId: string
  status: 'ready' | 'zh-only-ready' | 'pending-initial-translation' | 'paused'
  components?: string[]
  uiTagCount?: number
  review?: ReturnType<typeof reviewCounts>
  githubConfirmation?: Extract<TranslationReview, { state: 'approved' }> & { items: string[] }
  sourcePair?: { commit: string; enDirectory: string; zhSha256: string }
  currentHeadingCount?: number
  nextHeadingCount?: number
  imageUrls?: string[]
  previewFiles?: {
    current: string
    next: string
  }
}

export interface PrCheckReport {
  schema_version: 1
  ok: boolean
  root: string
  skipped_reason?: 'root-missing' | 'no-pages'
  pages: PrCheckPageSummary[]
  checkedImageUrls?: string[]
  review_todos?: {
    checked: boolean
    has_block: boolean
    total_count: number
    resolved_count: number
    unresolved_count: number
  }
  errors: LocalizedDocsError[]
}

interface PreviewPageOutput {
  pageId: string
  currentMdx: string
  nextMdx: string
}

function readFlagValue(argv: readonly string[], index: number, flag: string): string {
  const value = argv[index + 1]
  if (value === undefined || value.length === 0 || value.startsWith('--')) {
    throw new Error(`${flag} requires a non-empty value`)
  }
  return value
}

function splitPageArg(value: string): string[] {
  return value
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
}

export function parsePrCheckArgs(argv: string[]): PrCheckOptions {
  let root: string | undefined
  let base: string | undefined
  let head: string | undefined
  let sharedConfig: string | undefined
  let prBodyFile: string | undefined
  let previewOut: string | undefined
  let requireReviewTodos = false
  let fork = false
  let imageBedUrl: string | undefined
  const allowedImageOrigins: string[] = []
  let skipImageReachability = false
  let json = false
  const pages: string[] = []
  const seenPages = new Set<string>()

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (!arg.startsWith('--')) {
      throw new Error(`Unexpected argument: ${arg}`)
    }
    switch (arg) {
      case '--root': {
        if (root !== undefined) throw new Error('Duplicate option: --root')
        root = readFlagValue(argv, i, '--root')
        i += 1
        break
      }
      case '--base': {
        if (base !== undefined) throw new Error('Duplicate option: --base')
        base = readFlagValue(argv, i, '--base')
        i += 1
        break
      }
      case '--head': {
        if (head !== undefined) throw new Error('Duplicate option: --head')
        head = readFlagValue(argv, i, '--head')
        i += 1
        break
      }
      case '--shared-config': {
        if (sharedConfig !== undefined) throw new Error('Duplicate option: --shared-config')
        sharedConfig = readFlagValue(argv, i, '--shared-config')
        i += 1
        break
      }
      case '--page': {
        for (const pageId of splitPageArg(readFlagValue(argv, i, '--page'))) {
          if (!seenPages.has(pageId)) {
            seenPages.add(pageId)
            pages.push(pageId)
          }
        }
        i += 1
        break
      }
      case '--pr-body-file': {
        if (prBodyFile !== undefined) throw new Error('Duplicate option: --pr-body-file')
        prBodyFile = readFlagValue(argv, i, '--pr-body-file')
        i += 1
        break
      }
      case '--preview-out': {
        if (previewOut !== undefined) throw new Error('Duplicate option: --preview-out')
        previewOut = readFlagValue(argv, i, '--preview-out')
        i += 1
        break
      }
      case '--require-review-todos': {
        if (requireReviewTodos) throw new Error('Duplicate option: --require-review-todos')
        requireReviewTodos = true
        break
      }
      case '--fork': {
        fork = true
        break
      }
      case '--image-bed-url': {
        if (imageBedUrl !== undefined) throw new Error('Duplicate option: --image-bed-url')
        imageBedUrl = readFlagValue(argv, i, '--image-bed-url')
        i += 1
        break
      }
      case '--allowed-image-origin': {
        allowedImageOrigins.push(readFlagValue(argv, i, '--allowed-image-origin'))
        i += 1
        break
      }
      case '--skip-image-reachability': {
        skipImageReachability = true
        break
      }
      case '--json': {
        json = true
        break
      }
      default:
        throw new Error(`Unknown localized-docs pr-check option: ${arg}`)
    }
  }

  if (!root) {
    throw new Error('--root is required')
  }
  if (requireReviewTodos && !prBodyFile) {
    throw new Error('--require-review-todos requires --pr-body-file')
  }

  return {
    root,
    ...(process.env.ZDOC_TRANSLATION_REVIEW && { translationReview: process.env.ZDOC_TRANSLATION_REVIEW }),
    ...(base !== undefined ? { base } : {}),
    ...(head !== undefined ? { head } : {}),
    ...(sharedConfig !== undefined ? { sharedConfig } : {}),
    ...(pages.length > 0 ? { pages } : {}),
    ...(prBodyFile !== undefined ? { prBodyFile } : {}),
    ...(previewOut !== undefined ? { previewOut } : {}),
    ...(requireReviewTodos ? { requireReviewTodos: true } : {}),
    ...(fork ? { fork: true } : {}),
    ...(imageBedUrl !== undefined ? { imageBedUrl } : {}),
    ...(allowedImageOrigins.length > 0 ? { allowedImageOrigins } : {}),
    ...(skipImageReachability ? { skipImageReachability: true } : {}),
    ...(json ? { json: true } : {}),
  }
}

function isForkFromEventEnv(): boolean {
  const eventPath = process.env.GITHUB_EVENT_PATH
  if (!eventPath || !existsSync(eventPath)) return false
  try {
    const payload = JSON.parse(readFileSync(eventPath, 'utf8')) as {
      pull_request?: { head?: { repo?: { fork?: boolean } } }
    }
    return payload.pull_request?.head?.repo?.fork === true
  } catch {
    return false
  }
}

function assertSafeGitRef(ref: string, label: string): void {
  if (!ref || ref.startsWith('-') || /[\0\r\n\s]/.test(ref)) {
    throw new Error(`Unsafe ${label} ref: ${ref}`)
  }
}

async function resolveComparisonBase(repoRoot: string, base: string, head?: string): Promise<string> {
  assertSafeGitRef(base, '--base')
  if (head) {
    assertSafeGitRef(head, '--head')
    try {
      const { stdout } = await execFileAsync('git', ['merge-base', base, head], {
        cwd: repoRoot,
        encoding: 'utf8',
      })
      const trimmed = stdout.trim()
      if (trimmed) return trimmed
    } catch {
      // Fall back to explicit base ref when merge-base cannot be computed.
    }
  }
  return base
}

async function readGitFileAtRef(
  repoRoot: string,
  ref: string,
  repoRelativePath: string,
): Promise<string | undefined> {
  const gitPath = repoRelativePath.replace(/\\/g, '/')
  try {
    const { stdout } = await execFileAsync('git', ['show', `${ref}:${gitPath}`], {
      cwd: repoRoot,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    })
    return stdout
  } catch (error) {
    const stderr = (error as { stderr?: string }).stderr ?? ''
    if (
      stderr.includes('does not exist in') ||
      stderr.includes('exists on disk, but not in') ||
      stderr.includes('Path ') ||
      stderr.includes('not a valid object name')
    ) {
      return undefined
    }
    throw error
  }
}

// Capture the two source inputs on a bilingual PR for the review artifact.
// A source commit is not a published snapshot and cannot advance en_baseline.
async function changedSources(repoRoot: string, base: string, head: string) {
  const git = async (args: string[]) => (await execFileAsync('git', args, {
    cwd: repoRoot, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
  })).stdout
  const commit = (await git(['rev-parse', '--verify', `${head}^{commit}`])).trim()
  const files = (await git(['diff', '--no-renames', '--name-only', '-z', base, commit, '--',
    'cloud-docs/guides/pages/', 'shared-docs/guides/pages/', 'localized-docs/zh-CN/guides/pages/',
  ])).split('\0').filter(Boolean)
  return { commit, files: new Set(files), directories: new Set(files.map(p => p.split('/').slice(0, 4).join('/'))) }
}

// The bot typically adds review_state in the first commit of the PR, not
// on master. Compare its evidence too, including on a later human edit.
// Inspect only commits on this branch that changed this page's baseline.
async function lostBranchFindings(repoRoot: string, base: string, head: string, path: string, current: BaselineJson) {
  const { stdout } = await execFileAsync('git', [
    'log', '--reverse', '--first-parent', '--format=%H', `${base}..${head}`, '--', path,
  ], { cwd: repoRoot, encoding: 'utf8' })
  const refs = [base, ...stdout.trim().split('\n').filter(ref => ref && ref !== head)]
  const latest = new Map(current.review_state?.items.map(item => [item.id, item]))
  const lost = new Map<string, ReviewItem>()
  for (const ref of refs) {
    const raw = await readGitFileAtRef(repoRoot, ref, path)
    const prior = raw && parseBaselineJson(raw)
    if (!prior || !('baseline' in prior)) continue
    const snapshot = prior.baseline
    for (const item of pendingItems(snapshot)) {
      // Only the protected comparison base has already passed its approval gate.
      if (ref === base && viaGitHub(item)) continue
      if (ref !== base && !(item.origin === 'rule' && needsDecision(item))) continue
      if (!lost.has(item.id) && !sameFinding(item, latest.get(item.id))) lost.set(item.id, item)
    }
    // A new EN snapshot can retire an earlier, resolved record. Check
    // decisions against the exact intermediate commit, including the edit.
    if (!lost.size || snapshot.en_baseline.file_sha256 === current.en_baseline.file_sha256) continue
    const resolved = snapshot.review_state?.items.filter(item =>
      !isOutstanding(item) && sameFinding(item, lost.get(item.id))) ?? []
    if (!resolved.length) continue
    const source = await readGitFileAtRef(repoRoot, ref, path.replace(/\.baseline\.json$/, 'source.md'))
    if (!source || sha256Hex(source) !== snapshot.zh_reviewed.source_sha256) continue
    const invalid = unsubstantiatedFixes(snapshot, source, checkPythonSyntax)
    for (const item of resolved) {
      if (!invalid.includes(item)) lost.delete(item.id)
    }
  }
  return [...lost.values()]
}

async function collectRelativeFilesSafe(dir: string, realBase: string, prefix = ''): Promise<string[]> {
  const results: string[] = []
  const entries = await readdir(dir, { withFileTypes: true })
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name
    const fullPath = join(dir, entry.name)
    const stat = await lstat(fullPath)
    if (stat.isSymbolicLink()) continue
    const resolved = await realpath(fullPath)
    if (!withinPath(realBase, resolved)) continue
    if (stat.isDirectory()) {
      results.push(...(await collectRelativeFilesSafe(fullPath, realBase, rel)))
    } else if (stat.isFile()) {
      results.push(rel)
    }
  }
  return results.sort()
}

function inferRepositoryRoot(rootPath: string, explicitRepositoryRoot?: string): string {
  if (explicitRepositoryRoot) return resolve(explicitRepositoryRoot)
  let current = resolve(rootPath)
  for (let i = 0; i < 6; i += 1) {
    if (existsSync(join(current, '.git')) || existsSync(join(current, 'package.json'))) {
      return current
    }
    const parent = dirname(current)
    if (parent === current) break
    current = parent
  }
  return resolve(process.cwd())
}

async function scanConfigZhCnDirectory(
  repoRoot: string,
  configDir: string,
  imageAllowlist: { imageBedUrl?: string; allowedOrigins?: readonly string[] },
  comparisonBase: string | undefined,
): Promise<{ errors: LocalizedDocsError[]; addedImageUrls: string[] }> {
  const errors: LocalizedDocsError[] = []
  const addedImageUrls: string[] = []
  if (!existsSync(configDir)) return { errors, addedImageUrls }

  const stat = await lstat(configDir)
  if (stat.isSymbolicLink() || !stat.isDirectory()) return { errors, addedImageUrls }

  const realConfigDir = await realpath(configDir)
  const relPrefix = relative(repoRoot, realConfigDir).replace(/\\/g, '/')
  const files = await collectRelativeFilesSafe(realConfigDir, realConfigDir)
  const prefixedFiles = files.map(f => (relPrefix && !relPrefix.startsWith('..') ? `${relPrefix}/${f}` : f))
  errors.push(...findForbiddenImageFiles(prefixedFiles))

  for (const file of files) {
    if (!file.startsWith('fragments/') || !/\.md$/i.test(file)) continue
    const absFile = join(realConfigDir, file)
    const repoRel = relPrefix && !relPrefix.startsWith('..') ? `${relPrefix}/${file}` : file
    const text = await readFile(absFile, 'utf8')
    const imgCheck = validateMarkdownImages(text, {
      site: 'zh-CN',
      ...imageAllowlist,
      context: { file: repoRel },
      allowTemplateVariables: true,
    })
    errors.push(...imgCheck.errors)

    let baseUrls = new Set<string>()
    if (comparisonBase && relPrefix && !relPrefix.startsWith('..')) {
      const baseText = await readGitFileAtRef(repoRoot, comparisonBase, repoRel)
      if (baseText !== undefined) {
        const baseImgCheck = validateMarkdownImages(baseText, {
          site: 'zh-CN',
          ...imageAllowlist,
          allowTemplateVariables: true,
        })
        baseUrls = new Set(baseImgCheck.urls)
      }
    }
    for (const url of imgCheck.urls) {
      if (!comparisonBase || !baseUrls.has(url)) {
        addedImageUrls.push(url)
      }
    }
  }

  return { errors, addedImageUrls }
}

async function readSafePrBodyFile(prBodyFile: string): Promise<string> {
  const resolved = resolve(prBodyFile)
  let stats
  try {
    stats = await lstat(resolved)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Error(`PR body file does not exist: ${resolved}`)
    }
    throw error
  }
  if (stats.isSymbolicLink()) {
    throw new Error(`PR body file must not be a symbolic link: ${resolved}`)
  }
  if (!stats.isFile()) {
    throw new Error(`PR body file must be a regular file: ${resolved}`)
  }
  return await readFile(resolved, 'utf8')
}

async function checkRootState(resolvedRoot: string): Promise<'exists' | 'missing'> {
  let stats
  try {
    stats = await lstat(resolvedRoot)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return 'missing'
    }
    throw error
  }
  if (stats.isSymbolicLink()) {
    throw new Error(`Localized docs root must not be a symbolic link: ${resolvedRoot}`)
  }
  if (!stats.isDirectory()) {
    throw new Error(`Localized docs root must be a directory: ${resolvedRoot}`)
  }
  return 'exists'
}

function buildSummaryMarkdown(report: PrCheckReport): string {
  const lines: string[] = ['# Localized Docs PR Validation Summary', '']
  lines.push(`- **Status**: ${report.ok ? 'PASS' : 'FAIL'}`)
  lines.push(`- **Root**: \`${report.root}\``)
  if (report.skipped_reason) {
    lines.push(`- **Skipped**: \`${report.skipped_reason}\``)
  }
  if (report.review_todos) {
    lines.push(
      `- **Review Todos**: ${report.review_todos.has_block ? `${report.review_todos.resolved_count}/${report.review_todos.total_count} resolved (${report.review_todos.unresolved_count} unresolved)` : 'no controlled block'}`,
    )
  }
  lines.push('')

  if (report.pages.length > 0) {
    lines.push('## Pages', '')
    lines.push('| Page ID | Status | UI Tags | Current Headings | Next Headings | Previews |')
    lines.push('|---|---|---|---|---|---|')
    for (const page of report.pages) {
      const previews = page.previewFiles
        ? `\`${page.previewFiles.current}\`, \`${page.previewFiles.next}\``
        : '—'
      lines.push(
        `| \`${page.pageId}\` | \`${page.status}\` | ${page.uiTagCount ?? '—'} | ${page.currentHeadingCount ?? '—'} | ${page.nextHeadingCount ?? '—'} | ${previews} |`,
      )
    }
    lines.push('')
  }

  for (const page of report.pages) {
    if (page.githubConfirmation) {
      const { pr, head, reviewId, items } = page.githubConfirmation
      lines.push(`- GitHub PR #${pr} · review ${reviewId} · ${head} · 已确认 ${items.join('、')}`)
    }
    if (page.sourcePair) {
      const pair = page.sourcePair
      lines.push(`- \`${page.pageId}\` · 双语源文件同改 · \`${pair.enDirectory}@${pair.commit.slice(0, 12)}\` · 中文 SHA-256 \`${pair.zhSha256}\` · 英文发布后再核对`)
    }
    if (page.review) {
      const { fixes, confirmations, pending, resolved } = page.review
      lines.push(`- \`${page.pageId}\` · 已处理 ${resolved} 项 · 必须修正 ${fixes} 项 · 必须确认 ${confirmations} 项 · 提醒 ${pending - fixes - confirmations} 项`)
    }
  }

  if (report.errors.length > 0) {
    lines.push('## Diagnostics', '')
    for (const error of report.errors) {
      lines.push(`- \`${formatDiagnostic(error)}\``)
    }
    lines.push('')
  }

  return `${lines.join('\n')}`
}

async function writePreviewArtifacts(options: {
  resolvedOut: string
  resolvedRoot: string
  realRoot?: string
  pages: readonly PreviewPageOutput[]
  report: PrCheckReport
}): Promise<void> {
  const { resolvedOut, resolvedRoot, realRoot, pages, report } = options
  if (pathsOverlap(resolvedOut, resolvedRoot) || (realRoot && pathsOverlap(resolvedOut, realRoot))) {
    throw new Error(`Preview output directory must not overlap localized-docs root: ${resolvedOut}`)
  }

  const outState = await validateOutputDirectoryState(resolvedOut)
  if (outState === 'empty') {
    const realOut = await realpath(resolvedOut)
    if (pathsOverlap(realOut, resolvedRoot) || (realRoot && pathsOverlap(realOut, realRoot))) {
      throw new Error(`Preview output directory must not overlap localized-docs root: ${resolvedOut}`)
    }
  }

  await mkdir(dirname(resolvedOut), { recursive: true })
  const stage = await mkdtemp(join(dirname(resolvedOut), '.localized-docs-pr-check-'))
  try {
    if (pages.length > 0) {
      await mkdir(join(stage, 'current'), { recursive: true })
      await mkdir(join(stage, 'next'), { recursive: true })
      for (const page of pages) {
        const currentTarget = join(stage, 'current', `${page.pageId}.mdx`)
        const nextTarget = join(stage, 'next', `${page.pageId}.mdx`)
        if (!withinPath(stage, currentTarget) || !withinPath(stage, nextTarget)) {
          throw new Error(`Preview output escapes staging directory: ${page.pageId}`)
        }
        await writeFile(currentTarget, page.currentMdx, { flag: 'wx' })
        await writeFile(nextTarget, page.nextMdx, { flag: 'wx' })
      }
    }

    const reportTarget = join(stage, 'report.json')
    const summaryTarget = join(stage, 'summary.md')
    if (!withinPath(stage, reportTarget) || !withinPath(stage, summaryTarget)) {
      throw new Error('Preview report output escapes staging directory')
    }
    await writeFile(reportTarget, `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' })
    await writeFile(summaryTarget, buildSummaryMarkdown(report), { flag: 'wx' })

    if ((await validateOutputDirectoryState(resolvedOut)) === 'empty') {
      await rmdir(resolvedOut)
    }
    await rename(stage, resolvedOut)
  } finally {
    await rm(stage, { recursive: true, force: true })
  }
}

function formatReviewTodosReport(todoResult: ReviewTodosResult): PrCheckReport['review_todos'] {
  return {
    checked: true,
    has_block: todoResult.hasBlock,
    total_count: todoResult.totalCount,
    resolved_count: todoResult.resolvedCount,
    unresolved_count: todoResult.unresolvedItems.length,
  }
}

export async function runPrCheck(
  options: PrCheckOptions,
  write: (text: string) => void = text => process.stdout.write(text),
  writeError: (text: string) => void = text => process.stderr.write(text),
): Promise<number> {
  try {
    const resolvedRoot = resolve(options.root)
    const resolvedOut = options.previewOut !== undefined ? resolve(options.previewOut) : undefined

    if (options.requireReviewTodos && !options.prBodyFile) {
      throw new Error('--require-review-todos requires --pr-body-file')
    }

    if (resolvedOut) {
      if (pathsOverlap(resolvedOut, resolvedRoot)) {
        throw new Error(`Preview output directory must not overlap localized-docs root: ${resolvedOut}`)
      }
      const outState = await validateOutputDirectoryState(resolvedOut)
      if (outState === 'empty') {
        const realOut = await realpath(resolvedOut)
        if (pathsOverlap(realOut, resolvedRoot)) {
          throw new Error(`Preview output directory must not overlap localized-docs root: ${resolvedOut}`)
        }
      }
    }

    const prBodyText = options.prBodyFile !== undefined ? await readSafePrBodyFile(options.prBodyFile) : undefined

    const rawRepoRoot = inferRepositoryRoot(resolvedRoot, options.repositoryRoot)
    const repoRoot = await realpath(rawRepoRoot).catch(() => rawRepoRoot)
    const comparisonBase = options.base
      ? await resolveComparisonBase(repoRoot, options.base, options.head)
      : undefined
    const isFork = options.fork === true || isForkFromEventEnv()

    const imageBedUrl = options.imageBedUrl ?? ((process.env.ZH_CN_IMAGE_BED_URL || process.env.IMAGE_BED_URL) || undefined)
    const imageAllowlist = {
      ...(imageBedUrl ? { imageBedUrl } : {}),
      allowedOrigins: [...LEGACY_ZH_CN_IMAGE_ORIGINS, ...(options.allowedImageOrigins ?? [])],
    }

    const configZhCnDir = options.sharedConfig ? resolve(options.sharedConfig) : resolve(repoRoot, 'config/guides/zh-CN')
    const configScan = await scanConfigZhCnDirectory(repoRoot, configZhCnDir, imageAllowlist, comparisonBase)
    const urlsToCheckReachability = new Set<string>(configScan.addedImageUrls)

    const rootState = await checkRootState(resolvedRoot)
    if (rootState === 'missing') {
      const missingErrors: LocalizedDocsError[] = [...configScan.errors]
      if (isFork && missingErrors.some(err => err.code === 'CLOUD_LOCAL_IMAGE_FORBIDDEN')) {
        const firstLocal = missingErrors.find(err => err.code === 'CLOUD_LOCAL_IMAGE_FORBIDDEN')!
        missingErrors.push(
          localizedError(
            'CLOUD_FORK_IMAGE_OFFLOAD_UNSUPPORTED',
            'Fork PRs cannot run the image offload bot because repository secrets are unavailable. Submit this PR from a branch in zilliztech/zdoc or upload images to Aliyun OSS and use HTTPS URLs.',
            { file: firstLocal.file, page: firstLocal.page },
            firstLocal.line,
          ),
        )
      }
      let checkedImageUrls: string[] = []
      if (!options.skipImageReachability && urlsToCheckReachability.size > 0) {
        const reachability = await verifyImageUrlsReachable([...urlsToCheckReachability], {
          fetchImpl: options.fetchImpl,
        })
        checkedImageUrls = reachability.checked
        missingErrors.push(...reachability.errors)
      }
      const todoResult =
        prBodyText !== undefined
          ? evaluateReviewTodos(prBodyText, {
              requireBlock: options.requireReviewTodos === true,
              file: options.prBodyFile,
            })
          : undefined
      const todoErrors = todoResult?.errors ?? []
      const allMissingErrors = [...missingErrors, ...todoErrors]
      const report: PrCheckReport = {
        schema_version: 1,
        ok: allMissingErrors.length === 0,
        root: resolvedRoot,
        skipped_reason: 'root-missing',
        pages: [],
        ...(checkedImageUrls.length > 0 ? { checkedImageUrls } : {}),
        ...(todoResult ? { review_todos: formatReviewTodosReport(todoResult) } : {}),
        errors: allMissingErrors,
      }
      if (options.json) {
        write(`${JSON.stringify(report, null, 2)}\n`)
      } else {
        write(`Localized docs root does not exist (${resolvedRoot}); skipping pr-check.\n`)
      }
      if (resolvedOut) {
        await writePreviewArtifacts({
          resolvedOut,
          resolvedRoot,
          pages: [],
          report,
        })
      }
      if (allMissingErrors.length > 0) {
        if (!options.json) {
          for (const err of allMissingErrors) {
            writeError(`${formatDiagnostic(err)}\n`)
          }
        }
        return 1
      }
      return 0
    }

    let group: ReadLocalizedGroupResult
    let selectedPages: ReadPageEntry[] = []
    const contentErrors: LocalizedDocsError[] = [...configScan.errors]

    if (options.pages && options.pages.length > 0) {
      let firstGroup: ReadLocalizedGroupResult | undefined
      const seenGroupErrorKeys = new Set<string>()
      for (const pageId of options.pages) {
        const idCheck = validatePageId(pageId, { file: `pages/${pageId}`, page: pageId })
        if ('errors' in idCheck) {
          contentErrors.push(...idCheck.errors)
          continue
        }
        const single = await readLocalizedGroup({
          root: options.root,
          page: pageId,
          sharedConfigRoot: options.sharedConfig,
          repositoryRoot: options.repositoryRoot,
        })
        if (!firstGroup) firstGroup = single
        for (const err of single.errors) {
          if (!err.page) {
            const key = `${err.code}\0${err.file ?? ''}\0${err.line ?? ''}\0${err.message}`
            if (seenGroupErrorKeys.has(key)) continue
            seenGroupErrorKeys.add(key)
          }
          contentErrors.push(err)
        }
        selectedPages.push(...single.pages)
      }
      if (!firstGroup) {
        firstGroup = await readLocalizedGroup({
          root: options.root,
          sharedConfigRoot: options.sharedConfig,
          repositoryRoot: options.repositoryRoot,
        })
      }
      group = {
        ...firstGroup,
        pages: selectedPages,
      }
    } else {
      group = await readLocalizedGroup({
        root: options.root,
        sharedConfigRoot: options.sharedConfig,
        repositoryRoot: options.repositoryRoot,
      })
      selectedPages = group.pages
      contentErrors.push(...group.errors)
    }

    const rootFiles = await collectRelativeFilesSafe(group.realRoot, group.realRoot)
    const nonPageRootFiles = rootFiles.filter(file => !file.startsWith('pages/'))
    contentErrors.push(...findForbiddenImageFiles(nonPageRootFiles))

    if (resolvedOut) {
      if (pathsOverlap(resolvedOut, group.realRoot)) {
        throw new Error(`Preview output directory must not overlap localized-docs root: ${resolvedOut}`)
      }
      const outState = await validateOutputDirectoryState(resolvedOut)
      if (outState === 'empty') {
        const realOut = await realpath(resolvedOut)
        if (pathsOverlap(realOut, group.realRoot)) {
          throw new Error(`Preview output directory must not overlap localized-docs root: ${resolvedOut}`)
        }
      }
    }

    if (selectedPages.length === 0 && contentErrors.length === 0) {
      let checkedImageUrls: string[] = []
      if (!options.skipImageReachability && urlsToCheckReachability.size > 0) {
        const reachability = await verifyImageUrlsReachable([...urlsToCheckReachability], {
          fetchImpl: options.fetchImpl,
        })
        checkedImageUrls = reachability.checked
        contentErrors.push(...reachability.errors)
      }

      const todoResult =
        prBodyText !== undefined
          ? evaluateReviewTodos(prBodyText, {
              requireBlock: options.requireReviewTodos === true,
              file: options.prBodyFile,
            })
          : undefined
      const todoErrors = todoResult?.errors ?? []
      const allEmptyErrors = [...contentErrors, ...todoErrors]
      const report: PrCheckReport = {
        schema_version: 1,
        ok: allEmptyErrors.length === 0,
        root: group.realRoot,
        skipped_reason: 'no-pages',
        pages: [],
        ...(checkedImageUrls.length > 0 ? { checkedImageUrls } : {}),
        ...(todoResult ? { review_todos: formatReviewTodosReport(todoResult) } : {}),
        errors: allEmptyErrors,
      }
      if (options.json) {
        write(`${JSON.stringify(report, null, 2)}\n`)
      } else {
        write(`No localized pages found under ${resolvedRoot}; skipping pr-check.\n`)
      }
      if (resolvedOut) {
        await writePreviewArtifacts({
          resolvedOut,
          resolvedRoot,
          realRoot: group.realRoot,
          pages: [],
          report,
        })
      }
      if (allEmptyErrors.length > 0) {
        if (!options.json) {
          for (const err of allEmptyErrors) {
            writeError(`${formatDiagnostic(err)}\n`)
          }
        }
        return 1
      }
      return 0
    }

    const preprocessAdapter = createLocalizedPreprocessAdapter({
      groupRoot: group.sharedConfigRoot,
      hasFragmentsDir: group.hasFragmentsDir,
    })

    const changes = comparisonBase && options.head ? await changedSources(repoRoot, comparisonBase, options.head) : undefined
    const review = options.translationReview ? translationReviewSchema.parse(JSON.parse(options.translationReview)) : undefined
    if (review && (isFork || !changes || review.head !== changes.commit)) {
      throw new Error('Translation review does not match the same-repository PR head')
    }
    const pageSummaries: PrCheckPageSummary[] = []
    const previewPages: PreviewPageOutput[] = []
    // Findings require disposition, but valid MDX previews must remain available for that decision.
    const decisionErrors: LocalizedDocsError[] = []

    for (const page of selectedPages) {
      if (page.lifecycleState === 'pending-initial-translation') {
        if (!options.json) write(`[${page.pageId}] status: pending-initial-translation\n`)
        pageSummaries.push({ pageId: page.pageId, status: 'pending-initial-translation' })
        continue
      }
      if (page.lifecycleState === 'paused') {
        if (!options.json) write(`[${page.pageId}] status: paused\n`)
        pageSummaries.push({ pageId: page.pageId, status: 'paused' })
        continue
      }
      if (page.lifecycleState === 'baseline-missing-error') {
        contentErrors.push(
          localizedError(
            'BASELINE_MISSING',
            `Page "${page.pageId}" has source.md without .baseline.json (baseline-missing-error; must not be treated as initial translation)`,
            { file: `pages/${page.pageId}/.baseline.json`, page: page.pageId },
            1,
          ),
        )
        continue
      }
      if (page.lifecycleState === 'source-missing-error') {
        contentErrors.push(
          localizedError(
            'SOURCE_MISSING',
            `Page "${page.pageId}" (mode=${page.config.mode}) is missing source.md`,
            { file: `pages/${page.pageId}/source.md`, page: page.pageId },
            1,
          ),
        )
        continue
      }

      const pageErrors: LocalizedDocsError[] = []
      const relSourceMd = relative(repoRoot, join(group.realRoot, 'pages', page.pageId, 'source.md')).replace(/\\/g, '/')
      const baselinePath = relSourceMd.replace(/source\.md$/, '.baseline.json')
      let effective = page.baseline
      let githubConfirmation: PrCheckPageSummary['githubConfirmation']
      const routed = pendingItems(page.baseline).filter(viaGitHub)
      if (page.baseline && routed.length && comparisonBase && changes) {
        const raw = await readGitFileAtRef(repoRoot, comparisonBase, baselinePath)
        const prior = raw ? parseBaselineJson(raw) : undefined
        const merged = prior && 'baseline' in prior ? pendingItems(prior.baseline).filter(viaGitHub) : []
        const inherited = new Set(routed.filter(item => merged.some(old => sameFinding(item, old))).map(i => i.id))
        const fresh = routed.filter(i => !inherited.has(i.id))
        if (fresh.length && review) {
          if (!changes.files.has(baselinePath) ||
              await readGitFileAtRef(repoRoot, changes.commit, baselinePath) !== page.baselineJsonText ||
              await readGitFileAtRef(repoRoot, changes.commit, relSourceMd) !== page.sourceMdText) {
            throw new Error('Translation review requires the exact committed Chinese source and baseline')
          }
          if (review.state === 'approved') {
            githubConfirmation = { ...review, items: fresh.map(i => i.id) }
            for (const id of githubConfirmation.items) inherited.add(id)
          }
        }
        effective = withConfirmedItems(page.baseline, inherited)
      }
      if (page.baseline) {
        for (const item of pendingItems(effective).filter(needsDecision)) {
          if (viaGitHub(item) && review?.state === 'preview') continue
          const priority = reviewPriority(item)
          const code = priority === 'fix' ? 'REVIEW_FIX_REQUIRED' : 'REVIEW_CONFIRMATION_REQUIRED'
          decisionErrors.push(localizedError(
            item.origin ? code : 'REVIEW_DECISION_REQUIRED',
            viaGitHub(item)
              ? `必须确认 · ${item.id}（${item.section}）。${item.reason} 核实后请在翻译 PR 的最新提交上选择 Approve。`
              : `${priorityLabel[priority]} · ${item.id}（${item.section}）。${item.reason} 请运行 localized-docs resolve-review，使用 ${allowedActions(item).join('、')} 登记依据。`,
            { file: `pages/${page.pageId}/.baseline.json`, page: page.pageId }, 1,
          ))
        }
        pageErrors.push(
          ...validateBaselineConsistency({
            baseline: page.baseline,
            dirPageId: page.pageId,
            pageConfig: page.config,
            sourceMdText: page.sourceMdText,
            checkPythonSyntax,
            context: { file: `pages/${page.pageId}/.baseline.json`, page: page.pageId },
          }),
        )
      }

      const pageContext = { file: `pages/${page.pageId}/source.md`, page: page.pageId }
      const rawImageCheck = validateMarkdownImages(page.sourceMdText!, {
        site: 'zh-CN',
        ...imageAllowlist,
        context: pageContext,
        allowTemplateVariables: true,
      })
      pageErrors.push(...rawImageCheck.errors)

      if (comparisonBase && page.baseline && changes && (changes.files.has(baselinePath) || changes.files.has(relSourceMd))) {
        for (const item of await lostBranchFindings(repoRoot, comparisonBase, changes.commit, baselinePath, page.baseline)) {
          decisionErrors.push(localizedError(
            'REVIEW_ITEM_LOST',
            `未决项 ${item.id} 已被删除或改写。请恢复原记录并使用 resolve-review 登记决定。`,
            { file: baselinePath, page: page.pageId }, 1,
          ))
        }
      }
      const en = page.config.en_source
      let sourcePair: PrCheckPageSummary['sourcePair']
      if (en && changes?.files.has(relSourceMd)) {
        const enDirectory = en.cloud_page
          ? `cloud-docs/guides/pages/${en.cloud_page}`
          : `shared-docs/guides/pages/${en.shared_page}`
        if (changes.directories.has(enDirectory) &&
            await readGitFileAtRef(repoRoot, changes.commit, relSourceMd) === page.sourceMdText) {
          sourcePair = { commit: changes.commit, enDirectory, zhSha256: sha256Hex(page.sourceMdText!) }
        }
      }
      let baseImageUrls = new Set<string>()
      if (comparisonBase && !relSourceMd.startsWith('..')) {
        const baseSourceText = await readGitFileAtRef(repoRoot, comparisonBase, relSourceMd)
        if (baseSourceText !== undefined) {
          const baseImageCheck = validateMarkdownImages(baseSourceText, {
            site: 'zh-CN',
            ...imageAllowlist,
            allowTemplateVariables: true,
          })
          baseImageUrls = new Set(baseImageCheck.urls)
        }
      }
      for (const url of rawImageCheck.urls) {
        if (!comparisonBase || !baseImageUrls.has(url)) {
          urlsToCheckReachability.add(url)
        }
      }

      const manualsToValidate = localizedPublishManuals(page.pageId, page.config)
      const primaryManual = manualsToValidate.includes('guides') ? 'guides' : manualsToValidate[0]

      let primaryAssembled: Awaited<ReturnType<typeof assembleLocalizedPage>> | undefined
      let primaryProjection: ReturnType<typeof projectDualChannelMdx> | undefined
      const pageImageUrls = new Set<string>(rawImageCheck.urls)

      for (const manual of manualsToValidate) {
        const assembled = await assembleLocalizedPage({
          pageId: page.pageId,
          sourceMd: page.sourceMdText!,
          groupVariables: group.variables,
          pageConfig: page.config,
          manual,
          context: pageContext,
          preprocessAdapter,
          mdxAdapter: localizedMdxAdapter,
          filterCodeVariants,
        })

        if ('errors' in assembled) {
          pageErrors.push(...assembled.errors)
          continue
        }

        const compiledImageCheck = validateMarkdownImages(assembled.mdx, {
          site: 'zh-CN',
          ...imageAllowlist,
          context: pageContext,
        })
        pageErrors.push(...compiledImageCheck.errors)
        for (const url of compiledImageCheck.urls) {
          pageImageUrls.add(url)
          if (!comparisonBase || !baseImageUrls.has(url)) {
            urlsToCheckReachability.add(url)
          }
        }

        const projection = projectDualChannelMdx(assembled.mdx, pageContext)
        pageErrors.push(...projection.errors)

        for (const view of ['current', 'next'] as const) {
          const viewMdx = projection[view].mdx
          const viewLines = viewMdx.split('\n')
          const adaptedView: AdaptedLocalizedPage = {
            markdown: viewMdx,
            components: assembled.components,
            provenance: {
              inputLines: viewLines,
              outputLines: viewLines.map((_, idx) => idx + 1),
            },
          }
          const viewResult = await localizedMdxAdapter.toMdx(adaptedView, pageContext)
          if ('errors' in viewResult) {
            for (const err of viewResult.errors) {
              pageErrors.push({
                ...err,
                message: `[${manual}/${view} channel] ${err.message}`,
              })
            }
          }
        }

        if (manual === primaryManual) {
          primaryAssembled = assembled
          primaryProjection = projection
        }
      }

      if (pageErrors.length > 0 || !primaryAssembled || 'errors' in primaryAssembled || !primaryProjection) {
        contentErrors.push(...pageErrors)
        continue
      }

      const pageStatus: PrCheckPageSummary['status'] =
        page.lifecycleState === 'zh-only-ready' ? 'zh-only-ready' : 'ready'

      previewPages.push({
        pageId: page.pageId,
        currentMdx: primaryProjection.current.mdx,
        nextMdx: primaryProjection.next.mdx,
      })
      pageSummaries.push({
        pageId: page.pageId,
        status: pageStatus,
        ...(sourcePair ? { sourcePair } : {}),
        ...(effective?.review_state ? { review: reviewCounts(effective.review_state.items) } : {}),
        ...(githubConfirmation && { githubConfirmation }),
        components: primaryAssembled.components,
        uiTagCount: primaryAssembled.uiTags.length,
        currentHeadingCount: primaryProjection.current.headings.length,
        nextHeadingCount: primaryProjection.next.headings.length,
        imageUrls: [...pageImageUrls].sort(),
        ...(resolvedOut
          ? {
              previewFiles: {
                current: `current/${page.pageId}.mdx`,
                next: `next/${page.pageId}.mdx`,
              },
            }
          : {}),
      })
      if (!options.json) {
        write(
          `[${page.pageId}] status: ${pageStatus} (uiTags=${primaryAssembled.uiTags.length}, components=${primaryAssembled.components.join(',') || 'none'}, currentHeadings=${primaryProjection.current.headings.length}, nextHeadings=${primaryProjection.next.headings.length})\n`,
        )
      }
    }

    if (isFork && contentErrors.some(err => err.code === 'CLOUD_LOCAL_IMAGE_FORBIDDEN')) {
      const firstLocal = contentErrors.find(err => err.code === 'CLOUD_LOCAL_IMAGE_FORBIDDEN')!
      contentErrors.push(
        localizedError(
          'CLOUD_FORK_IMAGE_OFFLOAD_UNSUPPORTED',
          'Fork PRs cannot run the image offload bot because repository secrets are unavailable. Submit this PR from a branch in zilliztech/zdoc or upload images to Aliyun OSS and use HTTPS URLs.',
          { file: firstLocal.file, page: firstLocal.page },
          firstLocal.line,
        ),
      )
    }

    let checkedImageUrls: string[] = []
    if (!options.skipImageReachability && urlsToCheckReachability.size > 0) {
      const reachability = await verifyImageUrlsReachable([...urlsToCheckReachability], {
        fetchImpl: options.fetchImpl,
      })
      checkedImageUrls = reachability.checked
      contentErrors.push(...reachability.errors)
    }

    const todoResult =
      prBodyText !== undefined
        ? evaluateReviewTodos(prBodyText, {
            requireBlock: options.requireReviewTodos === true,
            file: options.prBodyFile,
          })
        : undefined
    const todoErrors = todoResult?.errors ?? []
    const allErrors = [...contentErrors, ...decisionErrors, ...todoErrors]

    const report: PrCheckReport = {
      schema_version: 1,
      ok: allErrors.length === 0,
      root: group.realRoot,
      pages: pageSummaries,
      ...(checkedImageUrls.length > 0 ? { checkedImageUrls } : {}),
      ...(todoResult ? { review_todos: formatReviewTodosReport(todoResult) } : {}),
      errors: allErrors,
    }

    if (resolvedOut && contentErrors.length === 0) {
      await writePreviewArtifacts({
        resolvedOut,
        resolvedRoot,
        realRoot: group.realRoot,
        pages: previewPages,
        report,
      })
    }

    if (options.json) {
      write(`${JSON.stringify(report, null, 2)}\n`)
      return allErrors.length > 0 ? 1 : 0
    }

    if (allErrors.length > 0) {
      for (const error of allErrors) {
        writeError(`${formatDiagnostic(error)}\n`)
      }
      return 1
    }

    for (const page of pageSummaries) {
      const receipt = page.githubConfirmation
      if (receipt) {
        write(`GitHub PR #${receipt.pr} review ${receipt.reviewId} @ ${receipt.head} · ${page.pageId} 已确认 ${receipt.items.join('、')}\n`)
      }
    }
    write(`Localized docs pr-check passed for ${selectedPages.length} page(s).\n`)
    return 0
  } catch (error) {
    writeError(`PR check failed: ${error instanceof Error ? error.message : String(error)}\n`)
    return 1
  }
}
