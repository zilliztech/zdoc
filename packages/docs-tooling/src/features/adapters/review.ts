import { execFile } from 'node:child_process'
import { isDeepStrictEqual, promisify } from 'node:util'
import * as z from 'zod'
import { OutsidePilot, pilotPages, pinned, revision } from './pilot.ts'
import { compareRelease } from './release.ts'

const exec = promisify(execFile)
const repo = 'repos/zilliztech/zdoc'
const id = z.number().int().positive().max(Number.MAX_SAFE_INTEGER)
const sha = z.string().regex(pinned)
const user = z.object({ id, type: z.string() })
const request = z.object({
  number: id, state: z.literal('open'), draft: z.boolean(), user,
  base: z.object({ sha, ref: z.literal('master'), repo: z.object({ id: z.literal(660446555) }) }),
  head: z.object({ sha }),
})
const review = z.object({
  id, user, commit_id: sha, pull_request_url: z.string(),
  state: z.enum(['APPROVED', 'CHANGES_REQUESTED', 'COMMENTED', 'DISMISSED']),
  submitted_at: z.string().datetime(),
})
const master = z.object({ name: z.literal('master'), protected: z.literal(true), commit: z.object({ sha }) })

type Read = (path: string) => Promise<unknown>
async function read(path: string) {
  try {
    const result = await exec('gh', ['api', '--hostname', 'github.com', '--method', 'GET', path],
      { timeout: 30_000, maxBuffer: 8 * 1024 * 1024 })
    return JSON.parse(result.stdout) as unknown
  } catch {
    throw new Error('Cannot read GitHub PR metadata')
  }
}

async function snapshot(pr: number, get: Read) {
  const path = repo + '/pulls/' + pr
  const reviews: z.infer<typeof review>[] = []
  const seen = new Set<number>()
  for (let page = 1; ; page++) {
    if (page > 20) throw new Error('Incomplete review history')
    const rows = z.array(review).max(100).parse(await get(path + '/reviews?per_page=100&page=' + page))
    for (const row of rows) {
      if (seen.has(row.id) || row.pull_request_url !== 'https://api.github.com/' + path ||
          (reviews.length && Date.parse(row.submitted_at) < Date.parse(reviews.at(-1)!.submitted_at))) {
        throw new Error('Unbound or inconsistent PR reviews')
      }
      reviews.push(row)
      seen.add(row.id)
    }
    if (rows.length < 100) break
  }
  const pull = request.parse(await get(path))
  const branch = master.parse(await get(repo + '/branches/master'))
  if (pull.number !== pr || pull.base.sha !== branch.commit.sha) throw new Error('PR base changed')
  return { pull, reviews }
}

// The IDs come from the trusted operator's environment. Neither a proposal nor
// an association such as MEMBER or CODEOWNER can name a documentation lead.
export async function reviewRelease(root: string, pr: number, configured: string | undefined, get: Read = read) {
  id.parse(pr)
  if (!configured || !/^[1-9]\d*(?:,[1-9]\d*)*$/.test(configured)) throw new Error('Missing trusted documentation leads')
  const leads = new Set(configured.split(',').map(text => id.parse(Number(text))))
  const before = await snapshot(pr, get)
  const { pull, reviews } = before
  const diff = compareRelease(root, pull.base.sha, pull.head.sha)
  const reasons: string[] = []
  if (pull.draft) reasons.push('draft')
  if (!diff.stageOnly) reasons.push('manual-change-review')
  else {
    try {
      pilotPages(root, pull.head.sha, revision(root, pull.head.sha).catalog, diff.changes[0].id)
    } catch (error) {
      if (!(error instanceof OutsidePilot)) throw error
      reasons.push('outside-feature-pilot')
    }
  }
  const decisions = new Map<number, z.infer<typeof review>>()
  for (const row of reviews) {
    if (row.state !== 'COMMENTED') decisions.set(row.user.id, row)
  }
  const latest = [...decisions.values()]
  if (latest.some(row => row.state === 'CHANGES_REQUESTED')) reasons.push('changes-requested')
  const approvals = latest.filter(row => row.user.type === 'User' && leads.has(row.user.id) &&
    row.user.id !== pull.user.id && row.state === 'APPROVED' && row.commit_id === pull.head.sha)
  if (!approvals.length) reasons.push('lead-review-required')
  if (!isDeepStrictEqual(before, await snapshot(pr, get))) throw new Error('PR or reviews changed during verification')
  return { pr, ...diff, reviewIds: approvals.map(row => row.id), reasons,
    decision: reasons.length ? 'hold' : 'manual-confirmation-required' }
}
