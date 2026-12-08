import { applyZhCnCodeRules, transformFencedCodeBlocks } from '@zilliz/publication-adapters/zh-CN/codeReplacements'

/**
 * Applies the shared zh-CN code-locale rules to the fenced code of an assembled
 * Chinese page. Code sync already runs the same rules for in-sync blocks, but a
 * `customized_for_zh` block keeps its authored bytes, so a Chinese-specific
 * example can still carry a Global region or endpoint into the published page.
 * Normalizing the assembled Markdown keeps the emitted MDX, its receipt hash, and
 * the published file in agreement.
 */
export function applyZhCnCodeLocale(markdown: string): {
  transformed: string
  appliedRuleIds: string[]
} {
  const applied = new Set<string>()
  const transformed = transformFencedCodeBlocks(markdown, body => {
    const result = applyZhCnCodeRules(body, { providers: false, endpointTokens: false })
    for (const id of result.appliedRuleIds) applied.add(id)
    return result.transformed
  })
  return { transformed, appliedRuleIds: [...applied].sort() }
}
