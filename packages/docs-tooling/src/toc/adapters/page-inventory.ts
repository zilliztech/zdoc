import { existsSync } from 'node:fs'
import { lstat, readFile, readdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { collectPageAnchors } from '../../cloud-docs/core/links.ts'
import { headingText } from '../../shared-docs/core/links/anchors.ts'
import { parseYaml } from '../../shared-docs/core/yaml.ts'
import type {
  TocManual,
  TocPageInventory,
  TocPageMetadata,
  TocPageOwner,
  TocPagePublishEntry,
  TocSite,
} from '../core/types.ts'
import { hasInlineChannelDirectives } from '../core/validate.ts'
import { loadDevSnapshotRecords, type DevSnapshotRecord } from './dev-sidebar-reader.ts'

export interface LoadTocPageInventoryOptions {
  site: TocSite
  repositoryRoot?: string
  devRoot?: string
  stagedRoot?: string
  snapshotRecords?: readonly DevSnapshotRecord[]
}

interface ParsedFrontmatter {
  title?: string
  sidebarLabel?: string
  slug?: string
  token?: string
  channel?: string
}

function stripSiteTitleSuffix(title: string): string {
  return title
    .replace(/\s*\|\s*(?:Zilliz Cloud(?:\s+BYOC)?|Cloud|BYOC)\s*$/i, '')
    .trim()
}

export function extractMarkdownTitleAndMeta(markdown: string): ParsedFrontmatter {
  const result: ParsedFrontmatter = {}
  const fmMatch = /^---[ \t]*\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/.exec(markdown)
  if (fmMatch) {
    const parsed = parseYaml(fmMatch[1], 'TOC_YAML_SYNTAX_INVALID', {})
    if ('document' in parsed && parsed.document.value && typeof parsed.document.value === 'object') {
      const record = parsed.document.value as Record<string, unknown>
      if (typeof record.title === 'string' && record.title.trim()) {
        result.title = stripSiteTitleSuffix(record.title)
      }
      if (typeof record.sidebar_label === 'string' && record.sidebar_label.trim()) {
        result.sidebarLabel = record.sidebar_label.trim()
      }
      if (typeof record.slug === 'string' && record.slug.trim()) {
        result.slug = record.slug.trim().replace(/^\/+/, '')
      }
      if (typeof record.token === 'string' && record.token.trim()) {
        result.token = record.token.trim()
      }
      if (typeof record.channel === 'string' && record.channel.trim()) {
        result.channel = record.channel.trim().toLowerCase()
      }
    }
  }
  if (!result.title) {
    const body = fmMatch ? markdown.slice(fmMatch[0].length) : markdown
    const h1 = /^#[ \t]+(.+?)[ \t]*$/m.exec(body)
    if (h1) {
      const cleaned = headingText(h1[1].replace(/\s*\\?\{#[^}]*\}\s*$/u, ''))
      if (cleaned) result.title = cleaned
    }
  }
  return result
}

interface RawPageYamlInfo {
  publish: TocPagePublishEntry[]
  hasExplicitPublish: boolean
  title?: string
  unlisted: boolean
  enSource?: { manual?: TocManual; shared_page?: string; cloud_page?: string }
}

function parseRawPageYaml(text: string): RawPageYamlInfo {
  const empty: RawPageYamlInfo = { publish: [], hasExplicitPublish: false, unlisted: false }
  const parsed = parseYaml(text, 'TOC_YAML_SYNTAX_INVALID', {})
  if ('errors' in parsed) return empty
  const value = parsed.document.value
  if (!value || typeof value !== 'object' || Array.isArray(value)) return empty
  const record = value as Record<string, unknown>

  const publish: TocPagePublishEntry[] = []
  let hasExplicitPublish = false
  if (Array.isArray(record.publish)) {
    for (const item of record.publish) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue
      const entry = item as Record<string, unknown>
      if ((entry.manual === 'guides' || entry.manual === 'guides-byoc') && typeof entry.path === 'string') {
        publish.push({ manual: entry.manual, path: entry.path })
        hasExplicitPublish = true
      }
    }
  }

  let title: string | undefined
  let unlisted = record.unlisted === true
  if (record.metadata && typeof record.metadata === 'object' && !Array.isArray(record.metadata)) {
    const meta = record.metadata as Record<string, unknown>
    if (typeof meta.title === 'string' && meta.title.trim()) {
      title = meta.title.trim()
    }
    if (meta.unlisted === true) unlisted = true
  }

  let enSource: RawPageYamlInfo['enSource']
  if (record.en_source && typeof record.en_source === 'object' && !Array.isArray(record.en_source)) {
    const src = record.en_source as Record<string, unknown>
    enSource = {
      ...(src.manual === 'guides' || src.manual === 'guides-byoc' ? { manual: src.manual } : {}),
      ...(typeof src.shared_page === 'string' ? { shared_page: src.shared_page } : {}),
      ...(typeof src.cloud_page === 'string' ? { cloud_page: src.cloud_page } : {}),
    }
  }

  return {
    publish,
    hasExplicitPublish,
    ...(title !== undefined ? { title } : {}),
    unlisted,
    ...(enSource !== undefined ? { enSource } : {}),
  }
}

async function readRegularFileIfExists(filePath: string): Promise<string | undefined> {
  if (!existsSync(filePath)) return undefined
  const stat = await lstat(filePath)
  if (stat.isSymbolicLink() || !stat.isFile()) return undefined
  return readFile(filePath, 'utf8')
}

async function scanGitPagesDir(
  pagesDir: string,
  owner: Exclude<TocPageOwner, 'dev-fallback'>,
): Promise<Map<string, { info: RawPageYamlInfo; sourceMd?: string }>> {
  const result = new Map<string, { info: RawPageYamlInfo; sourceMd?: string }>()
  if (!existsSync(pagesDir)) return result
  const dirStat = await lstat(pagesDir)
  if (dirStat.isSymbolicLink() || !dirStat.isDirectory()) return result

  const entries = await readdir(pagesDir, { withFileTypes: true })
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const pageDir = join(pagesDir, entry.name)
    const pageStat = await lstat(pageDir)
    if (pageStat.isSymbolicLink() || !pageStat.isDirectory()) continue
    const pageYamlText = await readRegularFileIfExists(join(pageDir, 'page.yaml'))
    if (pageYamlText === undefined) continue
    const info = parseRawPageYaml(pageYamlText)
    const sourceMd = await readRegularFileIfExists(join(pageDir, 'source.md'))
    result.set(entry.name, { info, ...(sourceMd !== undefined ? { sourceMd } : {}) })
  }
  return result
}

interface DevScannedPage {
  pageId: string
  publish: Map<TocManual, string>
  title?: string
  sidebarLabel?: string
  token?: string
  hasNextChannel: boolean
  anchorsByManual: Map<TocManual, ReadonlySet<string>>
}

async function scanMarkdownManualDirs(
  manuals: ReadonlyArray<{ manual: TocManual; baseDir: string }>,
): Promise<Map<string, DevScannedPage>> {
  const scanned = new Map<string, DevScannedPage>()

  for (const { manual, baseDir } of manuals) {
    if (!existsSync(baseDir)) continue
    const baseStat = await lstat(baseDir)
    if (baseStat.isSymbolicLink() || !baseStat.isDirectory()) continue

    const walk = async (dir: string, relPrefix: string): Promise<void> => {
      const entries = await readdir(dir, { withFileTypes: true })
      for (const entry of entries) {
        const fullPath = join(dir, entry.name)
        const stat = await lstat(fullPath)
        if (stat.isSymbolicLink()) continue
        const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name
        if (stat.isDirectory()) {
          await walk(fullPath, rel)
          continue
        }
        if (!stat.isFile() || !/\.mdx?$/i.test(entry.name)) continue
        const publishPath = rel.replace(/\.mdx?$/i, '')
        const fileStem = entry.name.replace(/\.mdx?$/i, '')
        const text = await readFile(fullPath, 'utf8')
        const meta = extractMarkdownTitleAndMeta(text)
        const pageId = meta.slug && !meta.slug.includes('/') ? meta.slug : fileStem
        const anchors = collectPageAnchors(text)
        const hasNext = hasInlineChannelDirectives(text)

        let existing = scanned.get(pageId)
        if (!existing) {
          existing = {
            pageId,
            publish: new Map(),
            hasNextChannel: false,
            anchorsByManual: new Map(),
          }
          scanned.set(pageId, existing)
        }
        existing.publish.set(manual, publishPath)
        if (!existing.title && meta.title) existing.title = meta.title
        if (!existing.sidebarLabel && meta.sidebarLabel) existing.sidebarLabel = meta.sidebarLabel
        if (!existing.token && meta.token) existing.token = meta.token
        if (hasNext) existing.hasNextChannel = true
        existing.anchorsByManual.set(manual, anchors)
      }
    }

    await walk(baseDir, '')
  }

  return scanned
}

async function scanStagedContentTree(
  stagedRoot: string,
  site: TocSite,
): Promise<Map<string, DevScannedPage>> {
  const root = resolve(stagedRoot)
  return scanMarkdownManualDirs([
    { manual: 'guides', baseDir: join(root, site, 'guides', 'content', site, 'guides') },
    { manual: 'guides-byoc', baseDir: join(root, site, 'guides-byoc', 'content', site, 'byoc') },
  ])
}

async function scanDevContentTree(
  devRoot: string,
  site: TocSite,
  providedSnapshotRecords?: readonly DevSnapshotRecord[],
): Promise<Map<string, DevScannedPage>> {
  const resolvedDevRoot = resolve(devRoot)
  const scanned = await scanMarkdownManualDirs([
    { manual: 'guides', baseDir: join(resolvedDevRoot, 'content', site, 'guides') },
    { manual: 'guides-byoc', baseDir: join(resolvedDevRoot, 'content', site, 'byoc') },
  ])

  // Enrich with snapshot records for any pages not present as rendered markdown in devRoot
  const snapshotRecords = providedSnapshotRecords ?? (await loadDevSnapshotRecords(devRoot, site))
  for (const record of snapshotRecords) {
    if (record.placement_type && record.placement_type !== 'canonical') continue
    const pageId = record.slug?.trim().replace(/^\/+/, '')
    if (!pageId) continue
    let existing = scanned.get(pageId)
    if (!existing) {
      existing = {
        pageId,
        publish: new Map(),
        hasNextChannel: false,
        anchorsByManual: new Map(),
      }
      scanned.set(pageId, existing)
    }
    if (!existing.title && typeof record.title === 'string' && record.title.trim()) {
      existing.title = stripSiteTitleSuffix(record.title)
    }
    if (existing.publish.size === 0) {
      const targets = (record.publish_targets ?? []).map(t => String(t).toLowerCase())
      const fallbackPath = record.page_url || pageId
      for (const outputPath of record.output_paths ?? []) {
        const normalized = String(outputPath).replace(/\.mdx?$/i, '')
        const guidesPrefix = `content/${site}/guides/`
        const byocPrefix = `content/${site}/byoc/`
        if (normalized.startsWith(guidesPrefix)) {
          existing.publish.set('guides', normalized.slice(guidesPrefix.length))
        } else if (normalized.startsWith(byocPrefix)) {
          existing.publish.set('guides-byoc', normalized.slice(byocPrefix.length))
        }
      }
      if (existing.publish.size === 0) {
        if (targets.includes('zilliz.saas')) existing.publish.set('guides', fallbackPath)
        if (targets.includes('zilliz.paas')) existing.publish.set('guides-byoc', fallbackPath)
      }
    }
  }

  return scanned
}

export async function loadTocPageInventory(
  options: LoadTocPageInventoryOptions,
): Promise<TocPageInventory> {
  const { site, repositoryRoot, devRoot, stagedRoot, snapshotRecords } = options
  const pages = new Map<string, TocPageMetadata>()
  const devPages = devRoot
    ? await scanDevContentTree(devRoot, site, snapshotRecords)
    : new Map<string, DevScannedPage>()
  const stagedPages = stagedRoot
    ? await scanStagedContentTree(stagedRoot, site)
    : new Map<string, DevScannedPage>()

  if (repositoryRoot) {
    const repo = resolve(repositoryRoot)

    if (site === 'en') {
      const sharedMap = await scanGitPagesDir(join(repo, 'shared-docs/guides/pages'), 'shared-docs')
      const cloudMap = await scanGitPagesDir(join(repo, 'cloud-docs/guides/pages'), 'cloud-docs')

      for (const [pageId, entry] of sharedMap) {
        const dev = devPages.get(pageId)
        const staged = stagedPages.get(pageId)
        const title = entry.info.title ?? staged?.title ?? dev?.title ?? staged?.sidebarLabel ?? dev?.sidebarLabel
        const anchorsByManual = new Map<TocManual, ReadonlySet<string> | null>()
        for (const pub of entry.info.publish) {
          anchorsByManual.set(
            pub.manual,
            staged?.anchorsByManual.get(pub.manual) ?? dev?.anchorsByManual.get(pub.manual) ?? null,
          )
        }
        pages.set(pageId, {
          pageId,
          owner: 'shared-docs',
          publish: entry.info.publish,
          ...(title !== undefined ? { title, defaultLabel: title } : {}),
          ...(entry.info.unlisted ? { unlisted: true } : {}),
          hasNextChannel: staged?.hasNextChannel ?? dev?.hasNextChannel ?? false,
          ...(staged?.token ?? dev?.token ? { token: staged?.token ?? dev?.token } : {}),
          anchorsByManual,
        })
      }

      for (const [pageId, entry] of cloudMap) {
        const dev = devPages.get(pageId)
        const staged = stagedPages.get(pageId)
        const mdMeta = entry.sourceMd ? extractMarkdownTitleAndMeta(entry.sourceMd) : {}
        const title = entry.info.title ?? mdMeta.title ?? staged?.title ?? dev?.title ?? staged?.sidebarLabel ?? dev?.sidebarLabel
        const sourceAnchors = entry.sourceMd ? collectPageAnchors(entry.sourceMd) : null
        const hasNext = entry.sourceMd ? hasInlineChannelDirectives(entry.sourceMd) : (staged?.hasNextChannel ?? dev?.hasNextChannel ?? false)
        const anchorsByManual = new Map<TocManual, ReadonlySet<string> | null>()
        for (const pub of entry.info.publish) {
          anchorsByManual.set(
            pub.manual,
            sourceAnchors ?? staged?.anchorsByManual.get(pub.manual) ?? dev?.anchorsByManual.get(pub.manual) ?? null,
          )
        }

        const existing = pages.get(pageId)
        if (existing) {
          // Ambiguous owner: exists in both shared-docs and cloud-docs!
          existing.ambiguousOwners = ['shared-docs', 'cloud-docs']
          continue
        }

        pages.set(pageId, {
          pageId,
          owner: 'cloud-docs',
          publish: entry.info.publish,
          ...(title !== undefined ? { title, defaultLabel: title } : {}),
          ...(entry.info.unlisted ? { unlisted: true } : {}),
          hasNextChannel: hasNext,
          ...(staged?.token ?? dev?.token ? { token: staged?.token ?? dev?.token } : {}),
          anchorsByManual,
        })
      }
    } else {
      // site === 'zh-CN'
      const localizedMap = await scanGitPagesDir(
        join(repo, 'localized-docs/zh-CN/guides/pages'),
        'localized-docs',
      )
      // Load EN shared/cloud page.yaml lazily only if any localized page omits `publish`
      const needsEnFallback = [...localizedMap.values()].some(entry => !entry.info.hasExplicitPublish)
      const enShared = needsEnFallback
        ? await scanGitPagesDir(join(repo, 'shared-docs/guides/pages'), 'shared-docs')
        : new Map<string, { info: RawPageYamlInfo; sourceMd?: string }>()
      const enCloud = needsEnFallback
        ? await scanGitPagesDir(join(repo, 'cloud-docs/guides/pages'), 'cloud-docs')
        : new Map<string, { info: RawPageYamlInfo; sourceMd?: string }>()

      for (const [pageId, entry] of localizedMap) {
        const dev = devPages.get(pageId)
        const staged = stagedPages.get(pageId)
        const mdMeta = entry.sourceMd ? extractMarkdownTitleAndMeta(entry.sourceMd) : {}
        const title = entry.info.title ?? mdMeta.title ?? staged?.title ?? dev?.title ?? staged?.sidebarLabel ?? dev?.sidebarLabel
        const sourceAnchors = entry.sourceMd ? collectPageAnchors(entry.sourceMd) : null
        const hasNext = entry.sourceMd ? hasInlineChannelDirectives(entry.sourceMd) : (staged?.hasNextChannel ?? dev?.hasNextChannel ?? false)

        let publish: TocPagePublishEntry[] = entry.info.publish
        if (!entry.info.hasExplicitPublish) {
          if (staged && staged.publish.size > 0) {
            publish = [...staged.publish.entries()].map(([manual, path]) => ({ manual, path }))
          } else if (dev && dev.publish.size > 0) {
            publish = [...dev.publish.entries()].map(([manual, path]) => ({ manual, path }))
          } else if (entry.info.enSource?.shared_page && enShared.has(entry.info.enSource.shared_page)) {
            publish = enShared.get(entry.info.enSource.shared_page)!.info.publish
          } else if (entry.info.enSource?.cloud_page && enCloud.has(entry.info.enSource.cloud_page)) {
            publish = enCloud.get(entry.info.enSource.cloud_page)!.info.publish
          } else {
            publish = [{ manual: entry.info.enSource?.manual ?? 'guides', path: `tutorials/${pageId}` }]
          }
        }

        const anchorsByManual = new Map<TocManual, ReadonlySet<string> | null>()
        for (const pub of publish) {
          anchorsByManual.set(
            pub.manual,
            sourceAnchors ?? staged?.anchorsByManual.get(pub.manual) ?? dev?.anchorsByManual.get(pub.manual) ?? null,
          )
        }

        pages.set(pageId, {
          pageId,
          owner: 'localized-docs',
          publish,
          ...(title !== undefined ? { title, defaultLabel: title } : {}),
          ...(entry.info.unlisted ? { unlisted: true } : {}),
          hasNextChannel: hasNext,
          ...(staged?.token ?? dev?.token ? { token: staged?.token ?? dev?.token } : {}),
          anchorsByManual,
        })
      }
    }
  }

  // Add remaining pages from stagedRoot (when repositoryRoot was not provided) and devRoot as `dev-fallback`
  for (const sourceMap of [stagedPages, devPages]) {
    for (const [pageId, scannedPage] of sourceMap) {
      if (pages.has(pageId)) continue
      if (scannedPage.publish.size === 0) continue
      const publish: TocPagePublishEntry[] = [...scannedPage.publish.entries()].map(([manual, path]) => ({
        manual,
        path,
      }))
      const anchorsByManual = new Map<TocManual, ReadonlySet<string> | null>()
      for (const [manual, anchors] of scannedPage.anchorsByManual) {
        anchorsByManual.set(manual, anchors)
      }
      const title = scannedPage.title ?? scannedPage.sidebarLabel
      pages.set(pageId, {
        pageId,
        owner: 'dev-fallback',
        publish,
        ...(title !== undefined ? { title, defaultLabel: title } : {}),
        hasNextChannel: scannedPage.hasNextChannel,
        ...(scannedPage.token ? { token: scannedPage.token } : {}),
        anchorsByManual,
      })
    }
  }

  return { site, pages }
}
