import { DEFAULT_CLOUD_BETA_VALUES } from '../cloud-docs/adapters/fs-reader.ts'
import { parseCloudPageConfig } from '../cloud-docs/core/config.ts'
import { sha256Hex, type CloudReleaseChannel } from '../cloud-docs/core/types.ts'
import { decode, pinnedCatalog, readGit } from './git-reader.ts'
import { parseFeatureBlocks } from '../features/parser.ts'
import { projectFeatures } from '../features/project.ts'
import type { FeatureCatalog } from '../features/schema.ts'
import { validateChannelTags, validateSourceShell } from '../localized-docs/core/assemble.ts'
import { maskCodeAndCommentsWithRanges, stripBlockquotePrefix } from '../localized-docs/core/ui-tags.ts'
import { parseYaml } from '../shared-docs/core/yaml.ts'
import { createTocIdFactory, parsePageYamlMeta } from '../toc/adapters/control-plane-blobs.ts'
import { decodeGitBlobs } from '../toc/adapters/git-blobs.ts'
import { compileToc, intersectTargets } from '../toc/core/compile.ts'
import { buildTocControlPlaneView } from '../toc/core/control-plane.ts'
import { classifyTocLink, isSafeSectionFileName, isValidTocPageId, parseTocIndexYaml, parseTocSectionYaml } from '../toc/core/schema.ts'
import { manualToTarget, targetToManual, TOC_TARGETS } from '../toc/core/types.ts'
import type { TocCompileResult, TocNode, TocPageMetadata, TocSectionDocument, TocTarget, TocTreeDocument } from '../toc/core/types.ts'
import { CHANNEL_DIRECTIVE_PATTERNS, validateToc } from '../toc/core/validate-toc.ts'
import type { GuideScan, GuideSource, ScanIssue } from './types.ts'

const cloud = 'cloud-docs/guides/pages/'
const shared = 'shared-docs/guides/pages/'
const toc = 'toc/en/guides/'
type Binding = GuideSource['bindings'][number]

function snapshot(root: string, master: string, issues: ScanIssue[]) {
  const pages = new Set<string>()
  const files = new Map<string, string>()
  const blobs: { path: string; oid: string }[] = []
  const listing = readGit(root, ['ls-tree', '-rz', master, '--', cloud, shared, toc])
  for (const row of decode(listing).split('\0').filter(Boolean)) {
    const [, mode, oid, path] = /^(\d+) blob ([0-9a-f]{40})\t([^\t\n]+)$/u.exec(row) ?? []
    if (!path) {
      issues.push({ file: 'guides', reason: 'Invalid Guides tree entry' })
      continue
    }
    if (path.startsWith(toc)) {
      const name = path.slice(toc.length)
      if (name !== 'index.yaml' && !isSafeSectionFileName(name)) {
        issues.push({ file: toc, reason: 'Unexpected navigation path' })
        continue
      }
    } else {
      const isCloud = path.startsWith(cloud)
      const [page, name, extra] = path.slice(isCloud ? cloud.length : shared.length).split('/')
      // Shared page ownership is needed to distinguish a broken mount from an out-of-scope page.
      if (!isCloud && (extra || name !== 'page.yaml')) continue
      if (!isValidTocPageId(page) || extra || !['source.md', 'page.yaml'].includes(name)) {
        issues.push({ file: isCloud ? cloud : shared, reason: 'Unexpected Guides source path' })
        continue
      }
      if (isCloud) pages.add(page)
    }
    if (mode !== '100644') {
      issues.push({ file: path, reason: 'Expected a regular Git source file' })
      continue
    }
    blobs.push({ path, oid })
  }
  for (let i = 0; i < blobs.length; i += 64) {
    const batch = blobs.slice(i, i + 64)
    const raw = readGit(root, ['cat-file', '--batch'], batch.map(item => item.oid + '\n').join(''))
    for (const { path, bytes } of decodeGitBlobs(raw, batch)) {
      try {
        if (bytes.includes(0)) throw new Error()
        files.set(path, decode(bytes))
      } catch {
        issues.push({ file: path, reason: 'Invalid source text' })
      }
    }
  }
  return { pages, files }
}

function scanBody(file: string, source: string, catalog: FeatureCatalog) {
  const shell = validateSourceShell(source, { file })
  if ('errors' in shell) throw new Error(shell.errors[0].code)
  const { bodyText: body, bodyStart } = shell
  if (!body.trim()) throw new Error('EMPTY_SOURCE')
  const errors = validateChannelTags(body, undefined, { file })
  if (errors.length) throw new Error(errors[0].code)
  const projection = projectFeatures(body, catalog, 'en')
  const { featureIds } = projection
  const activeFeatures = { current: featureIds.filter(id => catalog.get(id)?.stage === 'current'), next: featureIds }
  const bindings: Binding[] = []
  const line = (offset: number) => bodyStart + body.slice(0, offset).split('\n').length
  if (featureIds.length) {
    const { masked } = maskCodeAndCommentsWithRanges(body)
    for (const block of parseFeatureBlocks(body, masked, catalog, 'en')) {
      if (block.feature.stage === 'next') {
        bindings.push({ kind: 'feature', file, feature: block.feature.id, line: line(block.start) })
      }
      if (block.successor?.feature.stage === 'next') {
        // The validated grammar places the named Next branch last.
        const branch = [...masked.slice(block.start, block.end).matchAll(/<Next(?=\s|>)/gu)].at(-1)!
        bindings.push({ kind: 'feature', file, feature: block.successor.feature.id, line: line(block.start + branch.index) })
      }
    }
  } else if (body.includes('<NextChannel') || body.includes('-channel-')) {
    const { masked, fenceRanges } = maskCodeAndCommentsWithRanges(body)
    for (const match of masked.matchAll(/<NextChannel(?=\s)/gu)) {
      bindings.push({ kind: 'NextChannel', file, line: line(match.index) })
    }
    for (const fence of fenceRanges) {
      for (let i = fence.start + 1; i < (fence.closed ? fence.end : fence.end + 1); i++) {
        const code = stripBlockquotePrefix(shell.lines[bodyStart + i], fence.bqDepth).rest
        if (!code.includes('-channel-end') && CHANNEL_DIRECTIVE_PATTERNS.some(pattern => pattern.test(code))) {
          bindings.push({ kind: 'code-directive', file, line: bodyStart + i + 1 })
        }
      }
    }
    bindings.sort((a, b) => a.line! - b.line!)
  }
  return { bindings, activeFeatures, sourceSha256: sha256Hex(source), projection }
}

// A broken release binding fails the whole section parser. Revalidate siblings
// independently in that case, keeping original lines and all enclosing groups.
function recoverNodes(file: string, text: string, catalog: FeatureCatalog): TocNode[] {
  const parsed = parseYaml(text, 'TOC_YAML_SYNTAX_INVALID', { file })
  if ('errors' in parsed) return []
  const { document } = parsed
  const section = document.value as { pages?: unknown }
  if (!Array.isArray(section?.pages)) return []
  const shell = parseTocSectionYaml(file, JSON.stringify({ ...section, pages: [] }), { site: 'en' }, catalog)
  if ('errors' in shell) return []
  function visit(list: unknown, path: (string | number)[]): TocNode[] {
    if (!Array.isArray(list)) return []
    return list.flatMap((raw, index) => {
      const children = raw?.group && Array.isArray(raw.pages) ? raw.pages : undefined
      const node = children ? { ...raw, pages: [] } : raw
      const result = parseTocSectionYaml(file, JSON.stringify({ pages: [node] }), { site: 'en' }, catalog)
      if ('errors' in result) return []
      const item = result.section.pages[0]
      const location = [...path, index]
      item.line = document.line(location)
      if (item.kind === 'group') item.pages = visit(children, [...location, 'pages'])
      return [item]
    })
  }
  return visit(section.pages, ['pages'])
}

function navigation(files: Map<string, string>, catalog: FeatureCatalog, issues: ScanIssue[]) {
  const parsedIndex = parseTocIndexYaml(files.get(toc + 'index.yaml') ?? '', { site: 'en', file: 'index.yaml' })
  if ('errors' in parsedIndex) {
    issues.push({ file: toc + 'index.yaml', reason: parsedIndex.errors[0].code })
    return
  }
  const { index } = parsedIndex
  const sections = new Map<string, TocSectionDocument>()
  const extraSidebars = new Map<string, TocSectionDocument>()
  const allYamlFiles = [...files.keys()].filter(path => path.startsWith(toc)).map(path => path.slice(toc.length))
  for (const name of allYamlFiles) {
    if (name === 'index.yaml') continue
    const extra = index.extra_sidebars?.releasesSidebar?.file === name
    if (!extra && !index.sections.some(item => item.file === name)) continue
    const file = toc + name
    const text = files.get(file)!
    const result = parseTocSectionYaml(name, text, { site: 'en' }, catalog)
    const target = extra ? extraSidebars : sections
    if ('section' in result) {
      target.set(name, result.section)
      continue
    }
    for (const { code, line } of result.errors) issues.push({ file, reason: `${code} at line ${line}` })
    if (!result.errors.some(error => error.code === 'TOC_YAML_SYNTAX_INVALID')) {
      target.set(name, { schema_version: 1, file: name, pages: recoverNodes(name, text, catalog) })
    }
  }
  return { site: 'en', index, sections, extraSidebars, allYamlFiles } satisfies TocTreeDocument
}

// A shared receipt has one channel, but the compiler gates each product route
// independently and keeps paired moves and navigation-only retirements live.
export function productRoutes(compiled: TocCompileResult) {
  const next = new Set(compiled.expectedChannelRoutes.nextRoutes)
  const retired = new Set(compiled.expectedChannelRoutes.retiredRoutes)
  const routes = new Map<string, Partial<Record<TocTarget, CloudReleaseChannel>>>()
  for (const { pageId, target, route, hidden } of compiled.pageBindings) {
    if (hidden) continue
    const products = routes.get(pageId) ?? {}
    products[target] = next.has(route) ? 'next' : retired.has(route) ? 'retire-in-next' : null
    routes.set(pageId, products)
  }
  return routes
}

// Trace each gated route to the author declaration, including inherited gates.
// An inferred channel must not turn a native feature into a legacy gate.
function pageBindings(tree: TocTreeDocument, routes: ReturnType<typeof productRoutes>) {
  const gates = new Map<string, Binding[]>()
  // Only authored page keys can survive a slug and publish-path rename.
  // Compiled bindings also contain automatically generated doc and group keys.
  const keyOwners = new Map<string, Set<string>>()
  function visit(file: string, nodes: readonly TocNode[], scope?: readonly TocTarget[], parent?: Binding, prefix = '') {
    for (const [index, node] of nodes.entries()) {
      const tocNode = prefix + '/pages/' + index
      if (node.kind === 'page' && node.key) {
        const owners = keyOwners.get(node.key) ?? new Set<string>()
        owners.add(node.page)
        keyOwners.set(node.key, owners)
      }
      const targets = intersectTargets(scope, node.targets) ?? TOC_TARGETS
      // A shortcut inherits the group channel without a page binding. A
      // paired move may preserve the route while changing its navigation.
      if (node.kind === 'link') {
        if (!node.channel && parent?.tocChannel === 'next' && targets.length) {
          const link = classifyTocLink(node.link)
          const name = link.kind === 'shortcut' && link.pageId ? link.pageId : tocNode
          ;(parent.tocNavigationPeers ??= []).push(name)
        }
        continue
      }
      if (node.kind === 'page' && node.status === 'hidden') continue
      const { line, channel } = node
      let gate = parent
      if (channel === 'current') gate = undefined
      else if (node.kind === 'page' && node.feature) gate = { kind: 'feature', file, line, feature: node.feature }
      else if (node.kind === 'page' && node.retired_by) gate = { kind: 'retired_by', file, line, feature: node.retired_by }
      else if (channel) {
        gate = { kind: 'channel', file, line, tocNode, tocChannel: channel }
        if (parent?.tocNode && parent.tocChannel) {
          gate.tocParents = [...(parent.tocParents ?? []), { tocNode: parent.tocNode, channel: parent.tocChannel }]
        }
      }
      const page = node.kind === 'page' ? node.page : node.index
      if (page && gate) {
        if (gate.tocChannel === 'next' && targets.some(target => routes.get(page)?.[target] === null)) {
          ;(gate.tocNavigationPeers ??= []).push(page)
        }
        const active = targets.filter(target => routes.get(page)?.[target])
        if (active.length) {
          // All inheriting mounts reference the same declaration. A child
          // override has its own scope and only depends on this one.
          if (gate.kind === 'channel') {
            gate.tocManuals = [...new Set([...(gate.tocManuals ?? []), ...active.map(targetToManual)])]
          }
          gates.set(page, [...(gates.get(page) ?? []), gate])
        }
      }
      if (node.kind === 'group') visit(file, node.pages, targets, gate, tocNode)
    }
  }
  for (const { file, targets } of tree.index.sections) {
    visit(toc + file, tree.sections.get(file)?.pages ?? [], targets)
  }
  // compileToc mounts the releases sidebar for just one product.
  const releases = tree.index.extra_sidebars?.releasesSidebar
  if (releases) {
    visit(toc + releases.file, tree.extraSidebars.get(releases.file)?.pages ?? [], [releases.targets?.[0] ?? 'saas'])
  }
  return { gates, keyOwners }
}

function scanCloudPages(inputs: ReturnType<typeof snapshot>, catalog: FeatureCatalog, issues: ScanIssue[]) {
  const { files, pages } = inputs
  const metadata = new Map<string, TocPageMetadata>()
  for (const [file, text] of files) {
    if (!file.startsWith(shared)) continue
    const pageId = file.slice(shared.length).split('/')[0]
    metadata.set(pageId, { pageId, owner: 'shared-docs', publish: parsePageYamlMeta(text).publish })
  }
  const candidates: GuideSource[] = []
  const projections = new Map<string, ReturnType<typeof projectFeatures>>()
  for (const page of [...pages].sort()) {
    const config = cloud + page + '/page.yaml'
    const file = cloud + page + '/source.md'
    const missing = [config, file].filter(path => !files.has(path))
    for (const path of missing) {
      if (!issues.some(issue => issue.file === path)) issues.push({ file: path, reason: 'Missing source file' })
    }
    if (missing.length) continue
    const parsed = parseCloudPageConfig(page, files.get(config)!, { betaValues: DEFAULT_CLOUD_BETA_VALUES })
    if ('errors' in parsed) {
      issues.push({ file: config, reason: parsed.errors[0].code })
      continue
    }
    const { publish } = parsed.config
    const meta: TocPageMetadata = { pageId: page, owner: 'cloud-docs', publish }
    if (metadata.has(page)) meta.ambiguousOwners = ['cloud-docs', 'shared-docs']
    metadata.set(page, meta)
    try {
      const { projection, ...body } = scanBody(file, files.get(file)!, catalog)
      projections.set(page, projection)
      meta.hasNextChannel = Boolean(body.bindings.length || body.activeFeatures.next.length)
      candidates.push({ page, file, publish, channel: null, ...body })
    } catch (error) {
      const reason = error instanceof Error && error.message.match(/^[A-Z][A-Z_]+(?=:|$)/u)?.[0]
      issues.push({ file, reason: reason || 'Invalid Cloud source' })
    }
  }
  return { candidates, metadata, projections }
}

export function scanGuides(root: string, master: string, includePages: ReadonlySet<string> | 'all' = new Set()): GuideScan {
  return guideSnapshot(root, master, includePages).scan
}

export type GuideSelection = { features: Set<string>; nodes: Set<string> }

// Work on a fresh parse. Deleting an explicit channel reveals its inherited
// parent, exactly as removing the corresponding YAML key would.
function applySelection(tree: TocTreeDocument, nodes: Set<string>) {
  function visit(file: string, list: readonly TocNode[], prefix = '') {
    for (const [index, node] of list.entries()) {
      const path = prefix + '/pages/' + index
      if (node.channel === 'next' && nodes.has(file + '#' + path)) delete node.channel
      if (node.kind === 'group') visit(file, node.pages, path)
    }
  }
  for (const [file, section] of [...tree.sections, ...tree.extraSidebars]) visit(toc + file, section.pages)
}

/** Local comparison only. Keep projected Markdown out of the serializable inventory. */
export function guideSnapshot(root: string, master: string, includePages: ReadonlySet<string> | 'all' = 'all',
  selection?: GuideSelection) {
  let catalog: FeatureCatalog
  try {
    catalog = pinnedCatalog(root, master)
    if (selection?.features.size) {
      const promoted = new Map(catalog)
      for (const [id, feature] of catalog) {
        if (selection.features.has(id)) promoted.set(id, { ...feature, stage: 'current' })
      }
      catalog = promoted
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('FEATURE_')) throw new Error('Invalid pinned feature catalog')
    throw new Error('Expected an exact master commit')
  }
  const issues: ScanIssue[] = []
  const sources: GuideSource[] = []
  let inputs: ReturnType<typeof snapshot>
  try {
    inputs = snapshot(root, master, issues)
  } catch {
    throw new Error('Could not read pinned English Guides inputs')
  }
  const { pages, files } = inputs
  const result = { pagesScanned: pages.size, sources, issues }
  if (!pages.size) issues.push({ file: cloud, reason: 'Missing English Cloud Guides' })
  const { candidates, metadata, projections } = scanCloudPages(inputs, catalog, issues)
  const tree = navigation(files, catalog, issues)
  if (!tree) return { scan: result, pages, projections, view: undefined }
  if (selection) applySelection(tree, selection.nodes)
  const inventory = { site: 'en' as const, pages: metadata }
  const invalid = new Set<string>()
  for (const { file, line, code, page } of validateToc({ tree, inventory, checkOrphans: false }).errors) {
    if (code === 'TOC_PAGE_NOT_FOUND' && page && pages.has(page)) continue
    if (page && isValidTocPageId(page) && code !== 'TOC_LINK_TARGET_UNRESOLVED') invalid.add(page)
    const detail = page && isValidTocPageId(page) ? ' for ' + page : ''
    issues.push({ file: toc + (file ?? 'index.yaml'), reason: code + detail + (line ? ' at line ' + line : '') })
  }
  const compiled = compileToc({ tree, inventory }, [])
  const view = buildTocControlPlaneView({ tree, inventory, compiled, idFactory: createTocIdFactory() })
  const routes = productRoutes(compiled)
  const { gates, keyOwners } = pageBindings(tree, routes)
  for (const source of candidates) {
    const entry = view.pagesById.get(source.page)
    if (invalid.has(source.page) || entry?.hidden) continue
    if (!entry) {
      if (source.bindings.length) issues.push({ file: source.file, reason: 'No active TOC mount' })
      continue
    }
    source.channel = entry.channel === 'current' ? null : entry.channel
    source.publish = source.publish.flatMap(target => {
      const routeChannel = routes.get(source.page)?.[manualToTarget(target.manual)]
      if (routeChannel === undefined) return [] // Not mounted for this manual.
      return [routeChannel === source.channel ? target : { ...target, routeChannel }]
    })
    source.bindings.unshift(...(gates.get(source.page) ?? []))
    if (source.bindings.length || includePages === 'all' || includePages.has(source.page)) sources.push(source)
  }
  // The TOC covers more than the Cloud inventory. Keep the missing peers on
  // their shared switch so a claim cannot silently release a shared guide or
  // a Cloud page omitted because its own inputs could not be verified.
  const included = new Set(sources.map(source => source.page))
  for (const [page, bindings] of gates) {
    if (included.has(page)) continue
    const target = (metadata.get(page)?.owner === 'shared-docs' ? 'en/shared/' : 'en/cloud/') + page
    for (const binding of bindings) {
      if (binding.kind === 'channel') (binding.tocExternalPages ??= []).push(target)
    }
  }
  return { scan: result, pages, projections, view, keyOwners }
}
