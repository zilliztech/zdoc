// Also used by the dependency-free workflow preview. Selection never grants
// authority. The reader independently checks the attempt, ZIP and dev objects.
const root = 'repos/zilliztech/zdoc/actions'
const syncId = 325883305
const syncPath = '.github/workflows/sync-master-tooling-to-dev.yml'
const syncJob = 'Merge exact master tooling into dev through a validated PR'
const publishStep = 'Validate and publish Git Guides'
const uploadStep = 'Retain Git Guides publication evidence'
const recentSync = root + '/workflows/sync-master-tooling-to-dev.yml/runs?branch=master&per_page=20'
const syncPages = Object.freeze([recentSync, ...[2, 3, 4, 5].map(page => recentSync + '&page=' + page)])
const recentFetch = root + '/workflows/fetch-docs.yml/runs?branch=master&per_page=20'
const positive = n => Number.isSafeInteger(n) && n > 0
const actor = run => positive(run.actor?.id) && run.triggering_actor?.id === run.actor.id
function base(run) {
  return positive(run?.id) && run.run_attempt === 1 && run.head_branch === 'master' &&
    run.repository?.id === 660446555 && run.head_repository?.id === 660446555 &&
    typeof run.head_sha === 'string' && /^(?!0{40})[0-9a-f]{40}$/.test(run.head_sha)
}
function isAutomaticSync(run) {
  return base(run) && run.workflow_id === syncId && run.path === syncPath && actor(run) &&
    ['schedule', 'push'].includes(run.event) && run.status === 'completed'
}
function isGitRun(run) {
  return isAutomaticSync(run) && run.conclusion === 'success'
}
function isFetchRun(run) {
  return base(run) && run.workflow_id === 83360731 && run.path === '.github/workflows/fetch-docs.yml' &&
    run.status === 'completed' && run.conclusion === 'success' &&
    (run.event === 'schedule' || (run.event === 'workflow_dispatch' && actor(run)))
}

// A failed validation can leave a candidate PR, but must never have reached
// dev or the Guides publisher. Accept only complete, ordered attempts.
// Any change to the controller or runner step inventory needs a fresh review.
const throughPin = [
  ['Set up job', 'success'],
  ['Check out workflow tooling', 'success'],
  ['Resolve immutable master and dev identities', 'success'],
  ['Require the manual bootstrap on dev', 'success'],
  ['Report pending manual bootstrap', 'skipped'],
  ['Inspect master ownership and synchronization need', 'success'],
  ['Check whether Git Guides are already published', 'skipped'],
  ['Compose exact merge candidate', 'success'],
  ['Install candidate tooling', 'success'],
  ['Set up Node.js', 'success'],
  ['Generate and verify candidate-derived files', 'success'],
  ['Run focused candidate validation', 'success'],
  ['Push immutable candidate and create PR', 'success'],
  ['Dispatch exact-candidate site validation', 'failure'],
  ['Recheck dev identity and merge the validated PR', 'skipped'],
  ['Report already synchronized tooling', 'skipped'],
  ['Pin post-sync Guides tooling and dev', 'skipped'],
]
const publication = [
  [publishStep, 'skipped'],
  [uploadStep, 'skipped'],
  ['Retain candidate link checks and shadow comparison', 'skipped'],
]
const cleanup = [
  ['Post Set up Node.js', 'skipped'],
  ['Post Install candidate tooling', 'success'],
  ['Post Check out workflow tooling', 'success'],
  ['Complete job', 'success'],
]
// Runner cleanup numbers are distinct for each workflow. Keep the exact
// numbers so a missing credentials row cannot masquerade as a legacy run.
function validationFailure(credentials, firstPost) {
  const main = [...throughPin, ...credentials, ...publication]
  return [...main, ...cleanup].map(([name, conclusion], i) => ({
    name, conclusion, number: i < main.length ? i + 1 : firstPost + i - main.length,
  }))
}
const validationFailures = [
  validationFailure([], 38),
  validationFailure([['Configure AWS image-bed credentials', 'skipped']], 40),
]

function isFailedBeforeMerge(run, jobs) {
  if (!isAutomaticSync(run) || run.conclusion !== 'failure' || run.name !== 'sync master tooling to dev' ||
      run.repository.full_name !== 'zilliztech/zdoc' || run.head_repository.full_name !== 'zilliztech/zdoc' ||
      !Array.isArray(jobs) || jobs.length !== 1) return false
  const job = jobs[0]
  if (!positive(job?.id) || job.name !== syncJob || job.workflow_name !== run.name || job.run_id !== run.id ||
      job.run_attempt !== 1 || job.head_branch !== run.head_branch || job.head_sha !== run.head_sha ||
      job.status !== 'completed' || job.conclusion !== 'failure' || !Array.isArray(job.steps)) return false
  return validationFailures.some(expected => job.steps.length === expected.length &&
    expected.every(({name, conclusion, number}, i) => {
      const step = job.steps[i]
      return step?.name === name && step.status === 'completed' && step.conclusion === conclusion && step.number === number
    }))
}

function syncDisposition(run, jobs) {
  if (isFailedBeforeMerge(run, jobs)) return 'no-write'
  const job = jobs[0]
  if (!isGitRun(run) || jobs.length !== 1 || job.name !== syncJob || job.run_id !== run.id ||
      job.run_attempt !== 1 || job.head_sha !== run.head_sha || job.status !== 'completed' ||
      job.conclusion !== 'success' || !Array.isArray(job.steps)) throw Error('GUIDES_SYNC_UNPROVEN')
  const steps = name => job.steps.filter(step => step.name === name)
  const publish = steps(publishStep), upload = steps(uploadStep)
  if (!publish.length && !upload.length) {
    const refs = steps('Resolve immutable master and dev identities')
    if (refs.length === 1 && refs[0].conclusion === 'success') return 'tooling'
  }
  if (publish.length === 1 && upload.length === 1) {
    if (upload[0].conclusion === 'skipped' && ['success', 'skipped'].includes(publish[0].conclusion)) return 'no-write'
    if (upload[0].conclusion === 'success' && publish[0].conclusion === 'success') return 'candidate'
  }
  throw Error('GUIDES_SYNC_UNPROVEN')
}

const guidesJobName = /^(?:produce_guides_sources|produce_guides|render_guides_tables)(?:\s|$)/
const guidesOrPublishJobName = /^(?:produce_guides_sources|produce_guides|render_guides_tables|publish_ready)(?:\s|$)/

/** Proves from the complete attempt-1 job inventory that a fetch-docs.yml run never
 * completed or published English Guides production (e.g. a group=rust/python/rest
 * dispatch, a failed prepare, or a cancelled run whose Guides/publish jobs never
 * completed). Fails closed on any missing/running/succeeded/failed Guides state. */
function isProvenNonGuidesFetchJobs(jobs, run) {
  if (!Array.isArray(jobs) || !positive(run?.id) || run.run_attempt !== 1 || run.status !== 'completed') return false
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

async function attemptJobs(get, run) {
  const jobs = [], ids = new Set()
  let total
  for (let page = 1; page <= 20; page++) {
    const data = await get(root + '/runs/' + run.id + '/attempts/1/jobs?per_page=100&page=' + page)
    if (!Number.isSafeInteger(data.total_count) || data.total_count < 0 || data.total_count > 2000 ||
        (total !== undefined && data.total_count !== total) || !Array.isArray(data.jobs) ||
        data.jobs.length !== Math.min(100, data.total_count - jobs.length)) throw Error('BATCH_FETCH_UNAVAILABLE')
    total = data.total_count
    for (const job of data.jobs) {
      if (!positive(job?.id) || ids.has(job.id)) throw Error('BATCH_FETCH_UNAVAILABLE')
      ids.add(job.id)
      jobs.push(job)
    }
    if (jobs.length === total) return jobs
  }
  throw Error('BATCH_FETCH_UNAVAILABLE')
}

// A burst of tooling-only syncs can push the last publication off page one.
// Defer older Fetch rows until the sync timeline reaches them. A moving,
// incomplete or exhausted inventory cannot establish a fallback candidate.
async function* recentPublishers(get) {
  const seen = new Set()
  async function read(path, workflow, offset = 0, expectedTotal, ceiling = Infinity) {
    const {workflow_runs: rows, total_count: total} = await get(path)
    if (!Number.isSafeInteger(total) || total < offset || (expectedTotal !== undefined && total !== expectedTotal) ||
        !Array.isArray(rows) || rows.length !== Math.min(total - offset, 20)) throw Error('BATCH_FETCH_UNAVAILABLE')
    for (const run of rows) {
      if (!positive(run?.id) || seen.has(run.id) || run.workflow_id !== workflow ||
          !Number.isFinite(Date.parse(run.updated_at)) || Date.parse(run.updated_at) > ceiling)
        throw Error('BATCH_FETCH_UNAVAILABLE')
      seen.add(run.id)
      if (workflow === syncId && run.event === 'workflow_dispatch' && run.path === syncPath) continue
      if (run.status !== 'completed') throw Error('BATCH_FETCH_UNAVAILABLE')
    }
    return {rows, total}
  }
  let pending = (await read(recentFetch, 83360731)).rows
  let total, ceiling = Infinity
  for (const [index, path] of syncPages.entries()) {
    const page = await read(path, syncId, index * 20, total, ceiling)
    total = page.total
    const more = total > (index + 1) * 20
    ceiling = more ? Math.min(...page.rows.map(run => Date.parse(run.updated_at))) : -Infinity
    const rows = [...pending, ...page.rows].sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))
    pending = []
    for (const run of rows) {
      if (run.workflow_id === syncId) {
        if (run.event !== 'workflow_dispatch' || run.path !== syncPath) yield run
      } else if (Date.parse(run.updated_at) < ceiling) pending.push(run)
      else yield run
    }
    if (!more) return
  }
  throw Error('BATCH_FETCH_UNAVAILABLE')
}

async function selectCandidate(get, skipGit) {
  for await (const run of recentPublishers(get)) {
    if (!base(run)) throw Error('BATCH_FETCH_UNAVAILABLE')
    const jobs = await attemptJobs(get, run)
    if (run.workflow_id === syncId) {
      if (syncDisposition(run, jobs) !== 'candidate' || await skipGit?.(run) === true) continue
    } else {
      if (run.path !== '.github/workflows/fetch-docs.yml') throw Error('BATCH_FETCH_UNAVAILABLE')
      if (isProvenNonGuidesFetchJobs(jobs, run)) continue
      if (!isFetchRun(run) || !jobs.some(job => job.run_id === run.id && job.run_attempt === 1 &&
        job.name === 'produce_guides_sources / fetch' && job.status === 'completed' && job.conclusion === 'success'))
        throw Error('BATCH_FETCH_UNAVAILABLE')
    }
    return run
  }
  throw Error('BATCH_FETCH_UNAVAILABLE')
}

export default {syncId, syncPath, syncJob, publishStep, uploadStep, recentSync, syncPages, isGitRun, isFetchRun,
  isProvenNonGuidesFetchJobs, isFailedBeforeMerge, syncDisposition, selectCandidate}
