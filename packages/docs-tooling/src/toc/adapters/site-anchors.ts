import { existsSync } from 'node:fs'
import { lstat, readFile, readdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { collectPageAnchors, normalizeRoutePath } from '../../cloud-docs/core/links.ts'
import type {
  TocPageInventory,
  TocSite,
  TocSiteAnchorIndex,
  TocSiteRouteEntry,
} from '../core/types.ts'
import { manualToTarget, routePrefixForTarget } from '../core/types.ts'
import { extractMarkdownTitleAndMeta } from './page-inventory.ts'

export interface BuildTocSiteAnchorsOptions {
  site: TocSite
  inventory: TocPageInventory
  devRoot?: string
}

async function scanDevSiteRoutes(
  baseDir: string,
  routePrefix: string,
  routes: Map<string, TocSiteRouteEntry>,
): Promise<void> {
  if (!existsSync(baseDir)) return
  const baseStat = await lstat(baseDir)
  if (baseStat.isSymbolicLink() || !baseStat.isDirectory()) return

  const walk = async (dir: string, relPrefix: string): Promise<void> => {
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
        const meta = extractMarkdownTitleAndMeta(text)
        const route = meta.slug
          ? normalizeRoutePath(`${routePrefix}/${meta.slug.replace(/^\/+/, '')}`)
          : normalizeRoutePath(`${routePrefix}/${rel.replace(/\.mdx?$/i, '')}`)
        const anchors = collectPageAnchors(text)
        routes.set(route, { route, anchors })
      }
    }
  }

  await walk(baseDir, '')
}

export async function buildTocSiteAnchors(
  options: BuildTocSiteAnchorsOptions,
): Promise<TocSiteAnchorIndex> {
  const routes = new Map<string, TocSiteRouteEntry>()

  if (options.devRoot) {
    const resolvedDev = resolve(options.devRoot)
    await scanDevSiteRoutes(join(resolvedDev, 'content', options.site, 'guides'), '/docs', routes)
    await scanDevSiteRoutes(join(resolvedDev, 'content', options.site, 'byoc'), '/docs/byoc', routes)
  }

  // Authoritative inventory pages override/supplement dev routes
  for (const page of options.inventory.pages.values()) {
    for (const pub of page.publish) {
      const target = manualToTarget(pub.manual)
      const route = normalizeRoutePath(`${routePrefixForTarget(target)}/${page.pageId}`)
      const anchors = page.anchorsByManual?.get(pub.manual) ?? routes.get(route)?.anchors ?? null
      routes.set(route, { route, anchors })
    }
  }

  return { routes }
}
