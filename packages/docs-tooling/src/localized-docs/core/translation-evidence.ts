import type { BlockUnit, SectionNode } from './sections.ts'
import type { BaselineSection } from './types.ts'

// Prove only an additive alternative, never general equivalence from a bag
// of shared identifiers. Any other English edit still needs translation.
export function alreadyListsAlternative(before: BlockUnit, after: BlockUnit, zh: BlockUnit): boolean {
  if (after.kind !== 'paragraph' || before.channel !== after.channel || zh.channel !== after.channel) return false
  if (/[<>{}\[\]\n]/.test(zh.raw + after.raw)) return false
  if (/不|未|禁止|仅限|无法|排除/.test(zh.raw) || /\b(?:not|never|except|without|only)\b/i.test(after.raw)) return false
  const pairs = [...after.raw.matchAll(/(`[A-Za-z_]\w*`) or (`[A-Za-z_]\w*`)/g)]
  if (pairs.length !== 1) return false
  const [pair, first, second] = pairs[0]
  if (first === second || after.raw.replace(pair, first) !== before.raw) return false
  const tokens = (text: string) => text.match(/`[^`\n]+`/g) ?? []
  const enTokens = tokens(after.raw)
  const zhTokens = tokens(zh.raw)
  if (new Set(enTokens).size !== enTokens.length || enTokens.length !== zhTokens.length ||
      enTokens.some((term, i) => term !== zhTokens[i])) return false
  return zh.raw.includes(`${first} 或 ${second}`) || zh.raw.includes(`${first}或${second}`)
}

function normalizeAnchor(slug: string): string {
  return slug.toLowerCase().replaceAll('_', '')
    .replace(/-(?:public|private)-preview$|-(?:ga|generally-available)(?=-|$)/g, '')
    .replace(/(^|-)v(?=\d)/g, '$1')
}

function identifiers(section: SectionNode): Set<string> {
  const terms = new Set<string>()
  for (const block of section.blocks) {
    if (!['heading', 'paragraph', 'list', 'table', 'blockquote'].includes(block.kind)) continue
    for (const [, term] of block.raw.matchAll(/`([a-zA-Z_]\w{2,})`/g)) {
      if (!/^(true|false|null|none)$/i.test(term)) terms.add(term)
    }
  }
  return terms
}

// Navigation only. A likely heading never supplies a translation target,
// a finding identity or evidence that the translation is complete.
export function possibleLegacySection(
  en: SectionNode,
  unmapped: SectionNode[],
  english: SectionNode[],
): SectionNode | undefined {
  // Legacy slugs may split a compound name differently (SearchIterator vs Search Iterator).
  // Require a unique peer in both directions before offering a navigation hint.
  const compact = en.anchor.replaceAll('-', '')
  const sameSlug = (s: SectionNode) =>
    s.headingLevel === en.headingLevel && s.anchor.replaceAll('-', '') === compact
  const variants = unmapped.filter(sameSlug)
  if (compact && variants.length) {
    return variants.length === 1 && english.filter(sameSlug).length === 1 ? variants[0] : undefined
  }

  const target = normalizeAnchor(en.anchor)
  const similar = unmapped.filter(section => {
    const anchor = normalizeAnchor(section.anchor)
    return anchor === target || anchor + 's' === target || target + 's' === anchor ||
      (target.includes('-') && anchor.endsWith('-' + target))
  })
  if (similar.length) return similar.length === 1 ? similar[0] : undefined

  const terms = identifiers(en)
  const examples = new Set(en.blocks.filter(b => b.code && b.code.body.trim().length >= 20).map(b => b.sha256))
  const matches = unmapped.filter(section => section.headingLevel === en.headingLevel).map(section => {
    const shared = [...identifiers(section)].filter(term => terms.has(term))
    const heading = shared.some(term => en.headingText.includes(term) || section.headingText.includes(term))
    const example = section.blocks.some(b => b.code && examples.has(b.sha256))
    return { section, shared, heading, example }
  }).filter(m => m.shared.length >= 2 || (m.shared.length === 1 && m.example))
  // Corroboration breaks ties. Do not use document order or the number
  // of language tabs as a proxy for relevance.
  const corroborated = matches.filter(m => m.example)
  const candidates = corroborated.length ? corroborated : matches
  const headings = candidates.filter(m => m.heading)
  const best = headings.length ? headings : candidates
  return best.length === 1 ? best[0].section : undefined
}

// Only a one-to-one spelling variant backed by the original pair of section
// fingerprints can authorize edits. The weaker navigation hints above cannot.
export function verifiedAliases(
  before: SectionNode[], after: SectionNode[], local: SectionNode[],
  baseline: readonly BaselineSection[],
): Map<string, string> {
  const pairs = new Map<string, string>()
  for (const prior of baseline) {
    if (before.some(s => s.anchor === prior.anchor) || after.some(s => s.anchor === prior.anchor)) continue
    const compact = prior.anchor.replaceAll('-', '')
    if (!compact) continue
    const unique = (sections: SectionNode[]) => {
      const peers = sections.filter(s => s.anchor.replaceAll('-', '') === compact)
      return peers.length === 1 ? peers[0] : undefined
    }
    const zh = unique(local), old = unique(before), updated = unique(after)
    if (!zh || !old || !updated || zh.anchor !== prior.anchor || old.anchor !== updated.anchor ||
      zh.headingLevel !== old.headingLevel || old.headingLevel !== updated.headingLevel ||
      prior.en_sha256 !== old.sha256 || prior.zh_sha256 !== zh.sha256) continue
    pairs.set(old.anchor, zh.anchor)
  }
  return pairs
}
