import * as z from 'zod'
import { pythonIssues, sectionProse, stillFails, type PythonSyntaxCheck } from './content-rules.ts'
import { parseStructuredDocument } from './sections.ts'
import type { ReviewTodo } from './diff.ts'
import { allowedActions, checkSchema, reviewPriority } from './review-policy.ts'
import { verdictSchema } from './semantic-review.ts'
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
  origin: z.enum(['rule', 'model', 'fallback']).optional(),
  check: checkSchema.optional(),
  observed_en: version,
  zh_section_sha256: hash.nullable(),
  // A route, never an assertion that someone has already approved.
  confirm_via: z.literal('github-review').optional(),
  decision: decisionSchema.optional(),
}).refine(item => !item.check || item.origin === 'rule')
  .refine(item => !item.confirm_via || (item.origin === 'rule' && reviewPriority(item) === 'confirm'))

const stateSchema = z.strictObject({
  last_synced_en: version.nullable(),
  items: z.array(itemSchema).min(1),
}).refine(state => new Set(state.items.map(item => item.id)).size === state.items.length)

export type ReviewState = z.infer<typeof stateSchema>
export type ReviewItem = z.infer<typeof itemSchema>

export function enVersion(en: BaselineEnBaseline) {
  return { commit: en.dev_commit, sha256: en.file_sha256 }
}

export function isOutstanding(item: ReviewItem): boolean {
  return !item.decision || item.decision.action === 'defer' || !allowedActions(item).includes(item.decision.action)
}

export function pendingItems(baseline?: BaselineJson | null): ReviewItem[] {
  return baseline?.review_state?.items.filter(isOutstanding) ?? []
}

// A later source PR may refresh a baseline. Retain the original evidence
// until a decision about this exact finding is committed.
export function sameFinding(item: ReviewItem, saved?: ReviewItem): boolean {
  return !!saved && saved.id === item.id && saved.section === item.section && saved.verdict === item.verdict &&
    saved.confirm_via === item.confirm_via && saved.origin === item.origin && saved.check?.rule === item.check?.rule && saved.check?.scope === item.check?.scope &&
    saved.check?.python_sha256 === item.check?.python_sha256 &&
    saved.reason === item.reason && saved.zh_section_sha256 === item.zh_section_sha256 &&
    saved.observed_en.commit === item.observed_en.commit && saved.observed_en.sha256 === item.observed_en.sha256
}

export function needsDecision(item: ReviewItem): boolean {
  return isOutstanding(item) && reviewPriority(item) !== 'notice'
}

export function viaGitHub(item: ReviewItem): boolean {
  return item.confirm_via === 'github-review' && !item.decision && reviewPriority(item) === 'confirm'
}

// Only project an authenticated head or an already admitted master snapshot.
// Never persist a synthetic reviewer, or push changes to the approved branch.
export function withConfirmedItems(baseline: BaselineJson, ids: Set<string>): BaselineJson {
  const state = baseline.review_state
  if (!state || !ids.size) return baseline
  const items = state.items.map(item => ids.has(item.id) && viaGitHub(item)
    ? { ...item, decision: { action: 'verified' as const, note: '已通过 GitHub PR 审批确认。' } }
    : item)
  return { ...baseline, review_state: {
    items, last_synced_en: items.some(isOutstanding) ? state.last_synced_en : enVersion(baseline.en_baseline),
  } }
}

export function reviewCounts(items: ReviewItem[]) {
  const pending = items.filter(isOutstanding)
  const fixes = pending.filter(item => reviewPriority(item) === 'fix').length
  const confirmations = pending.filter(item => reviewPriority(item) === 'confirm').length
  return { fixes, confirmations, required: fixes + confirmations, pending: pending.length, resolved: items.length - pending.length }
}

// A note alone cannot substantiate "fixed". Compare against the reviewed
// section, not the file hash, so edits elsewhere cannot clear the finding.
export function unsubstantiatedFixes(baseline: BaselineJson, source: string, checkPythonSyntax?: PythonSyntaxCheck): ReviewItem[] {
  const fixed = baseline.review_state?.items.filter(i => i.decision?.action === 'fixed') ?? []
  if (!fixed.length) return []
  const parsed = parseStructuredDocument({ kind: 'zh', text: source })
  if ('errors' in parsed) return fixed
  const prose = sectionProse(parsed.doc)
  const python = fixed.some(item => item.check?.rule === 'python-syntax') && pythonIssues(parsed.doc, checkPythonSyntax)
  return fixed.filter(item => {
    let sections = parsed.doc.sections.filter(s => s.anchor === item.section)
    let original = item.zh_section_sha256
    if (!sections.length || !baseline.sections.some(s => s.anchor === item.section)) {
      // Keep the English identity for change detection. For a confirmed legacy
      // pair, recheck the exact Chinese heading even after a manual correction.
      const compact = item.section.replaceAll('-', '')
      const peers = baseline.sections.filter(s => s.anchor.replaceAll('-', '') === compact)
      const local = parsed.doc.sections.filter(s => s.anchor.replaceAll('-', '') === compact)
      if (compact && peers.length === 1 && peers[0].anchor !== item.section) {
        if (local.length !== 1 || peers[0].anchor !== local[0].anchor) return true
        // A pre-fix advisory stored a null fingerprint and the empty EN hash.
        // It can use the saved Chinese fingerprint only for the original typo.
        if (original === null && item.origin === 'fallback' && item.verdict === 'uncertain' &&
            peers[0].en_sha256 === sha256Hex('')) original = peers[0].zh_sha256
        if (!original || original !== peers[0].zh_sha256) return true
        sections = local
      }
    }
    if (sections.length > 1 || (sections[0]?.sha256 ?? null) === original) return true
    // A reviewer may intentionally remove the whole section after checking
    // its contents. The section fingerprint above still rejects no-op fixes.
    if (!item.check || item.check.rule === 'prose-loss') return false
    if (item.check.rule === 'python-syntax' && python && python.has(item.section)) return true
    return !sections.length || stillFails(item.check, sections[0], prose(sections[0]))
  })
}

export function validReviewState(raw: unknown, en: BaselineEnBaseline): boolean {
  const parsed = stateSchema.safeParse(raw)
  if (!parsed.success) return false
  const { last_synced_en: synced, items } = parsed.data
  const current = synced?.commit === en.dev_commit && synced.sha256 === en.file_sha256
  return current === !items.some(isOutstanding)
}

// en_baseline must remain the exact latest published input to the three-way
// diff. Only the absence of outstanding decisions lets sync catch up to it.
// Earlier decisions stay in Git history once a newer draft replaces them.
export function trackReviews(
  baseline: BaselineJson,
  previous: BaselineJson | undefined | null,
  todos: ReviewTodo[],
  aliases: ReadonlyMap<string, string> = new Map(),
): void {
  // Keep a regional exception until the next assessment of that section.
  // An unrelated update must not make local prose eligible for overwriting.
  const assessed = new Set(todos.filter(t => t.review && t.review.check?.scope !== 'historical')
    .map(t => t.sectionAnchor ?? '__h1__'))
  const items = previous?.review_state?.items.filter(item =>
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
      ...(review.origin === 'rule' && reviewPriority(review) === 'confirm' && { confirm_via: 'github-review' as const }),
      origin: review.origin, ...(review.check && { check: review.check }),
      zh_section_sha256: baseline.sections.find(s => s.anchor === (aliases.get(section) ?? section))?.zh_sha256 ?? null,
    })
  }
  if (items.length) {
    baseline.review_state = {
      last_synced_en: items.some(isOutstanding)
        ? (previous?.review_state ? previous.review_state.last_synced_en : previous ? enVersion(previous.en_baseline) : null)
        : observed,
      items,
    }
  }
}
