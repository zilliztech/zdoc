import { dirname, resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import * as z from 'zod'
import { openEnglishUatEvidence } from '../../../../../deploy/contracts/verify-image.mjs'
import { readCurrentUat, requireSuccessfulEnglishUat } from '../../../../../scripts/docs-workflow/shared-guides-promote/deployment.mjs'
import { openJenkinsUatEvidence, type JenkinsPreviewEnvironment } from '../../shared-docs/adapters/jenkins-promotion-evidence.ts'
import type { JenkinsUatDeployment } from '../../shared-docs/core/promotion.ts'
import { readPublication } from './github.ts'
import { pinned, type Stage } from './release.ts'

type Publication = Awaited<ReturnType<typeof readPublication>>
const digest = z.string().regex(/^sha256:[a-f0-9]{64}$/)
const build = z.string().regex(/^vdc-jenkins\/english-uat\/[1-9]\d*$/)
const buildNumber = z.string().regex(/^[1-9]\d{0,9}$/)
const record = z.object({ sourceSha: z.string().regex(pinned), finalDeployedDigest: digest, jenkinsBuildIdentity: build })
const check = z.strictObject({
  page: z.string().min(1), manual: z.enum(['guides', 'guides-byoc']), view: z.enum(['next', 'current']),
  expected: z.number().int().nonnegative(), observed: z.number().int().nonnegative(),
})
const observations = z.strictObject({
  feature: z.string().min(1), stage: z.enum(['next', 'current']), sourceSha: z.string().regex(pinned),
  buildNumber, builtDigest: digest, deployedDigest: digest, checks: z.array(check).min(1),
})
type Deployment = { record: unknown; github?: { deploymentId: number; statusId: number; botId: number } }
  | { jenkins: JenkinsUatDeployment }
const observed = z.object({ sourceSha: z.string().regex(pinned), finalDeployedDigest: digest, buildNumber })
type ReadDeployment = () => Promise<Deployment>

// This is a read-only scheduling decision. A real queue must claim the key
// atomically and retain it across retries before any external operation.
export function planUat({ candidate, tips }: Pick<Publication, 'candidate' | 'tips'>, claimed: ReadonlySet<string>) {
  const key = candidate.site + ':' + candidate.sourceSha
  const reasons: string[] = []
  if (candidate.master !== tips.master) reasons.push('master-moved')
  if (candidate.sourceSha !== tips.dev) reasons.push('dev-moved')
  if (claimed.has(key)) reasons.push('duplicate')
  return { key, reasons, decision: reasons.length ? 'hold' : 'would-request-english-uat' }
}

const claim = z.string().regex(/^(en|zh-CN):(?!0{40}$)[0-9a-f]{40}$/)

// The scheduler supplies a durable snapshot. This rehearsal never writes it.
export async function inspectEvent(publication: Publication, input: unknown) {
  const claims = z.array(claim).parse(input)
  if (claims.length !== new Set(claims).size) throw new Error('Duplicate UAT claim in snapshot')
  const plan = planUat(publication, new Set(claims))
  await publication.recheck()
  return { candidate: publication.candidate, ...plan }
}

// Operator observations can contradict an authenticated deployment. They
// cannot establish one, approve a PR, or authorize any deployment.
function checkViews(candidate: Publication['candidate'], deployed: z.infer<typeof observed>, input: unknown) {
  const data = observations.parse(input)
  if (data.feature !== candidate.id || data.stage !== candidate.stage || data.sourceSha !== deployed.sourceSha ||
      data.buildNumber !== deployed.buildNumber || data.builtDigest !== deployed.finalDeployedDigest ||
      data.deployedDigest !== deployed.finalDeployedDigest) return 'observation-mismatch'
  const required = new Map(candidate.targets.flatMap(({ page, manual, applies }) =>
    ['next', 'current'].map(view =>
      [[page, manual, view].join('/'), applies && (view === 'next' || candidate.stage === 'current')] as const)))
  if (required.size !== candidate.targets.length * 2) return 'duplicate-target'
  for (const item of data.checks) {
    if (item.expected !== item.observed) return 'page-check-failed'
    const key = [item.page, item.manual, item.view].join('/')
    if (!required.has(key)) return 'unexpected-page-check'
    if (required.get(key) !== (item.expected > 0)) return 'unexpected-visibility'
    required.delete(key)
  }
  return required.size ? 'missing-page-check' : null
}

export async function inspectUat(publication: Publication, read: ReadDeployment | undefined, views?: unknown) {
  const { candidate } = publication
  const { key, reasons } = planUat(publication, new Set())
  let deployment: z.infer<typeof observed> | undefined
  if (!read) reasons.push('no-trusted-uat-evidence')
  if (!reasons.length && read) {
    const first = await read()
    if ('jenkins' in first) {
      // The existing Jenkins reader checks job, stage, artifact and both image digests.
      deployment = observed.parse({ ...first.jenkins, buildNumber: first.jenkins.number })
    } else {
      requireSuccessfulEnglishUat(first.record)
      const trusted = record.parse(first.record)
      deployment = observed.parse({ ...trusted, buildNumber: trusted.jenkinsBuildIdentity.split('/').at(-1) })
    }
    if (deployment.sourceSha !== candidate.sourceSha) reasons.push('uat-version-mismatch')
    // A pinned successful build can be older than the latest deployment.
    if ('jenkins' in first || !first.github) reasons.push('confirm-current-build-in-jenkins')
    if (views === undefined) reasons.push('page-checks-required')
    else {
      const issue = checkViews(candidate, deployment, views)
      if (issue) reasons.push(issue)
    }
    if (!isDeepStrictEqual(first, await read())) reasons.push('deployment-changed')
  }
  await publication.recheck()
  return { candidate, key, deployment, reasons, decision: reasons.length ? 'hold' : 'manual-confirmation-required' }
}

export async function checkRelease(root: string, run: number, id: string, stage: Stage,
  options: { build?: string; jenkinsBuild?: string; jenkins: JenkinsPreviewEnvironment; botId?: string;
    views?: unknown; viewsPath?: string }) {
  const publication = await readPublication(root, run, id, stage)
  let read: ReadDeployment | undefined
  const bot = options.botId
  if (options.jenkinsBuild) {
    const trusted = openJenkinsUatEvidence(options.jenkinsBuild, options.jenkins)
    read = async () => ({ jenkins: await trusted() })
  } else if (options.build) {
    const directories = options.viewsPath ? [root, dirname(resolve(options.viewsPath))] : [root]
    const trusted = await openEnglishUatEvidence(build.parse(options.build), directories, {
      VDC_JENKINS_EVIDENCE_ROOT: process.env.VDC_JENKINS_EVIDENCE_ROOT,
      VDC_JENKINS_EVIDENCE_PROTECTION: process.env.VDC_JENKINS_EVIDENCE_PROTECTION,
    })
    read = async () => ({ record: await trusted() })
  } else if (bot) {
    read = () => readCurrentUat(bot)
  }
  return inspectUat(publication, read, options.views)
}
