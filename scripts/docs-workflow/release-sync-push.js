'use strict'

// This job runs on a fresh runner without installed project dependencies.
// Its only input from the observer is a bounded job output, never a downloaded script.
const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const {firstParentDistance, git, listRunItems, repository, requireThat, sha, validateRun} = require('./release-sync-evidence')

const ref = 'refs/heads/release'
const url = 'https://github.com/' + repository
const workflow = '.github/workflows/sync-dev-to-release.yml'
const workflowId = 474605024
const workflowRef = repository + '/' + workflow + '@refs/heads/master'
const ready = 'zdoc/release-ready'
const runUrl = url + '/actions/runs/'
const githubActionsId = 15368

function intent(env, event) {
  const mode = env.RELEASE_SYNC_MODE || 'observe'
  requireThat(['observe', 'initialize', 'write'].includes(mode), 'Unsupported release sync mode')
  const manual = env.GITHUB_EVENT_NAME === 'workflow_dispatch'
  const operation = manual ? event.inputs?.operation ?? 'observe' : mode === 'write' ? 'write' : 'observe'
  requireThat(operation === 'observe' || (operation === mode && env.GITHUB_RUN_ATTEMPT === '1' &&
    (manual || env.GITHUB_EVENT_NAME === 'workflow_run')), 'Release operation not enabled or rerun')
  return operation
}

function proposal(record, operation) {
  if (operation === 'observe') return null
  const bootstrap = operation === 'initialize'
  requireThat(bootstrap ? record.scope === 'supplied-runs-only' && record.target === record.dev :
    operation === 'write' && record.scope === 'release', 'Unexpected or missing release baseline')
  if (!bootstrap && record.action === 'already-covered') return null
  requireThat(record.action === 'fast-forward' && record.steps.length > 0, 'Expected a verified publication interval')
  return {operation, head: record.head, observer: record.observer, dev: record.dev,
    baseline: record.baseline, target: record.target, runIds: record.runIds,
    steps: record.steps.map(({runId, base, final}) => ({runId, base, final}))}
}

function rulesetIds(rules) {
  const id = type => {
    const matches = rules.filter(rule => rule.type === type)
    requireThat(matches.length === 1 && matches[0].ruleset_source_type === 'Repository' &&
      matches[0].ruleset_source === repository && Number.isSafeInteger(matches[0].ruleset_id),
    'Missing or ambiguous release rule: ' + type)
    return matches[0].ruleset_id
  }
  const check = id('required_status_checks')
  const guard = id('deletion')
  requireThat(check !== guard && id('non_fast_forward') === guard &&
    !rules.some(rule => ['creation', 'update', 'pull_request', 'required_linear_history'].includes(rule.type)), 'Unexpected release protection')
  return {check, guard}
}

// The job token may not see bypass lists. Pin the exact versions that a
// maintainer audited with --audit-rules and reject any visible exceptions.
function auditRules(get, administrator = false) {
  const ids = rulesetIds(get('rules/branches/release'))
  const versions = {}
  for (const [name, id] of Object.entries(ids)) {
    const r = get('rulesets/' + id)
    const refs = r.conditions?.ref_name
    const updated = Date.parse(r.updated_at)
    requireThat(r.id === id && r.target === 'branch' && r.enforcement === 'active' &&
      refs?.include?.length === 1 && refs.include[0] === ref && refs.exclude?.length === 0 &&
      Number.isFinite(updated), 'Unexpected release ruleset: ' + name)
    if (administrator || r.bypass_actors !== undefined) {
      requireThat(Array.isArray(r.bypass_actors) && r.bypass_actors.length === 0,
        'Unsafe or hidden bypass actors: ' + name)
    }
    if (name === 'check') {
      const params = r.rules.find(rule => rule.type === 'required_status_checks')?.parameters
      requireThat(params && !params.do_not_enforce_on_create && !params.strict_required_status_checks_policy &&
        params.required_status_checks.some(
          check => check.context === ready && check.integration_id === githubActionsId),
      'Require the GitHub Actions release check on creation and update')
    }
    versions[name] = id + '@' + updated
  }
  return versions
}

function statusRun(status) {
  const id = status?.target_url?.slice(runUrl.length)
  requireThat(status?.state === 'success' && status.context === ready &&
    status.creator?.login === 'github-actions[bot]' && /^[1-9]\d*$/.test(id) &&
    Number.isSafeInteger(Number(id)) && status.target_url === runUrl + id, 'Missing or invalid release status')
  return Number(id)
}

// A ready status precedes the push. Only the successful writer job for this
// exact SHA attests that the branch was pushed and read back.
function verifyRelease(expected, read = api) {
  const target = sha(expected)
  const checkRef = () => requireThat(read('git/ref/heads/release').object?.sha === target, 'Release SHA changed')
  checkRef()
  const statuses = read('commits/' + target + '/statuses?per_page=100')
  const id = statusRun(statuses.find(status => status.context.toLowerCase() === ready))
  const run = read('actions/runs/' + id + '/attempts/1')
  validateRun(run, workflow, 'master', ['workflow_run', 'workflow_dispatch'])
  requireThat(run.id === id && run.workflow_id === workflowId, 'Unexpected release workflow')
  // A dispatch from a similarly named tag must not authenticate foreign code.
  const history = read('compare/' + run.head_sha + '...master?per_page=1')
  requireThat(history.merge_base_commit?.sha === run.head_sha, 'Release workflow outside master history')
  const jobs = listRunItems(endpoint => read('actions/' + endpoint), id, 'jobs')
  const writers = jobs.filter(job => job.name === 'advance ' + target)
  const [writer] = writers
  requireThat(writers.length === 1 && writer.run_id === id && writer.head_sha === run.head_sha &&
    writer.conclusion === 'success' && writer.steps?.some(step =>
      step.name === 'Verify live controls and advance release once' && step.conclusion === 'success'),
  'Missing successful release job for this SHA')
  checkRef()
  return id
}

function requireActive(read) {
  const live = read('actions/workflows/' + workflowId)
  requireThat(live.id === workflowId && live.path === workflow && live.state === 'active',
    'Release workflow disabled or replaced')
}

function verify(cwd, env, event, input) {
  requireThat(env.GITHUB_REPOSITORY === repository && env.GITHUB_REF === 'refs/heads/master' &&
    env.GITHUB_REF_PROTECTED === 'true' && env.GITHUB_WORKFLOW_REF === workflowRef &&
    env.GITHUB_SHA === sha(input.head) && git(cwd, 'rev-parse', 'HEAD') === input.head &&
    input.observer === env.GITHUB_RUN_ID && /^[1-9]\d*$/.test(input.observer) && input.operation !== 'observe' &&
    intent(env, event) === input.operation, 'Untrusted release job')
  const ids = env.GITHUB_EVENT_NAME === 'workflow_dispatch'
    ? [...new Set(event.inputs.run_ids.split(',').map(Number))] : [event.workflow_run.id]
  requireThat(ids.length > 0 && ids.length <= 10 && ids.every(id => Number.isSafeInteger(id) && id > 0) &&
    JSON.stringify(ids) === JSON.stringify(input.runIds) && input.steps.length > 0 &&
    input.steps.length <= ids.length, 'Source identity mismatch')
  let current = sha(input.baseline)
  const remaining = new Set(ids)
  for (const step of input.steps) {
    requireThat(remaining.delete(step.runId) && step.base === current &&
      firstParentDistance(cwd, current, sha(step.final)) > 0, 'Invalid release interval')
    current = step.final
  }
  requireThat(current === sha(input.target), 'Unverified target')
  firstParentDistance(cwd, current, sha(input.dev))
}

function advance(cwd, env, event, input, remote, audit) {
  verify(cwd, env, event, input)
  const bootstrap = input.operation === 'initialize'
  const versions = auditRules(remote.get)
  requireThat(versions.check === env.RELEASE_CHECK_RULESET && versions.guard === env.RELEASE_GUARD_RULESET,
    'Release rules changed since setup')
  audit.rulesets = versions
  const before = remote.refs()
  audit.before = before
  requireThat(before.dev === input.dev && before.master === input.head, 'Source refs moved, observe again')
  if (bootstrap) {
    requireThat(before.release === null && input.target === before.dev &&
      env.RELEASE_SYNC_INITIAL_SHA === input.target, 'Release exists or initialization approval mismatch')
  } else {
    requireThat(before.release === input.baseline, 'Release moved or missing, observe again')
    audit.previousRun = verifyRelease(input.baseline, remote.get)
  }
  requireActive(remote.get)
  const status = remote.markReady(input.target, {state: 'success', context: ready,
    target_url: runUrl + input.observer, description: 'Verified dev publication interval'})
  requireThat(statusRun(status) === Number(input.observer), 'Unexpected release status run')
  audit.statusId = status.id
  const latest = remote.refs()
  requireThat(latest.master === before.master && latest.dev === before.dev && latest.release === before.release,
    'Remote refs changed before push')
  requireActive(remote.get)
  audit.state = 'REMOTE_STATE_UNKNOWN'
  try {
    // An up-to-date push also exits zero. Require the exact change made
    // by this push, including the advertised old SHA on a fast-forward.
    const spec = input.target + ':' + ref
    const changes = remote.push(spec).split('\n').filter(line => line.includes('\t'))
    audit.after = remote.refs()
    const expected = bootstrap ? '*\t' + spec + '\t[new branch]' :
      ' \t' + spec + '\t' + input.baseline + '..' + input.target
    requireThat(changes.length === 1 && changes[0] === expected, 'Unexpected release push receipt')
    audit.receipt = changes[0]
    requireThat(audit.after.release === input.target, 'Wrong release read-back')
  } catch {
    throw new Error('REMOTE_STATE_UNKNOWN: inspect release before any further action')
  }
  audit.state = bootstrap ? 'initialized' : 'advanced'
}

function api(endpoint, body) {
  const args = ['api', '--hostname', 'github.com', 'repos/' + repository + '/' + endpoint]
  if (endpoint.startsWith('compare/')) args.push('--jq', '{merge_base_commit: {sha: .merge_base_commit.sha}}')
  if (body) {
    args.push('--method', 'POST')
    for (const [key, value] of Object.entries(body)) args.push('--raw-field', key + '=' + value)
  }
  return JSON.parse(execFileSync('gh', args,
    {timeout: 20000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}))
}

function transport(run, request) {
  return {
    get: endpoint => request(endpoint),
    markReady: (target, fields) => request('statuses/' + sha(target), fields),
    refs() {
      const lines = run('ls-remote', '--refs', 'origin', 'refs/heads/master', 'refs/heads/dev', ref).split('\n')
      const refs = {release: null}
      for (const line of lines) {
        const match = /^([a-f0-9]{40})\trefs\/heads\/(dev|master|release)$/.exec(line)
        requireThat(match && !refs[match[2]], 'Invalid remote refs')
        refs[match[2]] = match[1]
      }
      sha(refs.dev)
      sha(refs.master)
      return refs
    },
    push: spec => run('-c', 'core.abbrev=40', 'push', '--porcelain', 'origin', spec),
  }
}

function github(env) {
  requireThat(env.GITHUB_ACTIONS === 'true' && env.GH_TOKEN, 'Expected the Actions job token')
  const run = (...args) => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'credential.helper=',
    '-c', 'credential.helper=!gh auth git-credential', '-c', 'push.followTags=false', ...args],
  {encoding: 'utf8', timeout: 45000, stdio: ['ignore', 'pipe', 'pipe'],
    env: {PATH: env.PATH, HOME: env.HOME, LC_ALL: 'C', GH_TOKEN: env.GH_TOKEN, GIT_CONFIG_NOSYSTEM: '1',
      GIT_CONFIG_GLOBAL: '/dev/null', GIT_TERMINAL_PROMPT: '0', GIT_ALLOW_PROTOCOL: 'https'}}).trim()
  for (const flags of [[], ['--push']]) {
    requireThat([url, url + '.git'].includes(run('remote', 'get-url', '--all', ...flags, 'origin')), 'Unexpected origin')
  }
  return transport(run, api)
}

function main(env) {
  const audit = {state: 'blocked', runId: env.GITHUB_RUN_ID, actor: env.GITHUB_ACTOR}
  try {
    const event = JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH, 'utf8'))
    audit.proposal = JSON.parse(env.RELEASE_PROPOSAL)
    advance(process.cwd(), env, event, audit.proposal, github(env), audit)
  } catch (error) {
    audit.reason = error.message.split('\n')[0].slice(0, 300)
    process.exitCode = 1
  }
  audit.time = new Date().toISOString()
  fs.writeFileSync(path.join(env.RUNNER_TEMP, 'release-write.json'), JSON.stringify(audit, null, 2) + '\n', {flag: 'wx'})
  fs.appendFileSync(env.GITHUB_STEP_SUMMARY, '### Release write · ' + audit.state + '\n\n    ' + JSON.stringify(audit) + '\n')
}

if (require.main === module) {
  const args = process.argv.slice(2)
  if (args.length === 1 && args[0] === '--audit-rules') {
    console.log(JSON.stringify(auditRules(api, true)))
  } else if (args.length === 2 && args[0] === '--verify-release') {
    console.log(JSON.stringify({sha: args[1], runId: verifyRelease(args[1])}))
  } else {
    requireThat(args.length === 0, 'Invalid release command')
    main(process.env)
  }
}

module.exports = {intent, proposal, advance, auditRules, transport, verifyRelease}
