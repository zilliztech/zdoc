import MarkdownIt from 'markdown-it'
import { projectCurrentNext } from '../cloud-docs/core/project-channel.ts'
import { validateChannelTags, validateSourceShell } from '../localized-docs/core/assemble.ts'
import { maskCodeAndCommentsWithRanges } from '../localized-docs/core/ui-tags.ts'
import { collectHeadings } from '../shared-docs/core/links/anchors.ts'
import { parseFeatureBlocks } from './parser.ts'
import { projectFeatures } from './project.ts'
import type { FeatureCatalog } from './schema.ts'

interface Replacement {
  file: string
  anchor: string | null
  line: number
  feature: string
  successor?: string
  before: string
  after: string
  later?: string
  active: 'before' | 'after' | 'later'
}

interface Warning extends Pick<Replacement, 'file' | 'anchor' | 'line' | 'feature'> {
  reason: 'current-only' | 'ambiguous'
  check: string[]
}

export function inspectPage(file: string, source: string, catalog: FeatureCatalog) {
  const shell = validateSourceShell(source, { file })
  if ('errors' in shell) throw new Error(file + ': ' + shell.errors[0].code)
  const body = shell.bodyText
  const errors = validateChannelTags(body, undefined, { file })
  if (errors.length) throw new Error(file + ': ' + errors[0].code)
  const views = projectFeatures(body, catalog, 'en')
  const { masked, fenceRanges } = maskCodeAndCommentsWithRanges(body)
  const lines = body.split('\n')
  const legacy: string[] = []
  if (/<NextChannel(?=[\s/>])/u.test(masked)) legacy.push('NextChannel')
  if (fenceRanges.some(range => {
    const fence = lines.slice(range.start, range.end + 1).join('\n')
    if (!fence.includes('-channel-')) return false
    const { currentMarkdown, nextMarkdown } = projectCurrentNext(fence)
    return currentMarkdown !== fence || nextMarkdown !== fence
  })) legacy.push('code-directive')

  const surfaces: string[] = []
  const replacements: Replacement[] = []
  const summary = { file, features: views.featureIds, legacy, surfaces }
  if (!legacy.length && !views.featureIds.length) return { summary, replacements }
  const markup = /<(?:NextChannel|Feature|Current|Next)(?=[\s/>])/u
  const gatedLines = masked.split('\n').filter(line => markup.test(line))
  const blocks = parseFeatureBlocks(body, masked, catalog, 'en')
  const content = [views.currentMarkdown, views.nextMarkdown]
  const headingList = (text: string) => collectHeadings(text).map(h => h.level + ':' + h.text).join('\n')
  if (gatedLines.some(line => /^ *#{1,6} /u.test(line)) ||
      headingList(views.currentMarkdown) !== headingList(views.nextMarkdown) ||
      blocks.some(block => [block.before, block.after, block.successor?.text]
        .some(branch => branch && collectHeadings(branch).length))) surfaces.push('heading')
  const parser = new MarkdownIt()
  if (content.some(text => parser.parse(text, {}).some(token => token.type === 'table_open'))) surfaces.push('table')
  if (/<(?:include|exclude)(?=[\s/>])/u.test(masked)) surfaces.push('product')
  if (legacy.includes('code-directive')) surfaces.push('code')
  if (views.featureIds.length || legacy.includes('NextChannel')) surfaces.push('body')

  const headings = collectHeadings(body)
  for (const block of blocks) {
    if (!block.before || !block.after) continue
    const line = body.slice(0, block.start).split('\n').length
    const heading = headings.filter(h => h.line <= line).at(-1)
    // A standalone closing tag owns its line ending. This is not a branch edit.
    const branch = (value: string) => body[block.end - 1] === '\n' ? value.replace(/\n$/u, '') : value
    replacements.push({
      file, line: shell.bodyStart + line, anchor: heading?.cloud ?? null,
      feature: block.feature.id, successor: block.successor?.feature.id,
      before: branch(block.before), after: branch(block.after),
      later: block.successor && branch(block.successor.text),
      active: block.successor?.feature.stage === 'current' ? 'later' :
        block.feature.stage === 'current' ? 'after' : 'before',
    })
  }
  return { summary, replacements }
}

function sameBody(a: Replacement, b: Replacement) {
  return a.before === b.before && a.after === b.after && a.successor === b.successor && a.later === b.later
}

function sameSection(a: Replacement, b: Replacement) {
  return a.file === b.file && a.anchor === b.anchor
}

function pending(block: Replacement) {
  const ids: string[] = []
  if (block.active === 'before') ids.push(block.feature)
  if (block.active !== 'later' && block.successor) ids.push(block.successor)
  return ids
}

function warning(block: Replacement, reason: Warning['reason'], check = pending(block)): Warning {
  const { file, line, feature, anchor } = block
  return { file, line, feature, anchor, reason, check }
}

function comparePair(old: Replacement, next: Replacement): Warning | undefined {
  if (!pending(next).length || sameBody(old, next)) return
  if (old.active !== next.active || old.successor !== next.successor) return warning(next, 'ambiguous')
  if (old[old.active] === next[next.active]) return
  const check = pending(next).filter(id => id === next.feature ? old.after === next.after : old.later === next.later)
  if (check.length) return warning(next, 'current-only', check)
}

function bestMatches(block: Replacement, options: Replacement[]) {
  // Retained current text in one section and pending text elsewhere can
  // both identify the original. A location match cannot break that tie.
  const matches = options.filter(row => sameSection(row, block) ||
    row.before === block.before || row.after === block.after ||
    (block.later !== undefined && row.later === block.later))
  if (matches.length) return matches
  const file = options.filter(row => row.file === block.file)
  return file.length ? file : options
}

// Match exact unchanged blocks first. Never associate a correction with an
// arbitrary ordinal or let a moved copy conceal an edit at its previous location.
export function compareReplacements(before: Replacement[], after: Replacement[]): Warning[] {
  const result: Warning[] = []
  for (const id of new Set(after.map(row => row.feature))) {
    const old = before.filter(row => row.feature === id)
    const next = after.filter(row => row.feature === id)
    const moved: { original: Replacement, crossPage: boolean }[] = []
    const erase = (matches: (a: Replacement, b: Replacement) => boolean) => {
      for (const original of [...old]) {
        const i = next.findIndex(value => sameBody(original, value) && matches(original, value))
        if (i < 0) continue
        old.splice(old.indexOf(original), 1)
        const [copy] = next.splice(i, 1)
        if (!sameSection(original, copy)) moved.push({ original, crossPage: original.file !== copy.file })
      }
    }
    erase(sameSection)
    erase((a, b) => a.file === b.file)
    erase(() => true)
    for (const candidate of next) {
      if (!pending(candidate).length) continue
      // A copy on another page can hide a correction even if the original
      // heading changed. Require retained pending text for a renamed section.
      const competingCopy = moved.some(({ original, crossPage }) =>
        !sameBody(original, candidate) && (sameSection(original, candidate) ||
          (crossPage && original.file === candidate.file && comparePair(original, candidate))))
      const options = bestMatches(candidate, old)
      if (competingCopy || options.length > 1) {
        result.push(warning(candidate, 'ambiguous'))
        continue
      }
      if (!options.length) continue
      const reverse = bestMatches(options[0], next)
      if (!reverse.includes(candidate)) continue
      const issue = reverse.length === 1 ? comparePair(options[0], candidate) : warning(candidate, 'ambiguous')
      if (issue) result.push(issue)
    }
  }
  return result.sort((a, b) => a.file.localeCompare(b.file, 'en') || a.line - b.line)
}
