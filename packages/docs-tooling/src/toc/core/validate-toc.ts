import {
  compileToc,
  deriveGroupKey,
  deriveSectionKey,
  intersectTargets,
  keyToCategoryPath,
  resolvePagePublishTargets,
} from './compile.ts'
import { checkJaSidebarLabelCoverage } from './ja-labels.ts'
import { classifyTocLink } from './schema.ts'
import type {
  SidebarItem,
  TocChannel,
  TocDiagnostic,
  TocNode,
  TocPageInventory,
  TocSiteAnchorIndex,
  TocTarget,
  TocTreeDocument,
} from './types.ts'
import {
  TOC_TARGETS,
  routePrefixForTarget,
  targetToManual,
  tocError,
  tocWarning,
} from './types.ts'

export interface ValidateTocInput {
  tree: TocTreeDocument
  inventory: TocPageInventory
  siteAnchors?: TocSiteAnchorIndex
  checkOrphans?: boolean
  peerTree?: TocTreeDocument
  jaLabels?: Readonly<Record<string, string>>
}

export interface ValidateTocResult {
  ok: boolean
  errors: TocDiagnostic[]
  warnings: TocDiagnostic[]
  mountedPages: string[]
}

export const CHANNEL_DIRECTIVE_PATTERNS: readonly RegExp[] = [
  /^\s*#\s*(?:next|current)-channel-(?:next-line|start|end)\s*$/,
  /^\s*\/\/\s*(?:next|current)-channel-(?:next-line|start|end)\s*$/,
  /^\s*\/\*\s*(?:next|current)-channel-(?:next-line|start|end)\s*\*\/\s*$/,
  /^\s*<!--\s*(?:next|current)-channel-(?:next-line|start|end)\s*-->\s*$/,
  /^\s*\{\/\*\s*(?:next|current)-channel-(?:next-line|start|end)\s*\*\/\}\s*$/,
]

function stripBlockquoteMarkers(line: string, maxDepth?: number): { bqDepth: number; rest: string } {
  let cursor = 0
  let depth = 0
  while (maxDepth === undefined || depth < maxDepth) {
    let probe = cursor
    let spaces = 0
    while (probe < line.length && line[probe] === ' ' && spaces < 3) {
      probe += 1
      spaces += 1
    }
    if (probe >= line.length || line[probe] !== '>') break
    probe += 1
    if (probe < line.length && (line[probe] === ' ' || line[probe] === '\t')) {
      probe += 1
    }
    cursor = probe
    depth += 1
  }
  return { bqDepth: depth, rest: line.slice(cursor) }
}

// Unmatched indented markers cannot hide later prose. Track possible closers
// in one reverse pass, bounded by the blockquote that contains the opener.
function pairedFenceLines(lines: string[]): Set<number> {
  const paired = new Set<number>()
  const closers: Array<{ ticks: Set<number>; tildes: Set<number> }> = []
  for (let i = lines.length - 1; i >= 0; i--) {
    const { bqDepth, rest } = stripBlockquoteMarkers(lines[i])
    closers.length = bqDepth + 1
    const lengths = closers[bqDepth] ??= { ticks: new Set<number>(), tildes: new Set<number>() }
    const fence = /^[ \t]*(`{3,}|~{3,})(.*)$/.exec(rest)
    if (!fence) continue
    const key = fence[1][0] === '`' ? 'ticks' : 'tildes'
    if (lengths[key].has(fence[1].length)) paired.add(i)
    // An independent example owns its closer. Shorter markers inside a
    // longer fence remain literal. Work is bounded by the marker bytes.
    const closing = !fence[2].trim()
    if (!closing && !/^ {0,3}\S/.test(rest)) continue
    for (let size = 3; size <= fence[1].length; size++) {
      if (closing) lengths[key].add(size)
      else lengths[key].delete(size)
    }
  }
  return paired
}

/**
 * Pure zero-dependency check for whether a Markdown source body contains either
 * block-level `<NextChannel>` or `<Feature>` tags (outside inline code, code fences, and HTML/JSX
 * comments) or fenced-code channel directives (`# next-channel-*`, `// current-channel-*`, etc.).
 * Keeps `validateToc` and `control-plane-blobs` free of external `markdown-it` imports
 * for isolated esbuild contract bundles while enforcing `RETIRE_IN_NEXT_WITH_NEXT_CHANNEL`.
 */
export function hasInlineChannelDirectivesLite(markdown: string): boolean {
  const normalized = markdown.replace(/^\uFEFF/, '').replace(/\r\n|\r/g, '\n')
  const lines = normalized.split('\n')
  let activeFence: { char: '`' | '~'; length: number; bqDepth: number; listIndent: number } | null = null
  let inHtmlComment = false
  let inJsxComment = false

  let paired: Set<number> | undefined
  let blockStart = true
  let listIndent = 0
  let containerDepth = 0
  let previousDepth = 0
  for (const [line, rawLine] of lines.entries()) {
    if (activeFence !== null) {
      const stripped = stripBlockquoteMarkers(rawLine, activeFence.bqDepth)
      // An unclosed fence inside a list ends when prose leaves the item.
      const outdented = activeFence.listIndent > 0 && stripped.rest.trim() &&
        /^[ \t]*/.exec(stripped.rest)![0].replace(/\t/g, '    ').length < activeFence.listIndent
      if (stripped.bqDepth < activeFence.bqDepth || outdented) {
        activeFence = null
      } else {
        const closeMatch = /^[ \t]*(`{3,}|~{3,})[ \t]*$/.exec(stripped.rest)
        if (
          closeMatch &&
          closeMatch[1][0] === activeFence.char &&
          closeMatch[1].length >= activeFence.length
        ) {
          activeFence = null
          blockStart = true
          continue
        }
        if (CHANNEL_DIRECTIVE_PATTERNS.some(pattern => pattern.test(stripped.rest))) {
          return true
        }
        continue
      }
    }

    const { bqDepth, rest } = stripBlockquoteMarkers(rawLine)
    if (bqDepth !== previousDepth) {
      blockStart = true
      listIndent = 0
      previousDepth = bqDepth
    }
    if (!inHtmlComment && !inJsxComment) {
      if (!rest.trim()) {
        blockStart = true
        continue
      }
      // Indentation cannot interrupt a paragraph. Four spaces can also
      // continue a list item or indent children inside an MDX container.
      const indented = /^(?: {4}| {0,3}\t)/.test(rest)
      const code = indented && blockStart && !listIndent && !containerDepth
      const openMatch = /^(?:[ \t]*(?:[-*+]|\d+[.)])[ \t]+)?[ \t]*(`{3,}|~{3,})(.*)$/.exec(rest)
      if (openMatch) {
        const marker = openMatch[1]
        const info = openMatch[2] ?? ''
        const char = marker[0] as '`' | '~'
        if (!(char === '`' && info.includes('`'))) {
          if (indented && !listIndent && !containerDepth) {
            paired ??= pairedFenceLines(lines)
            if (!paired.has(line)) continue
          }
          const item = /^ {0,3}(?:[-*+]|\d+[.)])[ \t]+/.exec(rest)
          const indent = /^[ \t]*/.exec(rest)![0].replace(/\t/g, '    ').length
          const inList = item?.[0].length ?? (indent >= listIndent ? listIndent : 0)
          activeFence = { char, length: marker.length, bqDepth, listIndent: inList }
          continue
        }
      }
      if (code) continue
      if (!indented) listIndent = /^ {0,3}(?:[-*+]|\d+[.)])[ \t]+/.exec(rest)?.[0].length ?? 0
    }

    let visible = ''
    let i = 0
    while (i < rest.length) {
      if (inHtmlComment) {
        const closeAt = rest.indexOf('-->', i)
        if (closeAt < 0) {
          i = rest.length
        } else {
          inHtmlComment = false
          i = closeAt + 3
        }
        continue
      }
      if (inJsxComment) {
        const closeAt = rest.indexOf('*/}', i)
        if (closeAt < 0) {
          i = rest.length
        } else {
          inJsxComment = false
          i = closeAt + 3
        }
        continue
      }
      if (rest.startsWith('<!--', i)) {
        inHtmlComment = true
        i += 4
        continue
      }
      if (rest.startsWith('{/*', i)) {
        inJsxComment = true
        i += 3
        continue
      }
      if (rest[i] === '`') {
        let runEnd = i
        while (runEnd < rest.length && rest[runEnd] === '`') runEnd += 1
        const delimLen = runEnd - i
        let search = runEnd
        let matched = -1
        while (search < rest.length) {
          const tick = rest.indexOf('`', search)
          if (tick < 0) break
          let tickEnd = tick
          while (tickEnd < rest.length && rest[tickEnd] === '`') tickEnd += 1
          if (tickEnd - tick === delimLen) {
            matched = tickEnd
            break
          }
          search = tickEnd
        }
        if (matched >= 0) {
          i = matched
          continue
        }
        visible += rest.slice(i, runEnd)
        i = runEnd
        continue
      }
      visible += rest[i]
      i += 1
    }

    blockStart = !visible.trim() || /^ {0,3}#{1,6}[ \t]/.test(visible)
    for (const tag of visible.matchAll(/<(\/?)(?:[A-Z][\w.-]*|details|div|section|table)\b[^>]*>/g)) {
      if (tag[1]) containerDepth = Math.max(0, containerDepth - 1)
      else if (!tag[0].endsWith('/>')) containerDepth++
    }
    if (/<(?:NextChannel|Feature)(?=$|[\s/>])/.test(visible)) {
      return true
    }
  }

  return false
}

type DeploymentView = 'current' | 'next'

function viewsForChannel(channel: TocChannel): readonly DeploymentView[] {
  if (channel === 'next') return ['next']
  if (channel === 'retire-in-next') return ['current']
  return ['current', 'next']
}

interface MountSlotRecord {
  pageId: string
  target: TocTarget
  channel: TocChannel
  hidden: boolean
  file: string
  line?: number
}

function collectTreeMountedPages(tree: TocTreeDocument): Set<string> {
  const mounted = new Set<string>()
  const walk = (nodes: readonly TocNode[]): void => {
    for (const node of nodes) {
      if (node.kind === 'page') {
        mounted.add(node.page)
      } else if (node.kind === 'group') {
        if (node.index) mounted.add(node.index)
        walk(node.pages)
      }
    }
  }
  for (const section of tree.index.sections) {
    if (section.index) mounted.add(section.index)
    const doc = tree.sections.get(section.file)
    if (doc) walk(doc.pages)
  }
  const releasesMeta = tree.index.extra_sidebars?.releasesSidebar
  if (releasesMeta) {
    const doc = tree.extraSidebars.get(releasesMeta.file)
    if (doc) walk(doc.pages)
  }
  return mounted
}

export function validateToc(input: ValidateTocInput): ValidateTocResult {
  const { tree, inventory, siteAnchors, peerTree, jaLabels } = input
  const checkOrphans = input.checkOrphans !== false
  const site = tree.site
  const errors: TocDiagnostic[] = []
  const warnings: TocDiagnostic[] = []

  // 1. TOC_INDEX_FILE_MISMATCH: strict 1-to-1 correspondence between index.yaml and directory *.yaml files
  const allYamlSet = new Set(tree.allYamlFiles)
  const referencedFiles = new Set<string>()
  for (const section of tree.index.sections) {
    referencedFiles.add(section.file)
    if (!tree.sections.has(section.file) && !allYamlSet.has(section.file)) {
      errors.push(
        tocError(
          'TOC_INDEX_FILE_MISMATCH',
          `Section file "${section.file}" referenced in index.yaml does not exist`,
          { site, file: 'index.yaml' },
          section.line,
        ),
      )
    }
  }
  const releasesMeta = tree.index.extra_sidebars?.releasesSidebar
  if (releasesMeta) {
    referencedFiles.add(releasesMeta.file)
    if (!tree.extraSidebars.has(releasesMeta.file) && !allYamlSet.has(releasesMeta.file)) {
      errors.push(
        tocError(
          'TOC_INDEX_FILE_MISMATCH',
          `Extra sidebar file "${releasesMeta.file}" referenced in index.yaml does not exist`,
          { site, file: 'index.yaml' },
          releasesMeta.line,
        ),
      )
    }
  }
  for (const yamlFile of tree.allYamlFiles) {
    if (yamlFile === 'index.yaml') continue
    if (!referencedFiles.has(yamlFile)) {
      errors.push(
        tocError(
          'TOC_INDEX_FILE_MISMATCH',
          `Unreferenced YAML file "${yamlFile}" is not listed in index.yaml`,
          { site, file: yamlFile },
          1,
        ),
      )
    }
  }

  // Track mounted pages, hidden target mounts, ambiguous owners, and duplicate slug occupancy
  const mountedPages = new Set<string>()
  const reportedAmbiguousPages = new Set<string>()
  const hiddenByTargetPage = new Set<string>()
  const liveByTargetPage = new Set<string>()
  const slotsByTargetPage = new Map<string, MountSlotRecord[]>()
  const linkChecks: Array<{
    file: string
    line?: number
    link: string
    label: string
    targets: readonly TocTarget[]
  }> = []

  const registerPageMount = (params: {
    pageId: string
    file: string
    line?: number
    ownTargets: readonly TocTarget[] | undefined
    parentExplicitTargets: readonly TocTarget[] | undefined
    channel: TocChannel
    hidden: boolean
  }): void => {
    const { pageId, file, line, ownTargets, parentExplicitTargets, channel, hidden } = params
    mountedPages.add(pageId)

    const pageMeta = inventory.pages.get(pageId)
    if (!pageMeta) {
      errors.push(
        tocError(
          'TOC_PAGE_NOT_FOUND',
          `Page "${pageId}" does not exist in ${site} source inventory`,
          { site, file, page: pageId },
          line,
        ),
      )
      return
    }

    if (pageMeta.ambiguousOwners && pageMeta.ambiguousOwners.length > 1) {
      reportedAmbiguousPages.add(pageId)
      errors.push(
        tocError(
          'TOC_PAGE_AMBIGUOUS_OWNER',
          `Page "${pageId}" exists in multiple source trees (${pageMeta.ambiguousOwners.join(', ')})`,
          { site, file, page: pageId },
          line,
        ),
      )
    }

    const pageTargets = resolvePagePublishTargets(pageMeta) ?? []

    // Target narrowing check (TOC_TARGET_EXCEEDS_PAGE)
    const explicitScope = ownTargets ?? parentExplicitTargets
    if (ownTargets !== undefined && parentExplicitTargets !== undefined) {
      const outsideParent = ownTargets.filter(target => !parentExplicitTargets.includes(target))
      if (outsideParent.length > 0) {
        errors.push(
          tocError(
            'TOC_TARGET_EXCEEDS_PAGE',
            `Node targets [${ownTargets.join(', ')}] for page "${pageId}" exceed enclosing group targets [${parentExplicitTargets.join(', ')}]`,
            { site, file, page: pageId },
            line,
          ),
        )
      }
    }
    if (explicitScope !== undefined) {
      const exceeded = explicitScope.filter(target => !pageTargets.includes(target))
      if (exceeded.length > 0) {
        const declaredManuals = pageMeta.publish.map(p => p.manual).join(', ') || 'none'
        errors.push(
          tocError(
            'TOC_TARGET_EXCEEDS_PAGE',
            `Targets [${exceeded.join(', ')}] for page "${pageId}" exceed page.yaml publish targets (${declaredManuals})`,
            { site, file, page: pageId },
            line,
          ),
        )
      }
    }

    const constrained = intersectTargets(parentExplicitTargets, ownTargets)
    const effectiveTargets = constrained !== undefined
      ? constrained.filter(target => pageTargets.includes(target))
      : pageTargets

    // RETIRE_IN_NEXT_WITH_NEXT_CHANNEL
    if (!hidden && channel === 'retire-in-next' && pageMeta.hasNextChannel) {
      errors.push(
        tocError(
          'RETIRE_IN_NEXT_WITH_NEXT_CHANNEL',
          `Page "${pageId}" has effective channel "retire-in-next" but contains block-level <NextChannel> or <Feature> tags or channel code directives`,
          { site, file, page: pageId },
          line,
        ),
      )
    }

    // Duplicate slug / duplicate ownership check per (target, pageId)
    for (const target of effectiveTargets) {
      const slotKey = `${target}:${pageId}`
      if (hidden) hiddenByTargetPage.add(slotKey)
      else liveByTargetPage.add(slotKey)

      const existing = slotsByTargetPage.get(slotKey) ?? []
      const candidate: MountSlotRecord = { pageId, target, channel, hidden, file, line }
      let conflictingPrior: MountSlotRecord | undefined
      for (const prior of existing) {
        if (prior.hidden || candidate.hidden) {
          conflictingPrior = prior
          break
        }
        const priorViews = viewsForChannel(prior.channel)
        const candViews = viewsForChannel(candidate.channel)
        if (priorViews.some(view => candViews.includes(view))) {
          conflictingPrior = prior
          break
        }
      }
      if (conflictingPrior) {
        const manual = targetToManual(target)
        errors.push(
          tocError(
            'TOC_DUPLICATE_SLUG',
            `Duplicate page ownership/slug "${pageId}" for target "${target}" (${manual}) under overlapping channel "${channel}" (previously declared in ${conflictingPrior.file}${conflictingPrior.line ? `:${conflictingPrior.line}` : ''})`,
            { site, file, page: pageId },
            line,
          ),
        )
      }
      existing.push(candidate)
      slotsByTargetPage.set(slotKey, existing)
    }
  }

  const walkNodes = (
    nodes: readonly TocNode[],
    file: string,
    parentPath: string,
    parentExplicitTargets: readonly TocTarget[] | undefined,
    parentChannel: TocChannel,
  ): void => {
    for (const node of nodes) {
      if (node.kind === 'page') {
        registerPageMount({
          pageId: node.page,
          file,
          line: node.line,
          ownTargets: node.targets,
          parentExplicitTargets,
          channel: node.channel ?? parentChannel,
          hidden: node.status === 'hidden',
        })
        continue
      }

      if (node.kind === 'group') {
        if (node.targets !== undefined && parentExplicitTargets !== undefined) {
          const outsideParent = node.targets.filter(target => !parentExplicitTargets.includes(target))
          if (outsideParent.length > 0) {
            errors.push(
              tocError(
                'TOC_TARGET_EXCEEDS_PAGE',
                `Group "${node.group}" targets [${node.targets.join(', ')}] exceed enclosing targets [${parentExplicitTargets.join(', ')}]`,
                { site, file, ...(node.key ? { key: node.key } : {}) },
                node.line,
              ),
            )
          }
        }
        const groupKey = deriveGroupKey(parentPath, node.group, node.key)
        const groupPath = keyToCategoryPath(groupKey)
        const nextExplicitTargets = intersectTargets(parentExplicitTargets, node.targets)
        const channel = node.channel ?? parentChannel
        if (node.index) {
          registerPageMount({
            pageId: node.index,
            file,
            line: node.line,
            ownTargets: undefined,
            parentExplicitTargets: nextExplicitTargets,
            channel,
            hidden: false,
          })
        }
        walkNodes(node.pages, file, groupPath, nextExplicitTargets, channel)
        continue
      }

      // link node
      if (node.targets !== undefined && parentExplicitTargets !== undefined) {
        const outsideParent = node.targets.filter(target => !parentExplicitTargets.includes(target))
        if (outsideParent.length > 0) {
          errors.push(
            tocError(
              'TOC_TARGET_EXCEEDS_PAGE',
              `Link "${node.label}" targets [${node.targets.join(', ')}] exceed enclosing targets [${parentExplicitTargets.join(', ')}]`,
              { site, file, ...(node.key ? { key: node.key } : {}) },
              node.line,
            ),
          )
        }
      }
      const linkTargets = intersectTargets(parentExplicitTargets, node.targets) ?? TOC_TARGETS
      linkChecks.push({
        file,
        line: node.line,
        link: node.link,
        label: node.label,
        targets: linkTargets,
      })
    }
  }

  for (const section of tree.index.sections) {
    const sectionDoc = tree.sections.get(section.file)
    if (!sectionDoc) continue
    const sectionKey = deriveSectionKey(section)
    const sectionPath = keyToCategoryPath(sectionKey)
    if (section.index) {
      registerPageMount({
        pageId: section.index,
        file: 'index.yaml',
        line: section.line,
        ownTargets: undefined,
        parentExplicitTargets: section.targets,
        channel: 'current',
        hidden: false,
      })
    }
    walkNodes(sectionDoc.pages, section.file, sectionPath, section.targets, 'current')
  }

  if (releasesMeta) {
    const releasesDoc = tree.extraSidebars.get(releasesMeta.file)
    if (releasesDoc) {
      const basePath = keyToCategoryPath(releasesMeta.key ?? 'category:tutorials/get-started/release-notes')
      walkNodes(
        releasesDoc.pages,
        releasesMeta.file,
        basePath,
        releasesMeta.targets ?? ['saas'],
        'current',
      )
    }
  }

  // 2. TOC_LINK_TARGET_UNRESOLVED: resolve all in-site shortcut links & anchors
  for (const check of linkChecks) {
    const parsed = classifyTocLink(check.link)
    if (parsed.kind !== 'shortcut') continue
    const targetPageId = parsed.pageId
    if (!targetPageId) {
      errors.push(
        tocError(
          'TOC_LINK_TARGET_UNRESOLVED',
          `Shortcut link "${check.link}" is missing a target page ID`,
          { site, file: check.file },
          check.line,
        ),
      )
      continue
    }

    let decodedAnchor: string | undefined
    if (parsed.anchor !== undefined) {
      if (parsed.anchor.length === 0) {
        errors.push(
          tocError(
            'TOC_LINK_TARGET_UNRESOLVED',
            `Shortcut link "${check.link}" has an empty anchor fragment "#"`,
            { site, file: check.file, page: targetPageId },
            check.line,
          ),
        )
        continue
      }
      try {
        decodedAnchor = decodeURIComponent(parsed.anchor)
      } catch {
        errors.push(
          tocError(
            'TOC_LINK_TARGET_UNRESOLVED',
            `Shortcut link "${check.link}" has a malformed percent-encoded anchor "#${parsed.anchor}"`,
            { site, file: check.file, page: targetPageId },
            check.line,
          ),
        )
        continue
      }
    }

    const pageMeta = inventory.pages.get(targetPageId)
    for (const target of check.targets) {
      const manual = targetToManual(target)
      const route = `${routePrefixForTarget(target)}/${targetPageId}`
      const slotKey = `${target}:${targetPageId}`

      if (hiddenByTargetPage.has(slotKey) && !liveByTargetPage.has(slotKey)) {
        errors.push(
          tocError(
            'TOC_LINK_TARGET_UNRESOLVED',
            `Shortcut link "${check.link}" targets hidden page "${targetPageId}" for target "${target}" (${manual})`,
            { site, file: check.file, page: targetPageId },
            check.line,
          ),
        )
        continue
      }

      const publishedInManual = Boolean(pageMeta?.publish.some(entry => entry.manual === manual))
      const routeEntry = siteAnchors?.routes.get(route)
      if (!publishedInManual && !routeEntry) {
        errors.push(
          tocError(
            'TOC_LINK_TARGET_UNRESOLVED',
            `Shortcut link "${check.link}" target page "${targetPageId}" does not exist for target "${target}" (${manual})`,
            { site, file: check.file, page: targetPageId },
            check.line,
          ),
        )
        continue
      }

      if (parsed.anchor !== undefined && decodedAnchor !== undefined) {
        const anchors = pageMeta?.anchorsByManual?.get(manual) ?? routeEntry?.anchors
        if (
          anchors !== undefined &&
          anchors !== null &&
          !anchors.has(decodedAnchor) &&
          !anchors.has(parsed.anchor)
        ) {
          errors.push(
            tocError(
              'TOC_LINK_TARGET_UNRESOLVED',
              `Shortcut link "${check.link}" anchor "#${decodedAnchor}" does not exist in page "${targetPageId}" for target "${target}" (${manual})`,
              { site, file: check.file, page: targetPageId },
              check.line,
            ),
          )
        }
      }
    }
  }

  // 2b. TOC_PAGE_AMBIGUOUS_OWNER: catch ambiguous owners even on unlisted/unmounted inventory pages
  const sortedInventoryIds = [...inventory.pages.keys()].sort((a, b) => a.localeCompare(b, 'en'))
  for (const pageId of sortedInventoryIds) {
    if (reportedAmbiguousPages.has(pageId)) continue
    const pageMeta = inventory.pages.get(pageId)!
    if (pageMeta.ambiguousOwners && pageMeta.ambiguousOwners.length > 1) {
      reportedAmbiguousPages.add(pageId)
      errors.push(
        tocError(
          'TOC_PAGE_AMBIGUOUS_OWNER',
          `Page "${pageId}" exists in multiple source trees (${pageMeta.ambiguousOwners.join(', ')})`,
          { site, file: 'index.yaml', page: pageId },
          1,
        ),
      )
    }
  }

  // 3. TOC_ORPHAN_PAGE: Git-authored pages must be mounted in toc/ unless `unlisted: true`
  if (checkOrphans) {
    for (const pageId of sortedInventoryIds) {
      const pageMeta = inventory.pages.get(pageId)!
      if (pageMeta.owner === 'dev-fallback') continue
      if (pageMeta.unlisted) continue
      if (!mountedPages.has(pageId)) {
        errors.push(
          tocError(
            'TOC_ORPHAN_PAGE',
            `Source page "${pageId}" (${pageMeta.owner}) is not mounted in toc/${site}/guides/ and is not marked unlisted: true`,
            { site, file: 'index.yaml', page: pageId },
            1,
          ),
        )
      }
    }
  }

  // 3b. TOC_DUPLICATE_KEY: catch duplicate compiled category/link sidebar keys per target before production Fetch
  // (Doc slug/output-stem ambiguity is owned separately by TOC_DUPLICATE_SLUG and PUBLISHED_OUTPUT_OWNERSHIP_AMBIGUOUS.)
  const compiled = compileToc({ tree, inventory }, errors)
  const compiledSidebars: Array<{ sidebarName: string; items: readonly SidebarItem[] }> = [
    { sidebarName: 'guides', items: compiled.guidesSidebar },
    { sidebarName: 'guides-byoc', items: compiled.guidesByocSidebar },
    { sidebarName: 'releasesSidebar', items: compiled.releasesSidebar },
  ]
  for (const { sidebarName, items } of compiledSidebars) {
    const seenKeys = new Map<string, { location: string }>()
    const walkCompiled = (nodes: readonly SidebarItem[], trail: readonly string[]): void => {
      for (const item of nodes) {
        const itemLabel = 'label' in item ? item.label : item.value
        const location = [...trail, itemLabel].join(' > ')
        if ((item.type === 'category' || item.type === 'link') && item.key) {
          const prior = seenKeys.get(item.key)
          if (prior) {
            errors.push(
              tocError(
                'TOC_DUPLICATE_KEY',
                `Duplicate compiled sidebar key "${item.key}" in ${sidebarName} at "${location}" (first seen at "${prior.location}"); add an explicit unique "key:" to disambiguate`,
                { site, file: 'index.yaml', key: item.key },
              ),
            )
          } else {
            seenKeys.set(item.key, { location })
          }
        }
        if (item.type === 'category') {
          walkCompiled(item.items, [...trail, item.label])
        }
      }
    }
    walkCompiled(items, [])
  }

  // 4. Non-blocking cross-locale EN <-> ZH diff report
  if (peerTree) {
    const peerMounted = collectTreeMountedPages(peerTree)
    const missingInPeer = [...mountedPages].filter(id => !peerMounted.has(id)).sort((a, b) => a.localeCompare(b, 'en'))
    const extraInPeer = [...peerMounted].filter(id => !mountedPages.has(id)).sort((a, b) => a.localeCompare(b, 'en'))
    if (missingInPeer.length > 0) {
      warnings.push(
        tocWarning(
          'TOC_CROSS_LOCALE_DIFF',
          `${missingInPeer.length} page(s) mounted in ${site} TOC are absent from ${peerTree.site} TOC: ${missingInPeer.slice(0, 10).join(', ')}${missingInPeer.length > 10 ? ` (+${missingInPeer.length - 10} more)` : ''}`,
          { site, file: 'index.yaml' },
        ),
      )
    }
    if (extraInPeer.length > 0) {
      warnings.push(
        tocWarning(
          'TOC_CROSS_LOCALE_DIFF',
          `${extraInPeer.length} page(s) mounted in ${peerTree.site} TOC are absent from ${site} TOC: ${extraInPeer.slice(0, 10).join(', ')}${extraInPeer.length > 10 ? ` (+${extraInPeer.length - 10} more)` : ''}`,
          { site, file: 'index.yaml' },
        ),
      )
    }
  }

  // 5. Non-blocking ja-JP sidebar label coverage warning (for EN)
  if (site === 'en' && jaLabels) {
    const coverage = checkJaSidebarLabelCoverage(
      {
        guidesSidebar: compiled.guidesSidebar,
        guidesByocSidebar: compiled.guidesByocSidebar,
        releasesSidebar: compiled.releasesSidebar,
      },
      jaLabels,
    )
    const seenKeys = new Set<string>()
    for (const gap of coverage.missing) {
      if (seenKeys.has(gap.key)) continue
      seenKeys.add(gap.key)
      warnings.push(
        tocWarning(
          'TOC_JA_LABEL_MISSING',
          `Missing ja-JP sidebar label for ${gap.type} key "${gap.key}" (English: "${gap.englishLabel}") in config/translation/ja-JP-sidebar-labels.json`,
          { site: 'en', key: gap.key },
        ),
      )
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    mountedPages: [...mountedPages].sort((a, b) => a.localeCompare(b, 'en')),
  }
}
