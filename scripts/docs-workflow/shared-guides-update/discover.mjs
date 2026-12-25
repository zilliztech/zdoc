// A read-only production preflight. update-plan owns source/dependency impact and lifecycle.
import { createHash } from 'node:crypto'
import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const zdoc = 'zilliztech/zdoc'
const milvus = 'milvus-io/milvus-docs'
const zdocId = 660446555
const milvusId = 267273319
const page = 'json-field-overview'
const pageDirectory = `shared-docs/guides/pages/${page}/`
const lockFile = `${pageDirectory}lock.yaml`
const track = 'v3.0.x'
// The shared-update remote runner's deterministic branch for this one Guides unit.
export const targetRef = 'shared-update/71913de68c56a40339af97e9d3820997140b49a9178025a5061d8603df6c58b3'
const pilotScope = {directories:[pageDirectory], locks:new Set([lockFile]), targetRef}
const sha = value => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value) && !/^0+$/.test(value)
const owned = ref => ref.startsWith('shared-update/') || ref.startsWith('shared-update-staging/')
const safeName = value => typeof value === 'string' && value.length > 0 && value.length <= 1024 && !/[\x00-\x1f\x7f]/.test(value)
const positive = value => Number.isSafeInteger(value) && value > 0

function check(ok, message) {
  if (!ok) throw new Error(message)
}

function githubReader(token) {
  check(typeof token === 'string' && token.length > 0, 'READ_TOKEN_REQUIRED')
  return async function read(repository, path) {
    check([zdoc, milvus].includes(repository) && (path === '' || path.startsWith('/')), 'INVALID_READ_TARGET')
    const url = new URL(`https://api.github.com/repos/${repository}${path}`)
    const response = await fetch(url, {
      method: 'GET', redirect: 'error', signal: AbortSignal.timeout(30_000),
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28' },
    })
    check(response.ok, `GITHUB_READ_FAILED ${response.status} ${url.pathname}`)
    const chunks = []
    let size = 0
    for await (const chunk of response.body) {
      size += chunk.length
      check(size <= 32 * 1024 * 1024, 'READ_RESPONSE_LIMIT')
      chunks.push(chunk)
    }
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    // An explicitly nonterminal short page is not the end of an inventory.
    if (Array.isArray(body) && url.searchParams.get('per_page') === '100' &&
      /rel="next"/.test(response.headers.get('link') ?? '')) check(body.length === 100, 'INCOMPLETE_API_PAGE')
    return body
  }
}

async function list(read, endpoint, limit) {
  const rows = []
  for (let pageNumber = 1; ; pageNumber++) {
    const separator = endpoint.includes('?') ? '&' : '?'
    const batch = await read(zdoc, `${endpoint}${separator}per_page=100&page=${pageNumber}`)
    check(Array.isArray(batch) && batch.length <= 100 && rows.length + batch.length <= limit, 'INVENTORY_LIMIT_OR_INVALID')
    rows.push(...batch)
    if (batch.length < 100) return rows
  }
}

async function branch(read, repo, name) {
  const result = await read(repo, `/git/ref/heads/${name}`)
  check(result?.ref === `refs/heads/${name}` && result.object?.type === 'commit' && sha(result.object.sha), 'INVALID_BRANCH_REF')
  return result.object.sha
}

async function pinnedBlob(read, commit, path, maxBytes) {
  const blob = await read(zdoc, `/contents/${path}?ref=${commit}`)
  check(blob?.type === 'file' && blob.path === path && blob.encoding === 'base64' && positive(blob.size) && blob.size <= maxBytes &&
    sha(blob.sha) && typeof blob.content === 'string', 'INVALID_CONFIG_BLOB')
  const bytes = Buffer.from(blob.content, 'base64')
  const oid = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
  check(bytes.length === blob.size && blob.sha === oid, 'INVALID_CONFIG_BYTES')
  return bytes
}

async function configFile(read, master, path) {
  return new TextDecoder('utf-8', { fatal: true }).decode(await pinnedBlob(read, master, path, 4096))
}

async function assertAncestor(read, older, newer) {
  if (older === newer) return
  const result = await read(milvus, `/compare/${older}...${newer}?per_page=1`)
  check(result?.status === 'ahead' && positive(result.ahead_by) && result.behind_by === 0 &&
    result.base_commit?.sha === older && result.merge_base_commit?.sha === older, 'SOURCE_HISTORY_NOT_FORWARD')
}

function pullPins(pr) {
  check(positive(pr?.number) && pr.state === 'open' && pr.base?.repo?.id === zdocId && pr.base.repo.full_name === zdoc &&
    safeName(pr.base.ref) && sha(pr.base.sha) && safeName(pr.head?.ref) && sha(pr.head.sha) && positive(pr.head.repo?.id) &&
    safeName(pr.head.repo.full_name) && typeof pr.draft === 'boolean', 'INVALID_OPEN_PR_IDENTITY')
  return [pr.number, pr.base.ref, pr.base.sha, pr.head.repo.id, pr.head.repo.full_name, pr.head.ref, pr.head.sha, pr.draft]
}

function pullKey(pr) { return JSON.stringify(pullPins(pr)) }

async function openPulls(read) {
  const rows = await list(read, '/pulls?state=open&sort=created&direction=asc', 500)
  check(new Set(rows.map(pr => pullPins(pr)[0])).size === rows.length, 'DUPLICATE_OPEN_PR')
  return rows
}

async function checkPull(read, summary, ownedPull, scope) {
  const path = `/pulls/${summary.number}`
  const pr = await read(zdoc, path)
  check(pullKey(pr) === pullKey(summary), 'OPEN_PR_CHANGED')
  // GitHub caps "List pull request files" at 3,000 files.
  check(Number.isSafeInteger(pr.changed_files) && pr.changed_files >= 0 && pr.changed_files <= 3000, 'INCOMPLETE_PR_FILES')
  const files = await list(read, `${path}/files`, 3000)
  check(files.length === pr.changed_files && new Set(files.map(file => file.filename)).size === files.length, 'INCOMPLETE_PR_FILES')
  let overlap = owned(pr.head.ref)
  for (const file of files) {
    check(safeName(file.filename) && safeName(file.status) &&
      (file.previous_filename === undefined || safeName(file.previous_filename)) &&
      (file.status !== 'renamed' || safeName(file.previous_filename)), 'INVALID_PR_FILE')
    if ([file.filename, file.previous_filename].some(path => scope.directories.some(directory => path?.startsWith(directory)))) overlap = true
  }
  const after = await read(zdoc, path)
  check(pullKey(after) === pullKey(pr) && after.changed_files === pr.changed_files, 'OPEN_PR_CHANGED')
  if (pr.number === ownedPull?.number) {
    for (const snapshot of [pr, after]) {
      check(snapshot.draft === true && snapshot.user?.id === 41898282 && snapshot.user.login === 'github-actions[bot]' &&
        snapshot.base.ref === 'master' && snapshot.head.repo.id === zdocId && snapshot.head.repo.full_name === zdoc &&
        snapshot.head.ref === ownedPull.ref && snapshot.head.sha === ownedPull.sha, 'WRITER_OWNED_PR_CHANGED')
    }
    check(files.length === scope.locks.size && files.every(file => scope.locks.has(file.filename) &&
      file.status === 'modified' && file.previous_filename === undefined), 'WRITER_OWNED_PR_FILES_CHANGED')
    return false
  }
  return overlap
}

async function ownedBranches(read) {
  const rows = await list(read, '/branches', 2000)
  const names = new Set()
  const refs = new Map()
  for (const row of rows) {
    check(safeName(row?.name) && sha(row.commit?.sha) && !names.has(row.name), 'INVALID_BRANCH_INVENTORY')
    names.add(row.name)
    if (owned(row.name)) refs.set(row.name, row.commit.sha)
  }
  check(names.has('master') && names.has('dev'), 'INCOMPLETE_BRANCH_INVENTORY')
  return refs
}

async function overlapReasons(read, ownedHead, ownedStage, ownedPull, scope) {
  const expected = new Map()
  for (const [exception, matches] of [[ownedHead, ref => ref === scope.targetRef], [ownedStage,
    ref => scope.stageRef ? ref === scope.stageRef : /^shared-update-staging\/[0-9a-f]{64}$/.test(ref)]]) {
    if (exception === undefined) continue
    check(matches(exception?.ref) && sha(exception.sha), 'INVALID_OWNED_REF_EXCEPTION')
    expected.set(exception.ref, exception.sha)
  }
  const pulls = await openPulls(read)
  if (ownedPull !== undefined) {
    check(positive(ownedPull?.number) && ownedHead && ownedPull.ref === ownedHead.ref && ownedPull.sha === ownedHead.sha &&
      pulls.some(pr => pr.number === ownedPull.number), 'INVALID_OWNED_PR_EXCEPTION')
  }
  const overlaps = []
  for (const pr of pulls) {
    if (await checkPull(read, pr, ownedPull, scope)) overlaps.push(`OPEN_UPDATE_PR_${pr.number}`)
  }
  const refs = await ownedBranches(read)
  for (const [ref, oid] of expected) {
    check(refs.get(ref) === oid, 'WRITER_OWNED_REF_CHANGED')
  }
  if ([...refs.keys()].some(ref => !expected.has(ref))) overlaps.push('EXISTING_UPDATE_BRANCH')
  const [latest, latestRefs] = await Promise.all([openPulls(read), ownedBranches(read)])
  check(refs.size === latestRefs.size && [...refs].every(([ref, oid]) => latestRefs.get(ref) === oid), 'UPDATE_BRANCH_INVENTORY_CHANGED')
  check(JSON.stringify(latest.map(pullKey)) === JSON.stringify(pulls.map(pullKey)), 'OPEN_PR_INVENTORY_CHANGED')
  return overlaps
}

// A missing ref does not prove that an older writer never POSTed objects. Inspect
// contiguous runs backwards until rollout #1 or an authenticated checkpoint;
// the checkpoint certifies only runs strictly older than its own run.
const workflowPath = '.github/workflows/shared-guides-update.yml'
const workflowApi = '/actions/workflows/shared-guides-update.yml'
const historyPath = 'scripts/docs-workflow/shared-guides-update/discover.mjs'
const maxRunsPerScan = 1000
const maxAttemptsPerScan = 250

export function workflowRestrictsWritesToWriteJob(rawBytes) {
  let text
  try {
    text = new TextDecoder('utf8', { fatal: true }).decode(rawBytes)
  } catch {
    return false
  }
  const lines = text.split(/\r?\n/)
  let sawTopPermissions = false, inTopPermissions = false, topPermEntries = 0
  let sawJobs = false, inJobs = false, currentJob = null
  let inJobPermissions = false, jobPermEntries = 0
  const seenJobs = new Set(), jobSawPermissions = new Set()

  const closeTopPermissions = () => {
    if (!inTopPermissions) return true
    inTopPermissions = false
    return topPermEntries > 0
  }
  const closeJobPermissions = () => {
    if (!inJobPermissions) return true
    inJobPermissions = false
    return jobPermEntries > 0
  }

  for (const rawLine of lines) {
    if (/^ *\t/.test(rawLine) || /^(?:---|\.\.\.|%)/.test(rawLine)) return false
    const line = rawLine.replace(/(?:^|\s)#.*$/, '')
    if (!line.trim()) continue
    const indent = line.length - line.trimStart().length

    if (indent === 0) {
      if (!closeTopPermissions() || !closeJobPermissions()) return false
      const m = /^([a-zA-Z0-9_-]+):(.*)$/.exec(line)
      if (!m) return false
      const [, key, rest] = m
      inJobs = false
      currentJob = null
      if (key === 'permissions') {
        if (sawTopPermissions) return false
        sawTopPermissions = true
        const val = rest.trim()
        if (val === '{}' || val === 'read-all') continue
        if (val !== '') return false
        inTopPermissions = true
        topPermEntries = 0
        continue
      }
      if (key === 'jobs') {
        if (sawJobs || rest.trim() !== '') return false
        sawJobs = true
        inJobs = true
        continue
      }
      continue
    }

    if (inTopPermissions) {
      if (!/^  [a-z-]+:\s*(?:read|none)\s*$/.test(line)) return false
      topPermEntries++
      continue
    }

    if (!inJobs) continue

    if (indent === 1 || indent === 3) return false
    if (indent === 2) {
      if (!closeJobPermissions()) return false
      const m = /^  ([a-zA-Z0-9_-]+):\s*$/.exec(line)
      if (!m || seenJobs.has(m[1])) return false
      currentJob = m[1]
      seenJobs.add(currentJob)
      continue
    }
    if (currentJob === null) return false

    if (indent === 4) {
      if (!closeJobPermissions()) return false
      const m = /^    ([a-zA-Z0-9_-]+):(.*)$/.exec(line)
      if (!m) return false
      const [, key, rest] = m
      const val = rest.trim()
      if (key === 'uses' || key === 'secrets') return false
      if (key === 'strategy' && currentJob === 'write') return false
      if (key === 'name') {
        if (currentJob === 'write') return false
        if (/^['"]?write['"]?$/i.test(val) || /^['"]?\$\{\{/.test(val)) return false
      }
      if (key === 'permissions') {
        if (jobSawPermissions.has(currentJob)) return false
        jobSawPermissions.add(currentJob)
        if (currentJob !== 'write') {
          if (val === '{}' || val === 'read-all') continue
          if (val !== '') return false
          inJobPermissions = true
          jobPermEntries = 0
        }
        continue
      }
      if (currentJob !== 'write' && /\bsecrets(?:\.(?!GITHUB_TOKEN\b)|\[)/i.test(rawLine)) return false
      continue
    }

    if (inJobPermissions) {
      if (!/^      [a-z-]+:\s*(?:read|none)\s*$/.test(line)) return false
      jobPermEntries++
      continue
    }

    if (currentJob !== 'write' && /\bsecrets(?:\.(?!GITHUB_TOKEN\b)|\[)/i.test(rawLine)) return false
  }

  if (!closeTopPermissions() || !closeJobPermissions()) return false
  return sawTopPermissions && sawJobs && seenJobs.has('write')
}

function passedStep(jobs, name, step) {
  const matches = jobs.filter(job => job.name === name)
  if (matches.length !== 1) return false
  const job = matches[0]
  return job.status === 'completed' && job.conclusion === 'success' && Array.isArray(job.steps) &&
    job.steps.filter(s => s.name === step && s.status === 'completed' && s.conclusion === 'success').length === 1
}

async function attemptJobs(read, run, attempt, trustedBranch) {
  const result = await read(zdoc, `/actions/runs/${run.id}/attempts/${attempt}/jobs?per_page=100`)
  // A run cancelled in the concurrency queue has no write job to inspect.
  // Corroborate the empty inventory with its GitHub Actions check suite.
  if (trustedBranch && run.run_attempt === 1 && run.conclusion === 'cancelled' && positive(run.check_suite_id) &&
      result?.total_count === 0 && Array.isArray(result.jobs) && result.jobs.length === 0) {
    const suite = await read(zdoc, `/check-suites/${run.check_suite_id}`)
    check(suite?.id === run.check_suite_id && suite.app?.id === 15368 && suite.repository?.id === zdocId &&
      suite.head_branch === run.head_branch && suite.head_sha === run.head_sha && suite.status === 'completed' &&
      suite.conclusion === 'cancelled' && suite.latest_check_runs_count === 0, 'INCOMPLETE_WRITER_ATTEMPT_JOBS')
    return []
  }
  check(positive(result?.total_count) && result.total_count <= 100 && Array.isArray(result.jobs) && result.jobs.length === result.total_count &&
    result.jobs.every(job => job.run_id === run.id && job.run_attempt === attempt && job.head_sha === run.head_sha),
    'INCOMPLETE_WRITER_ATTEMPT_JOBS')
  return result.jobs
}

async function writerHistory(read, runId, runNumber, master, event) {
  check(positive(runId) && positive(runNumber), 'ACTIONS_RUN_CONTEXT_REQUIRED')
  const workflow = await read(zdoc, workflowApi)
  check(positive(workflow?.id) && workflow.path === workflowPath && workflow.state === 'active', 'WRITER_WORKFLOW_IDENTITY')
  const revisions = new Map()
  function checkpointCode(commit) {
    if (!revisions.has(commit)) revisions.set(commit, Promise.all([workflowPath, historyPath].map(path => pinnedBlob(read, commit, path, 256 * 1024))))
    return revisions.get(commit)
  }
  const ids = new Set()
  let total, previousNumber, currentSeen = false, attempts = 0, newerProduction
  for (let index = 1; ; index++) {
    const result = await read(zdoc, `${workflowApi}/runs?per_page=100&page=${index}`)
    check(positive(result?.total_count) && (total === undefined || total === result.total_count) &&
      Array.isArray(result.workflow_runs) && result.workflow_runs.length === Math.min(100, result.total_count - ids.size),
      'WRITER_WORKFLOW_HISTORY_INCOMPLETE')
    total = result.total_count
    for (const run of result.workflow_runs) {
      check(run?.workflow_id === workflow.id && run.path === workflowPath && run.repository?.id === zdocId &&
        run.repository.full_name === zdoc && positive(run.id) && !ids.has(run.id) && positive(run.run_number) &&
        positive(run.run_attempt) && sha(run.head_sha) && ['pull_request', 'schedule', 'workflow_dispatch'].includes(run.event),
        'INVALID_WRITER_RUN_INVENTORY')
      check(previousNumber === undefined || run.run_number === previousNumber - 1, 'WRITER_WORKFLOW_HISTORY_GAP')
      previousNumber = run.run_number
      ids.add(run.id)
      check(ids.size <= maxRunsPerScan, 'WRITER_HISTORY_REVIEW_REQUIRED')

      const trustedBranch = run.head_branch === 'master' && run.head_repository?.id === zdocId
      if (run.run_number > runNumber) {
        // A first attempt still waiting behind us on this revision cannot have written.
        const queued = trustedBranch && run.head_sha === master && run.run_attempt === 1 &&
          run.conclusion === null && (run.status === 'pending' || run.status === 'queued')
        if (run.event !== 'pull_request' && !queued) newerProduction = run.id
        continue
      }
      if (run.run_number === runNumber) {
        check(run.id === runId && run.run_attempt === 1 && run.status === 'in_progress' && run.head_branch === 'master' &&
          run.head_sha === master && run.event !== 'pull_request' && (event === undefined || run.event === event) &&
          run.head_repository?.id === zdocId, 'CURRENT_WRITER_RUN_MISMATCH')
        currentSeen = true
        if (newerProduction) return [`UNSETTLED_PRODUCTION_RUN_${newerProduction}`]
        continue
      }
      check(currentSeen, 'CURRENT_WRITER_RUN_MISMATCH')
      if (run.event === 'pull_request') continue
      if (run.status !== 'completed') return [`UNSETTLED_PRODUCTION_RUN_${run.id}`]
      attempts += run.run_attempt
      check(attempts <= maxAttemptsPerScan, 'WRITER_HISTORY_REVIEW_REQUIRED')
      for (let attempt = 1; attempt <= run.run_attempt; attempt++) {
        const jobs = await attemptJobs(read, run, attempt, trustedBranch)
        if (jobs.length === 0) continue
        const writers = jobs.filter(job => job.name === 'write')
        const writer = writers.length === 1 ? writers[0] : undefined
        let settled = writer?.status === 'completed' && (writer.conclusion === 'skipped' ||
          (writer.conclusion === 'success' && trustedBranch && attempt === 1))
        if (!settled && writer?.status === 'completed' && writer.conclusion === 'failure' && trustedBranch && attempt === 1) {
          const steps = writer.steps?.filter(step => step.name === 'Recheck inputs and create the draft')
          if (steps?.length === 1 && steps[0].status === 'completed' && steps[0].conclusion === 'skipped') {
            // Only this exact workflow issues writes exclusively in that step.
            const [former, current] = await Promise.all([checkpointCode(run.head_sha), checkpointCode(master)])
            settled = former[0].equals(current[0])
          }
        }
        if (!settled && writer?.status === 'completed' && writer.conclusion === 'cancelled' && trustedBranch && attempt === 1 &&
          writer.runner_id === null && writer.runner_name === null &&
          (writer.runner_group_id ?? null) === null && (writer.runner_group_name ?? null) === null &&
          Array.isArray(writer.steps) && writer.steps.length === 0) {
          // A cancelled write job never assigned to any runner with zero executed steps cannot have issued any write
          // as long as the workflow revision at that run granted write permissions exclusively to the write job.
          const [former, current] = await Promise.all([checkpointCode(run.head_sha), checkpointCode(master)])
          settled = former[0].equals(current[0]) || workflowRestrictsWritesToWriteJob(former[0])
        }
        if (!settled) return [`UNRESOLVED_WRITER_RUN_${run.id}_ATTEMPT_${attempt}`]
        const verifiedScan = passedStep(jobs, 'discover', 'Check upstream pins and open updates') ||
          passedStep(jobs, 'preview_batch', 'Check earlier writer attempts')
        if (run.run_attempt !== 1 || !trustedBranch || !verifiedScan ||
          !passedStep(jobs, 'history_checkpoint', 'Record verified writer history')) continue
        if (run.head_sha === master) return []
        const [prior, now] = await Promise.all([checkpointCode(run.head_sha), checkpointCode(master)])
        if (prior.every((bytes, i) => bytes.equals(now[i]))) return []
      }
    }
    if (ids.size === total) break
  }
  check(currentSeen && previousNumber === 1, 'WRITER_WORKFLOW_HISTORY_GAP')
  return []
}

async function assertRepositories(read) {
  const [repo, upstream] = await Promise.all([read(zdoc, ''), read(milvus, '')])
  check(repo.id === zdocId && repo.full_name === zdoc && repo.default_branch === 'master' &&
    upstream.id === milvusId && upstream.full_name === milvus, 'REPOSITORY_IDENTITY_MISMATCH')
}

function livePins(read) {
  return Promise.all([branch(read, zdoc, 'master'), branch(read, zdoc, 'dev'), branch(read, milvus, track)])
}

// Batch preview can attest history even when Fetch is unavailable or has no work.
export async function inspectBatchWriterHistory({ token, read = githubReader(token), master, event,
  runId = Number(process.env.GITHUB_RUN_ID), runNumber = Number(process.env.GITHUB_RUN_NUMBER) }) {
  check(sha(master) && ['schedule', 'workflow_dispatch'].includes(event), 'BATCH_WRITER_HISTORY_CONTEXT')
  await assertRepositories(read)
  async function requireMaster() {
    check(await branch(read, zdoc, 'master') === master, 'BATCH_WRITER_MASTER_CHANGED')
  }
  await requireMaster()
  const reasons = await writerHistory(read, runId, runNumber, master, event)
  await requireMaster()
  return {historyVerified:reasons.length === 0, reasons}
}

const batchMasterProtectedExact = new Set([
  '.github/workflows/shared-guides-update.yml',
  '.github/workflows/sync-master-tooling-to-dev.yml',
  'scripts/docs-workflow/master-tooling-sync-guides.js',
  'scripts/docs-workflow/master-tooling-sync-guides-state.js',
  'scripts/docs-workflow/pure-git-guides-publish.js',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
])
const batchMasterProtectedPrefixes = [
  'shared-docs/guides/',
  'config/guides/en/',
  'toc/en/guides/',
  'releases/features/',
  'packages/docs-tooling/src/features/',
  'packages/docs-tooling/src/shared-docs/',
  'packages/docs-tooling/src/toc/',
  'scripts/docs-workflow/shared-guides-update/',
]
// Mirror packages/docs-tooling/src/shared-docs/adapters/updates/batch-github.ts.
const batchMasterExcludedExact = new Set([
  'packages/docs-tooling/src/shared-docs/README.md',
  'packages/docs-tooling/src/shared-docs/AGENTS.md',
  'packages/docs-tooling/src/shared-docs/core/code-tokens.ts',
  'packages/docs-tooling/src/shared-docs/core/path-glob.ts',
  'packages/docs-tooling/src/shared-docs/adapters/manual-sidebar.ts',
  'packages/docs-tooling/src/shared-docs/commands/fetch-manual.ts',
])
const batchMasterExcludedPrefixes = [
  'packages/docs-tooling/src/shared-docs/testing/',
  'packages/docs-tooling/src/shared-docs/fixtures/',
  'packages/docs-tooling/src/shared-docs/spec/',
  'packages/docs-tooling/src/shared-docs/adapters/contract/',
  'packages/docs-tooling/src/shared-docs/core/cloud-',
  'packages/docs-tooling/src/shared-docs/adapters/cloud-',
]
const batchDevProtectedExact = new Set([
  'generated/guides-publish-state.json',
  'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json',
])
const batchDevProtectedPrefixes = [
  'generated/en/manifests/shared-pages/guides/',
  'content/en/guides/',
  'content/en/byoc/',
  'generated/en/sidebars/guides',
]
const isBatchMasterProtectedPath = path => {
  if (batchMasterExcludedExact.has(path) || batchMasterExcludedPrefixes.some(prefix => path.startsWith(prefix))) {
    return false
  }
  return batchMasterProtectedExact.has(path) || batchMasterProtectedPrefixes.some(prefix => path.startsWith(prefix))
}
const isBatchDevProtectedPath = path => batchDevProtectedExact.has(path) || batchDevProtectedPrefixes.some(prefix => path.startsWith(prefix))

async function assertBatchPinFresh(read, repository, expected, live, protectedPath) {
  check(sha(expected) && sha(live), 'BATCH_WRITER_PINS_CHANGED')
  if (expected === live) return
  const perPage = protectedPath ? 100 : 1
  let compare
  try {
    compare = await read(repository, `/compare/${expected}...${live}?per_page=${perPage}`)
  } catch (error) {
    if (error instanceof Error && /^GITHUB_READ_FAILED (?:404|422)\b/.test(error.message)) throw new Error('BATCH_WRITER_PINS_CHANGED')
    throw error
  }
  check(
    compare?.status === 'ahead' && positive(compare.ahead_by) && compare.behind_by === 0 &&
    compare.base_commit?.sha === expected && compare.merge_base_commit?.sha === expected,
    'BATCH_WRITER_PINS_CHANGED',
  )
  if (!protectedPath) return
  check(
    positive(compare.total_commits) && compare.total_commits <= 100 &&
    Array.isArray(compare.files) && compare.files.length < 300,
    'BATCH_WRITER_PINS_CHANGED',
  )
  for (const entry of compare.files) {
    check(entry && typeof entry === 'object' && typeof entry.filename === 'string' && entry.filename.length > 0, 'BATCH_WRITER_PINS_CHANGED')
    check(!protectedPath(entry.filename), 'BATCH_WRITER_PINS_CHANGED')
    if (entry.status === 'renamed') check(typeof entry.previous_filename === 'string' && entry.previous_filename.length > 0, 'BATCH_WRITER_PINS_CHANGED')
    if (entry.previous_filename !== undefined) {
      check(typeof entry.previous_filename === 'string' && entry.previous_filename.length > 0 && !protectedPath(entry.previous_filename), 'BATCH_WRITER_PINS_CHANGED')
    }
  }
}

async function verifyBatchWriterPins(read, expected, live) {
  await assertBatchPinFresh(read, zdoc, expected.master, live[0], isBatchMasterProtectedPath)
  await assertBatchPinFresh(read, zdoc, expected.dev, live[1], isBatchDevProtectedPath)
  await assertBatchPinFresh(read, milvus, expected.source, live[2], undefined)
}

// Called with the verified handoff's complete group and exact changed subset.
// No authority to publish is implied by this read-only check.
export async function inspectBatchWriterScope({ token, read = githubReader(token), expected, writerMaster = expected?.master, event, pageIds, changedPageIds, target, stage,
  ownedHead, ownedStage, ownedPull, onLivePins, runId = Number(process.env.GITHUB_RUN_ID), runNumber = Number(process.env.GITHUB_RUN_NUMBER) }) {
  const validPages = ids => Array.isArray(ids) && ids.length > 0 && ids.length <= 64 && ids.every((id, index) =>
    typeof id === 'string' && id.length <= 128 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && (!index || ids[index - 1] < id))
  check(validPages(pageIds) && validPages(changedPageIds) && changedPageIds.every(id => pageIds.includes(id)) &&
    typeof target === 'string' && /^shared-update\/[0-9a-f]{64}$/.test(target) && target !== targetRef &&
    typeof stage === 'string' && /^shared-update-staging\/[0-9a-f]{64}$/.test(stage), 'INVALID_BATCH_WRITER_SCOPE')
  const pins = [expected?.master, expected?.dev, expected?.source]
  check(pins.every(sha) && sha(writerMaster), 'INVALID_BATCH_WRITER_PINS')
  const directory = id => `shared-docs/guides/pages/${id}/`
  const scope = {directories:pageIds.map(directory), locks:new Set(changedPageIds.map(id => directory(id) + 'lock.yaml')),
    targetRef:target, stageRef:stage}
  await assertRepositories(read)
  await verifyBatchWriterPins(read, expected, await livePins(read))
  const reasons = await overlapReasons(read, ownedHead, ownedStage, ownedPull, scope)
  const historyReasons = await writerHistory(read, runId, runNumber, writerMaster, event)
  reasons.push(...historyReasons)
  const liveAfter = await livePins(read)
  await verifyBatchWriterPins(read, expected, liveAfter)
  if (typeof onLivePins === 'function') onLivePins({ master: liveAfter[0], dev: liveAfter[1], source: liveAfter[2] })
  return {status:reasons.length ? 'held' : 'clear', historyVerified:historyReasons.length === 0, reasons}
}

const pageIdPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const guidesLockPathPattern = /^shared-docs\/guides\/pages\/([a-z0-9]+(?:-[a-z0-9]+)*)\/lock\.yaml$/
const publishedSnapshotPath = 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'
const activeStatePath = 'generated/en/manifests/shared-pages/guides/active.json'
const publicationManifestPath = 'generated/en/manifests/shared-pages/guides/_publication.json'
const tocGuidesDir = 'toc/en/guides'
const tocYamlFilePattern = /^[A-Za-z0-9._-]+\.ya?ml$/
const validTocChannels = new Set(['current', 'next', 'retire-in-next'])

function tocRecordIdEn(pageId) {
  return 'toc' + createHash('sha256').update(`guides-record:en:${pageId}`).digest('hex').slice(0, 24)
}

function stripYamlComment(line) {
  let quote = null
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quote) {
      if (ch === '\\' && quote === '"') { i++; continue }
      if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"') { quote = ch; continue }
    if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i)
  }
  return line
}

function unquoteYamlScalar(raw) {
  const value = raw.trim()
  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).replaceAll("''", "'")
  }
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    return value.slice(1, -1).replace(/\\(["\\])/g, '$1')
  }
  return value
}

function parseFlowMapping(raw) {
  const text = raw.trim()
  check(text.startsWith('{') && text.endsWith('}'), 'INVALID_MASTER_TOC_YAML')
  const inner = text.slice(1, -1)
  const parts = []
  let start = 0, depth = 0, quote = null
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i]
    if (quote) {
      if (ch === '\\' && quote === '"') { i++; continue }
      if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"') { quote = ch; continue }
    if (ch === '[' || ch === '{') { depth++; continue }
    if (ch === ']' || ch === '}') { depth--; check(depth >= 0, 'INVALID_MASTER_TOC_YAML'); continue }
    if (ch === ',' && depth === 0) { parts.push(inner.slice(start, i)); start = i + 1 }
  }
  check(depth === 0 && quote === null, 'INVALID_MASTER_TOC_YAML')
  parts.push(inner.slice(start))
  const out = {}
  for (const part of parts) {
    const trimmed = part.trim()
    if (!trimmed) continue
    let colon = -1, q = null
    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i]
      if (q) { if (ch === '\\' && q === '"') { i++; continue } if (ch === q) q = null; continue }
      if (ch === "'" || ch === '"') { q = ch; continue }
      if (ch === ':') { colon = i; break }
    }
    check(colon > 0, 'INVALID_MASTER_TOC_YAML')
    const key = unquoteYamlScalar(trimmed.slice(0, colon))
    const val = trimmed.slice(colon + 1).trim()
    out[key] = val.startsWith('[') || val.startsWith('{') ? val : unquoteYamlScalar(val)
  }
  return out
}

function parseTargetValue(raw) {
  const val = unquoteYamlScalar(raw)
  check(val === 'saas' || val === 'paas' || val === 'byoc', 'INVALID_MASTER_TOC_YAML')
  return val === 'byoc' ? 'paas' : val
}

function parseTargetsList(raw) {
  const trimmed = String(raw).trim()
  check(trimmed.startsWith('[') && trimmed.endsWith(']'), 'INVALID_MASTER_TOC_YAML')
  const inner = trimmed.slice(1, -1).trim()
  check(inner.length > 0, 'INVALID_MASTER_TOC_YAML')
  const targets = new Set()
  for (const part of inner.split(',')) {
    targets.add(parseTargetValue(part))
  }
  return targets
}

function intersectTargetSets(parent, own) {
  if (!own) return new Set(parent)
  const out = new Set()
  for (const t of own) {
    if (parent.has(t)) out.add(t)
  }
  return out
}

function viewsForTocChannel(channel) {
  if (channel === 'next') return ['next']
  if (channel === 'retire-in-next') return ['current']
  return ['current', 'next']
}

function parseTocIndexSpec(text) {
  const defaultMainTargets = ['saas', 'paas']
  const defaultReleasesTargets = ['saas']
  const sections = []
  let mode = null // 'sections' | 'extra_sidebars' | null
  let currentSection = null
  let inReleasesSidebar = false
  let releasesEntry = null
  let collectingTargetsFor = null // { owner, keyIndent, items }

  const finishCollectingTargets = () => {
    if (!collectingTargetsFor) return
    check(collectingTargetsFor.items.size > 0, 'INVALID_MASTER_TOC_YAML')
    collectingTargetsFor.owner.targets = new Set(collectingTargetsFor.items)
    collectingTargetsFor = null
  }

  const flushSection = () => {
    finishCollectingTargets()
    if (!currentSection) return
    check(typeof currentSection.file === 'string' && tocYamlFilePattern.test(currentSection.file), 'INVALID_MASTER_TOC_YAML')
    sections.push({
      file: currentSection.file,
      index: currentSection.index || null,
      channel: currentSection.channel || 'current',
      targets: currentSection.targets ? new Set(currentSection.targets) : new Set(defaultMainTargets),
      isExtraSidebar: false,
    })
    currentSection = null
  }

  for (const rawLine of text.split(/\r?\n/)) {
    const line = stripYamlComment(rawLine).replace(/\s+$/, '')
    if (!line.trim()) continue
    const indent = line.length - line.trimStart().length
    const trimmed = line.trim()

    if (collectingTargetsFor) {
      if (indent > collectingTargetsFor.keyIndent && (trimmed.startsWith('- ') || trimmed === '-')) {
        const itemRaw = trimmed.slice(2).trim()
        check(itemRaw.length > 0, 'INVALID_MASTER_TOC_YAML')
        collectingTargetsFor.items.add(parseTargetValue(itemRaw))
        continue
      }
      if (indent === collectingTargetsFor.keyIndent && trimmed.startsWith('- ') && collectingTargetsFor.allowSameIndent) {
        const itemRaw = trimmed.slice(2).trim()
        check(itemRaw.length > 0, 'INVALID_MASTER_TOC_YAML')
        collectingTargetsFor.items.add(parseTargetValue(itemRaw))
        continue
      }
      finishCollectingTargets()
    }

    if (indent === 0) {
      flushSection()
      inReleasesSidebar = false
      mode = trimmed === 'sections:' ? 'sections' : trimmed === 'extra_sidebars:' ? 'extra_sidebars' : null
      continue
    }

    if (mode === 'sections') {
      if (trimmed.startsWith('- ') || trimmed === '-') {
        flushSection()
        const rest = trimmed.slice(2).trim()
        if (rest.startsWith('{')) {
          const map = parseFlowMapping(rest)
          check(typeof map.file === 'string' && tocYamlFilePattern.test(map.file), 'INVALID_MASTER_TOC_YAML')
          if (map.channel) check(validTocChannels.has(map.channel), 'INVALID_MASTER_TOC_YAML')
          sections.push({
            file: map.file,
            index: typeof map.index === 'string' && map.index ? map.index : null,
            channel: map.channel || 'current',
            targets: map.targets ? parseTargetsList(map.targets) : new Set(defaultMainTargets),
            isExtraSidebar: false,
          })
          continue
        }
        currentSection = { file: null, index: null, channel: 'current', targets: null }
        if (!rest) continue
        const kv = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(rest)
        if (!kv) continue
        const [, key, valRaw] = kv
        if (key === 'file') currentSection.file = unquoteYamlScalar(valRaw)
        else if (key === 'index') currentSection.index = unquoteYamlScalar(valRaw) || null
        else if (key === 'channel') {
          const ch = unquoteYamlScalar(valRaw)
          check(validTocChannels.has(ch), 'INVALID_MASTER_TOC_YAML')
          currentSection.channel = ch
        } else if (key === 'targets') {
          if (valRaw.trim()) currentSection.targets = parseTargetsList(valRaw)
          else collectingTargetsFor = { owner: currentSection, keyIndent: indent + 2, allowSameIndent: true, items: new Set() }
        }
        continue
      }
      if (!currentSection) continue
      const kv = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(trimmed)
      if (!kv) continue
      const [, key, valRaw] = kv
      if (key === 'file') currentSection.file = unquoteYamlScalar(valRaw)
      else if (key === 'index') currentSection.index = unquoteYamlScalar(valRaw) || null
      else if (key === 'channel') {
        const ch = unquoteYamlScalar(valRaw)
        check(validTocChannels.has(ch), 'INVALID_MASTER_TOC_YAML')
        currentSection.channel = ch
      } else if (key === 'targets') {
        if (valRaw.trim()) currentSection.targets = parseTargetsList(valRaw)
        else collectingTargetsFor = { owner: currentSection, keyIndent: indent, allowSameIndent: true, items: new Set() }
      }
      continue
    }

    if (mode === 'extra_sidebars') {
      if (trimmed.startsWith('releasesSidebar:')) {
        check(/^releasesSidebar:(?:\s|$)/.test(trimmed), 'INVALID_MASTER_TOC_YAML')
        const rhs = trimmed.slice('releasesSidebar:'.length).trim()
        if (rhs.startsWith('{')) {
          const map = parseFlowMapping(rhs)
          check(typeof map.file === 'string' && tocYamlFilePattern.test(map.file), 'INVALID_MASTER_TOC_YAML')
          releasesEntry = {
            file: map.file,
            index: null,
            channel: 'current',
            targets: map.targets ? parseTargetsList(map.targets) : new Set(defaultReleasesTargets),
            isExtraSidebar: true,
          }
          inReleasesSidebar = false
        } else if (rhs.length > 0) {
          const file = unquoteYamlScalar(rhs)
          check(
            file.length > 0 &&
              file !== 'index.yaml' &&
              !file.includes('/') &&
              !file.includes('\\') &&
              !file.includes('..') &&
              /^[a-z0-9][a-z0-9._-]*\.yaml$/.test(file),
            'INVALID_MASTER_TOC_YAML',
          )
          releasesEntry = {
            file,
            index: null,
            channel: 'current',
            targets: new Set(defaultReleasesTargets),
            isExtraSidebar: true,
          }
          inReleasesSidebar = false
        } else {
          inReleasesSidebar = true
          releasesEntry = { file: null, index: null, channel: 'current', targets: null, isExtraSidebar: true }
        }
        continue
      }
      if (indent <= 2) { inReleasesSidebar = false; continue }
      if (inReleasesSidebar && releasesEntry) {
        const kv = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(trimmed)
        if (!kv) continue
        const [, key, valRaw] = kv
        if (key === 'file') releasesEntry.file = unquoteYamlScalar(valRaw)
        else if (key === 'targets') {
          if (valRaw.trim()) releasesEntry.targets = parseTargetsList(valRaw)
          else collectingTargetsFor = { owner: releasesEntry, keyIndent: indent, allowSameIndent: true, items: new Set() }
        }
      }
    }
  }
  flushSection()
  if (releasesEntry) {
    check(typeof releasesEntry.file === 'string' && tocYamlFilePattern.test(releasesEntry.file), 'INVALID_MASTER_TOC_YAML')
    sections.push({
      file: releasesEntry.file,
      index: null,
      channel: 'current',
      targets: releasesEntry.targets ? new Set(releasesEntry.targets) : new Set(defaultReleasesTargets),
      isExtraSidebar: true,
    })
  }
  check(sections.length > 0, 'INVALID_MASTER_TOC_YAML')
  return { sections }
}

/** Zero-dependency parser for toc/en/guides/*.yaml returning mounted page channels and visibility. */
function parseMasterTocMounts(filesByName) {
  check(filesByName instanceof Map && filesByName.has('index.yaml'), 'INVALID_MASTER_TOC_YAML')
  const { sections } = parseTocIndexSpec(filesByName.get('index.yaml'))
  const referencedFiles = sections.map(s => s.file)
  const referencedSet = new Set(['index.yaml', ...referencedFiles])
  for (const file of referencedFiles) check(filesByName.has(file), 'TOC_INDEX_FILE_MISMATCH')
  for (const file of filesByName.keys()) check(referencedSet.has(file), 'TOC_INDEX_FILE_MISMATCH')

  const mountsByPage = new Map()
  const slotsByTargetPage = new Map()
  const recordPage = (page, channel, hidden, targets, navOnly = false, node = {}) => {
    const keys = ['feature', 'retired_by'].filter(key => Object.hasOwn(node, key))
    const binding = keys[0]
    if (binding) {
      check(keys.length === 1 && !navOnly && !node.explicitChannel && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(node[binding]), 'INVALID_MASTER_TOC_YAML')
    }
    check(pageIdPattern.test(page), 'INVALID_MASTER_TOC_YAML')
    check(validTocChannels.has(channel), 'INVALID_MASTER_TOC_YAML')
    const normalizedTargets = targets instanceof Set ? new Set(targets) : new Set(targets || ['saas', 'paas'])
    const isHidden = Boolean(hidden)
    const isNavOnly = Boolean(navOnly)
    const mount = { channel, hidden: isHidden, navOnly: isNavOnly, targets: normalizedTargets, binding, id: binding ? node[binding] : undefined }
    const priorMount = mountsByPage.get(page)?.[0]
    if (priorMount) check(priorMount.binding === binding && priorMount.id === mount.id, 'CONFLICTING_MASTER_TOC_PAGE')
    for (const target of normalizedTargets) {
      const slotKey = `${target}:${page}`
      const priorMounts = slotsByTargetPage.get(slotKey) ?? []
      for (const prior of priorMounts) {
        if (prior.hidden || isHidden) {
          throw new Error('CONFLICTING_MASTER_TOC_PAGE')
        }
        const priorViews = viewsForTocChannel(prior.channel)
        const candViews = viewsForTocChannel(channel)
        if (priorViews.some(view => candViews.includes(view))) {
          throw new Error('DUPLICATE_MASTER_TOC_PAGE')
        }
      }
      priorMounts.push(mount)
      slotsByTargetPage.set(slotKey, priorMounts)
    }
    const pageMounts = mountsByPage.get(page) ?? []
    pageMounts.push(mount)
    mountsByPage.set(page, pageMounts)
  }

  for (const section of sections) {
    if (section.index) {
      recordPage(section.index, section.channel, false, section.targets, false)
    }
    const text = filesByName.get(section.file)
    const rootTargets = new Set(section.targets)
    const rootChannel = section.channel
    // Stack frames: { kind, indent, channel, parentTargets, ownTargets, targets, page?, index?, indexRecorded?, hidden?, navOnly?, collectingTargets?, targetsKeyIndent? }
    const stack = []
    const finalizeTargets = frame => {
      if (!frame || !frame.collectingTargets) return
      check(frame.ownTargets && frame.ownTargets.size > 0, 'INVALID_MASTER_TOC_YAML')
      frame.targets = intersectTargetSets(frame.parentTargets, frame.ownTargets)
      frame.collectingTargets = false
      frame.targetsKeyIndent = null
    }
    const flushGroupIndexIfPending = frame => {
      if (frame && frame.kind === 'group' && frame.index && !frame.indexRecorded) {
        finalizeTargets(frame)
        recordPage(frame.index, frame.channel, frame.hidden, frame.targets, frame.navOnly)
        frame.indexRecorded = true
      }
    }
    const flushFrame = frame => {
      finalizeTargets(frame)
      if (frame.kind === 'page' && frame.page) {
        recordPage(frame.page, frame.channel, frame.hidden, frame.targets, frame.navOnly, frame)
      } else if (frame.kind === 'group' && frame.index && !frame.indexRecorded) {
        recordPage(frame.index, frame.channel, frame.hidden, frame.targets, frame.navOnly)
        frame.indexRecorded = true
      }
    }
    const inheritedChannel = () => {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].kind === 'group') return stack[i].channel
      }
      return rootChannel
    }
    const inheritedTargets = () => {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].kind === 'group') {
          finalizeTargets(stack[i])
          return new Set(stack[i].targets)
        }
      }
      return new Set(rootTargets)
    }
    for (const rawLine of text.split(/\r?\n/)) {
      const line = stripYamlComment(rawLine).replace(/\s+$/, '')
      if (!line.trim()) continue
      const indent = line.length - line.trimStart().length
      const trimmed = line.trim()
      if (indent === 0 && (trimmed === 'pages:' || trimmed.startsWith('schema_version:'))) continue

      const top = stack[stack.length - 1]
      if (top && top.collectingTargets) {
        if (indent >= top.targetsKeyIndent && indent > top.indent && (trimmed.startsWith('- ') || trimmed === '-')) {
          const itemRaw = trimmed.slice(2).trim()
          check(itemRaw.length > 0, 'INVALID_MASTER_TOC_YAML')
          top.ownTargets.add(parseTargetValue(itemRaw))
          continue
        }
        finalizeTargets(top)
      }

      if (trimmed.startsWith('- ') || trimmed === '-') {
        while (stack.length > 0 && stack[stack.length - 1].indent >= indent) {
          flushFrame(stack.pop())
        }
        const rest = trimmed.slice(2).trim()
        const parentChannel = inheritedChannel()
        const parentTargets = inheritedTargets()
        if (rest.startsWith('{')) {
          const map = parseFlowMapping(rest)
          const ownTargets = map.targets ? parseTargetsList(map.targets) : null
          const nodeTargets = intersectTargetSets(parentTargets, ownTargets)
          const navOnly = map.nav_only === 'true'
          if (typeof map.page === 'string' && map.page) {
            recordPage(map.page, map.channel || parentChannel, map.status === 'hidden', nodeTargets, navOnly, { ...map, explicitChannel: Object.hasOwn(map, 'channel') })
          } else if (typeof map.group === 'string' && typeof map.index === 'string' && map.index) {
            recordPage(map.index, map.channel || parentChannel, map.status === 'hidden', nodeTargets, navOnly)
          }
          continue
        }
        const kv = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(rest)
        if (!kv) {
          const slug = unquoteYamlScalar(rest)
          if (slug) recordPage(slug, parentChannel, false, parentTargets, false)
          continue
        }
        const [, key, valRaw] = kv
        const val = unquoteYamlScalar(valRaw)
        const frame = {
          kind: key === 'group' ? 'group' : key === 'page' ? 'page' : (key === 'link' || key === 'label') ? 'link' : 'other',
          indent,
          channel: parentChannel,
          parentTargets,
          ownTargets: null,
          targets: new Set(parentTargets),
          page: key === 'page' ? val : null,
          index: null,
          indexRecorded: false,
          hidden: false,
          navOnly: false,
          collectingTargets: false,
          targetsKeyIndent: null,
        }
        if (key === 'channel' && val) {
          check(validTocChannels.has(val), 'INVALID_MASTER_TOC_YAML')
          frame.channel = val
          frame.explicitChannel = true
        } else if (key === 'feature' || key === 'retired_by') {
          frame[key] = val
        } else if (key === 'targets') {
          if (valRaw.trim()) {
            frame.ownTargets = parseTargetsList(valRaw)
            frame.targets = intersectTargetSets(parentTargets, frame.ownTargets)
          } else {
            frame.collectingTargets = true
            frame.ownTargets = new Set()
            frame.targetsKeyIndent = indent + 2
          }
        } else if (key === 'status' && val === 'hidden') {
          frame.hidden = true
        } else if (key === 'nav_only' && val === 'true') {
          frame.navOnly = true
        }
        stack.push(frame)
        continue
      }

      while (stack.length > 0 && stack[stack.length - 1].indent >= indent) {
        flushFrame(stack.pop())
      }
      const current = stack[stack.length - 1]
      if (!current) continue
      const kv = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(trimmed)
      if (!kv) continue
      const [, key, valRaw] = kv
      const val = unquoteYamlScalar(valRaw)
      if (key === 'pages') {
        flushGroupIndexIfPending(current)
      } else if (key === 'channel' && val) {
        check(validTocChannels.has(val), 'INVALID_MASTER_TOC_YAML')
        current.channel = val
        current.explicitChannel = true
      } else if (key === 'feature' || key === 'retired_by') {
        check(!Object.hasOwn(current, key), 'INVALID_MASTER_TOC_YAML')
        current[key] = val
      } else if (key === 'targets') {
        if (valRaw.trim()) {
          current.ownTargets = parseTargetsList(valRaw)
          current.targets = intersectTargetSets(current.parentTargets, current.ownTargets)
        } else {
          current.collectingTargets = true
          current.ownTargets = new Set()
          current.targetsKeyIndent = indent
        }
      } else if (key === 'status') {
        if (val === 'hidden') current.hidden = true
      } else if (key === 'nav_only') {
        if (val === 'true') current.navOnly = true
      } else if (key === 'page' && val) {
        current.kind = 'page'
        current.page = val
      } else if (key === 'index' && current.kind === 'group' && val) {
        current.index = val
      }
    }
    while (stack.length > 0) flushFrame(stack.pop())
  }

  return mountsByPage
}

export function parseMasterTocPages(filesByName, stages = new Map()) {
  return resolveMasterTocPages(parseMasterTocMounts(filesByName), stages)
}

function resolveMasterTocPages(mountsByPage, stages) {
  const pages = new Map()
  for (const [page, mounts] of mountsByPage) {
    const { binding, id } = mounts[0]
    if (binding) {
      const stage = stages.get(id)
      check(stage === 'current' || stage === 'next', 'FEATURE_UNKNOWN_ID')
      const retired = binding === 'retired_by'
      pages.set(page, {
        channel: retired && stage === 'next' ? 'retire-in-next' : stage,
        hidden: (retired && stage === 'current') || mounts.every(m => m.hidden),
      })
      continue
    }
    const active = mounts.filter(m => !m.hidden)
    if (active.length === 0) {
      pages.set(page, { channel: mounts[0]?.channel ?? 'current', hidden: true })
      continue
    }
    const hasCurrent = active.some(m => m.channel === 'current')
    const hasNext = active.some(m => m.channel === 'next')
    const hasRetire = active.some(m => m.channel === 'retire-in-next')
    const hasNonNavOnlyRetire = active.some(m => m.channel === 'retire-in-next' && !m.navOnly)
    let channel = 'current'
    if (hasNext && !hasCurrent && !hasRetire) {
      channel = 'next'
    } else if (hasNonNavOnlyRetire && !hasCurrent && !hasNext) {
      channel = 'retire-in-next'
    }
    pages.set(page, { channel, hidden: false })
  }
  return pages
}

async function readMasterTocTree(read, master) {
  const commitObj = await read(zdoc, `/git/commits/${master}`)
  check(sha(commitObj?.tree?.sha), 'INVALID_MASTER_COMMIT')
  let treeSha = commitObj.tree.sha
  for (const segment of tocGuidesDir.split('/')) {
    const tree = await read(zdoc, `/git/trees/${treeSha}`)
    check(tree && Array.isArray(tree.tree) && tree.truncated !== true, 'INVALID_MASTER_TREE')
    const matches = tree.tree.filter(entry => entry?.path === segment)
    check(matches.length === 1 && matches[0].type === 'tree' && sha(matches[0].sha), 'MASTER_TOC_MISSING')
    treeSha = matches[0].sha
  }
  const tocTree = await read(zdoc, `/git/trees/${treeSha}`)
  check(tocTree && Array.isArray(tocTree.tree) && tocTree.truncated !== true, 'INVALID_MASTER_TREE')
  const filesByName = new Map()
  for (const entry of tocTree.tree) {
    if (!entry || typeof entry.path !== 'string' || !/\.ya?ml$/i.test(entry.path)) continue
    check(tocYamlFilePattern.test(entry.path) && entry.type === 'blob' && entry.mode === '100644' && sha(entry.sha), 'INVALID_MASTER_TOC_BLOB')
    if (entry.size !== undefined) check(positive(entry.size) && entry.size <= 256 * 1024, 'INVALID_MASTER_TOC_BLOB')
    const blob = await read(zdoc, `/git/blobs/${entry.sha}`)
    check(blob?.sha === entry.sha && blob.encoding === 'base64' && positive(blob.size) && blob.size <= 256 * 1024 &&
      typeof blob.content === 'string', 'INVALID_MASTER_TOC_BLOB')
    const bytes = Buffer.from(blob.content, 'base64')
    const oid = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
    check(bytes.length === blob.size && blob.sha === oid, 'INVALID_MASTER_TOC_BYTES')
    filesByName.set(entry.path, new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  }
  // This job runs before dependency installation. Read only the referenced
  // declarations from the same Git tree as the TOC, once per feature.
  const mounts = parseMasterTocMounts(filesByName)
  const stages = new Map()
  for (const [first] of mounts.values()) {
    if (!first.binding || stages.has(first.id)) continue
    const bytes = await readDevTreeBlob(read, master, 'releases/features/' + first.id + '.yaml', 256 * 1024, true)
    check(bytes, 'FEATURE_UNKNOWN_ID')
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    stages.set(first.id, readFeatureStage(text, first.id))
  }
  return resolveMasterTocPages(mounts, stages)
}

// The schema gate owns full YAML validation. This zero-dependency preflight
// accepts plain top-level fields and flow maps, and never guesses a stage.
export function readFeatureStage(text, expectedId) {
  const lines = text.split(/\r?\n/).map(stripYamlComment)
  const source = lines.join('\n').trim()
  const fields = source.startsWith('{') ? parseFlowMapping(source) : {}
  if (!source.startsWith('{')) {
    for (const line of lines) {
      const match = /^(id|stage):[ \t]*(.*)$/.exec(line)
      if (!match) continue
      check(!Object.hasOwn(fields, match[1]), 'INVALID_MASTER_FEATURE')
      fields[match[1]] = unquoteYamlScalar(match[2])
    }
  }
  check(fields.id === expectedId && ['current', 'next'].includes(fields.stage), 'INVALID_MASTER_FEATURE')
  return fields.stage
}

function computeGuidesUnitKey(pageIds) {
  const subjects = [...pageIds].sort().map(pageId => ({ group: 'guides', kind: 'guides-page', pageId }))
  const digest = createHash('sha256').update(JSON.stringify(subjects)).digest('hex')
  return 'guides:' + digest
}

function computePageTargetRef(pageId) {
  const unitKey = computeGuidesUnitKey([pageId])
  return 'shared-update/' + createHash('sha256').update(JSON.stringify({ kind: 'remote-unit', unitKey })).digest('hex')
}

const lifecycleMaxAgeMs = 36 * 60 * 60 * 1000
const lifecycleFutureSkewMs = 5 * 60 * 1000

async function readDevTreeBlob(read, commit, path, maxBytes, optional = false) {
  const segments = path.split('/')
  check(segments.length > 0 && segments.every(seg => seg.length > 0 && seg !== '.' && seg !== '..'), 'INVALID_DEV_BLOB_PATH')
  const commitObj = await read(zdoc, `/git/commits/${commit}`)
  check(sha(commitObj?.tree?.sha), 'INVALID_DEV_COMMIT')
  let treeSha = commitObj.tree.sha
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i]
    const isLeaf = i === segments.length - 1
    const tree = await read(zdoc, `/git/trees/${treeSha}`)
    check(tree && Array.isArray(tree.tree) && tree.truncated !== true, 'INVALID_DEV_TREE')
    const matches = tree.tree.filter(entry => entry?.path === segment)
    if (matches.length === 0) {
      if (optional) return null
      throw new Error('DEV_BLOB_MISSING')
    }
    check(matches.length === 1, 'INVALID_DEV_TREE')
    const entry = matches[0]
    if (!isLeaf) {
      check(entry.type === 'tree' && sha(entry.sha), 'INVALID_DEV_TREE')
      treeSha = entry.sha
      continue
    }
    check(entry.type === 'blob' && entry.mode === '100644' && sha(entry.sha), 'INVALID_DEV_BLOB')
    if (entry.size !== undefined) check(positive(entry.size) && entry.size <= maxBytes, 'INVALID_DEV_BLOB')
    const blob = await read(zdoc, `/git/blobs/${entry.sha}`)
    check(blob?.sha === entry.sha && blob.encoding === 'base64' && positive(blob.size) && blob.size <= maxBytes &&
      typeof blob.content === 'string', 'INVALID_DEV_BLOB')
    const bytes = Buffer.from(blob.content, 'base64')
    const oid = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
    check(bytes.length === blob.size && blob.sha === oid, 'INVALID_DEV_BYTES')
    return bytes
  }
  throw new Error('INVALID_DEV_BLOB')
}

async function readDevJson(read, commit, path, maxBytes, optional = false) {
  const bytes = await readDevTreeBlob(read, commit, path, maxBytes, optional)
  if (bytes === null) return null
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
}

/** Read-only discovery of open writer-owned shared-update PRs whose pages are proven retired on dev. */
export async function findRetiredOpenPulls({ token, read = githubReader(token), dev: expectedDev, master: expectedMaster, nowMs = Date.now(), env = process.env } = {}) {
  await assertRepositories(read)
  const dev = expectedDev ?? await branch(read, zdoc, 'dev')
  check(sha(dev), 'INVALID_BRANCH_REF')
  const rawTocSource = env?.GUIDES_TOC_SOURCE === undefined ? '' : String(env.GUIDES_TOC_SOURCE).trim()
  if (rawTocSource !== '') check(rawTocSource === 'git' || rawTocSource === 'feishu', 'INVALID_GUIDES_TOC_SOURCE')

  let controlPlaneSource = rawTocSource === 'git' ? 'git-toc' : rawTocSource === 'feishu' ? 'feishu-snapshot' : null
  let master = expectedMaster ?? null
  let probedSnapshotBytes
  if (controlPlaneSource === null) {
    probedSnapshotBytes = await readDevTreeBlob(read, dev, publishedSnapshotPath, 16 * 1024 * 1024, true)
    if (probedSnapshotBytes !== null) {
      controlPlaneSource = 'feishu-snapshot'
    } else {
      master = expectedMaster ?? await branch(read, zdoc, 'master')
      check(sha(master), 'INVALID_BRANCH_REF')
      const tocIndexBytes = await readDevTreeBlob(read, master, `${tocGuidesDir}/index.yaml`, 256 * 1024, true)
      if (tocIndexBytes !== null) {
        controlPlaneSource = 'git-toc'
      } else {
        throw new Error('DEV_BLOB_MISSING')
      }
    }
  }

  let snapshot = null
  let tocPages = null
  let activeState = null
  let publicationManifest = null
  let open = null

  if (controlPlaneSource === 'git-toc') {
    if (!master) {
      master = await branch(read, zdoc, 'master')
      check(sha(master), 'INVALID_BRANCH_REF')
    }
    const [loadedToc, pubJson, activeJson, optionalSnapshot, openList] = await Promise.all([
      readMasterTocTree(read, master),
      readDevJson(read, dev, publicationManifestPath, 16 * 1024 * 1024, true),
      readDevJson(read, dev, activeStatePath, 4 * 1024 * 1024, true),
      probedSnapshotBytes !== undefined
        ? Promise.resolve(probedSnapshotBytes ? JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(probedSnapshotBytes)) : null)
        : readDevJson(read, dev, publishedSnapshotPath, 16 * 1024 * 1024, true),
      openPulls(read),
    ])
    tocPages = loadedToc
    publicationManifest = pubJson
    activeState = activeJson
    snapshot = optionalSnapshot
    open = openList
  } else {
    const [snapshotJson, activeJson, openList] = await Promise.all([
      probedSnapshotBytes !== undefined
        ? Promise.resolve(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(probedSnapshotBytes)))
        : readDevJson(read, dev, publishedSnapshotPath, 16 * 1024 * 1024, false),
      readDevJson(read, dev, activeStatePath, 4 * 1024 * 1024, true),
      openPulls(read),
    ])
    snapshot = snapshotJson
    activeState = activeJson
    open = openList
    check(snapshot && typeof snapshot === 'object' && !Array.isArray(snapshot) && Array.isArray(snapshot.records), 'INVALID_DEV_SNAPSHOT')
    const generatedMs = typeof snapshot.generated_at === 'string' ? Date.parse(snapshot.generated_at) : Number.NaN
    check(Number.isFinite(generatedMs), 'MISSING_OBSERVATION_TIME')
    check(generatedMs <= nowMs + lifecycleFutureSkewMs, 'FUTURE_OBSERVATION')
    check(nowMs - generatedMs <= lifecycleMaxAgeMs, 'STALE_OBSERVATION')
    check(snapshot.retired_shared_pages === undefined || Array.isArray(snapshot.retired_shared_pages), 'INVALID_DEV_SNAPSHOT')
  }

  const retiredSharedSet = new Set([
    ...(Array.isArray(snapshot?.retired_shared_pages)
      ? snapshot.retired_shared_pages.filter(id => typeof id === 'string' && pageIdPattern.test(id))
      : []),
    ...(Array.isArray(publicationManifest?.retired_shared_pages)
      ? publicationManifest.retired_shared_pages.filter(id => typeof id === 'string' && pageIdPattern.test(id))
      : []),
    ...(Array.isArray(publicationManifest?.retired_pages)
      ? publicationManifest.retired_pages
          .map(entry => (entry && typeof entry === 'object' ? entry.page : null))
          .filter(id => typeof id === 'string' && pageIdPattern.test(id))
      : []),
  ])
  check(activeState === null || (typeof activeState === 'object' && !Array.isArray(activeState) && Array.isArray(activeState.pages)), 'INVALID_ACTIVE_STATE')
  const activePageSet = new Set()
  const activeRecordByPage = new Map()
  if (activeState !== null) {
    for (const entry of activeState.pages) {
      check(entry && typeof entry === 'object' && typeof entry.page === 'string' && pageIdPattern.test(entry.page), 'INVALID_ACTIVE_STATE')
      activePageSet.add(entry.page)
      if (typeof entry.record === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(entry.record)) {
        activeRecordByPage.set(entry.page, entry.record)
      }
    }
  }
  const candidatePulls = []
  const referencedPageIds = new Set()
  for (const pr of open) {
    if (pr.base?.repo?.id !== zdocId || pr.head?.repo?.id !== zdocId || pr.base.ref !== 'master') continue
    if (!pr.head.ref.startsWith('shared-update/') || pr.user?.id !== 41898282) continue
    const detail = await read(zdoc, `/pulls/${pr.number}`)
    check(pullKey(detail) === pullKey(pr), 'OPEN_PR_CHANGED')
    if (!Number.isSafeInteger(detail.changed_files) || detail.changed_files < 1 || detail.changed_files > 64) continue
    const files = await list(read, `/pulls/${pr.number}/files`, 64)
    if (files.length !== detail.changed_files) continue
    const pageIds = []
    let allGuidesLocks = true
    for (const file of files) {
      const m = guidesLockPathPattern.exec(file.filename ?? '')
      if (!m || file.status !== 'modified' || file.previous_filename !== undefined) {
        allGuidesLocks = false
        break
      }
      pageIds.push(m[1])
    }
    if (!allGuidesLocks || new Set(pageIds).size !== pageIds.length) continue
    const sortedIds = [...pageIds].sort()
    const subjects = sortedIds.map(pageId => ({ kind: 'guides-page', group: 'guides', pageId }))
    const unitKey = computeGuidesUnitKey(sortedIds)
    if (!/^shared-update\/[0-9a-f]{64}$/.test(pr.head.ref)) continue
    for (const id of sortedIds) referencedPageIds.add(id)
    candidatePulls.push({
      number: pr.number,
      repositoryId: zdocId,
      baseRepositoryId: pr.base.repo.id,
      headRepositoryId: pr.head.repo.id,
      baseRef: pr.base.ref,
      headRef: pr.head.ref,
      head: pr.head.sha,
      state: 'open',
      draft: Boolean(pr.draft),
      actorId: pr.user.id,
      unitKey,
      subjects,
    })
  }
  const pages = []
  for (const pageId of [...referencedPageIds].sort()) {
    if (controlPlaneSource === 'git-toc') {
      const tocEntry = tocPages.get(pageId)
      if (tocEntry) {
        if (tocEntry.hidden) {
          pages.push({
            pageId,
            lifecycle: {
              state: 'unknown',
              reasons: ['NO_RECORD_NOT_DELETION'],
            },
          })
          continue
        }
        if (tocEntry.channel === 'retire-in-next') {
          pages.push({
            pageId,
            lifecycle: {
              state: 'retire',
              retireReason: 'retire-in-next',
              recordId: activeRecordByPage.get(pageId) ?? tocRecordIdEn(pageId),
              retainedSource: 'shared-page',
              reasons: [],
            },
          })
          continue
        }
        if (tocEntry.channel === 'current' || tocEntry.channel === 'next') {
          pages.push({
            pageId,
            lifecycle: {
              state: 'active',
              channel: tocEntry.channel,
              retainedSource: 'shared-page',
              reasons: [],
            },
          })
          continue
        }
      }
      const receiptBlob = await readDevTreeBlob(read, dev, `generated/en/manifests/shared-pages/guides/${pageId}.json`, 4 * 1024 * 1024, true)
      if (retiredSharedSet.has(pageId) && receiptBlob === null) {
        pages.push({
          pageId,
          lifecycle: {
            state: 'retire',
            retireReason: 'record-deleted',
            reasons: [],
          },
        })
        continue
      }
      pages.push({
        pageId,
        lifecycle: {
          state: 'unknown',
          reasons: ['NO_RECORD_NOT_DELETION'],
        },
      })
      continue
    }
    const matches = snapshot.records.filter(row => row?.slug === pageId || row?.shared_page?.page === pageId)
    if (matches.length === 1 && matches[0].release_channel === 'retire-in-next') {
      const row = matches[0]
      const validIdentity =
        row.source_kind === 'shared-page' &&
        row.placement_type === 'canonical' &&
        row.slug === pageId &&
        row.shared_page?.group === 'guides' &&
        row.shared_page?.page === pageId &&
        typeof row.table_id === 'string' && row.table_id.length > 0 && row.table_id.length <= 128 &&
        typeof row.record_id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(row.record_id)
      if (!validIdentity) {
        pages.push({
          pageId,
          lifecycle: {
            state: 'unknown',
            reasons: ['RECORD_IDENTITY_MISMATCH'],
          },
        })
        continue
      }
      pages.push({
        pageId,
        lifecycle: {
          state: 'retire',
          retireReason: 'retire-in-next',
          recordId: row.record_id,
          retainedSource: 'shared-page',
          reasons: [],
        },
      })
      continue
    }
    if (matches.length === 0 && retiredSharedSet.has(pageId) && !activePageSet.has(pageId)) {
      pages.push({
        pageId,
        lifecycle: {
          state: 'retire',
          retireReason: 'record-deleted',
          reasons: [],
        },
      })
      continue
    }
    if (matches.length === 1 && ['current', 'next'].includes(matches[0].release_channel)) {
      pages.push({
        pageId,
        lifecycle: {
          state: 'active',
          channel: matches[0].release_channel,
          retainedSource: 'shared-page',
          reasons: [],
        },
      })
      continue
    }
    pages.push({
      pageId,
      lifecycle: {
        state: 'unknown',
        reasons: ['NO_RECORD_NOT_DELETION'],
      },
    })
  }
  const retiredPageSet = new Set(pages.filter(p => p.lifecycle.state === 'retire').map(p => p.pageId))
  const hasRetiredPrs = candidatePulls.some(pr => pr.subjects.every(subject => retiredPageSet.has(subject.pageId)))
  return { dev, controlPlaneSource, pages, pulls: candidatePulls, hasRetiredPrs }
}

export async function discover({ token, read = githubReader(token), page: requestedPage, sourceSha: requestedSourceSha,
  ownedHead, ownedStage, ownedPull,
  runId = Number(process.env.GITHUB_RUN_ID), runNumber = Number(process.env.GITHUB_RUN_NUMBER) } = {}) {
  const targetPage = requestedPage && requestedPage.length > 0 ? requestedPage : page
  check(typeof targetPage === 'string' && targetPage.length <= 128 && pageIdPattern.test(targetPage), 'INVALID_PILOT_PAGE')
  const targetDirectory = `shared-docs/guides/pages/${targetPage}/`
  const targetLockFile = `${targetDirectory}lock.yaml`
  const scope = targetPage === page
    ? pilotScope
    : { directories: [targetDirectory], locks: new Set([targetLockFile]), targetRef: computePageTargetRef(targetPage) }
  await assertRepositories(read)
  const [master, dev, sourceHead] = await livePins(read)
  const sourceTarget = requestedSourceSha && requestedSourceSha.length > 0 ? requestedSourceSha : sourceHead
  check(sha(sourceTarget), 'INVALID_SOURCE_SHA')
  const [config, lock] = await Promise.all([configFile(read, master, 'shared-docs/guides/source.yaml'), configFile(read, master, targetLockFile)])
  // This dependency-free fixed-scope gate recognizes only the reviewed config/lock forms.
  check(/^schema_version: 1\nrepository: https:\/\/github\.com\/milvus-io\/milvus-docs\ntrack: v3\.0\.x\n?$/.test(config), 'UNRECOGNIZED_SOURCE_CONFIG')
  const match = /^schema_version: 1\ncurrent: ([a-f0-9]{40})\nnext: ([a-f0-9]{40})\n?$/.exec(lock)
  check(match && sha(match[1]) && sha(match[2]), 'UNRECOGNIZED_PAGE_LOCK')
  const [, current, next] = match
  const reasons = await overlapReasons(read, ownedHead, ownedStage, ownedPull, scope)
  const historyReasons = await writerHistory(read, runId, runNumber, master)
  reasons.push(...historyReasons)
  await assertAncestor(read, current, next)
  await assertAncestor(read, next, sourceTarget)
  if (sourceTarget !== sourceHead) await assertAncestor(read, sourceTarget, sourceHead)
  check(JSON.stringify([master, dev, sourceHead]) === JSON.stringify(await livePins(read)), 'DISCOVERY_PINS_CHANGED')
  // Even if the page file last changed earlier, its referenced fragments may have changed at the tip.
  return { schemaVersion: 1, page: targetPage, master, dev, sourceTrack: track, sourceHead, sourceTarget, current, next,
    historyVerified: historyReasons.length === 0, status: reasons.length ? 'held' : next === sourceTarget ? 'unchanged' : 'candidate', reasons }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const env = process.env
    if (process.argv.length === 3 && process.argv[2] === '--batch-history') {
      check(env.GITHUB_ACTIONS === 'true' && env.GITHUB_SERVER_URL === 'https://github.com' &&
        env.GITHUB_API_URL === 'https://api.github.com' && env.GITHUB_REPOSITORY === zdoc &&
        env.GITHUB_REPOSITORY_ID === String(zdocId) && env.GITHUB_REF === 'refs/heads/master' &&
        env.GITHUB_REF_PROTECTED === 'true' && env.GITHUB_WORKFLOW_SHA === env.GITHUB_SHA &&
        env.GITHUB_WORKFLOW_REF === zdoc + '/' + workflowPath + '@refs/heads/master' &&
        env.GITHUB_JOB === 'preview_batch' && env.GITHUB_RUN_ATTEMPT === '1', 'BATCH_WRITER_HISTORY_CONTEXT')
      const {historyVerified, reasons} = await inspectBatchWriterHistory({
        token:env.GH_TOKEN, master:env.GITHUB_SHA, event:env.GITHUB_EVENT_NAME
      })
      appendFileSync(env.GITHUB_OUTPUT, 'history_verified=' + historyVerified + '\n')
      appendFileSync(env.GITHUB_STEP_SUMMARY, historyVerified ? 'Earlier writer attempts verified.\n' :
        'Batch preparation paused (' + reasons.join(', ') + ').\n')
    } else if (process.argv.length === 3 && process.argv[2] === '--check-retired') {
      check(env.GITHUB_ACTIONS === 'true' && env.GITHUB_SERVER_URL === 'https://github.com' &&
        env.GITHUB_API_URL === 'https://api.github.com' && env.GITHUB_REPOSITORY === zdoc &&
        env.GITHUB_REPOSITORY_ID === String(zdocId) && env.GITHUB_REF === 'refs/heads/master' &&
        env.GITHUB_WORKFLOW_SHA === env.GITHUB_SHA &&
        env.GITHUB_WORKFLOW_REF === zdoc + '/' + workflowPath + '@refs/heads/master' &&
        ['discover', 'preview_batch'].includes(env.GITHUB_JOB) && env.GITHUB_RUN_ATTEMPT === '1', 'RETIREMENT_DISCOVERY_CONTEXT')
      const retired = await findRetiredOpenPulls({ token: env.GH_TOKEN, master: env.GITHUB_SHA, env })
      appendFileSync(env.GITHUB_OUTPUT, 'has_retired_prs=' + retired.hasRetiredPrs + '\n')
      if (retired.hasRetiredPrs) {
        appendFileSync(env.GITHUB_STEP_SUMMARY, 'Found open upstream-update PRs for retired pages.\n')
      }
    } else {
      check(process.argv.length === 2, 'DISCOVERY_INVALID_ARGUMENTS')
      console.log(JSON.stringify(await discover({
        token: env.GH_TOKEN,
        page: env.PILOT_PAGE || undefined,
        sourceSha: env.PILOT_SOURCE_SHA || undefined,
      })))
    }
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
