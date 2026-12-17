'use strict'

// Shared upstream dispatch engine (design/14 §3.2). Everything lane-neutral
// lives here: argument parsing, the single-flight listing, the 24-hour failure
// backoff, the TOCTOU re-read of the master lock, plan validation/writing and
// the gh workflow-dispatch call. The lane supplies its predicates through an
// adapter passed to runDispatch:
//
//   validateReport(report, {lane, lock, lockSourceIds})  lane trigger checks
//   isSubstantive(source)        whether the drift is worth an automatic PR
//   slugOf(source)               branch slug for the single-flight shape
//   alreadyAtTarget(lock, source) whether master's lock already carries it
//   dispatchInputs(source, report) ordered [key, value] pairs for -f
//   planDetail(source)           lane fields on a plan row
//   planDetailText(source)       lane fields on the plan markdown row
//   planTitle                    markdown title
//   assertDispatchable(source)   lane invariant for a dispatchable row
//   githubErrorPrefix, apiVersionHeader  GitHub access options

const fs = require('node:fs')
const path = require('node:path')
const {spawnSync} = require('node:child_process')
const {githubJson, githubPages} = require('./github')
const {validateReport} = require('./report')

const PLAN_SCHEMA_VERSION = 2
const FAILURE_BACKOFF_MS = 24 * 60 * 60 * 1000
const PULLS_PAGE_SIZE = 100
const PULLS_MAX_PAGES = 10
const RUNS_LIST_SIZE = 50
const DEFAULT_API_BASE = 'https://api.github.com'

const DISPATCH_REASON = 'drift-with-no-open-refresh-pr'
const SKIP_REASONS = Object.freeze(new Set([
  'no-drift',
  'prose-only-drift',
  'unverified-no-token',
  'open-refresh-pr',
  'recent-refresh-failure',
  'already-refreshed-at-target',
  'verified-noop',
  'dispatch-failed',
]))

const USAGE = [
  'Usage: dispatch-refresh.js --report FILE --lock FILE --out FILE [--repo OWNER/NAME]',
  '       [--token-env NAME] [--api-base URL] [--lock-api-path REPO_PATH] [--execute] [--now-ms EPOCH_MS]',
].join('\n')

const FLAG_NAMES = ['--report', '--lock', '--out', '--repo', '--token-env', '--api-base', '--lock-api-path', '--now-ms']
const BOOLEAN_FLAGS = new Set(['--execute'])

function parseArgs(argv) {
  const values = {}
  for (let index = 0; index < argv.length;) {
    const flag = argv[index]
    if (BOOLEAN_FLAGS.has(flag)) {
      values[flag.slice(2)] = true
      index += 1
      continue
    }
    if (!FLAG_NAMES.includes(flag) || argv[index + 1] === undefined) throw new Error(USAGE)
    values[flag.slice(2)] = argv[index + 1]
    index += 2
  }
  if (!values.report || !values.lock || !values.out) throw new Error(USAGE)
  return values
}

function fail(message) {
  throw new Error(message)
}

// Single-flight branch shape: <prefix>/<slug>-<7-40 hex>. The hex tail keeps a
// prefix-extended slug from matching someone else's branch; the workflow gate
// greps the same shape.
function branchShapeRegex(prefix, slug) {
  const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`^${escape(prefix)}/${escape(slug)}-[0-9a-f]{7,40}$`)
}

// Open pulls, filtered client-side by branch shape (the REST /pulls endpoint
// ignores its label parameter). A short page is the last one; ten full pages
// means the listing is too long to judge single flight on.
async function listOpenPullHeadRefs(fetchImpl, {apiBase, repository, token, apiVersionHeader = false, errorPrefix = 'GITHUB_API_FAILED'}) {
  const headRefs = []
  const listing = `${apiBase}/repos/${repository}/pulls?state=open&per_page=${PULLS_PAGE_SIZE}`
  for await (const pulls of githubPages(fetchImpl, listing, token, {apiVersionHeader, errorPrefix, pagination: 'page', maxPages: PULLS_MAX_PAGES})) {
    if (!Array.isArray(pulls)) fail(`GITHUB_API_UNEXPECTED: open pulls listing for ${repository} is not a list`)
    for (const pull of pulls) {
      if (!pull || typeof pull.head?.ref !== 'string') {
        fail(`GITHUB_API_UNEXPECTED: open pulls listing for ${repository} carries an entry without head.ref`)
      }
      headRefs.push(pull.head.ref)
    }
    if (pulls.length < PULLS_PAGE_SIZE) return headRefs
  }
  fail(`GITHUB_API_UNEXPECTED: ${repository} has more than ${PULLS_MAX_PAGES * PULLS_PAGE_SIZE} open pulls; refusing to evaluate single-flight on a partial listing`)
}

// One completed refresh run that failed inside the backoff window blocks the
// next dispatch cycle. The window keys on updated_at (completion time), so a
// run created before the window but finished inside it still blocks.
async function hasRecentRefreshFailure(fetchImpl, {apiBase, repository, token, workflowFile, nowMs, apiVersionHeader = false, errorPrefix = 'GITHUB_API_FAILED'}) {
  const url = `${apiBase}/repos/${repository}/actions/workflows/${workflowFile}/runs?per_page=${RUNS_LIST_SIZE}`
  const body = await githubJson(fetchImpl, url, token, {apiVersionHeader, errorPrefix})
  if (!Array.isArray(body?.workflow_runs)) fail(`GITHUB_API_UNEXPECTED: refresh runs listing for ${repository} is not a list`)
  return body.workflow_runs.some(run => run
    && run.status === 'completed'
    && run.conclusion === 'failure'
    && typeof run.updated_at === 'string'
    && Number.isFinite(Date.parse(run.updated_at))
    && nowMs - Date.parse(run.updated_at) < FAILURE_BACKOFF_MS)
}

// TOCTOU input for --execute: the master lock as text. One call per
// dispatchable source; the lane adapter decides whether it already carries the
// target.
async function readMasterFileText(fetchImpl, {apiBase, repository, token, filePath, apiVersionHeader = false, errorPrefix = 'GITHUB_API_FAILED'}) {
  const url = `${apiBase}/repos/${repository}/contents/${filePath.split('/').map(encodeURIComponent).join('/')}?ref=master`
  const body = await githubJson(fetchImpl, url, token, {apiVersionHeader, errorPrefix})
  if (typeof body?.content !== 'string' || typeof body?.encoding !== 'string') {
    fail(`GITHUB_API_UNEXPECTED: contents response for ${filePath}@master carries no base64 content`)
  }
  if (body.encoding !== 'base64') fail(`GITHUB_API_UNEXPECTED: unexpected contents encoding ${body.encoding} for ${filePath}@master`)
  return Buffer.from(body.content, 'base64').toString('utf8')
}

// The precedence is shared; only isSubstantive (and the branch slug) comes
// from the lane. `verified` marks whether the single-flight and backoff inputs
// were actually fetched: without a token nothing is dispatchable.
function decideSources({report, lane, adapter, openHeadRefs, recentFailure, verified}) {
  return report.sources.map(source => {
    const detail = typeof adapter.planDetail === 'function' ? adapter.planDetail(source) : {}
    const shared = {id: source.id, ...detail}
    if (source.status !== 'drift') return {...shared, dispatchable: false, reason: 'no-drift'}
    if (!adapter.isSubstantive(source)) return {...shared, dispatchable: false, reason: 'prose-only-drift'}
    if (!verified) return {...shared, dispatchable: false, reason: 'unverified-no-token'}
    const regex = branchShapeRegex(lane.branchPrefix, adapter.slugOf(source))
    const openPullBranch = (openHeadRefs ?? []).find(ref => regex.test(ref))
    if (openPullBranch) return {...shared, dispatchable: false, reason: 'open-refresh-pr', openPullBranch}
    if (recentFailure) return {...shared, dispatchable: false, reason: 'recent-refresh-failure'}
    return {...shared, dispatchable: true, reason: DISPATCH_REASON}
  })
}

// The plan is evidence, so an unknown reason is a bug, not prose.
function validatePlan(plan, {skipReasons = SKIP_REASONS, dispatchReason = DISPATCH_REASON, assertDispatchable} = {}) {
  if (plan.schemaVersion !== PLAN_SCHEMA_VERSION) fail(`dispatch plan schemaVersion must be ${PLAN_SCHEMA_VERSION}`)
  if (typeof plan.lane !== 'string' || plan.lane.length === 0) fail('dispatch plan carries no lane')
  if (!Array.isArray(plan.sources) || plan.sources.length === 0) fail('dispatch plan carries no sources')
  const ids = new Set()
  for (const source of plan.sources) {
    if (typeof source?.id !== 'string' || ids.has(source.id)) fail(`dispatch plan source id is missing or duplicated: ${source?.id}`)
    ids.add(source.id)
    if (typeof source.dispatchable !== 'boolean' || typeof source.reason !== 'string') {
      fail(`dispatch plan source ${source.id} carries no dispatchable/reason pair`)
    }
    if (source.dispatchable) {
      if (source.reason !== dispatchReason) fail(`dispatch plan source ${source.id} is dispatchable with reason ${source.reason}`)
      if (plan.verification !== 'full') fail(`dispatch plan source ${source.id} is dispatchable on a ${plan.verification} verification plan`)
      if (assertDispatchable) assertDispatchable(source)
    } else if (!skipReasons.has(source.reason)) {
      fail(`dispatch plan source ${source.id} skips with unknown reason ${source.reason}`)
    }
  }
}

function renderPlanMarkdown(plan, {title = `${plan.lane} upstream auto-refresh dispatch`, detailOf = () => ''} = {}) {
  const lines = [`## ${title} — ${plan.generatedAt}`, '']
  for (const source of plan.sources) {
    const label = source.dispatchable ? '✅ dispatchable' : `⏸ skipped (${source.reason})`
    const detail = detailOf(source)
    lines.push(`- **${source.id}** — ${label}${detail ? `; ${detail}` : ''}`)
    if (source.openPullBranch) lines.push(`  - open refresh PR branch: \`${source.openPullBranch}\``)
    if (source.dispatched) lines.push('  - dispatched: refresh workflow run requested')
  }
  lines.push('', `- verification: ${plan.verification}`)
  return `${lines.join('\n')}\n`
}

// The plan is written before the first dispatch and after every outcome, so a
// mid-loop failure still leaves the evidence of what was already dispatched.
function planWriter(filePath, plan, options = {}) {
  if (!filePath.endsWith('.json')) fail('--out must end in .json (the markdown twin is derived from the path)')
  const markdownPath = filePath.replace(/\.json$/, '.md')
  const write = () => {
    fs.mkdirSync(path.dirname(filePath), {recursive: true})
    fs.writeFileSync(filePath, `${JSON.stringify(plan, null, 2)}\n`)
    fs.writeFileSync(markdownPath, renderPlanMarkdown(plan, options))
  }
  return {write, markdownPath}
}

// Overridable for hermetic tests; production goes through the gh CLI so the
// runner keeps a single credential path.
function dispatchWorkflow({workflow, repository, inputs, label, spawn = spawnSync}) {
  const argv = ['workflow', 'run', workflow, '--repo', repository]
  for (const [key, value] of inputs) argv.push('-f', `${key}=${value}`)
  const result = spawn('gh', argv, {encoding: 'utf8'})
  if (result.status !== 0) {
    fail(`DISPATCH_FAILED: gh workflow run for ${label}: ${(result.stderr || String(result.error) || 'no stderr').slice(0, 500)}`)
  }
}

async function runDispatch({lane, adapter, argv = process.argv.slice(2), env = process.env, fetchImpl = globalThis.fetch, nowMs: nowMsOverride, dispatchFn} = {}) {
  const args = parseArgs(argv)
  const nowMs = Number.isSafeInteger(Number(args['now-ms'])) ? Number(args['now-ms']) : (nowMsOverride ?? Date.now())
  const repository = args.repo || env.GITHUB_REPOSITORY
  if (!repository || !repository.includes('/')) fail('a repository (OWNER/NAME) is required via --repo or GITHUB_REPOSITORY')
  const apiBase = (args['api-base'] || DEFAULT_API_BASE).replace(/\/+$/, '')
  const tokenEnvName = args['token-env'] || 'GH_TOKEN'
  const token = env[tokenEnvName]
  const execute = args.execute === true
  const verified = Boolean(token)
  if (execute && !verified) fail(`--execute requires a token via --token-env ${tokenEnvName}`)

  const report = JSON.parse(fs.readFileSync(args.report, 'utf8'))
  const lock = JSON.parse(fs.readFileSync(args.lock, 'utf8'))
  const lockSources = Array.isArray(lock?.sources) ? lock.sources : (lock?.source ? [lock.source] : [])
  const lockSourceIds = new Set(lockSources.map(source => source?.id).filter(Boolean))
  validateReport(report, {lane})
  if (typeof adapter.validateReport !== 'function') fail('UPSTREAM_DISPATCH_ADAPTER_INVALID: adapter.validateReport is required')
  adapter.validateReport(report, {lane, lock, lockSourceIds})

  let openHeadRefs = null
  let recentFailure = false
  const verification = verified ? 'full' : 'partial'
  const github = {apiVersionHeader: adapter.apiVersionHeader === true, errorPrefix: adapter.githubErrorPrefix || 'GITHUB_API_FAILED'}
  if (verified) {
    openHeadRefs = await listOpenPullHeadRefs(fetchImpl, {apiBase, repository, token, ...github})
    recentFailure = await hasRecentRefreshFailure(fetchImpl, {apiBase, repository, token, workflowFile: lane.refreshWorkflow, nowMs, ...github})
  }

  const decided = decideSources({report, lane, adapter, openHeadRefs, recentFailure, verified})
  const plan = {
    schemaVersion: PLAN_SCHEMA_VERSION,
    lane: lane.id,
    generatedAt: new Date(nowMs).toISOString(),
    repository,
    verification,
    failureBackoffHours: FAILURE_BACKOFF_MS / (60 * 60 * 1000),
    sources: decided,
  }
  validatePlan(plan, {assertDispatchable: adapter.assertDispatchable})
  const writer = planWriter(args.out, plan, {title: adapter.planTitle, detailOf: adapter.planDetailText})
  writer.write()

  if (execute) {
    const lockApiPath = args['lock-api-path'] || lane.lockApiPath
    const dispatch = dispatchFn ?? (call => dispatchWorkflow({workflow: lane.refreshWorkflow, repository: call.repository, inputs: call.inputs, label: call.sourceId}))
    for (const source of plan.sources.filter(entry => entry.dispatchable)) {
      const reportSource = report.sources.find(entry => entry.id === source.id)
      const masterLock = JSON.parse(await readMasterFileText(fetchImpl, {apiBase, repository, token, filePath: lockApiPath, ...github}))
      if (adapter.alreadyAtTarget(masterLock, reportSource)) {
        source.dispatchable = false
        source.reason = 'already-refreshed-at-target'
        writer.write()
        continue
      }
      if (env.GITHUB_REF === 'refs/heads/master' && env.GITHUB_ACTIONS === 'true') {
        const {receiptKey, findReceipt} = require('./noop')
        let run
        try {
          const key = receiptKey(lane.id, source.id, reportSource.head, reportSource.drift?.to ?? null, 'HEAD')
          run = await findReceipt(fetchImpl, {apiBase, repository, token, workflow: lane.refreshWorkflow, key})
        } catch {
          console.warn('No verifiable no-op receipt for ' + source.id + '. Refreshing normally.')
        }
        if (run) {
          source.dispatchable = false
          source.reason = 'verified-noop'
          source.verificationRun = run
          writer.write()
          continue
        }
      }
      try {
        dispatch({lane: lane.id, repository, sourceId: source.id, source: reportSource, report, inputs: adapter.dispatchInputs(reportSource, report)})
      } catch (error) {
        source.dispatchable = false
        source.reason = 'dispatch-failed'
        writer.write()
        throw error
      }
      source.dispatched = true
      writer.write()
    }
  }

  validatePlan(plan, {assertDispatchable: adapter.assertDispatchable})
  writer.write()
  const dispatchableCount = plan.sources.filter(source => source.dispatchable).length
  const dispatchedCount = plan.sources.filter(source => source.dispatched).length
  return {
    plan,
    dispatchableCount,
    dispatchedCount,
    summary: `dispatch-refresh: ${dispatchableCount} dispatchable / ${plan.sources.length} source(s), verification=${plan.verification}${execute ? `, dispatched=${dispatchedCount}` : ' (dry run)'}${recentFailure ? ', recent refresh failure within backoff window' : ''}`,
  }
}

module.exports = {
  DEFAULT_API_BASE,
  DISPATCH_REASON,
  FAILURE_BACKOFF_MS,
  PLAN_SCHEMA_VERSION,
  PULLS_MAX_PAGES,
  PULLS_PAGE_SIZE,
  RUNS_LIST_SIZE,
  SKIP_REASONS,
  branchShapeRegex,
  decideSources,
  dispatchWorkflow,
  hasRecentRefreshFailure,
  listOpenPullHeadRefs,
  parseArgs,
  planWriter,
  readMasterFileText,
  renderPlanMarkdown,
  runDispatch,
  validatePlan,
}