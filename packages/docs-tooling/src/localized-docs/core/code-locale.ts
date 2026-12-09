import {
  applyZhCnCodeRules,
  transformFencedCodeBlocks,
  transformTableInlineCodeSpans,
} from '@zilliz/publication-adapters/zh-CN/codeReplacements'

/**
 * Applies the shared zh-CN code-locale rules to the code of an assembled
 * Chinese page. Code sync already runs the same rules for in-sync blocks, but a
 * `customized_for_zh` block keeps its authored bytes, so a Chinese-specific
 * example can still carry a Global region or endpoint into the published page.
 * Normalizing the assembled Markdown keeps the emitted MDX, its receipt hash, and
 * the published file in agreement.
 *
 * Table rows get the same treatment because endpoint-format tables render their
 * values as inline code, such as `https://…zillizcloud.com:19530`; the fenced
 * pass cannot see those. Prose inline code stays untouched: it may
 * legitimately contrast Global and Chinese values.
 */
export function applyZhCnCodeLocale(markdown: string): {
  transformed: string
  appliedRuleIds: string[]
} {
  const applied = new Set<string>()
  const normalize = (body: string): string => {
    const result = applyZhCnCodeRules(body, { providers: false, endpointTokens: false })
    for (const id of result.appliedRuleIds) applied.add(id)
    return result.transformed
  }
  const fenced = transformFencedCodeBlocks(markdown, normalize)
  const transformed = transformTableInlineCodeSpans(fenced, normalize)
  return { transformed, appliedRuleIds: [...applied].sort() }
}
