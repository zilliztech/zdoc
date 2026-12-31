import {
  extractFirstH1,
  validateChannelTags,
  validateSourceShell,
} from './assemble.ts'
import { parseBaselineJson, validateBaselineConsistency } from './baseline.ts'
import {
  syncAllCodeBlocks,
  type CodeSyncResult,
  type CodeSyncRule,
} from './code-sync.ts'
import {
  computeThreeWayDiff,
  type AlignedCodeTriplet,
  type ReviewTodo,
  type ThreeWayDiffResult,
} from './diff.ts'
import {
  buildBaselineSections,
  normalizeCodeFenceLang,
  parseStructuredDocument,
  type BlockUnit,
  type BlockUnitKind,
  type ChannelScope,
  type ParsedDocStructure,
} from './sections.ts'
import { planExampleUpdates } from './example-sync.ts'
import { validListItemDraft } from './list-items.ts'
import { verifiedAliases } from './translation-evidence.ts'
import { reviewExamples, type InspectExamples } from './example-review.ts'
import { reviewContent } from './content-review.ts'
import type { PythonSyntaxCheck } from './content-rules.ts'
import { projectDualChannelMdx } from './review-gate.ts'
import { pendingItems, trackReviews } from './review-state.ts'
import { reviewProtectedChanges, type ReviewProvider } from './semantic-review.ts'
import { validatePageId } from './config.ts'
import type {
  BaselineCodeBlock,
  BaselineJson,
  DiagnosticContext,
  LocalizedDocsError,
  ManualId,
  PageConfig,
  PageLifecycleState,
  StrippedEnResult,
  UiTagMatch,
} from './types.ts'
import { localizedError, sha256Hex } from './types.ts'
import {
  computeLineStarts,
  maskCodeAndComments,
  scanUiTags,
  validateUiTags,
} from './ui-tags.ts'

const ADMONITION_STANDARD_ZH_TITLES: Record<string, string> = {
  notes: '说明',
  note: '说明',
  info: '说明',
  tip: '提示',
  warning: '警告',
  caution: '注意',
  danger: '危险',
}

function localizeAddedAdmonitionOpenTag(raw: string): string {
  if (!/^<Admonition\b/.test(raw.trim())) return raw
  return raw.replace(/\btitle=(["'])([^"']+)\1/, (match, quote: string, titleValue: string) => {
    const mapped = ADMONITION_STANDARD_ZH_TITLES[titleValue.trim().toLowerCase()]
    return mapped ? `title=${quote}${mapped}${quote}` : match
  })
}

export interface EnProvenanceSummary {
  manual: ManualId
  sharedPage?: string
  cloudPage?: string
  devCommit: string
  enPath: string
  manifestPath: string
  fileSha256: string
  channels: {
    currentSha256: string
    nextSha256: string
  }
  receiptChannel: null | 'next' | 'retire-in-next'
  provenanceMode: 'shared-receipt' | 'cloud-receipt' | 'file-direct'
  verified: boolean
  verificationErrors: LocalizedDocsError[]
}

export interface VerifiedEnSnapshot {
  rawMdx: string
  stripped: StrippedEnResult
  provenance: EnProvenanceSummary
}

export interface DraftLlmUnitInput {
  blockId: string
  sectionAnchor: string
  blockKind: BlockUnitKind
  channel: ChannelScope
  maskedEnText: string
  baseEnText?: string
  curZhText?: string
  adjacentZhBefore?: string
  adjacentZhAfter?: string
  expectedPlaceholders: readonly string[]
}

export interface DraftLlmRequest {
  pageId: string
  manual: ManualId
  isInitialTranslation: boolean
  units: readonly DraftLlmUnitInput[]
  localeContractFormatted: string
  styleGuideExcerpt: string
}

export interface DraftLlmResponse {
  proposals: Record<string, string>
  providerName: string
  model?: string
}

export interface DraftLlmProvider extends ReviewProvider {
  readonly name: string
  draft(request: DraftLlmRequest): Promise<DraftLlmResponse>
}

export interface LocaleContractIssue {
  severity: string
  type: string
  location: string
  source_quote: string
  draft_quote: string
  comment: string
}

export interface LocaleContractSupport {
  readonly contractId: string
  readonly formattedContract: string
  readonly styleGuideExcerpt: string
  applyDeterministicRepairs(sourceEn: string, draftZh: string): string
  validateDraft(sourceEn: string, draftZh: string): readonly LocaleContractIssue[]
}

export interface DraftImageMirror {
  mirrorMarkdownImages(markdown: string): Promise<{
    markdown: string
    mirrored: readonly { sourceUrl: string; targetUrl: string; uploaded: boolean }[]
  }>
}

export interface DraftEngineInput {
  pageId: string
  pageConfig: PageConfig
  curZh: {
    hasSourceMd: boolean
    sourceMdText?: string
    hasBaselineJson: boolean
    baselineJsonText?: string
    baseline?: BaselineJson
    lifecycleState: PageLifecycleState
  }
  newEn: VerifiedEnSnapshot
  baseEn: VerifiedEnSnapshot | null
  llmProvider: DraftLlmProvider
  /** Only after deterministic skips, before any model or image work. */
  beforeDraft?: () => Promise<void>
  contractSupport: LocaleContractSupport
  codeSyncRules?: readonly CodeSyncRule[]
  checkPythonSyntax?: PythonSyntaxCheck
  inspectExamples?: InspectExamples
  imageMirror?: DraftImageMirror
  reviewedPr?: number
  nowIso?: string
}

export interface GateCheckSummary {
  unchangedBytesVerified: boolean
  codeProtectionVerified: boolean
  uiTagsVerified: boolean
  channelBoundariesVerified: boolean
  sourceShellVerified: boolean
  localeContractChecked: boolean
}

export type DraftPageResult =
  | {
      status: 'skipped'
      pageId: string
      reason: 'paused' | 'unchanged' | 'manual-already-notified'
      diagnostics: LocalizedDocsError[]
    }
  | {
      status: 'manual-notify'
      pageId: string
      newEnSha: string
      enDiffSummary: {
        baseCommit: string | null
        newCommit: string
        changedSections: string[]
        currentChanged: boolean
        nextChanged: boolean
      }
      updatedBaseline: BaselineJson
      diagnostics: LocalizedDocsError[]
    }
  | {
      status: 'blocked'
      pageId: string
      reason:
        | 'baseline-missing-error'
        | 'source-missing-error'
        | 'baseline-invalid'
        | 'en-provenance-invalid'
        | 'en-shell-invalid'
        | 'base-en-missing-or-mismatch'
        | 'cur-zh-corrupt-or-conflict'
        | 'llm-gate-rejected'
        | 'image-mirror-failed'
        | 'review-pending'
      diagnostics: LocalizedDocsError[]
      gateViolations?: string[]
    }
  | {
      status: 'drafted'
      pageId: string
      isInitialTranslation: boolean
      candidateSourceMd: string
      updatedBaseline: BaselineJson
      diff: ThreeWayDiffResult
      codeSyncResults: CodeSyncResult[]
      uiTagsExtracted: UiTagMatch[]
      localeWarnings: LocaleContractIssue[]
      todos: ReviewTodo[]
      gateChecks: GateCheckSummary
      providerUsed: { name: string; model?: string; unitCount: number }
      diagnostics: LocalizedDocsError[]
    }

export interface MaskedBlockResult {
  maskedText: string
  placeholders: Map<string, string>
  uiTags: UiTagMatch[]
  orderedTokens: string[]
}

const ANY_ZDOC_MARKER_RE = /\[\[ZDOC-(?:UI|PROTECTED):[^\]]*\]\]/g
const FENCE_LINE_RE = /^ {0,3}(?:`{3,}|~{3,})/m
const NEXT_CHANNEL_TAG_RE = /<\/?NextChannel(?=$|[\s/>])/i
const UI_TAG_RE = /<\/?UI(?=$|[\s/>])/

function findUiTagSpanRanges(text: string): [number, number][] {
  const masked = maskCodeAndComments(text)
  const ranges: [number, number][] = []
  const stack: number[] = []
  const tagStartRe = /<\/?UI(?=$|[\s/>])/g

  for (const match of masked.matchAll(tagStartRe)) {
    const idx = match.index!
    const isClosing = match[0].startsWith('</')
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
    if (isClosing) {
      const openStart = stack.pop()
      if (openStart !== undefined && rawTag === '</UI>') {
        ranges.push([openStart, gtIdx + 1])
      }
    } else if (rawTag === '<UI>') {
      stack.push(idx)
    }
  }
  return ranges
}

function findInlineCodeSpanRanges(text: string, occupied: readonly [number, number][]): [number, number][] {
  const ranges: [number, number][] = []
  const overlapsOccupied = (s: number, e: number) =>
    occupied.some(([os, oe]) => s < oe && e > os)

  let i = 0
  while (i < text.length) {
    if (text[i] !== '`') {
      i += 1
      continue
    }
    if (i > 0 && text[i - 1] === '\\') {
      i += 1
      continue
    }
    let tickLen = 0
    while (i + tickLen < text.length && text[i + tickLen] === '`') tickLen += 1
    let closeStart = -1
    let cursor = i + tickLen
    while (cursor < text.length) {
      if (text[cursor] === '`') {
        let len = 0
        while (cursor + len < text.length && text[cursor + len] === '`') len += 1
        if (len === tickLen) {
          closeStart = cursor
          break
        }
        cursor += len
        continue
      }
      cursor += 1
    }
    if (closeStart >= 0) {
      const end = closeStart + tickLen
      if (!overlapsOccupied(i, end)) {
        ranges.push([i, end])
      }
      i = end
    } else {
      i += tickLen
    }
  }
  return ranges
}

export function maskProtectedTokensForLlm(
  text: string,
  context: DiagnosticContext = {},
): { result: MaskedBlockResult } | { errors: LocalizedDocsError[] } {
  const normalized = text.replace(/\r\n|\r/g, '\n')
  if (ANY_ZDOC_MARKER_RE.test(normalized)) {
    ANY_ZDOC_MARKER_RE.lastIndex = 0
    return {
      errors: [
        localizedError(
          'PROTECTED_MARKER_COLLISION',
          'Source text already contains reserved ZDOC placeholder markers',
          context,
          1,
        ),
      ],
    }
  }
  ANY_ZDOC_MARKER_RE.lastIndex = 0

  const uiScan = scanUiTags(normalized, context)
  if ('errors' in uiScan) {
    return { errors: uiScan.errors }
  }

  interface SpanEntry {
    start: number
    end: number
    kind: 'UI' | 'PROTECTED'
  }

  const spans: SpanEntry[] = []
  const addNonOverlapping = (start: number, end: number, kind: 'UI' | 'PROTECTED') => {
    if (start >= end) return
    if (spans.some(s => start < s.end && end > s.start)) return
    spans.push({ start, end, kind })
  }

  // 1. <UI>...</UI> nodes
  for (const [s, e] of findUiTagSpanRanges(normalized)) {
    addNonOverlapping(s, e, 'UI')
  }

  // 2. Inline code spans (must precede regex scans inside code)
  const codeSpans = findInlineCodeSpanRanges(
    normalized,
    spans.map(s => [s.start, s.end] as [number, number]),
  )
  for (const [s, e] of codeSpans) {
    addNonOverlapping(s, e, 'PROTECTED')
  }

  // 3. Variables, fragment includes, template vars, heading anchors, link destinations, inline HTML/JSX
  const patterns: RegExp[] = [
    /\{\{(?:var\.[^}\n]+|fragments\/[^}\n]+)\}\}/g,
    /\$\{[^}\n]+\}/g,
    /%[A-Z0-9_]+%/g,
    /(?:\\)?\{#[A-Za-z0-9][\w.-]*\}/g,
    /\]\(([^)\n]+)\)/g,
    /<\/?(?!UI\b|NextChannel\b)[A-Za-z][A-Za-z0-9.-]*(?:\s+[^>\n]*)?\/?>/g,
  ]

  for (let pIdx = 0; pIdx < patterns.length; pIdx += 1) {
    const pattern = patterns[pIdx]
    for (const match of normalized.matchAll(pattern)) {
      if (pIdx === 4) {
        // Mask ONLY `(url)` after `]` so `[Link Text](url)` becomes `[Link Text][[ZDOC-PROTECTED:...]]`
        const fullIdx = match.index!
        addNonOverlapping(fullIdx + 1, fullIdx + match[0].length, 'PROTECTED')
      } else {
        addNonOverlapping(match.index!, match.index! + match[0].length, 'PROTECTED')
      }
    }
  }

  spans.sort((a, b) => a.start - b.start)

  const placeholders = new Map<string, string>()
  const orderedTokens: string[] = []
  let out = ''
  let cursor = 0

  for (let i = 0; i < spans.length; i += 1) {
    const span = spans[i]
    out += normalized.slice(cursor, span.start)
    const original = normalized.slice(span.start, span.end)
    const idxStr = String(i).padStart(6, '0')
    const h8 = sha256Hex(original).slice(0, 8)
    const token = `[[ZDOC-${span.kind}:${idxStr}:${h8}]]`
    placeholders.set(token, original)
    orderedTokens.push(token)
    out += token
    cursor = span.end
  }
  out += normalized.slice(cursor)

  return {
    result: {
      maskedText: out,
      placeholders,
      uiTags: uiScan.tags,
      orderedTokens,
    },
  }
}

export function restoreProtectedTokensFromLlm(
  proposal: string,
  masked: MaskedBlockResult,
  blockId: string,
): { restored: string } | { violations: string[] } {
  const violations: string[] = []
  const normalizedProposal = proposal.replace(/\r\n|\r/g, '\n')

  if (FENCE_LINE_RE.test(normalizedProposal)) {
    violations.push(`[${blockId}] Proposal introduced fenced code block marker`)
  }
  if (NEXT_CHANNEL_TAG_RE.test(normalizedProposal)) {
    violations.push(`[${blockId}] Proposal attempted to emit or alter <NextChannel> tag`)
  }
  if (UI_TAG_RE.test(normalizedProposal)) {
    violations.push(`[${blockId}] Proposal introduced unmasked or forged <UI> tag`)
  }

  for (const token of masked.orderedTokens) {
    let count = 0
    let pos = 0
    while (true) {
      const idx = normalizedProposal.indexOf(token, pos)
      if (idx < 0) break
      count += 1
      pos = idx + token.length
    }
    if (count !== 1) {
      violations.push(
        `[${blockId}] Protected placeholder ${token} expected exactly 1 occurrence, found ${count}`,
      )
    }
  }

  ANY_ZDOC_MARKER_RE.lastIndex = 0
  for (const match of normalizedProposal.matchAll(ANY_ZDOC_MARKER_RE)) {
    if (!masked.placeholders.has(match[0])) {
      violations.push(`[${blockId}] Proposal introduced unknown placeholder ${match[0]}`)
    }
  }
  ANY_ZDOC_MARKER_RE.lastIndex = 0

  if (violations.length > 0) {
    return { violations }
  }

  let restored = normalizedProposal
  for (const [token, original] of masked.placeholders.entries()) {
    restored = restored.split(token).join(original)
  }
  return { restored }
}

// Only suppress an imported empty alias immediately before a heading with
// that same explicit ID and scope. A legacy Chinese link target at this
// boundary can otherwise disappear when a new section is inserted.
function redundantAliases(en: ParsedDocStructure, zh: ParsedDocStructure | null) {
  const replacements = new Map<BlockUnit, string>()
  const emptyAlias = /^<a\s+(?:id|name)=["']([^"']+)["']\s*><\/a>$/i
  for (let i = 1; i < en.sections.length; i++) {
    const section = en.sections[i]
    const heading = section.blocks[0]
    const alias = en.sections[i - 1].blocks.at(-1)
    if (alias?.kind !== 'html-comment' || heading?.kind !== 'heading' || alias.channel !== heading.channel ||
        emptyAlias.exec(alias.raw.trim())?.[1] !== section.anchor ||
        !heading.raw.trimEnd().endsWith('{#' + section.anchor + '}')) continue
    const local = zh?.sections.findIndex(s => s.anchor === section.anchor) ?? -1
    const previous = zh?.sections[local - 1]?.blocks.at(-1)
    const retain = previous?.kind === 'html-comment' && previous.channel === alias.channel &&
      emptyAlias.test(previous.raw.trim()) && previous.raw.trim() !== alias.raw.trim()
    replacements.set(alias, retain ? previous.raw : '')
  }
  return replacements
}

function extractChannelTagSequence(markdown: string): string[] {
  const masked = maskCodeAndComments(markdown.replace(/\r\n|\r/g, '\n'))
  const seq: string[] = []
  for (const match of masked.matchAll(/<\/?NextChannel(?:\s+action=(?:"(?:include|exclude)"|'(?:include|exclude)'))?\s*>/g)) {
    seq.push(match[0].replace(/'/g, '"'))
  }
  return seq
}

// Re-read the candidate independently of the merge plan. Balanced wrappers
// alone cannot tell whether both versions of an example landed in Current.
function codeChannelViolations(
  baseEn: ParsedDocStructure, newEn: ParsedDocStructure, curZh: ParsedDocStructure, candidate: ParsedDocStructure,
): string[] {
  function examples(doc: ParsedDocStructure) {
    const groups = new Map<string, BlockUnit[]>()
    for (const section of doc.sections) {
      for (const block of section.blocks) {
        if (!block.code) continue
        const key = section.anchor + '/' + normalizeCodeFenceLang(block.code.lang)
        const group = groups.get(key) ?? []
        group.push(block)
        groups.set(key, group)
      }
    }
    return groups
  }
  const before = examples(baseEn)
  const local = examples(curZh)
  const actual = examples(candidate)
  const scopes = (blocks: BlockUnit[]) => blocks.map(b => b.channel).join(',')
  const violations: string[] = []
  for (const [key, expected] of examples(newEn)) {
    const previous = before.get(key) ?? []
    if (!expected.some(b => b.channel !== 'shared') && !previous.some(b => b.channel !== 'shared')) continue
    const output = actual.get(key) ?? []
    const priorZh = local.get(key) ?? []
    // A localized summary may omit whole SDK examples. Do not require it to
    // import them, or revisit unrelated historical differences.
    if (previous.length && !priorZh.length && !output.length) continue
    if (scopes(priorZh) === scopes(output) && previous.length === expected.length &&
        previous.every((b, i) => b.sha256 === expected[i].sha256 && b.channel === expected[i].channel)) continue
    // Localized code can differ byte-for-byte. If it is a verbatim EN
    // example, it must not match only the opposite channel.
    const sources = new Set(expected.map(b => b.sha256))
    const placements = new Set(expected.map(b => b.channel + ':' + b.sha256))
    const misplaced = output.find(b => sources.has(b.sha256) && !placements.has(b.channel + ':' + b.sha256))
    if (misplaced) {
      violations.push(`CODE_CHANNEL_MISMATCH: ${key} line ${misplaced.startLine} belongs to another channel`)
    } else if (scopes(expected) !== scopes(output)) {
      violations.push(`CODE_CHANNEL_MISMATCH: ${key} expected [${scopes(expected)}], got [${scopes(output)}]`)
    }
  }
  return violations
}

function findEmptyAdmonitionBlocks(markdown: string): number[] {
  const masked = maskCodeAndComments(markdown.replace(/\r\n|\r/g, '\n'))
  const lineStarts = computeLineStarts(masked)
  const lines: number[] = []
  const re = /<Admonition\b[^>]*>\s*<\/Admonition>/gu
  for (const match of masked.matchAll(re)) {
    const idx = match.index ?? 0
    let line = 1
    for (let i = 0; i < lineStarts.length; i += 1) {
      if (lineStarts[i] <= idx) line = i + 1
      else break
    }
    lines.push(line)
  }
  return lines
}

function verifyLockedSpansPreserved(
  candidateBody: string,
  lockedSpans: readonly { sectionAnchor: string; start: number; end: number; raw: string }[],
): string[] {
  const violations: string[] = []
  let searchFrom = 0
  for (const span of lockedSpans) {
    if (!span.raw) continue
    const foundAt = candidateBody.indexOf(span.raw, searchFrom)
    if (foundAt < 0) {
      violations.push(
        `Locked span in section "${span.sectionAnchor}" (offset ${span.start}..${span.end}) was modified or missing from candidate output`,
      )
    } else {
      searchFrom = foundAt + span.raw.length
    }
  }
  return violations
}

function checkSetEquals(actual: readonly string[], expected: readonly string[]): string[] {
  const violations: string[] = []
  const expectedSet = new Set(expected)
  const actualSet = new Set(actual)
  for (const id of expected) {
    if (!actualSet.has(id)) {
      violations.push(`Missing LLM proposal for requested blockId "${id}"`)
    }
  }
  for (const id of actual) {
    if (!expectedSet.has(id)) {
      violations.push(`LLM returned out-of-bounds proposal for unrequested blockId "${id}"`)
    }
  }
  return violations
}

function isPurelyWhitespaceBetween(text: string, from: number, to: number): boolean {
  return text.slice(from, to).trim().length === 0
}

// A navigation aid for reviewers only. Never use a similar slug to choose
// a translation target, compare product facts, or change a finding's ID.
function possibleHeading(candidate: ParsedDocStructure, todo: ReviewTodo) {
  if (todo.kind !== 'heading-rename' || !todo.sectionAnchor) return
  const old = /^\s*#{1,6}[^\n]*?\\?\{#([^}\n]+)\}\s*$/m.exec(todo.zhCurrent ?? '')?.[1]
  const anchor = todo.possibleZhAnchor ?? old
  if (anchor) return candidate.sections.find(section => section.anchor === anchor)
}

export async function executeDraftEngine(input: DraftEngineInput): Promise<DraftPageResult> {
  const { pageId, pageConfig, curZh, newEn, baseEn, llmProvider, contractSupport } = input
  const nowIso = input.nowIso ?? '1970-01-01T00:00:00Z'

  // 1. Validate pageId and newEn provenance
  const idCheck = validatePageId(pageId, { page: pageId })
  if ('errors' in idCheck) {
    return {
      status: 'blocked',
      pageId,
      reason: 'baseline-invalid',
      diagnostics: idCheck.errors,
    }
  }

  if (!pageConfig.en_source) {
    return {
      status: 'blocked',
      pageId,
      reason: 'en-provenance-invalid',
      diagnostics: [
        localizedError(
          'EN_PROVENANCE_INVALID',
          `Page "${pageId}" (mode=${pageConfig.mode}) has no en_source and cannot run EN-to-ZH draft`,
          { page: pageId },
          1,
        ),
      ],
    }
  }

  if (
    !newEn.provenance.verified ||
    newEn.provenance.verificationErrors.length > 0 ||
    newEn.provenance.manual !== pageConfig.en_source.manual ||
    (newEn.provenance.sharedPage ?? undefined) !== (pageConfig.en_source.shared_page ?? undefined) ||
    (newEn.provenance.cloudPage ?? undefined) !== (pageConfig.en_source.cloud_page ?? undefined) ||
    sha256Hex(newEn.rawMdx) !== newEn.provenance.fileSha256
  ) {
    return {
      status: 'blocked',
      pageId,
      reason: 'en-provenance-invalid',
      diagnostics:
        newEn.provenance.verificationErrors.length > 0
          ? newEn.provenance.verificationErrors
          : [
              localizedError(
                'EN_PROVENANCE_INVALID',
                `EN snapshot provenance failed verification for page "${pageId}"`,
                { page: pageId },
                1,
              ),
            ],
    }
  }

  const parsedNewEnRes = parseStructuredDocument(
    { kind: 'en', text: newEn.stripped.body, isAlreadyStripped: true },
    { file: newEn.provenance.enPath, page: pageId },
  )
  if ('errors' in parsedNewEnRes) {
    return {
      status: 'blocked',
      pageId,
      reason: 'en-shell-invalid',
      diagnostics: parsedNewEnRes.errors,
    }
  }
  const parsedNewEn = parsedNewEnRes.doc

  // 2. Mode & Lifecycle Routing
  if (pageConfig.mode === 'paused') {
    return {
      status: 'skipped',
      pageId,
      reason: 'paused',
      diagnostics: [],
    }
  }

  if (curZh.lifecycleState === 'baseline-missing-error') {
    return {
      status: 'blocked',
      pageId,
      reason: 'baseline-missing-error',
      diagnostics: [
        localizedError(
          'BASELINE_MISSING',
          `Page "${pageId}" has source.md without .baseline.json (baseline-missing-error; must not be treated as initial translation)`,
          { file: `pages/${pageId}/.baseline.json`, page: pageId },
          1,
        ),
      ],
    }
  }

  if (curZh.lifecycleState === 'source-missing-error') {
    return {
      status: 'blocked',
      pageId,
      reason: 'source-missing-error',
      diagnostics: [
        localizedError(
          'SOURCE_MISSING',
          `Page "${pageId}" (mode=${pageConfig.mode}) is missing source.md`,
          { file: `pages/${pageId}/source.md`, page: pageId },
          1,
        ),
      ],
    }
  }

  let resolvedBaseline: BaselineJson | null = null
  if (curZh.hasBaselineJson) {
    if (curZh.baseline) {
      resolvedBaseline = curZh.baseline
    } else if (curZh.baselineJsonText !== undefined) {
      const parsedB = parseBaselineJson(curZh.baselineJsonText, {
        file: `pages/${pageId}/.baseline.json`,
        page: pageId,
      })
      if ('errors' in parsedB) {
        return {
          status: 'blocked',
          pageId,
          reason: 'baseline-invalid',
          diagnostics: parsedB.errors,
        }
      }
      resolvedBaseline = parsedB.baseline
    } else {
      return {
        status: 'blocked',
        pageId,
        reason: 'baseline-invalid',
        diagnostics: [
          localizedError(
            'BASELINE_INVALID',
            `Page "${pageId}" has malformed or unreadable .baseline.json`,
            { file: `pages/${pageId}/.baseline.json`, page: pageId },
            1,
          ),
        ],
      }
    }
  }

  if (pageConfig.mode === 'manual') {
    if (!resolvedBaseline) {
      return {
        status: 'blocked',
        pageId,
        reason: 'baseline-missing-error',
        diagnostics: [
          localizedError(
            'BASELINE_MISSING',
            `Manual page "${pageId}" requires a valid .baseline.json`,
            { file: `pages/${pageId}/.baseline.json`, page: pageId },
            1,
          ),
        ],
      }
    }
    const consistencyErrors = validateBaselineConsistency({
      baseline: resolvedBaseline,
      dirPageId: pageId,
      pageConfig,
      context: { file: `pages/${pageId}/.baseline.json`, page: pageId },
    })
    if (consistencyErrors.length > 0) {
      return {
        status: 'blocked',
        pageId,
        reason: 'baseline-invalid',
        diagnostics: consistencyErrors,
      }
    }

    const newSha = newEn.provenance.fileSha256
    if (newSha === resolvedBaseline.en_baseline.file_sha256) {
      return {
        status: 'skipped',
        pageId,
        reason: 'unchanged',
        diagnostics: [],
      }
    }
    if (newSha === resolvedBaseline.last_notified_en_sha) {
      return {
        status: 'skipped',
        pageId,
        reason: 'manual-already-notified',
        diagnostics: [],
      }
    }

    let changedSections = parsedNewEn.sections.map(s => s.anchor)
    let currentChanged = newEn.provenance.channels.currentSha256 !== resolvedBaseline.en_baseline.channels.current_sha256
    let nextChanged = newEn.provenance.channels.nextSha256 !== resolvedBaseline.en_baseline.channels.next_sha256

    if (baseEn && baseEn.provenance.verified) {
      const parsedBase = parseStructuredDocument(
        { kind: 'en', text: baseEn.stripped.body, isAlreadyStripped: true },
        { file: baseEn.provenance.enPath, page: pageId },
      )
      if ('doc' in parsedBase) {
        const baseByAnchor = new Map(parsedBase.doc.sections.map(s => [s.anchor, s]))
        const newByAnchor = new Map(parsedNewEn.sections.map(s => [s.anchor, s]))
        const changed = new Set<string>()
        for (const s of parsedNewEn.sections) {
          const prev = baseByAnchor.get(s.anchor)
          if (!prev || prev.sha256 !== s.sha256) changed.add(s.anchor)
        }
        for (const s of parsedBase.doc.sections) {
          if (!newByAnchor.has(s.anchor)) changed.add(s.anchor)
        }
        changedSections = [...changed]
      }
    }

    return {
      status: 'manual-notify',
      pageId,
      newEnSha: newSha,
      enDiffSummary: {
        baseCommit: resolvedBaseline.en_baseline.dev_commit,
        newCommit: newEn.provenance.devCommit,
        changedSections,
        currentChanged,
        nextChanged,
      },
      updatedBaseline: {
        ...resolvedBaseline,
        last_notified_en_sha: newSha,
      },
      diagnostics: [],
    }
  }

  // 3. Incremental mode: ready vs pending-initial-translation
  const isInitial = curZh.lifecycleState === 'pending-initial-translation'
  let parsedBaseEn: ParsedDocStructure | null = null
  let parsedCurZh: ParsedDocStructure | null = null

  if (!isInitial) {
    if (!resolvedBaseline) {
      return {
        status: 'blocked',
        pageId,
        reason: 'baseline-missing-error',
        diagnostics: [
          localizedError(
            'BASELINE_MISSING',
            `Page "${pageId}" is missing a valid .baseline.json`,
            { file: `pages/${pageId}/.baseline.json`, page: pageId },
            1,
          ),
        ],
      }
    }

    const consistencyErrors = validateBaselineConsistency({
      baseline: resolvedBaseline,
      dirPageId: pageId,
      pageConfig,
      context: { file: `pages/${pageId}/.baseline.json`, page: pageId },
    })
    if (consistencyErrors.length > 0) {
      return {
        status: 'blocked',
        pageId,
        reason: 'baseline-invalid',
        diagnostics: consistencyErrors,
      }
    }

    if (
      !baseEn ||
      !baseEn.provenance.verified ||
      sha256Hex(baseEn.rawMdx) !== baseEn.provenance.fileSha256 ||
      baseEn.provenance.fileSha256 !== resolvedBaseline.en_baseline.file_sha256
    ) {
      return {
        status: 'blocked',
        pageId,
        reason: 'base-en-missing-or-mismatch',
        diagnostics: [
          localizedError(
            'BASE_EN_MISMATCH',
            `Base EN snapshot is missing or does not match .baseline.json file_sha256 (${resolvedBaseline.en_baseline.file_sha256})`,
            { file: resolvedBaseline.en_baseline.en_path, page: pageId },
            1,
          ),
        ],
      }
    }

    const parsedBaseRes = parseStructuredDocument(
      { kind: 'en', text: baseEn.stripped.body, isAlreadyStripped: true },
      { file: baseEn.provenance.enPath, page: pageId },
    )
    if ('errors' in parsedBaseRes) {
      return {
        status: 'blocked',
        pageId,
        reason: 'base-en-missing-or-mismatch',
        diagnostics: parsedBaseRes.errors,
      }
    }
    parsedBaseEn = parsedBaseRes.doc

    if (curZh.sourceMdText === undefined) {
      return {
        status: 'blocked',
        pageId,
        reason: 'source-missing-error',
        diagnostics: [
          localizedError(
            'SOURCE_MISSING',
            `Page "${pageId}" source.md is missing`,
            { file: `pages/${pageId}/source.md`, page: pageId },
            1,
          ),
        ],
      }
    }

    const curZhErrors = [
      ...validateChannelTags(curZh.sourceMdText, undefined, {
        file: `pages/${pageId}/source.md`,
        page: pageId,
      }),
      ...validateUiTags(curZh.sourceMdText, {
        file: `pages/${pageId}/source.md`,
        page: pageId,
      }),
    ]
    const parsedZhRes = parseStructuredDocument(
      { kind: 'zh', text: curZh.sourceMdText },
      { file: `pages/${pageId}/source.md`, page: pageId },
    )
    if ('errors' in parsedZhRes || curZhErrors.length > 0) {
      return {
        status: 'blocked',
        pageId,
        reason: 'cur-zh-corrupt-or-conflict',
        diagnostics: [
          ...('errors' in parsedZhRes ? parsedZhRes.errors : []),
          ...curZhErrors,
        ],
      }
    }
    parsedCurZh = parsedZhRes.doc
  }

  // The offline draft command can be called without the scheduler. Never
  // let a fresh translation overwrite a still-disputed section on that path.
  const overlaps = pendingItems(resolvedBaseline).filter(item => {
    const before = parsedBaseEn?.sections.find(s => s.anchor === item.section)
    const after = parsedNewEn.sections.find(s => s.anchor === item.section)
    return before?.sha256 !== after?.sha256
  })
  if (overlaps.length) {
    return {
      status: 'blocked', pageId, reason: 'review-pending',
      diagnostics: overlaps.map(item => localizedError(
        'REVIEW_PENDING', `请先核实 ${item.id}（${item.section}）。${item.reason}`, { page: pageId }, 1,
      )),
    }
  }

  const aliases = parsedBaseEn && parsedCurZh && resolvedBaseline
    ? verifiedAliases(parsedBaseEn.sections, parsedNewEn.sections, parsedCurZh.sections, resolvedBaseline.sections)
    : new Map<string, string>()

  // 4. Compute 3-way diff
  const inputs = {
    baseEn: parsedBaseEn,
    newEn: parsedNewEn,
    curZh: parsedCurZh,
    baseline: resolvedBaseline,
  }
  let diff = computeThreeWayDiff(inputs)

  if (!diff.isInitialTranslation && !diff.hasSubstantiveChanges) {
    return {
      status: 'skipped',
      pageId,
      reason: 'unchanged',
      diagnostics: [],
    }
  }

  await input.beforeDraft?.()
  if (input.inspectExamples && parsedBaseEn && parsedCurZh && resolvedBaseline) {
    const examplePlans = await planExampleUpdates(parsedBaseEn.sections, parsedNewEn.sections, parsedCurZh.sections,
      resolvedBaseline, aliases, input.inspectExamples, llmProvider, input.codeSyncRules)
    if (examplePlans.size) diff = computeThreeWayDiff({ ...inputs, examplePlans })
  }

  // 5. 3-tier Code Sync (NEVER passes code to LLM)
  const codeTriplets: AlignedCodeTriplet[] = []
  for (const sec of diff.sections) {
    for (const block of sec.blocks) {
      if (block.codeTriplet) {
        codeTriplets.push(block.codeTriplet)
      }
    }
  }
  const codeSyncResults = syncAllCodeBlocks(codeTriplets, input.codeSyncRules)
  const codeSyncByBlockId = new Map(codeSyncResults.map(r => [r.blockId, r]))

  // 6. Prepare bounded LLM units (ONLY modified/added prose blocks)
  const llmUnits: DraftLlmUnitInput[] = []
  const maskedByBlockId = new Map<string, MaskedBlockResult>()
  const draftInputs = new Map<string, { raw: string; isListItem: boolean }>()

  const ELIGIBLE_PROSE_KINDS = new Set<BlockUnitKind>([
    'heading',
    'paragraph',
    'list',
    'table',
    'blockquote',
  ])

  for (const sec of diff.sections) {
    if (sec.status === 'unchanged' || sec.status === 'zh-only-preserved' || sec.status === 'ambiguous' || sec.status === 'manual-zh-conflict') {
      continue
    }
    for (const block of sec.blocks) {
      if (block.status !== 'modified' && block.status !== 'added') continue
      if (!ELIGIBLE_PROSE_KINDS.has(block.kind)) continue
      const newEnBlock = block.newEn
      if (!newEnBlock) continue

      const draftRaw = block.listItem?.text ?? newEnBlock.raw
      const masked = maskProtectedTokensForLlm(draftRaw, {
        file: newEn.provenance.enPath,
        page: pageId,
      })
      if ('errors' in masked) {
        return {
          status: 'blocked',
          pageId,
          reason: 'en-shell-invalid',
          diagnostics: masked.errors,
        }
      }
      maskedByBlockId.set(block.id, masked.result)
      draftInputs.set(block.id, { raw: draftRaw, isListItem: !!block.listItem })

      const baseEnText = block.contextBaseEnRaw ?? block.baseEn?.raw
      const curZhText = block.contextCurZhRaw ?? block.curZh?.raw
      llmUnits.push({
        blockId: block.id,
        sectionAnchor: sec.anchor,
        blockKind: block.kind,
        channel: block.channel,
        maskedEnText: masked.result.maskedText,
        ...(baseEnText ? { baseEnText } : {}),
        ...(curZhText ? { curZhText } : {}),
        ...(block.adjacentZhBefore ? { adjacentZhBefore: block.adjacentZhBefore } : {}),
        ...(block.adjacentZhAfter ? { adjacentZhAfter: block.adjacentZhAfter } : {}),
        expectedPlaceholders: masked.result.orderedTokens,
      })
    }
  }

  // 7. Call LLM provider only if prose units need drafting
  let proposals: Record<string, string> = {}
  let modelUsed: string | undefined
  if (llmUnits.length > 0) {
    const llmResponse = await llmProvider.draft({
      pageId,
      manual: pageConfig.en_source.manual,
      isInitialTranslation: diff.isInitialTranslation,
      units: llmUnits,
      localeContractFormatted: contractSupport.formattedContract,
      styleGuideExcerpt: contractSupport.styleGuideExcerpt,
    })
    proposals = llmResponse.proposals
    modelUsed = llmResponse.model
  }

  // 8. Deterministic Gate Validation
  const gateViolations = checkSetEquals(
    Object.keys(proposals),
    llmUnits.map(u => u.blockId),
  )

  const restoredByBlockId = new Map<string, string>()
  const localeWarnings: LocaleContractIssue[] = []
  const uiTagsExtracted: UiTagMatch[] = []
  const extraTodos: ReviewTodo[] = []

  if (gateViolations.length === 0) {
    for (const unit of llmUnits) {
      const rawProposal = proposals[unit.blockId]
      if (typeof rawProposal !== 'string' || !rawProposal.trim()) {
        gateViolations.push(`[${unit.blockId}] Proposal must be a non-empty string`)
        continue
      }
      if (FENCE_LINE_RE.test(rawProposal.replace(/\r\n|\r/g, '\n'))) {
        gateViolations.push(`[${unit.blockId}] Proposal introduced fenced code block marker`)
        continue
      }
      if (NEXT_CHANNEL_TAG_RE.test(rawProposal)) {
        gateViolations.push(`[${unit.blockId}] Proposal attempted to emit or alter <NextChannel>`)
        continue
      }

      const masked = maskedByBlockId.get(unit.blockId)!
      const repairedProposal = contractSupport.applyDeterministicRepairs(
        unit.maskedEnText,
        rawProposal,
      )
      const restoreRes = restoreProtectedTokensFromLlm(repairedProposal, masked, unit.blockId)
      if ('violations' in restoreRes) {
        gateViolations.push(...restoreRes.violations)
        continue
      }

      const { raw: rawEnText, isListItem } = draftInputs.get(unit.blockId)!
      if (isListItem && !validListItemDraft(rawEnText, restoreRes.restored)) {
        gateViolations.push(`[${unit.blockId}] List item structure or link targets changed`)
        continue
      }
      restoredByBlockId.set(unit.blockId, restoreRes.restored)

      const issues = contractSupport.validateDraft(rawEnText, restoreRes.restored)
      localeWarnings.push(...issues)

      for (const uiTag of masked.uiTags) {
        uiTagsExtracted.push(uiTag)
        extraTodos.push({
          id: `ui-term:${unit.blockId}:${uiTagsExtracted.length}`,
          kind: 'ui-term',
          sectionAnchor: unit.sectionAnchor,
          blockId: unit.blockId,
          title: `核对控制台界面词 <UI>${uiTag.text}</UI> 的中文界面文案`,
          details: `工具已保留英文界面词 <UI>${uiTag.text}</UI> 未交给模型翻译，请对照中国站控制台实际文案确认是否替换为对应中文（如 <UI>...</UI>）。`,
          enAfter: `<UI>${uiTag.text}</UI>`,
          zhCurrent: `<UI>${uiTag.text}</UI>`,
        })
      }
    }
  }

  // Also collect <UI> tags inside locked/preserved ZH blocks for reporting
  if (parsedCurZh) {
    const curZhUi = scanUiTags(parsedCurZh.bodyText)
    if ('tags' in curZhUi) {
      for (const tag of curZhUi.tags) {
        // Avoid duplicating tags already added from drafted units if same text/line
        if (!uiTagsExtracted.some(u => u.text === tag.text && u.line === tag.line)) {
          uiTagsExtracted.push(tag)
        }
      }
    }
  }

  if (gateViolations.length > 0) {
    return {
      status: 'blocked',
      pageId,
      reason: 'llm-gate-rejected',
      gateViolations,
      diagnostics: gateViolations.map(v =>
        localizedError('LLM_GATE_REJECTED', v, { file: `pages/${pageId}/source.md`, page: pageId }, 1),
      ),
    }
  }

  // 9. Reconstruct Candidate source.md
  const redundantHeadingAliases = redundantAliases(parsedNewEn, parsedCurZh)
  const sectionOutputs: string[] = []
  for (let sIdx = 0; sIdx < diff.sections.length; sIdx += 1) {
    const sec = diff.sections[sIdx]
    if (sec.status === 'removed') continue

    if (sec.lockedRawSpan) {
      sectionOutputs.push(sec.lockedRawSpan.raw)
      continue
    }

    const blockParts: string[] = []
    for (const block of sec.blocks) {
      if (block.status === 'removed' && block.kind !== 'code') continue

      let content: string | null = null
      if (block.kind === 'code') {
        const codeRes = codeSyncByBlockId.get(block.id)
        if (!codeRes || codeRes.outputRaw === null) continue
        content = codeRes.outputRaw
      } else if (
        block.status === 'unchanged' ||
        block.status === 'zh-only-preserved' ||
        block.status === 'ambiguous' ||
        block.status === 'manual-zh-conflict'
      ) {
        content = block.curZh!.raw
      } else if (block.status === 'modified' || block.status === 'added') {
        if (ELIGIBLE_PROSE_KINDS.has(block.kind)) {
          content = restoredByBlockId.get(block.id)!
          if (block.listItem) content = block.listItem.marker + content
        } else if (block.status === 'added' && block.newEn && redundantHeadingAliases.has(block.newEn)) {
          const previous = redundantHeadingAliases.get(block.newEn)
          if (!previous || sectionOutputs.some(s => s.includes(previous)) || blockParts.includes(previous)) continue
          content = previous
        } else if (block.status === 'added' && block.kind === 'jsx-tag') {
          content = localizeAddedAdmonitionOpenTag(block.newEn!.raw)
        } else {
          content = block.newEn!.raw
        }
      }

      if (content === null) continue
      if (blockParts.length > 0) {
        blockParts.push(block.leadingRaw || '\n\n')
      }
      blockParts.push(content)
    }

    if (blockParts.length === 0) continue
    let secText = blockParts.join('')
    const isLast = sIdx === diff.sections.length - 1
    if (!isLast) {
      if (!secText.endsWith('\n\n')) {
        secText = secText.endsWith('\n') ? `${secText}\n` : `${secText}\n\n`
      }
    } else if (!secText.endsWith('\n')) {
      secText = `${secText}\n`
    }
    sectionOutputs.push(secText)
  }

  // Join sections ensuring lockedRawSpan sections that lacked trailing newlines (e.g. previously last section)
  // still have at least '\n\n' before a newly appended section.
  let candidateBodyText = parsedCurZh?.leadingRaw ?? ''
  for (let i = 0; i < sectionOutputs.length; i += 1) {
    const chunk = sectionOutputs[i]
    if (i > 0 && candidateBodyText.length > 0) {
      const endsWithTwoNl = candidateBodyText.endsWith('\n\n')
      const endsWithOneNl = candidateBodyText.endsWith('\n')
      if (!endsWithTwoNl) {
        candidateBodyText += endsWithOneNl ? '\n' : '\n\n'
      }
    }
    candidateBodyText += chunk
  }
  if (!candidateBodyText.endsWith('\n')) {
    candidateBodyText += '\n'
  }

  let candidateFrontMatter = parsedCurZh?.frontMatterRaw ?? ''
  if (!candidateFrontMatter && !extractFirstH1(candidateBodyText) && newEn.stripped.title) {
    const titleLine = `title: ${JSON.stringify(newEn.stripped.title)}`
    const descLine = newEn.stripped.description
      ? `\ndescription: ${JSON.stringify(newEn.stripped.description)}`
      : ''
    candidateFrontMatter = `---\n${titleLine}${descLine}\n---\n\n`
  }

  const candidateSourceMd = `${candidateFrontMatter}${candidateBodyText}`

  // 10. Post-Assembly Gate Checks
  const postViolations: string[] = []
  const effectiveLockedSpans: { sectionAnchor: string; start: number; end: number; raw: string }[] = []
  if (!diff.isInitialTranslation && parsedCurZh) {
    for (const sec of diff.sections) {
      if (sec.status === 'removed') continue
      if (sec.lockedRawSpan) {
        effectiveLockedSpans.push({
          sectionAnchor: sec.anchor,
          start: sec.lockedRawSpan.start,
          end: sec.lockedRawSpan.end,
          raw: sec.lockedRawSpan.raw,
        })
        continue
      }
      for (const block of sec.blocks) {
        if (!block.curZh) continue
        if (
          block.status === 'unchanged' ||
          block.status === 'ambiguous' ||
          block.status === 'zh-only-preserved' ||
          block.status === 'manual-zh-conflict'
        ) {
          effectiveLockedSpans.push({
            sectionAnchor: sec.anchor,
            start: block.curZh.start,
            end: block.curZh.end,
            raw: block.curZh.raw,
          })
        } else if (block.kind === 'code') {
          const codeRes = codeSyncByBlockId.get(block.id)
          if (codeRes && codeRes.action === 'tier3-conflict' && codeRes.outputRaw === block.curZh.raw) {
            effectiveLockedSpans.push({
              sectionAnchor: sec.anchor,
              start: block.curZh.start,
              end: block.curZh.end,
              raw: block.curZh.raw,
            })
          }
        }
      }
    }
  }
  postViolations.push(...verifyLockedSpansPreserved(candidateBodyText, diff.lockedSpans))
  postViolations.push(...verifyLockedSpansPreserved(candidateBodyText, effectiveLockedSpans))

  const shellCheck = validateSourceShell(candidateSourceMd, {
    file: `pages/${pageId}/source.md`,
    page: pageId,
  })
  const shellErrors = 'errors' in shellCheck ? shellCheck.errors : []
  const channelErrors = validateChannelTags(candidateSourceMd, undefined, {
    file: `pages/${pageId}/source.md`,
    page: pageId,
  })
  const uiErrors = validateUiTags(candidateSourceMd, {
    file: `pages/${pageId}/source.md`,
    page: pageId,
  })

  for (const err of [...shellErrors, ...channelErrors, ...uiErrors]) {
    postViolations.push(`${err.code}: ${err.message}`)
  }

  for (const emptyAdmonitionLine of findEmptyAdmonitionBlocks(candidateSourceMd)) {
    postViolations.push(
      `EMPTY_ADMONITION_BLOCK: Candidate output contains an empty <Admonition> block at line ${emptyAdmonitionLine}`,
    )
  }

  // Verify deterministic <NextChannel> boundary sequence
  const expectedChannelSeq: string[] = []
  if (!diff.isInitialTranslation && parsedCurZh) {
    for (const sec of diff.sections) {
      if (sec.status === 'removed') continue
      if (sec.lockedRawSpan) {
        expectedChannelSeq.push(...extractChannelTagSequence(sec.lockedRawSpan.raw))
      } else {
        for (const block of sec.blocks) {
          if (block.status === 'removed') continue
          if (block.kind === 'channel-open' || block.kind === 'channel-close') {
            const raw = block.curZh && (block.status === 'unchanged' || block.status === 'ambiguous' || block.status === 'zh-only-preserved' || block.status === 'manual-zh-conflict')
              ? block.curZh.raw
              : block.newEn!.raw
            expectedChannelSeq.push(...extractChannelTagSequence(raw))
          }
        }
      }
    }
  } else {
    expectedChannelSeq.push(...extractChannelTagSequence(newEn.stripped.body))
  }

  const actualChannelSeq = extractChannelTagSequence(candidateBodyText)
  if (
    actualChannelSeq.length !== expectedChannelSeq.length ||
    actualChannelSeq.some((tag, idx) => tag !== expectedChannelSeq[idx])
  ) {
    postViolations.push(
      `Channel boundary sequence mismatch: expected [${expectedChannelSeq.join(', ')}], got [${actualChannelSeq.join(', ')}]`,
    )
  }

  const candidateContext = { file: `pages/${pageId}/source.md`, page: pageId }
  const parsedDraft = parseStructuredDocument({ kind: 'zh', text: candidateSourceMd }, candidateContext)
  // Apply the same per-view anchor check as PR validation before delivery.
  const projection = projectDualChannelMdx(candidateSourceMd, candidateContext)
  for (const error of projection.errors) {
    if (error.code === 'DUPLICATE_HEADING_ANCHOR') postViolations.push(error.message)
  }
  if ('doc' in parsedDraft) {
    for (const section of parsedDraft.doc.sections) {
      for (let i = 1; i < section.blocks.length; i++) {
        const open = section.blocks[i - 1]
        const close = section.blocks[i]
        if (open.kind === 'jsx-tag' && /^<TabItem\b/.test(open.raw.trim()) &&
            close.kind === 'jsx-tag' && close.raw.trim() === '</TabItem>') {
          postViolations.push(`Empty TabItem at line ${open.startLine}`)
        }
      }
      const heading = section.blocks[0]
      if (heading?.kind === 'heading' && /(?:\\?\{#[\w.-]+\}\s*){2,}$/.test(heading.raw)) {
        postViolations.push(`Multiple anchor IDs on heading at line ${heading.startLine}`)
      }
    }
  }
  if (parsedBaseEn && parsedCurZh && 'doc' in parsedDraft) {
    postViolations.push(...codeChannelViolations(parsedBaseEn, parsedNewEn, parsedCurZh, parsedDraft.doc))
  }

  if (postViolations.length > 0) {
    return {
      status: 'blocked',
      pageId,
      reason: 'llm-gate-rejected',
      gateViolations: postViolations,
      diagnostics: postViolations.map(v =>
        localizedError('DRAFT_GATE_FAILED', v, { file: `pages/${pageId}/source.md`, page: pageId }, 1),
      ),
    }
  }

  // 10b. Mirror newly introduced EN Amazon S3 images to Aliyun OSS before baseline hashing
  let finalCandidateSourceMd = candidateSourceMd
  const mirroredImageMap = new Map<string, string>()
  if (input.imageMirror) {
    try {
      const mirrored = await input.imageMirror.mirrorMarkdownImages(candidateSourceMd)
      finalCandidateSourceMd = mirrored.markdown
      for (const rec of mirrored.mirrored) {
        mirroredImageMap.set(rec.sourceUrl, rec.targetUrl)
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      return {
        status: 'blocked',
        pageId,
        reason: 'image-mirror-failed',
        diagnostics: [
          localizedError(
            'ZH_CN_IMAGE_MIRROR_FAILED',
            `Failed to mirror Amazon S3 images to Aliyun OSS: ${message}`,
            { file: `pages/${pageId}/source.md`, page: pageId },
            1,
          ),
        ],
      }
    }
  }

  // 11. Parse candidate ZH to build updated .baseline.json
  const parsedCandidateZh = finalCandidateSourceMd === candidateSourceMd
    ? parsedDraft
    : parseStructuredDocument({ kind: 'zh', text: finalCandidateSourceMd }, candidateContext)
  if ('errors' in parsedCandidateZh) {
    return {
      status: 'blocked',
      pageId,
      reason: 'cur-zh-corrupt-or-conflict',
      diagnostics: parsedCandidateZh.errors,
    }
  }

  const customizedFlagsByEnCodeSha = new Map<string, boolean>()
  const customizedOverrideByBlock = new Map<string, BaselineCodeBlock>()
  const codeBlocksOverrideBySection = new Map<string, BaselineCodeBlock[]>()
  const codeCountPerSection = new Map<string, number>()

  for (const res of codeSyncResults) {
    if (res.outputRaw === null || !res.baselineEntry) continue
    const ordinal = codeCountPerSection.get(res.sectionAnchor) ?? 0
    codeCountPerSection.set(res.sectionAnchor, ordinal + 1)
    customizedFlagsByEnCodeSha.set(res.baselineEntry.en_sha256, res.customizedForZh)
    customizedOverrideByBlock.set(`${res.sectionAnchor}:code:${ordinal}`, res.baselineEntry)
  }

  for (const sec of diff.sections) {
    if (sec.status === 'removed') continue
    if (sec.lockedRawSpan) {
      const prevBaseSec = resolvedBaseline?.sections.find(s => s.anchor === sec.anchor)
      const zhCodeCount = sec.curZhSection
        ? sec.curZhSection.blocks.filter(b => b.kind === 'code').length
        : 0
      if (prevBaseSec && prevBaseSec.code_blocks.length === zhCodeCount) {
        const entries = [...prevBaseSec.code_blocks]
        if (sec.syncedExample) {
          const { ordinal, enSha } = sec.syncedExample
          entries[ordinal] = { ...entries[ordinal], en_sha256: enSha }
        }
        codeBlocksOverrideBySection.set(sec.anchor, entries)
      }
      continue
    }
    const entries: BaselineCodeBlock[] = []
    for (const block of sec.blocks) {
      if (block.kind !== 'code') continue
      const codeRes = codeSyncByBlockId.get(block.id)
      if (!codeRes || codeRes.outputRaw === null || !codeRes.baselineEntry) continue
      entries.push(codeRes.baselineEntry)
    }
    codeBlocksOverrideBySection.set(sec.anchor, entries)
  }

  // Use the original published section hashes under the Chinese keys. Never
  // rewrite public links or change the English anchor used by the scheduler.
  const pair = (doc: ParsedDocStructure) => ({
    ...doc, sections: doc.sections.map(s => aliases.has(s.anchor) ? { ...s, anchor: aliases.get(s.anchor)! } : s),
  })
  const pairedEn = pair(parsedNewEn)
  const sections = buildBaselineSections(
    pairedEn,
    parsedCandidateZh.doc,
    customizedFlagsByEnCodeSha,
    customizedOverrideByBlock,
    codeBlocksOverrideBySection,
  )

  const reviewedPr = input.reviewedPr ?? resolvedBaseline?.zh_reviewed.reviewed_pr ?? 1
  const updatedBaseline: BaselineJson = {
    schema_version: 1,
    page_id: pageId,
    en_baseline: {
      manual: newEn.provenance.manual,
      ...(newEn.provenance.sharedPage !== undefined ? { shared_page: newEn.provenance.sharedPage } : {}),
      ...(newEn.provenance.cloudPage !== undefined ? { cloud_page: newEn.provenance.cloudPage } : {}),
      dev_commit: newEn.provenance.devCommit,
      en_path: newEn.provenance.enPath,
      manifest_path: newEn.provenance.manifestPath,
      file_sha256: newEn.provenance.fileSha256,
      channels: {
        current_sha256: newEn.provenance.channels.currentSha256,
        next_sha256: newEn.provenance.channels.nextSha256,
      },
    },
    zh_reviewed: {
      source_sha256: sha256Hex(finalCandidateSourceMd),
      reviewed_pr: reviewedPr,
      updated_at: nowIso,
    },
    last_notified_en_sha: resolvedBaseline?.last_notified_en_sha ?? null,
    sections,
  }

  const hydratedDiffTodos: ReviewTodo[] = diff.todos.map(todo => {
    if (!todo.restructuredBlockIds || todo.restructuredBlockIds.length === 0) {
      return todo
    }
    const candidateParts = todo.restructuredBlockIds
      .map(id => restoredByBlockId.get(id))
      .filter((text): text is string => Boolean(text && text.trim()))
    if (candidateParts.length === 0) {
      return todo
    }
    let zhCandidate = candidateParts.join('\n\n')
    for (const [sourceUrl, targetUrl] of mirroredImageMap.entries()) {
      zhCandidate = zhCandidate.split(sourceUrl).join(targetUrl)
    }
    return {
      ...todo,
      zhCandidate,
    }
  })

  const allTodos: ReviewTodo[] = [
    ...hydratedDiffTodos,
    ...codeSyncResults.flatMap(r => (r.todo ? [r.todo] : [])),
    ...extraTodos,
  ]

  const todos = await reviewProtectedChanges(allTodos, llmProvider, newEn.stripped.body)
  await reviewExamples(todos, llmProvider, input.inspectExamples, codeTriplets, parsedBaseEn, parsedNewEn, parsedCurZh)
  // Deep links target the final file (including front matter and any earlier
  // automatic edits), never a line number relative to the old stripped body.
  const candidate = parsedCandidateZh.doc
  const frontLines = candidate.frontMatterRaw.split('\n').length - 1
  const sourceLines = newEn.rawMdx.split(/\r?\n/)
  for (const todo of todos) {
    if (todo.enLocation) {
      // The source link includes front matter and imports stripped before diffing.
      const heading = parsedNewEn.sections.find(s => s.anchor === todo.sectionAnchor)?.blocks[0]?.raw
      const index = heading ? sourceLines.indexOf(heading) : -1
      if (heading && index >= 0 && index === sourceLines.lastIndexOf(heading)) todo.enLocation.line = index + 1
      if (todo.kind === 'sdk-example' && todo.enAfter) {
        const offset = newEn.rawMdx.indexOf(todo.enAfter)
        if (offset >= 0 && offset === newEn.rawMdx.lastIndexOf(todo.enAfter)) {
          todo.enLocation.line = newEn.rawMdx.slice(0, offset).split('\n').length
        }
      }
    }
    const localAnchor = aliases.get(todo.sectionAnchor ?? '') ?? todo.sectionAnchor
    const exact = candidate.sections.find(s => s.anchor === localAnchor)
    const section = exact ?? possibleHeading(candidate, todo)
    if (!section?.blocks[0]) continue
    const target = (todo.autoApplied ? todo.zhCandidate : todo.zhCurrent)?.trim()
    const offset = target ? section.raw.indexOf(target) : -1
    const unique = target && offset >= 0 && section.raw.lastIndexOf(target) === offset
    const within = unique ? section.raw.slice(0, offset).split('\n').length - 1 : 0
    todo.zhLocation = { label: section.headingText, line: frontLines + section.blocks[0].startLine + within }
    if (!exact) todo.zhLocation.approximate = true
  }

  // Inspect the finished text, including automatic edits and protected
  // examples. Existing observations remain attached to their original input.
  const content = reviewContent({
    en: pairedEn, baseEn: parsedBaseEn && pair(parsedBaseEn), zh: candidate, beforeZh: parsedCurZh,
    checkPythonSyntax: input.checkPythonSyntax,
  })
  const open = pendingItems(resolvedBaseline)
  const englishAnchors = new Map([...aliases].map(([en, zh]) => [zh, en]))
  for (const todo of content) {
    if (todo.sectionAnchor) todo.sectionAnchor = englishAnchors.get(todo.sectionAnchor) ?? todo.sectionAnchor
    const rule = todo.review?.check?.rule
    if (open.some(item => item.section === todo.sectionAnchor && item.check?.rule === rule)) continue
    if (todos.some(t => t.review?.check?.rule === rule && (rule === 'precision' || t.sectionAnchor === todo.sectionAnchor))) continue
    todos.push(todo)
  }
  trackReviews(updatedBaseline, resolvedBaseline, todos, aliases)

  const baselineParseCheck = parseBaselineJson(JSON.stringify(updatedBaseline), {
    file: `pages/${pageId}/.baseline.json`,
    page: pageId,
  })
  if ('errors' in baselineParseCheck) {
    return {
      status: 'blocked',
      pageId,
      reason: 'baseline-invalid',
      diagnostics: baselineParseCheck.errors,
    }
  }
  const baselineConsistencyErrors = validateBaselineConsistency({
    baseline: baselineParseCheck.baseline,
    dirPageId: pageId,
    pageConfig,
    sourceMdText: finalCandidateSourceMd,
    context: { file: `pages/${pageId}/.baseline.json`, page: pageId },
  })
  if (baselineConsistencyErrors.length > 0) {
    return {
      status: 'blocked',
      pageId,
      reason: 'baseline-invalid',
      diagnostics: baselineConsistencyErrors,
    }
  }

  return {
    status: 'drafted',
    pageId,
    isInitialTranslation: diff.isInitialTranslation,
    candidateSourceMd: finalCandidateSourceMd,
    updatedBaseline,
    diff,
    codeSyncResults,
    uiTagsExtracted,
    localeWarnings,
    todos,
    gateChecks: {
      unchangedBytesVerified: true,
      codeProtectionVerified: true,
      uiTagsVerified: true,
      channelBoundariesVerified: true,
      sourceShellVerified: true,
      localeContractChecked: true,
    },
    providerUsed: {
      name: llmProvider.name,
      ...(modelUsed ? { model: modelUsed } : {}),
      unitCount: llmUnits.length,
    },
    diagnostics: [],
  }
}

export { computeLineStarts }
