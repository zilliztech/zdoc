import { resolve } from 'node:path'
import { readDevSidebarBundle } from '../adapters/dev-sidebar-reader.ts'
import { writeFilesAtomic } from '../adapters/fs-reader.ts'
import { loadTocPageInventory } from '../adapters/page-inventory.ts'
import { exportFeishuToToc } from '../core/export-feishu.ts'
import type { TocSite } from '../core/types.ts'

export interface TocExportFeishuOptions {
  site: TocSite
  devRoot: string
  out: string
  repositoryRoot?: string
  includeLegacyOverrides?: boolean
  json?: boolean
}

export function parseTocExportFeishuArgs(argv: readonly string[]): TocExportFeishuOptions {
  let site: TocSite | undefined
  let devRoot: string | undefined
  let out: string | undefined
  let repositoryRoot: string | undefined
  let includeLegacyOverrides = false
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
    } else if (arg === '--dev-root') {
      devRoot = readValue(i, '--dev-root')
      i += 1
    } else if (arg === '--out') {
      out = readValue(i, '--out')
      i += 1
    } else if (arg === '--repository-root') {
      repositoryRoot = readValue(i, '--repository-root')
      i += 1
    } else if (arg === '--include-legacy-overrides') {
      includeLegacyOverrides = true
    } else if (arg === '--json') {
      json = true
    } else {
      throw new Error(`Unknown or unsupported toc export-feishu option: ${arg}`)
    }
  }

  if (!site) throw new Error('--site is required (en or zh-CN)')
  if (!devRoot) throw new Error('--dev-root is required')
  if (!out) throw new Error('--out is required')

  return {
    site,
    devRoot,
    out,
    ...(repositoryRoot !== undefined ? { repositoryRoot } : {}),
    ...(includeLegacyOverrides ? { includeLegacyOverrides } : {}),
    ...(json ? { json } : {}),
  }
}

export async function runTocExportFeishu(
  options: TocExportFeishuOptions,
  write: (text: string) => void = text => process.stdout.write(text),
  writeError: (text: string) => void = text => process.stderr.write(text),
): Promise<number> {
  try {
    const resolvedDevRoot = resolve(options.devRoot)
    const resolvedRepoRoot = options.repositoryRoot ? resolve(options.repositoryRoot) : process.cwd()

    const bundle = await readDevSidebarBundle({
      devRoot: resolvedDevRoot,
      site: options.site,
      repositoryRoot: resolvedRepoRoot,
      includeLegacyOverrides: options.includeLegacyOverrides,
    })

    const inventory = await loadTocPageInventory({
      site: options.site,
      repositoryRoot: resolvedRepoRoot,
      devRoot: resolvedDevRoot,
    })

    const exported = exportFeishuToToc({
      site: options.site,
      guidesSidebar: bundle.guidesSidebar,
      guidesByocSidebar: bundle.guidesByocSidebar,
      toolsSidebar: bundle.toolsSidebar,
      inventory,
      includeLegacyOverrides: options.includeLegacyOverrides,
      legacyOverrides: bundle.legacyOverrides,
    })

    const outDir = await writeFilesAtomic(resolve(options.out), exported.files, {
      forbiddenOverlapRoots: [resolvedDevRoot],
      stagePrefix: '.toc-export-',
    })

    if (options.json) {
      write(
        `${JSON.stringify(
          {
            ok: true,
            site: options.site,
            out: outDir,
            files: [...exported.files.keys()].sort((a, b) => a.localeCompare(b, 'en')),
            stats: exported.stats,
          },
          null,
          2,
        )}\n`,
      )
      return 0
    }

    write(
      `[toc export-feishu] site=${options.site} out=${outDir} files=${exported.files.size} sections=${exported.stats.sections} shorthand=${exported.stats.shorthandPages} expanded=${exported.stats.expandedPages} groups=${exported.stats.groups} links=${exported.stats.links} releases=${exported.stats.releasesPages}\n`,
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
            errors: [{ code: 'TOC_EXPORT_FAILED', severity: 'error', message }],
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
