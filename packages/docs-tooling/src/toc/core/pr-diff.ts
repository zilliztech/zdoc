import type { TocChannel, TocNode, TocSite, TocTreeDocument } from './types.ts'

export type TocPrDiffClassification = 'NEW_CURRENT_PAGE' | 'PROMOTED_TO_CURRENT'

export type TocPrDiffSkipReason =
  | 'missing-base'
  | 'invalid-base'
  | 'missing-head'
  | 'invalid-head'

export interface TocPrDiffSkippedSite {
  site: TocSite
  reason: TocPrDiffSkipReason
  detail?: string
}

export interface TocPrDiffFinding {
  site: TocSite
  pageId: string
  file: string
  line: number
  effectiveChannel: TocChannel
  classification: TocPrDiffClassification
  isIndex: boolean
}

export interface TocPrDiffSiteReport {
  site: TocSite
  findings: TocPrDiffFinding[]
  newCurrentCount: number
  promotedToCurrentCount: number
}

export interface TocPrDiffReport {
  baseRef?: string
  sites: TocPrDiffSiteReport[]
  skippedSites: TocPrDiffSkippedSite[]
  findings: TocPrDiffFinding[]
  newCurrentCount: number
  promotedToCurrentCount: number
}

type DeploymentView = 'current' | 'next'

function viewsForChannel(channel: TocChannel): readonly DeploymentView[] {
  if (channel === 'next') return ['next']
  if (channel === 'retire-in-next') return ['current']
  return ['current', 'next']
}

function normalizePositiveLine(line: number | undefined): number {
  return typeof line === 'number' && Number.isInteger(line) && line > 0 ? line : 1
}

interface MountedPageOccurrence {
  pageId: string
  file: string
  line: number
  effectiveChannel: TocChannel
  hidden: boolean
  isIndex: boolean
}

function collectMountedPageOccurrences(tree: TocTreeDocument): MountedPageOccurrence[] {
  const occurrences: MountedPageOccurrence[] = []

  const walkNodes = (
    nodes: readonly TocNode[],
    file: string,
    parentChannel: TocChannel,
  ): void => {
    for (const node of nodes) {
      if (node.kind === 'page') {
        occurrences.push({
          pageId: node.page,
          file,
          line: normalizePositiveLine(node.line),
          effectiveChannel: node.channel ?? parentChannel,
          hidden: node.status === 'hidden',
          isIndex: false,
        })
        continue
      }

      if (node.kind === 'group') {
        const effectiveChannel = node.channel ?? parentChannel
        if (node.index) {
          occurrences.push({
            pageId: node.index,
            file,
            line: normalizePositiveLine(node.line),
            effectiveChannel,
            hidden: false,
            isIndex: true,
          })
        }
        walkNodes(node.pages, file, effectiveChannel)
        continue
      }

      // Link nodes (shortcut `ref:` and external/absolute `link:`) do not mount pages.
    }
  }

  for (const section of tree.index.sections) {
    if (section.index) {
      occurrences.push({
        pageId: section.index,
        file: 'index.yaml',
        line: normalizePositiveLine(section.line),
        effectiveChannel: 'current',
        hidden: false,
        isIndex: true,
      })
    }
    const sectionDoc = tree.sections.get(section.file)
    if (sectionDoc) {
      walkNodes(sectionDoc.pages, section.file, 'current')
    }
  }

  const releasesMeta = tree.index.extra_sidebars?.releasesSidebar
  if (releasesMeta) {
    const releasesDoc = tree.extraSidebars.get(releasesMeta.file)
    if (releasesDoc) {
      walkNodes(releasesDoc.pages, releasesMeta.file, 'current')
    }
  }

  return occurrences
}

export function diffTocMountedPages(
  baseTree: TocTreeDocument,
  headTree: TocTreeDocument,
): TocPrDiffFinding[] {
  const baseOccurrences = collectMountedPageOccurrences(baseTree)
  const baseAllPages = new Set<string>()
  const baseLiveCurrent = new Set<string>()

  for (const entry of baseOccurrences) {
    baseAllPages.add(entry.pageId)
    if (!entry.hidden && viewsForChannel(entry.effectiveChannel).includes('current')) {
      baseLiveCurrent.add(entry.pageId)
    }
  }

  const headOccurrences = collectMountedPageOccurrences(headTree)
  const findings: TocPrDiffFinding[] = []
  const flaggedPages = new Set<string>()

  for (const entry of headOccurrences) {
    if (entry.hidden) continue
    if (!viewsForChannel(entry.effectiveChannel).includes('current')) continue
    if (baseLiveCurrent.has(entry.pageId)) continue
    if (flaggedPages.has(entry.pageId)) continue

    flaggedPages.add(entry.pageId)
    findings.push({
      site: headTree.site,
      pageId: entry.pageId,
      file: entry.file,
      line: normalizePositiveLine(entry.line),
      effectiveChannel: entry.effectiveChannel,
      classification: baseAllPages.has(entry.pageId) ? 'PROMOTED_TO_CURRENT' : 'NEW_CURRENT_PAGE',
      isIndex: entry.isIndex,
    })
  }

  return findings
}

export function diffTocSites(
  pairs: ReadonlyArray<{
    site: TocSite
    baseTree?: TocTreeDocument
    headTree?: TocTreeDocument
    skipReason?: TocPrDiffSkipReason
    skipDetail?: string
  }>,
  options: { baseRef?: string } = {},
): TocPrDiffReport {
  const sites: TocPrDiffSiteReport[] = []
  const skippedSites: TocPrDiffSkippedSite[] = []
  const findings: TocPrDiffFinding[] = []

  for (const pair of pairs) {
    if (!pair.baseTree || !pair.headTree) {
      const reason: TocPrDiffSkipReason =
        pair.skipReason ?? (!pair.baseTree ? 'missing-base' : 'missing-head')
      skippedSites.push({
        site: pair.site,
        reason,
        ...(pair.skipDetail !== undefined ? { detail: pair.skipDetail } : {}),
      })
      continue
    }
    const siteFindings = diffTocMountedPages(pair.baseTree, pair.headTree)
    const newCurrentCount = siteFindings.filter(item => item.classification === 'NEW_CURRENT_PAGE').length
    const promotedToCurrentCount = siteFindings.filter(item => item.classification === 'PROMOTED_TO_CURRENT').length
    sites.push({
      site: pair.site,
      findings: siteFindings,
      newCurrentCount,
      promotedToCurrentCount,
    })
    findings.push(...siteFindings)
  }

  return {
    ...(options.baseRef !== undefined ? { baseRef: options.baseRef } : {}),
    sites,
    skippedSites,
    findings,
    newCurrentCount: findings.filter(item => item.classification === 'NEW_CURRENT_PAGE').length,
    promotedToCurrentCount: findings.filter(item => item.classification === 'PROMOTED_TO_CURRENT').length,
  }
}

export function escapeWorkflowCommandProperty(value: string): string {
  return value
    .replace(/%/g, '%25')
    .replace(/\r/g, '%0D')
    .replace(/\n/g, '%0A')
    .replace(/:/g, '%3A')
    .replace(/,/g, '%2C')
}

export function escapeWorkflowCommandMessage(value: string): string {
  return value
    .replace(/%/g, '%25')
    .replace(/\r/g, '%0D')
    .replace(/\n/g, '%0A')
}

export function formatPrDiffAnnotations(
  findings: readonly TocPrDiffFinding[],
  options: { tocRootPrefix?: string } = {},
): string[] {
  const prefix = (options.tocRootPrefix ?? 'toc').replace(/\/+$/, '')
  const annotations: string[] = []
  for (const finding of findings) {
    if (finding.classification !== 'NEW_CURRENT_PAGE') continue
    const filePath = prefix
      ? `${prefix}/${finding.site}/guides/${finding.file}`
      : `${finding.site}/guides/${finding.file}`
    const line = normalizePositiveLine(finding.line)
    const title = 'New page publishes directly to Production (current)'
    const role = finding.isIndex ? ' (category index)' : ''
    const message =
      `Page "${finding.pageId}"${role} enters Production (current) immediately ` +
      `(effective channel: ${finding.effectiveChannel}). If this is pre-release content for Next, ` +
      `set channel: next or place it under a channel: next group.`
    annotations.push(
      `::warning file=${escapeWorkflowCommandProperty(filePath)},line=${line},title=${escapeWorkflowCommandProperty(title)}::${escapeWorkflowCommandMessage(message)}`,
    )
  }
  return annotations
}

export function formatMarkdownInlineCode(
  value: string,
  options: { escapePipes?: boolean } = {},
): string {
  let normalized = value.replace(/\r?\n/g, ' ')
  if (options.escapePipes) {
    normalized = normalized.replace(/\|/g, '\\|')
  }
  let maxBackticks = 0
  for (const match of normalized.matchAll(/`+/g)) {
    if (match[0].length > maxBackticks) {
      maxBackticks = match[0].length
    }
  }
  const fence = '`'.repeat(maxBackticks + 1)
  const needsSpacePadding =
    normalized.startsWith('`') ||
    normalized.endsWith('`') ||
    (normalized.startsWith(' ') && normalized.endsWith(' ') && normalized.trim().length > 0)
  return needsSpacePadding ? `${fence} ${normalized} ${fence}` : `${fence}${normalized}${fence}`
}

function describeSkipReason(reason: TocPrDiffSkipReason): string {
  switch (reason) {
    case 'missing-base':
      return 'no base TOC at base commit'
    case 'invalid-base':
      return 'base TOC could not be loaded or parsed'
    case 'missing-head':
      return 'no head TOC in workspace'
    case 'invalid-head':
      return 'head TOC could not be loaded or parsed'
  }
}

function renderSkippedSitesLines(skippedSites: readonly TocPrDiffSkippedSite[]): string[] {
  if (skippedSites.length === 0) return []
  const lines: string[] = ['Skipped sites:']
  for (const entry of skippedSites) {
    const detailSuffix = entry.detail ? ` (${formatMarkdownInlineCode(entry.detail)})` : ''
    lines.push(`- ${formatMarkdownInlineCode(entry.site)}: ${describeSkipReason(entry.reason)}${detailSuffix}`)
  }
  return lines
}

function renderFindingsTable(findings: readonly TocPrDiffFinding[], tocRootPrefix: string): string[] {
  const prefix = tocRootPrefix.replace(/\/+$/, '')
  const lines: string[] = [
    '| Site | Page | Location | Channel | Role |',
    '| --- | --- | --- | --- | --- |',
  ]
  for (const finding of findings) {
    const filePath = prefix
      ? `${prefix}/${finding.site}/guides/${finding.file}`
      : `${finding.site}/guides/${finding.file}`
    const line = normalizePositiveLine(finding.line)
    const role = finding.isIndex ? 'Category index' : 'Page'
    lines.push(
      `| ${formatMarkdownInlineCode(finding.site, { escapePipes: true })} | ${formatMarkdownInlineCode(finding.pageId, { escapePipes: true })} | ${formatMarkdownInlineCode(`${filePath}:${line}`, { escapePipes: true })} | ${formatMarkdownInlineCode(finding.effectiveChannel, { escapePipes: true })} | ${role} |`,
    )
  }
  return lines
}

export function formatPrDiffSummaryMarkdown(
  report: TocPrDiffReport,
  options: { tocRootPrefix?: string } = {},
): string {
  const tocRootPrefix = options.tocRootPrefix ?? 'toc'
  const lines: string[] = ['### TOC Production Publish Check', '']
  const baseLabel = report.baseRef ? ` (${formatMarkdownInlineCode(report.baseRef.slice(0, 12))})` : ''

  if (report.sites.length === 0 && report.skippedSites.length > 0) {
    lines.push(`Unable to compare any TOC sites against base${baseLabel}.`)
    lines.push('')
    lines.push(...renderSkippedSitesLines(report.skippedSites))
    lines.push('')
    return `${lines.join('\n')}\n`
  }

  if (report.findings.length === 0) {
    lines.push(`No new production (\`current\`) pages detected compared to base${baseLabel}.`)
    if (report.skippedSites.length > 0) {
      lines.push('')
      lines.push(...renderSkippedSitesLines(report.skippedSites))
    }
    lines.push('')
    return `${lines.join('\n')}\n`
  }

  const newPages = report.findings.filter(item => item.classification === 'NEW_CURRENT_PAGE')
  const promotedPages = report.findings.filter(item => item.classification === 'PROMOTED_TO_CURRENT')

  if (newPages.length > 0) {
    lines.push(`#### New Production Pages (${newPages.length})`)
    lines.push('')
    lines.push(
      'These brand-new pages will publish directly to Production (`current`). If any belong in Next pre-release, add `channel: next` or place them under a `channel: next` group.',
    )
    lines.push('')
    lines.push(...renderFindingsTable(newPages, tocRootPrefix))
    lines.push('')
  }

  if (promotedPages.length > 0) {
    lines.push(`#### Promoted to Production (${promotedPages.length})`)
    lines.push('')
    lines.push('Existing `next` or `hidden` pages promoted to Production (`current`).')
    lines.push('')
    lines.push(...renderFindingsTable(promotedPages, tocRootPrefix))
    lines.push('')
  }

  if (report.skippedSites.length > 0) {
    lines.push(...renderSkippedSitesLines(report.skippedSites))
    lines.push('')
  }

  return `${lines.join('\n')}\n`
}
