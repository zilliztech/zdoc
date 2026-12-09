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

/**
 * Applies the shared zh-CN code-locale rules to a machine-translated Chinese
 * Reference page. Reference translations are published from the Translation
 * checkpoint, not through a zh-CN `publish-group`, so the publication adapters
 * never see them; the Translation producer normalizes the finished page before
 * it writes the target and hashes it.
 *
 * Endpoint hosts, bare endpoint hosts, console links, endpoint region slots,
 * and `regionId` assignments are localized. Two families stay untouched:
 *
 * - `YOUR_*_ENDPOINT` placeholders are documented placeholders, not Global
 *   values; rewriting them would churn nearly every SDK page for no semantic
 *   gain.
 * - Bare provider/region ids are not localized, because a Reference page may
 *   enumerate the available Global options instead of showing one default.
 *   (The CLI reference, which does enumerate them, is published by its own
 *   zh-CN `publish-group` and is deliberately out of this producer's scope;
 *   the spec-generated REST reference is excluded because its bilingual
 *   `export const specs` samples must keep their original Global values.)
 */
export function applyZhCnReferenceCodeLocale(markdown: string): {
  transformed: string
  appliedRuleIds: string[]
} {
  const applied = new Set<string>()
  const normalize = (text: string): string => {
    const result = applyZhCnCodeRules(text, {
      providers: false,
      endpointTokens: false,
    })
    for (const id of result.appliedRuleIds) applied.add(id)
    return result.transformed
  }
  const fenced = transformFencedCodeBlocks(markdown, normalize)
  const transformed = transformNonFencedText(fenced, normalize)
  return { transformed, appliedRuleIds: [...applied].sort() }
}
