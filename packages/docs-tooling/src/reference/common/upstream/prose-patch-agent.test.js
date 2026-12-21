'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {resolveScopeKnobs} = require('./agent-provider')
const {
  buildProsePatchDecisionRecords,
  renderProsePatchAgentMarkdown,
  resolveProsePatchAgentSettings,
  writeAgentDecisionRecords,
} = require('./prose-patch-agent')

function laneConfig(overrides = {}) {
  return {
    id: 'cli',
    kind: 'generated-reference',
    agent: {
      runtime: 'shared',
      default_mode: 'off',
      missing_key: 'degrade',
      stages: [{
        id: 'prose-patch',
        adapter: 'cli-prose-patch',
        mode_var: 'CLI_UPSTREAM_AGENT_MODE',
        limits_var: 'CLI_UPSTREAM_AGENT_MAX_ITEMS',
        missing_key: 'degrade',
      }],
      limits: {max_items: 60, deadline_ms: 1800000, overflow: 'process-partial-with-pending'},
      replay: {decisions_input: '--agent-decisions', artifact: 'agent-decisions.jsonl', persist: 'artifact'},
    },
    ...overrides,
  }
}

test('prose-patch settings default off and honor explicit mode, stage mode_var and limits_var', () => {
  const config = laneConfig()
  const off = resolveProsePatchAgentSettings({lane: 'cli', laneConfig: config, env: {}})
  assert.equal(off.mode, 'off')
  assert.equal(off.missingKey, 'degrade')
  assert.equal(off.limits.maxItems, 60)
  assert.equal(off.limits.deadlineMs, 1800000)

  const envEnabled = resolveProsePatchAgentSettings({
    lane: 'cli',
    laneConfig: config,
    env: {CLI_UPSTREAM_AGENT_MODE: 'proposals', CLI_UPSTREAM_AGENT_MAX_ITEMS: '7'},
  })
  assert.equal(envEnabled.mode, 'proposals')
  assert.equal(envEnabled.limits.maxItems, 7)

  const explicit = resolveProsePatchAgentSettings({
    lane: 'cli',
    laneConfig: config,
    env: {CLI_UPSTREAM_AGENT_MODE: 'proposals'},
    explicitMode: 'off',
    explicitLimits: {maxItems: 3, deadlineMs: 5000},
  })
  assert.equal(explicit.mode, 'off')
  assert.equal(explicit.limits.maxItems, 3)
  assert.equal(explicit.limits.deadlineMs, 5000)

  const fallback = resolveProsePatchAgentSettings({
    lane: 'cli',
    laneConfig: config,
    env: {CLI_UPSTREAM_AGENT_MAX_ITEMS: 'not-a-number'},
  })
  assert.equal(fallback.mode, 'off')
  assert.equal(fallback.limits.maxItems, 60, 'invalid var value falls back to config limit')

  assert.throws(
    () => resolveProsePatchAgentSettings({lane: 'cli', laneConfig: config, env: {}, explicitMode: 'auto'}),
    /PROSE_PATCH_AGENT_MODE_INVALID/,
  )
  assert.throws(
    () => resolveProsePatchAgentSettings({lane: 'cli', laneConfig: config, env: {CLI_UPSTREAM_AGENT_MODE: 'watch-the-world'}}),
    /AGENT_SCOPE_MODE_INVALID/,
  )
})

test('resolveScopeKnobs applies per-stage env mode and max-items override without adding credentials', () => {
  const knobs = resolveScopeKnobs({
    scopeConfig: laneConfig().agent,
    env: {CLI_UPSTREAM_AGENT_MODE: 'apply', CLI_UPSTREAM_AGENT_MAX_ITEMS: '12'},
    scope: 'cli',
  })
  assert.equal(knobs.mode, 'off', 'scope default remains off')
  assert.equal(knobs.stages[0].mode, 'apply', 'stage mode_var enables the stage')
  assert.equal(knobs.stages[0].limits.maxItems, 12)
  assert.equal(knobs.stages[0].missingKey, 'degrade')
})

test('decision records store only final applied/rejected outcomes and never pending items', () => {
  const lane = 'cli'
  const scope = 'prose-patch'
  const stage = 'prose-patch'
  const candidatesById = new Map([
    ['a', {id: 'a', inputHash: 'a'.repeat(64)}],
    ['b', {id: 'b', inputHash: 'b'.repeat(64)}],
    ['c', {id: 'c', inputHash: 'c'.repeat(64)}],
  ])
  const report = {
    mode: 'apply',
    lane,
    scope,
    stage,
    results: {
      accepted: [{id: 'a', decision: {id: 'a', summary: 'Updated.'}}],
      applied: [{id: 'a'}],
      rejected: [{id: 'b', reason: 'unknown-option'}],
      pending: [{id: 'c', reason: 'pending-over-cap'}],
    },
  }
  const records = buildProsePatchDecisionRecords({
    report,
    candidatesById,
    lane,
    scope,
    stage,
    decidedAt: '2026-12-21T00:00:00.000Z',
  })
  assert.equal(records.length, 2)
  assert.deepEqual(records.map(record => [record.candidateId, record.outcome]), [['a', 'applied'], ['b', 'rejected']])
  assert.equal(records[0].actor.type, 'agent')
  assert.equal(records[0].evidence[0].source, 'agent-report')
  assert.equal(records[0].inputHash, 'a'.repeat(64))
  assert.deepEqual(records[0].details, {kind: 'prose_patch', paths: ['summary']})

  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'prose-agent-store-'))
  try {
    const storePath = path.join(root, 'decisions.jsonl')
    const first = writeAgentDecisionRecords(storePath, records)
    assert.equal(first.written, 2)
    const second = writeAgentDecisionRecords(storePath, records)
    assert.equal(second.written, 0)
    assert.equal(second.duplicates, 2)
    assert.equal(fs.readFileSync(storePath, 'utf8').trim().split('\n').length, 2)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('markdown rendering is empty when off and lists pending/rejected entries otherwise', () => {
  assert.deepEqual(renderProsePatchAgentMarkdown({status: 'off'}), [])
  const lines = renderProsePatchAgentMarkdown({
    stage: 'prose-patch',
    mode: 'proposals',
    status: 'degraded',
    reason: 'missing-provider-key',
    model: null,
    replayed: false,
    counts: {items: 3, calls: 0, accepted: 0, applied: 0, proposals: 0, rejected: 1, pending: 2},
    usage: {totalTokens: 0, costUsd: 0},
    deadline: {deadlineMs: 120000, exhausted: false},
    replay: {used: false, source: null, lineCount: 0},
    results: {
      accepted: [],
      applied: [],
      proposals: [],
      rejected: [{id: 'bad', reason: 'validation-failed'}],
      pending: [{id: 'a', reason: 'missing-provider-key'}, {id: 'b', reason: 'pending-over-cap'}],
    },
  }).join('\n')
  assert.match(lines, /status: \*\*degraded\*\*/)
  assert.match(lines, /missing-provider-key/)
  assert.match(lines, /`bad \(validation-failed\)`/)
  assert.match(lines, /pending items/)
  assert.match(lines, /`a \(missing-provider-key\)`/)
})
