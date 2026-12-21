'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {createProviderAccount} = require('./agent-provider')
const {
  defineStage,
  readDecisionsArtifact,
  runAgentStage,
  writeAgentRunArtifacts,
} = require('./agent-runtime')
const {validateAgentReportArtifact} = require('./production-schemas')

function parseJsonlOrArray(content) {
  const text = String(content ?? '').trim()
  if (!text) return []
  if (text.startsWith('[')) return JSON.parse(text)
  return text.split('\n').filter(line => line.trim().length > 0).map(line => JSON.parse(line))
}

function makeStage(overrides = {}) {
  return defineStage({
    id: overrides.id ?? 'describe',
    renderPrompt: overrides.renderPrompt ?? (({batch}) => ({
      system: 'test-system',
      user: JSON.stringify(batch.map(item => ({id: item.id, text: item.text ?? item.id}))),
    })),
    parse: overrides.parse ?? parseJsonlOrArray,
    validateDecision: overrides.validateDecision ?? ((decision, {item}) => {
      if (typeof decision.text !== 'string' || decision.text.length === 0) return {ok: false, reason: 'text-required'}
      assert.equal(decision.id, item.id)
      return {ok: true, decision: {...decision, validated: true}}
    }),
    apply: overrides.apply ?? (({accepted}) => ({applied: accepted.map(entry => ({id: entry.id})), proposals: []})),
    acceptance: overrides.acceptance,
    decisionId: overrides.decisionId,
    missingKey: overrides.missingKey,
    defaultMode: overrides.defaultMode,
    defaultLimits: overrides.defaultLimits,
  })
}

function makeClient({usage = null, costUsd, onDecide, failFirst = false, calls = []} = {}) {
  let callNumber = 0
  return {
    model: 'test-model',
    calls,
    async decide(input) {
      callNumber += 1
      calls.push(input)
      if (onDecide) return onDecide({...input, callNumber})
      if (failFirst && callNumber === 1) throw new Error('transient gateway failure')
      const batch = JSON.parse(input.user)
      const content = JSON.stringify(batch.map(item => ({id: item.id, text: `zh:${item.text ?? item.id}`})))
      if (costUsd !== undefined) return {content, usage, costUsd}
      return usage ? {content, usage} : content
    },
  }
}

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'zdoc-agent-runtime-'))
}

test('mode off is the default and makes no client calls', async () => {
  let called = false
  const report = await runAgentStage({
    stage: makeStage(),
    lane: 'cloud-sdk',
    items: [{id: 'a', text: 'A'}],
    client: {model: 'x', decide() { called = true; throw new Error('must not call') }},
    env: {},
  })
  assert.equal(called, false)
  assert.equal(report.mode, 'off')
  assert.equal(report.status, 'off')
  assert.equal(report.counts.calls, 0)
  assert.equal(report.counts.items, 1)
  assert.equal(report.counts.pending, 0)
  assert.equal(report.callEvents.length, 0)
  validateAgentReportArtifact(report)
})

test('live proposals batch records usage, cost, call events and validation', async () => {
  const account = createProviderAccount({scope: 'cloud-sdk', pricing: {inputUsdPerMillion: 1, cachedInputUsdPerMillion: 0.1, outputUsdPerMillion: 2}})
  const client = makeClient({usage: {input_tokens: 100_000, cached_input_tokens: 10_000, output_tokens: 50_000}})
  const report = await runAgentStage({
    stage: makeStage(),
    lane: 'cloud-sdk',
    scope: 'cloud-sdk',
    items: [{id: 'a', text: 'Alpha'}, {id: 'b', text: 'Beta'}],
    mode: 'proposals',
    client,
    account,
  })
  assert.equal(report.status, 'proposals')
  assert.equal(report.model, 'test-model')
  assert.equal(report.counts.accepted, 2)
  assert.equal(report.counts.proposals, 2)
  assert.equal(report.counts.calls, 1)
  assert.equal(report.counts.rejected, 0)
  assert.deepEqual(report.decisions.map(decision => decision.id), ['a', 'b'])
  assert.equal(report.decisions[0].validated, true)
  assert.equal(report.results.proposals.length, 2)
  assert.deepEqual(report.usage, {
    inputTokens: 100_000,
    cachedInputTokens: 10_000,
    outputTokens: 50_000,
    totalTokens: 150_000,
    costUsd: 0.191,
  })
  assert.equal(report.callEvents.length, 1)
  assert.equal(report.callEvents[0].status, 'ok')
  assert.equal(report.callEvents[0].costUsd, 0.191)
  assert.equal(report.callEvents[0].usage.costUsd, 0.191)
  assert.equal(report.accounting.totals.calls, 1)
  assert.equal(report.accounting.totals.costUsd, 0.191)
  assert.equal(report.accounting.scopes['cloud-sdk'].calls, 1)
  validateAgentReportArtifact(report)
})

test('max-items overflow processes a deterministic prefix and lists pending-over-cap', async () => {
  const calls = []
  const report = await runAgentStage({
    stage: makeStage(),
    lane: 'rest',
    items: ['a', 'b', 'c', 'd', 'e'].map(id => ({id, text: id})),
    mode: 'proposals',
    limits: {maxItems: 2, batchSize: 1},
    client: makeClient({calls}),
  })
  assert.equal(report.status, 'proposals')
  assert.equal(calls.length, 2)
  assert.equal(report.counts.accepted, 2)
  assert.equal(report.counts.batches, 2)
  assert.deepEqual(report.decisions.map(decision => decision.id), ['a', 'b'])
  assert.equal(report.counts.pending, 3)
  assert.deepEqual(report.results.pending.map(entry => [entry.id, entry.reason]), [
    ['c', 'pending-over-cap'],
    ['d', 'pending-over-cap'],
    ['e', 'pending-over-cap'],
  ])
})

test('pending-only overflow makes zero calls and lists every item as pending', async () => {
  let called = false
  const report = await runAgentStage({
    stage: makeStage(),
    lane: 'rest',
    items: [{id: 'a'}, {id: 'b'}, {id: 'c'}],
    mode: 'proposals',
    limits: {maxItems: 2, overflow: 'pending-only'},
    client: {model: 'x', decide() { called = true; throw new Error('must not call') }},
  })
  assert.equal(called, false)
  assert.equal(report.status, 'skipped')
  assert.equal(report.reason, 'pending-only-over-cap')
  assert.equal(report.counts.calls, 0)
  assert.equal(report.counts.pending, 3)
  assert.deepEqual(report.results.pending.map(entry => [entry.reason, entry.detail]), [
    ['pending-over-cap', 'pending-only'],
    ['pending-over-cap', 'pending-only'],
    ['pending-over-cap', 'pending-only'],
  ])
})

test('max-batches caps executed batches and reports the remainder pending', async () => {
  const calls = []
  const report = await runAgentStage({
    stage: makeStage(),
    lane: 'cli',
    items: ['a', 'b', 'c', 'd'].map(id => ({id})),
    mode: 'proposals',
    limits: {maxItems: 10, batchSize: 1, maxBatches: 2},
    client: makeClient({calls}),
  })
  assert.equal(calls.length, 2)
  assert.equal(report.counts.accepted, 2)
  assert.deepEqual(report.results.pending.map(entry => [entry.id, entry.reason, entry.detail]), [
    ['c', 'pending-over-cap', 'max-batches'],
    ['d', 'pending-over-cap', 'max-batches'],
  ])
})

test('batching splits by batchSize and oversized items fail closed', async () => {
  const calls = []
  const report = await runAgentStage({
    stage: makeStage(),
    lane: 'cli',
    items: [{id: 'a'}, {id: 'b'}, {id: 'c'}],
    mode: 'proposals',
    limits: {batchSize: 2},
    client: makeClient({calls}),
  })
  assert.equal(calls.length, 2)
  assert.equal(report.counts.batches, 2)
  assert.equal(report.counts.accepted, 3)
  await assert.rejects(
    () => runAgentStage({
      stage: makeStage(),
      lane: 'cli',
      items: [{id: 'a', text: 'x'.repeat(200)}],
      mode: 'proposals',
      limits: {batchBytes: 32},
      client: makeClient(),
    }),
    /AGENT_RUNTIME_ITEM_TOO_LARGE/,
  )
})

test('deadline stops remaining batches and call timeout degrades the attempt', async () => {
  let fakeNow = 1000
  const calls = []
  const report = await runAgentStage({
    stage: makeStage(),
    lane: 'rest',
    items: [{id: 'a'}, {id: 'b'}],
    mode: 'proposals',
    limits: {batchSize: 1, deadlineMs: 100, attempts: 1},
    now: () => fakeNow,
    client: makeClient({
      calls,
      onDecide: ({user}) => {
        fakeNow = 1200
        const batch = JSON.parse(user)
        return JSON.stringify(batch.map(item => ({id: item.id, text: 'zh'})))
      },
    }),
  })
  assert.equal(calls.length, 1)
  assert.equal(report.counts.accepted, 1)
  assert.equal(report.deadline.exhausted, true)
  assert.deepEqual(report.results.pending.map(entry => [entry.id, entry.reason]), [['b', 'deadline']])

  const timedOut = await runAgentStage({
    stage: makeStage(),
    lane: 'rest',
    items: [{id: 'a'}],
    mode: 'proposals',
    limits: {attempts: 1, deadlineMs: 1000, callTimeoutMs: 15},
    client: {model: 'x', decide: () => new Promise(() => {})},
  })
  assert.equal(timedOut.status, 'degraded')
  assert.equal(timedOut.reason, 'deadline')
  assert.equal(timedOut.deadline.exhausted, true)
  assert.equal(timedOut.callEvents[0].status, 'timeout')
  assert.match(timedOut.callEvents[0].error, /AGENT_RUNTIME_CALL_TIMEOUT/)
  assert.deepEqual(timedOut.results.pending.map(entry => [entry.id, entry.reason]), [['a', 'deadline']])
})

test('missing provider key degrades by default or fails closed when configured', async () => {
  const degraded = await runAgentStage({
    stage: makeStage(),
    lane: 'rest',
    items: [{id: 'a'}, {id: 'b'}],
    mode: 'proposals',
    env: {},
  })
  assert.equal(degraded.status, 'degraded')
  assert.equal(degraded.reason, 'missing-provider-key')
  assert.equal(degraded.counts.calls, 0)
  assert.equal(degraded.counts.pending, 2)
  assert.deepEqual(degraded.results.pending.map(entry => [entry.id, entry.reason]), [
    ['a', 'missing-provider-key'],
    ['b', 'missing-provider-key'],
  ])
  assert.match(degraded.results.pending[0].detail, /AGENTIC_PROVIDER_API_KEY -> DEEPSEEK_API_KEY is not set/)

  await assert.rejects(
    () => runAgentStage({
      stage: makeStage(),
      lane: 'rest',
      items: [{id: 'a'}],
      mode: 'proposals',
      missingKey: 'fail',
      env: {},
    }),
    /AGENT_PROVIDER_KEY_MISSING/,
  )
})

test('provider wiring uses D6 env, injects the key, redacts errors and never leaks secrets', async () => {
  const env = {
    DEEPSEEK_API_KEY: 'secret-value-abc',
    DEEPSEEK_BASE_URL: 'https://gateway.example/v1',
    AGENTIC_TRANSLATION_MODEL: 'deepseek-chat',
  }
  let receivedWiring = null
  const report = await runAgentStage({
    stage: makeStage(),
    lane: 'cloud-sdk',
    items: [{id: 'a'}],
    mode: 'proposals',
    env,
    createClient(wiring) {
      receivedWiring = wiring
      return {
        model: wiring.model,
        async decide() {
          throw new Error(`gateway failed with Bearer ${wiring.apiKey}`)
        },
      }
    },
    limits: {attempts: 1},
  })
  assert.equal(receivedWiring.apiKey, 'secret-value-abc')
  assert.equal(receivedWiring.baseUrl, 'https://gateway.example/v1')
  assert.equal(receivedWiring.account, 'shared')
  assert.equal(report.status, 'degraded')
  assert.equal(report.callEvents[0].status, 'error')
  assert.match(report.callEvents[0].error, /\[REDACTED\]/)
  const serialized = JSON.stringify(report)
  assert.equal(serialized.includes('secret-value-abc'), false)
  assert.equal(serialized.includes('deepseek-chat'), true)
  assert.equal(report.callEvents[0].model, 'deepseek-chat')

  await assert.rejects(
    () => runAgentStage({
      stage: makeStage(),
      lane: 'cloud-sdk',
      items: [{id: 'a'}],
      mode: 'proposals',
      env,
    }),
    /AGENT_RUNTIME_CLIENT_FACTORY_MISSING/,
  )
})

test('retry, acceptance hook and concurrency hooks preserve deterministic order', async () => {
  const calls = []
  const retries = []
  const report = await runAgentStage({
    stage: makeStage(),
    lane: 'rest',
    items: [{id: 'a'}],
    mode: 'proposals',
    limits: {attempts: 2, batchSize: 1},
    client: makeClient({calls, failFirst: true}),
    hooks: {onRetry: event => retries.push(event)},
  })
  assert.equal(calls.length, 2)
  assert.equal(report.counts.calls, 2)
  assert.equal(report.results.accepted.length, 1)
  assert.equal(report.callEvents[0].status, 'error')
  assert.equal(report.callEvents[1].status, 'ok')
  assert.equal(retries.length, 1)
  assert.equal(retries[0].reason, 'gateway-error')

  let acceptanceAttempts = 0
  const acceptanceCalls = []
  const acceptedAfterRetry = await runAgentStage({
    stage: makeStage({
      acceptance: () => {
        acceptanceAttempts += 1
        return acceptanceAttempts === 1 ? {ok: false, reason: 'coverage-low'} : true
      },
    }),
    lane: 'rest',
    items: [{id: 'a'}],
    mode: 'proposals',
    limits: {attempts: 2},
    client: makeClient({calls: acceptanceCalls}),
  })
  assert.equal(acceptanceCalls.length, 2)
  assert.equal(acceptedAfterRetry.results.accepted.length, 1)

  let active = 0
  let maxActive = 0
  const order = []
  const concurrent = await runAgentStage({
    stage: makeStage(),
    lane: 'rest',
    items: ['a', 'b', 'c', 'd'].map(id => ({id})),
    mode: 'proposals',
    limits: {batchSize: 1, maxConcurrency: 2},
    client: {
      model: 'concurrent-model',
      async decide({user, batchIndex}) {
        active += 1
        maxActive = Math.max(maxActive, active)
        await new Promise(resolve => setTimeout(resolve, 15))
        active -= 1
        order.push(batchIndex)
        const [item] = JSON.parse(user)
        return JSON.stringify([{id: item.id, text: `zh-${item.id}`}])
      },
    },
  })
  assert.equal(maxActive <= 2, true)
  assert.equal(maxActive, 2)
  assert.deepEqual(concurrent.decisions.map(decision => decision.id), ['a', 'b', 'c', 'd'])
  assert.deepEqual(concurrent.callEvents.map(event => event.batchIndex), [0, 1, 2, 3])
})

test('validation hooks reject unknown, duplicate, invalid and omitted decisions into pending/rejected', async () => {
  const client = makeClient({
    onDecide: () => JSON.stringify([
      {id: 'a', text: 'ok'},
      {id: 'a', text: 'duplicate'},
      {id: 'b', text: ''},
      {id: 'ghost', text: 'unknown'},
    ]),
  })
  const report = await runAgentStage({
    stage: makeStage(),
    lane: 'rest',
    items: [{id: 'a'}, {id: 'b'}, {id: 'c'}],
    mode: 'proposals',
    client,
  })
  assert.equal(report.status, 'proposals')
  assert.deepEqual(report.results.accepted.map(entry => entry.id), ['a'])
  assert.equal(report.counts.rejected, 3)
  assert.deepEqual(report.results.rejected.map(entry => entry.reason), ['duplicate-id', 'text-required', 'unknown-id'])
  assert.deepEqual(report.results.pending.map(entry => [entry.id, entry.reason]), [
    ['b', 'validation-failed'],
    ['c', 'omitted-by-model'],
  ])
})

test('apply mode invokes the deterministic applier and proposals mode never does', async () => {
  let applyCalls = 0
  const stage = makeStage({
    apply: ({accepted}) => {
      applyCalls += 1
      return {applied: accepted.map(entry => ({id: entry.id, wrote: true})), proposals: []}
    },
  })
  const proposalReport = await runAgentStage({
    stage,
    lane: 'rest',
    items: [{id: 'a'}],
    mode: 'proposals',
    client: makeClient(),
  })
  assert.equal(applyCalls, 0)
  assert.equal(proposalReport.results.applied.length, 0)
  assert.equal(proposalReport.results.proposals.length, 1)

  const applyReport = await runAgentStage({
    stage,
    lane: 'rest',
    items: [{id: 'a'}],
    mode: 'apply',
    client: makeClient(),
  })
  assert.equal(applyCalls, 1)
  assert.equal(applyReport.status, 'apply')
  assert.equal(applyReport.counts.applied, 1)
  assert.equal(applyReport.results.applied[0].wrote, true)
})

test('runtime budget guardrail stops after the scope budget is exhausted', async () => {
  const account = createProviderAccount({scope: 'rest', scopeBudgetsUsd: {rest: 0.001}})
  const calls = []
  const report = await runAgentStage({
    stage: makeStage(),
    lane: 'rest',
    scope: 'rest',
    items: [{id: 'a'}, {id: 'b'}],
    mode: 'proposals',
    limits: {batchSize: 1},
    account,
    client: makeClient({calls, costUsd: 0.001}),
  })
  assert.equal(calls.length, 1)
  assert.equal(report.counts.accepted, 1)
  assert.equal(report.counts.calls, 1)
  assert.equal(report.accounting.totals.costUsd, 0.001)
  assert.deepEqual(report.results.pending.map(entry => [entry.id, entry.reason, entry.detail]), [
    ['b', 'budget-exhausted', 'scope-budget-exhausted'],
  ])
})

test('replay reads decisions JSONL offline, supports apply hooks and writes no files', async () => {
  const directory = tempDir()
  try {
    const replayFile = path.join(directory, 'agent-decisions.jsonl')
    const original = `${JSON.stringify({id: 'a', text: 'zh-a'})}\n${JSON.stringify({id: 'b', text: 'zh-b'})}\n`
    fs.writeFileSync(replayFile, original)
    let called = false
    let seenReplay = null
    const report = await runAgentStage({
      stage: makeStage({
        apply: ({accepted, replay}) => {
          seenReplay = replay
          return {applied: accepted.map(entry => ({id: entry.id, replayed: replay})), proposals: []}
        },
      }),
      lane: 'rest',
      items: [{id: 'a'}, {id: 'b'}],
      mode: 'apply',
      replayDecisionsPath: replayFile,
      client: {model: 'x', decide() { called = true; throw new Error('replay must not call') }},
    })
    assert.equal(called, false)
    assert.equal(report.replayed, true)
    assert.equal(report.replay.used, true)
    assert.equal(report.replay.source, replayFile)
    assert.equal(report.replay.lineCount, 2)
    assert.equal(report.counts.calls, 0)
    assert.equal(report.counts.accepted, 2)
    assert.equal(report.counts.applied, 2)
    assert.equal(seenReplay, true)
    assert.equal(fs.readFileSync(replayFile, 'utf8'), original)

    const artifact = readDecisionsArtifact(replayFile)
    assert.equal(artifact.records.length, 2)
    assert.equal(artifact.lineCount, 2)
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('replay ignores a client and rejects malformed artifacts', async () => {
  const directory = tempDir()
  try {
    const malformed = path.join(directory, 'bad.jsonl')
    fs.writeFileSync(malformed, '{"id":"a"}\nnot-json\n')
    assert.throws(() => readDecisionsArtifact(malformed), /JSONL_MALFORMED/)
    await assert.rejects(
      () => runAgentStage({
        stage: makeStage(),
        lane: 'rest',
        items: [{id: 'a'}],
        mode: 'proposals',
        replayContent: '{"id":"a","text":"zh"}\n',
        replayDecisionsPath: path.join(directory, 'x.jsonl'),
      }),
      /AGENT_RUNTIME_REPLAY_AMBIGUOUS/,
    )
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('artifact writer refuses to overwrite the replay input and keeps run artifacts separate', async () => {
  const directory = tempDir()
  const outDirectory = tempDir()
  try {
    const replayFile = path.join(directory, 'agent-decisions.jsonl')
    const original = `${JSON.stringify({id: 'a', text: 'zh-a'})}\n`
    fs.writeFileSync(replayFile, original)
    const report = await runAgentStage({
      stage: makeStage(),
      lane: 'rest',
      items: [{id: 'a'}],
      mode: 'proposals',
      replayDecisionsPath: replayFile,
    })
    assert.throws(
      () => writeAgentRunArtifacts({
        outDir: directory,
        lane: 'rest',
        stage: 'describe',
        report,
        replaySourcePath: replayFile,
      }),
      /AGENT_RUNTIME_REPLAY_OVERWRITE/,
    )
    assert.equal(fs.readFileSync(replayFile, 'utf8'), original)

    const written = writeAgentRunArtifacts({
      outDir: outDirectory,
      lane: 'rest',
      stage: 'describe',
      report,
      candidates: [{id: 'a', inputHash: 'a'.repeat(64)}],
      proposals: [{id: 'a', decision: {id: 'a', text: 'zh-a'}}],
      replaySourcePath: replayFile,
    })
    assert.equal(fs.existsSync(written.files.report), true)
    assert.equal(fs.existsSync(written.files.decisions), true)
    assert.equal(fs.existsSync(written.files.candidates), true)
    assert.equal(fs.existsSync(written.files.proposals), true)
    assert.match(path.basename(written.files.proposals), /^describe\.proposals\.json$/)
    assert.equal(fs.readFileSync(replayFile, 'utf8'), original)
    assert.deepEqual(JSON.parse(fs.readFileSync(written.files.candidates, 'utf8')).candidates.map(item => item.id), ['a'])

    assert.throws(
      () => writeAgentRunArtifacts({
        outDir: outDirectory,
        lane: 'rest',
        stage: 'describe',
        report,
        overwrite: false,
      }),
      /AGENT_RUNTIME_ARTIFACT_EXISTS/,
    )
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
    fs.rmSync(outDirectory, {recursive: true, force: true})
  }
})
