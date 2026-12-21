import { createHash } from 'node:crypto'
import { parseFeatureCatalog } from '../../features/schema.ts'
import { parseLocalizedPageConfig } from '../../localized-docs/core/config.ts'
import { englishGuidesPublish, resolveLocalizedPublish } from '../../localized-docs/core/publish.ts'
import type { EnSourceConfig } from '../../localized-docs/core/types.ts'
import { parseYaml } from '../../shared-docs/core/yaml.ts'
import { compileToc } from '../core/compile.ts'
import {
  buildTocControlPlaneView,
  type GuidesControlPlaneSource,
  type GuidesTocSource,
  type TocActiveSharedState,
  type TocControlPlaneIdFactory,
  type TocGuidesControlPlaneView,
} from '../core/control-plane.ts'
import { parseTocIndexYaml, parseTocSectionYaml } from '../core/schema.ts'
import { hasInlineChannelDirectivesLite, validateToc } from '../core/validate-toc.ts'
import type {
  TocDiagnostic,
  TocManual,
  TocPageInventory,
  TocPageMetadata,
  TocPagePublishEntry,
  TocSectionDocument,
  TocSite,
  TocTreeDocument,
} from '../core/types.ts'

function sha256Hex(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex')
}

function compareCodePoints(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0
}

const VALID_TOC_SOURCES = new Set<GuidesTocSource>(['feishu', 'git'])

export function resolveGuidesTocSource(env: NodeJS.ProcessEnv = process.env): GuidesTocSource {
  const raw = env?.GUIDES_TOC_SOURCE
  if (raw === undefined || raw === '') return 'feishu'
  const normalized = String(raw).trim()
  if (normalized === '') return 'feishu'
  if (VALID_TOC_SOURCES.has(normalized as GuidesTocSource)) {
    return normalized as GuidesTocSource
  }
  throw new Error(
    `Invalid GUIDES_TOC_SOURCE value "${raw}"; expected "feishu" or "git"`,
  )
}

export function resolveGuidesControlPlaneSource(
  options: {
    source?: string
    env?: NodeJS.ProcessEnv
    fallback?: GuidesControlPlaneSource
  } = {},
): GuidesControlPlaneSource {
  const { source, env = process.env, fallback = 'feishu-snapshot' } = options
  if (source !== undefined && source !== '') {
    const normalized = String(source).trim()
    if (normalized === 'git-toc' || normalized === 'git') return 'git-toc'
    if (normalized === 'feishu-snapshot' || normalized === 'feishu') return 'feishu-snapshot'
    throw new Error(
      `Invalid Guides control-plane source "${source}"; expected "git-toc", "feishu-snapshot", "git", or "feishu"`,
    )
  }
  const envRaw = env?.GUIDES_TOC_SOURCE
  if (envRaw !== undefined && String(envRaw).trim() !== '') {
    return resolveGuidesTocSource(env) === 'git' ? 'git-toc' : 'feishu-snapshot'
  }
  return fallback
}

/**
 * Deterministic alphanumeric synthetic record ID matching `/^[a-z0-9]+$/` (27 chars),
 * satisfying `shared-docs/adapters/updates/selected-lifecycle.ts` strict `/^[a-zA-Z0-9]+$/`.
 */
export function tocRecordId(site: TocSite, pageId: string): string {
  return `toc${sha256Hex(`guides-record:${site}:${pageId}`).slice(0, 24)}`
}

/**
 * Deterministic alphanumeric synthetic table ID matching `/^[a-z0-9]+$/` (24 chars),
 * satisfying `shared-docs/adapters/updates/selected-lifecycle.ts` strict `/^[a-zA-Z0-9]+$/`.
 */
export function tocTableId(site: TocSite, sectionFile: string): string {
  return `toctbl${sha256Hex(`guides-section:${site}:${sectionFile}`).slice(0, 18)}`
}

export function tocBaseAppToken(site: TocSite): string {
  return site === 'zh-CN' ? 'gittoczh' : 'gittocen'
}

export function createTocIdFactory(): TocControlPlaneIdFactory {
  return {
    recordId: tocRecordId,
    tableId: tocTableId,
    digest: sha256Hex,
  }
}

export interface LoadedTocGuidesControlPlane {
  readonly view: TocGuidesControlPlaneView
  readonly tocTreeSha256: string
  readonly tree: TocTreeDocument
  readonly inventory: TocPageInventory
  readonly baselineActive: TocActiveSharedState | null
}

export interface ParsedPageYamlMeta {
  publish: TocPagePublishEntry[]
  hasExplicitPublish: boolean
  title?: string
  unlisted: boolean
  enSource?: EnSourceConfig
  inheritableGuides?: TocPagePublishEntry[]
}

export interface ParsedMarkdownFrontmatter {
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

function stripHeadingMarkdown(raw: string): string {
  return raw
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~]/g, '')
    .trim()
}

// The two channels share one sidebar. A raw H1 at or after a feature
// opening can include preview-only prose, even when the heading itself
// has no tags. Prefer an explicit label or metadata title, then the slug.
export function cloudSourceTitle(
  pageId: string,
  source: string | undefined,
  extract: (markdown: string) => { title?: string },
): string | undefined {
  if (!source) return undefined
  const opening = source.search(/<Feature(?=[\s/>])/)
  if (opening >= 0) {
    const h1 = /^#[ \t]+.*$/m.exec(source)
    if (!h1 || opening < h1.index + h1[0].length) return pageId
  }
  return extract(source).title
}

export function extractMarkdownTitleAndMetaLite(markdown: string): ParsedMarkdownFrontmatter {
  const result: ParsedMarkdownFrontmatter = {}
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
      const cleaned = stripHeadingMarkdown(h1[1].replace(/\s*\\?\{#[^}]*\}\s*$/u, ''))
      if (cleaned) result.title = cleaned
    }
  }
  return result
}

export function parsePageYamlMeta(text: string, localizedPageId?: string): ParsedPageYamlMeta {
  if (localizedPageId !== undefined) {
    const result = parseLocalizedPageConfig(localizedPageId, text)
    if ('errors' in result) {
      const error = result.errors[0]
      throw new Error(`${error.code} (${error.file}:${error.line}): ${error.message}`)
    }
    const { publish, en_source } = result.config
    return { publish: publish ?? [], hasExplicitPublish: !!publish, unlisted: false, enSource: en_source }
  }

  const empty: ParsedPageYamlMeta = { publish: [], hasExplicitPublish: false, unlisted: false }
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
    if (typeof meta.title === 'string' && meta.title.trim()) title = meta.title.trim()
    if (meta.unlisted === true) unlisted = true
  }
  return {
    publish,
    hasExplicitPublish,
    // Validate the raw list before malformed entries can hide duplicate manuals.
    inheritableGuides: englishGuidesPublish(record),
    ...(title !== undefined ? { title } : {}),
    unlisted,
  }
}

// The staged and dev inventories can supply metadata but cannot override current paths.
export function localizedPagePublish(
  pageId: string,
  info: ParsedPageYamlMeta,
  shared: ReadonlyMap<string, { info: ParsedPageYamlMeta }>,
  cloud: ReadonlyMap<string, { info: ParsedPageYamlMeta }>,
): TocPagePublishEntry[] {
  const source = info.enSource
  const english = source?.shared_page ? shared.get(source.shared_page)
    : source?.cloud_page ? cloud.get(source.cloud_page) : undefined
  return resolveLocalizedPublish(pageId, {
    publish: info.hasExplicitPublish ? info.publish : undefined,
    en_source: source,
  }, english?.info.inheritableGuides)
}

export function formatDiagnosticsError(prefix: string, diagnostics: readonly TocDiagnostic[]): Error {
  const lines = diagnostics.map(d => `${d.code}${d.file ? ` (${d.file})` : ''}: ${d.message}`)
  return new Error(`${prefix}:\n- ${lines.join('\n- ')}`)
}

export function frameHashEntries(entries: ReadonlyArray<readonly [string, Buffer | string]>): string {
  const hash = createHash('sha256')
  hash.update('zdoc-toc-tree-v1\0')
  const sorted = [...entries].sort(([left], [right]) => compareCodePoints(left, right))
  for (const [name, bytes] of sorted) {
    const buf = typeof bytes === 'string' ? Buffer.from(bytes, 'utf8') : bytes
    hash.update(name)
    hash.update('\0')
    hash.update(String(buf.length))
    hash.update(':')
    hash.update(buf)
    hash.update('\0')
  }
  return hash.digest('hex')
}

export function buildRecordIdOverrides(
  site: TocSite,
  baselineActive: TocActiveSharedState | null,
): Map<string, string> {
  const overrides = new Map<string, string>()
  if (site !== 'en' || !baselineActive) return overrides
  for (const entry of baselineActive.pages) {
    if (typeof entry.page === 'string' && entry.page && typeof entry.record === 'string' && entry.record) {
      overrides.set(entry.page, entry.record)
    }
  }
  return overrides
}

export function assertTreeSectionCompleteness(tree: TocTreeDocument): void {
  const missing: string[] = []
  const referenced = new Set<string>(['index.yaml'])
  for (const section of tree.index.sections) {
    referenced.add(section.file)
    if (!tree.sections.has(section.file)) {
      missing.push(section.file)
    }
  }
  const releases = tree.index.extra_sidebars?.releasesSidebar
  if (releases) {
    referenced.add(releases.file)
    if (!tree.extraSidebars.has(releases.file)) {
      missing.push(releases.file)
    }
  }
  const unreferenced = tree.allYamlFiles.filter(file => !referenced.has(file))
  if (missing.length > 0 || unreferenced.length > 0) {
    const parts: string[] = []
    if (missing.length > 0) parts.push(`missing section YAML file(s): ${missing.join(', ')}`)
    if (unreferenced.length > 0) parts.push(`unreferenced section YAML file(s): ${unreferenced.join(', ')}`)
    throw new Error(`TOC_INDEX_FILE_MISMATCH: invalid TOC files for site "${tree.site}": ${parts.join('; ')}`)
  }
}

export function assertMountedPagesResolvable(
  view: TocGuidesControlPlaneView,
  inventory: TocPageInventory,
): void {
  const missing: string[] = []
  const ambiguous: string[] = []
  for (const page of view.pages) {
    if (page.hidden) continue
    const meta = inventory.pages.get(page.pageId)
    if (!meta) {
      missing.push(page.pageId)
      continue
    }
    if (meta.ambiguousOwners && meta.ambiguousOwners.length > 1) {
      ambiguous.push(`${page.pageId} (${meta.ambiguousOwners.join(' & ')})`)
    }
  }
  if (ambiguous.length > 0) {
    throw new Error(
      `TOC_PAGE_AMBIGUOUS_OWNER: page(s) exist in multiple Git source roots for site "${view.site}": ${ambiguous.join(', ')}`,
    )
  }
  if (missing.length > 0) {
    throw new Error(
      `TOC_PAGE_NOT_FOUND: mounted TOC page(s) not found in inventory for site "${view.site}": ${missing.join(', ')}`,
    )
  }
}

export interface BuildTocGuidesControlPlaneFromBlobsOptions {
  readonly site: TocSite
  readonly tocYamlBlobs: ReadonlyMap<string, Buffer>
  readonly featureFiles?: ReadonlyMap<string, string>
  readonly sharedPageFiles?: ReadonlyMap<string, { pageYaml: string; sourceMd?: string }>
  readonly cloudPageFiles?: ReadonlyMap<string, { pageYaml: string; sourceMd?: string }>
  readonly localizedPageFiles?: ReadonlyMap<string, { pageYaml: string; sourceMd?: string }>
  readonly devFallbackInventory?: TocPageInventory
  readonly baselineActive?: TocActiveSharedState | null
  readonly pageUrlOverrides?: ReadonlyMap<string, string>
  readonly checkOrphans?: boolean
  readonly extractAnchors?: (markdown: string) => ReadonlySet<string>
  readonly detectInlineChannelDirectives?: (markdown: string) => boolean
}

export function buildTocTreeFromYamlBlobs(
  site: TocSite,
  tocYamlBlobs: ReadonlyMap<string, Buffer>,
  sourceLabel: string,
  featureFiles: ReadonlyMap<string, string> = new Map(),
): { tree: TocTreeDocument; tocTreeSha256: string } {
  const prefix = `toc/${site}/guides`
  const yamlFiles = [...tocYamlBlobs.keys()]
    .filter(name => !name.includes('/') && /\.ya?ml$/i.test(name))
    .sort(compareCodePoints)
  if (!yamlFiles.includes('index.yaml')) {
    throw new Error(`TOC_INDEX_FILE_MISMATCH: required ${prefix}/index.yaml not found at ${sourceLabel}`)
  }

  const hashPairs: Array<readonly [string, Buffer]> = []
  const textsByFile = new Map<string, string>()
  for (const fileName of yamlFiles) {
    const bytes = tocYamlBlobs.get(fileName)
    if (!bytes) continue
    hashPairs.push([fileName, bytes])
    textsByFile.set(fileName, bytes.toString('utf8'))
  }

  const parsedIndex = parseTocIndexYaml(textsByFile.get('index.yaml')!, { site, file: 'index.yaml' })
  if ('errors' in parsedIndex) {
    throw formatDiagnosticsError(`Failed to parse ${prefix}/index.yaml at ${sourceLabel}`, parsedIndex.errors)
  }

  const catalog = parseFeatureCatalog(featureFiles)
  const indexDoc = parsedIndex.index
  const sections = new Map<string, TocSectionDocument>()
  const extraSidebars = new Map<string, TocSectionDocument>()
  const extraFiles = new Set<string>()
  if (indexDoc.extra_sidebars?.releasesSidebar) {
    extraFiles.add(indexDoc.extra_sidebars.releasesSidebar.file)
  }
  const sectionFiles = new Set(indexDoc.sections.map(s => s.file))
  const errors: TocDiagnostic[] = []

  for (const fileName of yamlFiles) {
    if (fileName === 'index.yaml') continue
    if (!sectionFiles.has(fileName) && !extraFiles.has(fileName)) continue
    const parsedSection = parseTocSectionYaml(fileName, textsByFile.get(fileName)!, { site, file: fileName }, catalog)
    if ('errors' in parsedSection) {
      errors.push(...parsedSection.errors)
      continue
    }
    if (extraFiles.has(fileName)) {
      extraSidebars.set(fileName, parsedSection.section)
    } else {
      sections.set(fileName, parsedSection.section)
    }
  }
  if (errors.length > 0) {
    throw formatDiagnosticsError(`Failed to parse TOC sections at ${sourceLabel}`, errors)
  }

  const tree: TocTreeDocument = {
    site,
    index: indexDoc,
    sections,
    extraSidebars,
    allYamlFiles: yamlFiles,
  }
  assertTreeSectionCompleteness(tree)
  return {
    tree,
    tocTreeSha256: frameHashEntries([...hashPairs, ...featureFiles]),
  }
}

export function assertValidTocControlPlane(
  tree: TocTreeDocument,
  inventory: TocPageInventory,
  checkOrphans: boolean,
): void {
  const validation = validateToc({ tree, inventory, checkOrphans })
  if (validation.errors.length > 0) {
    throw formatDiagnosticsError(`TOC validation failed for site "${tree.site}"`, validation.errors)
  }
}

export function buildTocGuidesControlPlaneFromBlobs(
  options: BuildTocGuidesControlPlaneFromBlobsOptions,
): LoadedTocGuidesControlPlane {
  const {
    site,
    tocYamlBlobs,
    sharedPageFiles = new Map(),
    cloudPageFiles = new Map(),
    localizedPageFiles = new Map(),
    devFallbackInventory = { site, pages: new Map<string, TocPageMetadata>() },
    baselineActive = null,
    pageUrlOverrides = new Map<string, string>(),
    checkOrphans = true,
    extractAnchors,
    detectInlineChannelDirectives = hasInlineChannelDirectivesLite,
  } = options

  const { tree, tocTreeSha256 } = buildTocTreeFromYamlBlobs(site, tocYamlBlobs, 'blob input', options.featureFiles)
  const pages = new Map<string, TocPageMetadata>()

  if (site === 'en') {
    for (const [pageId, entry] of sharedPageFiles) {
      const info = parsePageYamlMeta(entry.pageYaml)
      const dev = devFallbackInventory.pages.get(pageId)
      const title = info.title ?? dev?.title
      pages.set(pageId, {
        pageId,
        owner: 'shared-docs',
        publish: info.publish,
        ...(title !== undefined ? { title, defaultLabel: title } : {}),
        ...(info.unlisted ? { unlisted: true } : {}),
        hasNextChannel: dev?.hasNextChannel ?? false,
        ...(dev?.token ? { token: dev.token } : {}),
        anchorsByManual: dev?.anchorsByManual,
      })
    }

    for (const [pageId, entry] of cloudPageFiles) {
      const info = parsePageYamlMeta(entry.pageYaml)
      const dev = devFallbackInventory.pages.get(pageId)
      const title = info.title ?? cloudSourceTitle(pageId, entry.sourceMd, extractMarkdownTitleAndMetaLite) ?? dev?.title
      const sourceAnchors = entry.sourceMd && extractAnchors ? extractAnchors(entry.sourceMd) : null
      const hasNext = entry.sourceMd && detectInlineChannelDirectives ? detectInlineChannelDirectives(entry.sourceMd) : (dev?.hasNextChannel ?? false)
      const anchorsByManual = new Map<TocManual, ReadonlySet<string> | null>()
      for (const pub of info.publish) {
        anchorsByManual.set(pub.manual, sourceAnchors ?? dev?.anchorsByManual?.get(pub.manual) ?? null)
      }
      const existing = pages.get(pageId)
      if (existing) {
        existing.ambiguousOwners = ['shared-docs', 'cloud-docs']
        continue
      }
      pages.set(pageId, {
        pageId,
        owner: 'cloud-docs',
        publish: info.publish,
        ...(title !== undefined ? { title, defaultLabel: title } : {}),
        ...(info.unlisted ? { unlisted: true } : {}),
        hasNextChannel: hasNext,
        ...(dev?.token ? { token: dev.token } : {}),
        anchorsByManual,
      })
    }
  } else {
    const parsedShared = new Map<string, { info: ParsedPageYamlMeta }>()
    const parsedCloud = new Map<string, { info: ParsedPageYamlMeta }>()
    for (const [pageId, entry] of sharedPageFiles) parsedShared.set(pageId, { info: parsePageYamlMeta(entry.pageYaml) })
    for (const [pageId, entry] of cloudPageFiles) parsedCloud.set(pageId, { info: parsePageYamlMeta(entry.pageYaml) })

    for (const [pageId, entry] of localizedPageFiles) {
      const info = parsePageYamlMeta(entry.pageYaml, pageId)
      const dev = devFallbackInventory.pages.get(pageId)
      const mdMeta = entry.sourceMd ? extractMarkdownTitleAndMetaLite(entry.sourceMd) : {}
      const title = info.title ?? mdMeta.title ?? dev?.title
      const sourceAnchors = entry.sourceMd && extractAnchors ? extractAnchors(entry.sourceMd) : null
      const hasNext = entry.sourceMd && detectInlineChannelDirectives ? detectInlineChannelDirectives(entry.sourceMd) : (dev?.hasNextChannel ?? false)
      const publish = localizedPagePublish(pageId, info, parsedShared, parsedCloud)
      const anchorsByManual = new Map<TocManual, ReadonlySet<string> | null>()
      for (const pub of publish) {
        anchorsByManual.set(pub.manual, sourceAnchors ?? dev?.anchorsByManual?.get(pub.manual) ?? null)
      }
      pages.set(pageId, {
        pageId,
        owner: 'localized-docs',
        publish,
        ...(title !== undefined ? { title, defaultLabel: title } : {}),
        ...(info.unlisted ? { unlisted: true } : {}),
        hasNextChannel: hasNext,
        ...(dev?.token ? { token: dev.token } : {}),
        anchorsByManual,
      })
    }
  }

  for (const [pageId, devMeta] of devFallbackInventory.pages) {
    if (!pages.has(pageId)) {
      pages.set(pageId, devMeta)
    }
  }

  const inventory: TocPageInventory = { site, pages }
  assertValidTocControlPlane(tree, inventory, checkOrphans)

  const compiled = compileToc({ tree, inventory })
  const view = buildTocControlPlaneView({
    tree,
    inventory,
    compiled,
    idFactory: createTocIdFactory(),
    recordIdOverrides: buildRecordIdOverrides(site, baselineActive),
    pageUrlOverrides,
  })
  assertMountedPagesResolvable(view, inventory)

  return {
    view,
    tocTreeSha256,
    tree,
    inventory,
    baselineActive,
  }
}
