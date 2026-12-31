import { closeSync, constants, fstatSync, openSync, readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import * as z from 'zod'
import type { JenkinsPreviewEnvironment } from '../shared-docs/adapters/jenkins-promotion-evidence.ts'
import { resetGitEnvironment } from '../shared-docs/adapters/updates/git.ts'
import { parseStrictJson } from '../shared-docs/core/updates/canonical.ts'
import { auditRelease } from './adapters/audit.ts'
import { pinned } from './adapters/pilot.ts'
import { compareRelease, planRelease } from './adapters/release.ts'
import { reviewRelease } from './adapters/review.ts'
import { readPublication } from './adapters/github.ts'
import { checkRelease, inspectEvent } from './adapters/uat.ts'
import { FEATURE_ID } from './schema.ts'

const sha = z.string().regex(pinned)
const number = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.number().int().positive().max(Number.MAX_SAFE_INTEGER))
const feature = z.string().regex(FEATURE_ID)
const stage = z.enum(['next', 'current'])
const plan = z.strictObject({ base: sha, feature, to: stage, patch: z.literal(true).optional() })
const compare = z.strictObject({ base: sha, head: sha })
const audit = compare.extend({ 'inventory-only': z.literal(true).optional() })
const review = z.strictObject({ pr: number })
const event = z.strictObject({ run: number, feature, stage, claims: z.string().min(1) })
const uat = z.strictObject({
  run: number, feature, stage, views: z.string().min(1).optional(),
  'release-sha': sha.optional(),
  'jenkins-build': z.string().regex(/^[1-9]\d{0,9}$/).optional(), 'uat-build': z.string().min(1).optional(),
}).refine(row => !row['jenkins-build'] || !row['uat-build'], 'Select one deployment evidence source')
  .refine(row => !row['release-sha'] || !!row['jenkins-build'], '--release-sha requires --jenkins-build')

function readInput(path: string) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat = fstatSync(fd)
    if (!stat.isFile() || stat.size > 256 * 1024) throw new Error('Invalid feature-release input file')
    return parseStrictJson(readFileSync(fd))
  } finally {
    closeSync(fd)
  }
}

function options(args: string[]) {
  const names = ['base', 'head', 'feature', 'to', 'pr', 'run', 'stage', 'claims', 'views', 'jenkins-build', 'uat-build', 'release-sha']
  const flags = Object.fromEntries(names.map(name => [name, { type: 'string' as const }]))
  const { values, tokens } = parseArgs({ args, options: {
    ...flags, patch: { type: 'boolean' }, 'inventory-only': { type: 'boolean' },
  }, tokens: true })
  const provided = tokens.filter(token => token.kind === 'option')
  if (new Set(provided.map(token => token.name)).size !== provided.length) throw new Error('Duplicate feature-release option')
  return values
}

export async function runFeatureRelease(root: string, argv: string[], jenkins: JenkinsPreviewEnvironment) {
  resetGitEnvironment()
  const [action, ...args] = argv
  const flags = options(args)
  const emit = (data: unknown) => process.stdout.write(JSON.stringify(data, null, 2) + '\n')
  try {
    if (action === 'audit') {
      const options = audit.parse(flags)
      emit(auditRelease(root, options.base, options.head, options['inventory-only']))
      return 0
    }
    if (action === 'plan') {
      const { base, feature, to, patch } = plan.parse(flags)
      const change = planRelease(root, base, feature, to)
      if (patch) process.stdout.write(change.patch)
      else emit(change)
      return 0
    }
    if (action === 'compare') {
      const { base, head } = compare.parse(flags)
      emit(compareRelease(root, base, head))
      return 0
    }
    if (action === 'review') {
      const { pr } = review.parse(flags)
      const result = await reviewRelease(root, pr, process.env.ZDOC_FEATURE_LEAD_IDS)
      emit(result)
      return result.decision === 'hold' ? 2 : 0
    }
    if (action === 'event') {
      const { run, feature, stage, claims } = event.parse(flags)
      const input = readInput(claims)
      const result = await inspectEvent(await readPublication(root, run, feature, stage), input)
      emit(result)
      return result.decision === 'hold' ? 2 : 0
    }
    if (action === 'uat') {
      const request = uat.parse(flags)
      const publication = await readPublication(root, request.run, request.feature, request.stage)
      const result = await checkRelease(root, publication, {
        build: request['uat-build'], jenkinsBuild: request['jenkins-build'], releaseSha: request['release-sha'], jenkins,
        botId: process.env.GUIDES_UAT_BOT_ID, viewsPath: request.views,
        views: request.views ? readInput(request.views) : undefined,
      })
      emit(result)
      return result.decision === 'hold' ? 2 : 0
    }
    throw new Error('Expected feature-release plan, compare, audit, review, event or uat')
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new Error('Invalid feature-release arguments or evidence at ' +
        error.issues.map(issue => issue.path.join('.') || 'root').join(', '))
    }
    throw error
  }
}
