import { existsSync } from 'node:fs'
import { lstat, mkdir, readdir, realpath, rename, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import type { DevContentDocMeta, LiveSourceBinding, ShadowCompareInput } from '../core/shadow-compare.ts'
import { classifySnapshotRecordOwner } from '../core/shadow-compare.ts'
import type { TocDiagnostic, TocManual, TocSite } from '../core/types.ts'
import {
  loadSnapshotRecordsFromFile,
  readDevSidebarBundle,
  readRegularFileContained,
  resolveSafeRootDir,
} from './dev-sidebar-reader.ts'
import { assertNoSymlinkedComponents, readTocSite, withinPath } from './fs-reader.ts'
import { DEFAULT_JA_SIDEBAR_LABELS_PATH, loadJaSidebarLabelsDictionary } from './ja-dictionary.ts'
import { loadTocPageInventory } from './page-inventory.ts'
import { buildTocSiteAnchors } from './site-anchors.ts'

export const FORBIDDEN_SHADOW_WRITE_SUBDIRS = [
  'content',
  'generated',
  'i18n',
  'toc',
  '.translation-cache',
  'config/generated',
  'docs',
  'docs-byoc',
  'reference',
  'sidebar-overrides/en',
  'packages/docs-tooling/src/lark/meta/assembly',
  'packages/docs-tooling/src/lark/meta/reports',
  'packages/docs-tooling/src/lark/meta/snapshots',
] as const

/**
 * Extract `slug`, `channel`, and `token` frontmatter fields using the exact
 * regex rules of `apps/docs/plugins/release-channel-routes/index.js`.
 */
export function parseChannelFrontmatter(markdown: string): {
  slug?: string
  channel?: string
  token?: string
} {
  const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---/.exec(markdown)
  if (!fmMatch) return {}
  const frontmatter = fmMatch[1]
  const slugMatch = /^slug:\s*(.+)$/m.exec(frontmatter)
  const channelMatch = /^channel:\s*(\S+)\s*$/m.exec(frontmatter)
  const tokenMatch = /^token:\s*['"]?([^'"\r\n]+)['"]?\s*$/m.exec(frontmatter)
  return {
    ...(slugMatch && slugMatch[1].trim() ? { slug: slugMatch[1].trim() } : {}),
    ...(channelMatch && channelMatch[1].trim()
      ? { channel: channelMatch[1].trim().toLowerCase() }
      : {}),
    ...(tokenMatch && tokenMatch[1].trim() ? { token: tokenMatch[1].trim() } : {}),
  }
}

export async function scanDevContentDocs(
  devRoot: string,
  site: TocSite,
): Promise<DevContentDocMeta[]> {
  const realDevRoot = await resolveSafeRootDir(devRoot, 'devRoot')
  const docs: DevContentDocMeta[] = []
  const manuals: Array<{ manual: TocManual; subdir: string }> = [
    { manual: 'guides', subdir: join('content', site, 'guides') },
    { manual: 'guides-byoc', subdir: join('content', site, 'byoc') },
  ]

  for (const { manual, subdir } of manuals) {
    const baseDir = join(realDevRoot, subdir)
    if (!existsSync(baseDir)) continue
    const baseStat = await lstat(baseDir)
    if (baseStat.isSymbolicLink()) {
      throw new Error(`Symbolic link is forbidden inside dev content directory: ${baseDir}`)
    }
    if (!baseStat.isDirectory()) continue

    const walk = async (dir: string, relPrefix: string): Promise<void> => {
      const entries = await readdir(dir, { withFileTypes: true })
      entries.sort((a, b) => a.name.localeCompare(b.name, 'en'))
      for (const entry of entries) {
        const fullPath = join(dir, entry.name)
        const stat = await lstat(fullPath)
        if (stat.isSymbolicLink()) {
          throw new Error(`Symbolic link is forbidden inside dev content directory: ${fullPath}`)
        }
        const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name
        if (stat.isDirectory()) {
          await walk(fullPath, rel)
          continue
        }
        if (!stat.isFile() || !/\.mdx?$/i.test(entry.name)) continue
        const text = await readRegularFileContained(fullPath, realDevRoot)
        const fm = parseChannelFrontmatter(text)
        docs.push({
          manual,
          relativePath: rel,
          ...fm,
        })
      }
    }

    await walk(baseDir, '')
  }

  return docs
}

export interface LoadShadowCompareInputsOptions {
  site: TocSite
  tocRoot: string
  devRoot: string
  repositoryRoot: string
  jaLabelsPath?: string
  snapshotPath?: string
  masterSha?: string | null
  devBaselineSha?: string | null
  allowFlatFallback?: boolean
}

export interface LoadShadowCompareInputsResult {
  input?: ShadowCompareInput
  errors: TocDiagnostic[]
}

export async function loadShadowCompareInputs(
  options: LoadShadowCompareInputsOptions,
): Promise<LoadShadowCompareInputsResult> {
  const repoRoot = await resolveSafeRootDir(options.repositoryRoot, 'repositoryRoot')
  const realDevRoot = await resolveSafeRootDir(options.devRoot, 'devRoot')
  const resolvedTocRoot = resolve(repoRoot, options.tocRoot)

  const readResult = await readTocSite(resolvedTocRoot, options.site, {
    allowFlatFallback: options.allowFlatFallback ?? false,
  })
  if (readResult.errors.length > 0 || !readResult.tree) {
    return { errors: readResult.errors }
  }

  const bundle = await readDevSidebarBundle({
    devRoot: realDevRoot,
    site: options.site,
    repositoryRoot: repoRoot,
    includeLegacyOverrides: false,
  })

  let snapshotRecords = bundle.snapshotRecords
  if (options.snapshotPath) {
    const resolvedSnapshot = resolve(repoRoot, options.snapshotPath)
    if (!existsSync(resolvedSnapshot)) {
      throw new Error(`Snapshot file does not exist: ${resolvedSnapshot}`)
    }
    snapshotRecords = await loadSnapshotRecordsFromFile(resolvedSnapshot)
  }

  const liveSourceBindings: LiveSourceBinding[] = []
  const seenBindingPages = new Set<string>()
  for (const record of snapshotRecords) {
    if (record.placement_type && record.placement_type !== 'canonical') continue
    const pageId = record.slug?.trim()
    if (!pageId || seenBindingPages.has(pageId)) continue
    seenBindingPages.add(pageId)
    const classified = classifySnapshotRecordOwner(record)
    liveSourceBindings.push({
      pageId,
      owner: classified.owner,
      pendingFeishuCutover: classified.pendingFeishuCutover,
      ...(classified.declaredGitHubOwner ? { declaredGitHubOwner: classified.declaredGitHubOwner } : {}),
    })
  }

  const devContentDocs = await scanDevContentDocs(realDevRoot, options.site)

  const inventory = await loadTocPageInventory({
    site: options.site,
    repositoryRoot: repoRoot,
    devRoot: realDevRoot,
  })

  const siteAnchors = await buildTocSiteAnchors({
    site: options.site,
    inventory,
    devRoot: realDevRoot,
  })

  let jaLabels: Record<string, string> | undefined
  if (options.site === 'en') {
    const dictionaryPath = options.jaLabelsPath
      ? resolve(repoRoot, options.jaLabelsPath)
      : join(repoRoot, DEFAULT_JA_SIDEBAR_LABELS_PATH)
    jaLabels = await loadJaSidebarLabelsDictionary(dictionaryPath)
  }

  return {
    input: {
      site: options.site,
      tree: readResult.tree,
      inventory,
      devSidebars: {
        guidesSidebar: bundle.guidesSidebar,
        guidesByocSidebar: bundle.guidesByocSidebar,
        ...(bundle.toolsSidebar !== undefined ? { toolsSidebar: bundle.toolsSidebar } : {}),
      },
      devContentDocs,
      liveSourceBindings,
      siteAnchors,
      ...(jaLabels !== undefined ? { jaLabels } : {}),
      masterSha: options.masterSha ?? null,
      devBaselineSha: options.devBaselineSha ?? null,
    },
    errors: [],
  }
}

export async function buildForbiddenShadowOutputDirs(roots: readonly string[]): Promise<string[]> {
  const dirs = new Set<string>()
  for (const root of roots) {
    const resolved = resolve(root)
    let realRoot = resolved
    if (existsSync(resolved)) {
      try {
        realRoot = await realpath(resolved)
      } catch {
        realRoot = resolved
      }
    }
    for (const base of [resolved, realRoot]) {
      for (const subdir of FORBIDDEN_SHADOW_WRITE_SUBDIRS) {
        dirs.add(resolve(base, subdir))
      }
    }
  }
  return [...dirs]
}

export async function assertSafeShadowOutputPath(
  filePath: string,
  forbiddenDirs: readonly string[],
  label = 'Shadow output path',
): Promise<string> {
  const resolved = resolve(filePath)
  const state = await assertNoSymlinkedComponents(resolved, label)
  if (state === 'exists') {
    const stat = await lstat(resolved)
    if (stat.isSymbolicLink()) {
      throw new Error(`${label} must not be a symbolic link: ${resolved}`)
    }
    if (stat.isDirectory()) {
      throw new Error(`${label} must be a file path, not a directory: ${resolved}`)
    }
  }

  for (const forbidden of forbiddenDirs) {
    if (withinPath(forbidden, resolved)) {
      throw new Error(
        `${label} must not write into protected content, generated, i18n, toc, or dev-owned paths: ${resolved}`,
      )
    }
  }
  return resolved
}

export async function writeShadowOutputFileAtomic(
  filePath: string,
  content: string,
  forbiddenDirs: readonly string[],
  label = 'Shadow output path',
): Promise<string> {
  const resolved = await assertSafeShadowOutputPath(filePath, forbiddenDirs, label)
  const parentDir = dirname(resolved)
  await mkdir(parentDir, { recursive: true })
  const realParent = await realpath(parentDir)
  const realTarget = join(realParent, basename(resolved))
  for (const forbidden of forbiddenDirs) {
    if (withinPath(forbidden, realTarget)) {
      throw new Error(
        `${label} resolves inside protected path: ${resolved}`,
      )
    }
  }

  const tempPath = join(
    realParent,
    `.${basename(resolved)}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2, 8)}.tmp`,
  )
  try {
    await writeFile(tempPath, content, { flag: 'wx', encoding: 'utf8' })
    await rename(tempPath, realTarget)
    return realTarget
  } catch (error) {
    await rm(tempPath, { force: true })
    throw error
  }
}
