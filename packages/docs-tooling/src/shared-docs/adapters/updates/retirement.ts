import * as z from 'zod'
import { parseStrictJson } from '../../core/updates/canonical'
import { GitShaSchema } from '../../core/updates/envelope'
import {
  RepositoryFullNameSchema,
  retirementCommentMarker,
  RetirementPolicySchema,
  type RetiredPullClosePlan,
  type RetiredPullPageSummary,
  type RetirementPolicy,
} from '../../core/updates/retirement'
import { immutable } from '../../core/updates/types'

const MAX_RESPONSE_BYTES = 2 * 1024 * 1024
const positive = z.number().int().positive().max(Number.MAX_SAFE_INTEGER)

const LivePullSnapshotSchema = z.object({
  number: positive,
  state: z.enum(['open', 'closed']),
  merged: z.boolean(),
  draft: z.boolean(),
  base: z.object({
    ref: z.string().min(1).max(256),
    repo: z.object({ id: positive }),
  }),
  head: z.object({
    ref: z.string().min(1).max(256),
    sha: GitShaSchema,
    repo: z.object({ id: positive }),
  }),
  user: z.object({ id: positive }),
})

const PullCommentSchema = z.object({
  id: positive,
  body: z.string().max(262144),
  user: z.object({ id: positive }).nullable().optional(),
})

const CommentCreatedSchema = z.object({
  id: positive,
})

export interface LivePullSnapshot {
  readonly number: number
  readonly state: 'open' | 'closed'
  readonly merged: boolean
  readonly draft: boolean
  readonly base: { readonly ref: string; readonly repo: { readonly id: number } }
  readonly head: { readonly ref: string; readonly sha: string; readonly repo: { readonly id: number } }
  readonly user: { readonly id: number }
}

export interface PullCommentSnapshot {
  readonly id: number
  readonly body: string
  readonly user?: { readonly id: number } | null
}

export interface RetiredPullCloseApi {
  getPull(prNumber: number): Promise<LivePullSnapshot>
  listComments?(prNumber: number): Promise<readonly PullCommentSnapshot[]>
  commentPull(prNumber: number, body: string): Promise<{ readonly id: number }>
  closePull(prNumber: number): Promise<LivePullSnapshot>
  deleteBranch?(headRef: string): Promise<void>
}

export interface ClosedRetiredPull {
  readonly prNumber: number
  readonly headRef: string
  readonly head: string
  readonly commentId: number
  readonly commentReused?: boolean
  readonly branchDeleted?: boolean
  readonly pages: readonly RetiredPullPageSummary[]
}

export interface RetiredPullCloseOutcome {
  readonly closed: readonly ClosedRetiredPull[]
  readonly skipped: readonly { readonly prNumber: number; readonly reason: string }[]
  readonly held: readonly { readonly prNumber: number; readonly reason: string }[]
}

const CLOSED_ERROR_CODE = /^(?:ENDPOINT_INVALID|CREDENTIAL_UNAVAILABLE|INVALID_PR_NUMBER|INVALID_HEAD_REF|INVALID_RETIREMENT_COMMENT|RESPONSE_LIMIT|RETIREMENT_API_HTTP_[1-5][0-9]{2}|RETIREMENT_TRANSPORT_ERROR|RETIREMENT_INVALID_JSON|RETIREMENT_COMMENTS_PAGINATED)$/
const OWNED_HEAD_REF_PATTERN = /^shared-update\/[0-9a-f]{64}$/

function assertPositiveInt(value: number, code: string): number {
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error(code)
  return value
}

function assertOwnedHeadRef(headRef: string): string {
  if (typeof headRef !== 'string' || !OWNED_HEAD_REF_PATTERN.test(headRef)) {
    throw new Error('INVALID_HEAD_REF')
  }
  return headRef
}

async function readBoundedBytes(response: Response, limit: number): Promise<Uint8Array> {
  if (!response.body) {
    return new Uint8Array(0)
  }
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value) continue
      total += value.byteLength
      if (total > limit) {
        await reader.cancel().catch(() => {})
        throw new Error('RESPONSE_LIMIT')
      }
      chunks.push(value)
    }
  } catch (error) {
    if (error instanceof Error && error.message === 'RESPONSE_LIMIT') throw error
    await reader.cancel().catch(() => {})
    throw new Error('RETIREMENT_TRANSPORT_ERROR')
  } finally {
    reader.releaseLock()
  }
  return Buffer.concat(chunks, total)
}

/** Scoped GitHub REST client restricted to reading, commenting on, closing retired pull requests, and deleting their verified head ref in one repo. */
export function createRetiredPullCloseApi(options: {
  readonly repositoryFullName: string
  readonly token?: string
  readonly fetchImpl?: typeof fetch
}): RetiredPullCloseApi {
  if (!RepositoryFullNameSchema.safeParse(options.repositoryFullName).success) {
    throw new Error('ENDPOINT_INVALID')
  }
  const token = options.token ?? process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN
  const http = options.fetchImpl ?? fetch
  const prefix = `/repos/${options.repositoryFullName}`

  async function call<T>(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    suffix: string,
    expectedStatus: number | readonly number[],
    payload?: unknown,
    query = '',
    parseJson = true,
  ): Promise<{ value: T; headers: Headers; status: number }> {
    if (!token) throw new Error('CREDENTIAL_UNAVAILABLE')
    const url = new URL(prefix + suffix + query, 'https://api.github.com')
    if (url.origin !== 'https://api.github.com' || url.pathname !== prefix + suffix) {
      throw new Error('ENDPOINT_INVALID')
    }
    let response: Response
    try {
      response = await http(url, {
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
    } catch (error) {
      if (error instanceof Error && CLOSED_ERROR_CODE.test(error.message)) throw error
      throw new Error('RETIREMENT_TRANSPORT_ERROR')
    }
    const allowed = Array.isArray(expectedStatus) ? expectedStatus : [expectedStatus]
    if (!allowed.includes(response.status)) {
      await response.body?.cancel().catch(() => {})
      const status = Number.isSafeInteger(response.status) && response.status >= 100 && response.status <= 599
        ? response.status
        : 500
      throw new Error(`RETIREMENT_API_HTTP_${status}`)
    }
    if (!parseJson || response.status === 204) {
      await response.body?.cancel().catch(() => {})
      return { value: undefined as T, headers: response.headers, status: response.status }
    }
    const bytes = await readBoundedBytes(response, MAX_RESPONSE_BYTES)
    try {
      return { value: parseStrictJson(bytes) as T, headers: response.headers, status: response.status }
    } catch {
      throw new Error('RETIREMENT_INVALID_JSON')
    }
  }

  return {
    async getPull(prNumber) {
      const n = assertPositiveInt(prNumber, 'INVALID_PR_NUMBER')
      const { value } = await call<unknown>('GET', `/pulls/${n}`, 200)
      const parsed = LivePullSnapshotSchema.safeParse(value)
      if (!parsed.success) throw new Error('RETIREMENT_LIVE_PR_INVALID')
      return parsed.data
    },
    async listComments(prNumber) {
      const n = assertPositiveInt(prNumber, 'INVALID_PR_NUMBER')
      const { value, headers } = await call<unknown>('GET', `/issues/${n}/comments`, 200, undefined, '?per_page=100')
      if (/rel="next"/.test(headers.get('link') ?? '')) {
        throw new Error('RETIREMENT_COMMENTS_PAGINATED')
      }
      const parsed = z.array(PullCommentSchema).max(100).safeParse(value)
      if (!parsed.success) throw new Error('RETIREMENT_COMMENTS_INVALID')
      return parsed.data
    },
    async commentPull(prNumber, body) {
      const n = assertPositiveInt(prNumber, 'INVALID_PR_NUMBER')
      if (typeof body !== 'string' || !body.trim() || Buffer.byteLength(body, 'utf8') > 65536) {
        throw new Error('INVALID_RETIREMENT_COMMENT')
      }
      const { value } = await call<unknown>('POST', `/issues/${n}/comments`, 201, { body })
      const parsed = CommentCreatedSchema.safeParse(value)
      if (!parsed.success) throw new Error('RETIREMENT_COMMENT_FAILED')
      return parsed.data
    },
    async closePull(prNumber) {
      const n = assertPositiveInt(prNumber, 'INVALID_PR_NUMBER')
      const { value } = await call<unknown>('PATCH', `/pulls/${n}`, 200, { state: 'closed' })
      const parsed = LivePullSnapshotSchema.safeParse(value)
      if (!parsed.success) throw new Error('RETIREMENT_CLOSE_READBACK_MISMATCH')
      return parsed.data
    },
    async deleteBranch(headRef) {
      const ref = assertOwnedHeadRef(headRef)
      await call<void>('DELETE', `/git/refs/heads/${ref}`, [204, 404, 422], undefined, '', false)
    },
  }
}

/** Fail-closed executor: re-verifies every live PR invariant before commenting, closing, and deleting its owned head ref. */
export async function closeRetiredUpdatePulls(input: {
  readonly policy: RetirementPolicy
  readonly plans: readonly RetiredPullClosePlan[]
  readonly api: RetiredPullCloseApi
  readonly onBeforeMutation?: (kind: 'comment' | 'close' | 'delete-ref', prNumber: number) => void
}): Promise<RetiredPullCloseOutcome> {
  const policy = RetirementPolicySchema.parse(input.policy) as RetirementPolicy
  const seenPrNumbers = new Set<number>()
  for (const plan of input.plans) {
    assertPositiveInt(plan.prNumber, 'INVALID_PR_NUMBER')
    if (seenPrNumbers.has(plan.prNumber)) {
      throw new Error('DUPLICATE_PULL_NUMBER')
    }
    seenPrNumbers.add(plan.prNumber)
  }

  const closed: ClosedRetiredPull[] = []
  const skipped: { prNumber: number; reason: string }[] = []
  const held: { prNumber: number; reason: string }[] = []

  for (const plan of input.plans) {
    if (typeof plan.commentBody !== 'string' || !plan.commentBody.trim() || Buffer.byteLength(plan.commentBody, 'utf8') > 65536) {
      held.push({ prNumber: plan.prNumber, reason: 'INVALID_RETIREMENT_COMMENT' })
      continue
    }
    const rawLive = await input.api.getPull(plan.prNumber)
    const parsedLive = LivePullSnapshotSchema.safeParse(rawLive)
    if (!parsedLive.success) {
      held.push({ prNumber: plan.prNumber, reason: 'RETIREMENT_LIVE_PR_INVALID' })
      continue
    }
    const live = parsedLive.data
    if (live.number !== plan.prNumber) {
      held.push({ prNumber: plan.prNumber, reason: 'PR_IDENTITY_MISMATCH' })
      continue
    }
    if (live.state !== 'open' || live.merged) {
      skipped.push({ prNumber: plan.prNumber, reason: 'PR_ALREADY_CLOSED_OR_MERGED' })
      continue
    }
    if (
      live.base.repo.id !== policy.repositoryId ||
      live.head.repo.id !== policy.repositoryId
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
    if (live.user.id !== policy.writerActorId) {
      held.push({ prNumber: plan.prNumber, reason: 'PR_ACTOR_NOT_WRITER' })
      continue
    }

    let commentId: number | null = null
    let commentReused = false
    if (typeof input.api.listComments === 'function') {
      const rawComments = await input.api.listComments(plan.prNumber)
      const parsedComments = z.array(PullCommentSchema).max(100).safeParse(rawComments)
      if (!parsedComments.success) {
        held.push({ prNumber: plan.prNumber, reason: 'RETIREMENT_COMMENTS_INVALID' })
        continue
      }
      const marker = retirementCommentMarker(plan.unitKey, plan.head)
      const existing = parsedComments.data.find(
        comment =>
          comment.user?.id === policy.writerActorId &&
          (comment.body === plan.commentBody || comment.body.includes(marker)),
      )
      if (existing) {
        commentId = existing.id
        commentReused = true
      }
    }

    if (commentId === null) {
      input.onBeforeMutation?.('comment', plan.prNumber)
      const rawComment = await input.api.commentPull(plan.prNumber, plan.commentBody)
      const parsedComment = CommentCreatedSchema.safeParse(rawComment)
      if (!parsedComment.success) {
        throw new Error('RETIREMENT_COMMENT_FAILED')
      }
      commentId = parsedComment.data.id
    }

    input.onBeforeMutation?.('close', plan.prNumber)
    const rawAfterClose = await input.api.closePull(plan.prNumber)
    const parsedAfterClose = LivePullSnapshotSchema.safeParse(rawAfterClose)
    if (!parsedAfterClose.success) {
      throw new Error('RETIREMENT_CLOSE_READBACK_MISMATCH')
    }
    const afterClose = parsedAfterClose.data
    if (afterClose.merged) {
      throw new Error('RETIREMENT_CLOSE_CONCURRENT_MERGE')
    }
    if (
      afterClose.number !== plan.prNumber ||
      afterClose.state !== 'closed' ||
      afterClose.head.sha !== plan.head ||
      afterClose.head.ref !== plan.headRef ||
      afterClose.head.repo.id !== policy.repositoryId
    ) {
      throw new Error('RETIREMENT_CLOSE_READBACK_MISMATCH')
    }
    let branchDeleted = false
    if (
      typeof input.api.deleteBranch === 'function' &&
      policy.allowedHeadPrefixes.some(prefix => plan.headRef.startsWith(prefix)) &&
      OWNED_HEAD_REF_PATTERN.test(plan.headRef)
    ) {
      input.onBeforeMutation?.('delete-ref', plan.prNumber)
      await input.api.deleteBranch(plan.headRef)
      branchDeleted = true
    }
    closed.push({
      prNumber: plan.prNumber,
      headRef: plan.headRef,
      head: plan.head,
      commentId,
      ...(commentReused ? { commentReused: true } : {}),
      ...(branchDeleted ? { branchDeleted: true } : {}),
      pages: plan.pages,
    })
  }

  return immutable({ closed, skipped, held })
}
