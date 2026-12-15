import {execFileSync, spawnSync} from 'node:child_process'
import {createHash, randomBytes} from 'node:crypto'
import {constants, openSync, fstatSync, readSync, closeSync, appendFileSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'

const repositoryId = 660446555
const fetchPath = '.github/workflows/fetch-docs.yml'
const recentFetches = 'repos/zilliztech/zdoc/actions/workflows/fetch-docs.yml/runs?branch=master&per_page=20'
const guidesJobName = /^(?:produce_guides_sources|produce_guides|render_guides_tables)(?:\s|$)/
const guidesOrPublishJobName = /^(?:produce_guides_sources|produce_guides|render_guides_tables|publish_ready)(?:\s|$)/
const summaryLimit = 64 * 1024 + 1
const indexLimit = 16 * 1024 * 1024
const pageResponseLimit = 128 * 1024 * 1024
const oid = /^[a-f0-9]{40}$/
const digest = /^[a-f0-9]{64}$/
const pageId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function isProvenNonGuidesFetchJobs(jobs, run) {
  if (!Array.isArray(jobs) || !Number.isSafeInteger(run?.id) || run.id < 1 || run.run_attempt !== 1) return false
  const cancelledRun = run.status === 'completed' && run.conclusion === 'cancelled'
  if (jobs.length === 0) return cancelledRun
  let skippedSources = false, skippedAssemble = false
  let cancelledClean = cancelledRun
  for (const job of jobs) {
    if (!job || typeof job !== 'object' || job.run_id !== run.id || job.run_attempt !== 1 || typeof job.name !== 'string') return false
    if (cancelledClean && guidesOrPublishJobName.test(job.name)) {
      if (job.status !== 'completed' || (job.conclusion !== 'skipped' && job.conclusion !== 'cancelled')) cancelledClean = false
    }
    if (!guidesJobName.test(job.name)) continue
    if (job.status !== 'completed' || job.conclusion !== 'skipped') {
      if (!cancelledClean) return false
      continue
    }
    if (job.name === 'produce_guides_sources') skippedSources = true
    if (job.name === 'produce_guides') skippedAssemble = true
  }
  return (skippedSources && skippedAssemble) || cancelledClean
}

export function previewBatchFetch(value) {
  const runs = value?.workflow_runs
  const run = Array.isArray(runs) && runs.length === 1 ? runs[0] : null
  if (!Number.isSafeInteger(run?.id) || run.id < 1 || run.repository?.id !== repositoryId ||
      run.head_repository?.id !== repositoryId || run.workflow_id !== 83360731 || run.path !== fetchPath ||
      run.head_branch !== 'master' || !['schedule', 'workflow_dispatch'].includes(run.event) || run.run_attempt !== 1 ||
      (run.event === 'workflow_dispatch' && (!Number.isSafeInteger(run.actor?.id) || run.actor.id < 1 ||
        run.triggering_actor?.id !== run.actor.id)) ||
      typeof run.head_sha !== 'string' || !oid.test(run.head_sha)) return {status: 'held', reason: 'BATCH_FETCH_UNOBSERVED'}
  if (run.status !== 'completed' || run.conclusion !== 'success') return {status: 'held', reason: 'BATCH_FETCH_UNAVAILABLE'}
  // This gate only avoids starting an expensive runner when the latest run
  // cannot qualify. The collector independently authenticates the evidence.
  return {status: 'check', runId: run.id, head: run.head_sha}
}

export function summarizeCollection(value, exitCode) {
  if (value?.kind !== 'guides-batch-collection-v1' || value.observation !== 'observed' ||
      value.writeEligible !== false || !Array.isArray(value.operations) || value.operations.length ||
      Object.hasOwn(value, 'localCandidate') || !Array.isArray(value.reasons) ||
      value.reasons.some(reason => typeof reason !== 'string' || !/^[A-Z][A-Z0-9_]{0,79}$/.test(reason))) {
    throw Error('BATCH_WORKFLOW_RESULT_INVALID')
  }
  const {status, reasons, index} = value
  if (status === 'collected' && exitCode === 0 && reasons.length === 0 &&
      typeof index?.sha256 === 'string' && digest.test(index.sha256) &&
      index.path === 'blobs/' + index.sha256 && Number.isSafeInteger(index.bytes) &&
      index.bytes > 0 && index.bytes <= indexLimit) {
    return {status, reasons, indexSha256: index.sha256}
  }
  if ((status === 'no-group' && exitCode === 0 && reasons.length === 0 && index === null) ||
      (status === 'held' && exitCode === 1 && reasons.length > 0)) return {status, reasons, indexSha256: null}
  throw Error('BATCH_WORKFLOW_RESULT_INVALID')
}

export function collectionCounts(index, measurement) {
  if (index?.kind !== 'guides-batch-collection-index-v1' || index.base?.origin?.kind !== 'observed' ||
      Object.hasOwn(index.base.origin, 'purpose') || index.writeEligible !== false ||
      !Array.isArray(index.operations) || index.operations.length || !Array.isArray(index.pages) || !index.pages.length ||
      measurement?.kind !== 'guides-batch-measurement-v1' || measurement.observation !== 'observed' ||
      !Array.isArray(measurement.pages)) throw Error('BATCH_WORKFLOW_MEASUREMENT_INVALID')
  const measured = new Map()
  let maxResponseBytes = 0
  for (const {pageId: page, responseBytes} of measurement.pages) {
    if (typeof page !== 'string' || !pageId.test(page) || measured.has(page) ||
        !Number.isSafeInteger(responseBytes) || responseBytes < 1 || responseBytes > pageResponseLimit) {
      throw Error('BATCH_WORKFLOW_MEASUREMENT_INVALID')
    }
    measured.set(page, responseBytes)
    maxResponseBytes = Math.max(maxResponseBytes, responseBytes)
  }
  const qualified = new Set(index.pages.map(page => page?.pageId))
  if (qualified.size !== index.pages.length || [...qualified].some(page => !measured.has(page))) {
    throw Error('BATCH_WORKFLOW_MEASUREMENT_INVALID')
  }
  return {qualifiedPageCount: qualified.size, measuredPageCount: measured.size, maxResponseBytes}
}

function readBounded(path, limit) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat = fstatSync(fd)
    if (!stat.isFile() || stat.size < 1 || stat.size > limit) throw Error('BATCH_WORKFLOW_RESULT_INVALID')
    const buffer = Buffer.alloc(stat.size + 1)
    let offset = 0
    while (offset < buffer.length) {
      const bytes = readSync(fd, buffer, offset, buffer.length - offset, null)
      if (!bytes) break
      offset += bytes
    }
    if (offset !== stat.size) throw Error('BATCH_WORKFLOW_RESULT_INVALID')
    return buffer.subarray(0, offset)
  } finally {
    closeSync(fd)
  }
}

export const batchQualifyTimeoutMs = 245 * 60 * 1000

export function collectorEnv(env = process.env) {
  const rawTocSource = env.GUIDES_TOC_SOURCE === undefined ? '' : String(env.GUIDES_TOC_SOURCE).trim()
  if (rawTocSource !== '' && rawTocSource !== 'git' && rawTocSource !== 'feishu') {
    throw Error('BATCH_WORKFLOW_TOC_SOURCE_INVALID')
  }
  return {
    LANG: 'C',
    LC_ALL: 'C',
    TZ: 'UTC',
    JITI_CACHE: 'false',
    PATH: '/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin',
    ...(rawTocSource !== '' ? {GUIDES_TOC_SOURCE: rawTocSource} : {}),
    GH_TOKEN: env.GH_TOKEN,
  }
}

function collect(directory) {
  const resultPath = join(directory, 'collector-result.json')
  const output = openSync(resultPath, 'wx', 0o600)
  let child
  try {
    child = spawnSync(process.execPath, [fileURLToPath(new URL('batch-collect.mjs', import.meta.url)),
      '--source-repo', join(directory, 'source.git'), '--out', join(directory, 'evidence')], {
      // Match the provisioned capture environment used by the existing prepare
      // lane. Hosted package-manager metadata must not reach the collector.
      env: collectorEnv(process.env),
      stdio: ['ignore', output, 'ignore'],
      timeout: batchQualifyTimeoutMs,
    })
  } finally {
    closeSync(output)
  }
  if (child.error || child.signal || child.status === null) throw Error('BATCH_WORKFLOW_COLLECTOR_UNCONFIRMED')
  const report = collectionSummary(resultPath, child.status)
  writeFileSync(join(directory, 'summary.json'), JSON.stringify(report) + '\n', {flag: 'wx', mode: 0o600})
  appendFileSync(process.env.GITHUB_STEP_SUMMARY,
    'Batch qualification: ' + report.status + (report.reasons.length ? ' (' + report.reasons.join(', ') + ')' : '') + '\n' +
    (report.status === 'collected' ? 'Qualified pages: ' + report.qualifiedPageCount + '. Measured pages: ' +
      report.measuredPageCount + '. Largest response: ' + report.maxResponseBytes + ' bytes.\n' : ''))
}

export function collectionSummary(resultPath, exitCode) {
  const result = JSON.parse(readBounded(resultPath, summaryLimit))
  const report = summarizeCollection(result, exitCode)
  if (report.status !== 'collected') return report
  const evidence = join(dirname(resultPath), 'evidence')
  const rawIndex = readBounded(join(evidence, result.index.path), indexLimit)
  if (result.index.bytes !== rawIndex.length || createHash('sha256').update(rawIndex).digest('hex') !== report.indexSha256) {
    throw Error('BATCH_WORKFLOW_RESULT_INVALID')
  }
  const measurement = JSON.parse(readBounded(join(evidence, 'measurement.json'), summaryLimit))
  return {...report, ...collectionCounts(JSON.parse(rawIndex), measurement)}
}

function ghGetJson(path) {
  const raw = execFileSync('gh', ['api', '--hostname', 'github.com', '--method', 'GET', path],
    {stdio: ['ignore', 'pipe', 'pipe'], timeout: 25000, maxBuffer: 2 * 1024 * 1024})
  return JSON.parse(raw)
}

function isNonGuidesFetchRun(run) {
  if (!Number.isSafeInteger(run?.id) || run.id < 1 || run.run_attempt !== 1 ||
      run.repository?.id !== repositoryId || run.workflow_id !== 83360731 || run.path !== fetchPath) return false
  try {
    let total
    const ids = new Set()
    const jobs = []
    for (let page = 1; page <= 20; page++) {
      const data = ghGetJson(`repos/zilliztech/zdoc/actions/runs/${run.id}/attempts/1/jobs?per_page=100&page=${page}`)
      if (!Number.isSafeInteger(data?.total_count) || data.total_count < 0 || data.total_count > 2000 ||
          (total !== undefined && total !== data.total_count) || !Array.isArray(data.jobs) || data.jobs.length > 100) return false
      total = data.total_count
      for (const job of data.jobs) {
        if (!Number.isSafeInteger(job?.id) || job.id < 1 || ids.has(job.id)) return false
        ids.add(job.id)
        jobs.push(job)
      }
      if (ids.size === total) return isProvenNonGuidesFetchJobs(jobs, run)
      if (data.jobs.length < 100 || page === 20) return false
    }
    return false
  } catch {
    return false
  }
}

export function selectPreviewBatchFetch(value, isNonGuides = () => false) {
  const runs = value?.workflow_runs
  if (!Array.isArray(runs) || !runs.length) return {status: 'held', reason: 'BATCH_FETCH_UNOBSERVED'}
  for (const candidate of runs) {
    const first = previewBatchFetch({workflow_runs: [candidate]})
    if (first.status === 'check' && candidate?.event === 'schedule') return first
    if (isNonGuides(candidate)) continue
    return first
  }
  return {status: 'held', reason: 'BATCH_FETCH_UNAVAILABLE'}
}

function run(args) {
  if (args.length === 1 && args[0] === 'preview') {
    let preview
    try {
      preview = selectPreviewBatchFetch(ghGetJson(recentFetches), isNonGuidesFetchRun)
    } catch {
      preview = {status: 'held', reason: 'BATCH_FETCH_UNOBSERVED'}
    }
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
      ? 'Latest normal Fetch ' + preview.runId + ' finished successfully. Batch verification is pending.'
      : 'Batch qualification paused (' + preview.reason + ').'
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n')
  } else if (args.length === 2 && args[0] === 'collect') collect(args[1])
  else throw Error('BATCH_WORKFLOW_ARGUMENTS')
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { run(process.argv.slice(2)) } catch {
    process.stderr.write('Invalid batch qualification workflow result or inputs.\n')
    process.exitCode = 1
  }
}
