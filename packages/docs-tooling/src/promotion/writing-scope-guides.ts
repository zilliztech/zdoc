import { isDeepStrictEqual } from 'node:util'
import { targetForCloudManual } from '../cloud-docs/core/handoff/receipt.ts'
import { sha256Hex, type CloudManual } from '../cloud-docs/core/types.ts'
import { parseFeatureBlocks } from '../features/parser.ts'
import type { FeatureCatalog } from '../features/schema.ts'
import { filterCodeVariants } from '../localized-docs/adapters/code-variant-filter.ts'
import { validateSourceShell } from '../localized-docs/core/assemble.ts'
import { maskCodeAndComments, maskCodeAndCommentsWithRanges } from '../localized-docs/core/ui-tags.ts'
import { markdownLines } from '../shared-docs/core/blocks.ts'
import { filterContent } from '../shared-docs/core/transforms/filter.ts'
import { readFiles } from './git.ts'
import type { GuideRiskItem } from './guide-risk.ts'
import { guideSnapshot } from './sources.ts'
import type { GuideSource } from './types.ts'

type Evidence = { whole: Set<CloudManual>; blocks: Map<CloudManual, string[]> }
type Page = { id: string; source: GuideSource; switches: Map<string, Evidence>; verified: boolean }

function product(text: string, file: string, manual: CloudManual) {
  const target = targetForCloudManual(manual)
  const filtered = filterContent(markdownLines(text).map((text, i) => ({
    text, origin: { file, line: i + 1, kind: 'inline' as const },
  })), target)
  if ('errors' in filtered) throw new Error('Invalid product filter')
  const markdown = filterCodeVariants(filtered.lines.map(line => line.text).join('\n'), target)
  if (!/<!--|\{\s*\/|\S $/m.test(markdown)) return markdownLines(markdown).filter(line => line.trim()).join('\n')
  // Match guideRisk's prose visibility without discarding literal examples in code.
  const { proseCommentRanges, htmlCommentRanges, fenceRanges, masked } = maskCodeAndCommentsWithRanges(markdown)
  const chars = markdown.split('')
  for (const [start, end] of [...proseCommentRanges, ...htmlCommentRanges]) {
    for (let i = start; i < end; i++) if (chars[i] !== '\n') chars[i] = ''
  }
  const maskedLines = markdownLines(masked)
  return markdownLines(chars.join('')).map((line, i) => {
    if (fenceRanges.some(({ start, end }) => start <= i && i <= end) ||
      (/^(?: {4}|\t)/.test(line) && !maskedLines[i].trim())) return line
    return line.replace(/(?<=[^\s\\]) $/u, '')
  }).filter(line => line.trim()).join('\n')
}

function evidence(page: GuideSource, native: FeatureCatalog, text: string | undefined,
  projection: { currentMarkdown: string; nextMarkdown: string }) {
  const switches = new Map<string, Evidence>()
  function gate(key: string) {
    if (!switches.has(key)) switches.set(key, { whole: new Set(), blocks: new Map() })
    return switches.get(key)!
  }
  function block(key: string, before: string, after: string) {
    const { blocks } = gate(key)
    for (const { manual } of page.publish) {
      const initial = product(before, page.file, manual)
      const next = product(after, page.file, manual)
      if (initial === next) continue
      if (!blocks.has(manual)) blocks.set(manual, [])
      blocks.get(manual)!.push(sha256Hex(JSON.stringify([initial, next])))
    }
  }

  for (const binding of page.bindings) {
    if (binding.file === page.file) continue
    const key = binding.feature ? 'feature/' + binding.feature : 'toc/en/cloud/' + page.page
    const channel = binding.feature ? binding.kind === 'retired_by' ? 'retire-in-next' : 'next' : binding.tocChannel
    const { whole } = gate(key)
    for (const { manual, routeChannel = page.channel } of page.publish) {
      if (routeChannel === channel && (!binding.tocManuals || binding.tocManuals.includes(manual))) whole.add(manual)
    }
  }

  if (page.bindings.some(binding => binding.file === page.file && binding.feature)) {
    if (!text) throw new Error('Missing native input')
    const shell = validateSourceShell(text, { file: page.file })
    if ('errors' in shell) throw new Error('Invalid native input')
    const body = shell.bodyText
    for (const part of parseFeatureBlocks(body, maskCodeAndComments(body), native, 'en')) {
      if (part.feature.stage === 'next') block('feature/' + part.feature.id, part.before, part.after)
      if (part.successor?.feature.stage === 'next') {
        block('feature/' + part.successor.feature.id, part.after, part.successor.text)
      }
    }
  } else if (page.bindings.some(binding => binding.file === page.file)) {
    block('en/cloud/' + page.page, projection.currentMarkdown, projection.nextMarkdown)
  }
  return switches
}

export function guideSwitches(root: string, sha: string, native: FeatureCatalog, issues: string[], source: string) {
  const { scan, projections } = guideSnapshot(root, sha, new Set())
  if (scan.issues.length) issues.push(source + '的指南来源不完整。')
  // The page-wide projection has already discarded individual Feature boundaries.
  // Reopen only bodies with active native bindings, in a single Git batch.
  const paths = scan.sources.filter(p => p.bindings.some(b => b.file === p.file && b.feature)).map(p => p.file)
  const files = paths.length ? readFiles(root, sha, paths) : new Map<string, string>()
  const pages = new Map<string, Page>()
  let uncertain = false
  for (const page of scan.sources) {
    const id = 'en/cloud/' + page.page
    let switches = new Map<string, Evidence>()
    let verified = false
    try {
      switches = evidence(page, native, files.get(page.file), projections.get(page.page)!)
      verified = [...switches.values()].every(gate => gate.whole.size || gate.blocks.size)
    } catch {
      // A rejected projection says nothing about switches on other pages.
    }
    if (!verified) uncertain = true
    pages.set(id, { id, source: page, switches, verified })
  }
  if (uncertain) issues.push(source + '的部分指南开关无法确认适用产品，请核对目录挂载和正文筛选条件。')
  return { pages, complete: !scan.issues.length }
}

export function guideItem({ id, source, switches }: Page, selected: string[]) {
  const audiences = source.publish.flatMap(({ manual }) => selected.some(key => {
    const gate = switches.get(key)
    return gate?.whole.has(manual) || gate?.blocks.has(manual)
  }) ? [manual === 'guides' ? 'en SaaS' : 'en BYOC'] : [])
  return { id, file: source.file, labels: [source.page], audiences }
}

export function changedGuides(before: Map<string, Page>, after: Map<string, Page>, risks: GuideRiskItem[], issues: string[]) {
  const changed = new Set<string>()
  let uncertain = false
  for (const risk of risks) {
    const id = 'en/cloud/' + risk.page
    const page = after.get(id)
    if (!page) continue
    if (risk.incomplete?.length) uncertain = true
    let matched = false
    for (const [key, gate] of page.switches) {
      const blocks = gate.blocks.get(risk.manual)
      const prior = before.get(id)?.switches.get(key)?.blocks.get(risk.manual)
      if (gate.whole.has(risk.manual) || (risk.kind === 'body' && !isDeepStrictEqual(blocks, prior))) {
        changed.add(key)
        matched = true
      }
    }
    // A template-only edit can change a preview without changing the markup
    // of any individual feature. Do not attribute it to every feature on the page.
    if (!matched && risk.kind === 'body' && risk.current !== risk.next) uncertain = true
  }
  if (uncertain) issues.push('部分指南变更无法确认对应的开关，请核对正文、变量和片段。')
  return changed
}
