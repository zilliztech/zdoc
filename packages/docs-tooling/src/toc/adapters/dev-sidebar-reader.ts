import { existsSync } from 'node:fs'
import { lstat, readFile, realpath } from 'node:fs/promises'
import { join, relative, resolve, sep } from 'node:path'
import type { LegacyOverrideData } from '../core/export-feishu.ts'
import type { SidebarItem, TocSite } from '../core/types.ts'
import { assertNoSymlinkedComponents, withinPath } from './fs-reader.ts'

export interface DevSnapshotRecord {
  slug?: string
  title?: string
  labels?: string
  page_url?: string
  publish_targets?: readonly string[]
  release_channel?: string
  placement_type?: string
  output_paths?: readonly string[]
  source_kind?: string
  doc_link?: string | null
  doc_token?: string | null
  shared_page?: { page?: string; page_url?: string }
  cloud_page?: { page?: string; page_url?: string }
  localized_page?: { page?: string; page_url?: string }
}

export interface DevSidebarBundle {
  site: TocSite
  guidesSidebar: SidebarItem[]
  guidesByocSidebar: SidebarItem[]
  toolsSidebar?: SidebarItem[]
  snapshotRecords: DevSnapshotRecord[]
  legacyOverrides?: LegacyOverrideData
}

export async function resolveSafeRootDir(rootPath: string, label: string): Promise<string> {
  const resolved = resolve(rootPath)
  const state = await assertNoSymlinkedComponents(resolved, label)
  if (state === 'absent') {
    throw new Error(`${label} does not exist: ${resolved}`)
  }
  const stat = await lstat(resolved)
  if (!stat.isDirectory()) {
    throw new Error(`${label} must be a directory: ${resolved}`)
  }
  return realpath(resolved)
}

export async function readRegularFileContained(
  filePath: string,
  allowedRealRoot?: string,
): Promise<string> {
  const resolved = resolve(filePath)
  if (allowedRealRoot !== undefined) {
    const rel = relative(allowedRealRoot, resolved)
    if (!withinPath(allowedRealRoot, resolved) || rel === '' || rel.includes('\0')) {
      throw new Error(`Path escapes allowed root: ${resolved}`)
    }
    let current = allowedRealRoot
    for (const segment of rel.split(sep)) {
      current = join(current, segment)
      const segStat = await lstat(current)
      if (segStat.isSymbolicLink()) {
        throw new Error(`Symbolic link is forbidden: ${current}`)
      }
      if (current !== resolved && !segStat.isDirectory()) {
        throw new Error(`Expected directory component: ${current}`)
      }
    }
  } else {
    const state = await assertNoSymlinkedComponents(resolved, 'Sidebar file')
    if (state === 'absent') {
      throw new Error(`File does not exist: ${resolved}`)
    }
  }

  const stat = await lstat(resolved)
  if (stat.isSymbolicLink()) {
    throw new Error(`Symbolic link is forbidden: ${resolved}`)
  }
  if (!stat.isFile()) {
    throw new Error(`Expected regular file: ${resolved}`)
  }

  const realFile = await realpath(resolved)
  if (allowedRealRoot !== undefined && !withinPath(allowedRealRoot, realFile)) {
    throw new Error(`Resolved file escapes allowed root: ${resolved}`)
  }

  return readFile(realFile, 'utf8')
}

/**
 * Parse a generated Docusaurus `.sidebar.js` file strictly as static JSON data
 * without executing arbitrary JavaScript.
 */
export function parseSidebarJsModuleText(raw: string, filePath: string): SidebarItem[] {
  const stripped = raw
    .replace(/^\uFEFF/, '')
    .replace(/^\s*(?:(?:'use strict'|"use strict");?\s*)*/i, '')
    .replace(/^\s*(?:module\.exports\s*=\s*|export\s+default\s+)/, '')
    .replace(/;\s*$/, '')
    .trim()

  let parsed: unknown
  try {
    parsed = JSON.parse(stripped)
  } catch (error) {
    throw new Error(
      `Sidebar file must contain static JSON payload (${filePath}): ${error instanceof Error ? error.message : String(error)}`,
    )
  }

  if (!Array.isArray(parsed)) {
    throw new Error(`Sidebar file did not export a JSON array: ${filePath}`)
  }
  return parsed as SidebarItem[]
}

export async function loadSidebarJsFile(
  filePath: string,
  allowedRealRoot?: string,
): Promise<SidebarItem[]> {
  const code = await readRegularFileContained(filePath, allowedRealRoot)
  return parseSidebarJsModuleText(code, filePath)
}

export async function loadSnapshotRecordsFromFile(
  filePath: string,
  allowedRealRoot?: string,
): Promise<DevSnapshotRecord[]> {
  if (!existsSync(filePath)) return []
  const raw = await readRegularFileContained(filePath, allowedRealRoot)
  const parsed = JSON.parse(raw) as { records?: unknown }
  if (!parsed || !Array.isArray(parsed.records)) return []
  return parsed.records as DevSnapshotRecord[]
}

export async function loadDevSnapshotRecords(
  devRoot: string,
  site: TocSite,
): Promise<DevSnapshotRecord[]> {
  const realDevRoot = await resolveSafeRootDir(devRoot, 'devRoot')
  const fileName =
    site === 'zh-CN' ? 'guides-zh-CN-uat-last-success.json' : 'guides-uat-last-success.json'
  const filePath = join(realDevRoot, 'packages/docs-tooling/src/lark/meta/snapshots', fileName)
  return loadSnapshotRecordsFromFile(filePath, realDevRoot)
}

interface LegacyOverrideCategoryEntry {
  icon?: unknown
  collapsed?: unknown
  customProps?: {
    icon?: unknown
  }
}

interface LegacyOverridesFileShape {
  overrideCategories?: Record<string, LegacyOverrideCategoryEntry>
  items?: Record<string, LegacyOverrideCategoryEntry>
}

function collectLegacyCategoryOverrides(
  parsed: LegacyOverridesFileShape | null | undefined,
  categoryIcons: Record<string, string>,
  categoryCollapsed: Record<string, boolean>,
): void {
  const tables = [parsed?.overrideCategories, parsed?.items]
  for (const table of tables) {
    if (!table || typeof table !== 'object' || Array.isArray(table)) continue
    for (const [key, entry] of Object.entries(table)) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
      const icon = entry.customProps?.icon ?? entry.icon
      if (typeof icon === 'string' && icon.trim() && categoryIcons[key] === undefined) {
        categoryIcons[key] = icon
      }
      if (typeof entry.collapsed === 'boolean' && categoryCollapsed[key] === undefined) {
        categoryCollapsed[key] = entry.collapsed
      }
    }
  }
}

async function loadOptionalLegacyOverrides(
  realDevRoot: string,
  repositoryRoot: string | undefined,
  site: TocSite,
): Promise<LegacyOverrideData | undefined> {
  if (site !== 'en') return undefined
  const sidebarLabels: Record<string, string> = {}
  const categoryIcons: Record<string, string> = {}
  const categoryCollapsed: Record<string, boolean> = {}

  const realRoots: string[] = [realDevRoot]
  if (repositoryRoot) {
    try {
      realRoots.push(await resolveSafeRootDir(repositoryRoot, 'repositoryRoot'))
    } catch {
      // ignore invalid optional repositoryRoot
    }
  }

  for (const base of realRoots) {
    const labelsPath = join(base, 'packages/docs-tooling/src/lark/meta/sidebarLables.json')
    if (!existsSync(labelsPath)) continue
    const parsed = JSON.parse(await readRegularFileContained(labelsPath, base)) as Record<string, unknown>
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string') sidebarLabels[k] = v
    }
    break
  }

  for (const overrideRelPath of ['sidebar-overrides/en/guides.json', 'sidebar-overrides/en/guides-byoc.json']) {
    for (const base of realRoots) {
      const overridesPath = join(base, overrideRelPath)
      if (!existsSync(overridesPath)) continue
      const parsed = JSON.parse(await readRegularFileContained(overridesPath, base)) as LegacyOverridesFileShape
      collectLegacyCategoryOverrides(parsed, categoryIcons, categoryCollapsed)
      break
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
  const realDevRoot = await resolveSafeRootDir(options.devRoot, 'devRoot')
  const sidebarDir = join(realDevRoot, 'generated', options.site, 'sidebars')
  const guidesPath = join(sidebarDir, 'guides.sidebar.js')
  const byocPath = join(sidebarDir, 'guides-byoc.sidebar.js')

  if (!existsSync(guidesPath)) {
    throw new Error(`Missing guides sidebar in --dev-root: ${guidesPath}`)
  }
  if (!existsSync(byocPath)) {
    throw new Error(`Missing guides-byoc sidebar in --dev-root: ${byocPath}`)
  }

  const guidesSidebar = await loadSidebarJsFile(guidesPath, realDevRoot)
  const guidesByocSidebar = await loadSidebarJsFile(byocPath, realDevRoot)

  let toolsSidebar: SidebarItem[] | undefined
  if (options.site === 'zh-CN') {
    const toolsPath = join(sidebarDir, 'tools.sidebar.js')
    if (existsSync(toolsPath)) {
      toolsSidebar = await loadSidebarJsFile(toolsPath, realDevRoot)
    }
  }

  const snapshotRecords = await loadDevSnapshotRecords(realDevRoot, options.site)
  const legacyOverrides = options.includeLegacyOverrides
    ? await loadOptionalLegacyOverrides(realDevRoot, options.repositoryRoot, options.site)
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
