import { compileToc } from './compile.ts'
import {
  extractReleaseNotesFromSidebar,
  pruneEmptyCategories,
  spliceZhToolsSidebar,
} from './export-feishu.ts'
import { checkJaSidebarLabelCoverage } from './ja-labels.ts'
import type {
  SidebarCategoryItem,
  SidebarCustomProps,
  SidebarHtmlItem,
  SidebarItem,
  SidebarLinkItem,
  TocChannel,
  TocCompileResult,
  TocExpectedChannelRoutes,
  TocManual,
  TocPageInventory,
  TocPageOwner,
  TocSite,
  TocSiteAnchorIndex,
  TocTarget,
  TocTreeDocument,
} from './types.ts'
import { routePrefixForTarget, targetToManual } from './types.ts'

export const TOC_SHADOW_DIFF_CODE = 'TOC_SHADOW_DIFF_NONZERO' as const

export const TOC_SHADOW_AXES = [
  'sidebars',
  'publish_sets',
  'channel_routes',
  'inline_links',
  'source_bindings',
  'ja_sidebar_labels',
] as const

export type TocShadowAxisName = (typeof TOC_SHADOW_AXES)[number]

export type TocShadowSourceOwner =
  | 'shared-docs'
  | 'cloud-docs'
  | 'localized-docs'
  | 'legacy-feishu'

export type TocShadowGitOwner = Exclude<TocShadowSourceOwner, 'legacy-feishu'>

export type TocShadowDiffKind = 'missing_in_toc' | 'extra_in_toc' | 'mismatch'

export interface TocShadowDiff {
  code: typeof TOC_SHADOW_DIFF_CODE
  axis: TocShadowAxisName
  scope: string
  path: string
  kind: TocShadowDiffKind
  expected?: unknown
  actual?: unknown
  message: string
}

export interface TocShadowAxisSummary {
  ok: boolean
  diff_count: number
  expected_count: number
  actual_count: number
  skipped?: boolean
  staged_pre_cutover_count?: number
}

export interface TocShadowCompareReport {
  schema_version: 1
  site: TocSite
  master_sha: string | null
  dev_baseline_sha: string | null
  ok: boolean
  total_diffs: number
  diagnostic_code: typeof TOC_SHADOW_DIFF_CODE | null
  axes: Record<TocShadowAxisName, TocShadowAxisSummary>
  diffs: TocShadowDiff[]
}

export interface DevContentDocMeta {
  manual: TocManual
  relativePath: string
  slug?: string
  channel?: string
  token?: string
}

export interface SnapshotRecordOwnerInput {
  slug?: string
  placement_type?: string
  release_channel?: string
  source_kind?: string
  doc_link?: string | null
  shared_page?: { page?: string; page_url?: string }
  cloud_page?: { page?: string; page_url?: string }
  localized_page?: { page?: string; page_url?: string }
}

export interface ClassifiedSnapshotOwner {
  owner: TocShadowSourceOwner
  pendingFeishuCutover: boolean
  liveSourcePage?: string
  declaredGitHubOwner?: TocShadowGitOwner
  declaredGitHubPage?: string
  malformedGitHubDocLink?: boolean
  rawDocLink?: string
}

export interface LiveSourceBinding {
  pageId: string
  owner: TocShadowSourceOwner
  /**
   * True when the live snapshot record still points to a Feishu/Lark document
   * URL without a Git `source_kind` yet (Phase 2 pre-cutover staged Git page).
   */
  pendingFeishuCutover?: boolean
  /**
   * Authoritative Git page slug recorded inside `shared_page.page`,
   * `cloud_page.page`, or `localized_page.page`.
   */
  liveSourcePage?: string
  /**
   * Git owner implied by a canonical GitHub `doc_link` URL when present on the
   * live record, used to catch unbound Git links.
   */
  declaredGitHubOwner?: TocShadowGitOwner
  /**
   * Page slug implied by a canonical GitHub `doc_link` URL.
   */
  declaredGitHubPage?: string
  /**
   * True when `doc_link` points to `github.com` but does not match the
   * canonical `tree/master/{shared-docs,cloud-docs,localized-docs/zh-CN}/guides/pages/<page-id>` layout.
   */
  malformedGitHubDocLink?: boolean
  rawDocLink?: string
  /**
   * Candidate snapshot GitHub link metadata (when comparing an assembled Fetch
   * run's `effective` snapshot against its `candidate` snapshot) so first-activation
   * build fallbacks to Feishu are flagged rather than masked as pre-cutover staging.
   */
  candidateGitHubOwner?: TocShadowGitOwner
  candidateGitHubPage?: string
  candidateMalformedGitHubDocLink?: boolean
  candidateRawDocLink?: string
  /**
   * Set when multiple overlapping-channel canonical snapshot records for the
   * same normalized `pageId` disagree on source owner or source page identity.
   */
  duplicateConflict?: string
}

export interface DevSidebarsInput {
  guidesSidebar: readonly SidebarItem[]
  guidesByocSidebar: readonly SidebarItem[]
  toolsSidebar?: readonly SidebarItem[]
}

export interface ShadowCompareInput {
  site: TocSite
  tree: TocTreeDocument
  inventory: TocPageInventory
  compiled?: TocCompileResult
  devSidebars: DevSidebarsInput
  devContentDocs?: readonly DevContentDocMeta[]
  liveChannelRoutes?: TocExpectedChannelRoutes
  liveSourceBindings?: readonly LiveSourceBinding[]
  siteAnchors?: TocSiteAnchorIndex
  jaLabels?: Readonly<Record<string, string>>
  masterSha?: string | null
  devBaselineSha?: string | null
}

export interface NormalizedRuntimeSidebars {
  guidesSidebar: SidebarItem[]
  guidesByocSidebar: SidebarItem[]
  releasesSidebar: SidebarItem[]
}

const CANONICAL_GITHUB_SOURCE_RE =
  /^https:\/\/github\.com\/zilliztech\/zdoc\/tree\/master\/(shared-docs|cloud-docs|localized-docs\/zh-CN)\/guides\/pages\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/

const ANY_GITHUB_URL_RE = /^https?:\/\/(?:www\.)?github\.com(?:\/|$)/i

function makeDiff(
  axis: TocShadowAxisName,
  scope: string,
  path: string,
  kind: TocShadowDiffKind,
  message: string,
  values: { expected?: unknown; actual?: unknown } = {},
): TocShadowDiff {
  return {
    code: TOC_SHADOW_DIFF_CODE,
    axis,
    scope,
    path,
    kind,
    ...(values.expected !== undefined ? { expected: values.expected } : {}),
    ...(values.actual !== undefined ? { actual: values.actual } : {}),
    message,
  }
}

function normalizeCustomProps(raw: SidebarCustomProps | undefined): SidebarCustomProps | undefined {
  if (!raw) return undefined
  const out: SidebarCustomProps = {}
  if (raw.channel === 'next' || raw.channel === 'retire-in-next') {
    out.channel = raw.channel
  }
  if (raw.navOnly === true) {
    out.navOnly = true
  }
  if (typeof raw.icon === 'string' && raw.icon.trim().length > 0) {
    out.icon = raw.icon
  }
  return Object.keys(out).length > 0 ? out : undefined
}

export function normalizeSidebarItem(item: SidebarItem): SidebarItem {
  const customProps = normalizeCustomProps(item.customProps)
  if (item.type === 'doc') {
    return {
      type: 'doc',
      id: item.id,
      label: item.label,
      ...(item.key !== undefined ? { key: item.key } : {}),
      ...(customProps ? { customProps } : {}),
    }
  }
  if (item.type === 'link') {
    return {
      type: 'link',
      href: item.href,
      label: item.label,
      ...(item.key !== undefined ? { key: item.key } : {}),
      ...(customProps ? { customProps } : {}),
    }
  }
  if (item.type === 'html') {
    const normalizedHtml: SidebarHtmlItem = {
      type: 'html',
      value: item.value,
      ...(typeof item.defaultStyle === 'boolean' ? { defaultStyle: item.defaultStyle } : {}),
      ...(typeof item.className === 'string' && item.className.length > 0
        ? { className: item.className }
        : {}),
      ...(item.key !== undefined ? { key: item.key } : {}),
      ...(customProps ? { customProps } : {}),
    }
    return normalizedHtml
  }
  if (item.type === 'category') {
    const childItems = Array.isArray(item.items) ? item.items.map(normalizeSidebarItem) : []
    const normalizedCategory: SidebarCategoryItem = {
      type: 'category',
      label: item.label,
      ...(item.key !== undefined ? { key: item.key } : {}),
      ...(item.link?.type === 'doc' ? { link: { type: 'doc', id: item.link.id } } : {}),
      ...(typeof item.collapsed === 'boolean' ? { collapsed: item.collapsed } : {}),
      items: childItems,
      ...(customProps ? { customProps } : {}),
    }
    return normalizedCategory
  }
  // Defensive fallback for unexpected runtime sidebar item shapes
  const raw = item as unknown as Record<string, unknown>
  return {
    type: 'html',
    value: typeof raw.value === 'string' ? raw.value : JSON.stringify(raw),
    ...(typeof raw.key === 'string' ? { key: raw.key } : {}),
    ...(customProps ? { customProps } : {}),
  }
}

export function normalizeSidebarTree(items: readonly SidebarItem[]): SidebarItem[] {
  return pruneEmptyCategories(items).map(normalizeSidebarItem)
}

/**
 * Derive the exact post-`transformReleaseNotes`, empty-category-pruned runtime
 * sidebars matching `packages/site-config/src/sidebars/{en,zh-CN}/*`.
 */
export function deriveLiveRuntimeSidebars(
  site: TocSite,
  devSidebars: DevSidebarsInput,
): NormalizedRuntimeSidebars {
  const prunedGuides = pruneEmptyCategories(devSidebars.guidesSidebar)
  const extracted = extractReleaseNotesFromSidebar(site, prunedGuides)
  let guidesTree = extracted.transformed
  if (site === 'zh-CN' && devSidebars.toolsSidebar !== undefined) {
    guidesTree = spliceZhToolsSidebar(guidesTree, pruneEmptyCategories(devSidebars.toolsSidebar))
  }
  return {
    guidesSidebar: normalizeSidebarTree(guidesTree),
    guidesByocSidebar: normalizeSidebarTree(devSidebars.guidesByocSidebar),
    releasesSidebar: normalizeSidebarTree(extracted.releasesItems),
  }
}

function countSidebarNodes(items: readonly SidebarItem[]): number {
  let total = 0
  for (const item of items) {
    total += 1
    if (item.type === 'category' && Array.isArray(item.items)) {
      total += countSidebarNodes(item.items)
    }
  }
  return total
}

function sidebarItemIdentity(item: SidebarItem): string {
  if (item.type === 'doc') return `doc:${item.id}`
  if (item.type === 'category') return `category:${item.key ?? item.label}`
  if (item.type === 'html') return `html:${item.key ?? item.value}`
  return `link:${item.key ?? `${item.label}=>${item.href}`}`
}

function sidebarItemDisplayLabel(item: SidebarItem): string {
  if (item.type === 'html') return item.value
  return item.label
}

function assignOccurrenceKeys(
  items: readonly SidebarItem[],
): Array<{ idKey: string; item: SidebarItem; index: number }> {
  const counts = new Map<string, number>()
  return items.map((item, index) => {
    const base = sidebarItemIdentity(item)
    const count = counts.get(base) ?? 0
    counts.set(base, count + 1)
    return {
      idKey: count === 0 ? base : `${base}#${count + 1}`,
      item,
      index,
    }
  })
}

function compareSidebarItemFields(
  scope: string,
  nodePath: string,
  expected: SidebarItem,
  actual: SidebarItem,
  diffs: TocShadowDiff[],
): void {
  if (expected.type !== actual.type) {
    diffs.push(
      makeDiff(
        'sidebars',
        scope,
        `${nodePath}.type`,
        'mismatch',
        `Sidebar item type mismatch at ${scope}:${nodePath}: expected "${expected.type}", got "${actual.type}"`,
        { expected: expected.type, actual: actual.type },
      ),
    )
    return
  }

  if ((expected.key ?? null) !== (actual.key ?? null)) {
    diffs.push(
      makeDiff(
        'sidebars',
        scope,
        `${nodePath}.key`,
        'mismatch',
        `Sidebar key mismatch at ${scope}:${nodePath}: expected ${JSON.stringify(expected.key ?? null)}, got ${JSON.stringify(actual.key ?? null)}`,
        { expected: expected.key ?? null, actual: actual.key ?? null },
      ),
    )
  }

  const expCustom = JSON.stringify(expected.customProps ?? null)
  const actCustom = JSON.stringify(actual.customProps ?? null)
  if (expCustom !== actCustom) {
    diffs.push(
      makeDiff(
        'sidebars',
        scope,
        `${nodePath}.customProps`,
        'mismatch',
        `Sidebar customProps mismatch at ${scope}:${nodePath}: expected ${expCustom}, got ${actCustom}`,
        { expected: expected.customProps ?? null, actual: actual.customProps ?? null },
      ),
    )
  }

  if (expected.type === 'html' && actual.type === 'html') {
    if (expected.value !== actual.value) {
      diffs.push(
        makeDiff(
          'sidebars',
          scope,
          `${nodePath}.value`,
          'mismatch',
          `Sidebar HTML value mismatch at ${scope}:${nodePath}: expected "${expected.value}", got "${actual.value}"`,
          { expected: expected.value, actual: actual.value },
        ),
      )
    }
    if ((expected.className ?? null) !== (actual.className ?? null)) {
      diffs.push(
        makeDiff(
          'sidebars',
          scope,
          `${nodePath}.className`,
          'mismatch',
          `Sidebar HTML className mismatch at ${scope}:${nodePath}: expected ${JSON.stringify(expected.className ?? null)}, got ${JSON.stringify(actual.className ?? null)}`,
          { expected: expected.className ?? null, actual: actual.className ?? null },
        ),
      )
    }
    if ((expected.defaultStyle ?? null) !== (actual.defaultStyle ?? null)) {
      diffs.push(
        makeDiff(
          'sidebars',
          scope,
          `${nodePath}.defaultStyle`,
          'mismatch',
          `Sidebar HTML defaultStyle mismatch at ${scope}:${nodePath}: expected ${JSON.stringify(expected.defaultStyle ?? null)}, got ${JSON.stringify(actual.defaultStyle ?? null)}`,
          { expected: expected.defaultStyle ?? null, actual: actual.defaultStyle ?? null },
        ),
      )
    }
    return
  }

  if (expected.type === 'html' || actual.type === 'html') return

  if (expected.label !== actual.label) {
    diffs.push(
      makeDiff(
        'sidebars',
        scope,
        `${nodePath}.label`,
        'mismatch',
        `Sidebar label mismatch at ${scope}:${nodePath}: expected "${expected.label}", got "${actual.label}"`,
        { expected: expected.label, actual: actual.label },
      ),
    )
  }

  if (expected.type === 'doc' && actual.type === 'doc') {
    if (expected.id !== actual.id) {
      diffs.push(
        makeDiff(
          'sidebars',
          scope,
          `${nodePath}.id`,
          'mismatch',
          `Sidebar doc id mismatch at ${scope}:${nodePath}: expected "${expected.id}", got "${actual.id}"`,
          { expected: expected.id, actual: actual.id },
        ),
      )
    }
    return
  }

  if (expected.type === 'link' && actual.type === 'link') {
    if (expected.href !== actual.href) {
      diffs.push(
        makeDiff(
          'sidebars',
          scope,
          `${nodePath}.href`,
          'mismatch',
          `Sidebar link href mismatch at ${scope}:${nodePath}: expected "${expected.href}", got "${actual.href}"`,
          { expected: expected.href, actual: actual.href },
        ),
      )
    }
    return
  }

  if (expected.type === 'category' && actual.type === 'category') {
    const expLinkId = expected.link?.id ?? null
    const actLinkId = actual.link?.id ?? null
    if (expLinkId !== actLinkId) {
      diffs.push(
        makeDiff(
          'sidebars',
          scope,
          `${nodePath}.link`,
          'mismatch',
          `Sidebar category link mismatch at ${scope}:${nodePath}: expected ${JSON.stringify(expLinkId)}, got ${JSON.stringify(actLinkId)}`,
          { expected: expected.link ?? null, actual: actual.link ?? null },
        ),
      )
    }
    if ((expected.collapsed ?? null) !== (actual.collapsed ?? null)) {
      diffs.push(
        makeDiff(
          'sidebars',
          scope,
          `${nodePath}.collapsed`,
          'mismatch',
          `Sidebar category collapsed mismatch at ${scope}:${nodePath}: expected ${JSON.stringify(expected.collapsed ?? null)}, got ${JSON.stringify(actual.collapsed ?? null)}`,
          { expected: expected.collapsed ?? null, actual: actual.collapsed ?? null },
        ),
      )
    }
    compareSidebarLists(
      scope,
      nodePath,
      Array.isArray(expected.items) ? expected.items : [],
      Array.isArray(actual.items) ? actual.items : [],
      diffs,
    )
  }
}

function compareSidebarLists(
  scope: string,
  parentPath: string,
  expectedItems: readonly SidebarItem[],
  actualItems: readonly SidebarItem[],
  diffs: TocShadowDiff[],
): void {
  const expEntries = assignOccurrenceKeys(expectedItems)
  const actEntries = assignOccurrenceKeys(actualItems)
  const expMap = new Map(expEntries.map(entry => [entry.idKey, entry]))
  const actMap = new Map(actEntries.map(entry => [entry.idKey, entry]))

  const childPath = (idKey: string): string => (parentPath ? `${parentPath} > ${idKey}` : idKey)

  for (const expEntry of expEntries) {
    if (!actMap.has(expEntry.idKey)) {
      diffs.push(
        makeDiff(
          'sidebars',
          scope,
          childPath(expEntry.idKey),
          'missing_in_toc',
          `Missing sidebar item in ${scope} at ${childPath(expEntry.idKey)} (label "${sidebarItemDisplayLabel(expEntry.item)}")`,
          { expected: expEntry.item },
        ),
      )
    }
  }

  for (const actEntry of actEntries) {
    if (!expMap.has(actEntry.idKey)) {
      diffs.push(
        makeDiff(
          'sidebars',
          scope,
          childPath(actEntry.idKey),
          'extra_in_toc',
          `Extra sidebar item in ${scope} at ${childPath(actEntry.idKey)} (label "${sidebarItemDisplayLabel(actEntry.item)}")`,
          { actual: actEntry.item },
        ),
      )
    }
  }

  // Check relative order of shared items
  const sharedExpOrder = expEntries.filter(entry => actMap.has(entry.idKey)).map(entry => entry.idKey)
  const sharedActOrder = actEntries.filter(entry => expMap.has(entry.idKey)).map(entry => entry.idKey)
  const orderMismatchIndex = sharedExpOrder.findIndex((idKey, idx) => sharedActOrder[idx] !== idKey)
  if (orderMismatchIndex >= 0) {
    const orderPath = parentPath ? `${parentPath}.order` : 'order'
    diffs.push(
      makeDiff(
        'sidebars',
        scope,
        orderPath,
        'mismatch',
        `Sidebar sibling order mismatch in ${scope} at ${orderPath} (first divergence at index ${orderMismatchIndex}: expected "${sharedExpOrder[orderMismatchIndex]}", got "${sharedActOrder[orderMismatchIndex]}")`,
        { expected: sharedExpOrder, actual: sharedActOrder },
      ),
    )
  }

  // Compare fields & nested children of matched items in expected document order
  for (const expEntry of expEntries) {
    const actEntry = actMap.get(expEntry.idKey)
    if (!actEntry) continue
    compareSidebarItemFields(scope, childPath(expEntry.idKey), expEntry.item, actEntry.item, diffs)
  }
}

function compareSidebarsAxis(
  expected: NormalizedRuntimeSidebars,
  actual: NormalizedRuntimeSidebars,
): { summary: TocShadowAxisSummary; diffs: TocShadowDiff[] } {
  const diffs: TocShadowDiff[] = []
  compareSidebarLists('guides', '', expected.guidesSidebar, actual.guidesSidebar, diffs)
  compareSidebarLists('guides-byoc', '', expected.guidesByocSidebar, actual.guidesByocSidebar, diffs)
  compareSidebarLists('releasesSidebar', '', expected.releasesSidebar, actual.releasesSidebar, diffs)

  const expectedCount =
    countSidebarNodes(expected.guidesSidebar) +
    countSidebarNodes(expected.guidesByocSidebar) +
    countSidebarNodes(expected.releasesSidebar)
  const actualCount =
    countSidebarNodes(actual.guidesSidebar) +
    countSidebarNodes(actual.guidesByocSidebar) +
    countSidebarNodes(actual.releasesSidebar)

  return {
    summary: {
      ok: diffs.length === 0,
      diff_count: diffs.length,
      expected_count: expectedCount,
      actual_count: actualCount,
    },
    diffs,
  }
}

function pageIdFromDocId(docId: string): string {
  const parts = docId.split('/')
  return parts[parts.length - 1] || docId
}

export function normalizeSnapshotSlug(slug: string | undefined): string | undefined {
  if (typeof slug !== 'string') return undefined
  const normalized = slug.trim().replace(/^\/+/, '')
  return normalized.length > 0 ? normalized : undefined
}

function collectSidebarDocIds(items: readonly SidebarItem[], out = new Set<string>()): Set<string> {
  for (const item of items) {
    if (item.type === 'doc') {
      out.add(item.id)
    } else if (item.type === 'category') {
      if (item.link?.type === 'doc') out.add(item.link.id)
      if (Array.isArray(item.items)) collectSidebarDocIds(item.items, out)
    }
  }
  return out
}

function buildDocIdToSlugMap(
  manual: TocManual,
  devContentDocs: readonly DevContentDocMeta[] | undefined,
): Map<string, string> {
  const map = new Map<string, string>()
  for (const doc of devContentDocs ?? []) {
    if (doc.manual !== manual) continue
    const docId = doc.relativePath.replace(/\.mdx?$/i, '')
    const rawSlug = normalizeSnapshotSlug(doc.slug)
    if (rawSlug && !rawSlug.includes('/')) {
      map.set(docId, rawSlug)
    }
  }
  return map
}

interface PublishedTargetInfo {
  docIds: Set<string>
  slugByDocId: Map<string, string>
  slugs: Set<string>
}

function buildLivePublishTargetInfo(
  manual: TocManual,
  sidebarItems: readonly SidebarItem[],
  devContentDocs: readonly DevContentDocMeta[] | undefined,
): PublishedTargetInfo {
  const docIds = collectSidebarDocIds(sidebarItems)
  const contentSlugs = buildDocIdToSlugMap(manual, devContentDocs)

  const slugByDocId = new Map<string, string>()
  const slugs = new Set<string>()
  for (const docId of docIds) {
    const slug = contentSlugs.get(docId) ?? pageIdFromDocId(docId)
    slugByDocId.set(docId, slug)
    slugs.add(slug)
  }
  return { docIds, slugByDocId, slugs }
}

function buildActualPublishTargetInfo(
  target: TocTarget,
  sidebarItems: readonly SidebarItem[],
  bindings: readonly TocCompileResult['pageBindings'][number][],
): PublishedTargetInfo {
  const docIds = collectSidebarDocIds(sidebarItems)
  const bindingSlugByDocId = new Map<string, string>()
  const slugs = new Set<string>()

  for (const binding of bindings) {
    if (binding.hidden || binding.target !== target) continue
    slugs.add(binding.pageId)
    bindingSlugByDocId.set(binding.docId, binding.pageId)
  }

  const slugByDocId = new Map<string, string>()
  for (const docId of docIds) {
    const slug = bindingSlugByDocId.get(docId) ?? pageIdFromDocId(docId)
    slugByDocId.set(docId, slug)
    slugs.add(slug)
  }

  return { docIds, slugByDocId, slugs }
}

function comparePublishSetsAxis(
  expectedSidebars: NormalizedRuntimeSidebars,
  actualSidebars: NormalizedRuntimeSidebars,
  compiled: TocCompileResult,
  devContentDocs: readonly DevContentDocMeta[] | undefined,
): { summary: TocShadowAxisSummary; diffs: TocShadowDiff[] } {
  const diffs: TocShadowDiff[] = []

  const liveSaas = buildLivePublishTargetInfo(
    'guides',
    [...expectedSidebars.guidesSidebar, ...expectedSidebars.releasesSidebar],
    devContentDocs,
  )
  const livePaas = buildLivePublishTargetInfo('guides-byoc', expectedSidebars.guidesByocSidebar, devContentDocs)

  const actSaas = buildActualPublishTargetInfo(
    'saas',
    [...actualSidebars.guidesSidebar, ...actualSidebars.releasesSidebar],
    compiled.pageBindings,
  )
  const actPaas = buildActualPublishTargetInfo('paas', actualSidebars.guidesByocSidebar, compiled.pageBindings)

  const compareTargetSet = (
    target: TocTarget,
    liveInfo: PublishedTargetInfo,
    actInfo: PublishedTargetInfo,
  ): void => {
    const scope = targetToManual(target)
    const allDocIds = [...new Set([...liveInfo.docIds, ...actInfo.docIds])].sort((a, b) => a.localeCompare(b, 'en'))
    for (const docId of allDocIds) {
      const inLive = liveInfo.docIds.has(docId)
      const inAct = actInfo.docIds.has(docId)
      if (inLive && !inAct) {
        diffs.push(
          makeDiff(
            'publish_sets',
            scope,
            `docId:${docId}`,
            'missing_in_toc',
            `Published docId "${docId}" in ${scope} is missing from compiled TOC`,
            { expected: { docId, slug: liveInfo.slugByDocId.get(docId) } },
          ),
        )
      } else if (!inLive && inAct) {
        diffs.push(
          makeDiff(
            'publish_sets',
            scope,
            `docId:${docId}`,
            'extra_in_toc',
            `Compiled TOC emits extra docId "${docId}" in ${scope} absent from live sidebars`,
            { actual: { docId, slug: actInfo.slugByDocId.get(docId) } },
          ),
        )
      } else {
        const liveSlug = liveInfo.slugByDocId.get(docId)
        const actSlug = actInfo.slugByDocId.get(docId)
        if (liveSlug !== actSlug) {
          diffs.push(
            makeDiff(
              'publish_sets',
              scope,
              `slug:${docId}`,
              'mismatch',
              `Slug mismatch for ${scope} docId "${docId}": expected "${liveSlug}", got "${actSlug}"`,
              { expected: liveSlug, actual: actSlug },
            ),
          )
        }
      }
    }
  }

  compareTargetSet('saas', liveSaas, actSaas)
  compareTargetSet('paas', livePaas, actPaas)

  // Compare target ownership per slug across both manuals
  const allSlugs = [
    ...new Set([...liveSaas.slugs, ...livePaas.slugs, ...actSaas.slugs, ...actPaas.slugs]),
  ].sort((a, b) => a.localeCompare(b, 'en'))

  for (const slug of allSlugs) {
    const liveTargets: TocTarget[] = []
    if (liveSaas.slugs.has(slug)) liveTargets.push('saas')
    if (livePaas.slugs.has(slug)) liveTargets.push('paas')

    const actTargets: TocTarget[] = []
    if (actSaas.slugs.has(slug)) actTargets.push('saas')
    if (actPaas.slugs.has(slug)) actTargets.push('paas')

    if (liveTargets.join(',') !== actTargets.join(',')) {
      const kind: TocShadowDiffKind =
        actTargets.length === 0 ? 'missing_in_toc' : liveTargets.length === 0 ? 'extra_in_toc' : 'mismatch'
      diffs.push(
        makeDiff(
          'publish_sets',
          'ownership',
          `slug:${slug}`,
          kind,
          `Target ownership mismatch for slug "${slug}": expected [${liveTargets.join(', ')}], got [${actTargets.join(', ')}]`,
          { expected: liveTargets, actual: actTargets },
        ),
      )
    }
  }

  return {
    summary: {
      ok: diffs.length === 0,
      diff_count: diffs.length,
      expected_count: liveSaas.docIds.size + livePaas.docIds.size,
      actual_count: actSaas.docIds.size + actPaas.docIds.size,
    },
    diffs,
  }
}

function normalizeRoute(route: string): string {
  const trimmed = route.trim().replace(/\/+/g, '/').replace(/\/+$/, '')
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`
}

/**
 * Pure mirror of `apps/docs/plugins/release-channel-routes/index.js`:
 * derives the exact `nextRoutes` and `retiredRoutes` from frontmatter `channel:`
 * and `token:` propagation across all docs in `guides` (`/docs`) and
 * `guides-byoc` (`/docs/byoc`).
 */
export function deriveLiveChannelRoutesFromDocuments(
  docs: readonly DevContentDocMeta[],
): TocExpectedChannelRoutes {
  const nextRoutes = new Set<string>()
  const nextTokens = new Set<string>()
  const retiredRoutes = new Set<string>()
  const retiredTokens = new Set<string>()
  const entries: Array<{ route: string; token?: string }> = []

  for (const doc of docs) {
    const prefix = doc.manual === 'guides-byoc' ? '/docs/byoc' : '/docs'
    const slug = doc.slug?.trim()
    const route = normalizeRoute(
      slug !== undefined && slug.length > 0
        ? `${prefix}/${slug.replace(/^\/+/, '')}`
        : `${prefix}/${doc.relativePath.replace(/\.mdx?$/i, '').replace(/\\/g, '/')}`,
    )
    const channel = doc.channel?.trim().toLowerCase()
    const token = doc.token?.trim() || undefined

    if (channel === 'next') {
      nextRoutes.add(route)
      if (token) nextTokens.add(token)
    }
    if (channel === 'retire-in-next') {
      retiredRoutes.add(route)
      if (token) retiredTokens.add(token)
    }
    entries.push({ route, token })
  }

  for (const { route, token } of entries) {
    if (token && nextTokens.has(token)) nextRoutes.add(route)
    if (token && retiredTokens.has(token)) retiredRoutes.add(route)
  }

  return {
    nextRoutes: [...nextRoutes].sort(),
    retiredRoutes: [...retiredRoutes].sort(),
  }
}

function deriveFallbackChannelRoutesFromSidebars(
  sidebars: NormalizedRuntimeSidebars,
): TocExpectedChannelRoutes {
  const routeChannels = new Map<
    string,
    { hasCurrent: boolean; hasNext: boolean; hasNonNavOnlyRetire: boolean; hasRetire: boolean }
  >()

  const record = (route: string, item: SidebarItem): void => {
    const channel = item.customProps?.channel ?? 'current'
    const navOnly = item.customProps?.navOnly === true
    const entry = routeChannels.get(route) ?? {
      hasCurrent: false,
      hasNext: false,
      hasNonNavOnlyRetire: false,
      hasRetire: false,
    }
    if (channel === 'next') entry.hasNext = true
    else if (channel === 'retire-in-next') {
      entry.hasRetire = true
      if (!navOnly) entry.hasNonNavOnlyRetire = true
    } else {
      entry.hasCurrent = true
    }
    routeChannels.set(route, entry)
  }

  const walk = (items: readonly SidebarItem[], target: TocTarget): void => {
    const prefix = routePrefixForTarget(target)
    for (const item of items) {
      if (item.type === 'doc') {
        record(normalizeRoute(`${prefix}/${pageIdFromDocId(item.id)}`), item)
      } else if (item.type === 'category') {
        if (item.link?.type === 'doc') {
          record(normalizeRoute(`${prefix}/${pageIdFromDocId(item.link.id)}`), item)
        }
        if (Array.isArray(item.items)) walk(item.items, target)
      }
    }
  }

  walk(sidebars.guidesSidebar, 'saas')
  walk(sidebars.releasesSidebar, 'saas')
  walk(sidebars.guidesByocSidebar, 'paas')

  const nextRoutes: string[] = []
  const retiredRoutes: string[] = []
  for (const [route, flags] of routeChannels) {
    if (flags.hasNext && !flags.hasCurrent && !flags.hasRetire) nextRoutes.push(route)
    if (flags.hasNonNavOnlyRetire && !flags.hasCurrent && !flags.hasNext) retiredRoutes.push(route)
  }
  return {
    nextRoutes: nextRoutes.sort(),
    retiredRoutes: retiredRoutes.sort(),
  }
}

function compareChannelRoutesAxis(
  expectedSidebars: NormalizedRuntimeSidebars,
  compiled: TocCompileResult,
  devContentDocs: readonly DevContentDocMeta[] | undefined,
  explicitLiveChannelRoutes: TocExpectedChannelRoutes | undefined,
): { summary: TocShadowAxisSummary; diffs: TocShadowDiff[] } {
  const diffs: TocShadowDiff[] = []
  const expectedRoutes: TocExpectedChannelRoutes =
    explicitLiveChannelRoutes ??
    (devContentDocs !== undefined
      ? deriveLiveChannelRoutesFromDocuments(devContentDocs)
      : deriveFallbackChannelRoutesFromSidebars(expectedSidebars))
  const actualRoutes = compiled.expectedChannelRoutes

  const compareRouteSet = (
    scope: 'nextRoutes' | 'retiredRoutes',
    expectedList: readonly string[],
    actualList: readonly string[],
  ): void => {
    const expSet = new Set(expectedList.map(normalizeRoute))
    const actSet = new Set(actualList.map(normalizeRoute))
    const allRoutes = [...new Set([...expSet, ...actSet])].sort()
    for (const route of allRoutes) {
      if (expSet.has(route) && !actSet.has(route)) {
        diffs.push(
          makeDiff(
            'channel_routes',
            scope,
            route,
            'missing_in_toc',
            `Live ${scope} route "${route}" is missing from compiled TOC expectedChannelRoutes`,
            { expected: route },
          ),
        )
      } else if (!expSet.has(route) && actSet.has(route)) {
        diffs.push(
          makeDiff(
            'channel_routes',
            scope,
            route,
            'extra_in_toc',
            `Compiled TOC emits extra ${scope} route "${route}" absent from live frontmatter`,
            { actual: route },
          ),
        )
      }
    }
  }

  compareRouteSet('nextRoutes', expectedRoutes.nextRoutes, actualRoutes.nextRoutes)
  compareRouteSet('retiredRoutes', expectedRoutes.retiredRoutes, actualRoutes.retiredRoutes)

  return {
    summary: {
      ok: diffs.length === 0,
      diff_count: diffs.length,
      expected_count: expectedRoutes.nextRoutes.length + expectedRoutes.retiredRoutes.length,
      actual_count: actualRoutes.nextRoutes.length + actualRoutes.retiredRoutes.length,
    },
    diffs,
  }
}

interface NormalizedLinkRecord {
  idKey: string
  manual: string
  trail: string
  key: string | null
  label: string
  href: string
  pathPart: string
  anchor: string | null
  channel: string
}

function splitHrefAnchor(href: string): { pathPart: string; anchor: string | null } {
  const hashIdx = href.indexOf('#')
  if (hashIdx < 0) return { pathPart: href, anchor: null }
  return {
    pathPart: href.slice(0, hashIdx),
    anchor: href.slice(hashIdx + 1),
  }
}

function collectNormalizedLinks(
  manual: string,
  items: readonly SidebarItem[],
): NormalizedLinkRecord[] {
  const raw: Array<{ trail: string; item: SidebarLinkItem }> = []
  const walk = (nodes: readonly SidebarItem[], trail: readonly string[]): void => {
    for (const node of nodes) {
      if (node.type === 'link') {
        raw.push({ trail: trail.join(' > '), item: node })
      } else if (node.type === 'category' && Array.isArray(node.items)) {
        walk(node.items, [...trail, node.key ?? node.label])
      }
    }
  }
  walk(items, [])

  const counts = new Map<string, number>()
  return raw.map(({ trail, item }) => {
    const base = `${manual}:${trail}>${item.key ?? item.label}`
    const count = counts.get(base) ?? 0
    counts.set(base, count + 1)
    const idKey = count === 0 ? base : `${base}#${count + 1}`
    const { pathPart, anchor } = splitHrefAnchor(item.href)
    return {
      idKey,
      manual,
      trail,
      key: item.key ?? null,
      label: item.label,
      href: item.href,
      pathPart,
      anchor,
      channel: item.customProps?.channel ?? 'current',
    }
  })
}

function compareInlineLinksAxis(
  expectedSidebars: NormalizedRuntimeSidebars,
  actualSidebars: NormalizedRuntimeSidebars,
  siteAnchors?: TocSiteAnchorIndex,
): { summary: TocShadowAxisSummary; diffs: TocShadowDiff[] } {
  const diffs: TocShadowDiff[] = []

  const expectedLinks = [
    ...collectNormalizedLinks('guides', expectedSidebars.guidesSidebar),
    ...collectNormalizedLinks('guides-byoc', expectedSidebars.guidesByocSidebar),
    ...collectNormalizedLinks('releasesSidebar', expectedSidebars.releasesSidebar),
  ]
  const actualLinks = [
    ...collectNormalizedLinks('guides', actualSidebars.guidesSidebar),
    ...collectNormalizedLinks('guides-byoc', actualSidebars.guidesByocSidebar),
    ...collectNormalizedLinks('releasesSidebar', actualSidebars.releasesSidebar),
  ]

  const expMap = new Map(expectedLinks.map(entry => [entry.idKey, entry]))
  const actMap = new Map(actualLinks.map(entry => [entry.idKey, entry]))

  for (const expEntry of expectedLinks) {
    if (!actMap.has(expEntry.idKey)) {
      diffs.push(
        makeDiff(
          'inline_links',
          expEntry.manual,
          expEntry.idKey,
          'missing_in_toc',
          `Live sidebar link "${expEntry.label}" (${expEntry.href}) in ${expEntry.manual} is missing from compiled TOC`,
          { expected: { key: expEntry.key, label: expEntry.label, href: expEntry.href, anchor: expEntry.anchor } },
        ),
      )
    }
  }

  for (const actEntry of actualLinks) {
    if (!expMap.has(actEntry.idKey)) {
      diffs.push(
        makeDiff(
          'inline_links',
          actEntry.manual,
          actEntry.idKey,
          'extra_in_toc',
          `Compiled TOC emits extra sidebar link "${actEntry.label}" (${actEntry.href}) in ${actEntry.manual}`,
          { actual: { key: actEntry.key, label: actEntry.label, href: actEntry.href, anchor: actEntry.anchor } },
        ),
      )
    }
  }

  for (const expEntry of expectedLinks) {
    const actEntry = actMap.get(expEntry.idKey)
    if (!actEntry) continue

    if (expEntry.href !== actEntry.href) {
      diffs.push(
        makeDiff(
          'inline_links',
          expEntry.manual,
          `${expEntry.idKey}.href`,
          'mismatch',
          `Resolved link href mismatch for "${expEntry.label}" in ${expEntry.manual}: expected "${expEntry.href}", got "${actEntry.href}"`,
          { expected: expEntry.href, actual: actEntry.href },
        ),
      )
    }
    if (expEntry.label !== actEntry.label) {
      diffs.push(
        makeDiff(
          'inline_links',
          expEntry.manual,
          `${expEntry.idKey}.label`,
          'mismatch',
          `Link label mismatch at ${expEntry.idKey}: expected "${expEntry.label}", got "${actEntry.label}"`,
          { expected: expEntry.label, actual: actEntry.label },
        ),
      )
    }
    if (expEntry.key !== actEntry.key) {
      diffs.push(
        makeDiff(
          'inline_links',
          expEntry.manual,
          `${expEntry.idKey}.key`,
          'mismatch',
          `Link key mismatch at ${expEntry.idKey}: expected ${JSON.stringify(expEntry.key)}, got ${JSON.stringify(actEntry.key)}`,
          { expected: expEntry.key, actual: actEntry.key },
        ),
      )
    }
    if (expEntry.channel !== actEntry.channel) {
      diffs.push(
        makeDiff(
          'inline_links',
          expEntry.manual,
          `${expEntry.idKey}.channel`,
          'mismatch',
          `Link channel mismatch at ${expEntry.idKey}: expected "${expEntry.channel}", got "${actEntry.channel}"`,
          { expected: expEntry.channel, actual: actEntry.channel },
        ),
      )
    }
  }

  // Verify in-site link anchors exist when siteAnchors index is provided
  if (siteAnchors) {
    for (const actEntry of actualLinks) {
      if (!actEntry.pathPart.startsWith('/docs/') || actEntry.anchor === null) continue
      const route = normalizeRoute(actEntry.pathPart)
      const routeEntry = siteAnchors.routes.get(route)
      if (!routeEntry || routeEntry.anchors === null) continue
      let decodedAnchor = actEntry.anchor
      try {
        decodedAnchor = decodeURIComponent(actEntry.anchor)
      } catch {
        // leave raw anchor for failure check below
      }
      if (!routeEntry.anchors.has(decodedAnchor) && !routeEntry.anchors.has(actEntry.anchor)) {
        diffs.push(
          makeDiff(
            'inline_links',
            actEntry.manual,
            `${actEntry.idKey}.anchor`,
            'mismatch',
            `Compiled TOC link "${actEntry.label}" targets missing anchor "#${decodedAnchor}" on route "${route}"`,
            { expected: [...routeEntry.anchors].sort(), actual: actEntry.anchor },
          ),
        )
      }
    }
  }

  return {
    summary: {
      ok: diffs.length === 0,
      diff_count: diffs.length,
      expected_count: expectedLinks.length,
      actual_count: actualLinks.length,
    },
    diffs,
  }
}

export function inventoryOwnerToShadowOwner(owner: TocPageOwner): TocShadowSourceOwner {
  if (owner === 'dev-fallback') return 'legacy-feishu'
  return owner
}

function parseGitHubSourceLink(docLink: string | null | undefined): {
  declaredGitHubOwner?: TocShadowGitOwner
  declaredGitHubPage?: string
  malformedGitHubDocLink: boolean
  rawDocLink?: string
} {
  if (typeof docLink !== 'string') return { malformedGitHubDocLink: false }
  const trimmed = docLink.trim()
  if (!ANY_GITHUB_URL_RE.test(trimmed)) return { malformedGitHubDocLink: false }

  const match = CANONICAL_GITHUB_SOURCE_RE.exec(trimmed)
  if (!match) {
    return {
      malformedGitHubDocLink: true,
      rawDocLink: trimmed,
    }
  }

  const rootSegment = match[1]
  const declaredGitHubOwner: TocShadowGitOwner =
    rootSegment === 'shared-docs'
      ? 'shared-docs'
      : rootSegment === 'cloud-docs'
        ? 'cloud-docs'
        : 'localized-docs'

  return {
    declaredGitHubOwner,
    declaredGitHubPage: match[2],
    malformedGitHubDocLink: false,
    rawDocLink: trimmed,
  }
}

function isFeishuDocLink(docLink: string | null | undefined): boolean {
  if (typeof docLink !== 'string') return false
  return /^https?:\/\/[^/]*(?:feishu\.cn|larkoffice\.com)\//i.test(docLink.trim())
}

function extractLiveSourcePage(record: SnapshotRecordOwnerInput): string | undefined {
  if (record.source_kind === 'shared-page') return record.shared_page?.page?.trim() || undefined
  if (record.source_kind === 'cloud-page') return record.cloud_page?.page?.trim() || undefined
  if (record.source_kind === 'localized-page') return record.localized_page?.page?.trim() || undefined
  return (
    record.shared_page?.page?.trim() ||
    record.cloud_page?.page?.trim() ||
    record.localized_page?.page?.trim() ||
    undefined
  )
}

/**
 * Pure classification of a live snapshot record into its effective source owner,
 * canonical GitHub URL metadata, exact bound source page ID, and Phase 2 pre-cutover state.
 */
export function classifySnapshotRecordOwner(record: SnapshotRecordOwnerInput): ClassifiedSnapshotOwner {
  const parsedGitHub = parseGitHubSourceLink(record.doc_link)
  const liveSourcePage = extractLiveSourcePage(record)
  const baseExtras = {
    ...(liveSourcePage ? { liveSourcePage } : {}),
    ...(parsedGitHub.declaredGitHubOwner ? { declaredGitHubOwner: parsedGitHub.declaredGitHubOwner } : {}),
    ...(parsedGitHub.declaredGitHubPage ? { declaredGitHubPage: parsedGitHub.declaredGitHubPage } : {}),
    ...(parsedGitHub.malformedGitHubDocLink ? { malformedGitHubDocLink: true } : {}),
    ...(parsedGitHub.rawDocLink ? { rawDocLink: parsedGitHub.rawDocLink } : {}),
  }

  if (record.source_kind === 'shared-page') {
    return { owner: 'shared-docs', pendingFeishuCutover: false, ...baseExtras }
  }
  if (record.source_kind === 'cloud-page') {
    return { owner: 'cloud-docs', pendingFeishuCutover: false, ...baseExtras }
  }
  if (record.source_kind === 'localized-page') {
    return { owner: 'localized-docs', pendingFeishuCutover: false, ...baseExtras }
  }
  return {
    owner: 'legacy-feishu',
    pendingFeishuCutover:
      !parsedGitHub.declaredGitHubOwner &&
      !parsedGitHub.malformedGitHubDocLink &&
      isFeishuDocLink(record.doc_link),
    ...baseExtras,
  }
}

function normalizeRecordChannel(channel: string | undefined): TocChannel {
  const lower = channel?.trim().toLowerCase()
  if (lower === 'next') return 'next'
  if (lower === 'retire-in-next') return 'retire-in-next'
  return 'current'
}

function channelsOverlap(a: TocChannel, b: TocChannel): boolean {
  if (a === 'current' || b === 'current') return true
  return a === b
}

function classifiedSignature(info: ClassifiedSnapshotOwner): string {
  return JSON.stringify({
    owner: info.owner,
    liveSourcePage: info.liveSourcePage ?? null,
    declaredGitHubOwner: info.declaredGitHubOwner ?? null,
    declaredGitHubPage: info.declaredGitHubPage ?? null,
    malformedGitHubDocLink: info.malformedGitHubDocLink ?? false,
  })
}

/**
 * Group effective (and optional candidate) snapshot records by normalized slug
 * without silent first-record-wins drops. Detects overlapping-channel conflicts
 * and propagates candidate GitHub links to catch first-activation fallbacks.
 */
export function buildLiveSourceBindingsFromSnapshots(
  effectiveRecords: readonly SnapshotRecordOwnerInput[],
  candidateRecords?: readonly SnapshotRecordOwnerInput[],
): LiveSourceBinding[] {
  const effectiveByPage = new Map<
    string,
    Array<{ channel: TocChannel; classified: ClassifiedSnapshotOwner }>
  >()
  for (const record of effectiveRecords) {
    if (record.placement_type && record.placement_type !== 'canonical') continue
    const pageId = normalizeSnapshotSlug(record.slug)
    if (!pageId) continue
    const entry = {
      channel: normalizeRecordChannel(record.release_channel),
      classified: classifySnapshotRecordOwner(record),
    }
    const bucket = effectiveByPage.get(pageId)
    if (bucket) bucket.push(entry)
    else effectiveByPage.set(pageId, [entry])
  }

  const candidateByPage = new Map<string, ClassifiedSnapshotOwner[]>()
  for (const record of candidateRecords ?? []) {
    if (record.placement_type && record.placement_type !== 'canonical') continue
    const pageId = normalizeSnapshotSlug(record.slug)
    if (!pageId) continue
    const classified = classifySnapshotRecordOwner(record)
    const bucket = candidateByPage.get(pageId)
    if (bucket) bucket.push(classified)
    else candidateByPage.set(pageId, [classified])
  }

  const bindings: LiveSourceBinding[] = []
  const sortedPageIds = [...effectiveByPage.keys()].sort((a, b) => a.localeCompare(b, 'en'))

  for (const pageId of sortedPageIds) {
    const entries = effectiveByPage.get(pageId)!
    let duplicateConflict: string | undefined

    if (entries.length > 1) {
      for (let i = 0; i < entries.length && !duplicateConflict; i += 1) {
        for (let j = i + 1; j < entries.length; j += 1) {
          const left = entries[i]
          const right = entries[j]
          if (
            channelsOverlap(left.channel, right.channel) &&
            classifiedSignature(left.classified) !== classifiedSignature(right.classified)
          ) {
            duplicateConflict = `Conflicting overlapping-channel snapshot records for page "${pageId}": (${left.channel}: owner=${left.classified.owner}, sourcePage=${left.classified.liveSourcePage ?? 'none'}) vs (${right.channel}: owner=${right.classified.owner}, sourcePage=${right.classified.liveSourcePage ?? 'none'})`
            break
          }
        }
      }
    }

    // Deterministic primary selection: for a valid disjoint `retire-in-next` + `next`
    // pair, prefer the `next` record (or a non-legacy Git record); otherwise entries[0].
    const primary =
      entries.find(e => e.channel === 'next') ??
      entries.find(e => e.classified.owner !== 'legacy-feishu') ??
      entries[0]

    // Preserve any malformed GitHub URL or mismatched page ID from any record in the group
    const malformedEntry = entries.find(e => e.classified.malformedGitHubDocLink)?.classified
    const wrongUrlPageEntry = entries.find(
      e => e.classified.declaredGitHubPage && e.classified.declaredGitHubPage !== pageId,
    )?.classified
    const wrongSourcePageEntry = entries.find(
      e => e.classified.liveSourcePage && e.classified.liveSourcePage !== pageId,
    )?.classified

    const binding: LiveSourceBinding = {
      pageId,
      owner: primary.classified.owner,
      pendingFeishuCutover: primary.classified.pendingFeishuCutover,
      ...(wrongSourcePageEntry?.liveSourcePage
        ? { liveSourcePage: wrongSourcePageEntry.liveSourcePage }
        : primary.classified.liveSourcePage
          ? { liveSourcePage: primary.classified.liveSourcePage }
          : {}),
      ...(primary.classified.declaredGitHubOwner
        ? { declaredGitHubOwner: primary.classified.declaredGitHubOwner }
        : {}),
      ...(wrongUrlPageEntry?.declaredGitHubPage
        ? { declaredGitHubPage: wrongUrlPageEntry.declaredGitHubPage }
        : primary.classified.declaredGitHubPage
          ? { declaredGitHubPage: primary.classified.declaredGitHubPage }
          : {}),
      ...(malformedEntry
        ? { malformedGitHubDocLink: true, rawDocLink: malformedEntry.rawDocLink }
        : primary.classified.rawDocLink
          ? { rawDocLink: primary.classified.rawDocLink }
          : {}),
      ...(duplicateConflict ? { duplicateConflict } : {}),
    }

    // Attach candidate snapshot GitHub metadata if present
    const candEntries = candidateByPage.get(pageId)
    if (candEntries && candEntries.length > 0) {
      const candMalformed = candEntries.find(c => c.malformedGitHubDocLink)
      const candGitHub =
        candEntries.find(c => c.declaredGitHubOwner && c.declaredGitHubPage !== pageId) ??
        candEntries.find(c => c.declaredGitHubOwner)
      if (candMalformed) {
        binding.candidateMalformedGitHubDocLink = true
        if (candMalformed.rawDocLink) binding.candidateRawDocLink = candMalformed.rawDocLink
      }
      if (candGitHub?.declaredGitHubOwner) {
        binding.candidateGitHubOwner = candGitHub.declaredGitHubOwner
        if (candGitHub.declaredGitHubPage) binding.candidateGitHubPage = candGitHub.declaredGitHubPage
        if (candGitHub.rawDocLink && !binding.candidateRawDocLink) {
          binding.candidateRawDocLink = candGitHub.rawDocLink
        }
      }
    }

    bindings.push(binding)
  }

  return bindings
}

function isValidOwnerForSite(site: TocSite, owner: TocShadowSourceOwner): boolean {
  if (owner === 'legacy-feishu') return true
  if (site === 'en') return owner === 'shared-docs' || owner === 'cloud-docs'
  return owner === 'localized-docs'
}

function compareSourceBindingsAxis(
  site: TocSite,
  expectedSidebars: NormalizedRuntimeSidebars,
  compiled: TocCompileResult,
  inventory: TocPageInventory,
  liveSourceBindings: readonly LiveSourceBinding[] | undefined,
  devContentDocs: readonly DevContentDocMeta[] | undefined,
): { summary: TocShadowAxisSummary; diffs: TocShadowDiff[] } {
  const diffs: TocShadowDiff[] = []
  let stagedPreCutoverCount = 0

  // Build actual TOC page -> owner map for all non-hidden compiled bindings
  const actualPages = new Set<string>()
  for (const binding of compiled.pageBindings) {
    if (!binding.hidden) actualPages.add(binding.pageId)
  }

  // Build live published pages from live normalized sidebars + explicit liveSourceBindings
  const liveByPage = new Map<string, LiveSourceBinding>()
  for (const binding of liveSourceBindings ?? []) {
    const normalizedId = normalizeSnapshotSlug(binding.pageId) ?? binding.pageId
    liveByPage.set(normalizedId, { ...binding, pageId: normalizedId })
  }

  const guidesSlugMap = buildDocIdToSlugMap('guides', devContentDocs)
  const byocSlugMap = buildDocIdToSlugMap('guides-byoc', devContentDocs)

  const liveSidebarPageIds = new Set<string>()
  for (const docId of [
    ...collectSidebarDocIds(expectedSidebars.guidesSidebar),
    ...collectSidebarDocIds(expectedSidebars.releasesSidebar),
  ]) {
    const pageId = guidesSlugMap.get(docId) ?? pageIdFromDocId(docId)
    liveSidebarPageIds.add(pageId)
    if (!liveByPage.has(pageId)) {
      liveByPage.set(pageId, { pageId, owner: 'legacy-feishu', pendingFeishuCutover: false })
    }
  }
  for (const docId of collectSidebarDocIds(expectedSidebars.guidesByocSidebar)) {
    const pageId = byocSlugMap.get(docId) ?? pageIdFromDocId(docId)
    liveSidebarPageIds.add(pageId)
    if (!liveByPage.has(pageId)) {
      liveByPage.set(pageId, { pageId, owner: 'legacy-feishu', pendingFeishuCutover: false })
    }
  }

  // Restrict live comparison to effective published pages (plus any explicitly supplied live bindings when sidebars are empty)
  const effectiveLivePageIds =
    liveSidebarPageIds.size > 0 ? liveSidebarPageIds : new Set<string>(liveByPage.keys())

  const allPageIds = [...new Set([...effectiveLivePageIds, ...actualPages])].sort((a, b) =>
    a.localeCompare(b, 'en'),
  )

  for (const pageId of allPageIds) {
    const inLive = effectiveLivePageIds.has(pageId)
    const inToc = actualPages.has(pageId)
    const liveBinding = liveByPage.get(pageId)
    const pageMeta = inventory.pages.get(pageId)

    if (inLive && !inToc) {
      diffs.push(
        makeDiff(
          'source_bindings',
          site,
          `page:${pageId}`,
          'missing_in_toc',
          `Live page "${pageId}" (owner "${liveBinding?.owner ?? 'legacy-feishu'}") is missing from compiled TOC bindings`,
          { expected: liveBinding?.owner ?? 'legacy-feishu' },
        ),
      )
      continue
    }

    if (!inLive && inToc) {
      diffs.push(
        makeDiff(
          'source_bindings',
          site,
          `page:${pageId}`,
          'extra_in_toc',
          `Compiled TOC binds extra page "${pageId}" absent from live published pages`,
          { actual: pageMeta ? inventoryOwnerToShadowOwner(pageMeta.owner) : null },
        ),
      )
      continue
    }

    if (liveBinding?.duplicateConflict) {
      diffs.push(
        makeDiff(
          'source_bindings',
          site,
          `page:${pageId}`,
          'mismatch',
          liveBinding.duplicateConflict,
          { expected: liveBinding.owner, actual: liveBinding.duplicateConflict },
        ),
      )
      continue
    }

    if (!pageMeta) {
      diffs.push(
        makeDiff(
          'source_bindings',
          site,
          `page:${pageId}`,
          'mismatch',
          `Page "${pageId}" is mounted in TOC but missing from ${site} page inventory`,
          { expected: liveBinding?.owner ?? 'legacy-feishu', actual: null },
        ),
      )
      continue
    }

    if (pageMeta.ambiguousOwners && pageMeta.ambiguousOwners.length > 1) {
      diffs.push(
        makeDiff(
          'source_bindings',
          site,
          `page:${pageId}`,
          'mismatch',
          `Page "${pageId}" has ambiguous Git source owners (${pageMeta.ambiguousOwners.join(', ')})`,
          { expected: liveBinding?.owner ?? 'legacy-feishu', actual: pageMeta.ambiguousOwners },
        ),
      )
      continue
    }

    const tocOwner = inventoryOwnerToShadowOwner(pageMeta.owner)
    if (!isValidOwnerForSite(site, tocOwner)) {
      diffs.push(
        makeDiff(
          'source_bindings',
          site,
          `page:${pageId}`,
          'mismatch',
          `Page "${pageId}" resolved invalid source owner "${tocOwner}" for site "${site}"`,
          { expected: liveBinding?.owner ?? 'legacy-feishu', actual: tocOwner },
        ),
      )
      continue
    }

    if (liveBinding?.malformedGitHubDocLink) {
      diffs.push(
        makeDiff(
          'source_bindings',
          site,
          `page:${pageId}`,
          'mismatch',
          `Live record for "${pageId}" has a non-canonical or malformed GitHub doc_link: ${liveBinding.rawDocLink ?? '(empty)'}`,
          { expected: `tree/master/.../guides/pages/${pageId}`, actual: liveBinding.rawDocLink ?? null },
        ),
      )
      continue
    }

    if (liveBinding?.declaredGitHubOwner && liveBinding.owner !== liveBinding.declaredGitHubOwner) {
      diffs.push(
        makeDiff(
          'source_bindings',
          site,
          `page:${pageId}`,
          'mismatch',
          `Live record for "${pageId}" points to GitHub "${liveBinding.declaredGitHubOwner}" but bound as "${liveBinding.owner}"`,
          { expected: liveBinding.declaredGitHubOwner, actual: liveBinding.owner },
        ),
      )
      continue
    }

    if (liveBinding?.declaredGitHubPage && liveBinding.declaredGitHubPage !== pageId) {
      diffs.push(
        makeDiff(
          'source_bindings',
          site,
          `page:${pageId}`,
          'mismatch',
          `Live GitHub doc_link for "${pageId}" points to different source page "${liveBinding.declaredGitHubPage}"`,
          { expected: pageId, actual: liveBinding.declaredGitHubPage },
        ),
      )
      continue
    }

    if (liveBinding?.liveSourcePage && liveBinding.liveSourcePage !== pageId) {
      diffs.push(
        makeDiff(
          'source_bindings',
          site,
          `page:${pageId}`,
          'mismatch',
          `Live snapshot metadata for "${pageId}" binds to different source page "${liveBinding.liveSourcePage}"`,
          { expected: pageId, actual: liveBinding.liveSourcePage },
        ),
      )
      continue
    }

    if (liveBinding?.candidateMalformedGitHubDocLink) {
      diffs.push(
        makeDiff(
          'source_bindings',
          site,
          `page:${pageId}`,
          'mismatch',
          `Live candidate snapshot record for "${pageId}" has a non-canonical or malformed GitHub doc_link: ${liveBinding.candidateRawDocLink ?? '(empty)'}`,
          { expected: `tree/master/.../guides/pages/${pageId}`, actual: liveBinding.candidateRawDocLink ?? null },
        ),
      )
      continue
    }

    if (liveBinding?.candidateGitHubPage && liveBinding.candidateGitHubPage !== pageId) {
      diffs.push(
        makeDiff(
          'source_bindings',
          site,
          `page:${pageId}`,
          'mismatch',
          `Live candidate GitHub doc_link for "${pageId}" points to different source page "${liveBinding.candidateGitHubPage}"`,
          { expected: pageId, actual: liveBinding.candidateGitHubPage },
        ),
      )
      continue
    }

    const liveOwner = liveBinding?.owner ?? 'legacy-feishu'
    if (liveOwner === 'legacy-feishu' && liveBinding?.candidateGitHubOwner) {
      diffs.push(
        makeDiff(
          'source_bindings',
          site,
          `page:${pageId}`,
          'mismatch',
          `Candidate snapshot declared GitHub "${liveBinding.candidateGitHubOwner}" for page "${pageId}", but effective snapshot fell back to "legacy-feishu"`,
          { expected: liveBinding.candidateGitHubOwner, actual: liveOwner },
        ),
      )
      continue
    }

    if (liveOwner !== tocOwner) {
      if (
        liveOwner === 'legacy-feishu' &&
        liveBinding?.pendingFeishuCutover === true &&
        tocOwner !== 'legacy-feishu'
      ) {
        stagedPreCutoverCount += 1
        continue
      }
      diffs.push(
        makeDiff(
          'source_bindings',
          site,
          `page:${pageId}`,
          'mismatch',
          `Source owner mismatch for page "${pageId}": live consumed "${liveOwner}", TOC resolved "${tocOwner}"`,
          { expected: liveOwner, actual: tocOwner },
        ),
      )
    }
  }

  return {
    summary: {
      ok: diffs.length === 0,
      diff_count: diffs.length,
      expected_count: effectiveLivePageIds.size,
      actual_count: actualPages.size,
      ...(stagedPreCutoverCount > 0 ? { staged_pre_cutover_count: stagedPreCutoverCount } : {}),
    },
    diffs,
  }
}

function compareJaSidebarLabelsAxis(
  site: TocSite,
  expectedSidebars: NormalizedRuntimeSidebars,
  actualSidebars: NormalizedRuntimeSidebars,
  jaLabels: Readonly<Record<string, string>> | undefined,
): { summary: TocShadowAxisSummary; diffs: TocShadowDiff[] } {
  if (site !== 'en' || jaLabels === undefined) {
    return {
      summary: {
        ok: true,
        diff_count: 0,
        expected_count: 0,
        actual_count: 0,
        skipped: true,
      },
      diffs: [],
    }
  }

  const diffs: TocShadowDiff[] = []
  const expectedCoverage = checkJaSidebarLabelCoverage(expectedSidebars, jaLabels)
  const actualCoverage = checkJaSidebarLabelCoverage(actualSidebars, jaLabels)

  const plugins = ['guides', 'guides-byoc'] as const
  let expectedEntryCount = 0
  let actualEntryCount = 0

  for (const plugin of plugins) {
    const scope = `ja:${plugin}`
    const expEntries = expectedCoverage.entriesByPlugin[plugin]
    const actEntries = actualCoverage.entriesByPlugin[plugin]
    const expKeys = Object.keys(expEntries)
    const actKeys = Object.keys(actEntries)
    expectedEntryCount += expKeys.length
    actualEntryCount += actKeys.length

    const allKeys = [...new Set([...expKeys, ...actKeys])].sort()
    for (const key of allKeys) {
      const expVal = expEntries[key]
      const actVal = actEntries[key]
      if (expVal !== undefined && actVal === undefined) {
        diffs.push(
          makeDiff(
            'ja_sidebar_labels',
            scope,
            key,
            'missing_in_toc',
            `Japanese sidebar translation entry "${key}" in ${plugin} is missing from compiled TOC output`,
            { expected: expVal },
          ),
        )
      } else if (expVal === undefined && actVal !== undefined) {
        diffs.push(
          makeDiff(
            'ja_sidebar_labels',
            scope,
            key,
            'extra_in_toc',
            `Compiled TOC emits extra Japanese sidebar translation entry "${key}" in ${plugin}`,
            { actual: actVal },
          ),
        )
      } else if (
        expVal !== undefined &&
        actVal !== undefined &&
        (expVal.message !== actVal.message || expVal.description !== actVal.description)
      ) {
        diffs.push(
          makeDiff(
            'ja_sidebar_labels',
            scope,
            key,
            'mismatch',
            `Japanese sidebar translation entry "${key}" in ${plugin} differs between live and compiled TOC`,
            { expected: expVal, actual: actVal },
          ),
        )
      }
    }
  }

  // Also ensure compiled TOC does not introduce or drop untranslated label gaps vs live
  const gapKey = (gap: { pluginLabel: string; sidebarName: string; type: string; key: string }): string =>
    `${gap.pluginLabel}:sidebar.${gap.sidebarName}.${gap.type}.${gap.key}`
  const expGaps = new Map(expectedCoverage.missing.map(gap => [gapKey(gap), gap]))
  const actGaps = new Map(actualCoverage.missing.map(gap => [gapKey(gap), gap]))
  const allGapKeys = [...new Set([...expGaps.keys(), ...actGaps.keys()])].sort()
  for (const key of allGapKeys) {
    const expGap = expGaps.get(key)
    const actGap = actGaps.get(key)
    if (expGap && !actGap) {
      diffs.push(
        makeDiff(
          'ja_sidebar_labels',
          `ja:${expGap.pluginLabel}`,
          `missing-key:${key}`,
          'missing_in_toc',
          `Untranslated sidebar key "${expGap.key}" present in live ${expGap.pluginLabel} is absent from compiled TOC`,
          { expected: expGap },
        ),
      )
    } else if (!expGap && actGap) {
      diffs.push(
        makeDiff(
          'ja_sidebar_labels',
          `ja:${actGap.pluginLabel}`,
          `missing-key:${key}`,
          'extra_in_toc',
          `Compiled TOC introduces untranslated ja-JP sidebar key "${actGap.key}" (English: "${actGap.englishLabel}") in ${actGap.pluginLabel}`,
          { actual: actGap },
        ),
      )
    }
  }

  return {
    summary: {
      ok: diffs.length === 0,
      diff_count: diffs.length,
      expected_count: expectedEntryCount,
      actual_count: actualEntryCount,
    },
    diffs,
  }
}

/**
 * Pure 6-axis Shadow Mode comparator comparing compiled Git `toc/` outputs
 * against the live Feishu/dev assembled Guides artifacts.
 */
export function compareTocShadow(input: ShadowCompareInput): TocShadowCompareReport {
  const compiled = input.compiled ?? compileToc({ tree: input.tree, inventory: input.inventory })
  const expectedSidebars = deriveLiveRuntimeSidebars(input.site, input.devSidebars)
  const actualSidebars: NormalizedRuntimeSidebars = {
    guidesSidebar: normalizeSidebarTree(compiled.guidesSidebar),
    guidesByocSidebar: normalizeSidebarTree(compiled.guidesByocSidebar),
    releasesSidebar: normalizeSidebarTree(compiled.releasesSidebar),
  }

  const sidebarsAxis = compareSidebarsAxis(expectedSidebars, actualSidebars)
  const publishSetsAxis = comparePublishSetsAxis(
    expectedSidebars,
    actualSidebars,
    compiled,
    input.devContentDocs,
  )
  const channelRoutesAxis = compareChannelRoutesAxis(
    expectedSidebars,
    compiled,
    input.devContentDocs,
    input.liveChannelRoutes,
  )
  const inlineLinksAxis = compareInlineLinksAxis(expectedSidebars, actualSidebars, input.siteAnchors)
  const sourceBindingsAxis = compareSourceBindingsAxis(
    input.site,
    expectedSidebars,
    compiled,
    input.inventory,
    input.liveSourceBindings,
    input.devContentDocs,
  )
  const jaSidebarLabelsAxis = compareJaSidebarLabelsAxis(
    input.site,
    expectedSidebars,
    actualSidebars,
    input.jaLabels,
  )

  const allDiffs: TocShadowDiff[] = [
    ...sidebarsAxis.diffs,
    ...publishSetsAxis.diffs,
    ...channelRoutesAxis.diffs,
    ...inlineLinksAxis.diffs,
    ...sourceBindingsAxis.diffs,
    ...jaSidebarLabelsAxis.diffs,
  ]

  return {
    schema_version: 1,
    site: input.site,
    master_sha: input.masterSha ?? null,
    dev_baseline_sha: input.devBaselineSha ?? null,
    ok: allDiffs.length === 0,
    total_diffs: allDiffs.length,
    diagnostic_code: allDiffs.length > 0 ? TOC_SHADOW_DIFF_CODE : null,
    axes: {
      sidebars: sidebarsAxis.summary,
      publish_sets: publishSetsAxis.summary,
      channel_routes: channelRoutesAxis.summary,
      inline_links: inlineLinksAxis.summary,
      source_bindings: sourceBindingsAxis.summary,
      ja_sidebar_labels: jaSidebarLabelsAxis.summary,
    },
    diffs: allDiffs,
  }
}

function escapeMarkdownCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}

/**
 * Pure Markdown summary formatter suitable for `$GITHUB_STEP_SUMMARY`.
 */
export function formatShadowCompareSummary(
  report: TocShadowCompareReport,
  options: { maxDiffs?: number } = {},
): string {
  const maxDiffs = options.maxDiffs ?? 50
  const lines: string[] = []
  const statusLabel = report.ok ? 'PASS (0 diffs)' : `DRIFT (${report.total_diffs} diff(s) — ${TOC_SHADOW_DIFF_CODE})`

  lines.push(`### TOC Shadow Mode Comparison (\`${report.site}\`)`)
  lines.push('')
  lines.push(`- **Status**: ${statusLabel}`)
  if (report.master_sha) lines.push(`- **Master SHA**: \`${report.master_sha}\``)
  if (report.dev_baseline_sha) lines.push(`- **Dev Baseline SHA**: \`${report.dev_baseline_sha}\``)
  lines.push(`- **Total Diffs**: ${report.total_diffs}`)
  lines.push('')
  lines.push('| Axis | Status | Expected | Actual | Diffs | Notes |')
  lines.push('|---|---|---:|---:|---:|---|')

  for (const axisName of TOC_SHADOW_AXES) {
    const axis = report.axes[axisName]
    const axisStatus = axis.skipped ? 'SKIPPED' : axis.ok ? 'PASS' : 'DIFF'
    const notes: string[] = []
    if (axis.skipped) notes.push('not applicable')
    if (axis.staged_pre_cutover_count) {
      notes.push(`${axis.staged_pre_cutover_count} staged pre-cutover`)
    }
    lines.push(
      `| \`${axisName}\` | ${axisStatus} | ${axis.expected_count} | ${axis.actual_count} | ${axis.diff_count} | ${notes.join('; ')} |`,
    )
  }

  if (report.diffs.length > 0) {
    lines.push('')
    lines.push(`#### Diagnostics (\`${TOC_SHADOW_DIFF_CODE}\`)`)
    lines.push('')
    const shown = report.diffs.slice(0, maxDiffs)
    for (const diff of shown) {
      lines.push(
        `- \`[${diff.axis}/${diff.scope}]\` (${diff.kind}) \`${escapeMarkdownCell(diff.path)}\`: ${escapeMarkdownCell(diff.message)}`,
      )
    }
    if (report.diffs.length > shown.length) {
      lines.push(`- ... and ${report.diffs.length - shown.length} additional diff(s) (see JSON artifact)`)
    }
  }

  lines.push('')
  return `${lines.join('\n')}`
}

export function formatMultiSiteShadowCompareSummary(
  reports: readonly TocShadowCompareReport[],
  options: { maxDiffs?: number } = {},
): string {
  return reports.map(report => formatShadowCompareSummary(report, options)).join('\n')
}
