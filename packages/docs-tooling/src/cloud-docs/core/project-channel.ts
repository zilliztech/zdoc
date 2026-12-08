import { markdownLines } from '../../shared-docs/core/blocks.ts'
import { maskCodeAndCommentsWithRanges, stripBlockquotePrefix } from '../../localized-docs/core/ui-tags.ts'
import type { Channel, CloudChannelProjection } from './types.ts'

const CHANNEL_DIRECTIVE_BODY = '(next|current)-channel-(next-line|start|end)'
const CHANNEL_DIRECTIVE_PATTERNS = [
  new RegExp(`^\\s*#\\s*${CHANNEL_DIRECTIVE_BODY}\\s*$`),
  new RegExp(`^\\s*//\\s*${CHANNEL_DIRECTIVE_BODY}\\s*$`),
  new RegExp(`^\\s*/\\*\\s*${CHANNEL_DIRECTIVE_BODY}\\s*\\*/\\s*$`),
  new RegExp(`^\\s*<!--\\s*${CHANNEL_DIRECTIVE_BODY}\\s*-->\\s*$`),
  new RegExp(`^\\s*\\{/\\*\\s*${CHANNEL_DIRECTIVE_BODY}\\s*\\*/\\}\\s*$`),
]

function parseChannelCodeDirective(line: string): { channel: Channel; operation: 'next-line' | 'start' | 'end' } | null {
  for (const pattern of CHANNEL_DIRECTIVE_PATTERNS) {
    const match = pattern.exec(line)
    if (match) {
      return {
        channel: match[1] as Channel,
        operation: match[2] as 'next-line' | 'start' | 'end',
      }
    }
  }
  return null
}

function projectFence(lines: readonly string[], bqDepth: number, targetChannel: Channel): string[] {
  const output: string[] = []
  let activeRegion: Channel | null = null
  let pendingLine: Channel | null = null
  for (const rawLine of lines) {
    const codeLine = bqDepth > 0 ? stripBlockquotePrefix(rawLine, bqDepth).rest : rawLine
    const directive = parseChannelCodeDirective(codeLine)
    if (directive) {
      if (directive.operation === 'next-line') pendingLine = directive.channel
      else if (directive.operation === 'start') activeRegion = directive.channel
      else activeRegion = null
      continue
    }
    const lineChannel = pendingLine ?? activeRegion
    pendingLine = null
    if (lineChannel === null || lineChannel === targetChannel) {
      output.push(rawLine)
    }
  }
  return output
}

function computeLineStarts(text: string): number[] {
  const starts = [0]
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '\n') starts.push(i + 1)
  }
  return starts
}

function expandLineSpans(text: string, removals: readonly [number, number][]): [number, number][] {
  if (!removals.length) return []
  const sorted = [...removals].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const expanded: [number, number][] = []
  for (const [rawStart, rawEnd] of sorted) {
    const lineStart = text.lastIndexOf('\n', Math.max(0, rawStart - 1)) + 1
    const lineEndRaw = text.indexOf('\n', rawEnd)
    const lineEnd = lineEndRaw < 0 ? text.length : lineEndRaw
    const before = text.slice(lineStart, rawStart)
    const after = text.slice(rawEnd, lineEnd)
    // If removing this tag/block leaves an otherwise whitespace-only line,
    // drop the whole line (including one adjacent newline) so block spacing stays clean.
    if (/^[ \t]*$/.test(before) && /^[ \t]*$/.test(after)) {
      const endWithNewline = lineEnd < text.length ? lineEnd + 1 : lineEnd
      const finalStart = lineEnd < text.length ? lineStart : Math.max(0, lineStart - 1)
      expanded.push([finalStart, endWithNewline])
    } else {
      expanded.push([rawStart, rawEnd])
    }
  }
  // Merge overlapping spans
  const merged: [number, number][] = []
  for (const [start, end] of expanded.sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    const prev = merged.at(-1)
    if (prev && start <= prev[1]) {
      prev[1] = Math.max(prev[1], end)
    } else {
      merged.push([start, end])
    }
  }
  return merged
}

function projectSingleChannel(normalized: string, targetChannel: Channel): string {
  const { masked, fenceRanges } = maskCodeAndCommentsWithRanges(normalized)
  const lines = markdownLines(normalized)
  const lineStarts = computeLineStarts(normalized)

  // Step 1: Resolve fenced code blocks (channel code directives) while keeping byte length
  // aligned for tag scanning, or track per-fence replacements separately.
  const fenceReplacements = new Map<number, { endLine: number; replacementText: string }>()
  for (const fence of fenceRanges) {
    const bodyEnd = fence.closed ? fence.end : fence.end + 1
    const innerLines = lines.slice(fence.start + 1, bodyEnd)
    if (!innerLines.some(line => /(?:next|current)-channel-(?:next-line|start|end)/.test(line))) {
      continue
    }
    const projectedInner = projectFence(innerLines, fence.bqDepth, targetChannel)
    const openLine = lines[fence.start]
    const closeLines = fence.closed ? [lines[fence.end]] : []
    fenceReplacements.set(fence.start, {
      endLine: fence.end,
      replacementText: [openLine, ...projectedInner, ...closeLines].join('\n'),
    })
  }

  // Apply fence replacements first (only if any fence had directives), then re-mask
  // so prose <NextChannel> offsets stay exact against the fence-projected string.
  let working = normalized
  if (fenceReplacements.size > 0) {
    const outLines: string[] = []
    for (let i = 0; i < lines.length; i += 1) {
      const rep = fenceReplacements.get(i)
      if (rep) {
        outLines.push(rep.replacementText)
        i = rep.endLine
      } else {
        outLines.push(lines[i])
      }
    }
    working = outLines.join('\n')
  }

  const workingMasked = working === normalized ? masked : maskCodeAndCommentsWithRanges(working).masked

  if (!workingMasked.includes('<NextChannel')) {
    return working
  }

  // Step 2: Project <NextChannel action="include|exclude">...</NextChannel> tags.
  // - action="include": kept in 'next', dropped in 'current'
  // - action="exclude": kept in 'current', dropped in 'next'
  const removals: [number, number][] = []
  const stack: { action: 'include' | 'exclude'; openStart: number; openEnd: number }[] = []

  for (const match of workingMasked.matchAll(/<\/?NextChannel(?=$|[\s/>])/g)) {
    const idx = match.index!
    const isClosing = match[0].startsWith('</')
    let gtIdx = -1
    for (let cursor = idx + match[0].length; cursor < workingMasked.length; cursor += 1) {
      if (workingMasked[cursor] === '>') {
        gtIdx = cursor
        break
      }
      if (workingMasked[cursor] === '<') break
    }
    if (gtIdx < 0) continue
    const rawTag = workingMasked.slice(idx, gtIdx + 1)

    if (isClosing) {
      const open = stack.pop()
      if (!open) continue
      const keepContent =
        (open.action === 'include' && targetChannel === 'next') ||
        (open.action === 'exclude' && targetChannel === 'current')
      if (keepContent) {
        // Unwrap: drop only open and close tags
        removals.push([open.openStart, open.openEnd], [idx, gtIdx + 1])
      } else {
        // Drop entire gated block
        removals.push([open.openStart, gtIdx + 1])
      }
    } else {
      const attrMatch = /^<NextChannel\s+action="(include|exclude)"\s*>$/.exec(rawTag)
      if (!attrMatch) continue
      stack.push({
        action: attrMatch[1] as 'include' | 'exclude',
        openStart: idx,
        openEnd: gtIdx + 1,
      })
    }
  }

  // Fail closed on any unclosed gate if called directly without prior validateChannelTags:
  // drop unclosed 'include' in current and unclosed 'exclude' in next; unwrap otherwise.
  for (const open of stack) {
    const keepContent =
      (open.action === 'include' && targetChannel === 'next') ||
      (open.action === 'exclude' && targetChannel === 'current')
    if (keepContent) {
      removals.push([open.openStart, open.openEnd])
    } else {
      removals.push([open.openStart, working.length])
    }
  }

  void lineStarts
  const mergedRemovals = expandLineSpans(working, removals)
  if (!mergedRemovals.length) return working

  let result = ''
  let cursor = 0
  for (const [start, end] of mergedRemovals) {
    if (cursor < start) result += working.slice(cursor, start)
    cursor = Math.max(cursor, end)
  }
  if (cursor < working.length) result += working.slice(cursor)

  // Collapse excess blank lines created when removing/unwrapping block gates,
  // while preserving leading/trailing newline shape.
  result = result.replace(/\n{3,}/g, '\n\n')
  result = result.replace(/^\n+/, '')
  if (working.endsWith('\n') && result.length > 0 && !result.endsWith('\n')) {
    result += '\n'
  }
  return result
}

/**
 * Pure standalone projection of `<NextChannel>` and `# (current|next)-channel-*`
 * directives into separate `current` and `next` Markdown views.
 * Phase 4 replaces only this module with `features/project.ts`, leaving the
 * downstream two-pass compile and merge pipeline unchanged.
 */
export function projectCurrentNext(sourceBody: string): CloudChannelProjection {
  const normalized = sourceBody.replace(/^\uFEFF/, '').replace(/\r\n|\r/g, '\n')
  const currentMarkdown = projectSingleChannel(normalized, 'current')
  const nextMarkdown = projectSingleChannel(normalized, 'next')
  return {
    currentMarkdown,
    nextMarkdown,
    hasChannelDiff: currentMarkdown !== nextMarkdown,
  }
}
