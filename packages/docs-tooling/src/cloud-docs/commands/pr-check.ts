import { execFile } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { lstat, mkdir, mkdtemp, readdir, readFile, realpath, rename, rm, rmdir, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { promisify } from 'node:util'
import { createCloudCompileAdapters } from '../adapters/code-variant-filter.ts'
import {
  DEFAULT_CLOUD_BETA_VALUES,
  inferCloudRepositoryRoot,
  pathsOverlap,
  readCloudGroup,
  validateOutputDirectoryState,
  withinPath,
} from '../adapters/fs-reader.ts'
import { verifyImageUrlsReachable, type FetchLike } from '../adapters/image-reachability.ts'
import { createCloudPreprocessAdapter } from '../adapters/md2md.ts'
import { buildZdocSiteIndex } from '../adapters/zdoc-site-index.ts'
import { compileCloudPage } from '../core/compile.ts'
import { detectPublishPathChanges, parseCloudPageConfig } from '../core/config.ts'
import { findForbiddenImageFiles, validateMarkdownImages } from '../core/images.ts'
import { projectCurrentNext } from '../core/project-channel.ts'
import type {
  CloudCompiledPage,
  CloudDocsError,
  CloudManual,
  PublishPathChangeWarning,
} from '../core/types.ts'
import { cloudError, formatCloudDiagnostic } from '../core/types.ts'

const execFileAsync = promisify(execFile)

export interface PrCheckOptions {
  root: string
  base?: string
  head?: string
  pages?: string[]
  sharedConfig?: string
  repositoryRoot?: string
  devRoot?: string
  previewOut?: string
  fork?: boolean
  imageBedUrl?: string
  allowedImageOrigins?: string[]
  skipImageReachability?: boolean
  fetchImpl?: FetchLike
  json?: boolean
}

export interface PrCheckPageSummary {
  pageId: string
  status: 'ready'
  hasChannelDiff: boolean
  manuals: Array<{
    manual: CloudManual
    publishPath: string
    previewFiles?: {
      current: string
      next: string
    }
  }>
  uiTagCount: number
  imageUrls: string[]
}

export interface PrCheckReport {
  schema_version: 1
  ok: boolean
  root: string
  skipped_reason?: 'root-missing' | 'no-pages'
  pages: PrCheckPageSummary[]
  warnings: PublishPathChangeWarning[]
  notices: CloudDocsError[]
  checkedImageUrls: string[]
  errors: CloudDocsError[]
}

interface PreviewManualOutput {
  pageId: string
  manual: CloudManual
  currentMdx: string
  nextMdx: string
}

function splitPageArg(value: string): string[] {
  return value
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
}

export function parseCloudPrCheckArgs(argv: readonly string[]): PrCheckOptions {
  let root = 'cloud-docs/guides'
  let base: string | undefined
  let head: string | undefined
  const pages: string[] = []
  let sharedConfig: string | undefined
  let repositoryRoot: string | undefined
  let devRoot: string | undefined
  let previewOut: string | undefined
  let fork = false
  let imageBedUrl: string | undefined
  const allowedImageOrigins: string[] = []
  let skipImageReachability = false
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
    if (arg === '--root') {
      root = readValue(i, '--root')
      i += 1
    } else if (arg === '--base' || arg === '--base-sha') {
      base = readValue(i, arg)
      i += 1
    } else if (arg === '--head' || arg === '--head-sha') {
      head = readValue(i, arg)
      i += 1
    } else if (arg === '--page' || arg === '--pages') {
      pages.push(...splitPageArg(readValue(i, arg)))
      i += 1
    } else if (arg === '--shared-config') {
      sharedConfig = readValue(i, '--shared-config')
      i += 1
    } else if (arg === '--repository-root') {
      repositoryRoot = readValue(i, '--repository-root')
      i += 1
    } else if (arg === '--dev-root') {
      devRoot = readValue(i, '--dev-root')
      i += 1
    } else if (arg === '--preview-out') {
      previewOut = readValue(i, '--preview-out')
      i += 1
    } else if (arg === '--fork') {
      fork = true
    } else if (arg === '--image-bed-url') {
      imageBedUrl = readValue(i, '--image-bed-url')
      i += 1
    } else if (arg === '--allowed-image-origin') {
      allowedImageOrigins.push(readValue(i, '--allowed-image-origin'))
      i += 1
    } else if (arg === '--skip-image-reachability') {
      skipImageReachability = true
    } else if (arg === '--json') {
      json = true
    } else {
      throw new Error(`Unknown or unsupported cloud-docs pr-check option: ${arg}`)
    }
  }

  return {
    root,
    ...(base !== undefined ? { base } : {}),
    ...(head !== undefined ? { head } : {}),
    ...(pages.length > 0 ? { pages } : {}),
    ...(sharedConfig !== undefined ? { sharedConfig } : {}),
    ...(repositoryRoot !== undefined ? { repositoryRoot } : {}),
    ...(devRoot !== undefined ? { devRoot } : {}),
    ...(previewOut !== undefined ? { previewOut } : {}),
    ...(fork ? { fork: true } : {}),
    ...(imageBedUrl !== undefined ? { imageBedUrl } : {}),
    ...(allowedImageOrigins.length > 0 ? { allowedImageOrigins } : {}),
    ...(skipImageReachability ? { skipImageReachability: true } : {}),
    ...(json ? { json: true } : {}),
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

async function collectRelativeFilesSafe(dir: string, realBase: string, prefix = ''): Promise<string[]> {
  const results: string[] = []
  const entries = await readdir(dir, { withFileTypes: true })
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name
    const fullPath = join(dir, entry.name)
    const stat = await lstat(fullPath)
    if (stat.isSymbolicLink()) {
      throw new Error(`Symbolic link is forbidden: ${rel}`)
    }
    const resolved = await realpath(fullPath)
    if (!withinPath(realBase, resolved)) {
      throw new Error(`Path escapes directory root: ${rel}`)
    }
    if (stat.isDirectory()) {
      results.push(...(await collectRelativeFilesSafe(fullPath, realBase, rel)))
    } else if (stat.isFile()) {
      results.push(rel)
    }
  }
  return results.sort()
}

async function scanConfigEnDirectory(
  repoRoot: string,
  configDir: string,
  imageAllowlist: { imageBedUrl?: string; allowedOrigins?: readonly string[] } | undefined,
  comparisonBase: string | undefined,
): Promise<{ errors: CloudDocsError[]; addedImageUrls: string[] }> {
  const errors: CloudDocsError[] = []
  const addedImageUrls: string[] = []
  if (!existsSync(configDir)) return { errors, addedImageUrls }

  const stat = await lstat(configDir)
  if (stat.isSymbolicLink()) {
    errors.push(cloudError('SYMLINK_FORBIDDEN', `Shared config directory must not be a symlink: ${configDir}`, { file: configDir }, 1))
    return { errors, addedImageUrls }
  }
  if (!stat.isDirectory()) return { errors, addedImageUrls }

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
      site: 'en',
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
          site: 'en',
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

function buildSummaryMarkdown(report: PrCheckReport): string {
  const lines: string[] = ['# Cloud Docs PR Validation Summary', '']
  lines.push(`- **Status**: ${report.ok ? 'PASS' : 'FAIL'}`)
  lines.push(`- **Root**: \`${report.root}\``)
  if (report.skipped_reason) {
    lines.push(`- **Skipped**: \`${report.skipped_reason}\``)
  }
  lines.push('')

  if (report.warnings.length > 0) {
    lines.push('## Warnings: `publish[].path` Changed (`ja-JP` Retranslation Risk)', '')
    lines.push('> [!WARNING]')
    lines.push('> Changing `publish[].path` on an existing page shifts its English output path and breaks `ja-JP` relative path bindings, risking full Japanese retranslation. Verify corresponding `i18n/ja-JP` paths before merging.')
    lines.push('')
    for (const warning of report.warnings) {
      lines.push(
        `- **${warning.manual}**: \`${warning.previousPath}\` -> \`${warning.currentPath}\` (\`${warning.jaJpImpact.previousJaPath}\` -> \`${warning.jaJpImpact.currentJaPath}\`)`,
      )
    }
    lines.push('')
  }

  if (report.pages.length > 0) {
    lines.push('## Pages', '')
    lines.push('| Page ID | Manuals | Channel Diff | UI Tags | Images | Previews |')
    lines.push('|---|---|---|---|---|---|')
    for (const page of report.pages) {
      const manualsText = page.manuals.map(m => `\`${m.manual}:${m.publishPath}\``).join(', ')
      const previewList = page.manuals
        .filter(m => m.previewFiles)
        .map(m => `\`${m.previewFiles!.current}\`, \`${m.previewFiles!.next}\``)
        .join('; ')
      lines.push(
        `| \`${page.pageId}\` | ${manualsText} | ${page.hasChannelDiff} | ${page.uiTagCount} | ${page.imageUrls.length} | ${previewList || '—'} |`,
      )
    }
    lines.push('')
  }

  if (report.errors.length > 0) {
    lines.push('## Diagnostics', '')
    for (const error of report.errors) {
      lines.push(`- \`${formatCloudDiagnostic(error)}\``)
    }
    lines.push('')
  }

  return `${lines.join('\n')}`
}

async function writePreviewArtifacts(options: {
  resolvedOut: string
  resolvedRoot: string
  realRoot?: string
  previews: readonly PreviewManualOutput[]
  report: PrCheckReport
}): Promise<void> {
  const { resolvedOut, resolvedRoot, realRoot, previews, report } = options
  if (pathsOverlap(resolvedOut, resolvedRoot) || (realRoot && pathsOverlap(resolvedOut, realRoot))) {
    throw new Error(`Preview output directory must not overlap cloud-docs root: ${resolvedOut}`)
  }

  const outState = await validateOutputDirectoryState(resolvedOut)
  if (outState === 'empty') {
    const realOut = await realpath(resolvedOut)
    if (pathsOverlap(realOut, resolvedRoot) || (realRoot && pathsOverlap(realOut, realRoot))) {
      throw new Error(`Preview output directory must not overlap cloud-docs root: ${resolvedOut}`)
    }
  }

  await mkdir(dirname(resolvedOut), { recursive: true })
  const stage = await mkdtemp(join(dirname(resolvedOut), '.cloud-docs-pr-check-'))
  try {
    for (const item of previews) {
      const currentTarget = join(stage, item.manual, 'current', `${item.pageId}.mdx`)
      const nextTarget = join(stage, item.manual, 'next', `${item.pageId}.mdx`)
      if (!withinPath(stage, currentTarget) || !withinPath(stage, nextTarget)) {
        throw new Error(`Preview output escapes staging directory: ${item.pageId}`)
      }
      await mkdir(dirname(currentTarget), { recursive: true })
      await mkdir(dirname(nextTarget), { recursive: true })
      await writeFile(currentTarget, item.currentMdx, { flag: 'wx' })
      await writeFile(nextTarget, item.nextMdx, { flag: 'wx' })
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

async function checkRootDirectoryState(resolvedRoot: string): Promise<'ready' | 'root-missing' | 'no-pages'> {
  let rootStat
  try {
    rootStat = await lstat(resolvedRoot)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return 'root-missing'
    }
    throw error
  }
  if (rootStat.isSymbolicLink()) {
    throw new Error(`Cloud docs root must not be a symbolic link: ${resolvedRoot}`)
  }
  if (!rootStat.isDirectory()) {
    throw new Error(`Cloud docs root must be a directory: ${resolvedRoot}`)
  }
  const pagesDir = join(resolvedRoot, 'pages')
  if (!existsSync(pagesDir)) {
    return 'no-pages'
  }
  const pagesStat = await lstat(pagesDir)
  if (pagesStat.isSymbolicLink()) {
    throw new Error(`Cloud docs pages/ must not be a symbolic link: ${pagesDir}`)
  }
  if (!pagesStat.isDirectory()) {
    throw new Error(`Cloud docs pages must be a directory: ${pagesDir}`)
  }
  const entries = await readdir(pagesDir)
  return entries.length > 0 ? 'ready' : 'no-pages'
}

function isForkFromEventEnv(): boolean {
  const eventPath = process.env.GITHUB_EVENT_PATH
  const repo = process.env.GITHUB_REPOSITORY
  if (!eventPath || !repo || !existsSync(eventPath)) return false
  try {
    const raw = JSON.parse(readFileSync(eventPath, 'utf8')) as {
      pull_request?: { head?: { repo?: { full_name?: string } } }
    }
    const headRepo = raw?.pull_request?.head?.repo?.full_name
    return Boolean(headRepo && headRepo !== repo)
  } catch {
    return false
  }
}

export async function runPrCheck(
  options: PrCheckOptions,
  write: (text: string) => void = text => process.stdout.write(text),
  writeError: (text: string) => void = text => process.stderr.write(text),
): Promise<number> {
  const originalConsoleLog = console.log
  if (options.json) {
    console.log = () => {}
  }
  try {
    const resolvedRoot = resolve(options.root)
    const resolvedOut = options.previewOut !== undefined ? resolve(options.previewOut) : undefined

    if (resolvedOut) {
      if (pathsOverlap(resolvedOut, resolvedRoot)) {
        throw new Error(`Preview output directory must not overlap cloud-docs root: ${resolvedOut}`)
      }
      const outState = await validateOutputDirectoryState(resolvedOut)
      if (outState === 'empty') {
        const realOut = await realpath(resolvedOut)
        if (pathsOverlap(realOut, resolvedRoot)) {
          throw new Error(`Preview output directory must not overlap cloud-docs root: ${resolvedOut}`)
        }
      }
    }

    const inferredRepoRoot = inferCloudRepositoryRoot(options.root, options.repositoryRoot)
    const rawRepoRoot = inferredRepoRoot ?? resolve(options.repositoryRoot ?? process.cwd())
    const repoRoot = await realpath(rawRepoRoot).catch(() => rawRepoRoot)
    const comparisonBase = options.base
      ? await resolveComparisonBase(repoRoot, options.base, options.head)
      : undefined
    const isFork = options.fork === true || isForkFromEventEnv()

    const imageBedUrl = options.imageBedUrl ?? (process.env.IMAGE_BED_URL || undefined)
    const imageAllowlist =
      imageBedUrl || options.allowedImageOrigins?.length
        ? {
            ...(imageBedUrl ? { imageBedUrl } : {}),
            ...(options.allowedImageOrigins?.length ? { allowedOrigins: options.allowedImageOrigins } : {}),
          }
        : undefined

    const configEnDir = options.sharedConfig ? resolve(options.sharedConfig) : resolve(repoRoot, 'config/guides/en')
    const configScan = await scanConfigEnDirectory(repoRoot, configEnDir, imageAllowlist, comparisonBase)

    const rootState = await checkRootDirectoryState(resolvedRoot)
    if (rootState !== 'ready') {
      const errors: CloudDocsError[] = [...configScan.errors]
      // Also scan resolvedRoot for binary image files if root exists without pages/
      if (rootState === 'no-pages') {
        const realRoot = await realpath(resolvedRoot)
        const files = await collectRelativeFilesSafe(realRoot, realRoot)
        errors.push(...findForbiddenImageFiles(files))
      }

      if (isFork && errors.some(err => err.code === 'CLOUD_LOCAL_IMAGE_FORBIDDEN')) {
        const firstLocal = errors.find(err => err.code === 'CLOUD_LOCAL_IMAGE_FORBIDDEN')!
        errors.push(
          cloudError(
            'CLOUD_FORK_IMAGE_OFFLOAD_UNSUPPORTED',
            'Fork PRs cannot run the image offload bot because repository secrets are unavailable. Submit this PR from a branch in zilliztech/zdoc or upload images to the image bed and use HTTPS URLs.',
            { file: firstLocal.file, page: firstLocal.page },
            firstLocal.line,
          ),
        )
      }

      let checkedImageUrls: string[] = []
      if (!options.skipImageReachability && configScan.addedImageUrls.length > 0) {
        const reachability = await verifyImageUrlsReachable(configScan.addedImageUrls, {
          fetchImpl: options.fetchImpl,
        })
        checkedImageUrls = reachability.checked
        errors.push(...reachability.errors)
      }

      const report: PrCheckReport = {
        schema_version: 1,
        ok: errors.length === 0,
        root: resolvedRoot,
        skipped_reason: rootState,
        pages: [],
        warnings: [],
        notices: [],
        checkedImageUrls,
        errors,
      }

      if (resolvedOut) {
        await writePreviewArtifacts({
          resolvedOut,
          resolvedRoot,
          previews: [],
          report,
        })
      }

      if (options.json) {
        write(`${JSON.stringify(report, null, 2)}\n`)
        return errors.length > 0 ? 1 : 0
      }

      if (errors.length > 0) {
        for (const err of errors) {
          writeError(`${formatCloudDiagnostic(err)}\n`)
        }
        return 1
      }

      write(`No cloud-docs pages found under ${resolvedRoot} (${rootState}); pr-check passed.\n`)
      return 0
    }

    const group = await readCloudGroup({
      root: options.root,
      pages: options.pages,
      sharedConfigRoot: options.sharedConfig,
      repositoryRoot: inferredRepoRoot,
    })

    if (resolvedOut) {
      if (pathsOverlap(resolvedOut, group.realRoot)) {
        throw new Error(`Preview output directory must not overlap cloud-docs root: ${resolvedOut}`)
      }
      const outState = await validateOutputDirectoryState(resolvedOut)
      if (outState === 'empty') {
        const realOut = await realpath(resolvedOut)
        if (pathsOverlap(realOut, group.realRoot)) {
          throw new Error(`Preview output directory must not overlap cloud-docs root: ${resolvedOut}`)
        }
      }
    }

    const errors: CloudDocsError[] = [...configScan.errors, ...group.errors]
    const warnings: PublishPathChangeWarning[] = []
    const allNotices: CloudDocsError[] = []
    const compiledPages: CloudCompiledPage[] = []
    const pageSummaries: PrCheckPageSummary[] = []
    const previewOutputs: PreviewManualOutput[] = []
    const urlsToCheckReachability = new Set<string>(configScan.addedImageUrls)

    let siblingCloudPages = group.pages
    if (options.pages?.length) {
      const fullGroup = await readCloudGroup({
        root: options.root,
        sharedConfigRoot: options.sharedConfig,
        repositoryRoot: inferredRepoRoot,
      })
      if (fullGroup.pages.length > 0) {
        siblingCloudPages = fullGroup.pages
      }
    }

    const siteIndex = await buildZdocSiteIndex({
      repositoryRoot: repoRoot,
      devRoot: options.devRoot,
      cloudPages: siblingCloudPages
        .filter(page => page.config !== undefined)
        .map(page => ({
          pageId: page.pageId,
          config: page.config!,
          sourceMdText: page.sourceMdText,
        })),
    })

    const preprocessAdapter = createCloudPreprocessAdapter({
      sharedConfigRoot: group.sharedConfigRoot,
      hasFragmentsDir: group.hasFragmentsDir,
    })
    const adapters = createCloudCompileAdapters(preprocessAdapter)

    for (const page of group.pages) {
      if (!page.config || page.sourceMdText === undefined) continue

      const relPageYaml = relative(repoRoot, join(group.realRoot, 'pages', page.pageId, 'page.yaml')).replace(/\\/g, '/')
      const relSourceMd = relative(repoRoot, join(group.realRoot, 'pages', page.pageId, 'source.md')).replace(/\\/g, '/')

      if (comparisonBase && !relPageYaml.startsWith('..')) {
        const baseYamlText = await readGitFileAtRef(repoRoot, comparisonBase, relPageYaml)
        if (baseYamlText !== undefined) {
          const baseParsed = parseCloudPageConfig(page.pageId, baseYamlText, {
            file: `pages/${page.pageId}/page.yaml`,
            page: page.pageId,
            betaValues: DEFAULT_CLOUD_BETA_VALUES,
          })
          if ('config' in baseParsed) {
            warnings.push(...detectPublishPathChanges(baseParsed.config, page.config))
          }
        }
      }

      let baseImageUrls = new Set<string>()
      if (comparisonBase && !relSourceMd.startsWith('..')) {
        const baseSourceText = await readGitFileAtRef(repoRoot, comparisonBase, relSourceMd)
        if (baseSourceText !== undefined) {
          const baseImageCheck = validateMarkdownImages(baseSourceText, {
            site: 'en',
            ...imageAllowlist,
            allowTemplateVariables: true,
          })
          baseImageUrls = new Set(baseImageCheck.urls)
        }
      }

      const compiled = await compileCloudPage({
        pageId: page.pageId,
        pageYamlText: page.pageYamlText,
        sourceMdText: page.sourceMdText,
        features: group.features,
        variablesJsonText: group.variablesJsonText,
        productNamesYamlText: group.productNamesYamlText,
        productNamesRules: group.productNames,
        tabsRulesYamlText: group.tabsRulesYamlText,
        betaValues: DEFAULT_CLOUD_BETA_VALUES,
        siteIndex,
        imageAllowlist,
        adapters,
      })

      if ('errors' in compiled) {
        errors.push(...compiled.errors)
        // Even if compilation failed, extract valid trusted added/modified image URLs so reachability failures are surfaced.
        const rawTrusted = validateMarkdownImages(page.sourceMdText, {
          site: 'en',
          ...imageAllowlist,
          allowTemplateVariables: true,
        })
        for (const url of rawTrusted.urls) {
          if (!comparisonBase || !baseImageUrls.has(url)) {
            urlsToCheckReachability.add(url)
          }
        }
        continue
      }

      compiledPages.push(compiled)
      allNotices.push(...compiled.notices)
      for (const url of compiled.imageUrls) {
        if (!comparisonBase || !baseImageUrls.has(url)) {
          urlsToCheckReachability.add(url)
        }
      }

      const manualSummaries: PrCheckPageSummary['manuals'] = []
      for (const output of compiled.outputs) {
        const channelView = projectCurrentNext(output.mdx)
        previewOutputs.push({
          pageId: page.pageId,
          manual: output.manual,
          currentMdx: channelView.currentMarkdown,
          nextMdx: channelView.nextMarkdown,
        })
        manualSummaries.push({
          manual: output.manual,
          publishPath: output.publishPath,
          ...(resolvedOut
            ? {
                previewFiles: {
                  current: `${output.manual}/current/${page.pageId}.mdx`,
                  next: `${output.manual}/next/${page.pageId}.mdx`,
                },
              }
            : {}),
        })
      }

      pageSummaries.push({
        pageId: page.pageId,
        status: 'ready',
        hasChannelDiff: compiled.hasChannelDiff,
        manuals: manualSummaries,
        uiTagCount: compiled.uiTags.length,
        imageUrls: compiled.imageUrls,
      })
    }

    if (isFork && errors.some(err => err.code === 'CLOUD_LOCAL_IMAGE_FORBIDDEN')) {
      const firstLocal = errors.find(err => err.code === 'CLOUD_LOCAL_IMAGE_FORBIDDEN')!
      errors.push(
        cloudError(
          'CLOUD_FORK_IMAGE_OFFLOAD_UNSUPPORTED',
          'Fork PRs cannot run the image offload bot because repository secrets are unavailable. Submit this PR from a branch in zilliztech/zdoc or upload images to the image bed and use HTTPS URLs.',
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
      errors.push(...reachability.errors)
    }

    const report: PrCheckReport = {
      schema_version: 1,
      ok: errors.length === 0,
      root: group.realRoot,
      pages: pageSummaries,
      warnings,
      notices: allNotices,
      checkedImageUrls,
      errors,
    }

    if (resolvedOut) {
      await writePreviewArtifacts({
        resolvedOut,
        resolvedRoot,
        realRoot: group.realRoot,
        previews: errors.length === 0 ? previewOutputs : [],
        report,
      })
    }

    if (options.json) {
      write(`${JSON.stringify(report, null, 2)}\n`)
      return errors.length > 0 ? 1 : 0
    }

    for (const warning of warnings) {
      writeError(`WARNING [${warning.manual}] ${warning.code}: ${warning.message}\n`)
      if (process.env.GITHUB_ACTIONS === 'true') {
        write(`::warning title=${warning.code}::${warning.message}\n`)
      }
    }
    for (const notice of allNotices) {
      write(`${formatCloudDiagnostic(notice)}\n`)
    }
    for (const page of compiledPages) {
      const manuals = page.outputs.map(output => `${output.manual}:${output.publishPath}`).join(', ')
      write(
        `[${page.pageId}] status: ready (outputs=${manuals}, channelDiff=${page.hasChannelDiff}, images=${page.imageUrls.length})\n`,
      )
    }

    if (errors.length > 0) {
      for (const error of errors) {
        writeError(`${formatCloudDiagnostic(error)}\n`)
      }
      return 1
    }

    write(`Cloud docs pr-check passed for ${compiledPages.length} page(s).\n`)
    return 0
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (options.json) {
      write(
        `${JSON.stringify(
          {
            schema_version: 1,
            ok: false,
            root: resolve(options.root),
            pages: [],
            warnings: [],
            notices: [],
            checkedImageUrls: [],
            errors: [{ code: 'CLOUD_PR_CHECK_FAILED', message }],
          },
          null,
          2,
        )}\n`,
      )
    } else {
      writeError(`Error: ${message}\n`)
    }
    return 1
  } finally {
    console.log = originalConsoleLog
  }
}
