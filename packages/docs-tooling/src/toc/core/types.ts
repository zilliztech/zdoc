export type TocSite = 'en' | 'zh-CN'
export type TocTarget = 'saas' | 'paas'
export type TocManual = 'guides' | 'guides-byoc'
export type TocChannel = 'current' | 'next' | 'retire-in-next'
export type TocPageOwner = 'shared-docs' | 'cloud-docs' | 'localized-docs' | 'dev-fallback'
export type TocDiagnosticSeverity = 'error' | 'warning'

export const TOC_SITES: readonly TocSite[] = ['en', 'zh-CN']
export const TOC_TARGETS: readonly TocTarget[] = ['saas', 'paas']
export const TOC_CHANNELS: readonly TocChannel[] = ['current', 'next', 'retire-in-next']

export function targetToManual(target: TocTarget): TocManual {
  return target === 'paas' ? 'guides-byoc' : 'guides'
}

export function manualToTarget(manual: TocManual): TocTarget {
  return manual === 'guides-byoc' ? 'paas' : 'saas'
}

export function routePrefixForTarget(target: TocTarget): string {
  return target === 'paas' ? '/docs/byoc' : '/docs'
}

export interface TocDiagnostic {
  code: string
  severity: TocDiagnosticSeverity
  message: string
  file?: string
  line?: number
  site?: TocSite
  page?: string
  key?: string
}

export interface TocDiagnosticContext {
  file?: string
  site?: TocSite
  page?: string
  key?: string
}

export function tocError(
  code: string,
  message: string,
  context: TocDiagnosticContext = {},
  line?: number,
): TocDiagnostic {
  return {
    code,
    severity: 'error',
    message,
    ...(context.file !== undefined ? { file: context.file } : {}),
    ...(line !== undefined ? { line } : {}),
    ...(context.site !== undefined ? { site: context.site } : {}),
    ...(context.page !== undefined ? { page: context.page } : {}),
    ...(context.key !== undefined ? { key: context.key } : {}),
  }
}

export function tocWarning(
  code: string,
  message: string,
  context: TocDiagnosticContext = {},
  line?: number,
): TocDiagnostic {
  return {
    code,
    severity: 'warning',
    message,
    ...(context.file !== undefined ? { file: context.file } : {}),
    ...(line !== undefined ? { line } : {}),
    ...(context.site !== undefined ? { site: context.site } : {}),
    ...(context.page !== undefined ? { page: context.page } : {}),
    ...(context.key !== undefined ? { key: context.key } : {}),
  }
}

export function formatTocDiagnostic(diagnostic: TocDiagnostic): string {
  const prefix = diagnostic.severity === 'warning' ? 'WARNING' : 'ERROR'
  const locationParts: string[] = []
  if (diagnostic.site) locationParts.push(diagnostic.site)
  if (diagnostic.file) {
    locationParts.push(diagnostic.line ? `${diagnostic.file}:${diagnostic.line}` : diagnostic.file)
  }
  const location = locationParts.length > 0 ? ` [${locationParts.join(' ')}]` : ''
  return `${prefix}${location} ${diagnostic.code}: ${diagnostic.message}`
}

export interface TocIndexSection {
  group: string
  file: string
  key?: string
  targets?: readonly TocTarget[]
  collapsed?: boolean
  icon?: string
  index?: string
  line?: number
}

export interface TocExtraSidebarEntry {
  file: string
  key?: string
  label?: string
  targets?: readonly TocTarget[]
  line?: number
}

export interface TocExtraSidebars {
  releasesSidebar?: TocExtraSidebarEntry
}

export interface TocIndexDocument {
  schema_version: 1
  sections: readonly TocIndexSection[]
  extra_sidebars?: TocExtraSidebars
}

export interface TocPageNode {
  kind: 'page'
  page: string
  label?: string
  targets?: readonly TocTarget[]
  status?: 'hidden'
  channel?: TocChannel
  feature?: string
  retired_by?: string
  key?: string
  nav_only?: boolean
  line?: number
}

export interface TocGroupNode {
  kind: 'group'
  group: string
  pages: readonly TocNode[]
  key?: string
  index?: string
  icon?: string
  collapsed?: boolean
  targets?: readonly TocTarget[]
  channel?: TocChannel
  line?: number
}

export interface TocLinkNode {
  kind: 'link'
  label: string
  link: string
  key?: string
  targets?: readonly TocTarget[]
  channel?: TocChannel
  line?: number
}

export type TocNode = TocPageNode | TocGroupNode | TocLinkNode

export interface TocSectionDocument {
  schema_version: 1
  file: string
  pages: readonly TocNode[]
}

export interface TocTreeDocument {
  site: TocSite
  index: TocIndexDocument
  sections: ReadonlyMap<string, TocSectionDocument>
  extraSidebars: ReadonlyMap<string, TocSectionDocument>
  allYamlFiles: readonly string[]
}

export interface TocPagePublishEntry {
  manual: TocManual
  path: string
}

export interface TocPageMetadata {
  pageId: string
  owner: TocPageOwner
  ambiguousOwners?: readonly TocPageOwner[]
  publish: readonly TocPagePublishEntry[]
  title?: string
  defaultLabel?: string
  unlisted?: boolean
  hasNextChannel?: boolean
  token?: string
  anchorsByManual?: ReadonlyMap<TocManual, ReadonlySet<string> | null>
}

export interface TocPageInventory {
  site: TocSite
  pages: ReadonlyMap<string, TocPageMetadata>
}

export interface TocSiteRouteEntry {
  route: string
  anchors: ReadonlySet<string> | null
}

export interface TocSiteAnchorIndex {
  routes: ReadonlyMap<string, TocSiteRouteEntry>
}

export interface SidebarCustomProps {
  channel?: 'next' | 'retire-in-next'
  navOnly?: boolean
  icon?: string
}

export interface SidebarDocItem {
  type: 'doc'
  id: string
  label: string
  key?: string
  customProps?: SidebarCustomProps
}

export interface SidebarLinkItem {
  type: 'link'
  href: string
  label: string
  key?: string
  customProps?: SidebarCustomProps
}

export interface SidebarHtmlItem {
  type: 'html'
  value: string
  defaultStyle?: boolean
  className?: string
  key?: string
  customProps?: SidebarCustomProps
}

export interface SidebarCategoryItem {
  type: 'category'
  label: string
  key?: string
  link?: { type: 'doc'; id: string }
  collapsed?: boolean
  items: SidebarItem[]
  customProps?: SidebarCustomProps
}

export type SidebarItem = SidebarDocItem | SidebarLinkItem | SidebarCategoryItem | SidebarHtmlItem

export interface TocCompiledPageBinding {
  pageId: string
  target: TocTarget
  manual: TocManual
  docId: string
  route: string
  label: string
  channel: TocChannel
  navOnly: boolean
  hidden: boolean
  isCategoryIndex: boolean
  key: string
  sectionFile: string
}

export interface TocExpectedChannelRoutes {
  nextRoutes: string[]
  retiredRoutes: string[]
}

export interface TocCompileResult {
  site: TocSite
  guidesSidebar: SidebarItem[]
  guidesByocSidebar: SidebarItem[]
  releasesSidebar: SidebarItem[]
  pageBindings: TocCompiledPageBinding[]
  expectedChannelRoutes: TocExpectedChannelRoutes
}
