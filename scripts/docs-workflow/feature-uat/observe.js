'use strict'

// This process has no deployment authority. It only measures rendered text.
// Supply the result to the trusted feature-release uat command for revalidation.
const z = require('zod')
const { candidate, id, digest, readJson, flags } = require('./inputs')
const { withBrowser } = require('./browse')

const pending = z.strictObject({
  candidate, key: z.string(), decision: z.literal('hold'),
  reasons: z.union([
    z.tuple([z.literal('page-checks-required')]),
    z.tuple([z.literal('confirm-current-build-in-jenkins'), z.literal('page-checks-required')]),
  ]),
  deployment: z.strictObject({
    release: z.strictObject({
      runId: z.number().int().positive(), imageTag: z.string().regex(/^release-[A-Za-z0-9_.-]{1,120}$/),
      archiveSha256: z.string().regex(/^[a-f0-9]{64}$/),
    }).optional(),
    sourceSha: z.string(), buildNumber: z.string().regex(/^[1-9]\d{0,9}$/), finalDeployedDigest: digest,
  }),
})

function prepare(input, labels, pinnedBuild) {
  const { candidate, key, deployment, reasons } = pending.parse(input)
  const pinned = reasons.includes('confirm-current-build-in-jenkins')
  if (deployment.release && !pinned) throw new Error('Release observations require a pinned Jenkins build')
  if (pinned ? deployment.buildNumber !== pinnedBuild : pinnedBuild !== undefined) {
    throw new Error('Pinned diagnostics require the exact build and an unresolved Jenkins confirmation')
  }
  if (key !== 'en:' + candidate.sourceSha || deployment.sourceSha !== candidate.sourceSha) {
    throw new Error('Observation request is for a different revision')
  }
  const markers = z.record(id, z.string().trim().min(1)).parse(labels)
  const pages = new Set(candidate.targets.map(target => target.page))
  if (pages.size !== Object.keys(markers).length || [...pages].some(page => !Object.hasOwn(markers, page))) {
    throw new Error('Provide one distinctive visible marker per target page')
  }
  return { candidate, deployment, markers, pinned }
}

async function measure({ candidate, deployment, markers }, read) {
  const checks = []
  for (const { page, manual, applies } of candidate.targets) {
    const marker = markers[page].replace(/\s+/gu, ' ')
    for (const view of ['current', 'next']) {
      const expected = Number(applies && (view === 'next' || candidate.stage === 'current'))
      const observed = await read({ page, manual, view, marker })
      checks.push({ page, manual, view, expected, observed })
    }
  }
  return {
    feature: candidate.id, stage: candidate.stage, sourceSha: candidate.sourceSha,
    ...(deployment.release && { release: deployment.release }),
    buildNumber: deployment.buildNumber, builtDigest: deployment.finalDeployedDigest,
    deployedDigest: deployment.finalDeployedDigest, checks,
  }
}

async function main() {
  const args = flags(process.argv.slice(2), ['request', 'markers', 'current', 'next'], ['pinned-build'])
  const plan = prepare(readJson(args.request), readJson(args.markers), args['pinned-build'])
  const { current, next } = args
  const views = await withBrowser({ current, next }, read => measure(plan, read))
  const mismatch = views.checks.some(row => row.expected !== row.observed)
  if (plan.pinned) console.error('Pinned build only. Confirm the current deployment in Jenkins.')
  if (mismatch) console.error('Visibility differs from the expected result. Inspect the page checks.')
  process.exitCode = plan.pinned || mismatch ? 2 : 0
  process.stdout.write(JSON.stringify(views) + '\n')
}

if (require.main === module) {
  main().catch(() => {
    console.error('Could not measure English UAT pages. Stop and inspect the request, the two origins and page identity.')
    process.exitCode = 1
  })
}

module.exports = { prepare, measure }
