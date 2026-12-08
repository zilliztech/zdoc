import { existsSync } from 'node:fs'
import { lstat, readFile, readdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { resolveSiteProfile } from '@zilliz/site-config'
import { parseYaml } from '../../shared-docs/core/yaml.ts'
import { parseCloudPageConfig } from '../core/config.ts'
import { collectPageAnchors, normalizeRoutePath, pageRouteForManual } from '../core/links.ts'
import type { CloudPageConfig, ZdocSiteIndex, ZdocSiteRoute } from '../core/types.ts'
import { DEFAULT_CLOUD_BETA_VALUES } from './fs-reader.ts'

export interface CloudPageIndexEntry {
  pageId: string
  config: CloudPageConfig
  anchorsByManual?: ReadonlyMap<string, ReadonlySet<string>>
  sourceMdText?: string
}

export interface BuildZdocSiteIndexOptions {
  repositoryRoot?: string
  devRoot?: string
  cloudPages?: readonly CloudPageIndexEntry[]
  extraRoutes?: ReadonlyMap<string, ReadonlySet<string> | null> | readonly ZdocSiteRoute[]
  includeSharedDocs?: boolean
}

function extractFrontMatterSlug(markdown: string): string | undefined {
  const match = /^---[ \t]*\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/.exec(markdown)
  if (!match) return undefined
  const parsed = parseYaml(match[1], 'CONFIG_SYNTAX_INVALID', {})
  if ('errors' in parsed) return undefined
  const value = parsed.document.value
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const slug = (value as Record<string, unknown>).slug
  return typeof slug === 'string' && slug.trim() ? slug.trim() : undefined
}

async function scanContentDirectory(
  baseDir: string,
  routePrefix: string,
  routes: Map<string, ZdocSiteRoute>,
): Promise<void> {
  if (!existsSync(baseDir)) return
  const baseStat = await lstat(baseDir)
  if (baseStat.isSymbolicLink() || !baseStat.isDirectory()) return

  async function walk(dir: string, relPrefix: string): Promise<void> {
    const entries = await readdir(dir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = join(dir, entry.name)
      const stat = await lstat(fullPath)
      if (stat.isSymbolicLink()) continue
      const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name
      if (stat.isDirectory()) {
        await walk(fullPath, rel)
      } else if (stat.isFile() && /\.mdx?$/i.test(entry.name)) {
        const text = await readFile(fullPath, 'utf8')
        const slug = extractFrontMatterSlug(text)
        const route = slug
          ? normalizeRoutePath(`${routePrefix}/${slug.replace(/^\/+/, '')}`)
          : normalizeRoutePath(`${routePrefix}/${rel.replace(/\.mdx?$/i, '')}`)
        const anchors = collectPageAnchors(text)
        routes.set(route, { route, anchors })
      }
    }
  }

  await walk(baseDir, '')
}

async function scanSharedDocsGuides(repositoryRoot: string, routes: Map<string, ZdocSiteRoute>): Promise<void> {
  const pagesDir = join(repositoryRoot, 'shared-docs/guides/pages')
  if (!existsSync(pagesDir)) return
  const dirStat = await lstat(pagesDir)
  if (dirStat.isSymbolicLink() || !dirStat.isDirectory()) return

  for (const entry of await readdir(pagesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const pageId = entry.name
    const pageYamlPath = join(pagesDir, pageId, 'page.yaml')
    if (!existsSync(pageYamlPath)) continue
    const pageStat = await lstat(pageYamlPath)
    if (pageStat.isSymbolicLink() || !pageStat.isFile()) continue
    const text = await readFile(pageYamlPath, 'utf8')
    const parsed = parseYaml(text, 'CONFIG_SYNTAX_INVALID', {})
    if ('errors' in parsed) continue
    const value = parsed.document.value as { publish?: Array<{ manual?: string; path?: string }> } | null
    for (const target of value?.publish ?? []) {
      if (target.manual === 'guides' || target.manual === 'guides-byoc') {
        const route = pageRouteForManual(target.manual, pageId)
        if (!routes.has(route)) {
          routes.set(route, { route, anchors: null })
        }
      }
    }
  }
}

async function scanOnDiskCloudDocsGuides(repositoryRoot: string, routes: Map<string, ZdocSiteRoute>): Promise<void> {
  const pagesDir = join(repositoryRoot, 'cloud-docs/guides/pages')
  if (!existsSync(pagesDir)) return
  const dirStat = await lstat(pagesDir)
  if (dirStat.isSymbolicLink() || !dirStat.isDirectory()) return

  for (const entry of await readdir(pagesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const pageId = entry.name
    const yamlPath = join(pagesDir, pageId, 'page.yaml')
    const mdPath = join(pagesDir, pageId, 'source.md')
    if (!existsSync(yamlPath) || !existsSync(mdPath)) continue
    const parsed = parseCloudPageConfig(pageId, await readFile(yamlPath, 'utf8'), {
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
    })
    if ('errors' in parsed) continue
    const anchors = collectPageAnchors(await readFile(mdPath, 'utf8'))
    for (const target of parsed.config.publish) {
      const route = pageRouteForManual(target.manual, pageId)
      if (!routes.has(route)) {
        routes.set(route, { route, anchors })
      }
    }
  }
}

export async function buildZdocSiteIndex(options: BuildZdocSiteIndexOptions = {}): Promise<ZdocSiteIndex> {
  const routes = new Map<string, ZdocSiteRoute>()
  const redirects = new Map<string, string>()

  const enProfile = resolveSiteProfile('en')
  for (const rule of enProfile.redirects.rules) {
    redirects.set(normalizeRoutePath(rule.from), normalizeRoutePath(rule.to))
  }

  const contentRoot = options.devRoot
    ? resolve(options.devRoot)
    : options.repositoryRoot
      ? resolve(options.repositoryRoot)
      : undefined

  if (contentRoot) {
    await scanContentDirectory(join(contentRoot, 'content/en/guides'), '/docs', routes)
    await scanContentDirectory(join(contentRoot, 'content/en/byoc'), '/docs/byoc', routes)
    await scanContentDirectory(join(contentRoot, 'content/en/reference'), '/reference', routes)
  }

  if (options.repositoryRoot) {
    const repoRoot = resolve(options.repositoryRoot)
    if (options.includeSharedDocs !== false) {
      await scanSharedDocsGuides(repoRoot, routes)
    }
    await scanOnDiskCloudDocsGuides(repoRoot, routes)
  }

  // Active cloudPages override disk state (carrying exact compiled/source anchors)
  for (const page of options.cloudPages ?? []) {
    const fallbackAnchors = page.sourceMdText ? collectPageAnchors(page.sourceMdText) : null
    for (const target of page.config.publish) {
      const route = pageRouteForManual(target.manual, page.pageId)
      const anchors = page.anchorsByManual?.get(target.manual) ?? fallbackAnchors
      routes.set(route, { route, anchors })
    }
  }

  if (options.extraRoutes) {
    if (Array.isArray(options.extraRoutes)) {
      for (const entry of options.extraRoutes) {
        const route = normalizeRoutePath(entry.route)
        routes.set(route, { route, anchors: entry.anchors })
      }
    } else {
      for (const [rawRoute, anchors] of options.extraRoutes as ReadonlyMap<string, ReadonlySet<string> | null>) {
        const route = normalizeRoutePath(rawRoute)
        routes.set(route, { route, anchors })
      }
    }
  }

  return { routes, redirects }
}
