'use strict'

// Read-only observer for terminal publications on dev.
// A receipt's dev_baseline_sha is the *merge*, not the incoming dev tip.
const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {parseArgs} = require('node:util')
const {firstParentDistance, git, listRunItems, maxBytes, readArchive, repository, requireThat, sha, validateRun} =
  require('./release-sync-evidence')
const {observeWriter} = require('./release-sync-writers')

const workflow = '.github/workflows/sync-master-tooling-to-dev.yml'
const validationWorkflow = '.github/workflows/site-validation.yml'

function branchFor(receipt) {
  return `automation/master-tooling-sync/${sha(receipt.master_sha).slice(0, 12)}-${receipt.run_id}-1`
}

function verifyPublication(cwd, {run, validation, receipt: r}) {
  validateRun(run, workflow, 'master', ['push', 'schedule'])
  requireThat(r?.schema_version === 1 && r.repository === repository && r.workflow_path === workflow &&
    r.run_id === String(run.id) && r.run_attempt === '1' && r.event === run.event && r.head_sha === run.head_sha &&
    r.mode === 'git' && r.toc_source === 'git' && r.status === 'published', 'Receipt identity or status mismatch')
  validateRun(validation, validationWorkflow, branchFor(r), ['workflow_dispatch'])
  git(cwd, 'merge-base', '--is-ancestor', run.head_sha, r.master_sha)
  git(cwd, 'merge-base', '--is-ancestor', r.master_sha, 'refs/remotes/origin/master')

  const merge = sha(r.dev_baseline_sha)
  const parents = commit => git(cwd, 'show', '-s', '--format=%P', sha(commit))
  const base = sha(parents(merge).split(' ')[0])
  const candidate = validation.head_sha
  requireThat(parents(merge) === base + ' ' + candidate && parents(candidate) === base + ' ' + r.master_sha,
    'Expected an exact validated tooling merge')
  requireThat(git(cwd, 'rev-parse', merge + '^{tree}') === git(cwd, 'rev-parse', candidate + '^{tree}'),
    'Merge tree differs from validated candidate')

  let current = merge
  for (const commit of [r.en_commit_sha, r.zh_commit_sha]) {
    if (commit === null) continue
    requireThat(parents(commit) === current, 'Unexpected commit between Guides checkpoints')
    current = commit
  }
  requireThat(current !== merge && current === sha(r.result_sha), 'Final Guides commit mismatch')
  firstParentDistance(cwd, current, git(cwd, 'rev-parse', 'refs/remotes/origin/dev'))
  return {runId: run.id, validationId: validation.id, head: run.head_sha, tooling: r.master_sha,
    base, candidate, merge, final: current}
}

function plan(cwd, baseline, publications) {
  const dev = git(cwd, 'rev-parse', 'refs/remotes/origin/dev')
  const remaining = firstParentDistance(cwd, baseline, dev)
  const byBase = new Map()
  const unchanged = new Set()
  for (const step of publications) {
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

async function observe(cwd, id, get = githubActions) {
  requireThat(Number.isSafeInteger(id) && id > 0, 'Invalid sync run ID')
  const run = get('runs/' + id)
  requireThat(run.id === id, 'Run ID mismatch')
  if (run.path !== workflow) return observeWriter(cwd, run, get)
  validateRun(run, workflow, 'master', ['push', 'schedule'])
  const artifacts = listRunItems(get, id, 'artifacts')
  const {receipt, artifact} = await readReceipt(id, artifacts, key => get('artifacts/' + key + '/zip', true))
  requireThat(receipt.run_id === String(id), 'Receipt run mismatch')
  const branch = encodeURIComponent(branchFor(receipt))
  const validations = get('workflows/site-validation.yml/runs?event=workflow_dispatch&branch=' + branch)
  requireThat(validations.total_count === 1 && validations.workflow_runs.length === 1, 'Expected one exact site validation')
  const result = verifyPublication(cwd, {run, validation: validations.workflow_runs[0], receipt})
  return {...result, artifactId: artifact.id, digest: artifact.digest}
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
  requireThat(refs() === snapshot, 'Tracking refs moved during observation. Refresh and recheck.')
  if (values.rehearse) result.localReadback = rehearse(cwd, result)
  console.log(JSON.stringify(result, null, 2))
}

if (require.main === module) main().catch(error => {
  console.error('Release observation stopped: ' + error.message)
  process.exitCode = 1
})

module.exports = {observe, plan, readReceipt, rehearse, verifyPublication}
