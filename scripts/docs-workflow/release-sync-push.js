'use strict'

// This job runs on a fresh runner without installed project dependencies.
// Its only input from the observer is a bounded job output, never a downloaded script.
const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const {firstParentDistance, git, repository, requireThat, sha} = require('./release-sync-evidence')

const ref = 'refs/heads/release'
const url = 'https://github.com/' + repository
const workflowRef = repository + '/.github/workflows/sync-dev-to-release.yml@refs/heads/master'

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
  const writer = id('creation')
  const guard = id('deletion')
  requireThat(writer !== guard && id('update') === writer && id('non_fast_forward') === guard,
    'Separate writer and non-bypassable safety rules required')
  return {writer, guard}
}

// Maintainers audit the bypass lists out of band. The App needs only
// metadata access to detect a later edit to either audited ruleset.
function auditRules(get, appId) {
  const ids = rulesetIds(get('rules/branches/release'))
  const versions = {}
  for (const [name, id] of Object.entries(ids)) {
    const r = get('rulesets/' + id)
    const refs = r.conditions?.ref_name
    const actors = r.bypass_actors
    const updated = Date.parse(r.updated_at)
    requireThat(r.id === id && r.target === 'branch' && r.enforcement === 'active' &&
      refs?.include?.length === 1 && refs.include[0] === ref && refs.exclude?.length === 0 &&
      Number.isFinite(updated), 'Unexpected release ruleset: ' + name)
    if (appId !== undefined) {
      requireThat(Array.isArray(actors) && (name === 'guard' ? actors.length === 0 :
        actors.length === 1 && actors[0].actor_type === 'Integration' &&
        actors[0].actor_id === appId && actors[0].bypass_mode === 'always'), 'Unsafe or hidden bypass actors: ' + name)
    }
    versions[name] = id + '@' + updated
  }
  return versions
}

function verify(cwd, env, event, input) {
  requireThat(env.GITHUB_REPOSITORY === repository && env.GITHUB_REF === 'refs/heads/master' &&
    env.GITHUB_REF_PROTECTED === 'true' && env.GITHUB_WORKFLOW_REF === workflowRef &&
    env.GITHUB_SHA === sha(input.head) && git(cwd, 'rev-parse', 'HEAD') === input.head &&
    input.observer === env.GITHUB_RUN_ID && input.operation !== 'observe' &&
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
  requireThat(versions.writer === env.RELEASE_WRITER_RULESET && versions.guard === env.RELEASE_GUARD_RULESET,
    'Release rules changed since setup')
  audit.rulesets = versions
  const before = remote.refs()
  audit.before = before
  requireThat(before.dev === input.dev && before.master === input.head, 'Source refs moved, observe again')
  if (bootstrap) {
    requireThat(before.release === null && input.target === before.dev &&
      remote.variable('RELEASE_SYNC_INITIAL_SHA') === input.target, 'Release exists or initialization approval mismatch')
  } else {
    requireThat(before.release === input.baseline, 'Release moved or missing, observe again')
  }
  requireThat(remote.variable('RELEASE_SYNC_MODE') === input.operation, 'Live release switch changed')
  audit.state = 'REMOTE_STATE_UNKNOWN'
  try {
    remote.push(input.target + ':' + ref)
    audit.after = remote.refs()
    requireThat(audit.after.release === input.target, 'Wrong release read-back')
  } catch {
    throw new Error('REMOTE_STATE_UNKNOWN: inspect release before any further action')
  }
  audit.state = bootstrap ? 'initialized' : 'advanced'
}

function get(endpoint) {
  return JSON.parse(execFileSync('gh', ['api', '--hostname', 'github.com', 'repos/' + repository + '/' + endpoint],
    {timeout: 20000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}))
}

function transport(run, read) {
  return {
    get: read,
    variable: name => read('actions/variables/' + name).value,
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
    push: spec => run('push', 'origin', spec),
  }
}

function github(env) {
  requireThat(env.GITHUB_ACTIONS === 'true' && env.GH_TOKEN, 'Expected an installation token')
  const run = (...args) => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'credential.helper=',
    '-c', 'credential.helper=!gh auth git-credential', '-c', 'push.followTags=false', ...args],
  {encoding: 'utf8', timeout: 45000, stdio: ['ignore', 'pipe', 'pipe'],
    env: {PATH: env.PATH, HOME: env.HOME, GH_TOKEN: env.GH_TOKEN, GIT_CONFIG_NOSYSTEM: '1',
      GIT_CONFIG_GLOBAL: '/dev/null', GIT_TERMINAL_PROMPT: '0', GIT_ALLOW_PROTOCOL: 'https'}}).trim()
  for (const flags of [[], ['--push']]) {
    requireThat([url, url + '.git'].includes(run('remote', 'get-url', '--all', ...flags, 'origin')), 'Unexpected origin')
  }
  return transport(run, get)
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
  if (process.argv[2] === '--audit-rules') {
    const appId = Number(process.argv[3])
    requireThat(Number.isSafeInteger(appId) && appId > 0, 'Supply the dedicated numeric GitHub App ID')
    console.log(JSON.stringify(auditRules(get, appId)))
  } else main(process.env)
}

module.exports = {intent, proposal, advance, auditRules, transport}
