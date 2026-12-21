import slugify from 'slugify'
import { deriveExpectedChannelRoutes } from './channel-routes.ts'
import { classifyTocLink, type ParsedTocLink } from './schema.ts'
import type {
  SidebarCategoryItem,
  SidebarCustomProps,
  SidebarItem,
  TocChannel,
  TocCompiledPageBinding,
  TocCompileResult,
  TocDiagnostic,
  TocIndexSection,
  TocLinkNode,
  TocNode,
  TocPageInventory,
  TocPageMetadata,
  TocTarget,
  TocTreeDocument,
} from './types.ts'
import {
  TOC_TARGETS,
  manualToTarget,
  routePrefixForTarget,
  targetToManual,
  tocError,
} from './types.ts'

export interface CompileTocInput {
  tree: TocTreeDocument
  inventory: TocPageInventory
}

export function deriveSectionKey(section: Pick<TocIndexSection, 'file' | 'key'>): string {
  if (section.key) return section.key
  const stem = section.file.replace(/\.yaml$/i, '')
  return `category:tutorials/${stem}`
}

const NON_LATIN_LETTER_RE = /(?!\p{Script=Latin})\p{L}/u

function normalizeUnicodeSlug(label: string, fallback: string): string {
  return (
    label
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || fallback
  )
}

function slugifyWithUnicodeFallback(label: string, fallback: string): string {
  if (NON_LATIN_LETTER_RE.test(label)) {
    return normalizeUnicodeSlug(label, fallback)
  }
  const asciiSlug = slugify(label, { lower: true, strict: true })
  if (asciiSlug) return asciiSlug
  return normalizeUnicodeSlug(label, fallback)
}

export function deriveGroupKey(parentPath: string, groupLabel: string, explicitKey?: string): string {
  if (explicitKey) return explicitKey
  const slug = slugifyWithUnicodeFallback(groupLabel, 'group')
  return `category:${parentPath}/${slug}`
}

export function deriveLinkKey(
  parentPath: string,
  node: Pick<TocLinkNode, 'label' | 'key'>,
  parsedLink: ParsedTocLink,
): string {
  if (node.key !== undefined) return node.key
  if (parsedLink.kind === 'shortcut' && parsedLink.pageId) {
    return `ref:${parentPath}/${parsedLink.pageId}${parsedLink.anchor ? `#${parsedLink.anchor}` : ''}`
  }
  const slug = slugifyWithUnicodeFallback(node.label.replace(/\+\+/g, 'pp'), 'link')
  return `link:${parentPath}/${slug}`
}

export function keyToCategoryPath(key: string): string {
  return key.replace(/^category:/, '')
}

export function intersectTargets(
  parentTargets: readonly TocTarget[] | undefined,
  ownTargets: readonly TocTarget[] | undefined,
): readonly TocTarget[] | undefined {
  if (parentTargets === undefined) return ownTargets
  if (ownTargets === undefined) return parentTargets
  return ownTargets.filter(target => parentTargets.includes(target))
}

export function resolvePagePublishTargets(pageMeta: TocPageMetadata | undefined): readonly TocTarget[] | undefined {
  if (!pageMeta || pageMeta.publish.length === 0) return undefined
  const targets: TocTarget[] = []
  for (const entry of pageMeta.publish) {
    const target = manualToTarget(entry.manual)
    if (!targets.includes(target)) targets.push(target)
  }
  return targets
}

export function resolveEffectiveNodeTargets(
  parentExplicitTargets: readonly TocTarget[] | undefined,
  ownTargets: readonly TocTarget[] | undefined,
  pageMeta?: TocPageMetadata,
): readonly TocTarget[] {
  const constrained = intersectTargets(parentExplicitTargets, ownTargets)
  const pageTargets = resolvePagePublishTargets(pageMeta)
  if (constrained !== undefined) {
    if (pageTargets !== undefined) {
      return constrained.filter(target => pageTargets.includes(target))
    }
    return constrained
  }
  return pageTargets ?? TOC_TARGETS
}

interface PairingIndex {
  releasesByPage: Map<string, Set<string>>
  nextPagesByTarget: Map<TocTarget, Set<string>>
  retiredPagesByTarget: Map<TocTarget, Map<string, string>> // target -> pageId -> retiredDocId
  nextRefTargetsByTarget: Map<TocTarget, Set<string>>
  channelsByTargetPage: Map<TocTarget, Map<string, Set<TocChannel>>>
}

function buildPairingIndex(tree: TocTreeDocument, inventory: TocPageInventory): PairingIndex {
  const nextPagesByTarget = new Map<TocTarget, Set<string>>([
    ['saas', new Set()],
    ['paas', new Set()],
  ])
  const retiredPagesByTarget = new Map<TocTarget, Map<string, string>>([
    ['saas', new Map()],
    ['paas', new Map()],
  ])
  const nextRefTargetsByTarget = new Map<TocTarget, Set<string>>([
    ['saas', new Set()],
    ['paas', new Set()],
  ])
  const channelsByTargetPage = new Map<TocTarget, Map<string, Set<TocChannel>>>([
    ['saas', new Map()],
    ['paas', new Map()],
  ])

  // A Guides record has one release channel for both manuals. Preserve the
  // binding identity even when two independent features currently agree.
  const releasesByPage = new Map<string, Set<string>>()
  const register = (id: string, binding: string) => {
    const bindings = releasesByPage.get(id) ?? new Set<string>()
    bindings.add(binding)
    releasesByPage.set(id, bindings)
  }

  const recordPage = (target: TocTarget, pageId: string, channel: TocChannel, docId: string): void => {
    if (channel === 'next') nextPagesByTarget.get(target)!.add(pageId)
    if (channel === 'retire-in-next') retiredPagesByTarget.get(target)!.set(pageId, docId)
    const map = channelsByTargetPage.get(target)!
    let set = map.get(pageId)
    if (!set) {
      set = new Set()
      map.set(pageId, set)
    }
    set.add(channel)
  }

  const walkNodes = (
    nodes: readonly TocNode[],
    parentPath: string,
    parentExplicitTargets: readonly TocTarget[] | undefined,
    parentChannel: TocChannel,
  ): void => {
    for (const node of nodes) {
      if (node.kind === 'page') {
        register(node.page, node.feature ? `feature:${node.feature}` : node.retired_by ? `retired_by:${node.retired_by}` : 'legacy')
        if (node.status === 'hidden') continue
        const pageMeta = inventory.pages.get(node.page)
        const targets = resolveEffectiveNodeTargets(parentExplicitTargets, node.targets, pageMeta)
        const channel = node.channel ?? parentChannel
        for (const target of targets) {
          const manual = targetToManual(target)
          const docId = pageMeta?.publish.find(p => p.manual === manual)?.path ?? `${parentPath}/${node.page}`
          recordPage(target, node.page, channel, docId)
        }
        continue
      }

      if (node.kind === 'group') {
        const groupKey = deriveGroupKey(parentPath, node.group, node.key)
        const groupPath = keyToCategoryPath(groupKey)
        const nextExplicitTargets = intersectTargets(parentExplicitTargets, node.targets)
        const channel = node.channel ?? parentChannel
        if (node.index) {
          register(node.index, 'legacy')
          const pageMeta = inventory.pages.get(node.index)
          const targets = resolveEffectiveNodeTargets(nextExplicitTargets, undefined, pageMeta)
          for (const target of targets) {
            const manual = targetToManual(target)
            const docId = pageMeta?.publish.find(p => p.manual === manual)?.path ?? `${groupPath}/${node.index}`
            recordPage(target, node.index, channel, docId)
          }
        }
        walkNodes(node.pages, groupPath, nextExplicitTargets, channel)
        continue
      }

      // link node
      const linkTargets = intersectTargets(parentExplicitTargets, node.targets) ?? TOC_TARGETS
      const channel = node.channel ?? parentChannel
      const parsed = classifyTocLink(node.link)
      if (channel === 'next' && parsed.kind === 'shortcut' && parsed.pageId) {
        for (const target of linkTargets) {
          nextRefTargetsByTarget.get(target)!.add(parsed.pageId)
        }
      }
    }
  }

  for (const section of tree.index.sections) {
    const sectionDoc = tree.sections.get(section.file)
    if (!sectionDoc) continue
    const sectionKey = deriveSectionKey(section)
    const sectionPath = keyToCategoryPath(sectionKey)
    if (section.index) {
      register(section.index, 'legacy')
      const pageMeta = inventory.pages.get(section.index)
      const targets = resolveEffectiveNodeTargets(section.targets, undefined, pageMeta)
      for (const target of targets) {
        const manual = targetToManual(target)
        const docId = pageMeta?.publish.find(p => p.manual === manual)?.path ?? `${sectionPath}/${section.index}`
        recordPage(target, section.index, 'current', docId)
      }
    }
    walkNodes(sectionDoc.pages, sectionPath, section.targets, 'current')
  }

  const releasesMeta = tree.index.extra_sidebars?.releasesSidebar
  if (releasesMeta) {
    const releasesDoc = tree.extraSidebars.get(releasesMeta.file)
    if (releasesDoc) {
      const basePath = keyToCategoryPath(releasesMeta.key ?? 'category:tutorials/get-started/release-notes')
      walkNodes(releasesDoc.pages, basePath, releasesMeta.targets ?? ['saas'], 'current')
    }
  }

  return {
    releasesByPage,
    nextPagesByTarget,
    retiredPagesByTarget,
    nextRefTargetsByTarget,
    channelsByTargetPage,
  }
}

function buildCustomProps(
  channel: TocChannel,
  navOnly: boolean,
  icon?: string,
): SidebarCustomProps | undefined {
  const props: SidebarCustomProps = {}
  if (channel === 'next' || channel === 'retire-in-next') {
    props.channel = channel
    if (navOnly) props.navOnly = true
  }
  if (icon !== undefined) {
    props.icon = icon
  }
  return Object.keys(props).length > 0 ? props : undefined
}

export function compileToc(input: CompileTocInput, diagnostics?: TocDiagnostic[]): TocCompileResult {
  const { tree, inventory } = input
  const pairing = buildPairingIndex(tree, inventory)
  for (const [page, bindings] of pairing.releasesByPage) {
    if (bindings.size <= 1) continue
    const diagnostic = tocError(
      'TOC_CHANNEL_AMBIGUOUS',
      `Page "${page}" must use the same feature binding across all mounts and manuals`,
      { site: tree.site, page },
      1,
    )
    if (!diagnostics) throw new Error(`${diagnostic.code}: ${diagnostic.message}`)
    diagnostics.push(diagnostic)
  }
  const bindings: TocCompiledPageBinding[] = []

  const compileNodesForTarget = (
    nodes: readonly TocNode[],
    target: TocTarget,
    parentPath: string,
    parentExplicitTargets: readonly TocTarget[] | undefined,
    parentChannel: TocChannel,
    sectionFile: string,
  ): SidebarItem[] => {
    const manual = targetToManual(target)
    const routePrefix = routePrefixForTarget(target)
    const items: SidebarItem[] = []

    for (const node of nodes) {
      if (node.kind === 'page') {
        const pageMeta = inventory.pages.get(node.page)
        const effectiveTargets = resolveEffectiveNodeTargets(parentExplicitTargets, node.targets, pageMeta)
        if (!effectiveTargets.includes(target)) continue

        const channel = node.channel ?? parentChannel
        const publishEntry = pageMeta?.publish.find(entry => entry.manual === manual)
        const docId = publishEntry?.path ?? `${parentPath}/${node.page}`
        const docKey = node.key ?? `doc:${docId}`
        const label = node.label ?? pageMeta?.defaultLabel ?? pageMeta?.title ?? node.page
        const route = `${routePrefix}/${node.page}`

        if (node.status === 'hidden') {
          bindings.push({
            pageId: node.page,
            target,
            manual,
            docId,
            route,
            label,
            channel,
            navOnly: Boolean(node.nav_only),
            hidden: true,
            isCategoryIndex: false,
            key: docKey,
            sectionFile,
          })
          continue
        }

        const isPairedRetired =
          channel === 'retire-in-next' &&
          (pairing.nextPagesByTarget.get(target)!.has(node.page) ||
            pairing.nextRefTargetsByTarget.get(target)!.has(node.page))
        const isPairedNext =
          channel === 'next' && pairing.retiredPagesByTarget.get(target)!.has(node.page)
        // Legacy navigation moves keep a paired route live on both deployments.
        // A whole-page feature gate must never be converted into such a move.
        const feature = node.feature ?? node.retired_by
        if (feature && (isPairedRetired || isPairedNext)) {
          const diagnostic = tocError(
            'TOC_CHANNEL_AMBIGUOUS',
            `Page "${node.page}" gated by feature "${feature}" cannot be paired with an opposite-channel mount or shortcut on "${target}"`,
            { site: tree.site, file: sectionFile, page: node.page },
            node.line,
          )
          if (!diagnostics) throw new Error(`${diagnostic.code}: ${diagnostic.message}`)
          diagnostics.push(diagnostic)
          continue
        }
        const navOnly = Boolean(node.nav_only || isPairedRetired)

        bindings.push({
          pageId: node.page,
          target,
          manual,
          docId,
          route,
          label,
          channel,
          navOnly,
          hidden: false,
          isCategoryIndex: false,
          key: docKey,
          sectionFile,
        })

        if (isPairedNext) {
          const customProps = buildCustomProps('next', Boolean(node.nav_only))
          items.push({
            type: 'link',
            href: route,
            label,
            key: docKey,
            ...(customProps ? { customProps } : {}),
          })
        } else {
          const customProps = buildCustomProps(channel, navOnly)
          items.push({
            type: 'doc',
            id: docId,
            label,
            key: docKey,
            ...(customProps ? { customProps } : {}),
          })
        }
        continue
      }

      if (node.kind === 'group') {
        const nextExplicitTargets = intersectTargets(parentExplicitTargets, node.targets)
        if (nextExplicitTargets !== undefined && !nextExplicitTargets.includes(target)) continue

        const groupKey = deriveGroupKey(parentPath, node.group, node.key)
        const groupPath = keyToCategoryPath(groupKey)
        const channel = node.channel ?? parentChannel

        const childItems = compileNodesForTarget(
          node.pages,
          target,
          groupPath,
          nextExplicitTargets,
          channel,
          sectionFile,
        )

        let link: { type: 'doc'; id: string } | undefined
        let categoryNavOnly = false
        if (node.index) {
          const pageMeta = inventory.pages.get(node.index)
          const indexTargets = resolveEffectiveNodeTargets(nextExplicitTargets, undefined, pageMeta)
          if (indexTargets.includes(target)) {
            const publishEntry = pageMeta?.publish.find(entry => entry.manual === manual)
            const indexDocId = publishEntry?.path ?? `${groupPath}/${node.index}`
            const isPairedRetired =
              channel === 'retire-in-next' &&
              (pairing.nextPagesByTarget.get(target)!.has(node.index) ||
                pairing.nextRefTargetsByTarget.get(target)!.has(node.index))
            const pairedRetiredDocId =
              channel === 'next' ? pairing.retiredPagesByTarget.get(target)!.get(node.index) : undefined
            categoryNavOnly = isPairedRetired || pairedRetiredDocId !== undefined

            bindings.push({
              pageId: node.index,
              target,
              manual,
              docId: indexDocId,
              route: `${routePrefix}/${node.index}`,
              label: node.group,
              channel,
              navOnly: categoryNavOnly,
              hidden: false,
              isCategoryIndex: true,
              key: groupKey,
              sectionFile,
            })

            link = {
              type: 'doc',
              id: pairedRetiredDocId ?? indexDocId,
            }
          }
        }

        // Auto-prune empty categories (matching `toDocusaurusSidebar` in site-config/runtime.ts)
        if (childItems.length === 0 && !link) continue

        const customProps = buildCustomProps(channel, categoryNavOnly, node.icon)
        const categoryItem: SidebarCategoryItem = {
          type: 'category',
          label: node.group,
          key: groupKey,
          ...(link ? { link } : {}),
          ...(node.collapsed !== undefined ? { collapsed: node.collapsed } : {}),
          items: childItems,
          ...(customProps ? { customProps } : {}),
        }
        items.push(categoryItem)
        continue
      }

      // link node
      const linkTargets = intersectTargets(parentExplicitTargets, node.targets) ?? TOC_TARGETS
      if (!linkTargets.includes(target)) continue

      const parsed = classifyTocLink(node.link)
      const href =
        parsed.kind === 'shortcut' ? `${routePrefix}/${node.link}` : node.link

      let effectiveChannel: TocChannel = node.channel ?? parentChannel
      if (node.channel === undefined && parentChannel === 'current' && parsed.kind === 'shortcut' && parsed.pageId) {
        const targetChannels = pairing.channelsByTargetPage.get(target)?.get(parsed.pageId)
        if (targetChannels && targetChannels.size === 1) {
          const [onlyChannel] = targetChannels
          if (onlyChannel === 'next' || onlyChannel === 'retire-in-next') {
            effectiveChannel = onlyChannel
          }
        }
      }

      const linkKey = deriveLinkKey(parentPath, node, parsed)
      const customProps = buildCustomProps(effectiveChannel, false)
      items.push({
        type: 'link',
        href,
        label: node.label,
        key: linkKey,
        ...(customProps ? { customProps } : {}),
      })
    }

    return items
  }

  const compileMainSidebar = (target: TocTarget): SidebarItem[] => {
    const manual = targetToManual(target)
    const routePrefix = routePrefixForTarget(target)
    const sidebar: SidebarItem[] = []

    for (const section of tree.index.sections) {
      if (section.targets !== undefined && !section.targets.includes(target)) continue
      const sectionDoc = tree.sections.get(section.file)
      if (!sectionDoc) continue

      const sectionKey = deriveSectionKey(section)
      const sectionPath = keyToCategoryPath(sectionKey)

      const childItems = compileNodesForTarget(
        sectionDoc.pages,
        target,
        sectionPath,
        section.targets,
        'current',
        section.file,
      )

      let link: { type: 'doc'; id: string } | undefined
      if (section.index) {
        const pageMeta = inventory.pages.get(section.index)
        const indexTargets = resolveEffectiveNodeTargets(section.targets, undefined, pageMeta)
        if (indexTargets.includes(target)) {
          const publishEntry = pageMeta?.publish.find(entry => entry.manual === manual)
          const indexDocId = publishEntry?.path ?? `${sectionPath}/${section.index}`
          bindings.push({
            pageId: section.index,
            target,
            manual,
            docId: indexDocId,
            route: `${routePrefix}/${section.index}`,
            label: section.group,
            channel: 'current',
            navOnly: false,
            hidden: false,
            isCategoryIndex: true,
            key: sectionKey,
            sectionFile: section.file,
          })
          link = { type: 'doc', id: indexDocId }
        }
      }

      if (childItems.length === 0 && !link) continue

      const customProps = buildCustomProps('current', false, section.icon)
      sidebar.push({
        type: 'category',
        label: section.group,
        key: sectionKey,
        ...(link ? { link } : {}),
        ...(section.collapsed !== undefined ? { collapsed: section.collapsed } : {}),
        items: childItems,
        ...(customProps ? { customProps } : {}),
      })
    }

    return sidebar
  }

  const guidesSidebar = compileMainSidebar('saas')
  const guidesByocSidebar = compileMainSidebar('paas')

  let releasesSidebar: SidebarItem[] = []
  const releasesMeta = tree.index.extra_sidebars?.releasesSidebar
  if (releasesMeta) {
    const releasesDoc = tree.extraSidebars.get(releasesMeta.file)
    if (releasesDoc) {
      const releasesTarget = releasesMeta.targets?.[0] ?? 'saas'
      const basePath = keyToCategoryPath(releasesMeta.key ?? 'category:tutorials/get-started/release-notes')
      releasesSidebar = compileNodesForTarget(
        releasesDoc.pages,
        releasesTarget,
        basePath,
        releasesMeta.targets ?? ['saas'],
        'current',
        releasesMeta.file,
      )
    }
  }

  const expectedChannelRoutes = deriveExpectedChannelRoutes(bindings)

  return {
    site: tree.site,
    guidesSidebar,
    guidesByocSidebar,
    releasesSidebar,
    pageBindings: bindings,
    expectedChannelRoutes,
  }
}
