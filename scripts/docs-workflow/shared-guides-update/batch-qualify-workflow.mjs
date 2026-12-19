import {execFileSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {appendFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

import publisher from '../../../packages/docs-tooling/src/shared-docs/adapters/updates/git-publisher.js'

export const {isProvenNonGuidesFetchJobs} = publisher
const oid = /^[a-f0-9]{40}$/

export async function previewBatchFetch(get) {
  try {
    const run = await publisher.selectCandidate(get)
    return {status: 'check', runId: run.id, head: run.head_sha}
  } catch {
    return {status: 'held', reason: 'BATCH_FETCH_UNAVAILABLE'}
  }
}

function ghGetJson(path) {
  const raw = execFileSync('gh', ['api', '--hostname', 'github.com', '--method', 'GET', path],
    {stdio: ['ignore', 'pipe', 'pipe'], timeout: 25000, maxBuffer: 16 * 1024 * 1024})
  return JSON.parse(raw)
}

async function run(args) {
  if (args.length === 1 && args[0] === 'preview') {
    let preview = await previewBatchFetch(ghGetJson)
    let output = 'status=' + preview.status + '\n'
    if (preview.status === 'check') {
      try {
        const devRef = ghGetJson('repos/zilliztech/zdoc/git/ref/heads/dev')
        const sourceRef = ghGetJson('repos/milvus-io/milvus-docs/git/ref/heads/v3.0.x')
        const validOid = value => typeof value === 'string' && oid.test(value) && !/^0+$/.test(value)
        const devSha = devRef?.ref === 'refs/heads/dev' && devRef?.object?.type === 'commit' && validOid(devRef?.object?.sha) ? devRef.object.sha : null
        const sourceSha = sourceRef?.ref === 'refs/heads/v3.0.x' && sourceRef?.object?.type === 'commit' && validOid(sourceRef?.object?.sha) ? sourceRef.object.sha : null
        if (!devSha || !sourceSha) throw Error('BATCH_PREVIEW_PINS_UNAVAILABLE')
        const session = randomBytes(32).toString('hex')
        output += `session=${session}\ndev_sha=${devSha}\nsource_sha=${sourceSha}\n`
      } catch {
        preview = {status: 'held', reason: 'BATCH_PREVIEW_PINS_UNAVAILABLE'}
        output = 'status=held\n'
      }
    }
    appendFileSync(process.env.GITHUB_OUTPUT, output)
    const summary = preview.status === 'check'
      ? 'Guides candidate run ' + preview.runId + ' finished successfully. Batch verification is pending.'
      : 'Batch qualification paused (' + preview.reason + ').'
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n')
  } else throw Error('BATCH_WORKFLOW_ARGUMENTS')
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { await run(process.argv.slice(2)) } catch {
    process.stderr.write('Invalid batch qualification workflow result or inputs.\n')
    process.exitCode = 1
  }
}
