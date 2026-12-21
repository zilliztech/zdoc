import type { FeatureCatalog } from '../../features/schema.ts'
import { createHash } from 'node:crypto'
import type {
  Channel,
  DiagnosticContext,
  PageMetadata as SharedPageMetadata,
  SharedDocsError,
  Variables,
} from '../../shared-docs/core/types.ts'
import type { AdaptedPage, TabsRules } from '../../shared-docs/core/site/types.ts'
import type { ProductNameRules } from '../../shared-docs/core/product-names/types.ts'
import type { PreprocessDependencySummary, UiTagMatch } from '../../localized-docs/core/types.ts'

export type { Channel, DiagnosticContext, SharedDocsError, Variables }

export type CloudDisplayedSidebar = 'default' | 'releasesSidebar'

export interface PageMetadata extends SharedPageMetadata {
  displayed_sidebar?: CloudDisplayedSidebar
}

export type CloudManual = 'guides' | 'guides-byoc'

export type CloudReleaseChannel = null | 'next' | 'retire-in-next'

export interface CloudPublishTarget {
  manual: CloudManual
  path: string
}

export interface CloudLegacyFeishu {
  doc_token: string
  migrated_from_dev_sha?: string
}

export interface CloudPageConfig {
  schema_version: 1
  publish: CloudPublishTarget[]
  metadata?: PageMetadata
  legacy_feishu?: CloudLegacyFeishu
}

export interface CloudDocsError {
  code: string
  message: string
  file?: string
  /** One-based source line. */
  line?: number
  detail?: unknown
  page?: string
  channel?: Channel | 'both'
  fix?: string
}

export interface CloudChannelProjection {
  currentMarkdown: string
  nextMarkdown: string
  hasChannelDiff: boolean
}

export interface PublishPathChangeWarning {
  code: 'PUBLISH_PATH_CHANGED'
  manual: CloudManual
  previousPath: string
  currentPath: string
  jaJpImpact: {
    previousJaPath: string
    currentJaPath: string
  }
  message: string
}

export interface ZdocSiteRoute {
  route: string
  anchors: ReadonlySet<string> | null
}

export interface ZdocSiteIndex {
  routes: ReadonlyMap<string, ZdocSiteRoute>
  redirects?: ReadonlyMap<string, string>
}

export interface ImageAllowlistConfig {
  imageBedUrl?: string
  allowedOrigins?: readonly string[]
}

export interface CloudPreprocessResult {
  ok: boolean
  content: string | null
  errors: {
    code: string
    message: string
    file?: string
    line?: number
    detail?: unknown
  }[]
  dependencies: PreprocessDependencySummary
  engine: { name: string; version: string }
}

export interface CloudPreprocessAdapter {
  preprocess(input: {
    content: string
    variables: Variables
    sourceName?: string
  }): Promise<CloudPreprocessResult> | CloudPreprocessResult
}

export interface CloudMdxAdapter {
  toMdx(
    adapted: AdaptedPage,
    context: DiagnosticContext,
    options?: { preserveFrontMatter?: boolean },
  ): Promise<{ mdx: string } | { errors: SharedDocsError[] }>
}

export interface CloudCompileAdapters {
  preprocessAdapter: CloudPreprocessAdapter
  mdxAdapter: CloudMdxAdapter
  filterCodeVariants(content: string, targets: string): string
  addLegacyCloudAnchors(page: AdaptedPage): AdaptedPage
  aliasChannelHeadings(current: AdaptedPage, next: AdaptedPage, errors: readonly SharedDocsError[]): AdaptedPage | undefined
}

export interface CloudPageReceiptOutput {
  manual: CloudManual
  path: string
  sha256: string
  channels: {
    current_sha256: string
    next_sha256: string
  }
}

export interface CloudPageReceipt {
  schema_version: 1
  page_id: string
  master_sha: string | null
  dev_commit: string | null
  channel: CloudReleaseChannel
  source_sha256: string
  shared_config_sha256: string
  active_features?: { current: string[]; next: string[] }
  outputs: CloudPageReceiptOutput[]
  legacy_feishu_doc_token?: string
}

export interface CloudCompiledManualOutput {
  manual: CloudManual
  publishPath: string
  devOutputPath: string
  mdx: string
  sha256: string
  channels: {
    currentSha256: string
    nextSha256: string
  }
  notices: CloudDocsError[]
  imageUrls: string[]
}

export interface CloudCompiledPage {
  pageId: string
  config: CloudPageConfig
  hasChannelDiff: boolean
  outputs: CloudCompiledManualOutput[]
  receipt: CloudPageReceipt
  uiTags: UiTagMatch[]
  notices: CloudDocsError[]
  imageUrls: string[]
  dependencies: {
    fragments: PreprocessDependencySummary['fragments']
    variables: PreprocessDependencySummary['variables']
  }
}

export interface CompileCloudPageInput {
  features?: FeatureCatalog
  pageId: string
  pageYamlText: string
  sourceMdText: string
  variablesJsonText: string
  productNamesYamlText?: string
  productNamesRules?: ProductNameRules
  tabsRules?: TabsRules
  tabsRulesYamlText?: string
  betaValues: readonly string[]
  siteIndex?: ZdocSiteIndex
  imageAllowlist?: ImageAllowlistConfig
  masterSha?: string | null
  devCommit?: string | null
  channel?: CloudReleaseChannel
  sharedConfigSha256?: string
  adapters: CloudCompileAdapters
}

export type CompileCloudPageResult = CloudCompiledPage | { errors: CloudDocsError[] }

export function cloudError(
  code: string,
  message: string,
  context: DiagnosticContext = {},
  line?: number,
  detail?: unknown,
): CloudDocsError {
  return {
    ...context,
    code,
    message,
    ...(line !== undefined ? { line } : {}),
    ...(detail !== undefined ? { detail } : {}),
  }
}

export function sha256Hex(input: string | Uint8Array): string {
  return createHash('sha256').update(input).digest('hex')
}

export function formatCloudDiagnostic(error: CloudDocsError): string {
  const filePart = error.file ?? '<input>'
  const linePart = error.line ? `:${error.line}` : ''
  const pagePart = error.page ? ` [${error.page}]` : ''
  const channelPart = error.channel && error.channel !== 'both' ? ` (${error.channel})` : ''
  return `${filePart}${linePart}${pagePart}${channelPart} ${error.code}: ${error.message}`
}
