import { JSON_SCHEMA, dump as yamlDump } from 'js-yaml'
import slugify from 'slugify'
import { deriveGroupKey, deriveLinkKey, deriveSectionKey, keyToCategoryPath, resolvePagePublishTargets } from './compile.ts'
import { classifyTocLink, isValidTocPageId } from './schema.ts'
import type {
  SidebarCategoryItem,
  SidebarDocItem,
  SidebarItem,
  SidebarLinkItem,
  TocChannel,
  TocExtraSidebars,
  TocGroupNode,
  TocIndexDocument,
  TocIndexSection,
  TocLinkNode,
  TocNode,
  TocPageInventory,
  TocPageNode,
  TocSectionDocument,
  TocSite,
  TocTarget,
  TocTreeDocument,
} from './types.ts'
import { targetToManual } from './types.ts'

const TOOLS_NAV_POSITION = 4
const RELEASE_NOTES_HREF = '/docs/changelogs'

const ZH_SECTION_FILE_ALIASES: Readonly<Record<string, string>> = {
  'product-architecture': 'architecture.yaml',
  solutions: 'solution.yaml',
}

export interface LegacyOverrideData {
  sidebarLabels?: Readonly<Record<string, string>>
  categoryIcons?: Readonly<Record<string, string>>
  categoryCollapsed?: Readonly<Record<string, boolean>>
}

export interface ExportFeishuInput {
  site: TocSite
  guidesSidebar: readonly SidebarItem[]
  guidesByocSidebar: readonly SidebarItem[]
  toolsSidebar?: readonly SidebarItem[]
  inventory?: TocPageInventory
  includeLegacyOverrides?: boolean
  legacyOverrides?: LegacyOverrideData
}

export interface ExportFeishuStats {
  sections: number
  totalNodes: number
  shorthandPages: number
  expandedPages: number
  groups: number
  links: number
  releasesPages: number
}

export interface ExportFeishuResult {
  tree: TocTreeDocument
  files: Map<string, string>
  stats: ExportFeishuStats
}

/** Mirrors `toDocusaurusSidebar` in `packages/site-config/src/sidebars/runtime.ts`. */
export function pruneEmptyCategories(items: readonly SidebarItem[]): SidebarItem[] {
  const result: SidebarItem[] = []
  for (const item of items) {
    if (item.type !== 'category') {
      result.push(item)
      continue
    }
    const prunedChildren = pruneEmptyCategories(item.items)
    if (prunedChildren.length === 0 && !item.link) continue
    result.push({
      ...item,
      items: prunedChildren,
    })
  }
  return result
}

/** Mirrors `insertToolsSidebarFragment` in `packages/site-config/src/sidebars/zh-CN/guides-layout.ts`. */
export function spliceZhToolsSidebar(
  base: readonly SidebarItem[],
  toolsFragment: readonly SidebarItem[],
): SidebarItem[] {
  const filtered = base.filter(item => !('label' in item) || item.label !== '工具')
  const pos = Math.min(TOOLS_NAV_POSITION, filtered.length)
  return [...filtered.slice(0, pos), ...toolsFragment, ...filtered.slice(pos)]
}

/**
 * Mirrors `transformReleaseNotes` / `releaseNotesSidebar` in
 * `packages/site-config/src/sidebars/{en/guides.legacy.ts,zh-CN/guides.ts}`.
 */
export function extractReleaseNotesFromSidebar(
  site: TocSite,
  items: readonly SidebarItem[],
): {
  transformed: SidebarItem[]
  releasesItems: SidebarItem[]
  releasesMeta?: { key?: string; label: string }
} {
  const getStartedLabel = site === 'zh-CN' ? '从这里开始' : 'Get Started'
  const releaseNotesLabel = site === 'zh-CN' ? '版本说明书' : 'Release notes'

  let releasesItems: SidebarItem[] = []
  let releasesMeta: { key?: string; label: string } | undefined

  const transformed = items.map(node => {
    if (node.type !== 'category' || node.label !== getStartedLabel) return node
    const parentPath = keyToCategoryPath(node.key ?? 'category:tutorials/get-started')
    const nextItems = node.items.map(child => {
      if (child.type === 'category' && child.label === releaseNotesLabel) {
        releasesItems = child.items
        releasesMeta = {
          ...(child.key !== undefined ? { key: child.key } : {}),
          label: child.label,
        }
        const linkItem: SidebarLinkItem = {
          type: 'link',
          label: child.label,
          href: RELEASE_NOTES_HREF,
          key: deriveLinkKey(parentPath, { label: child.label }, classifyTocLink(RELEASE_NOTES_HREF)),
        }
        return linkItem
      }
      return child
    })
    return {
      ...node,
      items: nextItems,
    }
  })

  return { transformed, releasesItems, releasesMeta }
}

function pageIdFromDocId(docId: string): string {
  const segments = docId.split('/')
  return segments[segments.length - 1] || docId
}

function channelFromCustomProps(item: SidebarItem): TocChannel {
  const ch = item.customProps?.channel
  if (ch === 'next' || ch === 'retire-in-next') return ch
  return 'current'
}

function shortcutFromHref(href: string, target: TocTarget): string | undefined {
  const prefix = target === 'paas' ? '/docs/byoc/' : '/docs/'
  if (!href.startsWith(prefix)) return undefined
  const rest = href.slice(prefix.length)
  if (!rest || rest.includes('/')) return undefined
  const hashIdx = rest.indexOf('#')
  const pagePart = hashIdx >= 0 ? rest.slice(0, hashIdx) : rest
  if (!isValidTocPageId(pagePart)) return undefined
  // Keep /docs/changelogs as an explicit absolute landing-page link
  if (pagePart === 'changelogs' && hashIdx < 0) return undefined
  return rest
}

function itemsCanMerge(saas: SidebarItem, byoc: SidebarItem): boolean {
  if (saas.type !== byoc.type) return false
  if ((saas.key ?? '') !== (byoc.key ?? '')) return false
  if (JSON.stringify(saas.customProps ?? null) !== JSON.stringify(byoc.customProps ?? null)) return false

  if (saas.type === 'html' && byoc.type === 'html') {
    return (
      saas.value === byoc.value &&
      saas.defaultStyle === byoc.defaultStyle &&
      saas.className === byoc.className
    )
  }

  if (saas.type === 'html' || byoc.type === 'html') return false
  if (saas.label !== byoc.label) return false

  if (saas.type === 'doc' && byoc.type === 'doc') {
    return saas.id === byoc.id
  }

  if (saas.type === 'category' && byoc.type === 'category') {
    if ((saas.link?.id ?? '') !== (byoc.link?.id ?? '')) return false
    if (saas.collapsed !== byoc.collapsed) return false
    return true
  }

  if (saas.type === 'link' && byoc.type === 'link') {
    if (saas.href === byoc.href) return true
    const saasShortcut = shortcutFromHref(saas.href, 'saas')
    const byocShortcut = shortcutFromHref(byoc.href, 'paas')
    return saasShortcut !== undefined && saasShortcut === byocShortcut
  }

  return false
}

function itemMatchIdentity(item: SidebarItem): string {
  if (item.type === 'doc') return `doc:${pageIdFromDocId(item.id)}:${item.key ?? ''}`
  if (item.type === 'category') return `category:${item.key ?? item.label}`
  if (item.type === 'html') return `html:${item.key ?? item.value}`
  return `link:${item.key ?? item.label}`
}

interface MergedPair {
  kind: 'both' | 'saas' | 'paas'
  saas?: SidebarItem
  byoc?: SidebarItem
  forceExplicitTarget: boolean
}

/**
 * Order-preserving LCS merge of SaaS and BYOC sibling lists.
 *
 * Guarantees that filtering the merged list for `saas` reproduces `saasItems`
 * in exact order, and filtering for `paas` reproduces `byocItems` in exact order.
 * Items that exist in both targets with identical metadata stay merged along the
 * LCS spine; items whose relative order or metadata diverge between targets are
 * split cleanly into target-scoped entries (`forceExplicitTarget: true`).
 */
function mergeSiblingLists(
  saasItems: readonly SidebarItem[],
  byocItems: readonly SidebarItem[],
): MergedPair[] {
  const n = saasItems.length
  const m = byocItems.length

  // DP table for Longest Common Subsequence where itemsCanMerge holds
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      if (itemsCanMerge(saasItems[i], byocItems[j])) {
        dp[i][j] = 1 + dp[i + 1][j + 1]
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1])
      }
    }
  }

  // Reconstruct LCS matched index pairs
  const anchors: Array<[number, number]> = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (itemsCanMerge(saasItems[i], byocItems[j]) && dp[i][j] === 1 + dp[i + 1][j + 1]) {
      anchors.push([i, j])
      i += 1
      j += 1
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i += 1
    } else {
      j += 1
    }
  }

  // Identify identities present on BOTH sides that were NOT merged (divergent order or metadata)
  const matchedSaas = new Set(anchors.map(([si]) => si))
  const matchedByoc = new Set(anchors.map(([, bi]) => bi))
  const unmatchedSaasIds = new Set<string>()
  const unmatchedByocIds = new Set<string>()
  for (let si = 0; si < n; si += 1) {
    if (!matchedSaas.has(si)) unmatchedSaasIds.add(itemMatchIdentity(saasItems[si]))
  }
  for (let bi = 0; bi < m; bi += 1) {
    if (!matchedByoc.has(bi)) unmatchedByocIds.add(itemMatchIdentity(byocItems[bi]))
  }

  const merged: MergedPair[] = []
  let prevS = 0
  let prevB = 0

  const flushRange = (endS: number, endB: number): void => {
    // Emit BYOC-only entries before SaaS-only entries within each gap so leading
    // BYOC entries (Deployment in EN, BYOC 简介 in ZH) land at index 0 and
    // trailing SaaS entries (Solution / 解决方案) stay at the end.
    for (let bi = prevB; bi < endB; bi += 1) {
      const item = byocItems[bi]
      const splitAcrossTargets = unmatchedSaasIds.has(itemMatchIdentity(item))
      merged.push({ kind: 'paas', byoc: item, forceExplicitTarget: splitAcrossTargets })
    }
    for (let si = prevS; si < endS; si += 1) {
      const item = saasItems[si]
      const splitAcrossTargets = unmatchedByocIds.has(itemMatchIdentity(item))
      merged.push({ kind: 'saas', saas: item, forceExplicitTarget: splitAcrossTargets })
    }
  }

  for (const [si, bi] of anchors) {
    flushRange(si, bi)
    merged.push({
      kind: 'both',
      saas: saasItems[si],
      byoc: byocItems[bi],
      forceExplicitTarget: false,
    })
    prevS = si + 1
    prevB = bi + 1
  }

  flushRange(n, m)
  return merged
}

function sectionFileNameFor(
  site: TocSite,
  section: SidebarCategoryItem,
  usedFiles: Set<string>,
): string {
  const keySlug = section.key?.startsWith('category:tutorials/')
    ? section.key.slice('category:tutorials/'.length).replace(/[^a-z0-9._-]/gi, '-').toLowerCase()
    : slugify(section.label, { lower: true, strict: true }) || 'section'

  let candidate =
    site === 'zh-CN' && ZH_SECTION_FILE_ALIASES[keySlug]
      ? ZH_SECTION_FILE_ALIASES[keySlug]
      : `${keySlug}.yaml`

  if (candidate === 'index.yaml') candidate = 'section-index.yaml'
  if (!usedFiles.has(candidate)) {
    usedFiles.add(candidate)
    return candidate
  }
  const stem = candidate.replace(/\.yaml$/i, '')
  let suffix = 2
  while (usedFiles.has(`${stem}-${suffix}.yaml`)) suffix += 1
  const unique = `${stem}-${suffix}.yaml`
  usedFiles.add(unique)
  return unique
}

function targetsEqual(a: readonly TocTarget[], b: readonly TocTarget[]): boolean {
  if (a.length !== b.length) return false
  return a.every(t => b.includes(t))
}

function yamlScalar(value: string, inFlow = false): string {
  const dumped = yamlDump(value, { schema: JSON_SCHEMA, lineWidth: -1 }).trim()
  const alreadyQuoted =
    (dumped.startsWith("'") && dumped.endsWith("'")) ||
    (dumped.startsWith('"') && dumped.endsWith('"'))
  if (inFlow && !alreadyQuoted && /[,[\]{}]|:\s|:$|\s#|^#|[\r\n]/.test(dumped)) {
    return JSON.stringify(value)
  }
  return dumped
}

function formatFlowArray(items: readonly string[]): string {
  return `[${items.map(item => yamlScalar(item, true)).join(', ')}]`
}

function formatFlowMapping(entries: ReadonlyArray<[string, string]>): string {
  return `{ ${entries.map(([k, v]) => `${k}: ${v}`).join(', ')} }`
}

function isShorthandPage(node: TocPageNode): boolean {
  return (
    node.label === undefined &&
    node.targets === undefined &&
    node.status === undefined &&
    node.channel === undefined &&
    node.key === undefined &&
    node.nav_only === undefined
  )
}

export function serializeTocIndexYaml(index: TocIndexDocument): string {
  const lines: string[] = ['sections:']
  for (const section of index.sections) {
    const entries: Array<[string, string]> = [
      ['group', yamlScalar(section.group, true)],
      ['file', yamlScalar(section.file, true)],
    ]
    if (section.key !== undefined) entries.push(['key', yamlScalar(section.key, true)])
    if (section.targets !== undefined) entries.push(['targets', formatFlowArray(section.targets)])
    if (section.index !== undefined) entries.push(['index', yamlScalar(section.index, true)])
    if (section.icon !== undefined) entries.push(['icon', yamlScalar(section.icon, true)])
    if (section.collapsed !== undefined) entries.push(['collapsed', String(section.collapsed)])
    lines.push(`  - ${formatFlowMapping(entries)}`)
  }
  if (index.extra_sidebars?.releasesSidebar) {
    const rel = index.extra_sidebars.releasesSidebar
    lines.push('extra_sidebars:')
    lines.push('  releasesSidebar:')
    lines.push(`    file: ${yamlScalar(rel.file)}`)
    if (rel.key !== undefined) lines.push(`    key: ${yamlScalar(rel.key)}`)
    if (rel.label !== undefined) lines.push(`    label: ${yamlScalar(rel.label)}`)
    if (rel.targets !== undefined) lines.push(`    targets: ${formatFlowArray(rel.targets)}`)
  }
  return `${lines.join('\n')}\n`
}

function serializeTocNodes(nodes: readonly TocNode[], indent: number): string[] {
  const pad = ' '.repeat(indent)
  const lines: string[] = []

  for (const node of nodes) {
    if (node.kind === 'page') {
      if (isShorthandPage(node)) {
        lines.push(`${pad}- ${yamlScalar(node.page)}`)
        continue
      }
      const entries: Array<[string, string]> = [['page', yamlScalar(node.page, true)]]
      if (node.label !== undefined) entries.push(['label', yamlScalar(node.label, true)])
      if (node.targets !== undefined) entries.push(['targets', formatFlowArray(node.targets)])
      if (node.status !== undefined) entries.push(['status', yamlScalar(node.status, true)])
      if (node.channel !== undefined) entries.push(['channel', yamlScalar(node.channel, true)])
      if (node.nav_only !== undefined) entries.push(['nav_only', String(node.nav_only)])
      if (node.key !== undefined) entries.push(['key', yamlScalar(node.key, true)])
      lines.push(`${pad}- ${formatFlowMapping(entries)}`)
      continue
    }

    if (node.kind === 'link') {
      const entries: Array<[string, string]> = [
        ['label', yamlScalar(node.label, true)],
        ['link', yamlScalar(node.link, true)],
      ]
      if (node.key !== undefined) entries.push(['key', yamlScalar(node.key, true)])
      if (node.targets !== undefined) entries.push(['targets', formatFlowArray(node.targets)])
      if (node.channel !== undefined) entries.push(['channel', yamlScalar(node.channel, true)])
      lines.push(`${pad}- ${formatFlowMapping(entries)}`)
      continue
    }

    // group node
    lines.push(`${pad}- group: ${yamlScalar(node.group)}`)
    if (node.key !== undefined) lines.push(`${pad}  key: ${yamlScalar(node.key)}`)
    if (node.index !== undefined) lines.push(`${pad}  index: ${yamlScalar(node.index)}`)
    if (node.targets !== undefined) lines.push(`${pad}  targets: ${formatFlowArray(node.targets)}`)
    if (node.icon !== undefined) lines.push(`${pad}  icon: ${yamlScalar(node.icon)}`)
    if (node.collapsed !== undefined) lines.push(`${pad}  collapsed: ${String(node.collapsed)}`)
    if (node.channel !== undefined) lines.push(`${pad}  channel: ${yamlScalar(node.channel)}`)
    if (node.pages.length === 0) {
      lines.push(`${pad}  pages: []`)
    } else {
      lines.push(`${pad}  pages:`)
      lines.push(...serializeTocNodes(node.pages, indent + 4))
    }
  }

  return lines
}

export function serializeTocSectionYaml(section: TocSectionDocument): string {
  if (section.pages.length === 0) {
    return 'pages: []\n'
  }
  const lines = ['pages:', ...serializeTocNodes(section.pages, 2)]
  return `${lines.join('\n')}\n`
}

export function exportFeishuToToc(input: ExportFeishuInput): ExportFeishuResult {
  const { site, inventory, includeLegacyOverrides = false, legacyOverrides } = input

  // 1. Apply runtime parity transforms (matching packages/site-config/src/sidebars/*)
  let saasRuntime = pruneEmptyCategories(input.guidesSidebar)
  if (site === 'zh-CN' && input.toolsSidebar !== undefined) {
    saasRuntime = spliceZhToolsSidebar(saasRuntime, pruneEmptyCategories(input.toolsSidebar))
  }
  const byocRuntime = pruneEmptyCategories(input.guidesByocSidebar)

  const extracted = extractReleaseNotesFromSidebar(site, saasRuntime)
  const saasTree = extracted.transformed

  const stats: ExportFeishuStats = {
    sections: 0,
    totalNodes: 0,
    shorthandPages: 0,
    expandedPages: 0,
    groups: 0,
    links: 0,
    releasesPages: 0,
  }

  const convertDocItem = (
    doc: SidebarDocItem,
    itemTargets: readonly TocTarget[],
    parentPath: string,
    parentExplicitTargets: readonly TocTarget[] | undefined,
    parentChannel: TocChannel,
    forceExplicitTarget: boolean,
  ): TocPageNode => {
    const pageId = pageIdFromDocId(doc.id)
    const pageMeta = inventory?.pages.get(pageId)
    const publishTargets = resolvePagePublishTargets(pageMeta)

    const effectiveLabel =
      includeLegacyOverrides && legacyOverrides?.sidebarLabels?.[pageId]
        ? legacyOverrides.sidebarLabels[pageId]
        : doc.label
    const defaultLabel = pageMeta?.defaultLabel ?? pageMeta?.title
    const needsLabel = defaultLabel === undefined || effectiveLabel !== defaultLabel

    const itemChannel = channelFromCustomProps(doc)
    const needsChannel = itemChannel !== parentChannel

    const needsNavOnly = doc.customProps?.navOnly === true

    const primaryManual = targetToManual(itemTargets[0])
    const expectedDocId =
      pageMeta?.publish.find(entry => entry.manual === primaryManual)?.path ?? `${parentPath}/${pageId}`
    const expectedKey = `doc:${expectedDocId}`
    const needsKey = doc.key !== undefined && doc.key !== expectedKey

    let needsTargets = false
    if (forceExplicitTarget) {
      needsTargets = true
    } else if (itemTargets.length === 1) {
      const target = itemTargets[0]
      if (parentExplicitTargets && targetsEqual(parentExplicitTargets, [target])) {
        needsTargets = false
      } else if (publishTargets && targetsEqual(publishTargets, [target])) {
        needsTargets = false
      } else {
        needsTargets = true
      }
    }

    const node: TocPageNode = {
      kind: 'page',
      page: pageId,
      ...(needsLabel ? { label: effectiveLabel } : {}),
      ...(needsTargets ? { targets: itemTargets } : {}),
      ...(needsChannel ? { channel: itemChannel } : {}),
      ...(needsNavOnly ? { nav_only: true } : {}),
      ...(needsKey ? { key: doc.key } : {}),
    }

    stats.totalNodes += 1
    if (isShorthandPage(node)) stats.shorthandPages += 1
    else stats.expandedPages += 1

    return node
  }

  const convertLinkItem = (
    linkItem: SidebarLinkItem,
    itemTargets: readonly TocTarget[],
    parentPath: string,
    parentExplicitTargets: readonly TocTarget[] | undefined,
    parentChannel: TocChannel,
    forceExplicitTarget: boolean,
    isSharedBothTargets: boolean,
  ): TocLinkNode => {
    let linkValue = linkItem.href
    if (isSharedBothTargets) {
      const shortcut = shortcutFromHref(linkItem.href, 'saas')
      if (shortcut) linkValue = shortcut
    } else if (linkItem.key?.startsWith('ref:')) {
      const shortcut = shortcutFromHref(linkItem.href, itemTargets[0])
      if (shortcut) linkValue = shortcut
    }

    const itemChannel = channelFromCustomProps(linkItem)
    const needsChannel = itemChannel !== parentChannel

    const needsTargets =
      forceExplicitTarget ||
      (itemTargets.length === 1 &&
        !(parentExplicitTargets && targetsEqual(parentExplicitTargets, itemTargets)))

    const defaultKey = deriveLinkKey(parentPath, { label: linkItem.label }, classifyTocLink(linkValue))
    const needsKey = linkItem.key !== undefined && linkItem.key !== defaultKey

    stats.totalNodes += 1
    stats.links += 1

    return {
      kind: 'link',
      label: linkItem.label,
      link: linkValue,
      ...(needsKey ? { key: linkItem.key } : {}),
      ...(needsTargets ? { targets: itemTargets } : {}),
      ...(needsChannel ? { channel: itemChannel } : {}),
    }
  }

  const convertMergedList = (
    saasItems: readonly SidebarItem[],
    byocItems: readonly SidebarItem[],
    parentPath: string,
    parentExplicitTargets: readonly TocTarget[] | undefined,
    parentChannel: TocChannel,
  ): TocNode[] => {
    const merged = mergeSiblingLists(saasItems, byocItems)
    const nodes: TocNode[] = []

    for (const pair of merged) {
      if (pair.kind === 'both') {
        const saasItem = pair.saas!
        const byocItem = pair.byoc!
        if (saasItem.type === 'doc') {
          nodes.push(
            convertDocItem(saasItem, ['saas', 'paas'], parentPath, parentExplicitTargets, parentChannel, false),
          )
        } else if (saasItem.type === 'link') {
          nodes.push(
            convertLinkItem(saasItem, ['saas', 'paas'], parentPath, parentExplicitTargets, parentChannel, false, true),
          )
        } else if (saasItem.type === 'category' && byocItem.type === 'category') {
          const groupKey = deriveGroupKey(parentPath, saasItem.label, saasItem.key)
          const groupPath = keyToCategoryPath(groupKey)
          const itemChannel = channelFromCustomProps(saasItem)
          const childNodes = convertMergedList(
            saasItem.items,
            byocItem.items,
            groupPath,
            parentExplicitTargets,
            itemChannel,
          )
          const icon =
            saasItem.customProps?.icon ??
            (includeLegacyOverrides
              ? legacyOverrides?.categoryIcons?.[saasItem.label] ??
                (saasItem.key ? legacyOverrides?.categoryIcons?.[saasItem.key] : undefined)
              : undefined)
          const collapsed =
            saasItem.collapsed ??
            (includeLegacyOverrides
              ? legacyOverrides?.categoryCollapsed?.[saasItem.label] ??
                (saasItem.key ? legacyOverrides?.categoryCollapsed?.[saasItem.key] : undefined)
              : undefined)
          const groupNode: TocGroupNode = {
            kind: 'group',
            group: saasItem.label,
            pages: childNodes,
            ...(saasItem.key !== undefined ? { key: saasItem.key } : {}),
            ...(saasItem.link?.type === 'doc' ? { index: pageIdFromDocId(saasItem.link.id) } : {}),
            ...(icon !== undefined ? { icon } : {}),
            ...(collapsed !== undefined ? { collapsed } : {}),
            ...(itemChannel !== parentChannel ? { channel: itemChannel } : {}),
          }
          stats.totalNodes += 1
          stats.groups += 1
          nodes.push(groupNode)
        }
        continue
      }

      const target: TocTarget = pair.kind
      const item = target === 'saas' ? pair.saas! : pair.byoc!
      const itemTargets: readonly TocTarget[] = [target]

      if (item.type === 'doc') {
        nodes.push(
          convertDocItem(
            item,
            itemTargets,
            parentPath,
            parentExplicitTargets,
            parentChannel,
            pair.forceExplicitTarget,
          ),
        )
      } else if (item.type === 'link') {
        nodes.push(
          convertLinkItem(
            item,
            itemTargets,
            parentPath,
            parentExplicitTargets,
            parentChannel,
            pair.forceExplicitTarget,
            false,
          ),
        )
      } else if (item.type === 'category') {
        const groupKey = deriveGroupKey(parentPath, item.label, item.key)
        const groupPath = keyToCategoryPath(groupKey)
        const itemChannel = channelFromCustomProps(item)
        const alreadyNarrowed =
          parentExplicitTargets !== undefined && targetsEqual(parentExplicitTargets, itemTargets)
        const needsGroupTargets = pair.forceExplicitTarget || !alreadyNarrowed
        const nextExplicitTargets = needsGroupTargets ? itemTargets : parentExplicitTargets

        const childNodes = convertMergedList(
          target === 'saas' ? item.items : [],
          target === 'paas' ? item.items : [],
          groupPath,
          nextExplicitTargets,
          itemChannel,
        )
        const icon =
          item.customProps?.icon ??
          (includeLegacyOverrides
            ? legacyOverrides?.categoryIcons?.[item.label] ??
              (item.key ? legacyOverrides?.categoryIcons?.[item.key] : undefined)
            : undefined)
        const collapsed =
          item.collapsed ??
          (includeLegacyOverrides
            ? legacyOverrides?.categoryCollapsed?.[item.label] ??
              (item.key ? legacyOverrides?.categoryCollapsed?.[item.key] : undefined)
            : undefined)
        const groupNode: TocGroupNode = {
          kind: 'group',
          group: item.label,
          pages: childNodes,
          ...(item.key !== undefined ? { key: item.key } : {}),
          ...(item.link?.type === 'doc' ? { index: pageIdFromDocId(item.link.id) } : {}),
          ...(needsGroupTargets ? { targets: itemTargets } : {}),
          ...(icon !== undefined ? { icon } : {}),
          ...(collapsed !== undefined ? { collapsed } : {}),
          ...(itemChannel !== parentChannel ? { channel: itemChannel } : {}),
        }
        stats.totalNodes += 1
        stats.groups += 1
        nodes.push(groupNode)
      }
    }

    return nodes
  }

  // 2. Merge top-level sections
  const topMerged = mergeSiblingLists(saasTree, byocRuntime)
  const usedFiles = new Set<string>(['index.yaml'])
  const indexSections: TocIndexSection[] = []
  const sectionsMap = new Map<string, TocSectionDocument>()
  const extraSidebarsMap = new Map<string, TocSectionDocument>()

  for (const pair of topMerged) {
    const primary = pair.saas ?? pair.byoc!
    if (primary.type !== 'category') continue

    const file = sectionFileNameFor(site, primary, usedFiles)
    const sectionTargets: readonly TocTarget[] | undefined =
      pair.kind === 'both' ? undefined : [pair.kind]
    const sectionKey = primary.key ?? deriveSectionKey({ file })
    const sectionPath = keyToCategoryPath(sectionKey)

    const saasChildren = pair.saas && pair.saas.type === 'category' ? pair.saas.items : []
    const byocChildren = pair.byoc && pair.byoc.type === 'category' ? pair.byoc.items : []

    const pages = convertMergedList(saasChildren, byocChildren, sectionPath, sectionTargets, 'current')

    const icon =
      primary.customProps?.icon ??
      (includeLegacyOverrides
        ? legacyOverrides?.categoryIcons?.[primary.label] ??
          (primary.key ? legacyOverrides?.categoryIcons?.[primary.key] : undefined)
        : undefined)
    const collapsed =
      primary.collapsed ??
      (includeLegacyOverrides
        ? legacyOverrides?.categoryCollapsed?.[primary.label] ??
          (primary.key ? legacyOverrides?.categoryCollapsed?.[primary.key] : undefined)
        : undefined)

    const sectionEntry: TocIndexSection = {
      group: primary.label,
      file,
      ...(primary.key !== undefined ? { key: primary.key } : {}),
      ...(sectionTargets !== undefined ? { targets: sectionTargets } : {}),
      ...(primary.link?.type === 'doc' ? { index: pageIdFromDocId(primary.link.id) } : {}),
      ...(icon !== undefined ? { icon } : {}),
      ...(collapsed !== undefined ? { collapsed } : {}),
    }

    indexSections.push(sectionEntry)
    sectionsMap.set(file, {
      schema_version: 1,
      file,
      pages,
    })
    stats.sections += 1
  }

  // 3. Build extra_sidebars.releasesSidebar (if extracted)
  let extraSidebars: TocExtraSidebars | undefined
  if (extracted.releasesItems.length > 0) {
    const releasesFile = usedFiles.has('releases.yaml') ? 'releases-sidebar.yaml' : 'releases.yaml'
    usedFiles.add(releasesFile)
    const releasesKey = extracted.releasesMeta?.key ?? 'category:tutorials/get-started/release-notes'
    const releasesBasePath = keyToCategoryPath(releasesKey)
    const releasesPages = convertMergedList(
      extracted.releasesItems,
      [],
      releasesBasePath,
      ['saas'],
      'current',
    )
    stats.releasesPages = extracted.releasesItems.length
    extraSidebars = {
      releasesSidebar: {
        file: releasesFile,
        key: releasesKey,
        ...(extracted.releasesMeta?.label ? { label: extracted.releasesMeta.label } : {}),
        targets: ['saas'],
      },
    }
    extraSidebarsMap.set(releasesFile, {
      schema_version: 1,
      file: releasesFile,
      pages: releasesPages,
    })
  }

  const indexDoc: TocIndexDocument = {
    schema_version: 1,
    sections: indexSections,
    ...(extraSidebars ? { extra_sidebars: extraSidebars } : {}),
  }

  const allYamlFiles = ['index.yaml', ...sectionsMap.keys(), ...extraSidebarsMap.keys()].sort((a, b) =>
    a.localeCompare(b, 'en'),
  )

  const tree: TocTreeDocument = {
    site,
    index: indexDoc,
    sections: sectionsMap,
    extraSidebars: extraSidebarsMap,
    allYamlFiles,
  }

  // 4. Serialize YAML files deterministically
  const files = new Map<string, string>()
  files.set('index.yaml', serializeTocIndexYaml(indexDoc))
  for (const [file, sectionDoc] of sectionsMap) {
    files.set(file, serializeTocSectionYaml(sectionDoc))
  }
  for (const [file, extraDoc] of extraSidebarsMap) {
    files.set(file, serializeTocSectionYaml(extraDoc))
  }

  return {
    tree,
    files,
    stats,
  }
}
