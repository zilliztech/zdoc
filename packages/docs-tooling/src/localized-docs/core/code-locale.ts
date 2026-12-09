import {
  applyZhCnCodeRules,
  transformFencedCodeBlocks,
  transformNonFencedText,
} from '@zilliz/publication-adapters/zh-CN/codeReplacements'

/**
 * Applies the shared zh-CN code-locale rules to a whole assembled Chinese page:
 * fenced code blocks, inline code, table cells, and prose. Code sync already runs
 * the same rules for in-sync blocks, but a `customized_for_zh` block keeps its
 * authored bytes, so a Chinese-specific example can still carry a Global region
 * or endpoint into the published page. Normalizing the assembled Markdown keeps
 * the emitted MDX, its receipt hash, and the published file in agreement.
 *
 * Bare Global region ids are localized too (`aws-us-west-2`, `gcp-us-west1` to
 * `ali-cn-hangzhou`), because Chinese examples must not point at Global regions
 * even when the value sits in prose or in a JSON array. A multi-region array that
 * only held Global regions collapses to its single Chinese region.
 */
export function applyZhCnCodeLocale(markdown: string): {
  transformed: string
  appliedRuleIds: string[]
} {
  const applied = new Set<string>()
  const normalize = (text: string): string => {
    const result = applyZhCnCodeRules(text, {
      providers: false,
      endpointTokens: false,
      bareRegions: true,
    })
    for (const id of result.appliedRuleIds) applied.add(id)
    return result.transformed
  }
  const fenced = transformFencedCodeBlocks(markdown, normalize)
  const transformed = transformNonFencedText(fenced, normalize)
  return { transformed, appliedRuleIds: [...applied].sort() }
}