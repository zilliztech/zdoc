import { resolve } from 'node:path'
import {
  buildForbiddenShadowOutputDirs,
  loadShadowCompareInputs,
  writeShadowOutputFileAtomic,
} from '../adapters/shadow-inputs.ts'
import type { TocShadowCompareReport } from '../core/shadow-compare.ts'
import {
  TOC_SHADOW_AXES,
  TOC_SHADOW_DIFF_CODE,
  compareTocShadow,
  formatMultiSiteShadowCompareSummary,
  formatShadowCompareSummary,
} from '../core/shadow-compare.ts'
import type { TocSite } from '../core/types.ts'
import { formatTocDiagnostic } from '../core/types.ts'

export interface TocShadowCompareOptions {
  site: TocSite | 'all'
  tocRoot: string
  devRoot: string
  repositoryRoot?: string
  reportOut?: string
  summaryOut?: string
  reportOnly: boolean
  masterSha?: string
  devSha?: string
  jaLabels?: string
  snapshot?: string
  candidateSnapshot?: string
  json?: boolean
}

export interface MultiSiteShadowCompareReport {
  schema_version: 1
  site: 'all'
  master_sha: string | null
  dev_baseline_sha: string | null
  ok: boolean
  total_diffs: number
  diagnostic_code: typeof TOC_SHADOW_DIFF_CODE | null
  sites: Record<TocSite, TocShadowCompareReport>
}

export function parseTocShadowCompareArgs(argv: readonly string[]): TocShadowCompareOptions {
  let site: TocSite | 'all' = 'all'
  let tocRoot = 'toc'
  let devRoot: string | undefined
  let repositoryRoot: string | undefined
  let reportOut: string | undefined
  let summaryOut: string | undefined
  let sawReportOnly = false
  let sawFailOnDiff = false
  let masterSha: string | undefined
  let devSha: string | undefined
  let jaLabels: string | undefined
  let snapshot: string | undefined
  let candidateSnapshot: string | undefined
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
    } else if (arg === '--toc-root') {
      tocRoot = readValue(i, '--toc-root')
      i += 1
    } else if (arg === '--dev-root') {
      devRoot = readValue(i, '--dev-root')
      i += 1
    } else if (arg === '--repository-root') {
      repositoryRoot = readValue(i, '--repository-root')
      i += 1
    } else if (arg === '--report-out') {
      reportOut = readValue(i, '--report-out')
      i += 1
    } else if (arg === '--summary-out') {
      summaryOut = readValue(i, '--summary-out')
      i += 1
    } else if (arg === '--report-only') {
      sawReportOnly = true
    } else if (arg === '--fail-on-diff') {
      sawFailOnDiff = true
    } else if (arg === '--master-sha') {
      masterSha = readValue(i, '--master-sha')
      i += 1
    } else if (arg === '--dev-sha') {
      devSha = readValue(i, '--dev-sha')
      i += 1
    } else if (arg === '--ja-labels') {
      jaLabels = readValue(i, '--ja-labels')
      i += 1
    } else if (arg === '--snapshot') {
      snapshot = readValue(i, '--snapshot')
      i += 1
    } else if (arg === '--candidate-snapshot') {
      candidateSnapshot = readValue(i, '--candidate-snapshot')
      i += 1
    } else if (arg === '--json') {
      json = true
    } else {
      throw new Error(`Unknown or unsupported toc shadow-compare option: ${arg}`)
    }
  }

  if (sawReportOnly && sawFailOnDiff) {
    throw new Error('Cannot combine --report-only and --fail-on-diff')
  }
  if (!devRoot) {
    throw new Error('--dev-root is required')
  }

  return {
    site,
    tocRoot,
    devRoot,
    ...(repositoryRoot !== undefined ? { repositoryRoot } : {}),
    ...(reportOut !== undefined ? { reportOut } : {}),
    ...(summaryOut !== undefined ? { summaryOut } : {}),
    reportOnly: sawReportOnly,
    ...(masterSha !== undefined ? { masterSha } : {}),
    ...(devSha !== undefined ? { devSha } : {}),
    ...(jaLabels !== undefined ? { jaLabels } : {}),
    ...(snapshot !== undefined ? { snapshot } : {}),
    ...(candidateSnapshot !== undefined ? { candidateSnapshot } : {}),
    ...(json ? { json } : {}),
  }
}

function formatAxisCompact(report: TocShadowCompareReport): string {
  return TOC_SHADOW_AXES.map(axis => {
    const info = report.axes[axis]
    return `${axis}=${info.skipped ? 'skip' : info.diff_count}`
  }).join(' ')
}

export async function runTocShadowCompare(
  options: TocShadowCompareOptions,
  write: (text: string) => void = text => process.stdout.write(text),
  writeError: (text: string) => void = text => process.stderr.write(text),
): Promise<number> {
  try {
    const repoRoot = resolve(options.repositoryRoot ?? process.cwd())
    const resolvedDevRoot = resolve(options.devRoot)
    const forbiddenOutputDirs = await buildForbiddenShadowOutputDirs([
      repoRoot,
      resolvedDevRoot,
      process.cwd(),
    ])
    const sites: TocSite[] = options.site === 'all' ? ['en', 'zh-CN'] : [options.site]

    if (options.site === 'all' && (options.snapshot || options.candidateSnapshot)) {
      throw new Error(
        '--snapshot and --candidate-snapshot cannot be used with --site all; pass --site en or --site zh-CN',
      )
    }

    const reports: TocShadowCompareReport[] = []
    for (const targetSite of sites) {
      const loaded = await loadShadowCompareInputs({
        site: targetSite,
        tocRoot: options.tocRoot,
        devRoot: resolvedDevRoot,
        repositoryRoot: repoRoot,
        jaLabelsPath: options.jaLabels,
        snapshotPath: options.snapshot,
        candidateSnapshotPath: options.candidateSnapshot,
        masterSha: options.masterSha ?? null,
        devBaselineSha: options.devSha ?? null,
        allowFlatFallback: options.site !== 'all',
      })

      if (loaded.errors.length > 0 || !loaded.input) {
        if (options.json) {
          write(
            `${JSON.stringify(
              {
                schema_version: 1,
                ok: false,
                site: targetSite,
                errors: loaded.errors,
              },
              null,
              2,
            )}\n`,
          )
        } else {
          for (const err of loaded.errors) {
            writeError(`${formatTocDiagnostic(err)}\n`)
          }
        }
        return 1
      }

      reports.push(compareTocShadow(loaded.input))
    }

    const totalDiffs = reports.reduce((sum, report) => sum + report.total_diffs, 0)
    const ok = totalDiffs === 0
    const payload: TocShadowCompareReport | MultiSiteShadowCompareReport =
      options.site === 'all'
        ? {
            schema_version: 1,
            site: 'all',
            master_sha: options.masterSha ?? null,
            dev_baseline_sha: options.devSha ?? null,
            ok,
            total_diffs: totalDiffs,
            diagnostic_code: totalDiffs > 0 ? TOC_SHADOW_DIFF_CODE : null,
            sites: {
              en: reports.find(r => r.site === 'en')!,
              'zh-CN': reports.find(r => r.site === 'zh-CN')!,
            },
          }
        : reports[0]

    const serializedJson = `${JSON.stringify(payload, null, 2)}\n`
    const summaryMarkdown =
      reports.length === 1
        ? formatShadowCompareSummary(reports[0])
        : formatMultiSiteShadowCompareSummary(reports)

    if (options.reportOut) {
      await writeShadowOutputFileAtomic(
        resolve(options.reportOut),
        serializedJson,
        forbiddenOutputDirs,
        'Shadow report output path',
      )
    }

    if (options.summaryOut) {
      await writeShadowOutputFileAtomic(
        resolve(options.summaryOut),
        summaryMarkdown,
        forbiddenOutputDirs,
        'Shadow summary output path',
      )
    }

    if (options.json) {
      write(serializedJson)
    } else {
      for (const report of reports) {
        if (report.total_diffs > 0) {
          writeError(
            `${options.reportOnly ? 'WARNING' : 'ERROR'} [${report.site}] ${TOC_SHADOW_DIFF_CODE}: ${report.total_diffs} diff(s) detected (${formatAxisCompact(report)})\n`,
          )
          for (const diff of report.diffs.slice(0, 20)) {
            writeError(`  - [${diff.axis}/${diff.scope}] (${diff.kind}) ${diff.path}: ${diff.message}\n`)
          }
          if (report.diffs.length > 20) {
            writeError(`  - ... and ${report.diffs.length - 20} additional diff(s)\n`)
          }
        }
        write(
          `[toc shadow-compare] site=${report.site} status=${report.ok ? 'ok' : options.reportOnly ? 'drift-report-only' : 'failed'} diffs=${report.total_diffs} ${formatAxisCompact(report)}\n`,
        )
      }
    }

    if (totalDiffs > 0 && !options.reportOnly) {
      return 1
    }
    return 0
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (options.json) {
      write(
        `${JSON.stringify(
          {
            schema_version: 1,
            ok: false,
            site: options.site,
            errors: [{ code: 'TOC_SHADOW_COMPARE_FAILED', severity: 'error', message }],
          },
          null,
          2,
        )}\n`,
      )
    } else {
      writeError(`Error: ${message}\n`)
    }
    return 1
  }
}
