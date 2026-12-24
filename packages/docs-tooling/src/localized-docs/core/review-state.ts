import * as z from 'zod'
import { parseStructuredDocument } from './sections.ts'
import type { ReviewTodo } from './diff.ts'
import { verdictSchema, type ReviewVerdict } from './semantic-review.ts'
import type { BaselineEnBaseline, BaselineJson } from './types.ts'
import { sha256Hex } from './types.ts'

const hash = z.string().regex(/^[a-f0-9]{64}$/)
const version = z.strictObject({ commit: z.string().regex(/^[a-f0-9]{40}$/), sha256: hash })
const note = z.string().trim().min(1).max(500).regex(/^[^\r\n\x00-\x1f]+$/)

export const decisionSchema = z.strictObject({
  action: z.enum(['fixed', 'keep-local', 'verified', 'defer']),
  note,
})

const itemSchema = z.strictObject({
  id: z.string().regex(/^[a-f0-9]{12}$/),
  section: note,
  verdict: verdictSchema.exclude(['aligned']),
  reason: note,
  observed_en: version,
  zh_section_sha256: hash.nullable(),
  decision: decisionSchema.optional(),
})

const stateSchema = z.strictObject({
  last_synced_en: version,
  items: z.array(itemSchema).min(1),
}).refine(state => new Set(state.items.map(item => item.id)).size === state.items.length)

export type ReviewState = z.infer<typeof stateSchema>
export type ReviewItem = z.infer<typeof itemSchema>

export function enVersion(en: BaselineEnBaseline) {
  return { commit: en.dev_commit, sha256: en.file_sha256 }
}

export function isOutstanding(item: ReviewItem): boolean {
  return !item.decision || item.decision.action === 'defer'
}

export function pendingItems(baseline?: BaselineJson | null): ReviewItem[] {
  return baseline?.review_state?.items.filter(isOutstanding) ?? []
}

// A later source PR may refresh a baseline. Retain the original evidence
// until a decision about this exact finding is committed.
export function lostFindings(previous: BaselineJson, current: BaselineJson): ReviewItem[] {
  const next = new Map(current.review_state?.items.map(item => [item.id, item]))
  return pendingItems(previous).filter(item => {
    const saved = next.get(item.id)
    return !saved || saved.section !== item.section || saved.verdict !== item.verdict ||
      saved.reason !== item.reason || saved.zh_section_sha256 !== item.zh_section_sha256 ||
      saved.observed_en.commit !== item.observed_en.commit || saved.observed_en.sha256 !== item.observed_en.sha256
  })
}

export function isMaterialVerdict(verdict: ReviewVerdict): boolean {
  return verdict === 'partial' || verdict === 'missing' || verdict === 'source-conflict'
}

export function needsDecision(item: ReviewItem): boolean {
  return !item.decision && isMaterialVerdict(item.verdict)
}

// A note alone cannot substantiate "fixed". Compare against the reviewed
// section, not the file hash, so edits elsewhere cannot clear the finding.
export function unsubstantiatedFixes(baseline: BaselineJson, source: string): ReviewItem[] {
  const fixed = baseline.review_state?.items.filter(i => i.decision?.action === 'fixed') ?? []
  if (!fixed.length) return []
  const parsed = parseStructuredDocument({ kind: 'zh', text: source })
  if ('errors' in parsed) return fixed
  return fixed.filter(item => {
    const sections = parsed.doc.sections.filter(s => s.anchor === item.section)
    return sections.length > 1 || (sections[0]?.sha256 ?? null) === item.zh_section_sha256
  })
}

export function validReviewState(raw: unknown, en: BaselineEnBaseline): boolean {
  const parsed = stateSchema.safeParse(raw)
  if (!parsed.success) return false
  const { last_synced_en: synced, items } = parsed.data
  const current = synced.commit === en.dev_commit && synced.sha256 === en.file_sha256
  return current === !items.some(isOutstanding)
}

// en_baseline must remain the exact latest published input to the three-way
// diff. Only the absence of outstanding decisions lets sync catch up to it.
// Earlier decisions stay in Git history once a newer draft replaces them.
export function trackReviews(
  baseline: BaselineJson,
  previous: BaselineJson | undefined | null,
  todos: ReviewTodo[],
): void {
  if (!previous) return
  // Keep a regional exception until the next assessment of that section.
  // An unrelated update must not make local prose eligible for overwriting.
  const assessed = new Set(todos.filter(t => t.review).map(t => t.sectionAnchor ?? '__h1__'))
  const items = previous.review_state?.items.filter(item =>
    isOutstanding(item) || (item.decision?.action === 'keep-local' && !assessed.has(item.section)),
  ) ?? []
  const observed = enVersion(baseline.en_baseline)
  for (const todo of todos) {
    const review = todo.review
    if (!review || review.verdict === 'aligned') continue
    const section = todo.sectionAnchor ?? '__h1__'
    const id = sha256Hex(JSON.stringify([baseline.page_id, observed.sha256, section, todo.id])).slice(0, 12)
    todo.reviewId = id
    items.push({
      id, section, verdict: review.verdict, reason: review.reason, observed_en: observed,
      zh_section_sha256: baseline.sections.find(s => s.anchor === section)?.zh_sha256 ?? null,
    })
  }
  if (items.length) {
    baseline.review_state = {
      last_synced_en: items.some(isOutstanding)
        ? previous.review_state?.last_synced_en ?? enVersion(previous.en_baseline)
        : observed,
      items,
    }
  }
}
