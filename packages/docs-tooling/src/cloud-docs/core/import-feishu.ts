import { extractFirstH1, extractFirstParagraph } from '../../localized-docs/core/assemble.ts'
import { matchEsmImportAt } from '../../localized-docs/core/strip-en.ts'
import { cloudAnchor, headingText } from '../../shared-docs/core/links/anchors.ts'
import { parseYaml } from '../../shared-docs/core/yaml.ts'
import { parseCloudPageConfig, validateCloudPageId } from './config.ts'
import {
  buildFeishuLinkIndex,
  rewriteFeishuLinks,
  type FeishuLinkIndex,
  type RewrittenFeishuLink,
} from './feishu-link-rewriter.ts'
import { extractImageReferences } from './images.ts'
import {
  diffSaasAndByocBodies,
  type SaasByocDiffFinding,
  type SaasByocVariablePair,
} from './saas-byoc-diff.ts'
import type {
  CloudDisplayedSidebar,
  CloudDocsError,
  CloudManual,
  CloudPageConfig,
  CloudPublishTarget,
  DiagnosticContext,
  PageMetadata,
  Variables,
} from './types.ts'
import { cloudError } from './types.ts'

export const IMPORT_STRIPPED_FRONTMATTER_KEYS = new Set([
  'slug',
  'sidebar_label',
  'sidebar_position',
  'token',
  'next_token',
  'custom_edit_url',
  'type',
  'displayed_sidebar',
  'beta',
  'added_since',
  'last_modified',
  'deprecate_since',
  'notebook',
  'channel',
  'sidebar_custom_props',
  'hide_title',
  'hide_table_of_contents',
])

const SITE_SUFFIX_RE = / \| (?:Cloud|BYOC|PRIVATE)$/i
const DOCUSAURUS_IMPORT_SPECIFIER_RE = /^@(?:theme|site|docusaurus)\//
const EXPLICIT_HEADING_ANCHOR_RE = /^([ \t]*#{1,6}[ \t]+.+?)[ \t]*\\?\{#([A-Za-z0-9_.:-]+)\}[ \t]*$/u

export interface StrippedDevMdxShell {
  title?: string
  rawTitle?: string
  description?: string
  rawDescription?: string
  keywords?: string[]
  beta?: string
  addedSince?: string
  lastModified?: string
  deprecateSince?: string | false
  notebook?: boolean
  displayedSidebar?: string
  token?: string
  slug?: string
  strippedFrontMatterKeys: string[]
  strippedImports: string[]
  body: string
}

export interface ImportPageManualInput {
  manual: CloudManual
  path: string
  rawMdx: string
}

export interface ImportedCloudPage {
  pageId: string
  pageYamlText: string
  sourceMdText: string
  config: CloudPageConfig
  imageUrls: string[]
  rewrites: RewrittenFeishuLink[]
  needsManualReview: boolean
  diffFindings: SaasByocDiffFinding[]
  normalizedVariableCount: number
  substantiveDiffCount: number
  strippedFrontMatterKeys: string[]
  strippedImports: string[]
}

export function stripTrailingSiteSuffix(value: string): string {
  return value.replace(SITE_SUFFIX_RE, '')
}

function normalizeLifecycleValue(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed.length > 0 && trimmed.toUpperCase() !== 'FALSE') {
      return trimmed
    }
  }
  return undefined
}

function stripMidBodyDocusaurusImports(
  lines: readonly string[],
  startCursor: number,
  strippedImports: string[],
): string[] {
  const out: string[] = []
  let fenceChar: string | null = null
  let fenceLen = 0

  for (let i = startCursor; i < lines.length; i += 1) {
    const line = lines[i]
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line)
    if (!fenceChar && fenceMatch) {
      fenceChar = fenceMatch[1][0]
      fenceLen = fenceMatch[1].length
      out.push(line)
      continue
    }
    if (
      fenceChar &&
      fenceMatch &&
      fenceMatch[1][0] === fenceChar &&
      fenceMatch[1].length >= fenceLen &&
      /^\s*(`{3,}|~{3,})\s*$/.test(line)
    ) {
      fenceChar = null
      fenceLen = 0
      out.push(line)
      continue
    }
    if (fenceChar) {
      out.push(line)
      continue
    }

    if (!/^(?: {0,3}\t| {4})/.test(line)) {
      const importMatch = matchEsmImportAt(lines, i, {
        specifierPattern: DOCUSAURUS_IMPORT_SPECIFIER_RE,
        stopAtSemicolon: true,
      })
      if (importMatch) {
        const endLine = lines[importMatch.endIndex]
        const rest = endLine.slice(importMatch.endColumn).trim()
        if (!rest || rest.startsWith('//')) {
          strippedImports.push(lines.slice(i, importMatch.endIndex + 1).join('\n').trim())
          i = importMatch.endIndex
          continue
        }
      }
    }

    out.push(line)
  }
  return out
}

function normalizeBodyHeadingAnchors(
  body: string,
  options: { preserveAllExplicitAnchors?: boolean } = {},
): string {
  const lines = body.split('\n')
  const out: string[] = []
  let fenceChar: string | null = null
  let fenceLen = 0

  for (const line of lines) {
    const fenceMatch = /^[ \t]*(`{3,}|~{3,})(.*)$/.exec(line)
    if (!fenceChar && fenceMatch && !(fenceMatch[1][0] === '`' && fenceMatch[2].includes('`'))) {
      fenceChar = fenceMatch[1][0]
      fenceLen = fenceMatch[1].length
      out.push(line)
      continue
    }
    if (
      fenceChar &&
      fenceMatch &&
      fenceMatch[1][0] === fenceChar &&
      fenceMatch[1].length >= fenceLen &&
      /^[ \t]*$/.test(fenceMatch[2])
    ) {
      fenceChar = null
      fenceLen = 0
      out.push(line)
      continue
    }
    if (fenceChar) {
      out.push(line)
      continue
    }

    const headingMatch = EXPLICIT_HEADING_ANCHOR_RE.exec(line)
    if (!headingMatch) {
      out.push(line)
      continue
    }

    const prefixAndText = headingMatch[1]
    const anchorId = headingMatch[2]
    const contentText = prefixAndText.replace(/^[ \t]*#{1,6}[ \t]+/, '')
    const autoAnchor = cloudAnchor(headingText(contentText))

    if (options.preserveAllExplicitAnchors || anchorId !== autoAnchor) {
      out.push(`${prefixAndText}{#${anchorId}}`)
    } else {
      out.push(prefixAndText)
    }
  }

  return out.join('\n')
}

export function stripDevMdxShell(
  rawMdx: string,
  context: DiagnosticContext = {},
  options: { preserveAllExplicitAnchors?: boolean } = {},
): StrippedDevMdxShell | { errors: CloudDocsError[] } {
  const normalized = rawMdx.replace(/^\uFEFF/, '').replace(/\r\n|\r/g, '\n')
  const lines = normalized.split('\n')

  let bodyStart = 0
  let title: string | undefined
  let rawTitle: string | undefined
  let description: string | undefined
  let rawDescription: string | undefined
  let keywords: string[] | undefined
  let beta: string | undefined
  let addedSince: string | undefined
  let lastModified: string | undefined
  let deprecateSince: string | false | undefined
  let notebook: boolean | undefined
  let displayedSidebar: string | undefined
  let token: string | undefined
  let slug: string | undefined
  const strippedFrontMatterKeys: string[] = []

  if (/^---[ \t]*$/.test(lines[0] ?? '')) {
    const end = lines.findIndex((line, index) => index > 0 && /^(?:---|\.\.\.)[ \t]*$/.test(line))
    if (end < 0) {
      return {
        errors: [cloudError('IMPORT_DEV_MDX_INVALID', 'Unclosed YAML front matter in dev MDX', context, 1)],
      }
    }
    bodyStart = end + 1
    const yamlText = lines.slice(1, end).join('\n')
    if (yamlText.trim().length > 0) {
      const parsed = parseYaml(yamlText, 'IMPORT_DEV_MDX_INVALID', context)
      if ('errors' in parsed) {
        return {
          errors: parsed.errors.map(err => ({ ...err, line: (err.line ?? 1) + 1 })),
        }
      }
      const value = parsed.document.value
      if (value !== null && value !== undefined && (typeof value !== 'object' || Array.isArray(value))) {
        return {
          errors: [
            cloudError('IMPORT_DEV_MDX_INVALID', 'Dev MDX front matter must be a YAML mapping', context, 2),
          ],
        }
      }
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        const fm = value as Record<string, unknown>
        if (typeof fm.title === 'string') {
          rawTitle = fm.title
          title = stripTrailingSiteSuffix(fm.title)
        }
        const rawDesc =
          typeof fm.description === 'string'
            ? fm.description
            : typeof fm.summary === 'string'
              ? fm.summary
              : undefined
        if (rawDesc !== undefined) {
          rawDescription = rawDesc
          description = stripTrailingSiteSuffix(rawDesc)
        }
        if (
          Array.isArray(fm.keywords) &&
          fm.keywords.length > 0 &&
          fm.keywords.every(item => typeof item === 'string' && item.trim().length > 0)
        ) {
          keywords = (fm.keywords as string[]).map(item => item.trim())
        }
        const normalizedBeta = normalizeLifecycleValue(fm.beta)
        if (normalizedBeta !== undefined) {
          beta = normalizedBeta
        }
        const normalizedAddedSince = normalizeLifecycleValue(fm.added_since)
        if (normalizedAddedSince !== undefined) {
          addedSince = normalizedAddedSince
        }
        const normalizedLastModified = normalizeLifecycleValue(fm.last_modified)
        if (normalizedLastModified !== undefined) {
          lastModified = normalizedLastModified
        }
        if (fm.deprecate_since === false) {
          deprecateSince = false
        } else {
          const normalizedDeprecateSince = normalizeLifecycleValue(fm.deprecate_since)
          if (normalizedDeprecateSince !== undefined) {
            deprecateSince = normalizedDeprecateSince
          }
        }
        if (fm.notebook === true) {
          notebook = true
        } else if (typeof fm.notebook === 'string' && fm.notebook.trim().toUpperCase() === 'TRUE') {
          notebook = true
        }
        if (typeof fm.displayed_sidebar === 'string' && fm.displayed_sidebar.trim()) {
          displayedSidebar = fm.displayed_sidebar.trim()
        }
        if (typeof fm.token === 'string' && fm.token.trim()) {
          token = fm.token.trim()
        }
        if (typeof fm.slug === 'string' && fm.slug.trim()) {
          slug = fm.slug.trim()
        }

        for (const key of Object.keys(fm)) {
          if (IMPORT_STRIPPED_FRONTMATTER_KEYS.has(key)) {
            strippedFrontMatterKeys.push(key)
          }
        }
      }
    }
  }

  const strippedImports: string[] = []
  const bodyWithoutImports = stripMidBodyDocusaurusImports(lines, bodyStart, strippedImports)

  let startIdx = 0
  while (startIdx < bodyWithoutImports.length && !bodyWithoutImports[startIdx].trim()) {
    startIdx += 1
  }
  let endIdx = bodyWithoutImports.length
  while (endIdx > startIdx && !bodyWithoutImports[endIdx - 1].trim()) {
    endIdx -= 1
  }

  const rawBody = bodyWithoutImports.slice(startIdx, endIdx).join('\n')
  const normalizedBody = normalizeBodyHeadingAnchors(rawBody, options)
  const body = normalizedBody.length > 0 ? `${normalizedBody}\n` : ''

  return {
    ...(title !== undefined ? { title, rawTitle } : {}),
    ...(description !== undefined ? { description, rawDescription } : {}),
    ...(keywords !== undefined ? { keywords } : {}),
    ...(beta !== undefined ? { beta } : {}),
    ...(addedSince !== undefined ? { addedSince } : {}),
    ...(lastModified !== undefined ? { lastModified } : {}),
    ...(deprecateSince !== undefined ? { deprecateSince } : {}),
    ...(notebook !== undefined ? { notebook } : {}),
    ...(displayedSidebar !== undefined ? { displayedSidebar } : {}),
    ...(token !== undefined ? { token } : {}),
    ...(slug !== undefined ? { slug } : {}),
    strippedFrontMatterKeys,
    strippedImports,
    body,
  }
}

export function renderSourceMdFrontMatter(options: {
  title?: string
  description?: string
  keywords?: readonly string[]
}): string {
  const lines: string[] = []
  if (options.title !== undefined && options.title.length > 0) {
    lines.push(`title: ${JSON.stringify(options.title)}`)
  }
  if (options.description !== undefined && options.description.length > 0) {
    lines.push(`description: ${JSON.stringify(options.description)}`)
  }
  if (options.keywords && options.keywords.length > 0) {
    lines.push('keywords:')
    for (const kw of options.keywords) {
      lines.push(`  - ${JSON.stringify(kw)}`)
    }
  }
  if (lines.length === 0) return ''
  return `---\n${lines.join('\n')}\n---\n\n`
}

function isYamlCoercible(value: string): boolean {
  return (
    /^(?:true|false|null|~)$/i.test(value) ||
    /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value) ||
    /^[+-]?0x[0-9a-fA-F_]+$/i.test(value) ||
    /^[+-]?0o[0-7_]+$/i.test(value) ||
    /^[+-]?0b[01_]+$/i.test(value) ||
    /^[+-]?\.(?:inf|nan)$/i.test(value) ||
    /^\d{4}-\d{1,2}-\d{1,2}(?:[Tt\s]\d{1,2}:\d{2}:\d{2}(?:\.\d*)?(?:\s*(?:Z|[+-]\d{1,2}(?::?\d{2})?))?)?$/.test(
      value,
    )
  )
}

function yamlScalar(value: string): string {
  return value.length === 0 ||
    /^[\s-?:,[\]{}#&*!|>'"%@`\\]|\s$/.test(value) ||
    /[\r\n\t\x00-\x1f\x7f]/.test(value) ||
    /(:\s)|(:$)|(\s#)|#$/.test(value) ||
    isYamlCoercible(value)
    ? JSON.stringify(value)
    : value
}

export function renderCloudPageYaml(config: CloudPageConfig): string {
  const lines: string[] = [`schema_version: ${config.schema_version}`, 'publish:']
  for (const target of config.publish) {
    lines.push(`  - manual: ${target.manual}`)
    lines.push(`    path: ${yamlScalar(target.path)}`)
  }

  if (config.metadata && Object.keys(config.metadata).length > 0) {
    lines.push('metadata:')
    if (config.metadata.beta !== undefined) {
      lines.push(`  beta: ${yamlScalar(config.metadata.beta)}`)
    }
    if (config.metadata.added_since !== undefined) {
      lines.push(`  added_since: ${yamlScalar(config.metadata.added_since)}`)
    }
    if (config.metadata.last_modified !== undefined) {
      lines.push(`  last_modified: ${yamlScalar(config.metadata.last_modified)}`)
    }
    if (config.metadata.deprecate_since !== undefined) {
      lines.push(
        `  deprecate_since: ${
          config.metadata.deprecate_since === false ? 'false' : yamlScalar(config.metadata.deprecate_since)
        }`,
      )
    }
    if (config.metadata.notebook !== undefined) {
      lines.push(`  notebook: ${config.metadata.notebook ? 'true' : 'false'}`)
    }
    if (config.metadata.displayed_sidebar !== undefined) {
      lines.push(`  displayed_sidebar: ${yamlScalar(config.metadata.displayed_sidebar)}`)
    }
  }

  if (config.legacy_feishu) {
    lines.push('legacy_feishu:')
    lines.push(`  doc_token: ${JSON.stringify(config.legacy_feishu.doc_token)}`)
    if (config.legacy_feishu.migrated_from_dev_sha) {
      lines.push(`  migrated_from_dev_sha: ${JSON.stringify(config.legacy_feishu.migrated_from_dev_sha)}`)
    }
  }

  return `${lines.join('\n')}\n`
}

function normalizeDescriptionForCompare(value: string): string {
  return value.replace(/\s{2,}/g, ' ').trim()
}

export function importSingleFeishuPage(input: {
  pageId: string
  docToken: string
  migratedFromDevSha?: string
  manuals: readonly ImportPageManualInput[]
  variables?: Variables
  variablePairs?: readonly SaasByocVariablePair[]
  linkIndex?: FeishuLinkIndex
  betaValues: readonly string[]
  preserveAllExplicitAnchors?: boolean
}): ImportedCloudPage | { errors: CloudDocsError[] } {
  const idCheck = validateCloudPageId(input.pageId, { page: input.pageId })
  if ('errors' in idCheck) {
    return { errors: idCheck.errors }
  }
  if (input.manuals.length === 0) {
    return {
      errors: [
        cloudError(
          'IMPORT_MISSING_DEV_MDX',
          `No origin/dev MDX outputs found for page "${input.pageId}"`,
          { page: input.pageId },
        ),
      ],
    }
  }

  const orderedManuals = [...input.manuals].sort((a, b) => {
    if (a.manual === b.manual) return 0
    return a.manual === 'guides' ? -1 : 1
  })

  const strippedByManual = new Map<CloudManual, StrippedDevMdxShell>()
  const errors: CloudDocsError[] = []

  for (const item of orderedManuals) {
    const stripped = stripDevMdxShell(
      item.rawMdx,
      { file: item.path, page: input.pageId },
      { preserveAllExplicitAnchors: input.preserveAllExplicitAnchors },
    )
    if ('errors' in stripped) {
      errors.push(...stripped.errors)
    } else {
      strippedByManual.set(item.manual, stripped)
    }
  }
  if (errors.length > 0) {
    return { errors }
  }

  const guidesShell = strippedByManual.get('guides')
  const byocShell = strippedByManual.get('guides-byoc')
  const primaryShell = guidesShell ?? byocShell!

  let bodyText: string
  let needsManualReview = false
  let diffFindings: SaasByocDiffFinding[] = []
  let normalizedVariableCount = 0
  let substantiveDiffCount = 0

  if (guidesShell && byocShell) {
    const diff = diffSaasAndByocBodies({
      saasBody: guidesShell.body,
      byocBody: byocShell.body,
      variables: input.variables,
      variablePairs: input.variablePairs,
    })
    bodyText = diff.mergedBody
    needsManualReview = diff.needsManualReview
    diffFindings = diff.findings
    normalizedVariableCount = diff.normalizedVariableCount
    substantiveDiffCount = diff.substantiveDiffCount
  } else {
    bodyText = primaryShell.body
  }

  // Resolve front matter metadata cleanly
  let fmTitle = primaryShell.title
  if (guidesShell && byocShell && guidesShell.title !== byocShell.title) {
    const h1Saas = extractFirstH1(guidesShell.body)
    const h1Byoc = extractFirstH1(byocShell.body)
    if (h1Saas === guidesShell.title && h1Byoc === byocShell.title) {
      fmTitle = undefined
    } else {
      needsManualReview = true
      diffFindings.push({
        kind: 'substantive-diff',
        summary: `Front matter title differs between SaaS (${JSON.stringify(guidesShell.title)}) and BYOC (${JSON.stringify(byocShell.title)})`,
      })
    }
  }

  let fmDescription = primaryShell.description
  if (guidesShell && byocShell && guidesShell.description !== byocShell.description) {
    const pSaas = extractFirstParagraph(guidesShell.body)
    const pByoc = extractFirstParagraph(byocShell.body)
    if (
      pSaas !== undefined &&
      pByoc !== undefined &&
      normalizeDescriptionForCompare(pSaas) === normalizeDescriptionForCompare(guidesShell.description ?? '') &&
      normalizeDescriptionForCompare(pByoc) === normalizeDescriptionForCompare(byocShell.description ?? '')
    ) {
      fmDescription = undefined
    } else {
      needsManualReview = true
      diffFindings.push({
        kind: 'substantive-diff',
        summary: `Front matter description differs between SaaS and BYOC and cannot be derived from first paragraph`,
      })
    }
  }

  const fmKeywords = primaryShell.keywords

  // Rewrite Feishu internal links
  const rawSourceMd = `${renderSourceMdFrontMatter({
    title: fmTitle,
    description: fmDescription,
    keywords: fmKeywords,
  })}${bodyText}`

  const linkIndex = input.linkIndex ?? buildFeishuLinkIndex({ snapshot: { records: [] } })
  const sourceRelPath = `cloud-docs/guides/pages/${input.pageId}/source.md`
  const rewritten = rewriteFeishuLinks({
    markdown: rawSourceMd,
    currentPageId: input.pageId,
    currentManuals: orderedManuals.map(m => m.manual),
    index: linkIndex,
    context: { file: sourceRelPath, page: input.pageId },
  })
  if (rewritten.errors.length > 0) {
    return { errors: rewritten.errors }
  }

  // Build metadata for page.yaml (only non-empty / non-FALSE beta + non-default lifecycle metadata)
  const metadata: PageMetadata = {}
  const resolvedBeta = guidesShell?.beta ?? byocShell?.beta
  if (resolvedBeta && resolvedBeta.toUpperCase() !== 'FALSE') {
    metadata.beta = resolvedBeta
  }
  const resolvedAddedSince = guidesShell?.addedSince ?? byocShell?.addedSince
  if (resolvedAddedSince) metadata.added_since = resolvedAddedSince
  const resolvedLastModified = guidesShell?.lastModified ?? byocShell?.lastModified
  if (resolvedLastModified) metadata.last_modified = resolvedLastModified
  const resolvedDeprecate = guidesShell?.deprecateSince ?? byocShell?.deprecateSince
  if (resolvedDeprecate !== undefined) metadata.deprecate_since = resolvedDeprecate
  const resolvedNotebook = guidesShell?.notebook ?? byocShell?.notebook
  if (resolvedNotebook !== undefined) metadata.notebook = resolvedNotebook
  const resolvedDisplayedSidebar = guidesShell?.displayedSidebar ?? byocShell?.displayedSidebar
  if (
    guidesShell &&
    byocShell &&
    (guidesShell.displayedSidebar ?? 'default') !== (byocShell.displayedSidebar ?? 'default')
  ) {
    needsManualReview = true
    diffFindings.push({
      kind: 'substantive-diff',
      summary: `Front matter displayed_sidebar differs between SaaS (${JSON.stringify(guidesShell.displayedSidebar ?? 'default')}) and BYOC (${JSON.stringify(byocShell.displayedSidebar ?? 'default')})`,
    })
  }
  if (resolvedDisplayedSidebar && resolvedDisplayedSidebar !== 'default') {
    metadata.displayed_sidebar = resolvedDisplayedSidebar as CloudDisplayedSidebar
  }

  const publishTargets: CloudPublishTarget[] = orderedManuals.map(item => ({
    manual: item.manual,
    path: item.path.replace(/\.mdx?$/i, ''),
  }))

  const config: CloudPageConfig = {
    schema_version: 1,
    publish: publishTargets,
    ...(Object.keys(metadata).length > 0 ? { metadata } : {}),
    legacy_feishu: {
      doc_token: input.docToken,
      ...(input.migratedFromDevSha ? { migrated_from_dev_sha: input.migratedFromDevSha } : {}),
    },
  }

  const pageYamlText = renderCloudPageYaml(config)
  const configValidation = parseCloudPageConfig(input.pageId, pageYamlText, {
    file: `cloud-docs/guides/pages/${input.pageId}/page.yaml`,
    page: input.pageId,
    betaValues: input.betaValues,
  })
  if ('errors' in configValidation) {
    return { errors: configValidation.errors }
  }

  const imageRefs = extractImageReferences(rewritten.markdown)
  const imageUrls = [...new Set(imageRefs.map(ref => ref.url))].sort()

  for (const ref of imageRefs) {
    if (!/^https?:\/\//i.test(ref.url)) {
      errors.push(
        cloudError(
          'CLOUD_LOCAL_IMAGE_FORBIDDEN',
          `Local or relative image reference is forbidden in imported cloud-docs source.md: ${ref.url}`,
          { file: sourceRelPath, page: input.pageId },
          ref.line,
          { url: ref.url },
        ),
      )
    }
  }
  if (errors.length > 0) {
    return { errors }
  }

  const allStrippedKeys = [
    ...new Set([...(guidesShell?.strippedFrontMatterKeys ?? []), ...(byocShell?.strippedFrontMatterKeys ?? [])]),
  ].sort()
  const allStrippedImports = [
    ...new Set([...(guidesShell?.strippedImports ?? []), ...(byocShell?.strippedImports ?? [])]),
  ]

  return {
    pageId: input.pageId,
    pageYamlText,
    sourceMdText: rewritten.markdown,
    config: configValidation.config,
    imageUrls,
    rewrites: rewritten.rewrites,
    needsManualReview,
    diffFindings,
    normalizedVariableCount,
    substantiveDiffCount,
    strippedFrontMatterKeys: allStrippedKeys,
    strippedImports: allStrippedImports,
  }
}
