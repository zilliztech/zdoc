import MarkdownIt from 'markdown-it'
import { markdownLines } from '../../shared-docs/core/blocks.ts'
import { collectExplicitAnchors, headingText, withoutFrontMatter } from '../../shared-docs/core/links/anchors.ts'
import type { DiagnosticContext, LocalizedDocsError } from './types.ts'
import { localizedError } from './types.ts'
import {
  computeLineStarts,
  createJsExpressionScanCache,
  isEscapedAt,
  maskCodeAndCommentsWithRanges,
  scanJsExpression,
  scanJsxOpenTag,
  stripBlockquotePrefix,
} from './ui-tags.ts'

export const REVIEW_TODOS_START_MARKER = '<!-- localized-docs:review-todos:start -->'
export const REVIEW_TODOS_END_MARKER = '<!-- localized-docs:review-todos:end -->'

export type ChannelView = 'current' | 'next'

export interface ReviewTodoItem {
  text: string
  checked: boolean
  /** 1-based line number in normalized PR body. */
  line: number
  rawLine: string
}

export interface ReviewTodosOptions {
  /** When true, complete absence of the controlled block fails closed with REVIEW_TODOS_MARKER_MISSING. */
  requireBlock?: boolean
  file?: string
}

export interface ReviewTodosResult {
  ok: boolean
  hasBlock: boolean
  totalCount: number
  resolvedCount: number
  unresolvedItems: ReviewTodoItem[]
  items: ReviewTodoItem[]
  errors: LocalizedDocsError[]
}

export interface ProjectedHeadingAnchor {
  text: string
  level: number
  /** 1-based line number in the projected MDX string. */
  line: number
  anchor: string
  explicit: boolean
}

export interface ProjectedChannelView {
  channel: ChannelView
  mdx: string
  headings: ProjectedHeadingAnchor[]
  explicitIds: { id: string; line: number }[]
  errors: LocalizedDocsError[]
}

export interface DualChannelProjectionResult {
  ok: boolean
  current: ProjectedChannelView
  next: ProjectedChannelView
  errors: LocalizedDocsError[]
}

const START_MARKER_RE = /<!--\s*localized-docs:review-todos:start\s*-->/g
const END_MARKER_RE = /<!--\s*localized-docs:review-todos:end\s*-->/g
const ANY_MARKER_HINT_RE = /localized-docs:review-todos/gi

const TASK_ITEM_RE = /^[ \t]*(?:[-*+]|\d+[.)])[ \t]+\[([ xX])\](?:[ \t]+(.*))?$/
const CORRUPTED_TASK_NO_SPACE_RE = /^[ \t]*(?:[-*+]|\d+[.)])[ \t]+\[[ xX]\][^\s(\[:]/
const CORRUPTED_TASK_BOX_RE = /^[ \t]*(?:[-*+]|\d+[.)])[ \t]+\[[^\]]*\](?:[ \t]|$)/

const FRONTMATTER_RE = /^---[ \t]*\n(?:[\s\S]*?\n)?(?:---|\.\.\.)[ \t]*(?:\n|$)/
const NEXT_CHANNEL_TAG_RE = /<\/?NextChannel(?=$|[\s/>])/g
const NEXT_CHANNEL_OPEN_RE = /^<NextChannel\s+action="(include|exclude)"\s*>$/
const CHANNEL_DIRECTIVE_BODY = '(next|current)-channel-(next-line|start|end)'
const CHANNEL_DIRECTIVE_PATTERNS = [
  new RegExp(`^\\s*#\\s*${CHANNEL_DIRECTIVE_BODY}\\s*$`),
  new RegExp(`^\\s*//\\s*${CHANNEL_DIRECTIVE_BODY}\\s*$`),
  new RegExp(`^\\s*/\\*\\s*${CHANNEL_DIRECTIVE_BODY}\\s*\\*/\\s*$`),
  new RegExp(`^\\s*<!--\\s*${CHANNEL_DIRECTIVE_BODY}\\s*-->\\s*$`),
  new RegExp(`^\\s*\\{/\\*\\s*${CHANNEL_DIRECTIVE_BODY}\\s*\\*/\\}\\s*$`),
]

const ZERO_WIDTH_RE = /[\u200B-\u200D\u2060\uFEFF]/g
const EMPTY_HEADING_ANCHOR_RE = /\s*\\?\{#\s*\}$/
const EXPLICIT_HEADING_ANCHOR_RE = /\s*\\?\{#(?<id>(?:.(?!\{#|\}))*.)\\?\}$/

const mdParser = new MarkdownIt({ html: false }).disable('code')

function lineNumberAt(lineStarts: readonly number[], offset: number): number {
  let low = 0
  let high = lineStarts.length
  while (low + 1 < high) {
    const mid = (low + high) >>> 1
    if (lineStarts[mid] <= offset) low = mid
    else high = mid
  }
  return low + 1
}

function maskRangePreservingNewlines(chars: string[], start: number, end: number): void {
  const limit = Math.min(end, chars.length)
  for (let i = Math.max(0, start); i < limit; i += 1) {
    if (chars[i] !== '\n') chars[i] = ' '
  }
}

function isInlineSpanBlockBoundary(line: string, prevBqDepth: number): boolean {
  const { bqDepth, rest } = stripBlockquotePrefix(line)
  if (bqDepth !== prevBqDepth) return true
  return (
    /^[ \t]*$/.test(rest) ||
    /^[ \t]*(?:[-*+]|\d+[.)])[ \t]/.test(rest) ||
    /^[ \t]*#{1,6}(?:[ \t]|$)/.test(rest) ||
    /^[ \t]*<!--/.test(rest) ||
    /^[ \t]*(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})[ \t]*$/.test(rest)
  )
}

/**
 * Mask fenced code blocks (0-3 spaces or blockquote-prefixed) and inline backtick code spans
 * while preserving HTML comments (`<!-- ... -->`) and exact `\n` offsets.
 */
function maskMarkdownCodePreservingHtmlComments(normalized: string): string {
  const lines = markdownLines(normalized)
  const lineStarts = computeLineStarts(normalized)
  const chars = Array.from(normalized)

  let openFence: { char: string; len: number; bqDepth: number } | null = null
  for (let i = 0; i < lines.length; i += 1) {
    const lineStart = lineStarts[i]
    const lineEnd = lineStart + lines[i].length
    const { bqDepth, rest } = stripBlockquotePrefix(lines[i])

    if (!openFence) {
      const openMatch = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(rest)
      if (openMatch && !(openMatch[1][0] === '`' && openMatch[2].includes('`'))) {
        openFence = { char: openMatch[1][0], len: openMatch[1].length, bqDepth }
        maskRangePreservingNewlines(chars, lineStart, lineEnd)
      }
      continue
    }

    maskRangePreservingNewlines(chars, lineStart, lineEnd)
    if (bqDepth < openFence.bqDepth) {
      openFence = null
      continue
    }
    const { rest: closeRest } = stripBlockquotePrefix(lines[i], openFence.bqDepth)
    const closeMatch = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(closeRest)
    if (closeMatch && closeMatch[1][0] === openFence.char && closeMatch[1].length >= openFence.len) {
      openFence = null
    }
  }

  const fenceMasked = chars.join('')
  const fenceMaskedLines = fenceMasked.split('\n')
  const failedTickLens = new Set<number>()
  let i = 0
  let lineIdx = 0
  while (i < fenceMasked.length) {
    if (fenceMasked[i] === '\n') {
      lineIdx += 1
      const prevBqDepth = stripBlockquotePrefix(fenceMaskedLines[lineIdx - 1]).bqDepth
      if (isInlineSpanBlockBoundary(fenceMaskedLines[lineIdx], prevBqDepth)) {
        failedTickLens.clear()
      }
      i += 1
      continue
    }
    if (fenceMasked[i] !== '`') {
      i += 1
      continue
    }
    let tickLen = 0
    while (i + tickLen < fenceMasked.length && fenceMasked[i + tickLen] === '`') tickLen += 1
    if (failedTickLens.has(tickLen)) {
      i += tickLen
      continue
    }

    const startBqDepth = stripBlockquotePrefix(fenceMaskedLines[lineIdx]).bqDepth
    let cursor = i + tickLen
    let cursorLineIdx = lineIdx
    let foundEnd = -1
    while (cursor < fenceMasked.length) {
      if (fenceMasked[cursor] === '\n') {
        cursorLineIdx += 1
        if (
          cursorLineIdx >= fenceMaskedLines.length ||
          isInlineSpanBlockBoundary(fenceMaskedLines[cursorLineIdx], startBqDepth)
        ) {
          break
        }
        cursor += 1
        continue
      }
      if (fenceMasked[cursor] === '`') {
        let closeLen = 0
        while (cursor + closeLen < fenceMasked.length && fenceMasked[cursor + closeLen] === '`') closeLen += 1
        if (closeLen === tickLen) {
          foundEnd = cursor + closeLen
          break
        }
        cursor += closeLen
        continue
      }
      cursor += 1
    }

    if (foundEnd >= 0) {
      maskRangePreservingNewlines(chars, i, foundEnd)
      i = foundEnd
      lineIdx = cursorLineIdx
    } else {
      failedTickLens.add(tickLen)
      i += tickLen
    }
  }

  return chars.join('')
}

export function evaluateReviewTodos(
  prBody: string,
  options: ReviewTodosOptions = {},
): ReviewTodosResult {
  const normalized = prBody.replace(/^\uFEFF/, '').replace(/\r\n|\r/g, '\n')
  const lineStarts = computeLineStarts(normalized)
  const codeMasked = maskMarkdownCodePreservingHtmlComments(normalized)
  const context: DiagnosticContext = options.file ? { file: options.file } : {}

  const starts: { start: number; end: number; line: number }[] = []
  for (const match of codeMasked.matchAll(START_MARKER_RE)) {
    const start = match.index!
    starts.push({
      start,
      end: start + match[0].length,
      line: lineNumberAt(lineStarts, start),
    })
  }

  const ends: { start: number; end: number; line: number }[] = []
  for (const match of codeMasked.matchAll(END_MARKER_RE)) {
    const start = match.index!
    ends.push({
      start,
      end: start + match[0].length,
      line: lineNumberAt(lineStarts, start),
    })
  }

  // Detect any broken / half-markers mentioning localized-docs:review-todos outside well-formed markers.
  for (const match of codeMasked.matchAll(ANY_MARKER_HINT_RE)) {
    const idx = match.index!
    const matchEnd = idx + match[0].length
    const insideWellFormed =
      starts.some(m => m.start <= idx && matchEnd <= m.end) ||
      ends.some(m => m.start <= idx && matchEnd <= m.end)
    if (!insideWellFormed) {
      const line = lineNumberAt(lineStarts, idx)
      return {
        ok: false,
        hasBlock: false,
        totalCount: 0,
        resolvedCount: 0,
        unresolvedItems: [],
        items: [],
        errors: [
          localizedError(
            'REVIEW_TODOS_MARKER_MALFORMED',
            'Malformed or partial review-todos marker detected; expected exact <!-- localized-docs:review-todos:start --> and <!-- localized-docs:review-todos:end --> HTML comments',
            context,
            line,
          ),
        ],
      }
    }
  }

  if (starts.length === 0 && ends.length === 0) {
    if (options.requireBlock) {
      return {
        ok: false,
        hasBlock: false,
        totalCount: 0,
        resolvedCount: 0,
        unresolvedItems: [],
        items: [],
        errors: [
          localizedError(
            'REVIEW_TODOS_MARKER_MISSING',
            `Missing required review-todos block (${REVIEW_TODOS_START_MARKER} ... ${REVIEW_TODOS_END_MARKER})`,
            context,
            1,
          ),
        ],
      }
    }
    return {
      ok: true,
      hasBlock: false,
      totalCount: 0,
      resolvedCount: 0,
      unresolvedItems: [],
      items: [],
      errors: [],
    }
  }

  if (starts.length !== 1 || ends.length !== 1) {
    const line = starts[0]?.line ?? ends[0]?.line ?? 1
    return {
      ok: false,
      hasBlock: false,
      totalCount: 0,
      resolvedCount: 0,
      unresolvedItems: [],
      items: [],
      errors: [
        localizedError(
          'REVIEW_TODOS_MARKER_MALFORMED',
          `Expected exactly one start and one end review-todos marker (found ${starts.length} start, ${ends.length} end)`,
          context,
          line,
        ),
      ],
    }
  }

  if (ends[0].start < starts[0].end) {
    return {
      ok: false,
      hasBlock: false,
      totalCount: 0,
      resolvedCount: 0,
      unresolvedItems: [],
      items: [],
      errors: [
        localizedError(
          'REVIEW_TODOS_MARKER_MALFORMED',
          'Review-todos end marker appears before start marker',
          context,
          ends[0].line,
        ),
      ],
    }
  }

  const startLine = lineNumberAt(lineStarts, starts[0].end)
  const rawLines = normalized.slice(starts[0].end, ends[0].start).split('\n')
  const maskedLines = codeMasked.slice(starts[0].end, ends[0].start).split('\n')

  const items: ReviewTodoItem[] = []
  const errors: LocalizedDocsError[] = []

  for (let i = 0; i < maskedLines.length; i += 1) {
    const lineNum = startLine + i
    const maskedLine = maskedLines[i]
    const rawLine = rawLines[i]

    const maskedMatch = TASK_ITEM_RE.exec(maskedLine)
    if (maskedMatch) {
      const rawMatch = TASK_ITEM_RE.exec(rawLine)
      const checked = maskedMatch[1] === 'x' || maskedMatch[1] === 'X'
      const text = (rawMatch?.[2] ?? maskedMatch[2] ?? '').trim()
      items.push({
        text,
        checked,
        line: lineNum,
        rawLine,
      })
      continue
    }

    if (CORRUPTED_TASK_NO_SPACE_RE.test(maskedLine) || CORRUPTED_TASK_BOX_RE.test(maskedLine)) {
      errors.push(
        localizedError(
          'REVIEW_TODOS_MARKER_MALFORMED',
          `Corrupted review-todo checkbox syntax: ${rawLine.trim()}`,
          context,
          lineNum,
        ),
      )
    }
  }

  if (errors.length > 0) {
    const unresolvedItems = items.filter(item => !item.checked)
    return {
      ok: false,
      hasBlock: true,
      totalCount: items.length,
      resolvedCount: items.length - unresolvedItems.length,
      unresolvedItems,
      items,
      errors,
    }
  }

  const unresolvedItems = items.filter(item => !item.checked)
  const resolvedCount = items.length - unresolvedItems.length
  if (unresolvedItems.length > 0) {
    const summary = unresolvedItems
      .map(item => (item.text ? `L${item.line}: ${item.text}` : `L${item.line}`))
      .join('; ')
    errors.push(
      localizedError(
        'REVIEW_TODOS_UNRESOLVED',
        `${unresolvedItems.length} unresolved review todo(s) remain: ${summary}`,
        context,
        unresolvedItems[0].line,
        { unresolvedItems },
      ),
    )
  }

  return {
    ok: errors.length === 0,
    hasBlock: true,
    totalCount: items.length,
    resolvedCount,
    unresolvedItems,
    items,
    errors,
  }
}

function parseChannelCodeDirective(
  line: string,
): { channel: ChannelView; operation: 'next-line' | 'start' | 'end' } | null {
  for (const pattern of CHANNEL_DIRECTIVE_PATTERNS) {
    const match = pattern.exec(line)
    if (match) {
      return {
        channel: match[1] as ChannelView,
        operation: match[2] as 'next-line' | 'start' | 'end',
      }
    }
  }
  return null
}

function splitFrontmatter(normalized: string): { frontmatter: string; body: string } {
  const fmMatch = FRONTMATTER_RE.exec(normalized)
  if (!fmMatch) return { frontmatter: '', body: normalized }
  return {
    frontmatter: fmMatch[0],
    body: normalized.slice(fmMatch[0].length),
  }
}

interface TextEdit {
  start: number
  end: number
  replacement: string
  isDrop: boolean
}

function resolveFenceLinesForChannel(
  lines: readonly string[],
  startLine: number,
  bodyEnd: number,
  closed: boolean,
  bqDepth: number,
  channel: ChannelView,
): { changed: boolean; projected: string } {
  let hasDirective = false
  for (let i = startLine + 1; i < bodyEnd; i += 1) {
    const codeLine = bqDepth > 0 ? stripBlockquotePrefix(lines[i], bqDepth).rest : lines[i]
    if (parseChannelCodeDirective(codeLine)) {
      hasDirective = true
      break
    }
  }
  if (!hasDirective) {
    return { changed: false, projected: '' }
  }

  // First pass: identify valid vs malformed/unclosed directives so malformed/unclosed
  // directive lines are preserved for validateProjectedChannelView to fail closed.
  const keepDirectiveLine = new Set<number>()
  let activeCheck: ChannelView | null = null
  let activeStartIdx = -1
  let pendingCheckIdx = -1

  for (let i = startLine + 1; i < bodyEnd; i += 1) {
    const codeLine = bqDepth > 0 ? stripBlockquotePrefix(lines[i], bqDepth).rest : lines[i]
    const directive = parseChannelCodeDirective(codeLine)
    if (!directive) {
      pendingCheckIdx = -1
      continue
    }
    if (pendingCheckIdx >= 0) {
      keepDirectiveLine.add(pendingCheckIdx)
      pendingCheckIdx = -1
    }
    if (directive.operation === 'next-line') {
      pendingCheckIdx = i
      continue
    }
    if (directive.operation === 'start') {
      if (activeCheck !== null) {
        keepDirectiveLine.add(i)
      } else {
        activeCheck = directive.channel
        activeStartIdx = i
      }
      continue
    }
    // operation === 'end'
    if (activeCheck === null || activeCheck !== directive.channel) {
      keepDirectiveLine.add(i)
    } else {
      activeCheck = null
      activeStartIdx = -1
    }
  }
  if (pendingCheckIdx >= 0) {
    keepDirectiveLine.add(pendingCheckIdx)
  }
  if (activeCheck !== null && activeStartIdx >= 0) {
    keepDirectiveLine.add(activeStartIdx)
  }

  const out: string[] = [lines[startLine]]
  let activeRegion: ChannelView | null = null
  let pendingLine: ChannelView | null = null

  for (let i = startLine + 1; i < bodyEnd; i += 1) {
    const rawLine = lines[i]
    const codeLine = bqDepth > 0 ? stripBlockquotePrefix(rawLine, bqDepth).rest : rawLine
    const directive = parseChannelCodeDirective(codeLine)
    if (directive) {
      if (keepDirectiveLine.has(i)) {
        out.push(rawLine)
        pendingLine = null
        continue
      }
      if (directive.operation === 'next-line') {
        pendingLine = directive.channel
      } else if (directive.operation === 'start') {
        activeRegion = directive.channel
      } else {
        activeRegion = null
      }
      continue
    }
    const lineChannel = pendingLine ?? activeRegion
    pendingLine = null
    if (lineChannel === null || lineChannel === channel) {
      out.push(rawLine)
    }
  }

  if (closed) {
    out.push(lines[bodyEnd])
  }

  return { changed: true, projected: out.join('\n') }
}

export function projectChannelView(mdx: string, channel: ChannelView): string {
  const normalized = mdx.replace(/\r\n|\r/g, '\n')
  const { frontmatter, body } = splitFrontmatter(normalized)
  const { masked, fenceRanges } = maskCodeAndCommentsWithRanges(body)
  const edits: TextEdit[] = []
  const dropSpans: [number, number][] = []

  let activeGate: { action: 'include' | 'exclude'; openStart: number; openEnd: number } | null = null

  for (const match of masked.matchAll(NEXT_CHANNEL_TAG_RE)) {
    const idx = match.index!
    let gtIdx = -1
    for (let cursor = idx + match[0].length; cursor < masked.length; cursor += 1) {
      if (masked[cursor] === '>') {
        gtIdx = cursor
        break
      }
      if (masked[cursor] === '<') break
    }
    if (gtIdx < 0) continue

    const tagEnd = gtIdx + 1
    const rawTag = masked.slice(idx, tagEnd)
    const isClosing = match[0].startsWith('</')

    if (!isClosing) {
      const openMatch = NEXT_CHANNEL_OPEN_RE.exec(rawTag)
      if (!openMatch) continue
      if (activeGate === null) {
        activeGate = {
          action: openMatch[1] as 'include' | 'exclude',
          openStart: idx,
          openEnd: tagEnd,
        }
      }
      continue
    }

    if (rawTag !== '</NextChannel>' || activeGate === null) continue

    const keep =
      (channel === 'current' && activeGate.action === 'exclude') ||
      (channel === 'next' && activeGate.action === 'include')
    if (keep) {
      edits.push({ start: activeGate.openStart, end: activeGate.openEnd, replacement: '', isDrop: false })
      edits.push({ start: idx, end: tagEnd, replacement: '', isDrop: false })
    } else {
      edits.push({ start: activeGate.openStart, end: tagEnd, replacement: '', isDrop: true })
      dropSpans.push([activeGate.openStart, tagEnd])
    }
    activeGate = null
  }

  if (activeGate !== null) {
    const keep =
      (channel === 'current' && activeGate.action === 'exclude') ||
      (channel === 'next' && activeGate.action === 'include')
    if (keep) {
      edits.push({ start: activeGate.openStart, end: activeGate.openEnd, replacement: '', isDrop: false })
    } else {
      edits.push({ start: activeGate.openStart, end: body.length, replacement: '', isDrop: true })
      dropSpans.push([activeGate.openStart, body.length])
    }
  }

  if (fenceRanges.length > 0) {
    const lines = markdownLines(body)
    const lineStarts = computeLineStarts(body)
    for (const fence of fenceRanges) {
      const fenceStartOffset = lineStarts[fence.start]
      const fenceEndOffset = fence.end < lines.length ? lineStarts[fence.end] + lines[fence.end].length : body.length
      if (dropSpans.some(([dStart, dEnd]) => fenceStartOffset >= dStart && fenceEndOffset <= dEnd)) {
        continue
      }
      if (dropSpans.some(([dStart, dEnd]) => fenceStartOffset < dEnd && fenceEndOffset > dStart)) {
        continue
      }
      const bodyEnd = fence.closed ? fence.end : fence.end + 1
      const resolved = resolveFenceLinesForChannel(
        lines,
        fence.start,
        bodyEnd,
        fence.closed,
        fence.bqDepth,
        channel,
      )
      if (resolved.changed) {
        edits.push({
          start: fenceStartOffset,
          end: fenceEndOffset,
          replacement: resolved.projected,
          isDrop: false,
        })
      }
    }
  }

  if (edits.length === 0) {
    return `${frontmatter}${body}`
  }

  edits.sort((a, b) => a.start - b.start || a.end - b.end)
  const pieces: string[] = []
  let cursor = 0
  for (const edit of edits) {
    if (edit.start < cursor) continue
    pieces.push(body.slice(cursor, edit.start), edit.replacement)
    cursor = edit.end
  }
  pieces.push(body.slice(cursor))

  return `${frontmatter}${pieces.join('')}`
}

export function githubHeadingSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}_ -]/gu, '')
    .replace(/ /g, '-')
}

const OPAQUE_HTML_TAG_RE = /^(?:pre|code|script|style)$/i
const OPAQUE_HTML_PREFIX_RE = /^<(?:pre|code|script|style)(?=[\s/>])/i
const RAW_ATX_HEADING_RE = /^([ \t]*)(#{1,6})(?:[ \t]|$)/
const RAW_BQ_HEADING_RE = /^([ \t]*(?:>[ \t]*)+)(#{1,6})(?:[ \t]|$)/
const PHANTOM_HEADING_RE = /^[ \t]*(?:>[ \t]*)*#{1,6}(?:[ \t]|$)/

/**
 * Mask opaque HTML blocks (`<pre>`, `<code>`, `<script>`, `<style>`) to spaces while preserving
 * exact `\n` offsets, skipping fenced code blocks, HTML/MDX comments, inline backtick spans, and
 * non-opaque JSX opening tags (so literal triple-backticks inside `<pre>...</pre>` cannot open
 * phantom fences, while `<pre>` inside fenced code or attributes cannot open opaque blocks).
 */
function maskOpaqueHtmlBlocksOutsideCode(source: string): string {
  if (!source.includes('<')) return source

  const opaqueRanges: [number, number][] = []
  const jsCache = createJsExpressionScanCache()
  const failedTickLens = new Set<number>()
  let openFence: { char: string; len: number; bqDepth: number } | null = null
  let i = 0

  while (i < source.length) {
    const atLineStart = i === 0 || source[i - 1] === '\n'
    if (atLineStart) {
      const nl = source.indexOf('\n', i)
      const lineEnd = nl >= 0 ? nl : source.length
      const line = source.slice(i, lineEnd)

      if (openFence) {
        const { bqDepth } = stripBlockquotePrefix(line)
        if (bqDepth < openFence.bqDepth) {
          openFence = null
        } else {
          const { rest: closeRest } = stripBlockquotePrefix(line, openFence.bqDepth)
          const closeMatch = /^[ \t]*(`{3,}|~{3,})[ \t]*$/.exec(closeRest)
          if (closeMatch && closeMatch[1][0] === openFence.char && closeMatch[1].length >= openFence.len) {
            openFence = null
          }
          i = nl >= 0 ? nl + 1 : source.length
          continue
        }
      }

      const { bqDepth, rest } = stripBlockquotePrefix(line)
      if (/^[ \t]*$/.test(rest)) {
        failedTickLens.clear()
        i = nl >= 0 ? nl + 1 : source.length
        continue
      }

      const openMatch = /^[ \t]*(`{3,}|~{3,})(.*)$/.exec(rest)
      if (openMatch && !(openMatch[1][0] === '`' && openMatch[2].includes('`'))) {
        failedTickLens.clear()
        openFence = { char: openMatch[1][0], len: openMatch[1].length, bqDepth }
        i = nl >= 0 ? nl + 1 : source.length
        continue
      }
    }

    const ch = source[i]
    if (ch === '\n') {
      i += 1
      continue
    }

    if (source.startsWith('<!--', i)) {
      const end = source.indexOf('-->', i + 4)
      i = end >= 0 ? end + 3 : source.length
      continue
    }

    if (ch === '{' && !isEscapedAt(source, i)) {
      const expr = scanJsExpression(source, i, jsCache)
      if (expr.hasUnclosedBlockComment) break
      if (expr.end >= 0) {
        i = expr.end
        continue
      }
    }

    if (ch === '`') {
      let tickLen = 0
      while (i + tickLen < source.length && source[i + tickLen] === '`') tickLen += 1
      if (isEscapedAt(source, i) || failedTickLens.has(tickLen)) {
        i += tickLen
        continue
      }
      let cursor = i + tickLen
      let matchedEnd = -1
      while (cursor < source.length) {
        if (source[cursor] === '\n') {
          let ws = cursor + 1
          while (ws < source.length && (source[ws] === ' ' || source[ws] === '\t')) ws += 1
          if (ws >= source.length || source[ws] === '\n') break
          cursor += 1
          continue
        }
        if (source[cursor] === '`') {
          let closeLen = 0
          while (cursor + closeLen < source.length && source[cursor + closeLen] === '`') closeLen += 1
          if (closeLen === tickLen) {
            matchedEnd = cursor + closeLen
            break
          }
          cursor += closeLen
          continue
        }
        cursor += 1
      }
      if (matchedEnd >= 0) {
        i = matchedEnd
      } else {
        failedTickLens.add(tickLen)
        i += tickLen
      }
      continue
    }

    if (
      ch === '<' &&
      !isEscapedAt(source, i) &&
      (i === 0 || !/[A-Za-z0-9_$]/.test(source[i - 1]) || OPAQUE_HTML_PREFIX_RE.test(source.slice(i, i + 10)))
    ) {
      const openTag = scanJsxOpenTag(source, i, jsCache)
      if (openTag) {
        if (OPAQUE_HTML_TAG_RE.test(openTag.tagName) && !openTag.selfClosing) {
          const closeRe = new RegExp(`</${openTag.tagName}\\s*>`, 'gi')
          closeRe.lastIndex = openTag.end
          const closeMatch = closeRe.exec(source)
          const closeEnd = closeMatch ? closeMatch.index + closeMatch[0].length : source.length
          opaqueRanges.push([i, closeEnd])
          i = closeEnd
          continue
        }
        i = openTag.end
        continue
      }
    }

    i += 1
  }

  if (opaqueRanges.length === 0) return source
  const chars = source.split('')
  for (const [start, end] of opaqueRanges) {
    maskRangePreservingNewlines(chars, start, end)
  }
  return chars.join('')
}

/**
 * Prepare MDX/Markdown for heading extraction while preserving exact 1-based line numbers:
 * - Masks front matter (when `stripFrontMatter` is true), opaque HTML blocks (`<pre>`, `<code>`,
 *   `<script>`, `<style>`), fenced code blocks at any indentation (including inside JSX containers
 *   and blockquotes), HTML comments, and MDX `{/* ... *\/}` comments (using the JSX-aware scanner).
 * - Dedents ATX headings (and indented blockquote headings such as `        > ## Quoted`) ONLY
 *   when the original unmasked line itself starts with the heading/blockquote prefix and the `#`
 *   marker at that exact column remains unmasked, preventing masked leading comments or opaque
 *   HTML (`<!-- note --> ## x`, `{/* note *\/} ## x`, `<code>x</code> ## x`) from becoming
 *   phantom headings.
 */
export function prepareMdxHeadingMarkdown(
  markdown: string,
  options: { stripFrontMatter?: boolean } = {},
): string {
  const normalized = markdown.replace(/\r\n|\r/g, '\n')
  const body = options.stripFrontMatter === false ? normalized : withoutFrontMatter(normalized)
  const opaqueMasked = maskOpaqueHtmlBlocksOutsideCode(body)
  const { fenceRanges, proseCommentRanges, htmlCommentRanges, unclosedOpaqueRanges } =
    maskCodeAndCommentsWithRanges(opaqueMasked)
  const chars = opaqueMasked.split('')
  const lineStarts = computeLineStarts(opaqueMasked)
  const lines = markdownLines(opaqueMasked)

  for (const fence of fenceRanges) {
    const startOffset = lineStarts[fence.start]
    const endOffset = fence.end < lines.length ? lineStarts[fence.end] + lines[fence.end].length : opaqueMasked.length
    maskRangePreservingNewlines(chars, startOffset, endOffset)
  }
  for (const [cStart, cEnd] of proseCommentRanges) {
    maskRangePreservingNewlines(chars, cStart, cEnd)
  }
  for (const [hStart, hEnd] of htmlCommentRanges) {
    maskRangePreservingNewlines(chars, hStart, hEnd)
  }
  for (const [uStart, uEnd] of unclosedOpaqueRanges) {
    maskRangePreservingNewlines(chars, uStart, uEnd)
  }

  const masked = chars.join('')
  const rawLines = body.split('\n')
  const maskedLines = masked.split('\n')
  return maskedLines
    .map((maskedLine, idx) => {
      const rawLine = rawLines[idx] ?? ''

      const rawAtx = RAW_ATX_HEADING_RE.exec(rawLine)
      if (rawAtx) {
        const hashCol = rawAtx[1].length
        const hashRun = rawAtx[2]
        if (maskedLine.slice(hashCol, hashCol + hashRun.length) !== hashRun) {
          return ''
        }
        return hashCol > 0 ? maskedLine.slice(hashCol) : maskedLine
      }

      const rawBq = RAW_BQ_HEADING_RE.exec(rawLine)
      if (rawBq) {
        const hashCol = rawBq[1].length
        const hashRun = rawBq[2]
        if (maskedLine.slice(hashCol, hashCol + hashRun.length) !== hashRun) {
          return ''
        }
        const normalizedBq = rawBq[1].replace(/[ \t]*>[ \t]*/g, '> ')
        return `${normalizedBq}${maskedLine.slice(hashCol)}`
      }

      if (PHANTOM_HEADING_RE.test(maskedLine)) {
        return `x ${maskedLine.trimStart()}`
      }
      return maskedLine
    })
    .join('\n')
}

function buildHeadingAnalysisSource(projectedBody: string): string {
  return prepareMdxHeadingMarkdown(projectedBody, { stripFrontMatter: false })
}

export function validateProjectedChannelView(
  projectedMdx: string,
  channel: ChannelView,
  context: DiagnosticContext = {},
): ProjectedChannelView {
  const normalized = projectedMdx.replace(/\r\n|\r/g, '\n')
  const { frontmatter, body } = splitFrontmatter(normalized)
  const frontmatterLineOffset = frontmatter ? frontmatter.split('\n').length - 1 : 0
  const errors: LocalizedDocsError[] = []

  const { masked, fenceRanges } = maskCodeAndCommentsWithRanges(body)
  const bodyLineStarts = computeLineStarts(body)

  for (const match of masked.matchAll(NEXT_CHANNEL_TAG_RE)) {
    const line = frontmatterLineOffset + lineNumberAt(bodyLineStarts, match.index!)
    errors.push(
      localizedError(
        'CHANNEL_RESIDUAL_TAG',
        `Residual ${match[0]} tag remains in ${channel} channel view`,
        context,
        line,
        { channel },
      ),
    )
  }

  if (fenceRanges.length > 0) {
    const bodyLines = markdownLines(body)
    for (const fence of fenceRanges) {
      const bodyEnd = fence.closed ? fence.end : fence.end + 1
      for (let i = fence.start + 1; i < bodyEnd; i += 1) {
        const codeLine = fence.bqDepth > 0 ? stripBlockquotePrefix(bodyLines[i], fence.bqDepth).rest : bodyLines[i]
        const directive = parseChannelCodeDirective(codeLine)
        if (directive) {
          errors.push(
            localizedError(
              'CHANNEL_RESIDUAL_DIRECTIVE',
              `Residual fenced code channel directive "${directive.channel}-channel-${directive.operation}" remains in ${channel} channel view`,
              context,
              frontmatterLineOffset + i + 1,
              { channel, directive },
            ),
          )
        }
      }
    }
  }

  const bodyAnalysis = buildHeadingAnalysisSource(body)
  const tokens = mdParser.parse(bodyAnalysis, {})
  const headings: ProjectedHeadingAnchor[] = []

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]
    if (token.type !== 'heading_open') continue
    const inlineToken = tokens[index + 1]
    if (!inlineToken) continue

    const level = Number(token.tag.slice(1))
    const line = frontmatterLineOffset + (token.map?.[0] ?? 0) + 1
    const cleaned = inlineToken.content
      .replace(ZERO_WIDTH_RE, '')
      .replace(EMPTY_HEADING_ANCHOR_RE, '')

    const explicitMatch = EXPLICIT_HEADING_ANCHOR_RE.exec(cleaned)
    let explicit = false
    let anchor = ''
    let textInput = cleaned

    if (explicitMatch?.groups?.id) {
      const candidateId = explicitMatch.groups.id.replace(/\\$/, '').trim()
      if (candidateId.length > 0) {
        explicit = true
        anchor = candidateId
        textInput = cleaned.slice(0, explicitMatch.index)
      }
    }

    const visible = headingText(textInput)
    if (!explicit && level >= 2) {
      anchor = githubHeadingSlug(visible)
    }

    headings.push({
      text: visible,
      level,
      line,
      anchor,
      explicit,
    })
  }

  const explicitIds = collectExplicitAnchors(bodyAnalysis).map(item => ({
    id: item.id,
    line: frontmatterLineOffset + item.line,
  }))

  const seenAnchors = new Map<string, { line: number; source: 'heading' | 'element' }>()
  for (const heading of headings) {
    if (!heading.anchor) continue
    const prior = seenAnchors.get(heading.anchor)
    if (prior) {
      errors.push(
        localizedError(
          'DUPLICATE_HEADING_ANCHOR',
          `Duplicate anchor "#${heading.anchor}" in ${channel} view (first at line ${prior.line}, duplicate at line ${heading.line})`,
          context,
          heading.line,
          { channel, anchor: heading.anchor, firstLine: prior.line, duplicateLine: heading.line },
        ),
      )
    } else {
      seenAnchors.set(heading.anchor, { line: heading.line, source: 'heading' })
    }
  }

  for (const item of explicitIds) {
    const prior = seenAnchors.get(item.id)
    if (prior) {
      errors.push(
        localizedError(
          'DUPLICATE_HEADING_ANCHOR',
          `Duplicate anchor "#${item.id}" in ${channel} view (first at line ${prior.line}, duplicate at line ${item.line})`,
          context,
          item.line,
          { channel, anchor: item.id, firstLine: prior.line, duplicateLine: item.line },
        ),
      )
    } else {
      seenAnchors.set(item.id, { line: item.line, source: 'element' })
    }
  }

  return {
    channel,
    mdx: normalized,
    headings,
    explicitIds,
    errors,
  }
}

function findUnbalancedChannelTags(
  compiledMdx: string,
  context: DiagnosticContext,
): LocalizedDocsError[] {
  const normalized = compiledMdx.replace(/\r\n|\r/g, '\n')
  const { frontmatter, body } = splitFrontmatter(normalized)
  const frontmatterLineOffset = frontmatter ? frontmatter.split('\n').length - 1 : 0
  const { masked } = maskCodeAndCommentsWithRanges(body)
  const bodyLineStarts = computeLineStarts(body)
  const errors: LocalizedDocsError[] = []

  let activeGate: { action: 'include' | 'exclude'; openStart: number } | null = null

  for (const match of masked.matchAll(NEXT_CHANNEL_TAG_RE)) {
    const idx = match.index!
    let gtIdx = -1
    for (let cursor = idx + match[0].length; cursor < masked.length; cursor += 1) {
      if (masked[cursor] === '>') {
        gtIdx = cursor
        break
      }
      if (masked[cursor] === '<') break
    }
    if (gtIdx < 0) continue

    const rawTag = masked.slice(idx, gtIdx + 1)
    const isClosing = match[0].startsWith('</')

    if (!isClosing) {
      const openMatch = NEXT_CHANNEL_OPEN_RE.exec(rawTag)
      if (!openMatch) continue
      if (activeGate === null) {
        activeGate = {
          action: openMatch[1] as 'include' | 'exclude',
          openStart: idx,
        }
      }
      continue
    }

    if (rawTag === '</NextChannel>' && activeGate !== null) {
      activeGate = null
    }
  }

  if (activeGate !== null) {
    const line = frontmatterLineOffset + lineNumberAt(bodyLineStarts, activeGate.openStart)
    errors.push(
      localizedError(
        'CHANNEL_RESIDUAL_TAG',
        `Unclosed <NextChannel action="${activeGate.action}"> tag remains at EOF`,
        context,
        line,
      ),
    )
  }

  return errors
}

export function projectDualChannelMdx(
  compiledMdx: string,
  context: DiagnosticContext = {},
): DualChannelProjectionResult {
  const unbalancedErrors = findUnbalancedChannelTags(compiledMdx, context)
  const current = validateProjectedChannelView(
    projectChannelView(compiledMdx, 'current'),
    'current',
    context,
  )
  const next = validateProjectedChannelView(
    projectChannelView(compiledMdx, 'next'),
    'next',
    context,
  )
  const errors = [...unbalancedErrors, ...current.errors, ...next.errors]
  return {
    ok: errors.length === 0,
    current,
    next,
    errors,
  }
}
