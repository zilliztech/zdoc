import { resolve } from 'node:path'
import { readTocSite, writeTocBuildOutput } from '../adapters/fs-reader.ts'
import { loadTocPageInventory } from '../adapters/page-inventory.ts'
import { buildTocSiteAnchors } from '../adapters/site-anchors.ts'
import { compileToc } from '../core/compile.ts'
import type { TocSite } from '../core/types.ts'
import { formatTocDiagnostic } from '../core/types.ts'
import { validateToc } from '../core/validate.ts'

export interface TocBuildOptions {
  site: TocSite
  tocRoot: string
  out: string
  repositoryRoot?: string
  devRoot?: string
  checkOrphans: boolean
  json?: boolean
}

export function parseTocBuildArgs(argv: readonly string[]): TocBuildOptions {
  let site: TocSite | undefined
  let tocRoot = 'toc'
  let out: string | undefined
  let repositoryRoot: string | undefined
  let devRoot: string | undefined
  let checkOrphans = true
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
      if (value !== 'en' && value !== 'zh-CN') {
        throw new Error(`Unsupported --site value "${value}"; expected en or zh-CN`)
      }
      site = value
      i += 1
    } else if (arg === '--toc-root') {
      tocRoot = readValue(i, '--toc-root')
      i += 1
    } else if (arg === '--out') {
      out = readValue(i, '--out')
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
    } else if (arg === '--json') {
      json = true
    } else {
      throw new Error(`Unknown or unsupported toc build option: ${arg}`)
    }
  }

  if (!site) throw new Error('--site is required (en or zh-CN)')
  if (!out) throw new Error('--out is required')

  return {
    site,
    tocRoot,
    out,
    ...(repositoryRoot !== undefined ? { repositoryRoot } : {}),
    ...(devRoot !== undefined ? { devRoot } : {}),
    checkOrphans,
    ...(json ? { json } : {}),
  }
}

export async function runTocBuild(
  options: TocBuildOptions,
  write: (text: string) => void = text => process.stdout.write(text),
  writeError: (text: string) => void = text => process.stderr.write(text),
): Promise<number> {
  try {
    const repoRoot = resolve(options.repositoryRoot ?? process.cwd())
    const resolvedTocRoot = resolve(repoRoot, options.tocRoot)
    const readResult = await readTocSite(resolvedTocRoot, options.site, { repositoryRoot: repoRoot })

    if (readResult.errors.length > 0 || !readResult.tree) {
      if (options.json) {
        write(`${JSON.stringify({ ok: false, site: options.site, errors: readResult.errors }, null, 2)}\n`)
      } else {
        for (const err of readResult.errors) writeError(`${formatTocDiagnostic(err)}\n`)
      }
      return 1
    }

    const inventory = await loadTocPageInventory({
      site: options.site,
      repositoryRoot: repoRoot,
      devRoot: options.devRoot,
    })
    const siteAnchors = await buildTocSiteAnchors({
      site: options.site,
      inventory,
      devRoot: options.devRoot,
    })

    const validation = validateToc({
      tree: readResult.tree,
      inventory,
      siteAnchors,
      checkOrphans: options.checkOrphans,
    })

    if (!validation.ok) {
      if (options.json) {
        write(
          `${JSON.stringify(
            {
              ok: false,
              site: options.site,
              errors: validation.errors,
              warnings: validation.warnings,
            },
            null,
            2,
          )}\n`,
        )
      } else {
        for (const err of validation.errors) writeError(`${formatTocDiagnostic(err)}\n`)
      }
      return 1
    }

    const compiled = compileToc({
      tree: readResult.tree,
      inventory,
    })

    const outDir = await writeTocBuildOutput(resolve(options.out), compiled, {
      forbiddenOverlapRoots: [readResult.dir],
    })

    if (options.json) {
      write(
        `${JSON.stringify(
          {
            ok: true,
            site: options.site,
            out: outDir,
            counts: {
              guidesSections: compiled.guidesSidebar.length,
              guidesByocSections: compiled.guidesByocSidebar.length,
              releasesItems: compiled.releasesSidebar.length,
              pageBindings: compiled.pageBindings.length,
              nextRoutes: compiled.expectedChannelRoutes.nextRoutes.length,
              retiredRoutes: compiled.expectedChannelRoutes.retiredRoutes.length,
            },
            expectedChannelRoutes: compiled.expectedChannelRoutes,
          },
          null,
          2,
        )}\n`,
      )
      return 0
    }

    write(
      `[toc build] site=${options.site} out=${outDir} guides=${compiled.guidesSidebar.length} byoc=${compiled.guidesByocSidebar.length} releases=${compiled.releasesSidebar.length} bindings=${compiled.pageBindings.length}\n`,
    )
    return 0
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (options.json) {
      write(
        `${JSON.stringify(
          {
            ok: false,
            site: options.site,
            errors: [{ code: 'TOC_BUILD_FAILED', severity: 'error', message }],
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
