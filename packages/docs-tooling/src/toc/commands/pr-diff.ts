import { existsSync } from 'node:fs'
import { appendFile, mkdir } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { readTocSite } from '../adapters/fs-reader.ts'
import { normalizeTocRootPosix, readTocSiteFromGitRef, resolveGitCommitRef } from '../adapters/git-reader.ts'
import {
  diffTocSites,
  formatPrDiffAnnotations,
  formatPrDiffSummaryMarkdown,
  type TocPrDiffSkipReason,
} from '../core/pr-diff.ts'
import type { TocSite, TocTreeDocument } from '../core/types.ts'
import { formatTocDiagnostic } from '../core/types.ts'

export interface TocPrDiffOptions {
  site: TocSite | 'all'
  baseRef: string
  tocRoot: string
  repositoryRoot?: string
  emitGitHubAnnotations: boolean
  summaryFile?: string
  json?: boolean
}

export function parseTocPrDiffArgs(argv: readonly string[]): TocPrDiffOptions {
  let site: TocSite | 'all' = 'all'
  let baseRef: string | undefined
  let tocRoot = 'toc'
  let repositoryRoot: string | undefined
  let emitGitHubAnnotations = false
  let summaryFile: string | undefined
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
    if (arg === '--site') {
      const value = readValue(i, '--site')
      if (value !== 'en' && value !== 'zh-CN' && value !== 'all') {
        throw new Error(`Unsupported --site value "${value}"; expected en, zh-CN, or all`)
      }
      site = value
      i += 1
    } else if (arg === '--base-ref') {
      baseRef = readValue(i, '--base-ref')
      if (baseRef.startsWith('-')) {
        throw new Error(`Invalid --base-ref value "${baseRef}"`)
      }
      i += 1
    } else if (arg === '--toc-root') {
      tocRoot = readValue(i, '--toc-root')
      i += 1
    } else if (arg === '--repository-root') {
      repositoryRoot = readValue(i, '--repository-root')
      i += 1
    } else if (arg === '--emit-github-annotations') {
      emitGitHubAnnotations = true
    } else if (arg === '--summary-file') {
      summaryFile = readValue(i, '--summary-file')
      i += 1
    } else if (arg === '--json') {
      json = true
    } else {
      throw new Error(`Unknown or unsupported toc pr-diff option: ${arg}`)
    }
  }

  if (!baseRef) {
    throw new Error('Missing required option --base-ref <git-ref>')
  }

  return {
    site,
    baseRef,
    tocRoot,
    ...(repositoryRoot !== undefined ? { repositoryRoot } : {}),
    emitGitHubAnnotations,
    ...(summaryFile !== undefined ? { summaryFile } : {}),
    ...(json ? { json } : {}),
  }
}

export async function runTocPrDiff(
  options: TocPrDiffOptions,
  write: (text: string) => void = text => process.stdout.write(text),
  writeError: (text: string) => void = text => process.stderr.write(text),
): Promise<number> {
  const repoRoot = resolve(options.repositoryRoot ?? process.cwd())

  let baseCommitSha: string
  let tocRootPosix: string
  try {
    baseCommitSha = resolveGitCommitRef(repoRoot, options.baseRef)
    tocRootPosix = normalizeTocRootPosix(repoRoot, options.tocRoot)
  } catch (error) {
    writeError(`Error: ${error instanceof Error ? error.message : String(error)}\n`)
    return 2
  }

  const resolvedTocRoot = resolve(repoRoot, options.tocRoot)
  const sites: TocSite[] = options.site === 'all' ? ['en', 'zh-CN'] : [options.site]
  const pairs: Array<{
    site: TocSite
    baseTree?: TocTreeDocument
    headTree?: TocTreeDocument
    skipReason?: TocPrDiffSkipReason
    skipDetail?: string
  }> = []

  for (const targetSite of sites) {
    let baseResult
    try {
      baseResult = readTocSiteFromGitRef({
        repositoryRoot: repoRoot,
        baseCommitSha,
        site: targetSite,
        tocRootPosix,
      })
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      writeError(`[toc pr-diff] Skipping base ${targetSite}: ${detail}\n`)
      pairs.push({ site: targetSite, skipReason: 'invalid-base', skipDetail: detail })
      continue
    }

    if (!baseResult.exists) {
      pairs.push({ site: targetSite, skipReason: 'missing-base' })
      continue
    }
    if (baseResult.errors.length > 0 || !baseResult.tree) {
      for (const diag of baseResult.errors) {
        writeError(`[toc pr-diff] Skipping base ${targetSite}: ${formatTocDiagnostic(diag)}\n`)
      }
      const detail = baseResult.errors[0]?.message ?? 'base TOC parse failed'
      pairs.push({ site: targetSite, skipReason: 'invalid-base', skipDetail: detail })
      continue
    }

    const headIndexPath = join(resolvedTocRoot, targetSite, 'guides', 'index.yaml')
    if (!existsSync(headIndexPath)) {
      pairs.push({ site: targetSite, baseTree: baseResult.tree, skipReason: 'missing-head' })
      continue
    }

    let headResult
    try {
      headResult = await readTocSite(resolvedTocRoot, targetSite, { repositoryRoot: repoRoot, allowFlatFallback: false })
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      writeError(`[toc pr-diff] Skipping head ${targetSite}: ${detail}\n`)
      pairs.push({ site: targetSite, baseTree: baseResult.tree, skipReason: 'invalid-head', skipDetail: detail })
      continue
    }
    if (headResult.errors.length > 0 || !headResult.tree) {
      for (const diag of headResult.errors) {
        writeError(`[toc pr-diff] Skipping head ${targetSite}: ${formatTocDiagnostic(diag)}\n`)
      }
      const detail = headResult.errors[0]?.message ?? 'head TOC parse failed'
      pairs.push({ site: targetSite, baseTree: baseResult.tree, skipReason: 'invalid-head', skipDetail: detail })
      continue
    }

    pairs.push({ site: targetSite, baseTree: baseResult.tree, headTree: headResult.tree })
  }

  const report = diffTocSites(pairs, { baseRef: baseCommitSha })
  const tocRootPrefix = tocRootPosix

  if (options.emitGitHubAnnotations) {
    for (const annotation of formatPrDiffAnnotations(report.findings, { tocRootPrefix })) {
      write(`${annotation}\n`)
    }
  }

  if (options.summaryFile) {
    const summaryPath = resolve(repoRoot, options.summaryFile)
    await mkdir(dirname(summaryPath), { recursive: true })
    await appendFile(summaryPath, formatPrDiffSummaryMarkdown(report, { tocRootPrefix }), 'utf8')
  }

  if (options.json) {
    write(`${JSON.stringify(report, null, 2)}\n`)
  } else {
    const skipped =
      report.skippedSites.length > 0
        ? report.skippedSites.map(entry => `${entry.site}(${entry.reason})`).join(',')
        : 'none'
    write(
      `[toc pr-diff] base=${baseCommitSha.slice(0, 12)} new_current=${report.newCurrentCount} promoted=${report.promotedToCurrentCount} skipped=${skipped}\n`,
    )
  }

  return 0
}
