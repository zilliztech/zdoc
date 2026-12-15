import { existsSync } from 'node:fs'
import { lstat, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import vm from 'node:vm'
import type { LegacyOverrideData } from '../core/export-feishu.ts'
import type { SidebarItem, TocSite } from '../core/types.ts'

export interface DevSnapshotRecord {
  slug?: string
  title?: string
  labels?: string
  page_url?: string
  publish_targets?: readonly string[]
  release_channel?: string
  placement_type?: string
  output_paths?: readonly string[]
}

export interface DevSidebarBundle {
  site: TocSite
  guidesSidebar: SidebarItem[]
  guidesByocSidebar: SidebarItem[]
  toolsSidebar?: SidebarItem[]
  snapshotRecords: DevSnapshotRecord[]
  legacyOverrides?: LegacyOverrideData
}

async function readRegularFileSafe(filePath: string): Promise<string> {
  const stat = await lstat(filePath)
  if (stat.isSymbolicLink()) {
    throw new Error(`Symbolic link is forbidden: ${filePath}`)
  }
  if (!stat.isFile()) {
    throw new Error(`Expected regular file: ${filePath}`)
  }
  return readFile(filePath, 'utf8')
}

export async function loadSidebarJsFile(filePath: string): Promise<SidebarItem[]> {
  const code = await readRegularFileSafe(filePath)
  const moduleObj: { exports: unknown } = { exports: {} }
  const sandbox = {
    module: moduleObj,
    exports: moduleObj.exports,
  }
  vm.runInNewContext(code, sandbox, { filename: filePath, timeout: 5000 })
  const exported = (moduleObj.exports as { default?: unknown })?.default ?? moduleObj.exports
  if (!Array.isArray(exported)) {
    throw new Error(`Sidebar file did not export an array: ${filePath}`)
  }
  return exported as SidebarItem[]
}

export async function loadDevSnapshotRecords(
  devRoot: string,
  site: TocSite,
): Promise<DevSnapshotRecord[]> {
  const fileName =
    site === 'zh-CN' ? 'guides-zh-CN-uat-last-success.json' : 'guides-uat-last-success.json'
  const filePath = join(resolve(devRoot), 'packages/docs-tooling/src/lark/meta/snapshots', fileName)
  if (!existsSync(filePath)) return []
  const raw = await readRegularFileSafe(filePath)
  const parsed = JSON.parse(raw) as { records?: unknown }
  if (!parsed || !Array.isArray(parsed.records)) return []
  return parsed.records as DevSnapshotRecord[]
}

async function loadOptionalLegacyOverrides(
  devRoot: string,
  repositoryRoot: string | undefined,
  site: TocSite,
): Promise<LegacyOverrideData | undefined> {
  if (site !== 'en') return undefined
  const sidebarLabels: Record<string, string> = {}
  const categoryIcons: Record<string, string> = {}
  const categoryCollapsed: Record<string, boolean> = {}

  const candidates = [devRoot, ...(repositoryRoot ? [repositoryRoot] : [])]
  for (const base of candidates) {
    const labelsPath = join(resolve(base), 'packages/docs-tooling/src/lark/meta/sidebarLables.json')
    if (existsSync(labelsPath)) {
      try {
        const parsed = JSON.parse(await readRegularFileSafe(labelsPath)) as Record<string, unknown>
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === 'string') sidebarLabels[k] = v
        }
        break
      } catch {
        // ignore unreadable legacy file
      }
    }
  }

  for (const base of candidates) {
    const overridesPath = join(resolve(base), 'sidebar-overrides/en/guides.json')
    if (existsSync(overridesPath)) {
      try {
        const parsed = JSON.parse(await readRegularFileSafe(overridesPath)) as {
          items?: Record<string, { icon?: string; collapsed?: boolean }>
        }
        for (const [k, v] of Object.entries(parsed?.items ?? {})) {
          if (typeof v?.icon === 'string' && v.icon) categoryIcons[k] = v.icon
          if (typeof v?.collapsed === 'boolean') categoryCollapsed[k] = v.collapsed
        }
        break
      } catch {
        // ignore unreadable legacy file
      }
    }
  }

  return { sidebarLabels, categoryIcons, categoryCollapsed }
}

export async function readDevSidebarBundle(options: {
  devRoot: string
  site: TocSite
  repositoryRoot?: string
  includeLegacyOverrides?: boolean
}): Promise<DevSidebarBundle> {
  const resolvedDevRoot = resolve(options.devRoot)
  const sidebarDir = join(resolvedDevRoot, 'generated', options.site, 'sidebars')
  const guidesPath = join(sidebarDir, 'guides.sidebar.js')
  const byocPath = join(sidebarDir, 'guides-byoc.sidebar.js')

  if (!existsSync(guidesPath)) {
    throw new Error(`Missing guides sidebar in --dev-root: ${guidesPath}`)
  }
  if (!existsSync(byocPath)) {
    throw new Error(`Missing guides-byoc sidebar in --dev-root: ${byocPath}`)
  }

  const guidesSidebar = await loadSidebarJsFile(guidesPath)
  const guidesByocSidebar = await loadSidebarJsFile(byocPath)

  let toolsSidebar: SidebarItem[] | undefined
  if (options.site === 'zh-CN') {
    const toolsPath = join(sidebarDir, 'tools.sidebar.js')
    if (existsSync(toolsPath)) {
      toolsSidebar = await loadSidebarJsFile(toolsPath)
    }
  }

  const snapshotRecords = await loadDevSnapshotRecords(resolvedDevRoot, options.site)
  const legacyOverrides = options.includeLegacyOverrides
    ? await loadOptionalLegacyOverrides(resolvedDevRoot, options.repositoryRoot, options.site)
    : undefined

  return {
    site: options.site,
    guidesSidebar,
    guidesByocSidebar,
    ...(toolsSidebar !== undefined ? { toolsSidebar } : {}),
    snapshotRecords,
    ...(legacyOverrides !== undefined ? { legacyOverrides } : {}),
  }
}
