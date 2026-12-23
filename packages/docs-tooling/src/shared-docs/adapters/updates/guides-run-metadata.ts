import selector from './git-publisher.js'
import { boundArtifact, object, pages, type ReadonlyGitHub } from './github'

const apiRoot = 'repos/zilliztech/zdoc'
export const latestBatchFetchRunPath = `${apiRoot}/actions/workflows/fetch-docs.yml/runs?branch=master&per_page=1`
export const recentBatchFetchRunsPath = `${apiRoot}/actions/workflows/fetch-docs.yml/runs?branch=master&per_page=20`
export const batchSelectionLimit = 1024 * 1024
type Row = Record<string, any>
type InspectGit = (run: Row) => Promise<boolean>
const publisher = selector as {
  syncId: number; syncPath: string; syncJob: string; publishStep: string; uploadStep: string; recentSync: string; syncPages: readonly string[]
  isFetchRun(run: Row): boolean; isGitRun(run: Row): boolean
  isProvenNonGuidesFetchJobs(jobs: Row[], run: Row): boolean
  syncDisposition(run: Row, jobs: Row[]): string
  selectCandidate(get: ReadonlyGitHub['get'], skipGit?: InspectGit): Promise<Row>
}
export const {syncId, syncPath, syncJob, publishStep, uploadStep, recentSync, syncPages, isGitRun, syncDisposition,
  isFetchRun: isBatchFetchRun, isProvenNonGuidesFetchJobs} = publisher
export function sameBatchFetchRun(first: Row, second: Row) {
  const git = isGitRun(first)
  return (git ? isGitRun(second) : isBatchFetchRun(first) && isBatchFetchRun(second)) &&
    first.id === second.id && first.head_sha === second.head_sha && first.event === second.event &&
    ((!git && first.event === 'schedule') || first.actor.id === second.actor.id)
}

export async function isProvenNonGuidesFetchRun(api: ReadonlyGitHub, run: Row) {
  if (!Number.isSafeInteger(run?.id) || run.id < 1 || run.run_attempt !== 1 || run.status !== 'completed' ||
      run.repository?.id !== 660446555 || run.workflow_id !== 83360731 ||
      run.path !== '.github/workflows/fetch-docs.yml') return false
  try {
    return isProvenNonGuidesFetchJobs(await pages(api, `${apiRoot}/actions/runs/${run.id}/attempts/1/jobs`, 'jobs'), run)
  } catch { return false }
}

export async function selectBatchFetchRun(api: ReadonlyGitHub, options?: {replay?: boolean; skipGit?: InspectGit}) {
  if (options?.replay) {
    // Closed legacy fixture protocol. Observed runs always read both timelines.
    const rows = object(await api.get(latestBatchFetchRunPath)).workflow_runs
    if (!Array.isArray(rows) || rows.length !== 1 || !isBatchFetchRun(rows[0])) throw Error('BATCH_FETCH_UNAVAILABLE')
    return object(rows[0])
  }
  return publisher.selectCandidate(path => api.get(path), options?.skipGit)
}

export function exactlyOne(rows: Row[], predicate: (row: Row) => boolean) {
  const matches = rows.filter(predicate)
  return matches.length === 1 ? matches[0] : undefined
}
export function successfulJob(jobs: Row[], name: string, run: Row) {
  const job = exactlyOne(jobs, row => row.name === name)
  return job?.run_id === run.id && job.run_attempt === run.run_attempt && job.head_sha === run.head_sha &&
    job.status === 'completed' && job.conclusion === 'success' ? job : undefined
}
export function stepWindow(job: Row | undefined, name: string) {
  const step = exactlyOne(job?.steps ?? [], s => s.name === name)
  if (!step || step.conclusion !== 'success') return undefined
  const start = Date.parse(step.started_at), end = Date.parse(step.completed_at)
  return Number.isFinite(start) && start <= end ? { start, end } : undefined
}

// Only the final scan produces the retained snapshot. The separate Git
// pre-upstream synthesis must never be used as publication evidence.
// Metadata-only readers recheck the unique scan against the pinned job/time.
export function guidesScanWindow(job: Row | undefined, snapshot?: Row) {
  const git = 'Synthesize Git TOC Guides fetch inputs'
  const feishu = 'Fetch shared guides sources'
  if (!Array.isArray(job?.steps)) return undefined
  const scans = job.steps.filter((step: Row) => step.name === git || step.name === feishu)
  if (new Set(scans.map((step: Row) => step.name)).size !== scans.length ||
      scans.some((step: Row) => step.conclusion !== 'success' && step.conclusion !== 'skipped')) return undefined
  const scan = exactlyOne(scans, step => step.conclusion === 'success')
  if (!scan) return undefined
  if (snapshot) {
    const source = snapshot.control_plane_source
    if (source !== undefined && source !== 'git-toc' && source !== 'feishu-snapshot') return undefined
    if (scan.name !== (source === 'git-toc' ? git : feishu)) return undefined
  }
  return stepWindow(job, scan.name)
}

export function batchSelectionArtifact(run: Row, jobs: Row[], artifacts: Row[]) {
  if (isGitRun(run)) return undefined
  if (!isBatchFetchRun(run)) throw Error('BATCH_FETCH_UNAVAILABLE')
  if (run.event === 'schedule') return undefined
  const selection = boundArtifact(artifacts, run, `publication-selection-fetch-${run.id}-1`)
  const prepare = successfulJob(jobs, 'prepare', run)
  const proof = stepWindow(prepare, 'Qualify exact manual Guides dispatch inputs')
  const upload = stepWindow(prepare, 'Upload immutable Fetch publication selection')
  const created = Date.parse(selection.created_at)
  if (selection.size_in_bytes > batchSelectionLimit) throw Error('BATCH_SELECTION_ARCHIVE_LIMIT')
  if (!proof || !upload || proof.end > upload.start || !(created >= upload.start && created < upload.end + 1000))
    throw Error('BATCH_MANUAL_FETCH_UNPROVEN')
  return selection
}

// New dispatches and reruns of older runs can supersede an observation. Check
// all Guides entry points across all branches, including incomplete attempts.
// Duplicated/truncated/changing pagination cannot prove the absence of a newer run.
export async function latestGuidesRun(api: ReadonlyGitHub, observed: Row, started: number) {
  // GitHub permits reruns for 30 days and a workflow can run for 35 days.
  // Cover both intervals plus five days before the collection, including older
  // initial runs whose later attempt could still have observed the Base.
  // Only original attempts can write via sync. The 70-day combined scan
  // exceeds GitHub's 1000-result cap for this higher-volume workflow.
  const sync = isGitRun(observed)
  if (sync) {
    const master = object(await api.get(apiRoot + '/branches/master'))
    if (master.name !== 'master' || master.protected !== true) return false
  }
  let matched = false
  let nonGuidesChecked = 0
  for (const [file, workflow] of [['fetch-docs.yml', 83360731], ['fetch-guides-requested.yml', 355332213],
    ['sync-master-tooling-to-dev.yml', syncId]] as const) {
    const earliest = new Date(started - (workflow === syncId ? 35 : 70) * 24 * 3600_000).toISOString().slice(0, 10)
    let total: number | undefined
    const ids = new Set<number>()
    for (let page = 1; page <= 10; page++) {
      const data = object(await api.get(`${apiRoot}/actions/workflows/${file}/runs?created=%3E%3D${earliest}&per_page=100&page=${page}`))
      if (!Number.isSafeInteger(data.total_count) || data.total_count < 0 || data.total_count >= 1000 ||
        (total !== undefined && total !== data.total_count) || !Array.isArray(data.workflow_runs) || data.workflow_runs.length > 100) return false
      total = data.total_count
      for (const row of data.workflow_runs) {
        if (!Number.isSafeInteger(row.id) || row.id < 1 || ids.has(row.id) || row.repository?.id !== 660446555 ||
          row.workflow_id !== workflow || !Number.isFinite(Date.parse(row.updated_at))) return false
        ids.add(row.id)
        if (row.id === observed.id) {
          if (matched || workflow !== observed.workflow_id || row.run_attempt !== observed.run_attempt ||
            row.head_sha !== observed.head_sha || row.status !== 'completed' || row.conclusion !== 'success' ||
            ((sync || observed.event === 'workflow_dispatch') && !sameBatchFetchRun(observed, row))) return false
          matched = true
        } else if (row.status !== 'completed' || Date.parse(row.updated_at) >= started) {
          if (workflow === syncId && row.path === syncPath) {
            if (row.event === 'workflow_dispatch') continue
            if (!isGitRun(row)) return false
            const jobs = await pages(api, `${apiRoot}/actions/runs/${row.id}/attempts/1/jobs`, 'jobs')
            if (syncDisposition(row, jobs) !== 'candidate') continue
            if (api.nonEnglish && await api.nonEnglish(row)) continue
          }
          if (workflow === 83360731 && nonGuidesChecked < 20 && ++nonGuidesChecked && await isProvenNonGuidesFetchRun(api, row)) continue
          return false
        }
      }
      if (ids.size === total) break
      if (data.workflow_runs.length < 100 || page === 10) return false
    }
  }
  return matched
}
