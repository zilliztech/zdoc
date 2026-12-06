import {
  RetirementPolicySchema,
  type RetiredPullClosePlan,
  type RetiredPullPageSummary,
  type RetirementPolicy,
} from '../../core/updates/retirement'
import { immutable } from '../../core/updates/types'

export interface LivePullSnapshot {
  readonly number: number
  readonly state: 'open' | 'closed'
  readonly merged: boolean
  readonly draft: boolean
  readonly base: { readonly ref: string; readonly repo: { readonly id: number } }
  readonly head: { readonly ref: string; readonly sha: string; readonly repo: { readonly id: number } }
  readonly user: { readonly id: number }
}

export interface RetiredPullCloseApi {
  getPull(prNumber: number): Promise<LivePullSnapshot>
  commentPull(prNumber: number, body: string): Promise<{ readonly id: number }>
  closePull(prNumber: number): Promise<LivePullSnapshot>
}

export interface ClosedRetiredPull {
  readonly prNumber: number
  readonly headRef: string
  readonly head: string
  readonly commentId: number
  readonly pages: readonly RetiredPullPageSummary[]
}

export interface RetiredPullCloseOutcome {
  readonly closed: readonly ClosedRetiredPull[]
  readonly skipped: readonly { readonly prNumber: number; readonly reason: string }[]
  readonly held: readonly { readonly prNumber: number; readonly reason: string }[]
}

function assertPositiveInt(value: number, code: string): number {
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error(code)
  return value
}

/** Scoped GitHub REST client restricted to reading, commenting on, and closing pull requests in one repo. */
export function createRetiredPullCloseApi(options: {
  readonly repositoryFullName: string
  readonly token?: string
  readonly fetchImpl?: typeof fetch
}): RetiredPullCloseApi {
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(options.repositoryFullName)) {
    throw new Error('ENDPOINT_INVALID')
  }
  const token = options.token ?? process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN
  const http = options.fetchImpl ?? fetch
  const prefix = `/repos/${options.repositoryFullName}`

  async function call<T>(method: 'GET' | 'POST' | 'PATCH', suffix: string, expectedStatus: number, payload?: unknown): Promise<T> {
    if (!token) throw new Error('CREDENTIAL_UNAVAILABLE')
    const url = new URL(prefix + suffix, 'https://api.github.com')
    if (url.origin !== 'https://api.github.com' || url.pathname !== prefix + suffix) {
      throw new Error('ENDPOINT_INVALID')
    }
    const response = await http(url, {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'zdoc-shared-update-retirement',
        ...(payload === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
    })
    if (response.status !== expectedStatus) {
      throw new Error(`RETIREMENT_API_HTTP_${response.status}`)
    }
    const text = await response.text()
    if (Buffer.byteLength(text, 'utf8') > 2 * 1024 * 1024) {
      throw new Error('RESPONSE_LIMIT')
    }
    return JSON.parse(text) as T
  }

  return {
    getPull(prNumber) {
      const n = assertPositiveInt(prNumber, 'INVALID_PR_NUMBER')
      return call<LivePullSnapshot>('GET', `/pulls/${n}`, 200)
    },
    commentPull(prNumber, body) {
      const n = assertPositiveInt(prNumber, 'INVALID_PR_NUMBER')
      if (typeof body !== 'string' || !body.trim() || Buffer.byteLength(body, 'utf8') > 65536) {
        throw new Error('INVALID_RETIREMENT_COMMENT')
      }
      return call<{ readonly id: number }>('POST', `/issues/${n}/comments`, 201, { body })
    },
    closePull(prNumber) {
      const n = assertPositiveInt(prNumber, 'INVALID_PR_NUMBER')
      return call<LivePullSnapshot>('PATCH', `/pulls/${n}`, 200, { state: 'closed' })
    },
  }
}

/** Fail-closed executor: re-verifies every live PR invariant before commenting and closing. */
export async function closeRetiredUpdatePulls(input: {
  readonly policy: RetirementPolicy
  readonly plans: readonly RetiredPullClosePlan[]
  readonly api: RetiredPullCloseApi
}): Promise<RetiredPullCloseOutcome> {
  const policy = RetirementPolicySchema.parse(input.policy) as RetirementPolicy
  const closed: ClosedRetiredPull[] = []
  const skipped: { prNumber: number; reason: string }[] = []
  const held: { prNumber: number; reason: string }[] = []

  for (const plan of input.plans) {
    assertPositiveInt(plan.prNumber, 'INVALID_PR_NUMBER')
    if (!plan.commentBody.trim() || Buffer.byteLength(plan.commentBody, 'utf8') > 65536) {
      held.push({ prNumber: plan.prNumber, reason: 'INVALID_RETIREMENT_COMMENT' })
      continue
    }
    const live = await input.api.getPull(plan.prNumber)
    if (live.number !== plan.prNumber) {
      held.push({ prNumber: plan.prNumber, reason: 'PR_IDENTITY_MISMATCH' })
      continue
    }
    if (live.state !== 'open' || live.merged) {
      skipped.push({ prNumber: plan.prNumber, reason: 'PR_ALREADY_CLOSED_OR_MERGED' })
      continue
    }
    if (
      live.base?.repo?.id !== policy.repositoryId ||
      live.head?.repo?.id !== policy.repositoryId
    ) {
      held.push({ prNumber: plan.prNumber, reason: 'PR_FOREIGN_OR_FORK_REPOSITORY' })
      continue
    }
    if (live.base.ref !== policy.baseRef) {
      held.push({ prNumber: plan.prNumber, reason: 'PR_BASE_REF_MISMATCH' })
      continue
    }
    if (
      live.head.ref !== plan.headRef ||
      !policy.allowedHeadPrefixes.some(prefix => live.head.ref.startsWith(prefix))
    ) {
      held.push({ prNumber: plan.prNumber, reason: 'PR_HEAD_REF_CHANGED' })
      continue
    }
    if (live.head.sha !== plan.head) {
      held.push({ prNumber: plan.prNumber, reason: 'PR_HEAD_SHA_CHANGED' })
      continue
    }
    if (live.user?.id !== policy.writerActorId) {
      held.push({ prNumber: plan.prNumber, reason: 'PR_ACTOR_NOT_WRITER' })
      continue
    }

    const comment = await input.api.commentPull(plan.prNumber, plan.commentBody)
    assertPositiveInt(comment?.id, 'RETIREMENT_COMMENT_FAILED')
    const afterClose = await input.api.closePull(plan.prNumber)
    if (afterClose.number !== plan.prNumber || afterClose.state !== 'closed') {
      throw new Error('RETIREMENT_CLOSE_READBACK_MISMATCH')
    }
    closed.push({
      prNumber: plan.prNumber,
      headRef: plan.headRef,
      head: plan.head,
      commentId: comment.id,
      pages: plan.pages,
    })
  }

  return immutable({ closed, skipped, held })
}
