'use strict'

// US-09 / PR-9: REST control-plane paid stages on the shared agent runtime.
// Hermetic: injected fake gateway clients/fetch only, zero network or paid calls.

const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const REPO_ROOT = path.resolve(__dirname, '..', '..')
const TOOLING_ROOT = path.join(REPO_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'rest')
const {
  REST_CONTROL_PLANE_SOURCE,
  REST_DATA_PLANE_SOURCE,
  assertRestStageEnabledForSource,
  listRestSources,
  resolveRestMode,
  restSourceAgents,
  restStageConfig,
  restStageEnabledForSource,
} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'restAgentRuntime'))
const {resolveRefreshPolicy} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'refreshPolicy'))
const {
  createRestStanceDecisionRecord,
  createRestStanceDecisionRecords,
  dualReadRestAdjudications,
  dualReadRestLedger,
  readRestDecisions,
  recordRestDecisions,
} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'restDecisions'))
const {normalizeRestAdjudications} = require(path.join(REPO_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'decision-store'))
const {loadRestUpstreamLedger} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'ledger'))
const {loadRestUpstreamAdjudications} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'adjudications'))
const {decideBatches} = require('./decide-batches')
const {planBranches} = require('./branch-plan')
const {describeChangeSet} = require('./describe-additions')
const {backfillFragments} = require('./describe-backfill')
const {translateChangeSet} = require('./translate-additions')
const {serializeDocument} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'formatter'))

function tmp(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), {recursive: true})
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
  return file
}

function decideDiff() {
  return {
    schemaVersion: '1.0',
    source: REST_CONTROL_PLANE_SOURCE,
    publicationTarget: 'zilliz',
    upstreamPin: 'e64f3bd77c94971d2352ca61eb86d1a1f11bf2cb',
    entries: [
      {
        id: 'upstream-modified|post /v2/things|01-things-v2.json|operation||||deprecated|',
        category: 'upstream-modified', opKey: 'post /v2/things', fragment: '01-things-v2.json',
        scope: 'operation', branch: '', responseStatus: '', field: '',
        change: {kind: 'deprecated', key: '', before: false, after: true}, evidence: '',
      },
      {
        id: 'upstream-modified|post /v2/things|01-things-v2.json|requestBody|||name|constraint|maxLength',
        category: 'upstream-modified', opKey: 'post /v2/things', fragment: '01-things-v2.json',
        scope: 'requestBody', branch: '', responseStatus: '', field: 'name',
        change: {kind: 'constraint', key: 'maxLength', before: 32, after: 50}, evidence: '',
      },
      {
        id: 'upstream-modified|delete /v2/things/{ID}|02-singles-v2.json|parameter|||dryRun:query|required|',
        category: 'upstream-modified', opKey: 'delete /v2/things/{ID}', fragment: '02-singles-v2.json',
        scope: 'parameter', branch: '', responseStatus: '', field: 'dryRun:query',
        change: {kind: 'required', key: '', before: false, after: true}, evidence: '',
      },
    ],
  }
}

function decideFetch(responses, calls = []) {
  return async (url, options) => {
    const body = JSON.parse(options.body)
    const prompt = body.messages[1].content
    const fragment = prompt.includes('01-things') ? '01-things-v2.json' : '02-singles-v2.json'
    calls.push({url, fragment, prompt})
    return {
      ok: true,
      status: 200,
      text: async () => '',
      json: async () => ({choices: [{message: {content: responses[fragment] ?? JSON.stringify({decisions: []})}}]}),
    }
  }
}

const FRAGMENT_PLAN = {
  openapi: '3.0.1',
  paths: {
    '/v2/etl/merge': {post: {requestBody: {content: {'application/json': {schema: {anyOf: [
      {'x-tab-label': 'use volume', properties: {clusterId: {type: 'string'}}},
      {'x-tab-label': 'use object storage', properties: {objectUrl: {type: 'string'}}},
    ]}}}}}},
  },
}

function branchDiff() {
  return {
    source: REST_CONTROL_PLANE_SOURCE,
    upstreamPin: 'a'.repeat(40),
    entries: [{
      id: 'unattributed|post /v2/etl/merge|19-etl-v2.json|requestBody|||onError|field-uncovered|',
      category: 'unattributed', opKey: 'post /v2/etl/merge', fragment: '19-etl-v2.json', scope: 'requestBody',
      field: 'onError', change: {kind: 'field-uncovered', before: null,
        after: {type: 'string', enum: ['fail', 'cancel'], description: 'Error handling mode.'}}, evidence: '',
    }],
  }
}

const DESCRIBE_CHANGE_SET = {
  schemaVersion: '1.0',
  source: REST_CONTROL_PLANE_SOURCE,
  diffDigest: 'sha256:' + 'a'.repeat(64),
  entries: [{
    diffEntryId: 'upstream-added-field|post /v2/x|05-a.json|response||200|result|field-uncovered|',
    kind: 'addition',
    targetFragment: '05-a.json',
    opPath: '/paths/~1v2~1x/post/responses/200/content/application~1json/schema/properties',
    value: {result: {type: 'string'}},
  }],
}

const TRANSLATE_CHANGE_SET = {
  schemaVersion: '1.0',
  source: REST_CONTROL_PLANE_SOURCE,
  diffDigest: 'sha256:' + 'a'.repeat(64),
  entries: [
    {diffEntryId: 'mirror-1', kind: 'mirror', targetFragment: '01-a.json', opPath: '/paths/x', value: {type: 'object'}},
    {
      diffEntryId: 'upstream-added-field|post /v2/x|01-a.json|response||200|result|field-uncovered|',
      kind: 'addition', targetFragment: '01-a.json',
      opPath: '/paths/~1v2~1x/post/responses/200/content/application~1json/schema/properties',
      value: {result: {type: 'string', description: 'The result.'}},
    },
    {diffEntryId: 'constraint-1', kind: 'constraint', targetFragment: '01-a.json', opPath: '/paths/x/deprecated', value: true},
  ],
}

function fakeTranslationClient(calls = []) {
  return {
    model: 'test-model',
    async decide({system, user}) {
      const parsed = JSON.parse(user)
      const items = parsed.items || []
      calls.push({system, items})
      return JSON.stringify({
        translations: items.map(item => ({
          id: item.id,
          translation: system.includes('into Japanese') ? `日本語:${item.text}` : `中文:${item.text}`,
        })),
      })
    },
  }
}

test('rest/lane.yaml splits control-plane paid stages from data-plane deterministic translation', () => {
  const sources = listRestSources()
  assert.deepEqual(sources.map(source => [source.id, source.api_surface]), [
    [REST_CONTROL_PLANE_SOURCE, 'control-plane'],
    [REST_DATA_PLANE_SOURCE, 'data-plane'],
  ])
  const controlAgents = restSourceAgents(REST_CONTROL_PLANE_SOURCE)
  for (const stageId of ['decide-batches', 'branch-plan', 'describe-additions', 'describe-backfill', 'translate-additions']) {
    assert.equal(controlAgents.includes(stageId), true, stageId)
    assert.equal(restStageEnabledForSource(REST_CONTROL_PLANE_SOURCE, stageId), true, stageId)
    assert.equal(restStageConfig(stageId).id, stageId)
  }
  assert.deepEqual(restSourceAgents(REST_DATA_PLANE_SOURCE), ['translate-additions'], 'PR-9 (H13): the data plane runs the shared zh/ja translation stage in the same refresh/PR')
  for (const stageId of ['decide-batches', 'branch-plan', 'describe-additions', 'describe-backfill']) {
    assert.equal(restStageEnabledForSource(REST_DATA_PLANE_SOURCE, stageId), false, stageId)
  }
  assert.equal(restStageEnabledForSource(REST_DATA_PLANE_SOURCE, 'translate-additions'), true, 'translate-additions')
  assert.throws(
    () => assertRestStageEnabledForSource(REST_DATA_PLANE_SOURCE, 'decide-batches'),
    /REST_UPSTREAM_STAGE_SOURCE_DISABLED/,
  )
})

test('refresh policy maps mode and kill switch to delivery while keeping evidence', () => {
  const base = {source: REST_CONTROL_PLANE_SOURCE}
  assert.equal(resolveRefreshPolicy({...base, mode: 'report'}).deliver, false)
  assert.equal(resolveRefreshPolicy({...base, mode: 'report'}).reason, 'report-mode')
  assert.equal(resolveRefreshPolicy({...base, mode: 'stage'}).deliver, false)
  assert.equal(resolveRefreshPolicy({...base, mode: 'stage'}).reason, 'stage-mode')
  const apply = resolveRefreshPolicy({...base, mode: 'apply'})
  assert.equal(apply.deliver, true)
  assert.equal(apply.reason, 'apply')
  const killed = resolveRefreshPolicy({...base, mode: 'apply', killSwitch: '1'})
  assert.equal(killed.deliver, false)
  assert.equal(killed.reason, 'kill-switch')
  assert.equal(killed.killSwitchBlocked, true)
  const killedStage = resolveRefreshPolicy({...base, mode: 'stage', killSwitch: '1'})
  assert.equal(killedStage.deliver, false)
  assert.equal(killedStage.killSwitchBlocked, true)
  const dataPlane = resolveRefreshPolicy({source: REST_DATA_PLANE_SOURCE, mode: 'apply'})
  assert.equal(dataPlane.controlPlane, false)
  assert.equal(dataPlane.stages['decide-batches'], false)
  assert.throws(() => resolveRestMode('bogus'), /UPSTREAM_STAGING_MODE_UNKNOWN/)
})

test('decide-batches report mode degrades a missing key to pending and writes no stage output', async () => {
  const dir = tmp('rest-decide-report-')
  try {
    const diffPath = writeJson(path.join(dir, 'diff.json'), decideDiff())
    const outPath = path.join(dir, 'decisions.jsonl')
    const reportPath = path.join(dir, 'decision-report.json')
    let called = 0
    const result = await decideBatches({
      diffPath,
      outPath,
      reportPath,
      mode: 'report',
      env: {},
      fetchImpl: async () => { called += 1; throw new Error('report mode must not call without a key') },
    })
    assert.equal(called, 0)
    assert.equal(fs.existsSync(outPath), false, 'report mode must not write decisions.jsonl')
    assert.equal(fs.existsSync(reportPath), true, 'pending report artifact is written')
    const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'))
    assert.equal(report.mode, 'report')
    assert.equal(report.batches.length, 0)
    assert.equal(report.pending.length, 2)
    assert.ok(report.pending.every(entry => entry.reason === 'missing-provider-key'))
    assert.equal(result.summary.stances, 0)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('decide-batches stage/apply fail closed on a missing key while report succeeds', async () => {
  const dir = tmp('rest-decide-missing-')
  try {
    const diffPath = writeJson(path.join(dir, 'diff.json'), decideDiff())
    await assert.rejects(
      () => decideBatches({diffPath, outPath: path.join(dir, 'out.jsonl'), mode: 'apply', env: {}}),
      /AGENT_PROVIDER_KEY_MISSING/,
    )
    await assert.rejects(
      () => decideBatches({diffPath, outPath: path.join(dir, 'out.jsonl'), mode: 'stage', apiKeyEnv: 'MISSING_KEY', env:{}}),
      /REST_UPSTREAM_DECIDE_API_KEY_MISSING/,
    )
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('decide-batches enforces max-items, deadline and cost caps as explicit pending', async () => {
  const dir = tmp('rest-decide-caps-')
  try {
    const diffPath = writeJson(path.join(dir, 'diff.json'), decideDiff())
    const fullResponses = {
      '01-things-v2.json': JSON.stringify({decisions: [
        {diffEntryId: 'upstream-modified|post /v2/things|01-things-v2.json|operation||||deprecated|', action: 'adopt'},
        {diffEntryId: 'upstream-modified|post /v2/things|01-things-v2.json|requestBody|||name|constraint|maxLength', action: 'adopt'},
      ]}),
      '02-singles-v2.json': JSON.stringify({decisions: [
        {diffEntryId: 'upstream-modified|delete /v2/things/{ID}|02-singles-v2.json|parameter|||dryRun:query|required|', action: 'adopt'},
      ]}),
    }
    const capped = await decideBatches({
      diffPath,
      mode: 'report',
      reportPath: path.join(dir, 'max-items-report.json'),
      limits: {maxItems: 1, batchSize: 1},
      env: {TEST_KEY: 'k'},
      apiKeyEnv: 'TEST_KEY',
      baseUrl: 'https://gateway.invalid',
      model: 'm',
      fetchImpl: decideFetch(fullResponses),
    })
    assert.equal(capped.batches.length, 1)
    assert.equal(capped.summary.batches, 1)
    assert.deepEqual(capped.pending.map(entry => [entry.id, entry.reason]), [['02-singles-v2.json', 'pending-over-cap']])
    await assert.rejects(
      () => decideBatches({
        diffPath, outPath: path.join(dir, 'capped.jsonl'), mode: 'apply',
        limits: {maxItems: 1, batchSize: 1}, env: {TEST_KEY: 'k'}, apiKeyEnv: 'TEST_KEY',
        baseUrl: 'https://gateway.invalid', model: 'm', fetchImpl: decideFetch(fullResponses),
      }),
      /REST_UPSTREAM_DECIDE_BATCH_FAILED.*pending-over-cap/,
    )

    let fakeNow = 1000
    const deadlineClient = {
      model: 'm',
      async decide({user}) {
        fakeNow += 200
        const prompt = user
        const decisions = prompt.includes('01-things')
          ? [
            {diffEntryId: 'upstream-modified|post /v2/things|01-things-v2.json|operation||||deprecated|', action: 'adopt'},
            {diffEntryId: 'upstream-modified|post /v2/things|01-things-v2.json|requestBody|||name|constraint|maxLength', action: 'adopt'},
          ]
          : [{diffEntryId: 'upstream-modified|delete /v2/things/{ID}|02-singles-v2.json|parameter|||dryRun:query|required|', action: 'adopt'}]
        return {content: JSON.stringify({decisions}), usage: {}, costUsd: 0.01}
      },
    }
    const deadline = await decideBatches({
      diffPath, mode: 'report', reportPath: path.join(dir, 'deadline-report.json'),
      limits: {deadlineMs: 100, batchSize: 1, attempts: 1}, now: () => fakeNow, client: deadlineClient, env: {},
    })
    assert.equal(deadline.batches.length, 1)
    assert.deepEqual(deadline.pending.map(entry => [entry.id, entry.reason]), [['02-singles-v2.json', 'deadline']])

    const budget = await decideBatches({
      diffPath, mode: 'report', reportPath: path.join(dir, 'budget-report.json'),
      limits: {maxCostUsd: 0.01, batchSize: 1, attempts: 1}, client: deadlineClient, env: {},
    })
    assert.equal(budget.batches.length, 1)
    assert.deepEqual(budget.pending.map(entry => [entry.id, entry.reason]), [['02-singles-v2.json', 'budget-exhausted']])
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('decide-batches replays agent-decisions offline with zero calls and refuses to overwrite the input', async () => {
  const dir = tmp('rest-decide-replay-')
  try {
    const diffPath = writeJson(path.join(dir, 'diff.json'), decideDiff())
    const responses = {
      '01-things-v2.json': JSON.stringify({decisions: [
        {diffEntryId: 'upstream-modified|post /v2/things|01-things-v2.json|operation||||deprecated|', action: 'adopt'},
        {diffEntryId: 'upstream-modified|post /v2/things|01-things-v2.json|requestBody|||name|constraint|maxLength', action: 'adopt'},
      ]}),
      '02-singles-v2.json': JSON.stringify({decisions: [
        {diffEntryId: 'upstream-modified|delete /v2/things/{ID}|02-singles-v2.json|parameter|||dryRun:query|required|', action: 'adopt'},
      ]}),
    }
    const artifactPath = path.join(dir, 'agent-decisions.jsonl')
    const outPath = path.join(dir, 'decisions.jsonl')
    await decideBatches({
      diffPath, outPath, mode: 'apply', reportPath: path.join(dir, 'report.json'),
      agentDecisionsOut: artifactPath, env: {TEST_KEY: 'k'}, apiKeyEnv: 'TEST_KEY',
      baseUrl: 'https://gateway.invalid', model: 'm', fetchImpl: decideFetch(responses),
    })
    const originalArtifact = fs.readFileSync(artifactPath, 'utf8')
    const originalOut = fs.readFileSync(outPath, 'utf8')
    let calls = 0
    const replayOut = path.join(dir, 'replayed.jsonl')
    const replayed = await decideBatches({
      diffPath, outPath: replayOut, mode: 'apply', reportPath: path.join(dir, 'replay-report.json'),
      replayDecisionsPath: artifactPath, env: {},
      client: {model: 'm', async decide() { calls += 1; throw new Error('replay must not call') }},
    })
    assert.equal(calls, 0)
    assert.equal(fs.readFileSync(replayOut, 'utf8'), originalOut)
    assert.equal(fs.readFileSync(artifactPath, 'utf8'), originalArtifact)
    assert.equal(replayed.replay.used, true)
    assert.equal(replayed.replay.source, artifactPath)
    await assert.rejects(
      () => decideBatches({diffPath, outPath: artifactPath, mode: 'apply', replayDecisionsPath: artifactPath, env: {}}),
      /REST_UPSTREAM_REPLAY_OVERWRITE/,
    )
    assert.equal(fs.readFileSync(artifactPath, 'utf8'), originalArtifact)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('branch-plan report degrades missing key, replays offline, and keeps the legacy result shape', async () => {
  const dir = tmp('rest-branch-runtime-')
  try {
    const diffPath = writeJson(path.join(dir, 'diff.json'), branchDiff())
    const fragmentsDir = path.join(dir, 'fragments')
    fs.mkdirSync(fragmentsDir, {recursive: true})
    fs.writeFileSync(path.join(fragmentsDir, '19-etl-v2.json'), `${JSON.stringify(FRAGMENT_PLAN, null, 2)}\n`)
    const report = await planBranches({
      diffPath, fragmentsDir, mode: 'report', reportPath: path.join(dir, 'branch-report.json'), env: {},
      limitArgs: null,
    })
    assert.deepEqual(report, {records: 1, placements: 0, rejected: []})
    const reportDoc = JSON.parse(fs.readFileSync(path.join(dir, 'branch-report.json'), 'utf8'))
    assert.equal(reportDoc.mode, 'report')
    assert.deepEqual(reportDoc.pending.map(entry => entry.reason), ['missing-provider-key'])
    assert.equal(fs.existsSync(path.join(dir, 'branch-plan.json')), false)

    await assert.rejects(
      () => planBranches({diffPath, fragmentsDir, outPath: path.join(dir, 'o.json'), mode: 'apply', env: {}}),
      /AGENT_PROVIDER_KEY_MISSING/,
    )

    const artifactPath = path.join(dir, 'agent-decisions.jsonl')
    const outPath = path.join(dir, 'branch-plan.json')
    const fetchImpl = async (url, options) => {
      const body = JSON.parse(options.body)
      const record = JSON.parse(body.messages[1].content.split('\n\n')[1].trim())
      return {ok: true, status: 200, text: async () => '', json: async () => ({choices: [{message: {content: JSON.stringify({
        placements: [{diffEntryId: record.diffEntryId, targets: ['use volume'], reason: 'ok'}],
        reorganizations: [],
      })}}]})}
    }
    await planBranches({
      diffPath, fragmentsDir, outPath, mode: 'apply', agentDecisionsOut: artifactPath,
      env: {TEST_KEY: 'k'}, apiKeyEnv: 'TEST_KEY', baseUrl: 'https://gateway.invalid', model: 'm', fetchImpl,
    })
    const firstPlan = fs.readFileSync(outPath, 'utf8')
    const originalArtifact = fs.readFileSync(artifactPath, 'utf8')
    let calls = 0
    const replayOut = path.join(dir, 'replayed-plan.json')
    await planBranches({
      diffPath, fragmentsDir, outPath: replayOut, mode: 'apply', replayDecisionsPath: artifactPath, env: {},
      client: {model: 'm', async decide() { calls += 1; throw new Error('replay must not call') }},
    })
    assert.equal(calls, 0)
    assert.equal(fs.readFileSync(replayOut, 'utf8'), firstPlan)
    assert.equal(fs.readFileSync(artifactPath, 'utf8'), originalArtifact)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('describe-additions report degrades missing key to pending while apply fails closed', async () => {
  const report = await describeChangeSet({
    changeSet: structuredClone(DESCRIBE_CHANGE_SET), mode: 'report', env: {},
  })
  assert.equal(report.report.describedNodes, 0)
  assert.equal(report.report.degraded.length, 1)
  assert.match(report.report.degraded[0].reason, /gateway key .* is not set/)
  assert.deepEqual(report.report.pending.map(entry => entry.reason), ['missing-provider-key'])
  await assert.rejects(
    () => describeChangeSet({changeSet: structuredClone(DESCRIBE_CHANGE_SET), mode: 'apply', env: {}}),
    /AGENT_PROVIDER_KEY_MISSING/,
  )
})

test('describe-backfill report degrades missing key without writing fragments and apply fails closed', async () => {
  const dir = tmp('rest-backfill-runtime-')
  try {
    const fragmentsDir = path.join(dir, 'fragments')
    fs.mkdirSync(fragmentsDir, {recursive: true})
    const filePath = path.join(fragmentsDir, '05-a.json')
    fs.writeFileSync(filePath, serializeDocument({
      openapi: '3.0.1',
      info: {title: 'REST', version: 'v2'},
      components: {schemas: {Thing: {type: 'object', properties: {name: {type: 'string'}}}}},
    }))
    const before = fs.readFileSync(filePath, 'utf8')
    const result = await backfillFragments({fragmentsDir, mode: 'report', env: {}})
    assert.equal(result.allDegraded, true)
    assert.ok(result.degraded.length > 0)
    assert.ok(result.degraded.every(item => /gateway key .* is not set/.test(item.reason)))
    assert.equal(result.pending.length, result.plan.length)
    assert.equal(fs.readFileSync(filePath, 'utf8'), before)
    await assert.rejects(
      () => backfillFragments({fragmentsDir, mode: 'apply', env: {}}),
      /AGENT_PROVIDER_KEY_MISSING/,
    )
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('translate-additions report degrades missing key, apply fails closed, and replay makes zero calls', async () => {
  const report = await translateChangeSet({
    changeSet: structuredClone(TRANSLATE_CHANGE_SET), mode: 'report', env: {},
    client: {model: 'x', async decide() { throw new Error('report must not call') }},
  })
  assert.equal(report.report.complete, false)
  assert.equal(report.pending.complete, false)
  assert.ok(report.pending.pending.length > 0)
  await assert.rejects(
    () => translateChangeSet({changeSet: structuredClone(TRANSLATE_CHANGE_SET), mode: 'apply', env: {}}),
    /AGENT_PROVIDER_KEY_MISSING/,
  )

  const dir = tmp('rest-translate-replay-')
  try {
    const artifactPath = path.join(dir, 'agent-decisions.jsonl')
    const calls = []
    const first = await translateChangeSet({
      changeSet: structuredClone(TRANSLATE_CHANGE_SET), mode: 'apply',
      client: fakeTranslationClient(calls), agentDecisionsOut: artifactPath, env: {},
    })
    assert.equal(first.complete, true)
    assert.ok(calls.length > 0)
    const originalArtifact = fs.readFileSync(artifactPath, 'utf8')
    const replayedCalls = []
    const replayed = await translateChangeSet({
      changeSet: structuredClone(TRANSLATE_CHANGE_SET), mode: 'apply', env: {},
      replayDecisionsPath: artifactPath,
      client: {model: 'x', async decide() { replayedCalls.push(1); throw new Error('replay must not call') }},
    })
    assert.equal(replayedCalls.length, 0)
    assert.equal(replayed.complete, true)
    assert.equal(replayed.report.replay.used, true)
    assert.equal(fs.readFileSync(artifactPath, 'utf8'), originalArtifact)
    assert.deepEqual(replayed.changeSet, first.changeSet)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('REST decisions.write canonical store, keep legacy files read-only, and dual-read both', () => {
  const dir = tmp('rest-decisions-store-')
  try {
    const storePath = path.join(dir, 'decisions.jsonl')
    const ledgerPath = path.join(dir, 'ledger.json')
    const adjudicationsPath = path.join(dir, 'adjudications.json')
    writeJson(ledgerPath, {schemaVersion: '1.0', entries: [{
      opKey: 'get /v1/vector/collections',
      source: REST_DATA_PLANE_SOURCE,
      firstSeenPin: 'a'.repeat(40),
      firstSeenAt: '2026-10-28',
      classification: 'external',
      reason: 'confirm external surface',
      owner: 'rest-upstream-bootstrap',
      decidedAt: '2026-10-28',
    }]})
    const adjudicationsText = `${JSON.stringify({
      schemaVersion: 1,
      adjudications: [{
        source: REST_DATA_PLANE_SOURCE,
        opKey: 'post /v2/vectordb/entities/upsert',
        scope: 'requestBody',
        fieldPath: 'writeCondition.op',
        decision: 'upstream-truth',
        facts: ['writeCondition.op accepts only {gt, gte}'],
        specLiterals: ['gt', 'gte'],
        evidence: {pr: 1414},
        decidedAt: '2026-11-23',
        decidedBy: 'human-review',
      }],
    }, null, 2)}\n`
    fs.writeFileSync(adjudicationsPath, adjudicationsText)
    const ledgerBefore = fs.readFileSync(ledgerPath, 'utf8')

    const stanceRecords = createRestStanceDecisionRecords({
      source: REST_CONTROL_PLANE_SOURCE,
      stances: [
        {diffEntryId: 'entry-adopt', action: 'adopt'},
        {diffEntryId: 'entry-ledger', action: 'ledger', classification: 'deferred', reason: 'new op', opKey: 'post /v2/new'},
      ],
      upstreamPin: 'b'.repeat(40),
      stage: 'decide-batches',
    })
    assert.equal(stanceRecords.length, 2)
    const written = recordRestDecisions({storePath, records: stanceRecords})
    assert.equal(written.results.every(entry => entry.appended), true)
    assert.equal(fs.readFileSync(ledgerPath, 'utf8'), ledgerBefore)
    assert.equal(fs.readFileSync(adjudicationsPath, 'utf8'), adjudicationsText)

    const duplicate = recordRestDecisions({storePath, records: stanceRecords})
    assert.equal(duplicate.results.every(entry => entry.duplicate && !entry.appended), true)
    const conflicting = createRestStanceDecisionRecord({
      source: REST_CONTROL_PLANE_SOURCE,
      stance: {diffEntryId: 'entry-adopt', action: 'skip', reason: 'changed'},
      upstreamPin: 'b'.repeat(40),
    })
    assert.throws(() => recordRestDecisions({storePath, records: [conflicting]}), /DECISION_STORE_CONFLICT/)
    assert.throws(
      () => recordRestDecisions({storePath: ledgerPath, records: [stanceRecords[0]]}),
      /DECISION_STORE_LEGACY_WRITE_FORBIDDEN/,
    )

    const dual = readRestDecisions({storePath, legacyFiles: [ledgerPath, adjudicationsPath]})
    assert.equal(dual.records.length, stanceRecords.length + 2)

    const ledgerView = dualReadRestLedger({
      legacyLedger: JSON.parse(ledgerBefore),
      records: stanceRecords,
    })
    assert.ok(ledgerView.entries.some(entry => entry.opKey === 'post /v2/new' && entry.classification === 'deferred'))
    assert.ok(ledgerView.entries.some(entry => entry.opKey === 'get /v1/vector/collections'))

    const adjudicationRecords = normalizeRestAdjudications({text: adjudicationsText, legacyPath: adjudicationsPath})
    const adjudicationView = dualReadRestAdjudications({
      legacyAdjudications: JSON.parse(adjudicationsText),
      records: [...stanceRecords, ...adjudicationRecords],
    })
    assert.equal(adjudicationView.adjudications.length, 1)

    // Legacy consumers dual-read the canonical store when it sits next to them.
    const loadedLedger = loadRestUpstreamLedger(ledgerPath)
    assert.ok(loadedLedger.entries.some(entry => entry.opKey === 'post /v2/new'))
    const loadedAdjudications = loadRestUpstreamAdjudications(adjudicationsPath)
    assert.equal(loadedAdjudications.adjudications.length, 1)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})
