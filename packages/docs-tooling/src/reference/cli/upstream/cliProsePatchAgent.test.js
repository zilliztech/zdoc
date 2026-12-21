'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {loadLaneConfig, laneConfigPath} = require('../../common/upstream/lane-config')
const {renderProsePatchAgentMarkdown} = require('../../common/upstream/prose-patch-agent')
const {
  buildCliProsePatchCandidates,
  readCliDecisionState,
  runCliProsePatchStage,
  validateDecisionBoundary,
} = require('./cliProsePatchAgent')

function tempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function fixtureGroups() {
  return [{
    schemaVersion: '1.0',
    category: 'CloudManagement',
    group: 'Cluster',
    file: 'CloudManagement-Cluster.json',
    commands: [{
      command: 'zilliz cluster list',
      h1: 'list',
      dir: 'CloudManagement/CloudManagement-Cluster',
      baseName: 'Cluster-list',
      slug: '/cli/cli/Cluster-list',
      sidebarLabel: 'list',
      title: 'list | Cloud',
      order: 1,
      lifecycle: {addedSince: 'v2.0.x', lastModified: false, deprecatedSince: false, beta: false},
      summary: 'Lists clusters.',
      description: 'Lists the clusters in the project.',
      synopsis: 'zilliz cluster list',
      examples: 'zilliz cluster list',
      options: [
        {kind: 'option', flag: '--output', aliases: [], type: 'string', required: false, requiredUnless: null, description: '    Output format.'},
      ],
      'x-i18n': {
        'zh-CN': {summary: '列出集群。', description: '列出项目中的集群。', options: {'--output': '    输出格式。'}},
        'ja-JP': {summary: 'クラスターを一覧します。', description: 'プロジェクト内のクラスターを一覧表示します。', options: {'--output': '    出力形式。'}},
      },
    }],
  }]
}

function fakeAgentClient({decisions, calls = []} = {}) {
  return {
    model: 'fake-prose-model',
    async decide({user}) {
      calls.push(user)
      const parsed = JSON.parse(user)
      const resolved = typeof decisions === 'function' ? decisions(parsed) : decisions
      return JSON.stringify({decisions: resolved})
    },
  }
}

test('CLI lane config defaults the prose-patch stage to off with mode/limits env vars', () => {
  const config = loadLaneConfig(laneConfigPath('cli'), {expectedId: 'cli'})
  const stage = config.agent.stages.find(entry => entry.id === 'prose-patch')
  assert.ok(stage)
  assert.equal(stage.mode, undefined)
  assert.equal(config.agent.default_mode, 'off')
  assert.equal(stage.mode_var, 'CLI_UPSTREAM_AGENT_MODE')
  assert.equal(stage.limits_var, 'CLI_UPSTREAM_AGENT_MAX_ITEMS')
  assert.deepEqual(config.decisions.artifacts, [
    'agent-candidates.json',
    'agent-report.json',
    'agent-decisions.jsonl',
    'prose-patch.proposals.json',
  ])
})

test('off is the default and makes no calls or writes', async () => {
  const groups = fixtureGroups()
  const before = JSON.stringify(groups)
  const artifactDir = tempDir('cli-agent-off-')
  let called = 0
  const result = await runCliProsePatchStage({
    groups,
    pending: {commands: ['zilliz cluster list'], options: []},
    env: {},
    client: {model: 'x', decide() { called += 1; throw new Error('must not call') }},
    artifactDir,
  })
  assert.equal(result.mode, 'off')
  assert.equal(result.report, null)
  assert.equal(called, 0)
  assert.equal(JSON.stringify(groups), before)
  assert.deepEqual(fs.readdirSync(artifactDir), [])
})

test('proposals mode validates schema/boundary, lists proposals and writes only artifacts', async () => {
  const groups = fixtureGroups()
  const before = JSON.stringify(groups)
  const artifactDir = tempDir('cli-agent-proposals-')
  const calls = []
  const client = fakeAgentClient({
    calls,
    decisions: [{
      id: 'zilliz cluster list',
      summary: 'Lists the clusters in a project.',
      options: {'--output': '    Output format (table or json).'},
      'x-i18n': {'zh-CN': {summary: '列出项目中的集群。'}},
    }],
  })
  const result = await runCliProsePatchStage({
    groups,
    pending: {commands: ['zilliz cluster list'], options: []},
    env: {CLI_UPSTREAM_AGENT_MODE: 'proposals'},
    client,
    artifactDir,
  })
  assert.equal(result.mode, 'proposals')
  assert.equal(calls.length, 1)
  assert.equal(result.report.status, 'proposals')
  assert.equal(result.report.counts.accepted, 1)
  assert.equal(result.report.counts.proposals, 1)
  assert.equal(result.report.counts.calls, 1)
  assert.equal(result.report.counts.applied, 0)
  assert.equal(result.report.lane, 'cli')
  assert.equal(result.report.scope, 'cli')
  assert.equal(result.report.accounting.scopes.cli.calls, 1)
  assert.equal(result.report.accounting.scopes.cli.budgetUsd, null)
  assert.equal(JSON.stringify(groups), before, 'proposals mode never writes the staged tree')
  const files = fs.readdirSync(artifactDir).sort()
  assert.deepEqual(files, ['agent-candidates.json', 'agent-decisions.jsonl', 'agent-report.json', 'prose-patch.proposals.json'])
  const report = JSON.parse(fs.readFileSync(path.join(artifactDir, 'agent-report.json'), 'utf8'))
  assert.equal(report.status, 'proposals')
  assert.ok(calls[0].includes('zilliz cluster list'))
  assert.doesNotMatch(calls[0], /h1|synopsis|examples/)
})

test('apply mode patches only existing prose nodes, records translated provenance and writes the D4 store', async () => {
  const groups = fixtureGroups()
  const artifactDir = tempDir('cli-agent-apply-')
  const storePath = path.join(tempDir('cli-agent-store-'), 'decisions.jsonl')
  const metaRoot = tempDir('cli-agent-meta-')
  const legacyLedger = path.join(metaRoot, 'upstream', 'ledger.json')
  fs.mkdirSync(path.dirname(legacyLedger), {recursive: true})
  fs.writeFileSync(legacyLedger, `${JSON.stringify({
    schemaVersion: '1.0',
    entries: [{
      id: 'acl-group-grant-adopted',
      command: 'zilliz acl group grant',
      decision: 'adopted',
      reason: 'Adopted into Access Control',
      date: '2026-12-05',
    }],
  }, null, 2)}\n`)
  const legacyBefore = fs.readFileSync(legacyLedger, 'utf8')
  const client = fakeAgentClient({
    decisions: [{
      id: 'zilliz cluster list',
      summary: 'Lists clusters in the current project.',
      options: {'--output': '    Output format: table or json.'},
      'x-i18n': {'zh-CN': {summary: '列出当前项目中的集群。'}},
    }],
  })
  const result = await runCliProsePatchStage({
    groups,
    pending: {commands: ['zilliz cluster list'], options: []},
    env: {CLI_UPSTREAM_AGENT_MODE: 'apply'},
    client,
    artifactDir,
    storePath,
    legacyLedgerPath: legacyLedger,
    generatedAt: '2026-12-21T00:00:00.000Z',
  })
  assert.equal(result.mode, 'apply')
  assert.equal(result.report.status, 'apply')
  assert.equal(result.report.counts.applied, 1)
  const command = groups[0].commands[0]
  assert.equal(command.summary, 'Lists clusters in the current project.')
  assert.equal(command.options[0].description, '    Output format: table or json.')
  assert.equal(command['x-i18n']['zh-CN'].summary, '列出当前项目中的集群。')
  assert.equal(command['x-i18n']['zh-CN'].provenance, 'translated')
  assert.equal(command.description, 'Lists the clusters in the project.', 'untouched fields stay unchanged')
  assert.equal(command.h1, 'list', 'structural fields stay unchanged')
  assert.equal(result.changedKeys.includes('zilliz cluster list zh-CN --output'), true, 'English option change without zh needs translation refresh')
  assert.equal(result.changedKeys.includes('zilliz cluster list zh-CN summary'), false, 'agent-supplied zh summary is already covered')
  assert.equal(fs.readFileSync(legacyLedger, 'utf8'), legacyBefore, 'legacy ledger stays read-only')
  assert.ok(fs.existsSync(storePath))
  const lines = fs.readFileSync(storePath, 'utf8').trim().split('\n').map(line => JSON.parse(line))
  assert.equal(lines.length, 1)
  assert.equal(lines[0].lane, 'cli')
  assert.equal(lines[0].stage, 'prose-patch')
  assert.equal(lines[0].candidateId, 'zilliz cluster list')
  assert.equal(lines[0].outcome, 'applied')
  assert.equal(lines[0].actor.type, 'agent')
  assert.match(lines[0].inputHash, /^[0-9a-f]{64}$/)
  const dual = readCliDecisionState({storePath, legacyLedgerPath: legacyLedger})
  assert.equal(dual.records.length, 2)
  assert.equal(dual.legacy.length, 1)
  assert.equal(dual.store.records, 1)
  assert.ok(dual.records.some(record => record.details?.kind === 'cli_ledger'))
  assert.ok(dual.records.some(record => record.stage === 'prose-patch'))
})

test('decision schema and boundary validator reject structural, unknown and non-writable edits', () => {
  const groups = fixtureGroups()
  const {candidateById, snapshotByCandidate} = buildCliProsePatchCandidates({
    groups,
    pending: {commands: ['zilliz cluster list'], options: []},
  })
  const snapshot = snapshotByCandidate.get('zilliz cluster list')
  const settings = {batchId: 'batch-1', allowedCommands: ['zilliz cluster list']}
  assert.equal(validateDecisionBoundary({id: 'zilliz cluster list', summary: 'Updated.'}, snapshot, settings, 'batch-1').ok, true)
  assert.equal(validateDecisionBoundary({id: 'zilliz cluster list', h1: 'hacked'}, snapshot, settings, 'batch-1').ok, false)
  assert.equal(validateDecisionBoundary({id: 'zilliz cluster list', options: {'--nope': 'x'}}, snapshot, settings, 'batch-1').ok, false)
  assert.equal(validateDecisionBoundary({id: 'zilliz cluster list', shellCompletion: 'new completion'}, snapshot, settings, 'batch-1').ok, false)
  assert.equal(validateDecisionBoundary({id: 'zilliz cluster list', 'x-i18n': {'fr-FR': {summary: 'x'}}}, snapshot, settings, 'batch-1').ok, false)
  assert.equal(validateDecisionBoundary({id: 'zilliz cluster list'}, snapshot, settings, 'batch-1').ok, false)
  assert.equal(candidateById.size, 1)
})

test('invalid decisions are rejected in proposals and apply without mutating the tree', async () => {
  for (const mode of ['proposals', 'apply']) {
    const groups = fixtureGroups()
    const before = JSON.stringify(groups)
    const client = fakeAgentClient({
      decisions: [
        {id: 'zilliz cluster list', h1: 'hacked'},
        {id: 'zilliz cluster list', options: {'--nope': 'x'}},
        {id: 'zilliz cluster list', 'x-i18n': {'zh-CN': {shellCompletion: 'not writable'}}},
        {id: 'zilliz unknown command', summary: 'x'},
      ],
    })
    const result = await runCliProsePatchStage({
      groups,
      pending: {commands: ['zilliz cluster list'], options: []},
      env: {CLI_UPSTREAM_AGENT_MODE: mode},
      client,
    })
    assert.equal(result.report.counts.accepted, 0)
    assert.ok(result.report.counts.rejected >= 3)
    assert.equal(JSON.stringify(groups), before)
  }
})

test('max-items caps work and lists overflow in pending; deadline/degrade skip calls explicitly', async () => {
  const groups = fixtureGroups()
  groups[0].commands.push({
    ...groups[0].commands[0],
    command: 'zilliz cluster describe',
    h1: 'describe',
    baseName: 'Cluster-describe',
    slug: '/cli/cli/Cluster-describe',
    title: 'describe | Cloud',
    summary: 'Describes a cluster.',
  })
  const calls = []
  const capped = await runCliProsePatchStage({
    groups,
    pending: {commands: ['zilliz cluster list', 'zilliz cluster describe'], options: []},
    env: {CLI_UPSTREAM_AGENT_MODE: 'proposals', CLI_UPSTREAM_AGENT_MAX_ITEMS: '1'},
    client: fakeAgentClient({calls, decisions: parsed => parsed.items.map(item => ({id: item.id, summary: `${item.summary} Updated.`}))}),
  })
  assert.equal(calls.length, 1)
  assert.equal(capped.report.counts.accepted, 1)
  assert.equal(capped.report.counts.pending, 1)
  assert.equal(capped.report.results.pending[0].reason, 'pending-over-cap')

  let tick = 0
  const deadline = await runCliProsePatchStage({
    groups,
    pending: {commands: ['zilliz cluster list'], options: []},
    env: {CLI_UPSTREAM_AGENT_MODE: 'proposals'},
    client: fakeAgentClient({decisions: []}),
    limits: {deadlineMs: 1},
    now: () => {
      tick += 100
      return tick
    },
  })
  assert.equal(deadline.report.counts.calls, 0)
  assert.equal(deadline.report.deadline.exhausted, true)
  assert.equal(deadline.report.results.pending[0].reason, 'deadline')

  const degraded = await runCliProsePatchStage({
    groups,
    pending: {commands: ['zilliz cluster list'], options: []},
    env: {CLI_UPSTREAM_AGENT_MODE: 'proposals'},
  })
  assert.equal(degraded.report.status, 'degraded')
  assert.equal(degraded.report.counts.calls, 0)
  assert.equal(degraded.report.results.pending[0].reason, 'missing-provider-key')
  const lines = renderProsePatchAgentMarkdown(degraded.report)
  assert.match(lines.join('\n'), /pending items/)
  assert.match(lines.join('\n'), /missing-provider-key/)

  const budgeted = await runCliProsePatchStage({
    groups,
    pending: {commands: ['zilliz cluster list'], options: []},
    env: {CLI_UPSTREAM_AGENT_MODE: 'proposals'},
    limits: {maxCostUsd: 0},
    client: fakeAgentClient({decisions: []}),
  })
  assert.equal(budgeted.report.counts.calls, 0)
  assert.equal(budgeted.report.results.pending[0].reason, 'budget-exhausted')
})

test('--agent-decisions replay re-validates and applies offline without calling a client', async () => {
  const firstGroups = fixtureGroups()
  const artifactDir = tempDir('cli-agent-replay-artifact-')
  await runCliProsePatchStage({
    groups: firstGroups,
    pending: {commands: ['zilliz cluster list'], options: []},
    env: {CLI_UPSTREAM_AGENT_MODE: 'proposals'},
    client: fakeAgentClient({decisions: [{id: 'zilliz cluster list', summary: 'Replayed summary.'}]}),
    artifactDir,
  })
  const decisionsPath = path.join(artifactDir, 'agent-decisions.jsonl')
  assert.ok(fs.existsSync(decisionsPath))

  const groups = fixtureGroups()
  let called = 0
  const result = await runCliProsePatchStage({
    groups,
    pending: {commands: ['zilliz cluster list'], options: []},
    env: {CLI_UPSTREAM_AGENT_MODE: 'apply'},
    client: {model: 'x', decide() { called += 1; throw new Error('replay must not call') }},
    replayDecisionsPath: decisionsPath,
    artifactDir: tempDir('cli-agent-replay-out-'),
  })
  assert.equal(called, 0)
  assert.equal(result.report.replayed, true)
  assert.equal(result.report.replay.used, true)
  assert.equal(result.report.replay.lineCount, 1)
  assert.equal(result.report.counts.calls, 0)
  assert.equal(groups[0].commands[0].summary, 'Replayed summary.')

  await assert.rejects(
    () => runCliProsePatchStage({
      groups: fixtureGroups(),
      pending: {commands: ['zilliz cluster list'], options: []},
      env: {CLI_UPSTREAM_AGENT_MODE: 'apply'},
      replayDecisionsPath: decisionsPath,
      artifactDir,
    }),
    /AGENT_RUNTIME_REPLAY_OVERWRITE/,
    'the replay artifact is never overwritten in place',
  )
})
