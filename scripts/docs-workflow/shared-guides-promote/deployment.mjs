import { validateReleaseRecord } from '../../../deploy/contracts/verify-image.mjs'

export const api = 'https://api.github.com/repos/zilliztech/zdoc'
export const environment = 'shared-guides-uat-en'

// Read only the protected producer's public attestation. Never follow an API
// or payload URL, send runner secrets, or search backwards for a green build.
async function latest(path, label, botId, fetchImpl) {
  const response = await fetchImpl(api + path, {
    headers: { Accept: 'application/vnd.github+json', 'Cache-Control': 'no-cache' },
    redirect: 'error', signal: AbortSignal.timeout(10_000),
  })
  if (response.status !== 200 || response.redirected || !response.body) throw new Error(`Cannot read English UAT ${label} (HTTP ${response.status})`)
  const chunks = []
  let size = 0
  for await (const bytes of response.body) {
    size += bytes.length
    if (size > 512 * 1024) throw new Error('English UAT deployment response exceeds 512 KiB')
    chunks.push(bytes)
  }
  const rows = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  if (!Array.isArray(rows) || !rows.length) throw new Error(`No English UAT ${label} found. Check the deployment publisher.`)
  const [row] = rows
  if (!Number.isSafeInteger(row?.id) || row.id <= 0 || row.environment !== environment ||
      row.creator?.type !== 'Bot' || row.creator.id !== botId) {
    throw new Error(`Untrusted English UAT ${label}. Check the dedicated deployment bot.`)
  }
  return row
}

export function deploymentBotId(configuredBot) {
  const botId = Number(configuredBot)
  if (typeof configuredBot !== 'string' || !/^[1-9]\d*$/.test(configuredBot) || !Number.isSafeInteger(botId) || botId === 41898282) {
    throw new Error('Configure GUIDES_UAT_BOT_ID with the dedicated deployment bot user ID, or specify a verified Jenkins build.')
  }
  return botId
}

export function requireSuccessfulEnglishUat(record) {
  validateReleaseRecord(record)
  if (record.environment !== 'uat' || record.site !== 'en' || record.status !== 'succeeded') {
    throw new Error('Expected a successful English UAT rebuild')
  }
}

export async function readCurrentUat(configuredBot, fetchImpl = globalThis.fetch) {
  const botId = deploymentBotId(configuredBot)
  const deployment = await latest(`/deployments?environment=${environment}&per_page=1`, 'deployment', botId, fetchImpl)
  const record = deployment.payload
  requireSuccessfulEnglishUat(record)
  if (deployment.task !== 'deploy' || deployment.original_environment !== environment ||
      deployment.production_environment !== false || deployment.sha !== record.sourceSha) {
    throw new Error('Expected a successful English UAT rebuild for the exact deployed zdoc SHA')
  }
  const path = `/deployments/${deployment.id}`
  const status = await latest(path + '/statuses?per_page=1', 'deployment status', botId, fetchImpl)
  if (status.deployment_url !== api + path || status.state !== 'success') {
    throw new Error('The current English UAT deployment has no matching successful status. Check the rollout before promoting.')
  }
  return { record, github: { deploymentId: deployment.id, statusId: status.id, botId } }
}

export function inlineReason(value) {
  return '`' + String(value).replace(/[\r\n`]+/g, ' ').trim().slice(0, 360) + '`'
}

export function deploymentSummary(deployment) {
  const lines = []
  const release = deployment?.record ?? deployment
  if (release?.sourceSha && release?.finalDeployedDigest) {
    lines.push(`- **Deployed English UAT SHA** \`${release.sourceSha}\``)
    lines.push(`- **Deployed image** \`${release.finalDeployedDigest}\``)
    if (deployment.github) lines.push(`- **GitHub deployment** \`${deployment.github.deploymentId}\``)
  }
  return lines
}
