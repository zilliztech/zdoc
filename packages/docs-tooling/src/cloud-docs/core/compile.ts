import { projectFeatures } from '../../features/project.ts'
import type { FeatureCatalog } from '../../features/schema.ts'
import {
  detectImportableComponents,
  extractFirstH1,
  extractFirstParagraph,
  validateChannelTags,
  validateSourceShell,
} from '../../localized-docs/core/assemble.ts'
import { scanUiTags } from '../../localized-docs/core/ui-tags.ts'
import type { PreprocessDependencySummary } from '../../localized-docs/core/types.ts'
import { markdownLines } from '../../shared-docs/core/blocks.ts'
import { cloudAnchor, headingText } from '../../shared-docs/core/links/anchors.ts'
import { mergeMarkdown } from '../../shared-docs/core/merge/index.ts'
import type { MergeOrigin } from '../../shared-docs/core/merge/types.ts'
import { checkProductNames } from '../../shared-docs/core/product-names/index.ts'
import type { ProductNameRules, ProductNameSource } from '../../shared-docs/core/product-names/types.ts'
import { componentImportLine, componentImports, componentOrder } from '../../shared-docs/core/site/components.ts'
import { adaptPage, parseTabsRules } from '../../shared-docs/core/site/index.ts'
import type { AdaptedPage, Component, TabsRules } from '../../shared-docs/core/site/types.ts'
import { filterContent } from '../../shared-docs/core/transforms/filter.ts'
import type { MappedLine } from '../../shared-docs/core/transforms/types.ts'
import { parseCloudPageConfig, parseCloudProductNames, parseCloudVariables } from './config.ts'
import { validateMarkdownImages } from './images.ts'
import { parseMdxHeadingTokens, validateInternalLinks } from './links.ts'
import { buildCloudPageReceipt, devOutputPathForTarget } from './receipt.ts'
import type {
  Channel,
  CloudCompiledManualOutput,
  CloudDisplayedSidebar,
  CloudDocsError,
  CloudManual,
  CompileCloudPageInput,
  CompileCloudPageResult,
  DiagnosticContext,
} from './types.ts'
import { cloudError, sha256Hex } from './types.ts'

export const DEFAULT_GUIDES_TABS_RULES_YAML = `schema_version: 1
group_id: code
default: python
languages:
  - value: python
    label: Python
    required: true
  - value: java
    label: Java
  - value: go
    label: Go
  - value: rust
    label: Rust
  - value: c++
    label: C++
    aliases: [cpp]
    fence: cpp
  - value: javascript
    label: NodeJS
  - value: csharp
    label: CSharp
  - value: bash
    label: cURL
    aliases: [curl]
  - value: shell
    label: Zilliz CLI
`

const EXPLICIT_HEADING_ID_RE = /\s*\\?\{#([A-Za-z0-9_.:-]+)\}\s*$/u
const TRAILING_HEADING_ID_RE = /\\?\{#([A-Za-z0-9_.:-]+)\}\s*$/u

export function customEditUrlForPage(pageId: string): string {
  return `https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/${pageId}/source.md`
}

function productTargetForManual(manual: CloudManual): string {
  return manual === 'guides-byoc' ? 'zilliz.paas' : 'zilliz.saas'
}

function presentationForManual(manual: CloudManual, displayedSidebar?: CloudDisplayedSidebar) {
  return {
    titleSuffix: manual === 'guides-byoc' ? 'BYOC' : 'Cloud',
    slugPrefix: '',
    displayedSidebar: displayedSidebar ?? 'default',
  }
}

/**
 * Extract 1-based line numbers of headings in `markdown` that declare an explicit `{#custom-id}`.
 */
function collectExplicitHeadingIdsByLine(markdown: string): Map<number, string> {
  const result = new Map<number, string>()
  const tokens = parseMdxHeadingTokens(markdown, {})
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]
    if (token.type !== 'heading_open' || token.tag === 'h1' || !token.map) continue
    const raw = tokens[i + 1]?.content ?? ''
    const match = EXPLICIT_HEADING_ID_RE.exec(raw)
    if (match) {
      result.set(token.map[0] + 1, match[1])
    }
  }
  return result
}

/**
 * Restore explicit `{#custom-id}` heading anchors that `shared-docs/core/site` `adaptPage`
 * strips and recalculates, and deduplicate emitted heading anchors against `>=4`-space
 * indented MDX headings (which `adaptPage` passes through without adding `{#...}` suffixes).
 */
function preserveExplicitHeadingAnchors(
  adapted: AdaptedPage,
  explicitByInputLine: ReadonlyMap<number, string>,
): AdaptedPage {
  const outputLines = adapted.markdown.split('\n')
  const tokens = parseMdxHeadingTokens(adapted.markdown, {})
  const headingOutputIndices: number[] = []
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]
    if (token.type !== 'heading_open' || token.tag === 'h1' || !token.map) continue
    headingOutputIndices.push(token.map[0])
  }
  if (!headingOutputIndices.length) return adapted

  const used = new Set<string>()
  let changed = false
  const updatedLines = [...outputLines]

  for (const outIdx of headingOutputIndices) {
    const lineText = updatedLines[outIdx] ?? ''
    const emittedMatch = TRAILING_HEADING_ID_RE.exec(lineText)
    const inputLine = adapted.provenance.outputLines[outIdx]
    const explicitId = inputLine !== null && inputLine !== undefined ? explicitByInputLine.get(inputLine) : undefined
    if (!emittedMatch) {
      // Indented headings inside MDX JSX containers are passed through verbatim by
      // shared-docs adaptPage without an emitted `{#...}` suffix; still reserve their
      // implicit default anchor in `used` and restore any explicit ID if stripped.
      const strippedLine = lineText.replace(/^[ \t]*(?:>[ \t]*)*#{1,6}[ \t]+/, '').replace(/[ \t]+#+[ \t]*$/, '')
      const implicitBase = explicitId ?? cloudAnchor(headingText(strippedLine))
      if (!implicitBase) continue
      let resolvedId = implicitBase
      for (let suffix = 1; used.has(resolvedId); suffix += 1) {
        resolvedId = `${implicitBase}-${suffix}`
      }
      used.add(resolvedId)
      if (explicitId) {
        updatedLines[outIdx] = `${lineText.trimEnd()}{#${resolvedId}}`
        changed = true
      }
      continue
    }
    const strippedEmitted = lineText
      .slice(0, emittedMatch.index)
      .replace(/^[ \t]*(?:>[ \t]*)*#{1,6}[ \t]+/, '')
      .replace(/[ \t]+#+[ \t]*$/, '')
    const desiredBase = explicitId ?? (cloudAnchor(headingText(strippedEmitted)) || emittedMatch[1])
    let resolvedId = desiredBase
    for (let suffix = 1; used.has(resolvedId); suffix += 1) {
      resolvedId = `${desiredBase}-${suffix}`
    }
    used.add(resolvedId)
    if (resolvedId !== emittedMatch[1]) {
      updatedLines[outIdx] =
        lineText.slice(0, emittedMatch.index) + `{#${resolvedId}}` + lineText.slice(emittedMatch.index + emittedMatch[0].length)
      changed = true
    }
  }

  return changed ? { ...adapted, markdown: updatedLines.join('\n') } : adapted
}

/**
 * Reconcile importable JSX component imports missed by `shared-docs/core/site` `adaptPage`.
 *
 * `adaptPage()` uses `MarkdownIt({ html: false })`, which classifies `>=4`-space
 * indented lines inside JSX/HTML containers (such as `<Grid><div>...</div></Grid>`)
 * as CommonMark `code_block` tokens and excludes them from component-tag scanning.
 * This helper scans the post-envelope body with `detectImportableComponents()`
 * (MDX container-aware) and merges any missing imports in canonical `componentOrder`
 * while preserving exact blank-line placement and `provenance.outputLines` alignment.
 */
export function reconcileMissingComponentImports(adapted: AdaptedPage): AdaptedPage {
  const lines = adapted.markdown.split('\n')
  const origins = adapted.provenance.outputLines

  let cursor = 0
  if (lines[0] === '---' && origins[0] === null) {
    const end = lines.indexOf('---', 1)
    if (end < 0 || origins[end] !== null) return adapted
    cursor = end + 1
    // `shared-docs` `frontMatter()` always appends a single blank separator line
    // (`source: null`) after the closing `---`. Keep it with the front-matter prefix
    // so reconstructed imports sit in the exact slot `adaptPage()` uses.
    if (cursor < lines.length && lines[cursor] === '' && origins[cursor] === null) {
      cursor += 1
    }
  }

  const importStart = cursor
  const existingEnvelopeComponents: Component[] = []
  let importEnd = importStart
  while (
    importEnd < lines.length &&
    origins[importEnd] === null &&
    componentImportLine(lines[importEnd]) !== undefined
  ) {
    existingEnvelopeComponents.push(componentImportLine(lines[importEnd])!)
    importEnd += 1
  }

  const hadImports = importEnd > importStart
  let bodyStart = importEnd
  if (hadImports && bodyStart < lines.length && lines[bodyStart] === '' && origins[bodyStart] === null) {
    bodyStart += 1
  }

  const bodyText = lines.slice(bodyStart).join('\n')
  const detected = detectImportableComponents(bodyText)
  const mergedSet = new Set<Component>([...adapted.components, ...existingEnvelopeComponents, ...detected])
  const reconciled = componentOrder.filter(component => mergedSet.has(component))

  const matchesAdaptedComponents =
    reconciled.length === adapted.components.length &&
    reconciled.every((component, idx) => component === adapted.components[idx])
  const matchesEnvelopeImports =
    reconciled.length === existingEnvelopeComponents.length &&
    reconciled.every((component, idx) => component === existingEnvelopeComponents[idx])

  if (matchesAdaptedComponents && matchesEnvelopeImports) {
    return adapted
  }

  const importLines = reconciled.map(
    component => `import ${component} from '${componentImports[component]}';`,
  )
  const newLines = [
    ...lines.slice(0, importStart),
    ...importLines,
    ...(importLines.length ? [''] : []),
    ...lines.slice(bodyStart),
  ]
  const newOutputLines: (number | null)[] = [
    ...origins.slice(0, importStart),
    ...importLines.map(() => null),
    ...(importLines.length ? [null] : []),
    ...origins.slice(bodyStart),
  ]

  return {
    ...adapted,
    markdown: newLines.join('\n'),
    components: reconciled,
    provenance: {
      inputLines: adapted.provenance.inputLines,
      outputLines: newOutputLines,
    },
  }
}

/**
 * Inject `custom_edit_url` into adapted front matter without calling `finalizeFetchFrontMatter`
 * (which hardcodes `token: shared-${pageId}`). Preserves `provenance.outputLines` length.
 */
function injectCustomEditUrl(adapted: AdaptedPage, customEditUrl: string): AdaptedPage {
  const lines = adapted.markdown.split('\n')
  if (lines[0] !== '---') return adapted
  const end = lines.indexOf('---', 1)
  if (end < 0) return adapted

  const formattedLine = `custom_edit_url: ${JSON.stringify(customEditUrl.replace(/\r?\n/g, '|'))}`
  const displayedIdx = lines.findIndex((line, idx) => idx > 0 && idx < end && line.startsWith('displayed_sidebar:'))
  const insertAt = displayedIdx > 0 ? displayedIdx : end

  const newLines = [...lines.slice(0, insertAt), formattedLine, ...lines.slice(insertAt)]
  const newOutputLines = [
    ...adapted.provenance.outputLines.slice(0, insertAt),
    null,
    ...adapted.provenance.outputLines.slice(insertAt),
  ]

  return {
    ...adapted,
    markdown: newLines.join('\n'),
    provenance: {
      inputLines: adapted.provenance.inputLines,
      outputLines: newOutputLines,
    },
  }
}

export async function compileCloudPage(input: CompileCloudPageInput): Promise<CompileCloudPageResult> {
  const pageId = input.pageId
  const pageYamlFile = `cloud-docs/guides/pages/${pageId}/page.yaml`
  const sourceFile = `cloud-docs/guides/pages/${pageId}/source.md`
  const pageContext: DiagnosticContext = { file: pageYamlFile, page: pageId, channel: 'both' }
  const sourceContext: DiagnosticContext = { file: sourceFile, page: pageId, channel: 'both' }

  // 1. Validate page.yaml, Variables.json, product-names.yaml, tabsRules, source shell, channel tags, UI tags
  const parsedConfig = parseCloudPageConfig(pageId, input.pageYamlText, {
    ...pageContext,
    betaValues: input.betaValues,
  })
  const parsedVars = parseCloudVariables(input.variablesJsonText, { page: pageId })

  let productNames: ProductNameRules | undefined = input.productNamesRules
  let productNameErrors: CloudDocsError[] = []
  if (!productNames && input.productNamesYamlText !== undefined) {
    const parsedNames = parseCloudProductNames(input.productNamesYamlText, { page: pageId })
    if ('errors' in parsedNames) productNameErrors = parsedNames.errors
    else productNames = parsedNames.rules
  }

  let tabsRules: TabsRules | undefined = input.tabsRules
  let tabsRuleErrors: CloudDocsError[] = []
  if (!tabsRules) {
    const parsedTabs = parseTabsRules(input.tabsRulesYamlText ?? DEFAULT_GUIDES_TABS_RULES_YAML, {
      file: 'shared-docs/guides/presentation/cloud-sdk-tabs.yaml',
      page: pageId,
    })
    if ('errors' in parsedTabs) tabsRuleErrors = parsedTabs.errors
    else tabsRules = parsedTabs.rules
  }

  const shell = validateSourceShell(input.sourceMdText, { file: sourceFile, page: pageId })

  const step1Errors: CloudDocsError[] = [
    ...('errors' in parsedConfig ? parsedConfig.errors : []),
    ...('errors' in parsedVars ? parsedVars.errors : []),
    ...productNameErrors,
    ...tabsRuleErrors,
    ...('errors' in shell ? shell.errors : []),
  ]

  if ('errors' in shell || 'errors' in parsedConfig || 'errors' in parsedVars || !tabsRules) {
    return { errors: step1Errors }
  }

  const uiResult = scanUiTags(shell.bodyText, { file: sourceFile, page: pageId })
  const channelErrors = validateChannelTags(shell.bodyText, undefined, { file: sourceFile, page: pageId })
  const rawImageCheck = validateMarkdownImages(shell.bodyText, {
    site: 'en',
    ...input.imageAllowlist,
    context: sourceContext,
    allowTemplateVariables: true,
  })

  if ('errors' in uiResult) step1Errors.push(...uiResult.errors)
  step1Errors.push(...channelErrors, ...rawImageCheck.errors)
  if (step1Errors.length) {
    return { errors: step1Errors }
  }

  const config = parsedConfig.config
  const variables = parsedVars.variables
  const uiTags = 'tags' in uiResult ? uiResult.tags : []

  // 2. Resolve before manual filtering so SaaS and BYOC share the same release decision.
  const features: FeatureCatalog = input.features ?? new Map()
  let projection: ReturnType<typeof projectFeatures>
  try {
    projection = projectFeatures(shell.bodyText, features, 'en')
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return { errors: [cloudError(message.match(/^(?:FEATURE_[A-Z_]+|CLOUD_SOURCE_RAW_NEXT_CHANNEL_FORBIDDEN)/)?.[0] ?? 'FEATURE_TAG_INVALID', message, sourceContext)] }
  }
  if (projection.featureIds.length && input.channel === 'retire-in-next') {
    return { errors: [cloudError('RETIRE_IN_NEXT_WITH_NEXT_CHANNEL', 'Retiring pages cannot contain feature blocks', sourceContext)] }
  }

  // 3. Per-manual x per-channel compilation
  interface CompiledChannelVersion {
    adapted: AdaptedPage
    mdx: string
    sha256: string
    productSourceText: string
    imageUrls: string[]
    dependencies: PreprocessDependencySummary
  }

  const allErrors: CloudDocsError[] = []
  const allNotices: CloudDocsError[] = []
  const allImageUrls = new Set<string>()
  const fragmentDeps = new Map<string, { path: string; sha256: string; bytes: number; includedBy: string[] }>()
  const variableDeps = new Map<string, { key: string; usedIn: string[] }>()
  const manualOutputs: CloudCompiledManualOutput[] = []

  const compileChannel = async (
    manual: CloudManual,
    channel: Channel,
    rawChannelMarkdown: string,
  ): Promise<CompiledChannelVersion | undefined> => {
    const location: DiagnosticContext = { file: sourceFile, page: pageId, channel }
    const target = productTargetForManual(manual)

    // 3a. Mark all lines as Cloud-authored and run shared-docs filterContent + codeVariantFilter
    const rawLines = markdownLines(rawChannelMarkdown)
    const mappedLines: MappedLine[] = rawLines.map((text, index) => ({
      text,
      origin: { file: sourceFile, line: index + 1, kind: 'inline' as const },
    }))
    const filtered = filterContent(mappedLines, target)
    if ('errors' in filtered) {
      allErrors.push(...filtered.errors.map(err => ({ ...err, page: pageId, channel })))
      return undefined
    }

    const filteredText = filtered.lines.map(line => line.text).join('\n')
    let variantFilteredText: string
    try {
      variantFilteredText = input.adapters.filterCodeVariants(filteredText, target)
    } catch (error) {
      allErrors.push(
        cloudError(
          'TRANSFORM_CONTENT_MARKUP',
          error instanceof Error ? error.message : String(error),
          location,
          1,
        ),
      )
      return undefined
    }

    // 3b. Expand Variables.json and optional fragments via @zilliz/mdtomd
    const preprocessed = await input.adapters.preprocessAdapter.preprocess({
      content: variantFilteredText,
      variables,
      sourceName: sourceFile,
    })
    if (!preprocessed.ok || preprocessed.content === null) {
      for (const err of preprocessed.errors) {
        allErrors.push({
          ...location,
          code: err.code,
          message: err.message,
          ...(err.file ? { file: err.file } : {}),
          ...(err.line !== undefined ? { line: err.line } : {}),
          ...(err.detail !== undefined ? { detail: err.detail } : {}),
        })
      }
      return undefined
    }

    for (const frag of preprocessed.dependencies.fragments) {
      fragmentDeps.set(frag.path, frag)
    }
    for (const variable of preprocessed.dependencies.variables) {
      variableDeps.set(variable.key, variable)
    }

    const expandedBody = preprocessed.content.replace(/^\n+/, '')

    // 3c. Resolve title/description fallback (matching localized-docs/core/assemble.ts)
    const title = config.metadata?.title ?? shell.sourceTitle ?? extractFirstH1(expandedBody)
    const description =
      config.metadata?.description ?? shell.sourceDescription ?? extractFirstParagraph(expandedBody) ?? ''
    const keywords = config.metadata?.keywords ?? shell.sourceKeywords

    const { displayed_sidebar: displayedSidebar, ...pageMetadata } = config.metadata ?? {}
    const effectiveMetadata = {
      ...pageMetadata,
      ...(title !== undefined ? { title } : {}),
      description,
      ...(keywords !== undefined ? { keywords } : {}),
      token: `cloud-${pageId}`,
    }

    // Record explicit {#custom-id} heading anchors before adaptPage
    const explicitHeadingIds = collectExplicitHeadingIdsByLine(expandedBody)

    // 3d. Run shared-docs adaptPage
    const adaptedRaw = adaptPage({
      markdown: expandedBody,
      pageId,
      manual,
      presentation: presentationForManual(manual, displayedSidebar),
      metadata: effectiveMetadata,
      tabsRules,
      betaValues: input.betaValues,
      headingAnchor: text => cloudAnchor(headingText(text)),
      context: location,
    })
    if ('errors' in adaptedRaw) {
      allErrors.push(...adaptedRaw.errors)
      return undefined
    }

    // Reconcile indented JSX component imports, preserve explicit {#custom-id}, inject custom_edit_url, apply addLegacyCloudAnchors
    const withReconciledImports = reconcileMissingComponentImports(adaptedRaw)
    const withCustomAnchors = preserveExplicitHeadingAnchors(withReconciledImports, explicitHeadingIds)
    const withEditUrl = injectCustomEditUrl(withCustomAnchors, customEditUrlForPage(pageId))
    const adapted = input.adapters.addLegacyCloudAnchors(withEditUrl)

    // 3e. Image URL compliance check on expanded + adapted markdown
    const imageCheck = validateMarkdownImages(adapted.markdown, {
      site: 'en',
      ...input.imageAllowlist,
      context: location,
    })
    if (imageCheck.errors.length) {
      allErrors.push(...imageCheck.errors)
      return undefined
    }
    for (const url of imageCheck.urls) {
      allImageUrls.add(url)
    }

    // 3f. Internal zdoc link & anchor check
    const linkErrors = validateInternalLinks({
      markdown: adapted.markdown,
      manual,
      pageId,
      siteIndex: input.siteIndex,
      context: location,
    })
    if (linkErrors.length) {
      allErrors.push(...linkErrors)
      return undefined
    }

    // 3g. Finalize channel MDX (validates syntax and gives per-channel SHA-256)
    const channelMdx = await input.adapters.mdxAdapter.toMdx(adapted, location, { preserveFrontMatter: true })
    if ('errors' in channelMdx) {
      allErrors.push(...channelMdx.errors)
      return undefined
    }

    return {
      adapted,
      mdx: channelMdx.mdx,
      sha256: sha256Hex(channelMdx.mdx),
      productSourceText: variantFilteredText,
      imageUrls: imageCheck.urls,
      dependencies: preprocessed.dependencies,
    }
  }

  for (const target of config.publish) {
    const current = await compileChannel(target.manual, 'current', projection.currentMarkdown)
    if (!current) continue

    let next: CompiledChannelVersion | undefined
    if (projection.hasChannelDiff) {
      next = await compileChannel(target.manual, 'next', projection.nextMarkdown)
      if (!next) continue
    } else {
      next = current
    }

    const location: DiagnosticContext = { file: sourceFile, page: pageId, channel: 'both' }
    let finalMdx = current.mdx
    const manualChannelImageUrls = new Set([...current.imageUrls, ...next.imageUrls])

    if (projection.hasChannelDiff) {
      const lineOrigins = (version: CompiledChannelVersion, ch: Channel): MergeOrigin[][] =>
        version.adapted.provenance.outputLines.map(line =>
          line === null ? [] : [{ channel: ch, file: sourceFile, line }],
        )

      const runMerge = (nextAdapted: AdaptedPage) =>
        mergeMarkdown({
          current: {
            ...current.adapted,
            origins: lineOrigins(current, 'current'),
            context: { file: sourceFile, page: pageId, channel: 'current' },
          },
          next: {
            ...nextAdapted,
            origins: lineOrigins(next!, 'next'),
            context: { file: sourceFile, page: pageId, channel: 'next' },
          },
          context: location,
        })

      let merged = runMerge(next.adapted)
      if ('errors' in merged) {
        const aliased = input.adapters.aliasChannelHeadings(current.adapted, next.adapted, merged.errors)
        if (aliased) {
          next = { ...next, adapted: aliased }
          merged = runMerge(aliased)
        }
      }
      if ('errors' in merged) {
        allErrors.push(...merged.errors)
        continue
      }

      const inputLines = [...current.adapted.provenance.inputLines, ...next.adapted.provenance.inputLines]
      const offset = current.adapted.provenance.inputLines.length
      const sourceLine = (ch: Channel, adaptedLine: number) => {
        const line = (ch === 'current' ? current : next!).adapted.provenance.outputLines[adaptedLine - 1]
        return line == null ? null : line + (ch === 'next' ? offset : 0)
      }
      const mergedLineCount = merged.markdown.split('\n').length
      const virtualLines: (number | null)[] = Array.from({ length: mergedLineCount }, () => null)
      if (merged.unchanged) {
        for (let i = 0; i < merged.origins.length; i += 1) {
          virtualLines[i] = sourceLine('current', i + 1)
        }
      } else {
        for (const emission of merged.emissions) {
          const src = emission.sources[0]
          for (let line = emission.span.startLine; line < emission.span.endLine; line += 1) {
            virtualLines[line - 1] = sourceLine(src.channel, src.span.startLine + line - emission.span.startLine)
          }
        }
      }

      const reconciledMerged = reconcileMissingComponentImports({
        markdown: merged.markdown,
        components: merged.components,
        provenance: { inputLines, outputLines: virtualLines },
      })

      const finalized = await input.adapters.mdxAdapter.toMdx(
        reconciledMerged,
        location,
        { preserveFrontMatter: true },
      )
      if ('errors' in finalized) {
        allErrors.push(...finalized.errors)
        continue
      }
      finalMdx = finalized.mdx
    }

    // Check product names on final MDX
    const manualNotices: CloudDocsError[] = []
    if (productNames) {
      const productSources: ProductNameSource[] = [
        { kind: 'source', file: sourceFile, text: current.productSourceText },
        ...(projection.hasChannelDiff ? [{ kind: 'source' as const, file: sourceFile, text: next.productSourceText }] : []),
      ]
      const checked = checkProductNames({
        mdx: finalMdx,
        rules: productNames,
        manual: target.manual,
        sources: productSources,
        rulesFile: 'config/guides/en/product-names.yaml',
        context: location,
      })
      if (checked.errors.length) {
        allErrors.push(...checked.errors)
        continue
      }
      manualNotices.push(...checked.warnings)
      allNotices.push(...checked.warnings)
    }

    manualOutputs.push({
      manual: target.manual,
      publishPath: target.path,
      devOutputPath: devOutputPathForTarget(target.manual, target.path),
      mdx: finalMdx,
      sha256: sha256Hex(finalMdx),
      channels: {
        currentSha256: current.sha256,
        nextSha256: next.sha256,
      },
      notices: manualNotices,
      imageUrls: [...manualChannelImageUrls].sort(),
    })
  }

  if (allErrors.length) {
    return { errors: allErrors }
  }

  const sharedConfigSha256 =
    input.sharedConfigSha256 ??
    sha256Hex(
      JSON.stringify({
        variables: input.variablesJsonText,
        productNames: input.productNamesYamlText ?? null,
        fragments: [...fragmentDeps.values()]
          .sort((a, b) => a.path.localeCompare(b.path))
          .map(frag => ({ path: frag.path, sha256: frag.sha256 })),
      }),
    )

  const receipt = buildCloudPageReceipt({
    pageId,
    config,
    masterSha: input.masterSha,
    devCommit: input.devCommit,
    channel: input.channel,
    sourceSha256: sha256Hex(input.sourceMdText),
    activeFeatures: projection.featureIds.length ? {
      current: projection.featureIds.filter(id => features.get(id)?.stage === 'current'),
      next: projection.featureIds,
    } : undefined,
    sharedConfigSha256,
    outputs: manualOutputs.map(output => ({
      manual: output.manual,
      path: output.devOutputPath,
      sha256: output.sha256,
      channels: {
        current_sha256: output.channels.currentSha256,
        next_sha256: output.channels.nextSha256,
      },
    })),
  })

  return {
    pageId,
    config,
    hasChannelDiff: projection.hasChannelDiff,
    outputs: manualOutputs,
    receipt,
    uiTags,
    notices: allNotices,
    imageUrls: [...allImageUrls].sort(),
    dependencies: {
      fragments: [...fragmentDeps.values()].sort((a, b) => a.path.localeCompare(b.path)),
      variables: [...variableDeps.values()].sort((a, b) => a.key.localeCompare(b.key)),
    },
  }
}
