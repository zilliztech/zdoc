import * as z from 'zod'
import { compareUtf8, isValidUnicode } from './canonical'
import { GitShaSchema, SubjectSchema, type Subject } from './envelope'
import type { LifecycleResult, LifecycleRetireReason } from './lifecycle'
import { immutable } from './types'

const label = z.string().min(1).max(256).refine(isValidUnicode).refine(value => !/[\x00-\x1f\x7f-\x9f]/.test(value))
const positive = z.number().int().positive().max(Number.MAX_SAFE_INTEGER)
const pageIdSchema = z.string().min(1).max(128).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)

export type RetirementReason = LifecycleRetireReason

export const RetirementPolicySchema = z.strictObject({
  repositoryId: positive,
  repositoryFullName: label.regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/),
  baseRef: z.literal('master'),
  writerActorId: positive,
  allowedHeadPrefixes: z.array(label).min(1).max(16),
})
export type RetirementPolicy = Required<z.infer<typeof RetirementPolicySchema>>

export const OpenUpstreamUpdatePullSchema = z.strictObject({
  number: positive,
  repositoryId: positive,
  baseRepositoryId: positive,
  headRepositoryId: positive,
  baseRef: label,
  headRef: label,
  head: GitShaSchema,
  state: z.enum(['open', 'closed', 'merged']),
  draft: z.boolean(),
  actorId: positive,
  unitKey: label,
  subjects: z.array(SubjectSchema).max(64),
})
export type OpenUpstreamUpdatePull = Required<z.infer<typeof OpenUpstreamUpdatePullSchema>>

export interface RetiredPageState {
  readonly pageId: string
  readonly lifecycle: LifecycleResult
}

export interface RetiredPullPageSummary {
  readonly pageId: string
  readonly reason: RetirementReason
  readonly recordId?: string
}

export interface RetiredPullClosePlan {
  readonly prNumber: number
  readonly headRef: string
  readonly head: string
  readonly unitKey: string
  readonly pages: readonly RetiredPullPageSummary[]
  readonly commentBody: string
}

export interface RetiredPullCloseDecision {
  readonly close: readonly RetiredPullClosePlan[]
  readonly skipped: readonly { readonly prNumber: number; readonly reason: string }[]
}

export function renderRetirementCloseComment(input: {
  readonly unitKey: string
  readonly head: string
  readonly pages: readonly RetiredPullPageSummary[]
}): string {
  const details = [...input.pages]
    .sort((a, b) => compareUtf8(a.pageId, b.pageId))
    .map(page => {
      if (page.reason === 'retire-in-next') {
        const record = page.recordId ? ` (record \`${page.recordId}\`)` : ''
        return `- \`${page.pageId}\`: marked \`RETIRE-IN-NEXT\` in the Feishu table${record}.`
      }
      return `- \`${page.pageId}\`: Feishu table record was deleted (confirmed by complete snapshot census).`
    })
  return [
    'Closing this automated upstream-update PR because every page in this update unit has been retired and is no longer checked for upstream updates:',
    '',
    ...details,
    '',
    `Unit: \`${input.unitKey}\` · Head: \`${input.head}\``,
  ].join('\n')
}

/** Pure fail-closed planner for closing open upstream-update PRs whose pages are proven retired. */
export function planRetiredPullClosures(input: {
  readonly policy: RetirementPolicy
  readonly pages: readonly RetiredPageState[]
  readonly pulls: readonly OpenUpstreamUpdatePull[]
}): RetiredPullCloseDecision {
  const policy = RetirementPolicySchema.parse(input.policy) as RetirementPolicy
  const pageMap = new Map<string, LifecycleResult>()
  for (const entry of input.pages) {
    const id = pageIdSchema.parse(entry.pageId)
    if (pageMap.has(id)) throw new Error(`DUPLICATE_RETIREMENT_PAGE: ${id}`)
    pageMap.set(id, entry.lifecycle)
  }

  const seenPulls = new Set<number>()
  const sortedPulls = [...input.pulls]
    .map(pr => OpenUpstreamUpdatePullSchema.parse(pr) as OpenUpstreamUpdatePull)
    .sort((a, b) => a.number - b.number)
  for (const pr of sortedPulls) {
    if (seenPulls.has(pr.number)) throw new Error(`DUPLICATE_PULL_NUMBER: ${pr.number}`)
    seenPulls.add(pr.number)
  }

  const close: RetiredPullClosePlan[] = []
  const skipped: { prNumber: number; reason: string }[] = []

  for (const pr of sortedPulls) {
    if (pr.state !== 'open') {
      skipped.push({ prNumber: pr.number, reason: 'PR_NOT_OPEN' })
      continue
    }
    if (
      pr.repositoryId !== policy.repositoryId ||
      pr.baseRepositoryId !== policy.repositoryId ||
      pr.headRepositoryId !== policy.repositoryId
    ) {
      skipped.push({ prNumber: pr.number, reason: 'PR_FOREIGN_OR_FORK_REPOSITORY' })
      continue
    }
    if (pr.baseRef !== policy.baseRef) {
      skipped.push({ prNumber: pr.number, reason: 'PR_BASE_REF_MISMATCH' })
      continue
    }
    if (!policy.allowedHeadPrefixes.some(prefix => pr.headRef.startsWith(prefix))) {
      skipped.push({ prNumber: pr.number, reason: 'PR_HEAD_PREFIX_OUT_OF_SCOPE' })
      continue
    }
    if (pr.actorId !== policy.writerActorId) {
      skipped.push({ prNumber: pr.number, reason: 'PR_ACTOR_NOT_WRITER' })
      continue
    }
    if (!pr.subjects.length || pr.subjects.some(subject => subject.kind !== 'guides-page')) {
      skipped.push({ prNumber: pr.number, reason: 'PR_SUBJECTS_OUT_OF_SCOPE' })
      continue
    }

    const retiredPages: RetiredPullPageSummary[] = []
    let activeCount = 0
    let holdReason: string | null = null

    for (const subject of pr.subjects) {
      const pageId = (subject as Extract<Subject, { kind: 'guides-page' }>).pageId
      const lifecycle = pageMap.get(pageId)
      if (!lifecycle) {
        holdReason = 'LIFECYCLE_UNOBSERVED'
        break
      }
      if (lifecycle.state === 'unknown') {
        holdReason = 'LIFECYCLE_UNKNOWN'
        break
      }
      if (lifecycle.state === 'active') {
        activeCount++
        continue
      }
      if (
        lifecycle.reasons.length > 0 ||
        (lifecycle.retireReason !== 'retire-in-next' && lifecycle.retireReason !== 'record-deleted')
      ) {
        holdReason = 'RETIREMENT_REASON_UNPROVEN'
        break
      }
      retiredPages.push({
        pageId,
        reason: lifecycle.retireReason,
        ...(lifecycle.recordId ? { recordId: lifecycle.recordId } : {}),
      })
    }

    if (holdReason) {
      skipped.push({ prNumber: pr.number, reason: holdReason })
      continue
    }
    if (retiredPages.length === 0) {
      skipped.push({ prNumber: pr.number, reason: 'PAGES_ACTIVE' })
      continue
    }
    if (activeCount > 0) {
      skipped.push({ prNumber: pr.number, reason: 'PARTIAL_UNIT_RETIREMENT_HOLD' })
      continue
    }

    const orderedPages = retiredPages.sort((a, b) => compareUtf8(a.pageId, b.pageId))
    close.push({
      prNumber: pr.number,
      headRef: pr.headRef,
      head: pr.head,
      unitKey: pr.unitKey,
      pages: orderedPages,
      commentBody: renderRetirementCloseComment({ unitKey: pr.unitKey, head: pr.head, pages: orderedPages }),
    })
  }

  return immutable({ close, skipped })
}
