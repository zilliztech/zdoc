'use strict'

// Read-only observer for a validated tooling merge followed by Git Guides.
// A receipt's dev_baseline_sha is the *merge*, not the incoming dev tip.
const {execFileSync} = require('node:child_process')
const {createHash} = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {parseArgs} = require('node:util')
const {inspectZipArchive, validateArchiveEntries} = require('./github-artifact-archive')

const repository = 'zilliztech/zdoc'
const workflow = '.github/workflows/sync-master-tooling-to-dev.yml'
const validationWorkflow = '.github/workflows/site-validation.yml'
const maxBytes = 64 * 1024

function requireThat(condition, message) {
  if (!condition) throw new Error(message)
}

function sha(value) {
  requireThat(typeof value === 'string' && /^[a-f0-9]{40}$/.test(value), 'Expected a full commit SHA')
  return value
}

function git(cwd, ...args) {
  return execFileSync('git', ['--no-replace-objects', ...args], {
    cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
}

function firstParentDistance(cwd, older, tip) {
  const distance = git(cwd, 'rev-list', '--first-parent', '--count', sha(older) + '..' + sha(tip))
  requireThat(git(cwd, 'rev-parse', tip + '~' + distance) === older, 'Commit outside dev first-parent history: ' + older)
  return Number(distance)
}

function validateRun(run, file, branch, events) {
  requireThat(run?.repository?.full_name === repository && run.head_repository?.full_name === repository &&
    run.path === file && run.head_branch === branch && events.includes(run.event) &&
    Number.isSafeInteger(run.id) && run.id > 0 && run.run_attempt === 1 &&
    run.status === 'completed' && run.conclusion === 'success', 'Untrusted or unsuccessful run: ' + file)
  sha(run.head_sha)
}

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
  for (const step of publications) {
    if (firstParentDistance(cwd, step.final, dev) >= remaining) continue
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
  }
  requireThat(!byBase.size, 'Evidence gap after ' + target + ' (missing run or unsupported writer)')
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
  const matches = artifacts.filter(a => a.name === `guides-git-publication-${id}-1`)
  const [a] = matches
  requireThat(matches.length === 1 && a.expired === false && a.workflow_run?.id === id &&
    Number.isSafeInteger(a.id) && a.id > 0 && a.size_in_bytes > 0 && a.size_in_bytes <= maxBytes,
    'Expected exactly one live, bounded publication artifact for run ' + id)
  const data = download(a.id)
  requireThat(data.length === a.size_in_bytes && a.digest === 'sha256:' + createHash('sha256').update(data).digest('hex'),
    'Publication artifact size or digest mismatch')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zdoc-receipt-'))
  try {
    const file = path.join(dir, 'receipt.zip')
    fs.writeFileSync(file, data)
    const entries = await inspectZipArchive(file)
    validateArchiveEntries(entries, ['publication.json'])
    requireThat(entries.length === 1, 'Unexpected artifact entries')
    const json = execFileSync('unzip', ['-p', file, 'publication.json'], {
      maxBuffer: maxBytes, encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'pipe'],
    })
    return {receipt: JSON.parse(json), artifact: a}
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
}

function githubActions(endpoint, binary = false) {
  const data = execFileSync('gh', ['api', '--hostname', 'github.com', 'repos/' + repository + '/actions/' + endpoint],
    {maxBuffer: binary ? maxBytes : 4 * 1024 * 1024, timeout: 30000})
  return binary ? data : JSON.parse(data)
}

async function observe(cwd, id, get = githubActions) {
  requireThat(Number.isSafeInteger(id) && id > 0, 'Invalid sync run ID')
  const run = get('runs/' + id)
  validateRun(run, workflow, 'master', ['push', 'schedule'])
  requireThat(run.id === id, 'Run ID mismatch')
  const list = get('runs/' + id + '/artifacts?per_page=100')
  requireThat(list.total_count === list.artifacts.length, 'Incomplete artifact listing')
  const {receipt, artifact} = await readReceipt(id, list.artifacts, key => get('artifacts/' + key + '/zip', true))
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
