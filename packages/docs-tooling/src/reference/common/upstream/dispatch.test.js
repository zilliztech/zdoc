'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {fetchStub, jsonResponse, recordingFetch} = require('./testing')
const {
  DISPATCH_REASON,
  FAILURE_BACKOFF_MS,
  PULLS_MAX_PAGES,
  PULLS_PAGE_SIZE,
  branchShapeRegex,
  decideSources,
  dispatchWorkflow,
  hasRecentRefreshFailure,
  listOpenPullHeadRefs,
  parseArgs,
  planWriter,
  readMasterFileText,
  runDispatch,
  validatePlan,
} = require('./dispatch')

const NOW_MS = Date.parse('2026-11-09T04:20:00.000Z')

const lane = Object.freeze({
  id: 'test',
  branchPrefix: 'test-upstream-refresh',
  refreshWorkflow: 'test-upstream-refresh.yml',
  lockApiPath: 'packages/x/lock.json',
})

const adapter = Object.freeze({
  apiVersionHeader: true,
  githubErrorPrefix: 'GITHUB_API_FAILED',
  validateReport(report, {lockSourceIds}) {
    for (const source of report.sources) {
      if (!lockSourceIds.has(source.id)) throw new Error(`watchdog report source ${source.id} is absent from the lock`)
    }
  },
  isSubstantive: source => (source.substantiveCount ?? 0) > 0,
  slugOf: source => source.id,
  alreadyAtTarget: (lock, source) => lock.sources.find(entry => entry.id === source.id)?.pin === source.head,
  dispatchInputs: source => [['source', source.id], ['draft_pr', 'true']],
  planDetail: source => ({head: source.head, pin: source.pin, substantiveCount: source.substantiveCount ?? 0}),
  planDetailText: source => `head \`${source.head}\``,
  planTitle: 'test upstream auto-refresh dispatch',
  assertDispatchable(source) {
    if (!(source.substantiveCount > 0)) throw new Error(`dispatch plan source ${source.id} is dispatchable without substantive drift`)
  },
})

function writeJson(dir, name, value) {
  const filePath = path.join(dir, name)
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`)
  return filePath
}

function report(sources) {
  return {schemaVersion: '2.0', lane: 'test', generatedOn: '2026-11-09T04:20:00.000Z', sources}
}

function source(overrides = {}) {
  return {
    id: 'alpha',
    repository: 'o/r',
    trackedRef: 'master',
    pin: 'a'.repeat(40),
    head: 'b'.repeat(40),
    status: 'drift',
    drift: {kind: 'upstream-change'},
    substantiveCount: 5,
    ...overrides,
  }
}

function routesFor({headRefs = [], failedUpdatedAt = null, masterLock = null} = {}) {
  const runs = failedUpdatedAt ? [{status: 'completed', conclusion: 'failure', updated_at: failedUpdatedAt}] : []
  return [
    ['/repos/o/r/pulls?', jsonResponse(headRefs.map(ref => ({head: {ref}})))],
    ['/repos/o/r/actions/workflows/', jsonResponse({workflow_runs: runs})],
    ['/repos/o/r/contents/', jsonResponse({
      encoding: 'base64',
      content: Buffer.from(JSON.stringify(masterLock ?? {sources: [{id: 'alpha', pin: 'a'.repeat(40)}]})).toString('base64'),
    })],
  ]
}

function runWith(dir, {argvExtra = [], routes, env = {GH_TOKEN: 't'}, dispatchCalls = []} = {}) {
  return runDispatch({
    lane,
    adapter,
    argv: [
      '--report', writeJson(dir, 'report.json', report([source()])),
      '--lock', writeJson(dir, 'lock.json', {sources: [{id: 'alpha', pin: {commit: 'a'.repeat(40)}}]}),
      '--out', path.join(dir, 'plan.json'),
      '--repo', 'o/r',
      '--now-ms', String(NOW_MS),
      ...argvExtra,
    ],
    env: {GITHUB_REPOSITORY: 'o/r', ...env},
    fetchImpl: fetchStub(routes ?? routesFor()),
    nowMs: NOW_MS,
    dispatchFn: call => dispatchCalls.push(call),
  })
}

test('parseArgs requires report/lock/out and accepts the execute flag', () => {
  assert.throws(() => parseArgs([]), /Usage/)
  assert.throws(() => parseArgs(['--report', 'r', '--lock', 'l']), /Usage/)
  assert.throws(() => parseArgs(['--report', 'r', '--lock', 'l', '--out', 'o', '--unknown', 'x']), /Usage/)
  const parsed = parseArgs(['--report', 'r', '--lock', 'l', '--out', 'o', '--execute'])
  assert.deepEqual([parsed.report, parsed.lock, parsed.out, parsed.execute], ['r', 'l', 'o', true])
})

test('branchShapeRegex anchors the hex tail under the lane prefix', () => {
  const regex = branchShapeRegex('test-upstream-refresh', 'zilliz-cli')
  assert.ok(regex.test('test-upstream-refresh/zilliz-cli-d8b19aeaa'))
  assert.ok(regex.test('test-upstream-refresh/zilliz-cli-75d821f5b4'))
  assert.ok(!regex.test('test-upstream-refresh/zilliz-cli-v2-abc1234'))
  assert.ok(!regex.test('test-upstream-refresh/zilliz-cli'))
  assert.ok(!regex.test('other-upstream-refresh/zilliz-cli-abcdef1'))
})

test('listOpenPullHeadRefs walks pages until a short one and fails closed on bad shapes', async () => {
  const requests = []
  const fullPage = Array.from({length: PULLS_PAGE_SIZE}, (_, index) => ({head: {ref: `b-${index}`}}))
  const walked = await listOpenPullHeadRefs(recordingFetch(fetchStub([
    [url => url.endsWith('page=1'), () => jsonResponse(fullPage)],
    [url => url.endsWith('page=2'), () => jsonResponse([{head: {ref: 'b-last'}}])],
  ]), requests), {apiBase: 'https://api.github.com', repository: 'o/r', token: 't'})
  assert.equal(walked.length, PULLS_PAGE_SIZE + 1)
  assert.deepEqual(requests.map(request => request.url), [
    'https://api.github.com/repos/o/r/pulls?state=open&per_page=100&page=1',
    'https://api.github.com/repos/o/r/pulls?state=open&per_page=100&page=2',
  ])

  await assert.rejects(
    () => listOpenPullHeadRefs(fetchStub([['/pulls?', jsonResponse({message: 'nope'})]]), {apiBase: 'https://api.github.com', repository: 'o/r', token: 't'}),
    /is not a list/,
  )
  await assert.rejects(
    () => listOpenPullHeadRefs(fetchStub([['/pulls?', jsonResponse([{head: {}}])]]), {apiBase: 'https://api.github.com', repository: 'o/r', token: 't'}),
    /without head\.ref/,
  )
  const alwaysFull = fetchStub([[url => url.includes('/pulls?'), () => jsonResponse(fullPage)]])
  await assert.rejects(
    () => listOpenPullHeadRefs(alwaysFull, {apiBase: 'https://api.github.com', repository: 'o/r', token: 't'}),
    new RegExp(`more than ${PULLS_MAX_PAGES * PULLS_PAGE_SIZE} open pulls`),
  )
})

test('hasRecentRefreshFailure keys on completion time and ignores other run states', async () => {
  const url = {apiBase: 'https://api.github.com', repository: 'o/r', token: 't', workflowFile: 'wf.yml', nowMs: NOW_MS}
  const run = updated_at => jsonResponse({workflow_runs: [{status: 'completed', conclusion: 'failure', updated_at}]})
  assert.equal(await hasRecentRefreshFailure(fetchStub([['/actions/', run(new Date(NOW_MS - 60 * 60 * 1000).toISOString())]]), url), true)
  assert.equal(await hasRecentRefreshFailure(fetchStub([['/actions/', run(new Date(NOW_MS - FAILURE_BACKOFF_MS - 1000).toISOString())]]), url), false)
  // A run created outside the window but finished inside it still blocks: the
  // window keys on updated_at only.
  assert.equal(await hasRecentRefreshFailure(fetchStub([['/actions/', run(new Date(NOW_MS - 1000).toISOString())]]), url), true)
  for (const state of [{status: 'in_progress', conclusion: null, updated_at: new Date(NOW_MS - 1000).toISOString()}, {status: 'completed', conclusion: 'success', updated_at: new Date(NOW_MS - 1000).toISOString()}]) {
    assert.equal(await hasRecentRefreshFailure(fetchStub([['/actions/', jsonResponse({workflow_runs: [state]})]]), url), false)
  }
  await assert.rejects(
    () => hasRecentRefreshFailure(fetchStub([['/actions/', jsonResponse({workflow_runs: 'nope'})]]), url),
    /is not a list/,
  )
})

test('readMasterFileText decodes base64 and rejects other encodings', async () => {
  const base = {apiBase: 'https://api.github.com', repository: 'o/r', token: 't', filePath: 'packages/x/lock.json'}
  const body = JSON.stringify({sources: []})
  const text = await readMasterFileText(fetchStub([['/contents/', jsonResponse({encoding: 'base64', content: Buffer.from(body).toString('base64')})]]), base)
  assert.equal(text, body)
  await assert.rejects(
    () => readMasterFileText(fetchStub([['/contents/', jsonResponse({encoding: 'utf8', content: 'x'})]]), base),
    /unexpected contents encoding utf8/,
  )
  await assert.rejects(
    () => readMasterFileText(fetchStub([['/contents/', jsonResponse({content: 'x'})]]), base),
    /carries no base64 content/,
  )
})

test('decideSources keeps the shared precedence and defers only the substantive rule', () => {
  const reportFixture = report([
    source({id: 'clean', status: 'no-drift'}),
    source({id: 'prose', substantiveCount: 0}),
    source({id: 'alpha'}),
  ])
  const unverified = decideSources({report: reportFixture, lane, adapter, openHeadRefs: null, recentFailure: false, verified: false})
  assert.deepEqual(unverified.map(entry => [entry.id, entry.reason]), [
    ['clean', 'no-drift'],
    ['prose', 'prose-only-drift'],
    ['alpha', 'unverified-no-token'],
  ])
  const blocked = decideSources({report: reportFixture, lane, adapter, openHeadRefs: ['test-upstream-refresh/alpha-abcdef1'], recentFailure: false, verified: true})
  assert.deepEqual([blocked[2].reason, blocked[2].openPullBranch], ['open-refresh-pr', 'test-upstream-refresh/alpha-abcdef1'])
  const backedoff = decideSources({report: reportFixture, lane, adapter, openHeadRefs: [], recentFailure: true, verified: true})
  assert.equal(backedoff[2].reason, 'recent-refresh-failure')
  const dispatchable = decideSources({report: reportFixture, lane, adapter, openHeadRefs: [], recentFailure: false, verified: true})
  assert.deepEqual([dispatchable[2].dispatchable, dispatchable[2].reason], [true, DISPATCH_REASON])
})

test('validatePlan enforces the closed reason vocabulary and the lane invariant', () => {
  const plan = (overrides = {}) => ({
    schemaVersion: 2,
    lane: 'test',
    generatedAt: '2026-11-09T04:20:00.000Z',
    repository: 'o/r',
    verification: 'full',
    failureBackoffHours: 24,
    sources: [{id: 'alpha', head: 'b'.repeat(40), pin: 'a'.repeat(40), substantiveCount: 5, dispatchable: true, reason: DISPATCH_REASON}],
    ...overrides,
  })
  validatePlan(plan(), {assertDispatchable: adapter.assertDispatchable})
  assert.throws(() => validatePlan(plan({schemaVersion: 1})), /schemaVersion must be 2/)
  assert.throws(() => validatePlan(plan({lane: undefined})), /no lane/)
  assert.throws(() => validatePlan(plan({verification: 'partial'}), {assertDispatchable: adapter.assertDispatchable}), /partial verification plan/)
  assert.throws(() => validatePlan(plan({sources: [{id: 'alpha', dispatchable: true, reason: 'made-up'}]})), /dispatchable with reason made-up/)
  assert.throws(() => validatePlan(plan({sources: [{id: 'alpha', dispatchable: false, reason: 'made-up'}]})), /unknown reason made-up/)
  assert.throws(
    () => validatePlan(plan({sources: [{id: 'alpha', dispatchable: true, reason: DISPATCH_REASON, substantiveCount: 0}]}), {assertDispatchable: adapter.assertDispatchable}),
    /without substantive drift/,
  )
})

test('planWriter writes the plan and its markdown twin and demands the .json suffix', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'upstream-dispatch-writer-'))
  try {
    const plan = {schemaVersion: 2, lane: 'test', generatedAt: '2026-11-09T04:20:00.000Z', verification: 'full', sources: [{id: 'alpha', head: 'b'.repeat(40), pin: 'a'.repeat(40), substantiveCount: 5, dispatchable: true, reason: DISPATCH_REASON}]}
    const writer = planWriter(path.join(dir, 'plan.json'), plan, {title: 'test upstream auto-refresh dispatch', detailOf: source => `head \`${source.head}\``})
    writer.write()
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'plan.json'), 'utf8')), plan)
    const markdown = fs.readFileSync(path.join(dir, 'plan.md'), 'utf8')
    assert.match(markdown, /^## test upstream auto-refresh dispatch — 2026-11-09T04:20:00.000Z/m)
    assert.match(markdown, /✅ dispatchable; head `/)
    assert.throws(() => planWriter(path.join(dir, 'plan.txt'), plan), /must end in \.json/)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('dispatchWorkflow shells the gh argv in order and names the label on failure', () => {
  const calls = []
  const spawn = (command, argv) => {
    calls.push({command, argv})
    return {status: 0}
  }
  dispatchWorkflow({workflow: 'wf.yml', repository: 'o/r', inputs: [['source', 'alpha'], ['draft_pr', 'true']], label: 'alpha', spawn})
  assert.deepEqual(calls, [{command: 'gh', argv: ['workflow', 'run', 'wf.yml', '--repo', 'o/r', '-f', 'source=alpha', '-f', 'draft_pr=true']}])
  assert.throws(
    () => dispatchWorkflow({workflow: 'wf.yml', repository: 'o/r', inputs: [], label: 'alpha', spawn: () => ({status: 1, stderr: 'gh: 403'})}),
    {message: 'DISPATCH_FAILED: gh workflow run for alpha: gh: 403'},
  )
})

test('a token-less dry run stays valid and marks the source unverified', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'upstream-dispatch-dry-'))
  try {
    const {plan, dispatchableCount, summary} = await runWith(dir, {env: {}})
    assert.equal(plan.verification, 'partial')
    assert.equal(plan.sources[0].reason, 'unverified-no-token')
    assert.equal(dispatchableCount, 0)
    assert.match(summary, /verification=partial/)
    assert.match(summary, /\(dry run\)/)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('--execute dispatches through the adapter inputs and re-checks the master lock', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'upstream-dispatch-exec-'))
  try {
    const dispatchCalls = []
    const {plan, dispatchedCount} = await runWith(dir, {argvExtra: ['--execute'], dispatchCalls})
    assert.equal(plan.sources[0].dispatched, true)
    assert.equal(dispatchedCount, 1)
    assert.equal(dispatchCalls.length, 1)
    assert.equal(dispatchCalls[0].sourceId, 'alpha')
    assert.deepEqual(dispatchCalls[0].inputs, [['source', 'alpha'], ['draft_pr', 'true']])
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('--execute skips a source the master lock already carries and survives a dispatch failure', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'upstream-dispatch-toctou-'))
  try {
    const dispatchCalls = []
    const skipped = await runWith(dir, {
      argvExtra: ['--execute'],
      routes: routesFor({masterLock: {sources: [{id: 'alpha', pin: 'b'.repeat(40)}]}}),
      dispatchCalls,
    })
    assert.deepEqual([skipped.plan.sources[0].dispatchable, skipped.plan.sources[0].reason], [false, 'already-refreshed-at-target'])
    assert.deepEqual(dispatchCalls, [])
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }

  const failDir = fs.mkdtempSync(path.join(os.tmpdir(), 'upstream-dispatch-fail-'))
  try {
    const outPath = path.join(failDir, 'plan.json')
    await assert.rejects(() => runDispatch({
      lane,
      adapter,
      argv: [
        '--report', writeJson(failDir, 'report.json', report([source()])),
        '--lock', writeJson(failDir, 'lock.json', {sources: [{id: 'alpha', pin: {commit: 'a'.repeat(40)}}]}),
        '--out', outPath,
        '--repo', 'o/r',
        '--execute',
      ],
      env: {GH_TOKEN: 't'},
      fetchImpl: fetchStub(routesFor()),
      nowMs: NOW_MS,
      dispatchFn: () => {
        throw new Error('DISPATCH_FAILED: gh workflow run for alpha: 403')
      },
    }), /DISPATCH_FAILED/)
    const plan = JSON.parse(fs.readFileSync(outPath, 'utf8'))
    assert.deepEqual([plan.sources[0].dispatchable, plan.sources[0].reason], [false, 'dispatch-failed'])
  } finally {
    fs.rmSync(failDir, {recursive: true, force: true})
  }
})

test('--execute without a token is rejected before any read', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'upstream-dispatch-notoken-'))
  try {
    await assert.rejects(() => runWith(dir, {argvExtra: ['--execute'], env: {}}), /--execute requires a token/)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})