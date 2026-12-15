import type { SidebarCategoryItem, SidebarItem, SidebarLinkItem } from './types.ts'

export interface JaSidebarTranslationGap {
  pluginLabel: 'guides' | 'guides-byoc'
  sidebarName: string
  type: 'category' | 'link'
  key: string
  englishLabel: string
}

export interface JaSidebarTranslationEntry {
  message: string
  description: string
}

export interface JaSidebarCoverageReport {
  totalUniqueKeys: number
  coveredUniqueKeys: number
  missing: JaSidebarTranslationGap[]
  entriesByPlugin: {
    guides: Record<string, JaSidebarTranslationEntry>
    'guides-byoc': Record<string, JaSidebarTranslationEntry>
  }
}

/** Matches `effectiveKey` in `scripts/docs-workflow/generate-ja-sidebar-labels.js`. */
export function effectiveSidebarTranslationKey(item: Pick<SidebarCategoryItem | SidebarLinkItem, 'key' | 'label'>): string {
  return item.key ?? item.label
}

/** Mirrors Docusaurus's `collectSidebarItemsOfType`: only categories recurse, in document order. */
export function collectSidebarCategoriesAndLinks(items: readonly SidebarItem[]): {
  categories: SidebarCategoryItem[]
  links: SidebarLinkItem[]
} {
  const categories: SidebarCategoryItem[] = []
  const links: SidebarLinkItem[] = []

  const walk = (nodes: readonly SidebarItem[]): void => {
    for (const item of nodes) {
      if (item.type === 'category') {
        categories.push(item)
        walk(item.items)
      } else if (item.type === 'link') {
        links.push(item)
      }
    }
  }

  walk(items)
  return { categories, links }
}

function buildPluginTranslations(
  sidebarsConfig: Record<string, readonly SidebarItem[]>,
  labels: Readonly<Record<string, string>>,
  pluginLabel: 'guides' | 'guides-byoc',
): { entries: Record<string, JaSidebarTranslationEntry>; missing: JaSidebarTranslationGap[]; keys: Set<string> } {
  const entries: Record<string, JaSidebarTranslationEntry> = {}
  const missing: JaSidebarTranslationGap[] = []
  const keys = new Set<string>()

  for (const [sidebarName, items] of Object.entries(sidebarsConfig)) {
    const { categories, links } = collectSidebarCategoriesAndLinks(items)
    for (const category of categories) {
      const key = effectiveSidebarTranslationKey(category)
      keys.add(key)
      const message = labels[key]
      if (message === undefined) {
        missing.push({ pluginLabel, sidebarName, type: 'category', key, englishLabel: category.label })
        continue
      }
      entries[`sidebar.${sidebarName}.category.${key}`] = {
        message,
        description: `The label for category '${category.label}' in sidebar '${sidebarName}'`,
      }
    }
    for (const link of links) {
      const key = effectiveSidebarTranslationKey(link)
      keys.add(key)
      const message = labels[key]
      if (message === undefined) {
        missing.push({ pluginLabel, sidebarName, type: 'link', key, englishLabel: link.label })
        continue
      }
      entries[`sidebar.${sidebarName}.link.${key}`] = {
        message,
        description: `The label for link '${link.label}' in sidebar '${sidebarName}', linking to '${link.href}'`,
      }
    }
  }

  // Deterministic code-point sort (identical to `generate-ja-sidebar-labels.js`)
  const sortedEntries: Record<string, JaSidebarTranslationEntry> = {}
  for (const k of Object.keys(entries).sort()) {
    sortedEntries[k] = entries[k]
  }

  return { entries: sortedEntries, missing, keys }
}

export function checkJaSidebarLabelCoverage(
  sidebars: {
    guidesSidebar: readonly SidebarItem[]
    guidesByocSidebar: readonly SidebarItem[]
    releasesSidebar?: readonly SidebarItem[]
  },
  labels: Readonly<Record<string, string>>,
): JaSidebarCoverageReport {
  const guidesConfig: Record<string, readonly SidebarItem[]> = {
    default: sidebars.guidesSidebar,
    tutorialSidebar: sidebars.guidesSidebar,
    ...(sidebars.releasesSidebar ? { releasesSidebar: sidebars.releasesSidebar } : {}),
  }
  const byocConfig: Record<string, readonly SidebarItem[]> = {
    default: sidebars.guidesByocSidebar,
    tutorialSidebar: sidebars.guidesByocSidebar,
  }

  const guidesResult = buildPluginTranslations(guidesConfig, labels, 'guides')
  const byocResult = buildPluginTranslations(byocConfig, labels, 'guides-byoc')

  const uniqueKeys = new Set<string>([...guidesResult.keys, ...byocResult.keys])
  let coveredUniqueKeys = 0
  for (const key of uniqueKeys) {
    if (labels[key] !== undefined) coveredUniqueKeys += 1
  }

  return {
    totalUniqueKeys: uniqueKeys.size,
    coveredUniqueKeys,
    missing: [...guidesResult.missing, ...byocResult.missing],
    entriesByPlugin: {
      guides: guidesResult.entries,
      'guides-byoc': byocResult.entries,
    },
  }
}
