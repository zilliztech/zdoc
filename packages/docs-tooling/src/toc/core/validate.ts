import { markdownLines } from '../../shared-docs/core/blocks.ts'
import { maskCodeAndCommentsWithRanges, stripBlockquotePrefix } from '../../localized-docs/core/ui-tags.ts'
import {
  CHANNEL_DIRECTIVE_PATTERNS,
  hasInlineChannelDirectivesLite,
  validateToc,
  type ValidateTocInput,
  type ValidateTocResult,
} from './validate-toc.ts'

export {
  hasInlineChannelDirectivesLite,
  validateToc,
  type ValidateTocInput,
  type ValidateTocResult,
}

/**
 * Pure check for whether a Markdown source body contains either block-level
 * `<NextChannel>` or `<Feature>` tags (outside inline code, code fences, and HTML comments)
 * or fenced-code channel directives (`# current-channel-*`, `# next-channel-*`, etc.).
 */
export function hasInlineChannelDirectives(markdown: string): boolean {
  const normalized = markdown.replace(/^\uFEFF/, '').replace(/\r\n|\r/g, '\n')
  const { masked, fenceRanges } = maskCodeAndCommentsWithRanges(normalized)
  if (/<(?:NextChannel|Feature)(?=$|[\s/>])/.test(masked)) {
    return true
  }

  const lines = markdownLines(normalized)
  for (const fence of fenceRanges) {
    const bodyEnd = fence.closed ? fence.end : fence.end + 1
    for (let i = fence.start + 1; i < bodyEnd; i += 1) {
      const rawLine = lines[i] ?? ''
      const codeLine = fence.bqDepth > 0 ? stripBlockquotePrefix(rawLine, fence.bqDepth).rest : rawLine
      if (CHANNEL_DIRECTIVE_PATTERNS.some(pattern => pattern.test(codeLine))) {
        return true
      }
    }
  }
  return false
}
