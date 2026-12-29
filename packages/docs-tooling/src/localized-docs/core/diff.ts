import { alreadyListsAlternative, possibleLegacySection } from './translation-evidence.ts'
import { applyTier2CodeRules } from './code-sync.ts'
import {
  normalizeCodeFenceLang,
  projectChannelText,
  type BlockUnit,
  type BlockUnitKind,
  type ChannelScope,
  type ParsedDocStructure,
  type SectionNode,
} from './sections.ts'
import type { ExamplePlan } from './example-sync.ts'
import type { SemanticReview } from './semantic-review.ts'
import type { BaselineCodeBlock, BaselineJson, BaselineSection } from './types.ts'
import { sha256Hex } from './types.ts'

export type DiffUnitStatus =
  | 'unchanged'
  | 'modified'
  | 'added'
  | 'removed'
  | 'ambiguous'
  | 'zh-only-preserved'
  | 'manual-zh-conflict'

export type ReviewTodoKind =
  | 'sdk-example'
  | 'already-covered'
  | 'ambiguous-merge'
  | 'ambiguous-split'
  | 'en-deleted'
  | 'interstitial-zh'
  | 'heading-rename'
  | 'manual-zh-conflict'
  | 'code-conflict'
  | 'ui-term'
  | 'locale-warning'
  | 'baseline-blocked'
  | 'content-check'

export interface ReviewTodo {
  review?: SemanticReview
  reviewId?: string
  possibleZhAnchor?: string
  enLocation?: { label: string; line?: number }
  exampleComparison?: { channel: ChannelScope; lang: string; zh: string; en: string; setting?: string; blockIds: string[] }
  zhLocation?: { label: string; line: number; approximate?: boolean }
  id: string
  kind: ReviewTodoKind
  sectionAnchor?: string
  blockId?: string
  restructuredBlockIds?: string[]
  autoApplied?: 'drafted' | 'removed'
  title: string
  details: string
  enBefore?: string
  enAfter?: string
  zhCurrent?: string
  zhCandidate?: string
}

export interface AlignedCodeTriplet {
  sectionAnchor: string
  blockId: string
  channel: ChannelScope
  tabValue?: string
  baseEn: BlockUnit | null
  newEn: BlockUnit | null
  curZh: BlockUnit | null
  baselineCodeMeta?: BaselineCodeBlock | null
}

export interface DiffBlockItem {
  id: string
  sectionAnchor: string
  status: DiffUnitStatus
  kind: BlockUnitKind
  channel: ChannelScope
  baseEn: BlockUnit | null
  newEn: BlockUnit | null
  curZh: BlockUnit | null
  codeTriplet?: AlignedCodeTriplet
  leadingRaw: string
  adjacentZhBefore?: string
  adjacentZhAfter?: string
  contextBaseEnRaw?: string
  contextCurZhRaw?: string
  ambiguousReason?: string
}

export interface DiffSectionPlan {
  anchor: string
  status:
    | 'unchanged'
    | 'modified'
    | 'added'
    | 'removed'
    | 'ambiguous'
    | 'zh-only-preserved'
    | 'manual-zh-conflict'
  baseEnSection: SectionNode | null
  newEnSection: SectionNode | null
  curZhSection: SectionNode | null
  lockedRawSpan?: { start: number; end: number; raw: string }
  syncedExample?: { ordinal: number; enSha: string }
  blocks: DiffBlockItem[]
}

export interface ThreeWayDiffResult {
  isInitialTranslation: boolean
  hasSubstantiveChanges: boolean
  manualZhDriftDetected: boolean
  channelImpact: { currentChanged: boolean; nextChanged: boolean }
  sections: DiffSectionPlan[]
  todos: ReviewTodo[]
  lockedSpans: { sectionAnchor: string; start: number; end: number; raw: string }[]
}

interface AlignmentHunk {
  kind: 'common' | 'change'
  baseIdx?: number
  newIdx?: number
  baseIndices: number[]
  newIndices: number[]
}

function alignByPredicate<T>(
  base: readonly T[],
  next: readonly T[],
  equal: (a: T, b: T) => boolean,
): AlignmentHunk[] {
  const lengths = Array.from({ length: base.length + 1 }, () => new Uint32Array(next.length + 1))
  for (let i = base.length - 1; i >= 0; i -= 1) {
    for (let j = next.length - 1; j >= 0; j -= 1) {
      lengths[i][j] = equal(base[i], next[j])
        ? lengths[i + 1][j + 1] + 1
        : Math.max(lengths[i + 1][j], lengths[i][j + 1])
    }
  }

  const result: AlignmentHunk[] = []
  let basePending: number[] = []
  let newPending: number[] = []
  const flush = () => {
    if (basePending.length || newPending.length) {
      result.push({
        kind: 'change',
        baseIndices: basePending,
        newIndices: newPending,
      })
      basePending = []
      newPending = []
    }
  }

  let i = 0
  let j = 0
  while (i < base.length || j < next.length) {
    if (i < base.length && j < next.length && equal(base[i], next[j])) {
      flush()
      result.push({
        kind: 'common',
        baseIdx: i,
        newIdx: j,
        baseIndices: [i],
        newIndices: [j],
      })
      i += 1
      j += 1
    } else if (i < base.length && (j === next.length || lengths[i + 1][j] >= lengths[i][j + 1])) {
      basePending.push(i)
      i += 1
    } else {
      newPending.push(j)
      j += 1
    }
  }
  flush()
  return result
}

function isStructuralAnchorKind(kind: BlockUnitKind): boolean {
  return (
    kind === 'heading' ||
    kind === 'channel-open' ||
    kind === 'channel-close' ||
    kind === 'jsx-tag' ||
    kind === 'code'
  )
}

function isNonProseGapKind(kind: BlockUnitKind): boolean {
  return isStructuralAnchorKind(kind) || kind === 'html-comment'
}

function isTabsWrapperTag(block: BlockUnit): boolean {
  if (block.kind !== 'jsx-tag') return false
  return /^<\/?(?:Tabs|TabItem)\b/.test(block.raw.trim())
}

function isAdmonitionTag(block: BlockUnit): boolean {
  if (block.kind !== 'jsx-tag') return false
  return /^<\/?Admonition\b/.test(block.raw.trim())
}

function isUnanchoredTabsBlock(block: BlockUnit): boolean {
  return isTabsWrapperTag(block) || (block.kind === 'code' && block.tabValue !== undefined)
}

const EXPLICIT_ZH_ONLY_MARKER_RE = /<!--\s*zh-only(?::(?:start|end))?\s*-->/i

function hasExplicitZhOnlyBlock(blocks: readonly BlockUnit[]): boolean {
  return blocks.some(
    b =>
      b.kind === 'fragment-include' ||
      (b.kind === 'html-comment' && EXPLICIT_ZH_ONLY_MARKER_RE.test(b.raw)),
  )
}

function hasBalancedAdmonitions(
  indices: readonly number[],
  blocks: readonly BlockUnit[],
): boolean {
  let depth = 0
  for (const idx of indices) {
    const b = blocks[idx]
    if (b.kind !== 'jsx-tag') continue
    const trimmed = b.raw.trim()
    if (/^<Admonition\b/.test(trimmed)) {
      depth += 1
    } else if (/^<\/Admonition\s*>$/.test(trimmed)) {
      depth -= 1
      if (depth < 0) return false
    } else {
      return false
    }
  }
  return depth === 0
}

// Section hashes include the gaps between blocks. Compare the parsed blocks in
// order so blank lines in code, changed headings and channel moves still count.
function sameSectionBlocks(before: SectionNode, after: SectionNode): boolean {
  if (before.blocks.length !== after.blocks.length) return false
  return before.blocks.every((block, index) => {
    const next = after.blocks[index]
    return block.kind === next.kind && block.sha256 === next.sha256 &&
      block.channel === next.channel && block.tabValue === next.tabValue
  })
}

function isNextOnlySection(sec: SectionNode): boolean {
  const substantive = sec.blocks.filter(
    b => b.kind !== 'channel-open' && b.kind !== 'channel-close',
  )
  return substantive.length > 0 && substantive.every(b => b.channel === 'next')
}

function hasProdVisibleBlocks(sec: SectionNode): boolean {
  const substantive = sec.blocks.filter(
    b => b.kind !== 'channel-open' && b.kind !== 'channel-close',
  )
  return substantive.some(b => b.channel !== 'next')
}

function proseCount(section: SectionNode): number {
  return section.blocks.filter(b => ['paragraph', 'list', 'table', 'blockquote'].includes(b.kind)).length
}

function lossReview(current: number, replacement: number): SemanticReview | undefined {
  if (current <= replacement) return
  return {
    origin: 'rule', verdict: 'uncertain', check: { rule: 'prose-loss', scope: 'changed' },
    reason: `这里有 ${current} 段中文，更新后的英文${replacement ? `只有 ${replacement} 段` : '已删除对应内容'}。已保留原文，请核对相邻小节，再决定保留、迁移或删除。`,
  }
}

function anchorKey(block: BlockUnit): string {
  if (block.kind === 'code') {
    return `code:${block.tabValue ?? ''}:${normalizeCodeFenceLang(block.code?.lang)}`
  }
  if (block.kind === 'channel-open') {
    return `channel-open:${block.channelAction ?? ''}`
  }
  if (block.kind === 'jsx-tag') {
    const tagMatch = /^<(\/?)([A-Za-z][A-Za-z0-9]*)/.exec(block.raw.trim())
    const prefix = tagMatch?.[1] ? '/' : ''
    return `jsx-tag:${prefix}${tagMatch?.[2] ?? ''}:${block.tabValue ?? ''}`
  }
  return block.kind
}

// Removing code and JSX from review excerpts must not turn channel-only
// prose into shared text. A gap may start inside an existing wrapper.
function scopedProse(blocks: BlockUnit[]): string {
  return blocks.map(b => b.channel === 'shared' ? b.raw :
    `<NextChannel action="${b.channel === 'next' ? 'include' : 'exclude'}">\n\n${b.raw}\n\n</NextChannel>`
  ).join('\n\n')
}

function clipContext(text: string | undefined, maxChars = 400): string | undefined {
  if (!text) return undefined
  const trimmed = text.trim()
  if (!trimmed) return undefined
  return trimmed.length <= maxChars ? trimmed : `${trimmed.slice(0, maxChars)}…`
}

// Show the differing lines, keeping intervening lines when several edits are related.
function exampleExcerpt(local: string, updated: string, lang: string) {
  const left = local.split('\n')
  const right = updated.split('\n')
  let start = 0
  while (start < left.length && left[start] === right[start]) start++
  while (left.length > start && right.length > start && left.at(-1) === right.at(-1)) {
    left.pop()
    right.pop()
  }
  const zh = left.slice(start).join('\n')
  const en = right.slice(start).join('\n')
  const name = lang === 'python' && !zh && en.length <= 600 && !en.includes('\n')
    ? /^\s*([a-zA-Z_]\w{0,63})\s*=(?!=)/.exec(en)?.[1] : undefined
  const setting = name && !local.includes(name) ? name : undefined
  return { lang, zh, en, setting }
}

// Only compare examples when the tab and language identify one block in each
// version. A shared Chinese example can correspond to a newly split English tab.
function changedExample(base: SectionNode, updated: SectionNode, zh: SectionNode): ReviewTodo['exampleComparison'] {
  for (const channel of ['current', 'next'] as const) {
    const uniqueExamples = (section: SectionNode) => {
      const examples = new Map<string, BlockUnit | null>()
      for (const block of section.blocks) {
        if (!block.code || (block.channel !== 'shared' && block.channel !== channel)) continue
        const key = anchorKey(block)
        examples.set(key, examples.has(key) ? null : block)
      }
      return examples
    }
    const before = uniqueExamples(base)
    const local = uniqueExamples(zh)
    for (const [key, en] of uniqueExamples(updated)) {
      const old = before.get(key)
      const current = local.get(key)
      if (!old?.code || !en?.code || !current?.code) continue
      if (en.code.body === old.code.body || en.code.body === current.code.body) continue
      const shared = [old, en, current].every(block => block.channel === 'shared')
      const excerpt = exampleExcerpt(current.code.body, en.code.body, normalizeCodeFenceLang(en.code.lang))
      if (excerpt.en.trim() || excerpt.zh.trim()) {
        return { channel: shared ? 'shared' : channel, ...excerpt, blockIds: [old.id, en.id, current.id] }
      }
    }
  }
}

function summarizeSectionForTodo(raw: string | undefined, maxChars = 600): string | undefined {
  if (!raw) return undefined
  const lines = raw.replace(/\r\n|\r/g, '\n').split('\n')
  const kept: string[] = []
  let inFence = false
  let omittedCodeCount = 0
  for (const line of lines) {
    const trimmed = line.trim()
    if (/^(`{3,}|~{3,})/.test(trimmed)) {
      if (!inFence) {
        inFence = true
        omittedCodeCount += 1
      } else {
        inFence = false
      }
      continue
    }
    if (inFence) continue
    if (
      /^<\/?(?:Tabs|TabItem|NextChannel)\b/.test(trimmed) ||
      /^(?:<a\s+(?:id|name)=["'][^"']+["']\s*><\/a>\s*)+$/i.test(trimmed) ||
      /^\{\/\*[\s\S]*\*\/\}$/.test(trimmed) ||
      /^<!--[\s\S]*-->$/.test(trimmed)
    ) {
      continue
    }
    kept.push(line)
  }
  const collapsed = kept
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  const withCodeNote =
    omittedCodeCount > 0
      ? collapsed
        ? `${collapsed}\n\n（含 ${omittedCodeCount} 个代码块，已省略）`
        : `（含 ${omittedCodeCount} 个代码块，已省略）`
      : collapsed
  return clipContext(withCodeNote, maxChars)
}

function detectManualZhDrift(
  curZh: ParsedDocStructure | null,
  baseline: BaselineJson | null,
): boolean {
  if (!curZh || !baseline) return false
  if (curZh.sections.length !== baseline.sections.length) return true
  for (let i = 0; i < curZh.sections.length; i += 1) {
    const zhSec = curZh.sections[i]
    const baseSec = baseline.sections[i]
    if (!baseSec || zhSec.anchor !== baseSec.anchor || zhSec.sha256 !== baseSec.zh_sha256) {
      return true
    }
  }
  return false
}

function findBaselineCodeMeta(
  baselineSec: BaselineSection | undefined,
  baseEnCode: BlockUnit | null,
  codeOrdinal: number,
): BaselineCodeBlock | null {
  if (!baselineSec) return null
  if (baseEnCode) {
    const bySha = baselineSec.code_blocks.find(cb => cb.en_sha256 === baseEnCode.sha256)
    if (bySha) return bySha
  }
  return baselineSec.code_blocks[codeOrdinal] ?? null
}

function alignByWeightedScore<A, B>(
  base: readonly A[],
  next: readonly B[],
  scoreMatch: (a: A, b: B, basePos: number, nextPos: number) => number | null,
): AlignmentHunk[] {
  const dp = Array.from({ length: base.length + 1 }, () => new Float64Array(next.length + 1))
  for (let i = base.length - 1; i >= 0; i -= 1) {
    for (let j = next.length - 1; j >= 0; j -= 1) {
      let best = Math.max(dp[i + 1][j], dp[i][j + 1])
      const matchScore = scoreMatch(base[i], next[j], i, j)
      if (matchScore !== null) {
        const candidate = matchScore + dp[i + 1][j + 1]
        if (candidate > best) {
          best = candidate
        }
      }
      dp[i][j] = best
    }
  }

  const result: AlignmentHunk[] = []
  let basePending: number[] = []
  let newPending: number[] = []
  const flush = () => {
    if (basePending.length || newPending.length) {
      result.push({
        kind: 'change',
        baseIndices: basePending,
        newIndices: newPending,
      })
      basePending = []
      newPending = []
    }
  }

  let i = 0
  let j = 0
  while (i < base.length || j < next.length) {
    const matchScore =
      i < base.length && j < next.length ? scoreMatch(base[i], next[j], i, j) : null
    if (
      i < base.length &&
      j < next.length &&
      matchScore !== null &&
      matchScore + dp[i + 1][j + 1] >= dp[i + 1][j] &&
      matchScore + dp[i + 1][j + 1] >= dp[i][j + 1]
    ) {
      flush()
      result.push({
        kind: 'common',
        baseIdx: i,
        newIdx: j,
        baseIndices: [i],
        newIndices: [j],
      })
      i += 1
      j += 1
    } else if (i < base.length && (j === next.length || dp[i + 1][j] >= dp[i][j + 1])) {
      basePending.push(i)
      i += 1
    } else {
      newPending.push(j)
      j += 1
    }
  }
  flush()
  return result
}

function multisetDice(a: readonly string[], b: readonly string[]): number {
  if (a.length === 0 && b.length === 0) return 1
  if (a.length === 0 || b.length === 0) return 0
  const counts = new Map<string, number>()
  for (const item of a) {
    counts.set(item, (counts.get(item) ?? 0) + 1)
  }
  let intersection = 0
  for (const item of b) {
    const cur = counts.get(item) ?? 0
    if (cur > 0) {
      counts.set(item, cur - 1)
      intersection += 1
    }
  }
  return (2 * intersection) / (a.length + b.length)
}

function codeBodySimilarity(aBody: string, bBody: string): number {
  const normA = aBody.replace(/\r\n|\r/g, '\n')
  const normB = bBody.replace(/\r\n|\r/g, '\n')
  if (normA === normB) return 1
  const linesA = normA
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
  const linesB = normB
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
  const tokensA = normA.match(/[A-Za-z0-9_.-]+/g) ?? []
  const tokensB = normB.match(/[A-Za-z0-9_.-]+/g) ?? []
  return 0.5 * multisetDice(linesA, linesB) + 0.5 * multisetDice(tokensA, tokensB)
}

function scoreCodeBlockPair(options: {
  baseBlock: BlockUnit
  otherBlock: BlockUnit
  mode: 'base-new' | 'base-zh'
  baselineSec?: BaselineSection
  zhCodeCount?: number
  zhCodeOrdinal?: number
}): number | null {
  const { baseBlock, otherBlock, mode, baselineSec, zhCodeCount, zhCodeOrdinal } = options
  if (anchorKey(baseBlock) !== anchorKey(otherBlock)) return null

  if (baseBlock.sha256 === otherBlock.sha256) {
    return 10000
  }
  const baseBody = baseBlock.code?.body ?? ''
  const otherBody = otherBlock.code?.body ?? ''
  if (baseBody === otherBody) {
    return 9800
  }

  let score = 100
  if (mode === 'base-zh') {
    const tier2 = applyTier2CodeRules(baseBody)
    if (tier2.transformed === otherBody) {
      return 9000
    }
    if (tier2.transformed.trim() === otherBody.trim()) {
      return 8500
    }
    if (baselineSec) {
      if (
        zhCodeCount !== undefined &&
        zhCodeOrdinal !== undefined &&
        baselineSec.code_blocks.length === zhCodeCount &&
        baselineSec.code_blocks[zhCodeOrdinal]?.en_sha256 === baseBlock.sha256
      ) {
        score += 500
      } else {
        const otherIsKnownZhOnly = baselineSec.code_blocks.some(
          cb => cb.en_sha256 === otherBlock.sha256 && cb.customized_for_zh,
        )
        const baseHasOwnEntry = baselineSec.code_blocks.some(
          cb => cb.en_sha256 === baseBlock.sha256,
        )
        if (otherIsKnownZhOnly && baseHasOwnEntry) {
          score -= 50
        }
      }
    }
  }

  score += Math.round(codeBodySimilarity(baseBody, otherBody) * 500)
  return score
}

function scoreStructuralAnchorPair(options: {
  baseBlock: BlockUnit
  otherBlock: BlockUnit
  mode: 'base-new' | 'base-zh'
  baselineSec?: BaselineSection
  zhCodeCount?: number
  zhCodeOrdinal?: number
}): number | null {
  const { baseBlock, otherBlock } = options
  if (anchorKey(baseBlock) !== anchorKey(otherBlock)) return null
  if (baseBlock.kind === 'code') {
    return scoreCodeBlockPair(options)
  }
  if (baseBlock.kind === 'heading') {
    return baseBlock.sha256 === otherBlock.sha256 ? 1100 : 1000
  }
  return baseBlock.raw === otherBlock.raw ? 1100 : 1000
}

function pairThreeWayAnchors(
  baseBlocks: readonly BlockUnit[],
  newBlocks: readonly BlockUnit[],
  zhBlocks: readonly BlockUnit[],
  baselineSec: BaselineSection | undefined,
  zhCodeCount: number,
  zhCodeOrdinalByIdx: ReadonlyMap<number, number>,
): { baseIdx: number; newIdx: number; zhIdx: number }[] {
  const baseAnchors = baseBlocks
    .map((b, idx) => ({ b, idx }))
    .filter(item => isStructuralAnchorKind(item.b.kind))
  const newAnchors = newBlocks
    .map((b, idx) => ({ b, idx }))
    .filter(item => isStructuralAnchorKind(item.b.kind))
  const zhAnchors = zhBlocks
    .map((b, idx) => ({ b, idx }))
    .filter(item => isStructuralAnchorKind(item.b.kind))

  // When a shared example is split into Current and Next, identical Tabs
  // wrappers can match the start of a different example before its code
  // matches. Pin the whole unchanged Current skeleton, including the wrappers.
  const current = newAnchors.filter(({ b }) =>
    b.channel !== 'next' && b.kind !== 'channel-open' && b.kind !== 'channel-close')
  const currentIsBase = current.some(({ b }) => b.kind === 'code' && b.channel === 'current') &&
    newAnchors.some(({ b }) => b.kind === 'code' && b.channel === 'next') &&
    current.length === baseAnchors.length &&
    baseAnchors.every(({ b }, i) => b.channel === 'shared' && b.sha256 === current[i].b.sha256)
  const targets = currentIsBase ? current : newAnchors
  const baseNewHunks = alignByWeightedScore(baseAnchors, targets, (a, b) =>
    scoreStructuralAnchorPair({
      baseBlock: a.b,
      otherBlock: b.b,
      mode: 'base-new',
    }),
  )
  const baseToNew = new Map<number, number>()
  for (const hunk of baseNewHunks) {
    if (hunk.kind === 'common' && hunk.baseIdx !== undefined && hunk.newIdx !== undefined) {
      baseToNew.set(baseAnchors[hunk.baseIdx].idx, targets[hunk.newIdx].idx)
    }
  }

  const baseZhHunks = alignByWeightedScore(baseAnchors, zhAnchors, (a, b) =>
    scoreStructuralAnchorPair({
      baseBlock: a.b,
      otherBlock: b.b,
      mode: 'base-zh',
      baselineSec,
      zhCodeCount,
      zhCodeOrdinal: zhCodeOrdinalByIdx.get(b.idx),
    }),
  )
  const pairs: { baseIdx: number; newIdx: number; zhIdx: number }[] = []
  for (const hunk of baseZhHunks) {
    if (hunk.kind === 'common' && hunk.baseIdx !== undefined && hunk.newIdx !== undefined) {
      const baseIdx = baseAnchors[hunk.baseIdx].idx
      const zhIdx = zhAnchors[hunk.newIdx].idx
      const newIdx = baseToNew.get(baseIdx)
      if (newIdx !== undefined) {
        pairs.push({ baseIdx, newIdx, zhIdx })
      }
    }
  }
  return pairs
}

function alignSectionBlocks(options: {
  anchor: string
  baseEnSec: SectionNode
  newEnSec: SectionNode
  curZhSec: SectionNode
  baselineSec: BaselineSection | undefined
  keepLocal: boolean
  curZhBodyText: string
}): {
  plan: DiffSectionPlan
  todos: ReviewTodo[]
  lockedSpans: { sectionAnchor: string; start: number; end: number; raw: string }[]
} {
  const { anchor, baseEnSec, newEnSec, curZhSec, baselineSec, curZhBodyText } = options
  const todos: ReviewTodo[] = []
  const lockedSpans: { sectionAnchor: string; start: number; end: number; raw: string }[] = []

  const zhEdited = options.keepLocal || (baselineSec ? curZhSec.sha256 !== baselineSec.zh_sha256 : false)
  const baseBlocks = baseEnSec.blocks
  const newBlocks = newEnSec.blocks
  const zhBlocks = curZhSec.blocks

  const zhCodeOrdinalByIdx = new Map<number, number>()
  let zhCodeCount = 0
  for (let zi = 0; zi < zhBlocks.length; zi += 1) {
    if (zhBlocks[zi].kind === 'code') {
      zhCodeOrdinalByIdx.set(zi, zhCodeCount)
      zhCodeCount += 1
    }
  }

  const anchorTriples = pairThreeWayAnchors(
    baseBlocks,
    newBlocks,
    zhBlocks,
    baselineSec,
    zhCodeCount,
    zhCodeOrdinalByIdx,
  )
  const sentinels = [
    ...anchorTriples,
    { baseIdx: baseBlocks.length, newIdx: newBlocks.length, zhIdx: zhBlocks.length },
  ]

  const zhBlockIndexByRef = new Map<BlockUnit, number>()
  for (let zi = 0; zi < zhBlocks.length; zi += 1) {
    zhBlockIndexByRef.set(zhBlocks[zi], zi)
  }

  const emittedItems: DiffBlockItem[] = []
  let blockCounter = 0
  let codeCounter = 0
  let lastZhBlockEmitted: BlockUnit | null = null

  const nextBlockId = () => `sec:${anchor}:b${blockCounter++}`

  const computeLeadingRaw = (zhBlock: BlockUnit | null): string => {
    if (zhBlock && lastZhBlockEmitted && zhBlock.start >= lastZhBlockEmitted.end) {
      const prevIdx = zhBlockIndexByRef.get(lastZhBlockEmitted)
      const currIdx = zhBlockIndexByRef.get(zhBlock)
      if (prevIdx !== undefined && currIdx !== undefined && currIdx === prevIdx + 1) {
        return curZhBodyText.slice(lastZhBlockEmitted.end, zhBlock.start)
      }
    }
    if (emittedItems.length === 0) {
      return ''
    }
    return '\n\n'
  }

  const pushEmitted = (item: DiffBlockItem) => {
    emittedItems.push(item)
    if (
      item.curZh &&
      (item.status === 'unchanged' ||
        item.status === 'ambiguous' ||
        item.status === 'zh-only-preserved' ||
        item.status === 'manual-zh-conflict')
    ) {
      lastZhBlockEmitted = item.curZh
      lockedSpans.push({
        sectionAnchor: anchor,
        start: item.curZh.start,
        end: item.curZh.end,
        raw: item.curZh.raw,
      })
    } else {
      lastZhBlockEmitted = null
    }
  }

  const emitAddedNewBlock = (nb: BlockUnit) => {
    const blockId = nextBlockId()
    if (nb.kind === 'code') {
      pushEmitted({
        id: blockId,
        sectionAnchor: anchor,
        status: 'added',
        kind: nb.kind,
        channel: nb.channel,
        baseEn: null,
        newEn: nb,
        curZh: null,
        codeTriplet: {
          sectionAnchor: anchor,
          blockId,
          channel: nb.channel,
          ...(nb.tabValue !== undefined ? { tabValue: nb.tabValue } : {}),
          baseEn: null,
          newEn: nb,
          curZh: null,
          baselineCodeMeta: null,
        },
        leadingRaw: computeLeadingRaw(null),
      })
    } else {
      pushEmitted({
        id: blockId,
        sectionAnchor: anchor,
        status: 'added',
        kind: nb.kind,
        channel: nb.channel,
        baseEn: null,
        newEn: nb,
        curZh: null,
        leadingRaw: computeLeadingRaw(null),
      })
    }
  }

  let basePos = 0
  let newPos = 0
  let zhPos = 0

  for (const sentinel of sentinels) {
    const gapBaseIndices: number[] = []
    const gapBaseProseIndices: number[] = []
    const gapBaseCodeIndices: number[] = []
    for (let bi = basePos; bi < sentinel.baseIdx; bi += 1) {
      gapBaseIndices.push(bi)
      if (baseBlocks[bi].kind === 'code') gapBaseCodeIndices.push(bi)
      else if (!isNonProseGapKind(baseBlocks[bi].kind)) gapBaseProseIndices.push(bi)
    }

    const gapNewIndices: number[] = []
    for (let ni = newPos; ni < sentinel.newIdx; ni += 1) {
      gapNewIndices.push(ni)
    }

    const gapZhNonCodeIndices: number[] = []
    const gapZhProseIndices: number[] = []
    const gapZhCodeIndices: number[] = []
    let gapHasFragmentInclude = false
    for (let zi = zhPos; zi < sentinel.zhIdx; zi += 1) {
      const zb = zhBlocks[zi]
      if (zb.kind === 'fragment-include') {
        gapHasFragmentInclude = true
      } else if (zb.kind === 'code') {
        gapZhCodeIndices.push(zi)
      } else {
        gapZhNonCodeIndices.push(zi)
        if (!isNonProseGapKind(zb.kind)) {
          gapZhProseIndices.push(zi)
        }
      }
    }

    const enGapIdentical =
      gapBaseIndices.length === gapNewIndices.length &&
      gapBaseIndices.every((bi, idx) => {
        const bb = baseBlocks[bi]
        const nb = newBlocks[gapNewIndices[idx]]
        return bb.kind === nb.kind && bb.sha256 === nb.sha256 && bb.channel === nb.channel
      })

    if (enGapIdentical) {
      // English did not change at all across this gap. Preserve every curZh block
      // strictly in original document order so ZH-only or differently ordered
      // <TabItem> wrappers and their enclosed code blocks are never reordered or split.
      const baseCodePosByIdx = new Map<number, number>()
      gapBaseIndices.forEach((bi, idx) => {
        if (baseBlocks[bi].kind === 'code') {
          baseCodePosByIdx.set(bi, idx)
        }
      })
      const baseCodeMetaByIdx = new Map<number, BaselineCodeBlock | null>()
      for (const bi of gapBaseCodeIndices) {
        baseCodeMetaByIdx.set(bi, findBaselineCodeMeta(baselineSec, baseBlocks[bi], codeCounter++))
      }
      const matchedBaseByZhCodeIdx = new Map<number, { bi: number; ni: number }>()
      if (gapBaseCodeIndices.length > 0 && gapZhCodeIndices.length > 0) {
        const identicalCodeHunks = alignByWeightedScore(
          gapBaseCodeIndices,
          gapZhCodeIndices,
          (bi, zi) =>
            scoreCodeBlockPair({
              baseBlock: baseBlocks[bi],
              otherBlock: zhBlocks[zi],
              mode: 'base-zh',
              baselineSec,
              zhCodeCount,
              zhCodeOrdinal: zhCodeOrdinalByIdx.get(zi),
            }),
        )
        for (const codeHunk of identicalCodeHunks) {
          if (
            codeHunk.kind === 'common' &&
            codeHunk.baseIdx !== undefined &&
            codeHunk.newIdx !== undefined
          ) {
            const bi = gapBaseCodeIndices[codeHunk.baseIdx]
            const zi = gapZhCodeIndices[codeHunk.newIdx]
            const gapPos = baseCodePosByIdx.get(bi)
            if (gapPos !== undefined) {
              matchedBaseByZhCodeIdx.set(zi, { bi, ni: gapNewIndices[gapPos] })
            }
          }
        }
      }

      const has1To1Prose =
        gapBaseProseIndices.length === gapZhProseIndices.length &&
        gapZhNonCodeIndices.length === gapZhProseIndices.length
      const gapNewProseForIdentical = has1To1Prose
        ? gapNewIndices.filter(ni => !isNonProseGapKind(newBlocks[ni].kind))
        : []
      let proseCursor = 0

      for (let zi = zhPos; zi < sentinel.zhIdx; zi += 1) {
        const zb = zhBlocks[zi]
        if (zb.kind === 'fragment-include') {
          pushEmitted({
            id: nextBlockId(),
            sectionAnchor: anchor,
            status: 'zh-only-preserved',
            kind: zb.kind,
            channel: zb.channel,
            baseEn: null,
            newEn: null,
            curZh: zb,
            leadingRaw: computeLeadingRaw(zb),
          })
        } else if (zb.kind === 'code') {
          const blockId = nextBlockId()
          const matched = matchedBaseByZhCodeIdx.get(zi)
          if (matched) {
            const bb = baseBlocks[matched.bi]
            const nb = newBlocks[matched.ni]
            pushEmitted({
              id: blockId,
              sectionAnchor: anchor,
              status: 'unchanged',
              kind: 'code',
              channel: zb.channel,
              baseEn: bb,
              newEn: nb,
              curZh: zb,
              codeTriplet: {
                sectionAnchor: anchor,
                blockId,
                channel: zb.channel,
                ...(zb.tabValue !== undefined
                  ? { tabValue: zb.tabValue }
                  : nb.tabValue !== undefined
                    ? { tabValue: nb.tabValue }
                    : {}),
                baseEn: bb,
                newEn: nb,
                curZh: zb,
                baselineCodeMeta: baseCodeMetaByIdx.get(matched.bi) ?? null,
              },
              leadingRaw: computeLeadingRaw(zb),
            })
          } else {
            pushEmitted({
              id: blockId,
              sectionAnchor: anchor,
              status: 'zh-only-preserved',
              kind: 'code',
              channel: zb.channel,
              baseEn: null,
              newEn: null,
              curZh: zb,
              codeTriplet: {
                sectionAnchor: anchor,
                blockId,
                channel: zb.channel,
                ...(zb.tabValue !== undefined ? { tabValue: zb.tabValue } : {}),
                baseEn: null,
                newEn: null,
                curZh: zb,
                baselineCodeMeta: null,
              },
              leadingRaw: computeLeadingRaw(zb),
            })
          }
        } else {
          const bb = has1To1Prose ? baseBlocks[gapBaseProseIndices[proseCursor]] : null
          const nb = has1To1Prose ? (newBlocks[gapNewProseForIdentical[proseCursor]] ?? null) : null
          proseCursor += 1
          pushEmitted({
            id: nextBlockId(),
            sectionAnchor: anchor,
            status: 'unchanged',
            kind: zb.kind,
            channel: zb.channel,
            baseEn: bb,
            newEn: nb,
            curZh: zb,
            leadingRaw: computeLeadingRaw(zb),
          })
        }
      }
    } else {
      for (let zi = zhPos; zi < sentinel.zhIdx; zi += 1) {
        const zb = zhBlocks[zi]
        if (zb.kind === 'fragment-include') {
          pushEmitted({
            id: nextBlockId(),
            sectionAnchor: anchor,
            status: 'zh-only-preserved',
            kind: zb.kind,
            channel: zb.channel,
            baseEn: null,
            newEn: null,
            curZh: zb,
            leadingRaw: computeLeadingRaw(zb),
          })
        }
      }

      const emitGapCodePair = (bi: number | undefined, zi: number | undefined) => {
        const bb = bi !== undefined ? baseBlocks[bi] : null
        const zb = zi !== undefined ? zhBlocks[zi] : null
        const blockId = nextBlockId()

        if (!bb && zb) {
          pushEmitted({
            id: blockId,
            sectionAnchor: anchor,
            status: 'zh-only-preserved',
            kind: 'code',
            channel: zb.channel,
            baseEn: null,
            newEn: null,
            curZh: zb,
            codeTriplet: {
              sectionAnchor: anchor,
              blockId,
              channel: zb.channel,
              ...(zb.tabValue !== undefined ? { tabValue: zb.tabValue } : {}),
              baseEn: null,
              newEn: null,
              curZh: zb,
              baselineCodeMeta: null,
            },
            leadingRaw: computeLeadingRaw(zb),
          })
          return
        }

        const baselineCodeMeta = findBaselineCodeMeta(baselineSec, bb, codeCounter++)
        pushEmitted({
          id: blockId,
          sectionAnchor: anchor,
          status: 'removed',
          kind: 'code',
          channel: bb?.channel ?? zb?.channel ?? 'shared',
          baseEn: bb,
          newEn: null,
          curZh: zb,
          codeTriplet: {
            sectionAnchor: anchor,
            blockId,
            channel: bb?.channel ?? zb?.channel ?? 'shared',
            ...(bb?.tabValue !== undefined ? { tabValue: bb.tabValue } : {}),
            baseEn: bb,
            newEn: null,
            curZh: zb,
            baselineCodeMeta,
          },
          leadingRaw: zb ? computeLeadingRaw(zb) : computeLeadingRaw(null),
        })
      }

      const gapCodeHunks = alignByWeightedScore(gapBaseCodeIndices, gapZhCodeIndices, (bi, zi) =>
        scoreCodeBlockPair({
          baseBlock: baseBlocks[bi],
          otherBlock: zhBlocks[zi],
          mode: 'base-zh',
          baselineSec,
          zhCodeCount,
          zhCodeOrdinal: zhCodeOrdinalByIdx.get(zi),
        }),
      )
      for (const codeHunk of gapCodeHunks) {
        if (codeHunk.kind === 'common' && codeHunk.baseIdx !== undefined && codeHunk.newIdx !== undefined) {
          emitGapCodePair(gapBaseCodeIndices[codeHunk.baseIdx], gapZhCodeIndices[codeHunk.newIdx])
        } else {
          for (const baseSubIdx of codeHunk.baseIndices) {
            emitGapCodePair(gapBaseCodeIndices[baseSubIdx], undefined)
          }
          for (const zhSubIdx of codeHunk.newIndices) {
            emitGapCodePair(undefined, gapZhCodeIndices[zhSubIdx])
          }
        }
      }
      // If curZh has no NEXT-channel blocks in this gap, any NEXT-only blocks that existed in
      // baseEn were never present in curZh (e.g. legacy Feishu seed). When EN promotes such a
      // NEXT block to shared/current, treat the promoted block (and its enclosing <Admonition>
      // tags) as newly added for curZh rather than matching its prose against baseEn and emitting
      // empty wrapper shells. Conversely, skip any contiguous <NextChannel action="include"> span
      // that remained identical between baseEn and newEn.
      const zhHasNextInGap = gapZhNonCodeIndices.some(zi => zhBlocks[zi].channel === 'next')
      let effectiveGapBaseProseIndices = gapBaseProseIndices
      let effectiveGapNewIndices = gapNewIndices

      if (
        !zhHasNextInGap &&
        gapBaseIndices.some(bi => baseBlocks[bi].channel === 'next')
      ) {
        const extractNextSpanSignatures = (
          indices: readonly number[],
          blocks: readonly BlockUnit[],
        ): { startIdxPos: number; endIdxPos: number; signature: string }[] => {
          const spans: { startIdxPos: number; endIdxPos: number; signature: string }[] = []
          let pos = 0
          while (pos < indices.length) {
            const b = blocks[indices[pos]]
            if (b.kind === 'channel-open' && b.channel === 'next') {
              let endPos = pos + 1
              while (endPos < indices.length) {
                const cur = blocks[indices[endPos]]
                if (cur.kind === 'channel-close' && cur.channel === 'next') break
                endPos += 1
              }
              if (endPos < indices.length) {
                const sig = indices
                  .slice(pos, endPos + 1)
                  .map(idx => `${blocks[idx].kind}:${blocks[idx].channel}:${blocks[idx].sha256}`)
                  .join('\0')
                spans.push({ startIdxPos: pos, endIdxPos: endPos, signature: sig })
                pos = endPos + 1
                continue
              }
            }
            pos += 1
          }
          return spans
        }

        const baseNextSpanCounts = new Map<string, number>()
        for (const span of extractNextSpanSignatures(gapBaseIndices, baseBlocks)) {
          baseNextSpanCounts.set(span.signature, (baseNextSpanCounts.get(span.signature) ?? 0) + 1)
        }
        const skippedNewPositions = new Set<number>()
        for (const span of extractNextSpanSignatures(gapNewIndices, newBlocks)) {
          const remaining = baseNextSpanCounts.get(span.signature) ?? 0
          if (remaining > 0) {
            baseNextSpanCounts.set(span.signature, remaining - 1)
            for (let p = span.startIdxPos; p <= span.endIdxPos; p += 1) {
              skippedNewPositions.add(p)
            }
          }
        }
        effectiveGapBaseProseIndices = gapBaseProseIndices.filter(
          bi => baseBlocks[bi].channel !== 'next',
        )
        if (skippedNewPositions.size > 0) {
          effectiveGapNewIndices = gapNewIndices.filter((_, pos) => !skippedNewPositions.has(pos))
        }
      }

      const gapNewProseIndices = effectiveGapNewIndices.filter(
        ni => !isNonProseGapKind(newBlocks[ni].kind),
      )

      if (effectiveGapBaseProseIndices.length === 0 && gapZhProseIndices.length === 0) {
        for (const ni of effectiveGapNewIndices) {
          emitAddedNewBlock(newBlocks[ni])
        }
      } else {
        const gapBaseProse = effectiveGapBaseProseIndices.map(bi => baseBlocks[bi])
        const gapNewAll = effectiveGapNewIndices.map(ni => newBlocks[ni])

        const proseHunks = alignByPredicate(
          gapBaseProse,
          gapNewAll,
          (a, b) => a.kind === b.kind && a.sha256 === b.sha256,
        )

        const allBaseCommon = proseHunks.every(
          h => h.kind === 'common' || (h.baseIndices.length === 0 && h.newIndices.length > 0),
        )
        const hasAddedChannelWrappers = gapNewAll.some(nb => nb.kind === 'channel-open')

        if (allBaseCommon && effectiveGapBaseProseIndices.length === gapZhProseIndices.length) {
          const commonBaseIdxByNewOffset = new Map<number, number>()
          for (const h of proseHunks) {
            if (h.kind === 'common' && h.newIdx !== undefined && h.baseIdx !== undefined) {
              commonBaseIdxByNewOffset.set(h.newIdx, h.baseIdx)
            }
          }
          const wrapsHumanEditInNextOnly =
            zhEdited &&
            hasAddedChannelWrappers &&
            effectiveGapBaseProseIndices.some((_, idx) => {
              const commonHunk = proseHunks.find(h => h.kind === 'common' && h.baseIdx === idx)
              return commonHunk?.newIdx !== undefined && gapNewAll[commonHunk.newIdx].channel === 'next'
            })

          for (let offset = 0; offset < gapNewAll.length; offset += 1) {
            const matchedBasePos = commonBaseIdxByNewOffset.get(offset)
            if (matchedBasePos !== undefined) {
              const bi = effectiveGapBaseProseIndices[matchedBasePos]
              const zi = gapZhProseIndices[matchedBasePos]
              const zb = zhBlocks[zi]
              const nb = gapNewAll[offset]
              if (wrapsHumanEditInNextOnly && nb.channel === 'next') {
                const blockId = nextBlockId()
                pushEmitted({
                  id: blockId,
                  sectionAnchor: anchor,
                  status: 'manual-zh-conflict',
                  kind: zb.kind,
                  channel: zb.channel,
                  baseEn: baseBlocks[bi],
                  newEn: nb,
                  curZh: zb,
                  leadingRaw: computeLeadingRaw(zb),
                  ambiguousReason: 'Section contains human ZH edits overlapping an EN NextChannel wrapper',
                })
                todos.push({
                  id: `manual-zh-conflict:${blockId}`,
                  kind: 'manual-zh-conflict',
                  sectionAnchor: anchor,
                  blockId,
                  title: '人工修订与英文通道边界变更重叠，已保留中文原文待合并',
                  details:
                    '该小节存在人工修订，且英文将其移入 <NextChannel action="include">。为避免从现网（Prod）隐藏人工稿，已原样保留当前中文原文，请主审确认合并。',
                  enBefore: scopedProse([baseBlocks[bi]]),
                  enAfter: gapNewAll.map(item => item.raw).join('\n\n'),
                  zhCurrent: scopedProse([zb]),
                })
              } else {
                pushEmitted({
                  id: nextBlockId(),
                  sectionAnchor: anchor,
                  status: 'unchanged',
                  kind: zb.kind,
                  channel: wrapsHumanEditInNextOnly ? zb.channel : nb.channel,
                  baseEn: baseBlocks[bi],
                  newEn: nb,
                  curZh: zb,
                  leadingRaw: computeLeadingRaw(zb),
                })
              }
            } else {
              const addedNewBlock = gapNewAll[offset]
              if (
                !(
                  wrapsHumanEditInNextOnly &&
                  (addedNewBlock.kind === 'channel-open' || addedNewBlock.kind === 'channel-close')
                )
              ) {
                emitAddedNewBlock(addedNewBlock)
              }
            }
          }
        } else if (allBaseCommon && gapZhProseIndices.length > effectiveGapBaseProseIndices.length) {
          let firstCommonNewOffset = gapNewAll.length
          for (const h of proseHunks) {
            if (h.kind === 'common' && h.newIdx !== undefined) {
              firstCommonNewOffset = h.newIdx
              break
            }
          }
          for (let offset = 0; offset < firstCommonNewOffset; offset += 1) {
            emitAddedNewBlock(gapNewAll[offset])
          }
          const matchedNewOffsets = new Set<number>()
          for (const h of proseHunks) {
            if (h.kind === 'common' && h.newIdx !== undefined) matchedNewOffsets.add(h.newIdx)
          }
          for (const zi of gapZhNonCodeIndices) {
            const zb = zhBlocks[zi]
            pushEmitted({
              id: nextBlockId(),
              sectionAnchor: anchor,
              status: 'unchanged',
              kind: zb.kind,
              channel: zb.channel,
              baseEn: null,
              newEn: null,
              curZh: zb,
              leadingRaw: computeLeadingRaw(zb),
            })
          }
          for (let offset = firstCommonNewOffset; offset < gapNewAll.length; offset += 1) {
            if (!matchedNewOffsets.has(offset)) {
              emitAddedNewBlock(gapNewAll[offset])
            }
          }
          if (hasAddedChannelWrappers) {
            todos.push({
              id: `interstitial-zh:${anchor}:${todos.length}`,
              kind: 'interstitial-zh',
              sectionAnchor: anchor,
              title: '确认中文独有提示在新通道（UAT/NEXT）中的摆放位置',
              details:
                '中文在原段落之间包含独有提示，而英文新增了 NEXT 通道改写。工具已在当前版（Prod）逐字保留原中文及提示，请确认该提示在 NEXT 候选稿中的位置。',
              enBefore: scopedProse(gapBaseProse),
              enAfter: scopedProse(gapNewAll.filter(nb => !isNonProseGapKind(nb.kind))),
              zhCurrent: scopedProse(gapZhProseIndices.map(zi => zhBlocks[zi])),
            })
          }
        } else {
          const isInterstitialMismatch = gapZhProseIndices.length !== effectiveGapBaseProseIndices.length
          const is1To1Prose =
            !isInterstitialMismatch &&
            effectiveGapBaseProseIndices.length === gapNewProseIndices.length &&
            effectiveGapBaseProseIndices.every((bi, idx) => {
              const ni = gapNewProseIndices[idx]
              const zi = gapZhProseIndices[idx]
              return (
                baseBlocks[bi].kind === newBlocks[ni].kind &&
                baseBlocks[bi].kind === zhBlocks[zi].kind
              )
            })

          if (is1To1Prose) {
            const hasGapChannelBoundary = effectiveGapNewIndices.some(
              ni => newBlocks[ni].kind === 'channel-open' || newBlocks[ni].kind === 'channel-close',
            )
            const hasZhConflictInGap =
              zhEdited &&
              effectiveGapBaseProseIndices.some(
                (bi, idx) => baseBlocks[bi].sha256 !== newBlocks[gapNewProseIndices[idx]].sha256,
              )
            const omitAddedChannelTags = hasGapChannelBoundary && hasZhConflictInGap

            let newCursor = 0
            for (let k = 0; k < effectiveGapBaseProseIndices.length; k += 1) {
              const bi = effectiveGapBaseProseIndices[k]
              const ni = gapNewProseIndices[k]
              const zi = gapZhProseIndices[k]
              while (newCursor < effectiveGapNewIndices.length && effectiveGapNewIndices[newCursor] < ni) {
                const addedNewBlock = newBlocks[effectiveGapNewIndices[newCursor]]
                if (
                  !(
                    omitAddedChannelTags &&
                    (addedNewBlock.kind === 'channel-open' || addedNewBlock.kind === 'channel-close')
                  )
                ) {
                  emitAddedNewBlock(addedNewBlock)
                }
                newCursor += 1
              }
              newCursor += 1

              const bb = baseBlocks[bi]
              const nb = newBlocks[ni]
              const zb = zhBlocks[zi]

              const covered = !zhEdited && !hasGapChannelBoundary && bb.sha256 !== nb.sha256 &&
                alreadyListsAlternative(bb, nb, zb)
              if (covered) {
                const reason = '英文只新增了一个并列选项，中文已在同一段列出这两个选项。'
                todos.push({
                  id: `already-covered:${anchor}:${bi}`, kind: 'already-covered', sectionAnchor: anchor,
                  title: '已保留现有译文', details: reason, enBefore: bb.raw, enAfter: nb.raw, zhCurrent: zb.raw,
                  review: { origin: 'rule', verdict: 'aligned', reason },
                })
              }
              if (bb.sha256 === nb.sha256 || covered) {
                pushEmitted({
                  id: nextBlockId(),
                  sectionAnchor: anchor,
                  status: 'unchanged',
                  kind: zb.kind,
                  channel: omitAddedChannelTags ? zb.channel : nb.channel,
                  baseEn: bb,
                  newEn: nb,
                  curZh: zb,
                  leadingRaw: computeLeadingRaw(zb),
                })
              } else if (zhEdited) {
                const blockId = nextBlockId()
                pushEmitted({
                  id: blockId,
                  sectionAnchor: anchor,
                  status: 'manual-zh-conflict',
                  kind: zb.kind,
                  channel: omitAddedChannelTags ? zb.channel : nb.channel,
                  baseEn: bb,
                  newEn: nb,
                  curZh: zb,
                  leadingRaw: computeLeadingRaw(zb),
                  ambiguousReason: 'Section contains human ZH edits overlapping an EN change',
                })
                todos.push({
                  id: `manual-zh-conflict:${blockId}`,
                  kind: 'manual-zh-conflict',
                  sectionAnchor: anchor,
                  blockId,
                  title: '人工修订与英文更新重叠，已保留中文原文待合并',
                  details: omitAddedChannelTags
                    ? '该小节存在人工修订，且对应英文段落同时发生变化并调整了 <NextChannel> 边界。为避免覆盖人工稿或影响现网可见性，已原样保留当前中文原文，请主审确认合并。'
                    : '该小节存在人工修订，且对应英文段落同时发生变化。为避免覆盖人工稿，已保留当前中文原文，请主审确认合并。',
                  enBefore: scopedProse([bb]),
                  enAfter: omitAddedChannelTags
                    ? effectiveGapNewIndices.map(idx => newBlocks[idx].raw).join('\n\n')
                    : scopedProse([nb]),
                  zhCurrent: scopedProse([zb]),
                })
              } else {
                pushEmitted({
                  id: nextBlockId(),
                  sectionAnchor: anchor,
                  status: 'modified',
                  kind: nb.kind,
                  channel: nb.channel,
                  baseEn: bb,
                  newEn: nb,
                  curZh: zb,
                  leadingRaw: computeLeadingRaw(null),
                })
              }
            }
            while (newCursor < effectiveGapNewIndices.length) {
              const addedNewBlock = newBlocks[effectiveGapNewIndices[newCursor]]
              if (
                !(
                  omitAddedChannelTags &&
                  (addedNewBlock.kind === 'channel-open' || addedNewBlock.kind === 'channel-close')
                )
              ) {
                emitAddedNewBlock(addedNewBlock)
              }
              newCursor += 1
            }
          } else {
            // Preserve unanchored ZH-only structural wrappers (e.g. a ZH-only <Admonition>...</Admonition>)
            // whenever curZh has more non-code structural tags than baseEn (Prod) inside this gap.
            const zhUnanchoredJsxCount = gapZhNonCodeIndices.filter(zi =>
              isStructuralAnchorKind(zhBlocks[zi].kind),
            ).length
            const baseProdUnanchoredJsxCount = gapBaseIndices.filter(bi => {
              const b = baseBlocks[bi]
              if (!zhHasNextInGap && b.channel === 'next') return false
              return (
                b.kind === 'jsx-tag'
              )
            }).length
            const zhHasUnanchoredJsx = zhUnanchoredJsxCount > baseProdUnanchoredJsxCount
            // Trim exact unchanged prefix and suffix blocks when baseEn and curZh are 1:1 aligned,
            // so untouched lead-in paragraphs and large tables stay locked (`unchanged`) instead of
            // polluting ambiguous/merge/split ReviewTodos.
            let prefixLen = 0
            let suffixLen = 0
            if (!isInterstitialMismatch && !zhHasUnanchoredJsx) {
              const bLen = effectiveGapBaseProseIndices.length
              const nLen = gapNewProseIndices.length
              while (prefixLen < bLen && prefixLen < nLen) {
                const bi = effectiveGapBaseProseIndices[prefixLen]
                const zi = gapZhProseIndices[prefixLen]
                const ni = gapNewProseIndices[prefixLen]
                if (effectiveGapNewIndices[prefixLen] !== ni) break
                const bb = baseBlocks[bi]
                const nb = newBlocks[ni]
                const zb = zhBlocks[zi]
                if (
                  bb.kind !== nb.kind ||
                  bb.sha256 !== nb.sha256 ||
                  bb.channel !== nb.channel ||
                  bb.kind !== zb.kind
                ) {
                  break
                }
                prefixLen += 1
              }
              while (prefixLen + suffixLen < bLen && prefixLen + suffixLen < nLen) {
                const bPos = bLen - 1 - suffixLen
                const nPos = nLen - 1 - suffixLen
                const nAllPos = effectiveGapNewIndices.length - 1 - suffixLen
                const bi = effectiveGapBaseProseIndices[bPos]
                const zi = gapZhProseIndices[bPos]
                const ni = gapNewProseIndices[nPos]
                if (effectiveGapNewIndices[nAllPos] !== ni) break
                const bb = baseBlocks[bi]
                const nb = newBlocks[ni]
                const zb = zhBlocks[zi]
                if (
                  bb.kind !== nb.kind ||
                  bb.sha256 !== nb.sha256 ||
                  bb.channel !== nb.channel ||
                  bb.kind !== zb.kind
                ) {
                  break
                }
                suffixLen += 1
              }
            }

            // 1. Emit trimmed unchanged prefix blocks verbatim
            for (let k = 0; k < prefixLen; k += 1) {
              const bi = effectiveGapBaseProseIndices[k]
              const zi = gapZhProseIndices[k]
              const ni = gapNewProseIndices[k]
              const zb = zhBlocks[zi]
              pushEmitted({
                id: nextBlockId(),
                sectionAnchor: anchor,
                status: 'unchanged',
                kind: zb.kind,
                channel: newBlocks[ni].channel,
                baseEn: baseBlocks[bi],
                newEn: newBlocks[ni],
                curZh: zb,
                leadingRaw: computeLeadingRaw(zb),
              })
            }

            const midBaseProseIndices = effectiveGapBaseProseIndices.slice(
              prefixLen,
              effectiveGapBaseProseIndices.length - suffixLen,
            )
            const midZhProseIndices = gapZhProseIndices.slice(
              prefixLen,
              gapZhProseIndices.length - suffixLen,
            )
            const midNewAllIndices = effectiveGapNewIndices.slice(
              prefixLen,
              effectiveGapNewIndices.length - suffixLen,
            )
            const midNewProseIndices = gapNewProseIndices.slice(
              prefixLen,
              gapNewProseIndices.length - suffixLen,
            )

            const AUTO_DRAFT_PROSE_KINDS = new Set<BlockUnitKind>([
              'heading',
              'paragraph',
              'list',
              'table',
              'blockquote',
            ])
            const MAX_AUTO_RESTRUCTURE_BLOCKS = 24
            const gapHasExplicitZhOnly =
              gapHasFragmentInclude ||
              gapZhNonCodeIndices.some(
                zi =>
                  zhBlocks[zi].kind === 'html-comment' &&
                  EXPLICIT_ZH_ONLY_MARKER_RE.test(zhBlocks[zi].raw),
              )
            const zhHasUnanchoredTabs = gapZhNonCodeIndices.some(zi =>
              isTabsWrapperTag(zhBlocks[zi]),
            )
            const midNewDraftableIndices = !zhHasUnanchoredTabs
              ? midNewAllIndices.filter(ni => !isUnanchoredTabsBlock(newBlocks[ni]))
              : midNewAllIndices
            const midNewMetadataOnly = midNewDraftableIndices.every(
              ni => newBlocks[ni].kind === 'html-comment',
            )
            const isEnDeletion = midBaseProseIndices.length > 0 && midNewProseIndices.length === 0 && midNewMetadataOnly
            // The original Chinese may explain material from another section.
            // Compare within this gap so additions elsewhere cannot hide a loss.
            const loss = lossReview(midZhProseIndices.length, midNewProseIndices.length)
            const canAutoDraftRestructure =
              !loss &&
              !zhEdited &&
              !gapHasExplicitZhOnly &&
              !isEnDeletion &&
              !zhHasUnanchoredTabs &&
              midBaseProseIndices.length > 0 &&
              midZhProseIndices.length > 0 &&
              midNewProseIndices.length > 0 &&
              midBaseProseIndices.length <= MAX_AUTO_RESTRUCTURE_BLOCKS &&
              midZhProseIndices.length <= MAX_AUTO_RESTRUCTURE_BLOCKS &&
              midNewProseIndices.length <= MAX_AUTO_RESTRUCTURE_BLOCKS &&
              midNewDraftableIndices.every(
                ni =>
                  AUTO_DRAFT_PROSE_KINDS.has(newBlocks[ni].kind) ||
                  newBlocks[ni].kind === 'html-comment' ||
                  isAdmonitionTag(newBlocks[ni]),
              ) &&
              hasBalancedAdmonitions(midNewDraftableIndices, newBlocks) &&
              midNewDraftableIndices.every(
                ni =>
                  newBlocks[ni].channel === 'shared' ||
                  midZhProseIndices.every(zi => zhBlocks[zi].channel === newBlocks[ni].channel),
              )

            if (canAutoDraftRestructure) {
              const reasonKind: ReviewTodoKind =
                midNewProseIndices.length < midBaseProseIndices.length
                  ? 'ambiguous-merge'
                  : midNewProseIndices.length > midBaseProseIndices.length
                    ? 'ambiguous-split'
                    : 'interstitial-zh'
              const enBeforeText = midBaseProseIndices.map(bi => baseBlocks[bi].raw).join('\n\n')
              const enAfterText = midNewProseIndices.map(ni => newBlocks[ni].raw).join('\n\n')
              const zhCurrentText = midZhProseIndices.map(zi => zhBlocks[zi].raw).join('\n\n')
              const draftedBlockIds: string[] = []

              for (const ni of midNewDraftableIndices) {
                const nb = newBlocks[ni]
                if (nb.kind === 'html-comment' || isAdmonitionTag(nb)) {
                  emitAddedNewBlock(nb)
                  continue
                }
                const blockId = nextBlockId()
                draftedBlockIds.push(blockId)
                pushEmitted({
                  id: blockId,
                  sectionAnchor: anchor,
                  status: 'modified',
                  kind: nb.kind,
                  channel: nb.channel,
                  baseEn: baseBlocks[midBaseProseIndices[0]],
                  newEn: nb,
                  curZh: zhBlocks[midZhProseIndices[0]],
                  contextBaseEnRaw: enBeforeText,
                  contextCurZhRaw: zhCurrentText,
                  leadingRaw: computeLeadingRaw(null),
                })
              }

              const firstBlockId = draftedBlockIds[0]
              todos.push({
                id: `${reasonKind}:${firstBlockId}`,
                kind: reasonKind,
                sectionAnchor: anchor,
                blockId: firstBlockId,
                restructuredBlockIds: draftedBlockIds,
                autoApplied: 'drafted',
                title:
                  reasonKind === 'ambiguous-merge'
                    ? '英文合并段落，工具已按最新英文自动起草合并译文，请复核'
                    : reasonKind === 'ambiguous-split'
                      ? '英文拆分或重组段落，工具已按最新英文自动起草新译文，请复核'
                      : '中英文段落数存在历史差异，工具已按最新英文自动起草译文，请复核',
                details:
                  '该小节无人工修订冲突，工具已参照原中文按最新英文自动起草更新后的中文（详见 Files changed 与下方更新后中文），请对照改前/改后英文复核译文质量。',
                enBefore: clipContext(enBeforeText, 1200) ?? enBeforeText,
                enAfter: clipContext(enAfterText, 1200) ?? enAfterText,
                zhCurrent: clipContext(zhCurrentText, 1200) ?? zhCurrentText,
              })
            } else {
              const reasonKind: ReviewTodoKind = isEnDeletion
                ? 'en-deleted'
                : isInterstitialMismatch
                  ? 'interstitial-zh'
                  : midNewProseIndices.length < midBaseProseIndices.length
                    ? 'ambiguous-merge'
                    : 'ambiguous-split'

              const prefixEndZi = prefixLen > 0 ? gapZhProseIndices[prefixLen - 1] : -1
              const suffixStartZi =
                suffixLen > 0
                  ? gapZhProseIndices[gapZhProseIndices.length - suffixLen]
                  : Number.POSITIVE_INFINITY
              const midZhEmitIndices = gapZhNonCodeIndices.filter(
                zi => zi > prefixEndZi && zi < suffixStartZi,
              )

              const firstBlockId = `sec:${anchor}:b${blockCounter}`
              for (const zi of midZhEmitIndices) {
                const zb = zhBlocks[zi]
                pushEmitted({
                  id: nextBlockId(),
                  sectionAnchor: anchor,
                  status: 'ambiguous',
                  kind: zb.kind,
                  channel: zb.channel,
                  baseEn:
                    midBaseProseIndices[0] !== undefined ? baseBlocks[midBaseProseIndices[0]] : null,
                  newEn:
                    midNewProseIndices[0] !== undefined ? newBlocks[midNewProseIndices[0]] : null,
                  curZh: zb,
                  leadingRaw: computeLeadingRaw(zb),
                  ambiguousReason: reasonKind,
                })
              }

              // Keep link targets promoted with an otherwise emptied section.
              // Preserve any existing Chinese metadata without duplicating it.
              if (loss && isEnDeletion && !zhEdited && !gapHasExplicitZhOnly && !zhHasUnanchoredTabs) {
                for (const ni of midNewDraftableIndices) {
                  const block = newBlocks[ni]
                  if (!zhBlocks.some(zh => zh.sha256 === block.sha256)) emitAddedNewBlock(block)
                }
              }

              const filteredEnAfterBlocks = midNewAllIndices
                .map(ni => newBlocks[ni])
                .filter(nb => nb.kind !== 'code' && nb.kind !== 'html-comment' && !isTabsWrapperTag(nb))
              const rawEnBefore = scopedProse(midBaseProseIndices.map(bi => baseBlocks[bi]))
              const rawEnAfter = filteredEnAfterBlocks.some(b => b.kind === 'channel-open' || b.kind === 'channel-close')
                ? filteredEnAfterBlocks.map(nb => nb.raw).join('\n\n')
                : scopedProse(filteredEnAfterBlocks)
              const rawZhCurrent = scopedProse(midZhProseIndices.map(zi => zhBlocks[zi]))

              todos.push({
                id: `${reasonKind}:${firstBlockId}`,
                kind: reasonKind,
                sectionAnchor: anchor,
                blockId: firstBlockId,
                ...(loss && { review: loss }),
                title:
                  reasonKind === 'interstitial-zh'
                    ? '中英文分段不同，请核实中文是否完整'
                    : reasonKind === 'en-deleted'
                      ? '英文已删除该段落，请确认中文是否同步删除'
                      : reasonKind === 'ambiguous-merge'
                        ? '英文合并段落，请确认中文合并方式'
                        : '英文拆分或重组段落，请确认中文对应关系',
                details:
                  reasonKind === 'en-deleted'
                    ? '英文已删除以下段落。为避免误删中文独有说明，工具已逐字保留原中文正文，请确认保留或同步删除。'
                    : '由于英文存在拆并段或当前区间含中文独有段落，工具已逐字保留原中文正文未改写，请结合改前/改后英文确认调整。',
                // Keep the complete prose for review. Only clip when rendering the PR.
                enBefore: rawEnBefore,
                enAfter: isEnDeletion ? '' : rawEnAfter,
                zhCurrent: rawZhCurrent,
              })
            }

            // 3. Emit trimmed unchanged suffix blocks verbatim
            for (let k = 0; k < suffixLen; k += 1) {
              const bPos = effectiveGapBaseProseIndices.length - suffixLen + k
              const nPos = gapNewProseIndices.length - suffixLen + k
              const bi = effectiveGapBaseProseIndices[bPos]
              const zi = gapZhProseIndices[bPos]
              const ni = gapNewProseIndices[nPos]
              const zb = zhBlocks[zi]
              pushEmitted({
                id: nextBlockId(),
                sectionAnchor: anchor,
                status: 'unchanged',
                kind: zb.kind,
                channel: newBlocks[ni].channel,
                baseEn: baseBlocks[bi],
                newEn: newBlocks[ni],
                curZh: zb,
                leadingRaw: computeLeadingRaw(zb),
              })
            }
          }
        }
      }
    }

    if (sentinel.baseIdx < baseBlocks.length) {
      const bb = baseBlocks[sentinel.baseIdx]
      const nb = newBlocks[sentinel.newIdx]
      const zb = zhBlocks[sentinel.zhIdx]

      if (bb.kind === 'code') {
        const blockId = nextBlockId()
        const baselineCodeMeta = findBaselineCodeMeta(baselineSec, bb, codeCounter++)
        const triplet: AlignedCodeTriplet = {
          sectionAnchor: anchor,
          blockId,
          channel: nb.channel,
          ...(nb.tabValue !== undefined
            ? { tabValue: nb.tabValue }
            : zb.tabValue !== undefined
              ? { tabValue: zb.tabValue }
              : {}),
          baseEn: bb,
          newEn: nb,
          curZh: zb,
          baselineCodeMeta,
        }
        const status: DiffUnitStatus = bb.sha256 === nb.sha256 ? 'unchanged' : 'modified'
        pushEmitted({
          id: blockId,
          sectionAnchor: anchor,
          status,
          kind: 'code',
          channel: nb.channel,
          baseEn: bb,
          newEn: nb,
          curZh: zb,
          codeTriplet: triplet,
          leadingRaw: status === 'unchanged' ? computeLeadingRaw(zb) : computeLeadingRaw(null),
        })
      } else if (bb.kind === 'heading') {
        if (bb.sha256 === nb.sha256) {
          pushEmitted({
            id: nextBlockId(),
            sectionAnchor: anchor,
            status: 'unchanged',
            kind: 'heading',
            channel: nb.channel,
            baseEn: bb,
            newEn: nb,
            curZh: zb,
            leadingRaw: computeLeadingRaw(zb),
          })
        } else if (zhEdited) {
          const blockId = nextBlockId()
          pushEmitted({
            id: blockId,
            sectionAnchor: anchor,
            status: 'manual-zh-conflict',
            kind: 'heading',
            channel: nb.channel,
            baseEn: bb,
            newEn: nb,
            curZh: zb,
            leadingRaw: computeLeadingRaw(zb),
          })
          todos.push({
            id: `manual-zh-conflict:${blockId}`,
            kind: 'manual-zh-conflict',
            sectionAnchor: anchor,
            blockId,
            title: '小节标题存在人工修订与英文变更冲突',
            details: '标题对应的英文有变化且该小节含人工修订，已保留原中文标题。',
            enBefore: bb.raw,
            enAfter: nb.raw,
            zhCurrent: zb.raw,
          })
        } else {
          pushEmitted({
            id: nextBlockId(),
            sectionAnchor: anchor,
            status: 'modified',
            kind: 'heading',
            channel: nb.channel,
            baseEn: bb,
            newEn: nb,
            curZh: zb,
            leadingRaw: computeLeadingRaw(null),
          })
        }
      } else {
        pushEmitted({
          id: nextBlockId(),
          sectionAnchor: anchor,
          status: 'unchanged',
          kind: zb.kind,
          channel: nb.channel,
          baseEn: bb,
          newEn: nb,
          curZh: zb,
          leadingRaw: computeLeadingRaw(zb),
        })
      }
    }

    basePos = sentinel.baseIdx + 1
    newPos = sentinel.newIdx + 1
    zhPos = sentinel.zhIdx + 1
  }

  // Populate adjacentZhBefore / adjacentZhAfter for modified & added prose blocks
  for (let idx = 0; idx < emittedItems.length; idx += 1) {
    const item = emittedItems[idx]
    if (item.status !== 'modified' && item.status !== 'added') continue
    if (item.kind === 'code' || item.kind === 'channel-open' || item.kind === 'channel-close' || item.kind === 'jsx-tag') {
      continue
    }
    for (let p = idx - 1; p >= 0; p -= 1) {
      if (emittedItems[p].curZh && emittedItems[p].kind !== 'code') {
        item.adjacentZhBefore = clipContext(emittedItems[p].curZh!.raw)
        break
      }
    }
    for (let n = idx + 1; n < emittedItems.length; n += 1) {
      if (emittedItems[n].curZh && emittedItems[n].kind !== 'code') {
        item.adjacentZhAfter = clipContext(emittedItems[n].curZh!.raw)
        break
      }
    }
  }

  const hasConflict = emittedItems.some(it => it.status === 'manual-zh-conflict')
  const hasAnyNonUnchanged = emittedItems.some(
    it => it.status !== 'unchanged' && it.status !== 'zh-only-preserved',
  )
  const sectionStatus: DiffSectionPlan['status'] = !hasAnyNonUnchanged
    ? 'unchanged'
    : emittedItems.every(it => it.status === 'ambiguous' || it.status === 'unchanged' || it.status === 'zh-only-preserved') &&
        emittedItems.some(it => it.status === 'ambiguous')
      ? 'ambiguous'
      : hasConflict && !emittedItems.some(it => it.status === 'modified' || it.status === 'added')
        ? 'manual-zh-conflict'
        : 'modified'

  return {
    plan: {
      anchor,
      status: sectionStatus,
      baseEnSection: baseEnSec,
      newEnSection: newEnSec,
      curZhSection: curZhSec,
      ...(sectionStatus === 'unchanged' || sectionStatus === 'ambiguous' || sectionStatus === 'manual-zh-conflict'
        ? {
            lockedRawSpan: {
              start: curZhSec.start,
              end: curZhSec.end,
              raw: curZhSec.raw,
            },
          }
        : {}),
      blocks: emittedItems,
    },
    todos,
    lockedSpans:
      sectionStatus === 'unchanged' || sectionStatus === 'ambiguous' || sectionStatus === 'manual-zh-conflict'
        ? [{ sectionAnchor: anchor, start: curZhSec.start, end: curZhSec.end, raw: curZhSec.raw }]
        : lockedSpans,
  }
}

export function computeThreeWayDiff(input: {
  baseEn: ParsedDocStructure | null
  newEn: ParsedDocStructure
  curZh: ParsedDocStructure | null
  baseline: BaselineJson | null
  examplePlans?: ReadonlyMap<string, ExamplePlan>
}): ThreeWayDiffResult {
  const { baseEn, newEn, curZh, baseline } = input

  // 1. Initial translation
  if (baseEn === null && curZh === null) {
    const sections: DiffSectionPlan[] = newEn.sections.map(sec => {
      const blocks: DiffBlockItem[] = sec.blocks.map((b, idx) => {
        const blockId = `sec:${sec.anchor}:b${idx}`
        const triplet: AlignedCodeTriplet | undefined =
          b.kind === 'code'
            ? {
                sectionAnchor: sec.anchor,
                blockId,
                channel: b.channel,
                ...(b.tabValue !== undefined ? { tabValue: b.tabValue } : {}),
                baseEn: null,
                newEn: b,
                curZh: null,
                baselineCodeMeta: null,
              }
            : undefined
        return {
          id: blockId,
          sectionAnchor: sec.anchor,
          status: 'added',
          kind: b.kind,
          channel: b.channel,
          baseEn: null,
          newEn: b,
          curZh: null,
          ...(triplet ? { codeTriplet: triplet } : {}),
          leadingRaw: idx === 0 ? '' : '\n\n',
        }
      })
      return {
        anchor: sec.anchor,
        status: 'added',
        baseEnSection: null,
        newEnSection: sec,
        curZhSection: null,
        blocks,
      }
    })

    return {
      isInitialTranslation: true,
      hasSubstantiveChanges: true,
      manualZhDriftDetected: false,
      channelImpact: { currentChanged: true, nextChanged: true },
      sections,
      todos: [],
      lockedSpans: [],
    }
  }

  if (!baseEn || !curZh) {
    throw new Error('computeThreeWayDiff requires both baseEn and curZh for non-initial diffs')
  }

  const baseCurrSha = sha256Hex(projectChannelText(baseEn.bodyText, 'current'))
  const newCurrSha = sha256Hex(projectChannelText(newEn.bodyText, 'current'))
  const baseNextSha = sha256Hex(projectChannelText(baseEn.bodyText, 'next'))
  const newNextSha = sha256Hex(projectChannelText(newEn.bodyText, 'next'))
  const channelImpact = {
    currentChanged: baseCurrSha !== newCurrSha,
    nextChanged: baseNextSha !== newNextSha,
  }

  const manualZhDriftDetected = detectManualZhDrift(curZh, baseline)

  // 2. Whole-doc fast check when EN body is byte-identical
  if (baseEn.bodySha256 === newEn.bodySha256) {
    const lockedSpans: ThreeWayDiffResult['lockedSpans'] = []
    const sections: DiffSectionPlan[] = curZh.sections.map(zhSec => {
      lockedSpans.push({
        sectionAnchor: zhSec.anchor,
        start: zhSec.start,
        end: zhSec.end,
        raw: zhSec.raw,
      })
      return {
        anchor: zhSec.anchor,
        status: 'unchanged',
        baseEnSection: baseEn.sections.find(s => s.anchor === zhSec.anchor) ?? null,
        newEnSection: newEn.sections.find(s => s.anchor === zhSec.anchor) ?? null,
        curZhSection: zhSec,
        lockedRawSpan: { start: zhSec.start, end: zhSec.end, raw: zhSec.raw },
        blocks: zhSec.blocks.map((zb, idx) => ({
          id: `sec:${zhSec.anchor}:b${idx}`,
          sectionAnchor: zhSec.anchor,
          status: 'unchanged',
          kind: zb.kind,
          channel: zb.channel,
          baseEn: null,
          newEn: null,
          curZh: zb,
          leadingRaw: idx === 0 ? '' : curZh.bodyText.slice(zhSec.blocks[idx - 1].end, zb.start),
        })),
      }
    })
    return {
      isInitialTranslation: false,
      hasSubstantiveChanges: false,
      manualZhDriftDetected,
      channelImpact,
      sections,
      todos: [],
      lockedSpans,
    }
  }

  // 3. Section-level alignment baseEn <-> newEn by anchor
  const sectionHunks = alignByPredicate(
    baseEn.sections,
    newEn.sections,
    (a, b) => a.anchor === b.anchor,
  )

  const curZhByAnchor = new Map(curZh.sections.map(s => [s.anchor, s]))
  const baselineByAnchor = new Map(baseline?.sections.map(s => [s.anchor, s]) ?? [])
  const localSections = new Set(baseline?.review_state?.items
    .filter(item => item.decision?.action === 'keep-local').map(item => item.section))
  const newEnByAnchor = new Map(newEn.sections.map(s => [s.anchor, s]))
  const baseAnchorsSet = new Set(baseEn.sections.map(s => s.anchor))
  const newAnchorsSet = new Set(newEn.sections.map(s => s.anchor))
  const unmappedZhSections = curZh.sections.filter(
    s => !baseAnchorsSet.has(s.anchor) && !newAnchorsSet.has(s.anchor),
  )

  const plans: DiffSectionPlan[] = []
  const todos: ReviewTodo[] = []
  const lockedSpans: ThreeWayDiffResult['lockedSpans'] = []
  const emittedZhAnchors = new Set<string>()
  const movedAnchorsReported = new Set<string>()
  const redraftedMovedAnchors = new Set<string>()

  const isCleanRedraftableMovedSection = (anchor: string): boolean => {
    const zhSec = curZhByAnchor.get(anchor)
    if (!zhSec) return false
    const baselineSec = baselineByAnchor.get(anchor)
    const zhEdited = baselineSec ? zhSec.sha256 !== baselineSec.zh_sha256 : false
    if (zhEdited || localSections.has(anchor)) return false
    if (hasExplicitZhOnlyBlock(zhSec.blocks)) return false
    const target = newEnByAnchor.get(anchor)
    if (target && proseCount(zhSec) > proseCount(target)) return false
    return true
  }

  const emitZhOnlyPreservedBefore = (anchor: string) => {
    // Preserve any ZH-only sections appearing up to `anchor` in curZh order
    for (const zhSec of curZh.sections) {
      if (zhSec.anchor === anchor) break
      if (emittedZhAnchors.has(zhSec.anchor)) continue
      if (!baseAnchorsSet.has(zhSec.anchor) && !newAnchorsSet.has(zhSec.anchor)) {
        emittedZhAnchors.add(zhSec.anchor)
        lockedSpans.push({
          sectionAnchor: zhSec.anchor,
          start: zhSec.start,
          end: zhSec.end,
          raw: zhSec.raw,
        })
        plans.push({
          anchor: zhSec.anchor,
          status: 'zh-only-preserved',
          baseEnSection: null,
          newEnSection: null,
          curZhSection: zhSec,
          lockedRawSpan: { start: zhSec.start, end: zhSec.end, raw: zhSec.raw },
          blocks: zhSec.blocks.map((zb, idx) => ({
            id: `sec:${zhSec.anchor}:b${idx}`,
            sectionAnchor: zhSec.anchor,
            status: 'zh-only-preserved',
            kind: zb.kind,
            channel: zb.channel,
            baseEn: null,
            newEn: null,
            curZh: zb,
            leadingRaw: idx === 0 ? '' : curZh.bodyText.slice(zhSec.blocks[idx - 1].end, zb.start),
          })),
        })
      }
    }
  }

  const preserveMovedZhSection = (zhSec: SectionNode, baseSec: SectionNode | null, newSec: SectionNode | null) => {
    if (!emittedZhAnchors.has(zhSec.anchor)) {
      emitZhOnlyPreservedBefore(zhSec.anchor)
      emittedZhAnchors.add(zhSec.anchor)
      lockedSpans.push({
        sectionAnchor: zhSec.anchor,
        start: zhSec.start,
        end: zhSec.end,
        raw: zhSec.raw,
      })
      plans.push({
        anchor: zhSec.anchor,
        status: 'ambiguous',
        baseEnSection: baseSec,
        newEnSection: newSec,
        curZhSection: zhSec,
        lockedRawSpan: { start: zhSec.start, end: zhSec.end, raw: zhSec.raw },
        blocks: zhSec.blocks.map((zb, idx) => ({
          id: `sec:${zhSec.anchor}:b${idx}`,
          sectionAnchor: zhSec.anchor,
          status: 'ambiguous',
          kind: zb.kind,
          channel: zb.channel,
          baseEn: null,
          newEn: null,
          curZh: zb,
          leadingRaw: idx === 0 ? '' : curZh.bodyText.slice(zhSec.blocks[idx - 1].end, zb.start),
          ambiguousReason: 'ambiguous-split',
        })),
      })
    }
    if (!movedAnchorsReported.has(zhSec.anchor)) {
      movedAnchorsReported.add(zhSec.anchor)
      todos.push({
        id: `section-moved:${zhSec.anchor}`,
        review: lossReview(proseCount(zhSec), newSec ? proseCount(newSec) : 0),
        kind: 'ambiguous-split',
        sectionAnchor: zhSec.anchor,
        title: `英文移动了小节 ${zhSec.anchor} 的位置（疑似通道晋升或结构重排）`,
        details:
          '检测到该小节在最新英文中仍存在但位置发生变化，为避免误删或重复插入，已逐字保留原中文小节，请主审对照英文确认新位置与内容更新。',
        enBefore: summarizeSectionForTodo(baseSec?.raw),
        enAfter: summarizeSectionForTodo(newSec?.raw),
        zhCurrent: summarizeSectionForTodo(zhSec.raw),
      })
    }
  }

  const emitAddedSection = (newSec: SectionNode, baseSec: SectionNode | null) => {
    const blocks: DiffBlockItem[] = newSec.blocks.map((b, idx) => {
      const blockId = `sec:${newSec.anchor}:b${idx}`
      return {
        id: blockId,
        sectionAnchor: newSec.anchor,
        status: 'added',
        kind: b.kind,
        channel: b.channel,
        baseEn: null,
        newEn: b,
        curZh: null,
        ...(b.kind === 'code'
          ? {
              codeTriplet: {
                sectionAnchor: newSec.anchor,
                blockId,
                channel: b.channel,
                ...(b.tabValue !== undefined ? { tabValue: b.tabValue } : {}),
                baseEn: null,
                newEn: b,
                curZh: null,
                baselineCodeMeta: null,
              },
            }
          : {}),
        leadingRaw: idx === 0 ? '' : '\n\n',
      }
    })
    plans.push({
      anchor: newSec.anchor,
      status: 'added',
      baseEnSection: baseSec,
      newEnSection: newSec,
      curZhSection: null,
      blocks,
    })
  }

  const emitRedraftedMovedSection = (
    zhSec: SectionNode,
    origBaseSec: SectionNode | null,
    newSec: SectionNode,
  ) => {
    emittedZhAnchors.add(zhSec.anchor)
    if (redraftedMovedAnchors.has(newSec.anchor)) return
    redraftedMovedAnchors.add(newSec.anchor)
    emitAddedSection(newSec, origBaseSec)
    if (!movedAnchorsReported.has(newSec.anchor)) {
      movedAnchorsReported.add(newSec.anchor)
      todos.push({
        id: `section-promoted:${newSec.anchor}`,
        kind: 'ambiguous-split',
        sectionAnchor: newSec.anchor,
        autoApplied: 'drafted',
        title: `英文已将小节 ${newSec.anchor} 晋升/重排至新位置，工具已按最新英文重新起草，请复核`,
        details:
          '该小节无人工修订冲突，工具已移除旧位置原小节并按最新英文在新位置重新起草完整中文小节（详见 Files changed），请对照改前/改后英文复核。',
        enBefore: summarizeSectionForTodo(origBaseSec?.raw, 600),
        enAfter: summarizeSectionForTodo(newSec.raw, 600),
        zhCurrent: summarizeSectionForTodo(zhSec.raw, 600),
      })
    }
  }

  const handleRemovedOrMovedBaseSection = (baseSec: SectionNode) => {
    const zhSec = curZhByAnchor.get(baseSec.anchor) ?? null
    // If this anchor still exists elsewhere in newEn, EN moved/promoted it (e.g. <NextChannel> promotion).
    // When curZh has no human edits or explicit zh-only markers, retire the old position and let the
    // new position re-draft from newEn; otherwise preserve curZh verbatim.
    if (newAnchorsSet.has(baseSec.anchor)) {
      if (zhSec) {
        if (isCleanRedraftableMovedSection(baseSec.anchor)) {
          emittedZhAnchors.add(zhSec.anchor)
          plans.push({
            anchor: baseSec.anchor,
            status: 'removed',
            baseEnSection: baseSec,
            newEnSection: null,
            curZhSection: zhSec,
            blocks: [],
          })
        } else {
          preserveMovedZhSection(zhSec, baseSec, newEnByAnchor.get(baseSec.anchor) ?? null)
        }
      }
      return
    }
    const baselineSec = baselineByAnchor.get(baseSec.anchor)
    if (zhSec) emittedZhAnchors.add(zhSec.anchor)
    const zhEdited = zhSec && baselineSec ? zhSec.sha256 !== baselineSec.zh_sha256 : false
    const loss = zhSec ? lossReview(proseCount(zhSec), 0) : undefined
    if (zhSec && (loss || zhEdited || localSections.has(zhSec.anchor))) {
      emitZhOnlyPreservedBefore(zhSec.anchor)
      lockedSpans.push({
        sectionAnchor: zhSec.anchor,
        start: zhSec.start,
        end: zhSec.end,
        raw: zhSec.raw,
      })
      plans.push({
        anchor: zhSec.anchor,
        status: 'manual-zh-conflict',
        baseEnSection: baseSec,
        newEnSection: null,
        curZhSection: zhSec,
        lockedRawSpan: { start: zhSec.start, end: zhSec.end, raw: zhSec.raw },
        blocks: [],
      })
      todos.push({
        id: `section-deleted:${zhSec.anchor}`,
        kind: 'en-deleted',
        review: loss,
        sectionAnchor: zhSec.anchor,
        title: `英文删除小节 ${zhSec.anchor}，请确认中文是否同步删除`,
        details: '已保留该小节中文原文，请主审确认是否删除或保留。',
        enBefore: summarizeSectionForTodo(baseSec.raw),
        enAfter: '',
        zhCurrent: summarizeSectionForTodo(zhSec.raw),
      })
    } else {
      plans.push({
        anchor: baseSec.anchor,
        status: 'removed',
        baseEnSection: baseSec,
        newEnSection: null,
        curZhSection: zhSec,
        blocks: [],
      })
    }
  }

  for (const hunk of sectionHunks) {
    if (hunk.kind === 'common' && hunk.baseIdx !== undefined && hunk.newIdx !== undefined) {
      const baseSec = baseEn.sections[hunk.baseIdx]
      const newSec = newEn.sections[hunk.newIdx]
      const example = input.examplePlans?.get(baseSec.anchor)
      if (example && !emittedZhAnchors.has(example.local.anchor)) {
        const { local, raw, todo } = example
        emitZhOnlyPreservedBefore(local.anchor)
        emittedZhAnchors.add(local.anchor)
        // Preserve the entire verified result through drafting and assembly.
        const span = { start: local.start, end: local.end, raw }
        lockedSpans.push({ sectionAnchor: local.anchor, ...span })
        plans.push({ anchor: local.anchor, status: 'modified', baseEnSection: baseSec, newEnSection: newSec,
          curZhSection: local, lockedRawSpan: span, syncedExample: example.synced, blocks: [] })
        todos.push(todo)
        continue
      }
      const zhSec = curZhByAnchor.get(baseSec.anchor) ?? null
      const baselineSec = baselineByAnchor.get(baseSec.anchor)

      if (zhSec) {
        emitZhOnlyPreservedBefore(baseSec.anchor)
        emittedZhAnchors.add(zhSec.anchor)
      }

      if (!zhSec) {
        // Section already existed in baseEn with the same anchor but is absent by exact anchor in curZh.
        // If it was previously NEXT-only (<NextChannel action="include">) and is now promoted to Prod
        // (shared/current), Prod-only curZh never had it — treat as newly added even when its inner
        // text is byte-identical or curZh has unrelated legacy sections.
        const promotedFromNext = isNextOnlySection(baseSec) && hasProdVisibleBlocks(newSec)
        if (!promotedFromNext) {
          // 1) If EN did not modify this section in baseEn -> newEn, never synthesize a duplicate translation.
          if (baseSec.sha256 === newSec.sha256 || sameSectionBlocks(baseSec, newSec)) {
            continue
          }
          // 2) If EN modified this section AND curZh has unmapped legacy ZH sections, this is likely a
          // legacy ZH heading anchor mismatch (e.g. #create-collection vs #create-a-collection).
          // Offer a navigation hint without inserting a duplicate chapter.
          if (unmappedZhSections.length > 0) {
            const possible = possibleLegacySection(newSec, unmappedZhSections, newEn.sections)
            todos.push({
              id: `legacy-anchor-mismatch:${newSec.anchor}`,
              kind: 'heading-rename',
              sectionAnchor: newSec.anchor,
              title: `请核对英文「${newSec.headingText}」的改动`,
              enLocation: { label: newSec.headingText },
              ...(possible && {
                possibleZhAnchor: possible.anchor,
                exampleComparison: changedExample(baseSec, newSec, possible),
                zhCurrent: summarizeSectionForTodo(possible.raw),
              }),
              details: possible
                ? `中英文小节的链接不同（#${newSec.anchor} 和 #${possible.anchor}），工具保留了中文原文和链接。`
                : '中英文小节的链接不同。为避免重复，工具没有新增中文小节。',
              enBefore: summarizeSectionForTodo(baseSec.raw),
              enAfter: summarizeSectionForTodo(newSec.raw),
            })
            continue
          }
        }
        // 3) Genuinely absent in curZh (or promoted from NEXT to Prod): treat as added
        emitAddedSection(newSec, baseSec)
        continue
      }

      if (baseSec.sha256 === newSec.sha256) {
        lockedSpans.push({
          sectionAnchor: zhSec.anchor,
          start: zhSec.start,
          end: zhSec.end,
          raw: zhSec.raw,
        })
        plans.push({
          anchor: zhSec.anchor,
          status: 'unchanged',
          baseEnSection: baseSec,
          newEnSection: newSec,
          curZhSection: zhSec,
          lockedRawSpan: { start: zhSec.start, end: zhSec.end, raw: zhSec.raw },
          blocks: zhSec.blocks.map((zb, idx) => ({
            id: `sec:${zhSec.anchor}:b${idx}`,
            sectionAnchor: zhSec.anchor,
            status: 'unchanged',
            kind: zb.kind,
            channel: zb.channel,
            baseEn: baseSec.blocks[idx] ?? null,
            newEn: newSec.blocks[idx] ?? null,
            curZh: zb,
            leadingRaw: idx === 0 ? '' : curZh.bodyText.slice(zhSec.blocks[idx - 1].end, zb.start),
          })),
        })
      } else {
        const aligned = alignSectionBlocks({
          anchor: newSec.anchor,
          baseEnSec: baseSec,
          newEnSec: newSec,
          curZhSec: zhSec,
          baselineSec,
          keepLocal: localSections.has(zhSec.anchor),
          curZhBodyText: curZh.bodyText,
        })
        plans.push(aligned.plan)
        todos.push(...aligned.todos)
        lockedSpans.push(...aligned.lockedSpans)
      }
      continue
    }

    // Section change hunk (unmatched baseEn / newEn sections between matched anchors)
    const unmatchedBase = hunk.baseIndices.map(i => baseEn.sections[i])
    const unmatchedNew = hunk.newIndices.map(i => newEn.sections[i])

    if (unmatchedBase.length > 0 && unmatchedNew.length > 0) {
      // Detect canonical `<NextChannel>` dual-section promotion where baseEn had both `#foo`
      // (old Prod) and `#foo-next` (UAT), and newEn promotes `#foo-next` -> `#foo`.
      // Route each such pair through `preserveMovedZhSection` (deduplicated) so it never emits
      // duplicate conflicting todos or swallows unrelated deleted sections in the same hunk.
      const consumedBaseIndices = new Set<number>()
      const consumedNewIndices = new Set<number>()
      for (let ni = 0; ni < unmatchedNew.length; ni += 1) {
        const ns = unmatchedNew[ni]
        const zhSec = curZhByAnchor.get(ns.anchor)
        if (!zhSec || !baseAnchorsSet.has(ns.anchor)) continue
        const nextPairBaseIdx = unmatchedBase.findIndex(
          (bs, bi) => !consumedBaseIndices.has(bi) && bs.anchor === `${ns.anchor}-next`,
        )
        if (nextPairBaseIdx !== -1) {
          consumedBaseIndices.add(nextPairBaseIdx)
          consumedNewIndices.add(ni)
          const origBaseSec =
            baseEn.sections.find(s => s.anchor === ns.anchor) ?? unmatchedBase[nextPairBaseIdx]
          if (isCleanRedraftableMovedSection(ns.anchor)) {
            emitRedraftedMovedSection(zhSec, origBaseSec, ns)
          } else {
            preserveMovedZhSection(zhSec, origBaseSec, ns)
          }
        }
      }

      const remainingBase = unmatchedBase.filter((_, bi) => !consumedBaseIndices.has(bi))
      const remainingNew = unmatchedNew.filter((_, ni) => !consumedNewIndices.has(ni))

      if (remainingBase.length === 0 && remainingNew.length === 0) {
        continue
      }
      if (remainingBase.length > 0 && remainingNew.length === 0) {
        for (const baseSec of remainingBase) {
          handleRemovedOrMovedBaseSection(baseSec)
        }
        continue
      }
      if (remainingNew.length > 0 && remainingBase.length === 0) {
        for (const newSec of remainingNew) {
          const existingZhSec = curZhByAnchor.get(newSec.anchor) ?? null
          if (existingZhSec) {
            const baseSec = baseEn.sections.find(s => s.anchor === newSec.anchor) ?? null
            if (isCleanRedraftableMovedSection(newSec.anchor)) {
              emitRedraftedMovedSection(existingZhSec, baseSec, newSec)
            } else {
              preserveMovedZhSection(existingZhSec, baseSec, newSec)
            }
            continue
          }
          if (baseAnchorsSet.has(newSec.anchor)) {
            const baseSec = baseEn.sections.find(s => s.anchor === newSec.anchor) ?? null
            if (!(baseSec && isNextOnlySection(baseSec) && hasProdVisibleBlocks(newSec))) {
              continue
            }
          }
          emitAddedSection(newSec, null)
        }
        continue
      }

      // Heading rename (1 -> 1) or section split/merge -> preserve curZh verbatim + ReviewTodo!
      let todoKind: ReviewTodoKind = 'ambiguous-split'
      if (remainingBase.length === 1 && remainingNew.length === 1) {
        todoKind = 'heading-rename'
      } else if (remainingBase.length > remainingNew.length) {
        todoKind = 'ambiguous-merge'
      }

      const zhSectionsInHunk: SectionNode[] = []
      const seenHunkZh = new Set<string>()
      for (const bs of remainingBase) {
        const zhSec = curZhByAnchor.get(bs.anchor)
        if (zhSec && !emittedZhAnchors.has(zhSec.anchor) && !seenHunkZh.has(zhSec.anchor)) {
          seenHunkZh.add(zhSec.anchor)
          zhSectionsInHunk.push(zhSec)
        }
      }
      for (const ns of remainingNew) {
        const zhSec = curZhByAnchor.get(ns.anchor)
        if (zhSec && !emittedZhAnchors.has(zhSec.anchor) && !seenHunkZh.has(zhSec.anchor)) {
          seenHunkZh.add(zhSec.anchor)
          zhSectionsInHunk.push(zhSec)
        }
      }

      if (zhSectionsInHunk.length > 0) {
        emitZhOnlyPreservedBefore(zhSectionsInHunk[0].anchor)
      }

      for (const zhSec of zhSectionsInHunk) {
        emittedZhAnchors.add(zhSec.anchor)
        lockedSpans.push({
          sectionAnchor: zhSec.anchor,
          start: zhSec.start,
          end: zhSec.end,
          raw: zhSec.raw,
        })
        plans.push({
          anchor: zhSec.anchor,
          status: 'ambiguous',
          baseEnSection: remainingBase.find(b => b.anchor === zhSec.anchor) ?? null,
          newEnSection: remainingNew[0] ?? null,
          curZhSection: zhSec,
          lockedRawSpan: { start: zhSec.start, end: zhSec.end, raw: zhSec.raw },
          blocks: zhSec.blocks.map((zb, idx) => ({
            id: `sec:${zhSec.anchor}:b${idx}`,
            sectionAnchor: zhSec.anchor,
            status: 'ambiguous',
            kind: zb.kind,
            channel: zb.channel,
            baseEn: null,
            newEn: null,
            curZh: zb,
            leadingRaw: idx === 0 ? '' : curZh.bodyText.slice(zhSec.blocks[idx - 1].end, zb.start),
            ambiguousReason: todoKind,
          })),
        })
      }

      const primaryAnchor = remainingNew[0]?.anchor ?? remainingBase[0]?.anchor ?? '__h1__'
      todos.push({
        id: `${todoKind}:${primaryAnchor}:${todos.length}`,
        kind: todoKind,
        sectionAnchor: primaryAnchor,
        title:
          todoKind === 'heading-rename'
            ? `英文小节标题或锚点变更（${remainingBase[0]?.anchor} -> ${remainingNew[0]?.anchor}）`
            : todoKind === 'ambiguous-merge'
              ? '英文合并多个小节，请确认中文小节结构'
              : '英文拆分小节，请确认中文小节结构',
        details:
          '检测到小节级别的重命名或拆并，为保护现有锚点与人工修订，已逐字保留当前中文小节，请主审确认合并方案。',
        enBefore: summarizeSectionForTodo(remainingBase.map(s => s.raw).join('\n\n'), 800),
        enAfter: summarizeSectionForTodo(remainingNew.map(s => s.raw).join('\n\n'), 800),
        zhCurrent: summarizeSectionForTodo(zhSectionsInHunk.map(s => s.raw).join('\n\n'), 800),
      })
    } else if (unmatchedBase.length > 0 && unmatchedNew.length === 0) {
      // Removed or moved EN sections
      for (const baseSec of unmatchedBase) {
        handleRemovedOrMovedBaseSection(baseSec)
      }
    } else if (unmatchedNew.length > 0 && unmatchedBase.length === 0) {
      // Added or moved EN sections
      for (const newSec of unmatchedNew) {
        const existingZhSec = curZhByAnchor.get(newSec.anchor) ?? null
        // If curZh already contains a section with this anchor (either moved from elsewhere in baseEn
        // or pre-existing in curZh), never emit a duplicate 'added' section that would collide on anchor.
        if (existingZhSec) {
          const baseSec = baseEn.sections.find(s => s.anchor === newSec.anchor) ?? null
          if (isCleanRedraftableMovedSection(newSec.anchor)) {
            emitRedraftedMovedSection(existingZhSec, baseSec, newSec)
          } else {
            preserveMovedZhSection(existingZhSec, baseSec, newSec)
          }
          continue
        }
        if (baseAnchorsSet.has(newSec.anchor)) {
          // Anchor existed in baseEn (moved, not newly added) and wasn't in curZh.
          // If it was previously NEXT-only and is now promoted to Prod, emit as added; otherwise skip.
          const baseSec = baseEn.sections.find(s => s.anchor === newSec.anchor) ?? null
          if (!(baseSec && isNextOnlySection(baseSec) && hasProdVisibleBlocks(newSec))) {
            continue
          }
          emitAddedSection(newSec, baseSec)
          continue
        }
        emitAddedSection(newSec, null)
      }
    }
  }

  // Any trailing ZH-only sections in curZh
  for (const zhSec of curZh.sections) {
    if (emittedZhAnchors.has(zhSec.anchor)) continue
    if (!baseAnchorsSet.has(zhSec.anchor) && !newAnchorsSet.has(zhSec.anchor)) {
      emittedZhAnchors.add(zhSec.anchor)
      lockedSpans.push({
        sectionAnchor: zhSec.anchor,
        start: zhSec.start,
        end: zhSec.end,
        raw: zhSec.raw,
      })
      plans.push({
        anchor: zhSec.anchor,
        status: 'zh-only-preserved',
        baseEnSection: null,
        newEnSection: null,
        curZhSection: zhSec,
        lockedRawSpan: { start: zhSec.start, end: zhSec.end, raw: zhSec.raw },
        blocks: zhSec.blocks.map((zb, idx) => ({
          id: `sec:${zhSec.anchor}:b${idx}`,
          sectionAnchor: zhSec.anchor,
          status: 'zh-only-preserved',
          kind: zb.kind,
          channel: zb.channel,
          baseEn: null,
          newEn: null,
          curZh: zb,
          leadingRaw: idx === 0 ? '' : curZh.bodyText.slice(zhSec.blocks[idx - 1].end, zb.start),
        })),
      })
    }
  }

  const hasSubstantiveChanges =
    plans.some(p => p.status !== 'unchanged' && p.status !== 'zh-only-preserved') ||
    todos.length > 0

  return {
    isInitialTranslation: false,
    hasSubstantiveChanges,
    manualZhDriftDetected,
    channelImpact,
    sections: plans,
    todos,
    lockedSpans,
  }
}
