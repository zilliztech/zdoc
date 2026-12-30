'use strict'

const fs = require('node:fs')
const path = require('node:path')
const {intent, proposal, verifyRelease} = require('./release-sync-push')
const {observe, plan} = require('./release-sync')
const {firstParentDistance, git, repository, requireThat, sha} = require('./release-sync-evidence')

const files = new Map([
  [325883305, '.github/workflows/sync-master-tooling-to-dev.yml'],
  [83360731, '.github/workflows/fetch-docs.yml'],
  [355360337, '.github/workflows/publish-translation.yml'],
])

function request(env, event) {
  requireThat(env.GITHUB_REPOSITORY === repository && env.GITHUB_REF === 'refs/heads/master' &&
    env.GITHUB_REF_PROTECTED === 'true' && env.GITHUB_WORKFLOW_REF ===
    repository + '/.github/workflows/sync-dev-to-release.yml@refs/heads/master', 'Expected protected master observer')
  intent(env, event)
  if (env.GITHUB_EVENT_NAME === 'workflow_run') {
    const source = event.workflow_run
    const expected = files.get(source?.workflow_id)
    requireThat(event.action === 'completed' && source?.head_repository?.full_name === repository &&
      source.head_branch === 'master' && expected &&
      (source.path ?? event.workflow?.path) === expected &&
      (!event.workflow || (event.workflow.id === source.workflow_id && event.workflow.path === expected)) &&
      source.run_attempt === 1 && source.conclusion === 'success' && Number.isSafeInteger(source.id) && source.id > 0,
    'Untrusted or unsuccessful workflow event')
    return [source.id]
  }
  requireThat(env.GITHUB_EVENT_NAME === 'workflow_dispatch' && typeof event.inputs?.run_ids === 'string' &&
    /^[1-9]\d{0,15}(,[1-9]\d{0,15}){0,9}$/.test(event.inputs.run_ids), 'Expected 1-10 comma-separated run IDs')
  const ids = event.inputs.run_ids.split(',').map(Number)
  requireThat(ids.every(Number.isSafeInteger), 'Invalid source run ID')
  return [...new Set(ids)]
}

function snapshot(cwd) {
  const [master, dev] = git(cwd, 'rev-parse', 'refs/remotes/origin/master', 'refs/remotes/origin/dev').split('\n')
  const release = git(cwd, 'for-each-ref', '--format=%(refname) %(objectname)', 'refs/remotes/origin/release')
    .split('\n').find(line => line.startsWith('refs/remotes/origin/release '))
  return {master: sha(master), dev: sha(dev), release: release ? sha(release.split(' ')[1]) : null}
}

async function report(cwd, ids, inspect = observe, checkRelease = verifyRelease) {
  requireThat(git(cwd, 'rev-parse', '--is-shallow-repository') === 'false', 'Full Git history required')
  const refs = snapshot(cwd)
  const publications = []
  for (const id of ids) publications.push(await inspect(cwd, id))
  requireThat(JSON.stringify(snapshot(cwd)) === JSON.stringify(refs), 'Tracking refs moved during observation')
  // Before initialization the oldest verified input only scopes this report.
  // It must never authorize creation of a release ref or cover omitted history.
  const bases = publications.filter(p => !p.noWrite).map(p => p.base)
  const distances = bases.map(base => firstParentDistance(cwd, base, refs.dev))
  const start = refs.release || bases[distances.indexOf(Math.max(...distances))]
  const result = start ? plan(cwd, start, publications) :
    {action: 'no-write', baseline: null, target: null, dev: refs.dev, steps: []}
  // Check the existing branch even on an already-covered or read-only event.
  const previousRun = refs.release ? checkRelease(refs.release) : null
  return {...result, scope: refs.release ? 'release' : 'supplied-runs-only', publications, previousRun}
}

async function main(env = process.env) {
  const record = {schemaVersion: 1, mode: 'observe', observer: env.GITHUB_RUN_ID, head: sha(env.GITHUB_SHA),
    attempt: env.GITHUB_RUN_ATTEMPT, repository, runIds: [], action: 'blocked'}
  try {
    const event = JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH, 'utf8'))
    record.runIds = request(env, event)
    record.mode = intent(env, event)
    Object.assign(record, await report(process.cwd(), record.runIds))
    const output = proposal(record, record.mode)
    if (output) fs.appendFileSync(env.GITHUB_OUTPUT, 'proposal=' + JSON.stringify(output) + '\n' +
      'target=' + output.target + '\n')
  } catch (error) {
    record.action = 'blocked'
    record.reason = String(error.message).split('\n')[0].slice(0, 400)
    process.exitCode = 1
  }
  fs.writeFileSync(path.join(env.RUNNER_TEMP, 'release-observation.json'), JSON.stringify(record, null, 2) + '\n',
    {flag: 'wx'})
  const links = record.runIds.map(id => '[' + id + '](https://github.com/' + repository + '/actions/runs/' + id + ')')
  const summary = [
    '### Release observation · ' + record.action, '',
    'Sources ' + (links.join(', ') || 'unverified'), '',
    record.scope === 'release' ? 'Compared with the release branch.' :
      'No release baseline verified. This report covers only the supplied runs.', '',
    'This job is read-only. Check the separate write job for the remote result.', '',
    '    ' + JSON.stringify({baseline: record.baseline, target: record.target, dev: record.dev, reason: record.reason}),
  ]
  fs.appendFileSync(env.GITHUB_STEP_SUMMARY, summary.join('\n') + '\n')
}

if (require.main === module) main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})

module.exports = {request, report}
