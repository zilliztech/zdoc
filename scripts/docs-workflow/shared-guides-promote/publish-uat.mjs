// Invoke only from a trusted, serialized release job after verifying the live rollout.
// No Actions workflow imports this publisher. A dry run never needs a token.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { api, deploymentBotId, environment, requireSuccessfulEnglishUat } from './deployment.mjs'

export async function publishUat(record, env, publish = false, fetchImpl = globalThis.fetch) {
  requireSuccessfulEnglishUat(record)
  if (record.sourceSha !== env.ZDOC_SHA || record.finalDeployedDigest !== env.DEPLOYED_IMAGE_DIGEST ||
      record.jenkinsBuildIdentity !== 'vdc-jenkins/english-uat/' + env.BUILD_NUMBER) {
    throw new Error('Release record differs from the observed revision, deployed digest or Jenkins build.')
  }
  const deployment = {
    ref: record.sourceSha, task: 'deploy', auto_merge: false, environment,
    production_environment: false, payload: record,
  }
  const status = { state: 'success', environment, auto_inactive: true }
  if (!publish) return { deployment, status }

  const botId = deploymentBotId(env.GUIDES_UAT_BOT_ID)
  const token = env.GUIDES_UAT_DEPLOYMENT_TOKEN
  if (!token) throw new Error('Missing dedicated installation token')
  async function create(path, body) {
    const response = await fetchImpl(api + path, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15_000),
      headers: { Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(body),
    })
    if (response.status !== 201 || response.redirected) throw new Error('Unexpected GitHub response ' + response.status)
    const row = await response.json()
    if (!Number.isSafeInteger(row?.id) || row.id <= 0 || row.creator?.type !== 'Bot' ||
        row.creator.id !== botId || row.environment !== environment) throw new Error('Unexpected deployment identity')
    return row
  }
  // Never retry an ambiguous write or follow URLs supplied by a response.
  const created = await create('/deployments', deployment)
  if (created.sha !== record.sourceSha || created.original_environment !== environment ||
      created.production_environment !== false || created.task !== 'deploy' || !isDeepStrictEqual(record, created.payload)) {
    throw new Error('Created deployment differs from the verified release')
  }
  const path = '/deployments/' + created.id
  const acknowledged = await create(path + '/statuses', status)
  if (acknowledged.deployment_url !== api + path || acknowledged.state !== 'success') {
    throw new Error('Deployment status does not match the verified release')
  }
  return { deploymentId: created.id, statusId: acknowledged.id }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, ...extra] = process.argv.slice(2)
  if (extra.length || !['--check', '--publish'].includes(mode)) {
    throw new Error('Use publish-uat.mjs --check or --publish with one verified release record on stdin.')
  }
  try {
    const record = JSON.parse(readFileSync(0, 'utf8'))
    console.log(JSON.stringify(await publishUat(record, process.env, mode === '--publish')))
  } catch {
    console.error('UAT evidence failed. Check the release inputs and reconcile GitHub deployment state before retrying.')
    process.exitCode = 1
  }
}
