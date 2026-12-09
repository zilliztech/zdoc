import {
  applyZhCnCodeRules,
  localizeZhCnRegionArrays,
  transformFencedCodeBlocks,
  transformNonFencedText,
  ZH_CN_REGION_ARRAY_RULE_ID,
} from '@zilliz/publication-adapters/zh-CN/codeReplacements'

/**
 * Applies the shared zh-CN code-locale rules to a whole assembled Chinese page:
 * fenced code blocks, inline code, table cells, and prose. Code sync already runs
 * the same rules for in-sync blocks, but a `customized_for_zh` block keeps its
 * authored bytes, so a Chinese-specific example can still carry a Global region
 * or endpoint into the published page. Normalizing the assembled Markdown keeps
 * the emitted MDX, its receipt hash, and the published file in agreement.
 *
 * The Translation producer runs this same whole-page pass for machine-translated
 * Chinese Reference pages: those are published from the Translation checkpoint
 * rather than the Guides assembly, so the publication adapters never see them.
 *
 * Bare Global region ids are localized too (`aws-us-west-2`, `gcp-us-west1` to
 * `ali-cn-hangzhou`), because Chinese examples must not point at Global regions
 * even when the value sits in prose or in a JSON array. A bracketed list that
 * holds several Global regions keeps several regions: its entries map to
 * successive valid Chinese regions from the Chinese Cloud Providers and Regions
 * page.
 */
export function applyZhCnCodeLocale(markdown: string): {
  transformed: string
  appliedRuleIds: string[]
} {
  const applied = new Set<string>()
  const arrays = localizeZhCnRegionArrays(markdown)
  if (arrays !== markdown) applied.add(ZH_CN_REGION_ARRAY_RULE_ID)
  const normalize = (text: string): string => {
    const result = applyZhCnCodeRules(text, {
      providers: false,
      endpointTokens: false,
      bareRegions: true,
    })
    for (const id of result.appliedRuleIds) applied.add(id)
    return result.transformed
  }
  const fenced = transformFencedCodeBlocks(arrays, normalize)
  const transformed = transformNonFencedText(fenced, normalize)
  return { transformed, appliedRuleIds: [...applied].sort() }
}
