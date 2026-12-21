import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { readTocSite } from '../adapters/fs-reader.ts'
import { DEFAULT_JA_SIDEBAR_LABELS_PATH, loadJaSidebarLabelsDictionary } from '../adapters/ja-dictionary.ts'
import { loadTocPageInventory } from '../adapters/page-inventory.ts'
import { buildTocSiteAnchors } from '../adapters/site-anchors.ts'
import type { TocDiagnostic, TocSite, TocTreeDocument } from '../core/types.ts'
import { formatTocDiagnostic } from '../core/types.ts'
import { validateToc } from '../core/validate.ts'

export interface TocValidateOptions {
  site: TocSite | 'all'
  tocRoot: string
  repositoryRoot?: string
  devRoot?: string
  checkOrphans: boolean
  jaLabels?: string
  json?: boolean
}

export function parseTocValidateArgs(argv: readonly string[]): TocValidateOptions {
  let site: TocSite | 'all' = 'all'
  let tocRoot = 'toc'
  let repositoryRoot: string | undefined
  let devRoot: string | undefined
  let checkOrphans = true
  let jaLabels: string | undefined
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
    } else if (arg === '--repository-root') {
      repositoryRoot = readValue(i, '--repository-root')
      i += 1
    } else if (arg === '--dev-root') {
      devRoot = readValue(i, '--dev-root')
      i += 1
    } else if (arg === '--check-orphans') {
      checkOrphans = true
    } else if (arg === '--no-check-orphans') {
      checkOrphans = false
    } else if (arg === '--ja-labels') {
      jaLabels = readValue(i, '--ja-labels')
      i += 1
    } else if (arg === '--json') {
      json = true
    } else {
      throw new Error(`Unknown or unsupported toc validate option: ${arg}`)
    }
  }

  return {
    site,
    tocRoot,
    ...(repositoryRoot !== undefined ? { repositoryRoot } : {}),
    ...(devRoot !== undefined ? { devRoot } : {}),
    checkOrphans,
    ...(jaLabels !== undefined ? { jaLabels } : {}),
    ...(json ? { json } : {}),
  }
}

export async function runTocValidate(
  options: TocValidateOptions,
  write: (text: string) => void = text => process.stdout.write(text),
  writeError: (text: string) => void = text => process.stderr.write(text),
): Promise<number> {
  try {
    const repoRoot = resolve(options.repositoryRoot ?? process.cwd())
    const resolvedTocRoot = resolve(repoRoot, options.tocRoot)
    const sites: TocSite[] = options.site === 'all' ? ['en', 'zh-CN'] : [options.site]

    const loadedTrees = new Map<TocSite, TocTreeDocument>()
    const errors: TocDiagnostic[] = []
    const warnings: TocDiagnostic[] = []
    const siteSummaries: Array<{
      site: TocSite
      ok: boolean
      mountedPages: number
      errorCount: number
      warningCount: number
    }> = []

    // Preload requested sites (and peer site when available for EN<->ZH cross-check)
    const readSites = new Set<TocSite>(sites)
    if (options.site === 'en' && existsSync(join(resolvedTocRoot, 'zh-CN', 'guides', 'index.yaml'))) {
      readSites.add('zh-CN')
    }
    for (const targetSite of readSites) {
      const readResult = await readTocSite(resolvedTocRoot, targetSite, {
        repositoryRoot: repoRoot,
        allowFlatFallback: options.site !== 'all' && targetSite === options.site,
      })
      if (sites.includes(targetSite)) {
        errors.push(...readResult.errors)
      }
      if (readResult.tree) {
        loadedTrees.set(targetSite, readResult.tree)
      }
    }

    let jaLabelsMap: Record<string, string> | undefined
    if (sites.includes('en')) {
      const candidatePath = options.jaLabels
        ? resolve(repoRoot, options.jaLabels)
        : join(repoRoot, DEFAULT_JA_SIDEBAR_LABELS_PATH)
      if (options.jaLabels || existsSync(candidatePath)) {
        jaLabelsMap = await loadJaSidebarLabelsDictionary(candidatePath)
      }
    }

    for (const targetSite of sites) {
      const tree = loadedTrees.get(targetSite)
      if (!tree) {
        const siteErrorCount = errors.filter(err => err.site === targetSite).length
        siteSummaries.push({
          site: targetSite,
          ok: false,
          mountedPages: 0,
          errorCount: siteErrorCount,
          warningCount: 0,
        })
        continue
      }

      const inventory = await loadTocPageInventory({
        site: targetSite,
        repositoryRoot: repoRoot,
        devRoot: options.devRoot,
      })
      const siteAnchors = await buildTocSiteAnchors({
        site: targetSite,
        inventory,
        devRoot: options.devRoot,
      })

      const peerSite: TocSite = targetSite === 'en' ? 'zh-CN' : 'en'
      const peerTree = targetSite === 'en' ? loadedTrees.get(peerSite) : undefined

      const validation = validateToc({
        tree,
        inventory,
        siteAnchors,
        checkOrphans: options.checkOrphans,
        peerTree,
        ...(targetSite === 'en' && jaLabelsMap ? { jaLabels: jaLabelsMap } : {}),
      })

      errors.push(...validation.errors)
      warnings.push(...validation.warnings)
      const totalSiteErrors = errors.filter(err => err.site === targetSite).length
      siteSummaries.push({
        site: targetSite,
        ok: totalSiteErrors === 0,
        mountedPages: validation.mountedPages.length,
        errorCount: totalSiteErrors,
        warningCount: validation.warnings.length,
      })
    }

    const ok = errors.length === 0
    if (options.json) {
      write(
        `${JSON.stringify(
          {
            ok,
            sites: siteSummaries,
            errors,
            warnings,
          },
          null,
          2,
        )}\n`,
      )
      return ok ? 0 : 1
    }

    for (const warning of warnings) {
      writeError(`${formatTocDiagnostic(warning)}\n`)
    }
    for (const error of errors) {
      writeError(`${formatTocDiagnostic(error)}\n`)
    }
    for (const summary of siteSummaries) {
      write(
        `[toc validate] site=${summary.site} status=${summary.ok ? 'ok' : 'failed'} pages=${summary.mountedPages} errors=${summary.errorCount} warnings=${summary.warningCount}\n`,
      )
    }

    return ok ? 0 : 1
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (options.json) {
      write(
        `${JSON.stringify(
          {
            ok: false,
            sites: [],
            errors: [{ code: 'TOC_VALIDATE_FAILED', severity: 'error', message }],
            warnings: [],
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
