import {
  deriveGroupKey,
  deriveSectionKey,
  intersectTargets,
  keyToCategoryPath,
  resolveEffectiveNodeTargets,
} from './compile.ts'
import type {
  TocChannel,
  TocCompileResult,
  TocCompiledPageBinding,
  TocExpectedChannelRoutes,
  TocManual,
  TocNode,
  TocPageInventory,
  TocPageOwner,
  TocPagePublishEntry,
  TocSite,
  TocTarget,
  TocTreeDocument,
} from './types.ts'
import { targetToManual } from './types.ts'

export type GuidesTocSource = 'feishu' | 'git'
export type GuidesControlPlaneSource = 'git-toc' | 'feishu-snapshot'

export interface TocControlPlaneIdFactory {
  recordId(site: TocSite, key: string): string
  tableId(site: TocSite, sectionFile: string): string
  digest(text: string): string
}

export interface TocControlPlaneSection {
  readonly file: string
  readonly group: string
  readonly tableId: string
  readonly tableName: string
  readonly key: string
  readonly isExtraSidebar: boolean
}

export interface TocControlPlanePage {
  readonly pageId: string
  readonly recordId: string
  readonly owner: TocPageOwner
  readonly site: TocSite
  readonly sectionFile: string
  readonly tableId: string
  readonly tableName: string
  readonly parentKey: string | null
  readonly order: number
  readonly label: string
  readonly title: string
  readonly slug: string
  readonly channel: TocChannel
  readonly rawChannel: TocChannel
  readonly navOnly: boolean
  readonly hidden: boolean
  readonly isCategoryIndex: boolean
  readonly targets: readonly TocTarget[]
  readonly publishTargets: readonly ('zilliz.saas' | 'zilliz.paas')[]
  readonly manuals: readonly TocManual[]
  readonly publish: readonly TocPagePublishEntry[]
  readonly pageUrl: string
  readonly docLink: string
  readonly outputPaths: readonly string[]
  readonly docIdsByManual: Readonly<Partial<Record<TocManual, string>>>
  readonly key: string
}

export interface TocGuidesControlPlaneView {
  readonly site: TocSite
  readonly controlPlaneSource: 'git-toc'
  readonly compiled: TocCompileResult
  readonly sections: readonly TocControlPlaneSection[]
  readonly pages: readonly TocControlPlanePage[]
  readonly pagesById: ReadonlyMap<string, TocControlPlanePage>
  readonly unmigratedPages: readonly TocControlPlanePage[]
  readonly expectedChannelRoutes: TocExpectedChannelRoutes
}

export interface TocGuidesRecordProjection {
  readonly record_id: string
  readonly slug: string
  readonly placement_type: 'canonical'
  readonly release_channel: 'CURRENT' | 'NEXT' | 'RETIRE-IN-NEXT'
  readonly publish_targets: readonly string[]
  readonly output_paths: Readonly<Record<string, string>>
}

export interface TocActiveSharedPageEntry {
  readonly page: string
  readonly record: string
  readonly feishu_token: string | null
  readonly feishu_aliases?: readonly string[]
  readonly anchors: Readonly<Record<string, string>>
  readonly activated_in: string
}

export interface TocActiveSharedState {
  readonly schema_version: 1
  readonly pages: readonly TocActiveSharedPageEntry[]
}

export interface TocRawBaseRecord {
  readonly record_id: string
  readonly base_table_id: string
  readonly base_table_name: string
  readonly base_record_index: number
  readonly base_placement_type: 'canonical'
  readonly page_url: string
  readonly fields: Readonly<{
    'Placement Type': 'canonical'
    Labels: string
    Slug: string
    Progress: 'Published'
    Targets: readonly string[]
    'Release Channel': 'CURRENT' | 'NEXT' | 'RETIRE-IN-NEXT'
    'Page URL': string
    Order: number
    Parent: readonly string[]
    Docs: Readonly<{ link: string; text: string }>
  }>
}

export interface TocCompatibilitySnapshotOptions {
  readonly tocTreeSha256: string
  readonly generatedAt: string
  readonly sourceDir: string
  readonly baseAppToken: string
  readonly buildEnv?: string
  readonly targetsBuilt?: readonly string[]
  readonly sourceBranch?: string | null
  readonly publishUrl?: string | null
  readonly linkCheckRemote?: string
  readonly retiredSharedPages?: readonly string[]
  readonly idFactory: Pick<TocControlPlaneIdFactory, 'digest'>
}

export interface TocCompatibilitySnapshotRecord {
  readonly record_id: string
  readonly table_id: string
  readonly table_name: string
  readonly placement_type: 'canonical'
  readonly title: string
  readonly slug: string
  readonly doc_token: null
  readonly doc_link: string
  readonly source_file: null
  readonly source_hash: null
  readonly node_metadata: null
  readonly node_token: null
  readonly origin_node_token: null
  readonly obj_token: null
  readonly obj_type: null
  readonly labels: string
  readonly parent_record_ids: readonly string[]
  readonly order: number
  readonly publish_targets: readonly string[]
  readonly publish_status: 'Published'
  readonly release_channel: TocChannel
  readonly outgoing_tokens: readonly string[]
  readonly output_paths: readonly string[]
  readonly page_url?: string
  readonly source_kind: 'shared-page' | 'cloud-page' | 'localized-page'
  readonly shared_page?: Readonly<{ group: 'guides'; page: string }>
  readonly cloud_page?: Readonly<{
    group: 'guides'
    page: string
    page_url: string
    record: string
    channel: TocChannel
    publish: readonly TocPagePublishEntry[]
  }>
  readonly localized_page?: Readonly<{
    locale: 'zh-CN'
    group: 'guides'
    page: string
    page_url: string
    record: string
    inputs_sha256: string
    publish?: readonly TocPagePublishEntry[]
  }>
}

export interface TocCompatibilityNavigationRecord {
  readonly record_id: string
  readonly table_id: string
  readonly table_name: string
  readonly placement_type: 'canonical'
  readonly parent_record_ids: readonly string[]
  readonly order: number
  readonly title: string
  readonly labels: string
  readonly slug: string
  readonly targets: readonly string[]
  readonly progress: 'Published'
  readonly doc_token: null
  readonly doc_link: string
  readonly ref_target: null
  readonly ref_target_token: null
  readonly ref_target_anchor: null
  readonly source_kind: 'shared-page' | 'cloud-page' | 'localized-page'
  readonly page_url?: string
  readonly shared_page?: Readonly<{ group: 'guides'; page: string }>
  readonly cloud_page?: Readonly<{
    group: 'guides'
    page: string
    page_url: string
    record: string
    channel: TocChannel
    publish: readonly TocPagePublishEntry[]
  }>
  readonly localized_page?: Readonly<{
    locale: 'zh-CN'
    group: 'guides'
    page: string
    page_url: string
    record: string
    inputs_sha256: string
    publish?: readonly TocPagePublishEntry[]
  }>
}

export interface TocCompatibilitySnapshot {
  readonly schema_version: 3
  readonly manual: 'guides'
  readonly control_plane_source: 'git-toc'
  readonly toc_tree_sha256: string
  readonly targets_built: readonly string[]
  readonly build_env: string
  readonly source_branch: string | null
  readonly publish_url: string | null
  readonly link_check_remote: string
  readonly generated_at: string
  readonly source_dir: string
  readonly base_app_token: string
  readonly records: readonly TocCompatibilitySnapshotRecord[]
  readonly navigation_records: readonly TocCompatibilityNavigationRecord[]
  readonly table_digests: Readonly<Record<string, string>>
  readonly retired_shared_pages?: readonly string[]
}

export interface TocIncrementalFetchPlan {
  readonly mode: 'incremental'
  readonly control_plane_source: 'git-toc'
  readonly toc_tree_sha256: string
  readonly generated_at: string
  readonly changed_tokens: readonly string[]
  readonly added_tokens: readonly string[]
  readonly removed_tokens: readonly string[]
  readonly changed_records: readonly unknown[]
  readonly removed_records: readonly unknown[]
  readonly expanded_tokens: readonly string[]
  readonly affected_tables: readonly string[]
  readonly table_records: Readonly<Record<string, readonly unknown[]>>
}

export interface TocVirtualSourceStub {
  readonly fileName: string
  readonly payload: Readonly<Record<string, unknown>>
}

export interface BuildTocControlPlaneViewInput {
  readonly tree: TocTreeDocument
  readonly inventory: TocPageInventory
  readonly compiled: TocCompileResult
  readonly idFactory: TocControlPlaneIdFactory
  readonly recordIdOverrides?: ReadonlyMap<string, string>
  readonly pageUrlOverrides?: ReadonlyMap<string, string>
}

interface PlacementOrderInfo {
  readonly parentKey: string | null
  readonly order: number
  readonly sectionFile: string
}

function compareCodePoints(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0
}

function normalizePageUrl(value: string): string {
  return value.trim().replace(/^\/+/, '').replace(/\/+$/, '').replace(/\.mdx?$/i, '')
}

function targetToPublishTarget(target: TocTarget): 'zilliz.saas' | 'zilliz.paas' {
  return target === 'paas' ? 'zilliz.paas' : 'zilliz.saas'
}

export function canonicalDocLinkForOwner(
  site: TocSite,
  owner: TocPageOwner,
  pageId: string,
): string {
  if (owner === 'shared-docs') {
    return `https://github.com/zilliztech/zdoc/tree/master/shared-docs/guides/pages/${pageId}`
  }
  if (owner === 'cloud-docs') {
    return `https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/${pageId}`
  }
  if (owner === 'localized-docs') {
    return `https://github.com/zilliztech/zdoc/tree/master/localized-docs/${site}/guides/pages/${pageId}`
  }
  return ''
}

function resolveReleasesTableName(tree: TocTreeDocument): string {
  const releasesMeta = tree.index.extra_sidebars?.releasesSidebar
  const releasesKey = releasesMeta?.key ?? 'category:tutorials/get-started/release-notes'
  const categoryPath = keyToCategoryPath(releasesKey)
  const segments = categoryPath.split('/').filter(Boolean)
  if (segments.length >= 2) {
    const topSectionKey = `category:${segments[0]}/${segments[1]}`
    const matched = tree.index.sections.find(section => deriveSectionKey(section) === topSectionKey)
    if (matched) return matched.group
  }
  return tree.index.sections[0]?.group ?? (tree.site === 'zh-CN' ? '从这里开始' : 'Get Started')
}

function collectPlacementOrders(
  tree: TocTreeDocument,
  inventory: TocPageInventory,
): Map<string, PlacementOrderInfo> {
  const placements = new Map<string, PlacementOrderInfo>()

  const recordPlacement = (pageId: string, info: PlacementOrderInfo): void => {
    if (!placements.has(pageId)) {
      placements.set(pageId, info)
    }
  }

  const walkNodes = (
    nodes: readonly TocNode[],
    parentKey: string,
    parentPath: string,
    parentExplicitTargets: readonly TocTarget[] | undefined,
    sectionFile: string,
  ): void => {
    let siblingIndex = 0
    for (const node of nodes) {
      if (node.kind === 'page') {
        if (node.status === 'hidden') continue
        const pageMeta = inventory.pages.get(node.page)
        const targets = resolveEffectiveNodeTargets(parentExplicitTargets, node.targets, pageMeta)
        if (targets.length === 0) continue
        siblingIndex += 1
        recordPlacement(node.page, {
          parentKey,
          order: siblingIndex,
          sectionFile,
        })
        continue
      }

      if (node.kind === 'group') {
        const nextExplicitTargets = intersectTargets(parentExplicitTargets, node.targets)
        const groupKey = deriveGroupKey(parentPath, node.group, node.key)
        const groupPath = keyToCategoryPath(groupKey)
        siblingIndex += 1
        if (node.index) {
          recordPlacement(node.index, {
            parentKey,
            order: siblingIndex,
            sectionFile,
          })
        }
        walkNodes(node.pages, groupKey, groupPath, nextExplicitTargets, sectionFile)
        continue
      }

      siblingIndex += 1
    }
  }

  for (const section of tree.index.sections) {
    const sectionDoc = tree.sections.get(section.file)
    if (!sectionDoc) continue
    const sectionKey = deriveSectionKey(section)
    const sectionPath = keyToCategoryPath(sectionKey)
    if (section.index) {
      recordPlacement(section.index, {
        parentKey: null,
        order: 1,
        sectionFile: section.file,
      })
    }
    walkNodes(sectionDoc.pages, sectionKey, sectionPath, section.targets, section.file)
  }

  const releasesMeta = tree.index.extra_sidebars?.releasesSidebar
  if (releasesMeta) {
    const releasesDoc = tree.extraSidebars.get(releasesMeta.file)
    if (releasesDoc) {
      const releasesKey = releasesMeta.key ?? 'category:tutorials/get-started/release-notes'
      const releasesPath = keyToCategoryPath(releasesKey)
      walkNodes(
        releasesDoc.pages,
        releasesKey,
        releasesPath,
        releasesMeta.targets ?? ['saas'],
        releasesMeta.file,
      )
    }
  }

  return placements
}

function resolveEffectivePageChannel(bindings: readonly TocCompiledPageBinding[]): {
  channel: TocChannel
  rawChannel: TocChannel
  navOnly: boolean
} {
  const active = bindings.filter(binding => !binding.hidden)
  if (active.length === 0) {
    const first = bindings[0]
    return {
      channel: first?.channel ?? 'current',
      rawChannel: first?.channel ?? 'current',
      navOnly: Boolean(first?.navOnly),
    }
  }
  const hasCurrent = active.some(item => item.channel === 'current')
  const hasNext = active.some(item => item.channel === 'next')
  const hasRetire = active.some(item => item.channel === 'retire-in-next')
  const hasNonNavOnlyRetire = active.some(item => item.channel === 'retire-in-next' && !item.navOnly)
  const navOnly = active.some(item => item.navOnly)

  // Mirror deriveExpectedChannelRoutes:
  // - Exclusive `next` -> 'next'
  // - Exclusive `retire-in-next` without `navOnly` -> 'retire-in-next'
  // - Otherwise (live on both deployments, including paired rewrite or navOnly keep-alive) -> 'current'
  let channel: TocChannel = 'current'
  if (hasNext && !hasCurrent && !hasRetire) {
    channel = 'next'
  } else if (hasNonNavOnlyRetire && !hasCurrent && !hasNext) {
    channel = 'retire-in-next'
  }

  const rawChannel: TocChannel = hasRetire && !hasCurrent && !hasNext
    ? 'retire-in-next'
    : hasNext && !hasCurrent
      ? 'next'
      : 'current'

  return { channel, rawChannel, navOnly }
}

export function buildTocControlPlaneView(
  input: BuildTocControlPlaneViewInput,
): TocGuidesControlPlaneView {
  const { tree, inventory, compiled, idFactory, recordIdOverrides, pageUrlOverrides } = input
  const site = tree.site

  const sections: TocControlPlaneSection[] = []
  const sectionByFile = new Map<string, TocControlPlaneSection>()

  for (const section of tree.index.sections) {
    const entry: TocControlPlaneSection = {
      file: section.file,
      group: section.group,
      tableId: idFactory.tableId(site, section.file),
      tableName: section.group,
      key: deriveSectionKey(section),
      isExtraSidebar: false,
    }
    sections.push(entry)
    sectionByFile.set(section.file, entry)
  }

  const releasesMeta = tree.index.extra_sidebars?.releasesSidebar
  if (releasesMeta) {
    const releasesTableName = resolveReleasesTableName(tree)
    const entry: TocControlPlaneSection = {
      file: releasesMeta.file,
      group: releasesMeta.label ?? releasesTableName,
      tableId: idFactory.tableId(site, releasesMeta.file),
      tableName: releasesTableName,
      key: releasesMeta.key ?? 'category:tutorials/get-started/release-notes',
      isExtraSidebar: true,
    }
    sections.push(entry)
    sectionByFile.set(releasesMeta.file, entry)
  }

  const placementOrders = collectPlacementOrders(tree, inventory)

  const bindingsByPageId = new Map<string, TocCompiledPageBinding[]>()
  for (const binding of compiled.pageBindings) {
    const list = bindingsByPageId.get(binding.pageId)
    if (list) list.push(binding)
    else bindingsByPageId.set(binding.pageId, [binding])
  }

  const pages: TocControlPlanePage[] = []
  const pagesById = new Map<string, TocControlPlanePage>()

  for (const [pageId, bindings] of bindingsByPageId) {
    const activeBindings = bindings.filter(binding => !binding.hidden)
    const hidden = activeBindings.length === 0
    const primary = activeBindings[0] ?? bindings[0]
    const pageMeta = inventory.pages.get(pageId)
    const owner: TocPageOwner = pageMeta?.owner ?? 'dev-fallback'
    const placement = placementOrders.get(pageId)
    const sectionFile = placement?.sectionFile ?? primary.sectionFile
    const sectionInfo = sectionByFile.get(sectionFile) ?? sections[0]
    const tableId = sectionInfo?.tableId ?? idFactory.tableId(site, sectionFile)
    const tableName = sectionInfo?.tableName ?? (site === 'zh-CN' ? '从这里开始' : 'Get Started')

    const targetSet = new Set<TocTarget>()
    const docIdsByManual: Partial<Record<TocManual, string>> = {}
    for (const binding of activeBindings.length > 0 ? activeBindings : bindings) {
      targetSet.add(binding.target)
      if (!docIdsByManual[binding.manual]) {
        docIdsByManual[binding.manual] = binding.docId
      }
    }

    const targets: TocTarget[] = (['saas', 'paas'] as const).filter(target => targetSet.has(target))
    const manuals: TocManual[] = targets.map(targetToManual)
    const publishTargets = targets
      .map(targetToPublishTarget)
      .sort(compareCodePoints)

    const publish: TocPagePublishEntry[] = manuals
      .map(manual => ({
        manual,
        path: docIdsByManual[manual] ?? pageMeta?.publish.find(entry => entry.manual === manual)?.path ?? `tutorials/${pageId}`,
      }))
      .sort((left, right) => compareCodePoints(left.manual, right.manual))

    const pageUrl = normalizePageUrl(
      pageUrlOverrides?.get(pageId)
        ?? docIdsByManual.guides
        ?? docIdsByManual['guides-byoc']
        ?? publish[0]?.path
        ?? `tutorials/${pageId}`,
    )

    const outputPaths = publish
      .map(entry => {
        const physical = entry.manual === 'guides-byoc' ? 'byoc' : 'guides'
        return `content/${site}/${physical}/${entry.path}.md`
      })
      .sort(compareCodePoints)

    const { channel, rawChannel, navOnly } = resolveEffectivePageChannel(bindings)
    const recordId = recordIdOverrides?.get(pageId) ?? idFactory.recordId(site, pageId)
    const label = primary.label || pageMeta?.defaultLabel || pageMeta?.title || pageId
    const title = pageMeta?.title ?? label
    const docLink = canonicalDocLinkForOwner(site, owner, pageId)

    const page: TocControlPlanePage = {
      pageId,
      recordId,
      owner,
      site,
      sectionFile,
      tableId,
      tableName,
      parentKey: placement?.parentKey ?? null,
      order: placement?.order ?? 1,
      label,
      title,
      slug: pageId,
      channel,
      rawChannel,
      navOnly,
      hidden,
      isCategoryIndex: activeBindings.some(binding => binding.isCategoryIndex),
      targets,
      publishTargets,
      manuals,
      publish,
      pageUrl,
      docLink,
      outputPaths,
      docIdsByManual,
      key: primary.key,
    }
    pages.push(page)
    pagesById.set(pageId, page)
  }

  const unmigratedPages = pages.filter(page => !page.hidden && page.owner === 'dev-fallback')

  return {
    site,
    controlPlaneSource: 'git-toc',
    compiled,
    sections,
    pages,
    pagesById,
    unmigratedPages,
    expectedChannelRoutes: compiled.expectedChannelRoutes,
  }
}

export function toGuidesRecords(
  view: TocGuidesControlPlaneView,
): TocGuidesRecordProjection[] {
  return view.pages
    .filter(page => !page.hidden)
    .map(page => {
      const outputPaths: Record<string, string> = {}
      for (const entry of page.publish) {
        outputPaths[entry.manual] = `${entry.path}.md`
      }
      return {
        record_id: page.recordId,
        slug: page.pageId,
        placement_type: 'canonical' as const,
        release_channel: page.channel.toUpperCase() as 'CURRENT' | 'NEXT' | 'RETIRE-IN-NEXT',
        publish_targets: [...page.publishTargets],
        output_paths: outputPaths,
      }
    })
    .sort((left, right) => compareCodePoints(left.record_id, right.record_id))
}

export function toChannelAbsentBasenames(
  view: TocGuidesControlPlaneView,
  channel: 'current' | 'next',
): ReadonlySet<string> {
  const absent = new Set<string>()
  for (const page of view.pages) {
    if (page.hidden) continue
    if (channel === 'current' && page.channel === 'next') {
      absent.add(page.pageId)
    } else if (channel === 'next' && page.channel === 'retire-in-next') {
      absent.add(page.pageId)
    }
  }
  return absent
}

export function toActiveState(
  view: TocGuidesControlPlaneView,
  options: {
    existingActive?: TocActiveSharedState | null
    runId?: string
  } = {},
): TocActiveSharedState {
  const existingByPage = new Map<string, TocActiveSharedPageEntry>()
  for (const entry of options.existingActive?.pages ?? []) {
    existingByPage.set(entry.page, entry)
  }
  const runId = options.runId ?? '0'
  const pages: TocActiveSharedPageEntry[] = view.pages
    .filter(page => !page.hidden && page.owner === 'shared-docs')
    .map(page => {
      const existing = existingByPage.get(page.pageId)
      return {
        page: page.pageId,
        record: existing?.record ?? page.recordId,
        feishu_token: existing?.feishu_token ?? null,
        ...(existing?.feishu_aliases ? { feishu_aliases: [...existing.feishu_aliases] } : {}),
        anchors: existing ? { ...existing.anchors } : {},
        activated_in: existing?.activated_in ?? runId,
      }
    })
    .sort((left, right) => compareCodePoints(left.page, right.page))

  return {
    schema_version: 1,
    pages,
  }
}

export function toRawBaseRecords(view: TocGuidesControlPlaneView): TocRawBaseRecord[] {
  return view.pages
    .filter(page => !page.hidden && page.owner !== 'dev-fallback')
    .map(page => ({
      record_id: page.recordId,
      base_table_id: page.tableId,
      base_table_name: page.tableName,
      base_record_index: page.order,
      base_placement_type: 'canonical' as const,
      page_url: page.pageUrl,
      fields: {
        'Placement Type': 'canonical' as const,
        Labels: page.label,
        Slug: page.slug,
        Progress: 'Published' as const,
        Targets: page.publishTargets.map(target => (target === 'zilliz.paas' ? 'Zilliz.PaaS' : 'Zilliz.SaaS')),
        'Release Channel': page.channel.toUpperCase() as 'CURRENT' | 'NEXT' | 'RETIRE-IN-NEXT',
        'Page URL': page.pageUrl,
        Order: page.order,
        Parent: [],
        Docs: {
          link: page.docLink,
          text: page.title,
        },
      },
    }))
}

function buildSourceKindFields(
  page: TocControlPlanePage,
  digest: (text: string) => string,
): Pick<
  TocCompatibilitySnapshotRecord,
  'source_kind' | 'page_url' | 'shared_page' | 'cloud_page' | 'localized_page'
> {
  if (page.owner === 'shared-docs') {
    return {
      source_kind: 'shared-page',
      shared_page: {
        group: 'guides',
        page: page.pageId,
      },
    }
  }
  if (page.owner === 'cloud-docs') {
    return {
      source_kind: 'cloud-page',
      page_url: page.pageUrl,
      cloud_page: {
        group: 'guides',
        page: page.pageId,
        page_url: page.pageUrl,
        record: `generated/en/manifests/cloud-pages/guides/${page.pageId}.json`,
        channel: page.channel,
        publish: page.publish,
      },
    }
  }
  if (page.owner === 'localized-docs') {
    const placeholderInputsSha = digest(
      JSON.stringify({
        site: page.site,
        page: page.pageId,
        page_url: page.pageUrl,
        channel: page.channel,
        publish: page.publish,
      }),
    )
    return {
      source_kind: 'localized-page',
      page_url: page.pageUrl,
      localized_page: {
        locale: 'zh-CN',
        group: 'guides',
        page: page.pageId,
        page_url: page.pageUrl,
        record: `generated/zh-CN/manifests/localized-pages/guides/${page.pageId}.json`,
        inputs_sha256: placeholderInputsSha,
        ...(page.publish.length > 0 ? { publish: page.publish } : {}),
      },
    }
  }
  throw new Error(`Cannot project unmigrated dev-fallback page "${page.pageId}" into git-toc snapshot`)
}

export function toCompatibilitySnapshot(
  view: TocGuidesControlPlaneView,
  options: TocCompatibilitySnapshotOptions,
): TocCompatibilitySnapshot {
  const activePages = view.pages.filter(page => !page.hidden)
  for (const page of activePages) {
    if (page.owner === 'dev-fallback') {
      throw new Error(
        `TOC_UNMIGRATED_PAGE: mounted page "${page.pageId}" is unmigrated (owner=dev-fallback) and cannot be synthesized in git-toc mode`,
      )
    }
  }

  const records: TocCompatibilitySnapshotRecord[] = activePages
    .map(page => {
      const kindFields = buildSourceKindFields(page, options.idFactory.digest)
      return {
        record_id: page.recordId,
        table_id: page.tableId,
        table_name: page.tableName,
        placement_type: 'canonical' as const,
        title: page.title,
        slug: page.slug,
        doc_token: null,
        doc_link: page.docLink,
        source_file: null,
        source_hash: null,
        node_metadata: null,
        node_token: null,
        origin_node_token: null,
        obj_token: null,
        obj_type: null,
        labels: page.label,
        parent_record_ids: [],
        order: page.order,
        publish_targets: [...page.publishTargets],
        publish_status: 'Published' as const,
        release_channel: page.channel,
        outgoing_tokens: [],
        output_paths: [...page.outputPaths],
        ...kindFields,
      }
    })
    .sort((left, right) => compareCodePoints(left.record_id, right.record_id))

  const navigationRecords: TocCompatibilityNavigationRecord[] = activePages
    .map(page => {
      const kindFields = buildSourceKindFields(page, options.idFactory.digest)
      return {
        record_id: page.recordId,
        table_id: page.tableId,
        table_name: page.tableName,
        placement_type: 'canonical' as const,
        parent_record_ids: [],
        order: page.order,
        title: page.title,
        labels: page.label,
        slug: page.slug,
        targets: [...page.publishTargets],
        progress: 'Published' as const,
        doc_token: null,
        doc_link: page.docLink,
        ref_target: null,
        ref_target_token: null,
        ref_target_anchor: null,
        ...kindFields,
      }
    })
    .sort(
      (left, right) =>
        compareCodePoints(left.table_id, right.table_id)
        || left.order - right.order
        || compareCodePoints(left.record_id, right.record_id),
    )

  const recordsByTable = new Map<string, TocCompatibilityNavigationRecord[]>()
  for (const nav of navigationRecords) {
    const list = recordsByTable.get(nav.table_id)
    if (list) list.push(nav)
    else recordsByTable.set(nav.table_id, [nav])
  }

  const tableDigests: Record<string, string> = {}
  for (const tableId of [...recordsByTable.keys()].sort(compareCodePoints)) {
    tableDigests[tableId] = options.idFactory.digest(JSON.stringify(recordsByTable.get(tableId)!))
  }

  const retiredSharedPages = options.retiredSharedPages
    ? [...new Set(options.retiredSharedPages)].sort(compareCodePoints)
    : []

  return {
    schema_version: 3,
    manual: 'guides',
    control_plane_source: 'git-toc',
    toc_tree_sha256: options.tocTreeSha256,
    targets_built: [...(options.targetsBuilt ?? [])],
    build_env: options.buildEnv ?? 'uat',
    source_branch: options.sourceBranch ?? null,
    publish_url: options.publishUrl ?? null,
    link_check_remote: options.linkCheckRemote ?? 'https://docs.zilliz.com',
    generated_at: options.generatedAt,
    source_dir: options.sourceDir,
    base_app_token: options.baseAppToken,
    records,
    navigation_records: navigationRecords,
    table_digests: tableDigests,
    ...(retiredSharedPages.length > 0 ? { retired_shared_pages: retiredSharedPages } : {}),
  }
}

export function toIncrementalFetchPlan(options: {
  tocTreeSha256: string
  generatedAt: string
}): TocIncrementalFetchPlan {
  return {
    mode: 'incremental',
    control_plane_source: 'git-toc',
    toc_tree_sha256: options.tocTreeSha256,
    generated_at: options.generatedAt,
    changed_tokens: [],
    added_tokens: [],
    removed_tokens: [],
    changed_records: [],
    removed_records: [],
    expanded_tokens: [],
    affected_tables: [],
    table_records: {},
  }
}

/**
 * Synthesize minimal virtual source stubs so `sourceCompleteness.js` (which requires
 * a readable `${rootToken}.json` with non-empty `children[]`) and
 * `sharedPageFetch.planFetchTargets` / `larkDocWriter.__doc_id_for_token` (which walks
 * `parent_node_token` + `slug` up to `rootToken`) resolve every EN `shared-page`
 * deterministically with zero Lark API calls.
 */
export function toVirtualSourceStubs(
  view: TocGuidesControlPlaneView,
  options: {
    rootToken: string
    digest: (text: string) => string
  },
): TocVirtualSourceStub[] {
  const { rootToken, digest } = options
  const dirNodes = new Map<
    string,
    {
      node_token: string
      parent_node_token: string | null
      slug: string
      title: string
      has_child: boolean
      dirChildren: Array<{ node_token: string; title: string; obj_type?: string }>
      leafChildren: Array<{ node_token: string; title: string; obj_type?: string }>
    }
  >()

  dirNodes.set('', {
    node_token: rootToken,
    parent_node_token: null,
    slug: '',
    title: 'Guides',
    has_child: true,
    dirChildren: [],
    leafChildren: [],
  })

  const ensureDirectoryChain = (dirSegments: readonly string[]): string => {
    let parentPath = ''
    for (const segment of dirSegments) {
      const currentPath = parentPath ? `${parentPath}/${segment}` : segment
      if (!dirNodes.has(currentPath)) {
        const parentNode = dirNodes.get(parentPath)!
        const nodeToken = `vdir${digest(`vdir:${view.site}:${currentPath}`).slice(0, 20)}`
        dirNodes.set(currentPath, {
          node_token: nodeToken,
          parent_node_token: parentNode.node_token,
          slug: segment,
          title: segment,
          has_child: true,
          dirChildren: [],
          leafChildren: [],
        })
        parentNode.dirChildren.push({
          node_token: nodeToken,
          title: segment,
          obj_type: 'docx',
        })
      }
      parentPath = currentPath
    }
    return parentPath
  }

  const sharedPages = view.pages
    .filter(page => !page.hidden && page.owner === 'shared-docs')
    .sort((left, right) => left.order - right.order || compareCodePoints(left.pageId, right.pageId))

  const stubs: TocVirtualSourceStub[] = []

  // Group shared pages by virtual parent directory using active manual publish paths so
  // sibling positions remain exact even when subdirectories exist in the same parent.
  const sharedByParentDir = new Map<
    string,
    Array<{
      page: TocControlPlanePage
      publishPathsByManual: Partial<Record<TocManual, string>>
      primaryPublishPath: string
    }>
  >()
  for (const page of sharedPages) {
    const activeManualSet = new Set(page.manuals)
    const activePublish = page.publish.filter(entry => activeManualSet.has(entry.manual))
    const publishPathsByManual: Partial<Record<TocManual, string>> = {}
    for (const entry of activePublish) {
      publishPathsByManual[entry.manual] = normalizePageUrl(entry.path)
    }
    const distinctPaths = [...new Set(Object.values(publishPathsByManual).filter(Boolean))]
    if (distinctPaths.length > 1) {
      throw new Error(
        `TOC_SHARED_MANUAL_PATH_DIVERGENCE: shared-page "${page.pageId}" declares distinct active publish paths across manuals (${distinctPaths.join(', ')})`,
      )
    }
    const primaryPublishPath =
      publishPathsByManual.guides
      ?? publishPathsByManual['guides-byoc']
      ?? normalizePageUrl(page.pageUrl)
    const stripped = primaryPublishPath.replace(/^tutorials\//, '')
    const segments = stripped.split('/').filter(Boolean)
    const dirSegments = segments.slice(0, -1)
    const dirPath = ensureDirectoryChain(dirSegments)
    const entry = { page, publishPathsByManual, primaryPublishPath }
    const bucket = sharedByParentDir.get(dirPath)
    if (bucket) bucket.push(entry)
    else sharedByParentDir.set(dirPath, [entry])
  }

  for (const [dirPath, bucket] of [...sharedByParentDir.entries()].sort(([a], [b]) => compareCodePoints(a, b))) {
    const parentNode = dirNodes.get(dirPath)!
    const sorted = [...bucket].sort(
      (left, right) =>
        left.page.order - right.page.order || compareCodePoints(left.page.pageId, right.page.pageId),
    )
    for (const { page, publishPathsByManual } of sorted) {
      const leafToken = `vsh${digest(`vshared:${view.site}:${page.recordId}`).slice(0, 21)}`
      // Place leaf stubs at their exact 1-based `page.order` slot before any subdirectory
      // (`vdir`) entries so `parent.children.findIndex(c => c.node_token === leafToken) + 1`
      // equals `page.order` even when subdirectories exist in the same directory.
      while (parentNode.leafChildren.length < Math.max(0, page.order - 1)) {
        const slotIndex = parentNode.leafChildren.length + 1
        parentNode.leafChildren.push({
          node_token: `vpad${digest(`vpad:${dirPath}:${slotIndex}`).slice(0, 20)}`,
          title: `slot-${slotIndex}`,
          obj_type: 'docx',
        })
      }
      parentNode.leafChildren.push({
        node_token: leafToken,
        title: page.title,
        obj_type: 'docx',
      })
      stubs.push({
        fileName: `${leafToken}.json`,
        payload: {
          node_token: leafToken,
          parent_node_token: parentNode.node_token,
          title: page.title,
          slug: page.pageId,
          has_child: false,
          obj_type: 'docx',
          source_kind: 'shared-page',
          base_record_id: page.recordId,
          base_table_id: page.tableId,
          base_table_name: page.tableName,
          base_labels: page.label,
          base_slug: page.slug,
          base_targets: [...page.publishTargets],
          base_channel: page.channel,
          publish_paths_by_manual: publishPathsByManual,
          children: [],
        },
      })
    }
  }

  // Ensure root node always has at least one child entry so `sourceCompleteness.js`
  // recognizes a valid non-empty source directory even when 0 shared-pages exist (e.g. zh-CN).
  const rootNode = dirNodes.get('')!
  if (rootNode.leafChildren.length === 0 && rootNode.dirChildren.length === 0) {
    const placeholderToken = `vdir${digest(`vdir:${view.site}:guides-root`).slice(0, 20)}`
    rootNode.dirChildren.push({
      node_token: placeholderToken,
      title: 'Guides',
      obj_type: 'docx',
    })
  }

  for (const [, dirNode] of [...dirNodes.entries()].sort(([a], [b]) => compareCodePoints(a, b))) {
    // Leaf slots precede subdirectory entries so subdirectories never shift sibling positions.
    const children = [...dirNode.leafChildren, ...dirNode.dirChildren]
    stubs.push({
      fileName: `${dirNode.node_token}.json`,
      payload: {
        node_token: dirNode.node_token,
        ...(dirNode.parent_node_token ? { parent_node_token: dirNode.parent_node_token } : {}),
        slug: dirNode.slug,
        title: dirNode.title,
        has_child: dirNode.has_child,
        obj_type: 'docx',
        children,
      },
    })
  }

  return stubs.sort((left, right) => compareCodePoints(left.fileName, right.fileName))
}
