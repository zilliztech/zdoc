'use strict'

// Read-only observer for terminal publications on dev.
// Guides start at the validated merge or at the existing synchronized dev tip.
const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {parseArgs} = require('node:util')
const {firstParentDistance, git, listRunItems, maxBytes, readArchive, repository, requireThat, sha, validateRun} =
  require('./release-sync-evidence')
const {observeWriter} = require('./release-sync-writers')
const {RECONCILE_COMMIT_SUBJECT, RECONCILE_DERIVED_PATHS} = require('./regenerate-sync-candidate')

const workflow = '.github/workflows/sync-master-tooling-to-dev.yml'
const validationWorkflow = '.github/workflows/site-validation.yml'

function branchFor(master, runId) {
  return `automation/master-tooling-sync/${sha(master).slice(0, 12)}-${runId}-1`
}

function verifyReconciliation(cwd, candidate, merge, base, tooling) {
  const message = [RECONCILE_COMMIT_SUBJECT, 'Tooling-SHA: ' + tooling,
    'Dev-Baseline-SHA: ' + base, 'REST-Candidate-SHA: ' + merge].join('\n\n')
  requireThat(git(cwd, 'show', '-s', '--format=%B', candidate) === message, 'Unexpected reconciliation identity')

  // Raw records pair modes with NUL-delimited paths. Only regular JSON
  // files added or updated by the reconciliation phase are eligible.
  const changes = git(cwd, 'diff', '--raw', '-z', '--no-renames', merge, candidate, '--').split('\0')
  requireThat(changes.pop() === '' && changes.length > 0 && changes.length % 2 === 0, 'Missing reconciliation paths')
  for (let i = 0; i < changes.length; i += 2) {
    requireThat(/^:(000000|100644) 100644 /.test(changes[i]) && RECONCILE_DERIVED_PATHS.includes(changes[i + 1]),
      'Unexpected reconciliation paths or file modes')
  }
}

function verifyMerge(cwd, run, validation, merge) {
  // Regeneration can append one commit to the tooling merge. Site validation
  // and the outer dev merge must still match the final PR head.
  const candidate = sha(validation.head_sha)
  const parents = commit => git(cwd, 'show', '-s', '--format=%P', sha(commit)).split(' ')
  const head = parents(candidate)
  const inputs = head.length === 1 ? parents(head[0]) : head
  requireThat(inputs.length === 2, 'Expected a two-parent tooling merge')
  const [base, tooling] = inputs
  if (head.length === 1) verifyReconciliation(cwd, candidate, head[0], base, tooling)

  validateRun(validation, validationWorkflow, branchFor(tooling, run.id), ['workflow_dispatch'])
  requireThat(validation.workflow_id === 322625928, 'Unexpected site validation workflow ID')
  if (run.event !== 'workflow_dispatch') git(cwd, 'merge-base', '--is-ancestor', run.head_sha, tooling)
  git(cwd, 'merge-base', '--is-ancestor', tooling, 'refs/remotes/origin/master')

  requireThat(git(cwd, 'show', '-s', '--format=%P', sha(merge)) === base + ' ' + candidate,
    'Expected an exact validated tooling merge')
  requireThat(git(cwd, 'rev-parse', merge + '^{tree}') === git(cwd, 'rev-parse', candidate + '^{tree}'),
    'Merge tree differs from validated candidate')

  firstParentDistance(cwd, merge, git(cwd, 'rev-parse', 'refs/remotes/origin/dev'))
  return {runId: run.id, validationId: validation.id, head: run.head_sha, tooling,
    base, candidate, merge, final: merge}
}

function verifyPublication(cwd, {run, validation, receipt: r, stages}) {
  validateRun(run, workflow, 'master', ['push', 'schedule'])
  requireThat(r?.schema_version === 1 && r.repository === repository && r.workflow_path === workflow &&
    r.run_id === String(run.id) && r.run_attempt === '1' && r.event === run.event && r.head_sha === run.head_sha &&
    r.mode === 'git' && r.toc_source === 'git' && r.status === 'published', 'Receipt identity or status mismatch')
  const start = sha(r.dev_baseline_sha)
  let step
  if (stages?.merged === false) {
    git(cwd, 'merge-base', '--is-ancestor', run.head_sha, sha(r.master_sha))
    git(cwd, 'merge-base', '--is-ancestor', r.master_sha, 'refs/remotes/origin/master')
    git(cwd, 'merge-base', '--is-ancestor', r.master_sha, start)
    step = {runId: run.id, head: run.head_sha, tooling: r.master_sha, base: start}
  } else {
    step = verifyMerge(cwd, run, validation, start)
    requireThat(step.tooling === r.master_sha, 'Receipt tooling SHA mismatch')
  }
  let current = start
  for (const commit of [r.en_commit_sha, r.zh_commit_sha]) {
    if (commit === null) continue
    requireThat(git(cwd, 'show', '-s', '--format=%P', sha(commit)) === current, 'Unexpected commit between Guides checkpoints')
    current = commit
  }
  requireThat(current !== start && current === sha(r.result_sha), 'Final Guides commit mismatch')
  firstParentDistance(cwd, current, git(cwd, 'rev-parse', 'refs/remotes/origin/dev'))
  return {...step, final: current}
}

function plan(cwd, baseline, publications) {
  const dev = git(cwd, 'rev-parse', 'refs/remotes/origin/dev')
  const remaining = firstParentDistance(cwd, baseline, dev)
  const byBase = new Map()
  const unchanged = new Set()
  for (const step of publications) {
    if (step.noWrite === true) continue
    const distance = firstParentDistance(cwd, step.final, dev)
    if (distance >= remaining) continue
    if (step.base === step.final) {
      unchanged.add(step.base)
      continue
    }
    const existing = byBase.get(step.base)
    requireThat(!existing || (existing.runId === step.runId && existing.final === step.final), 'Conflicting evidence')
    byBase.set(step.base, step)
  }
  const steps = []
  let target = baseline
  while (byBase.has(target)) {
    const next = byBase.get(target)
    byBase.delete(target)
    steps.push(next)
    target = next.final
    unchanged.delete(target)
  }
  requireThat(!byBase.size && !unchanged.size, 'Evidence gap after ' + target + ' (missing run or unsupported writer)')
  return {action: steps.length ? 'fast-forward' : 'already-covered', baseline, target, dev, steps}
}

// Only the two new disposable repositories can participate. Borrow Git objects
// via alternates so a rehearsal never copies or pushes the real repository.
function rehearse(cwd, {baseline, target}) {
  const objects = git(cwd, 'rev-parse', '--path-format=absolute', '--git-path', 'objects')
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zdoc-release-'))
  const source = path.join(root, 'source.git')
  const destination = path.join(root, 'destination.git')
  const ref = 'refs/heads/release'
  const env = {PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: os.devNull,
    GIT_ALLOW_PROTOCOL: 'file'}
  const local = (...args) => execFileSync('git', ['-c', 'core.hooksPath=' + os.devNull, ...args],
    {cwd: root, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}).trim()
  try {
    requireThat(!/[\r\n]/.test(objects), 'Unexpected object path')
    for (const dir of [source, destination]) {
      local('init', '--bare', '--quiet', dir)
      fs.writeFileSync(path.join(dir, 'objects/info/alternates'), objects + '\n')
    }
    local('--git-dir', destination, 'update-ref', ref, sha(baseline))
    if (baseline !== target) local('--git-dir', source, 'push', destination, sha(target) + ':' + ref)
    const result = local('--git-dir', destination, 'rev-parse', ref)
    requireThat(result === target, 'Local read-back mismatch')
    return result
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
}

async function readReceipt(id, artifacts, download) {
  const {documents, artifact} = await readArchive(id, artifacts, `guides-git-publication-${id}-1`,
    {required: ['publication.json']}, download, 64 * 1024)
  return {receipt: documents.get('publication.json'), artifact}
}

function githubActions(endpoint, binary = false) {
  const data = execFileSync('gh', ['api', '--hostname', 'github.com', 'repos/' + repository + '/actions/' + endpoint],
    {maxBuffer: binary ? maxBytes : 4 * 1024 * 1024, timeout: 30000})
  return binary ? data : JSON.parse(data)
}

function siteValidation(get, branch) {
  const validations = get('workflows/site-validation.yml/runs?event=workflow_dispatch&branch=' + encodeURIComponent(branch))
  requireThat(validations.total_count === 1 && validations.workflow_runs.length === 1, 'Expected one exact site validation')
  return validations.workflow_runs[0]
}

function syncStages(run, get) {
  const jobs = listRunItems(get, run.id, 'jobs')
  const [job] = jobs
  requireThat(jobs.length === 1 && job.name === 'Merge exact master tooling into dev through a validated PR' &&
    job.run_id === run.id && job.head_sha === run.head_sha && job.run_attempt === 1 &&
    job.status === 'completed' && job.conclusion === 'success', 'Untrusted tooling sync job')
  function outcome(name) {
    const matches = job.steps.filter(step => step.name === name)
    requireThat(matches.length === 1 && matches[0].status === 'completed' &&
      ['success', 'skipped'].includes(matches[0].conclusion), 'Missing or failed sync step: ' + name)
    return matches[0].conclusion
  }
  const merged = outcome('Recheck dev identity and merge the validated PR') === 'success'
  requireThat(merged === (outcome('Dispatch exact-candidate site validation') === 'success') &&
    merged !== (outcome('Report already synchronized tooling') === 'success'), 'Inconsistent tooling sync steps')
  const guides = outcome('Validate and publish Git Guides')
  const uploaded = outcome('Retain Git Guides publication evidence') === 'success'
  requireThat(!uploaded || guides === 'success', 'Inconsistent Guides publication steps')
  return {jobId: job.id, merged, guides, uploaded}
}

function githubPull(number) {
  return JSON.parse(execFileSync('gh', ['api', '--hostname', 'github.com', 'repos/' + repository + '/pulls/' + number],
    {maxBuffer: 4 * 1024 * 1024, timeout: 30000}))
}

// A missing artifact is never evidence of no write. Only the original job's
// explicit skipped upload can establish that the Guides step produced no commit.
function withoutGuides(cwd, run, stages, get, getPull) {
  requireThat(!stages.uploaded, 'Missing required Guides publication artifact')
  if (!stages.merged) return {runId: run.id, noWrite: true, stages}
  // The subject only locates a PR. Check GitHub's merge record, both Git
  // parents and the exact validated tree before trusting the boundary.
  const log = git(cwd, 'log', '--first-parent', '--merges', '--format=%H %s',
    '--fixed-strings', '--grep=-' + run.id + '-1', 'refs/remotes/origin/dev')
  const matches = log.split('\n').map(line => /^([a-f0-9]{40}) Merge pull request #([1-9]\d*) from zilliztech\/(automation\/master-tooling-sync\/[a-f0-9]{12}-(\d+)-1)$/.exec(line))
    .filter(match => match && match[4] === String(run.id))
  requireThat(matches.length === 1, 'Expected one tooling merge on dev for run ' + run.id)
  const [, merge, number, branch] = matches[0]
  const pr = getPull(number)
  requireThat(pr.number === Number(number) && pr.merged === true && pr.merge_commit_sha === merge &&
    pr.base?.ref === 'dev' && pr.base.repo?.full_name === repository &&
    pr.head?.ref === branch && pr.head.repo?.full_name === repository, 'Tooling PR identity mismatch')
  const validation = siteValidation(get, branch)
  requireThat(validation.head_branch === branch && validation.head_sha === pr.head.sha,
    'Tooling PR was not validated at this head')
  return {...verifyMerge(cwd, run, validation, merge), pr: pr.number, stages}
}

async function observe(cwd, id, get = githubActions, getPull = githubPull) {
  requireThat(Number.isSafeInteger(id) && id > 0, 'Invalid sync run ID')
  const run = get('runs/' + id)
  requireThat(run.id === id, 'Run ID mismatch')
  if (run.path !== workflow) return observeWriter(cwd, run, get)
  validateRun(run, workflow, 'master', ['push', 'schedule', 'workflow_dispatch'])
  requireThat(run.workflow_id === 325883305, 'Unexpected tooling workflow ID')
  git(cwd, 'merge-base', '--is-ancestor', run.head_sha, 'refs/remotes/origin/master')
  const stages = syncStages(run, get)
  const artifacts = listRunItems(get, id, 'artifacts')
  if (!artifacts.some(a => a.name === `guides-git-publication-${id}-1`)) {
    return withoutGuides(cwd, run, stages, get, getPull)
  }
  requireThat(stages.uploaded && run.event !== 'workflow_dispatch', 'Unexpected Guides artifact')
  const {receipt, artifact} = await readReceipt(id, artifacts, key => get('artifacts/' + key + '/zip', true))
  requireThat(receipt.run_id === String(id), 'Receipt run mismatch')
  const validation = stages.merged ? siteValidation(get, branchFor(receipt.master_sha, id)) : null
  const result = verifyPublication(cwd, {run, validation, receipt, stages})
  return {...result, stages, artifactId: artifact.id, digest: artifact.digest}
}

async function main() {
  const {values} = parseArgs({options: {
    baseline: {type: 'string'}, run: {type: 'string', multiple: true}, rehearse: {type: 'boolean'},
  }})
  const cwd = process.cwd()
  const base = sha(values.baseline)
  requireThat(values.run?.every(id => /^[1-9]\d*$/.test(id)), 'Supply at least one --run ID')
  requireThat(git(cwd, 'rev-parse', '--is-shallow-repository') === 'false', 'Full Git history required')
  const refs = () => git(cwd, 'rev-parse', 'refs/remotes/origin/master', 'refs/remotes/origin/dev')
  const snapshot = refs()
  const publications = []
  for (const id of new Set(values.run)) publications.push(await observe(cwd, Number(id)))
  const result = plan(cwd, base, publications)
  result.noWrites = publications.filter(item => item.noWrite)
  requireThat(refs() === snapshot, 'Tracking refs moved during observation. Refresh and recheck.')
  if (values.rehearse) result.localReadback = rehearse(cwd, result)
  console.log(JSON.stringify(result, null, 2))
}

if (require.main === module) main().catch(error => {
  console.error('Release observation stopped: ' + error.message)
  process.exitCode = 1
})

module.exports = {observe, plan, readReceipt, rehearse, verifyPublication}
