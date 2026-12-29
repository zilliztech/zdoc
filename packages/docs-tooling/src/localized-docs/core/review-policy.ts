import * as z from 'zod'
import type { ReviewVerdict } from './semantic-review.ts'

// Persist the evidence type, never an editable "can merge" flag. Both the
// generated description and the head check derive the action from this table.
export const checkSchema = z.strictObject({
  rule: z.enum([
    'role-scope', 'privilege-example', 'index-target', 'precision', 'release-status', 'limit', 'capacity',
    'button-effect', 'discount', 'placeholder', 'cluster-options', 'backup-scope', 'product-scope', 'python-syntax',
    'console-button', 'python-fragment', 'prose-loss', 'search-parameters',
  ]),
  scope: z.enum(['changed', 'related', 'historical']),
  python_sha256: z.string().regex(/^[a-f0-9]{64}$/).optional(),
}).refine(check => (check.rule === 'search-parameters') === !!check.python_sha256)
export type ContentCheck = z.infer<typeof checkSchema>
export type ReviewPriority = 'fix' | 'confirm' | 'notice' | 'aligned'
export interface Assessment {
  verdict: ReviewVerdict
  origin?: 'rule' | 'model' | 'fallback'
  check?: ContentCheck
}

export const priorityLabel = {
  fix: '必须修正', confirm: '必须确认', notice: '仅提醒', aligned: '初判已同步',
} as const

// Adding a detector requires an explicit decision for both affected and
// unrelated sections. A rule's name is never used as a severity heuristic.
type Action = Exclude<ReviewPriority, 'aligned'>
const critical = { affected: 'fix', historical: 'fix' } as const
const correction = { affected: 'fix', historical: 'notice' } as const
const verify = { affected: 'confirm', historical: 'notice' } as const
const reminder = { affected: 'notice', historical: 'notice' } as const
const policy: Record<ContentCheck['rule'], { affected: Action; historical: Action }> = {
  'role-scope': critical, 'privilege-example': critical, 'index-target': critical,
  precision: verify, 'release-status': verify, limit: verify, capacity: verify,
  'button-effect': correction, discount: correction, placeholder: correction, 'cluster-options': correction,
  'backup-scope': correction, 'product-scope': correction, 'python-syntax': correction,
  'prose-loss': verify, 'search-parameters': verify, 'console-button': reminder, 'python-fragment': reminder,
}

export function reviewPriority(review?: Assessment): ReviewPriority {
  if (!review) return 'notice'
  if (review.verdict === 'aligned') return 'aligned'
  if (review.origin === 'model' || review.origin === 'fallback') return 'notice'
  if (review.verdict === 'source-conflict') return 'confirm'
  const check = review.check
  if (review.verdict !== 'partial' && review.verdict !== 'missing' && check?.rule !== 'prose-loss') return 'notice'
  // Older baselines did not distinguish model and rule evidence.
  if (!check) return 'confirm'
  return policy[check.rule][check.scope === 'historical' ? 'historical' : 'affected']
}

export function allowedActions(item: Assessment): readonly string[] {
  const priority = reviewPriority(item)
  if (priority === 'fix') return ['fixed']
  if (priority === 'confirm') {
    return item.verdict === 'source-conflict' ? ['verified'] : ['verified', 'keep-local', 'fixed']
  }
  return ['verified', 'keep-local', 'fixed', 'defer']
}
