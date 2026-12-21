'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {loadPages} = require('../terraformFragments')
const {loadLaneConfig, laneConfigPath} = require('../../common/upstream/lane-config')
const {renderProsePatchAgentMarkdown} = require('../../common/upstream/prose-patch-agent')
const {
  buildTerraformProsePatchCandidates,
  runTerraformProsePatchStage,
  structuralProjection,
  validateDecisionBoundary,
} = require('./terraformProsePatchAgent')

function tempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), {recursive: true})
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
}

function pageFixture(overrides = {}) {
  return {
    schemaVersion: '1.0',
    kind: 'resource',
    name: 'zillizcloud_cluster',
    title: 'zillizcloud_cluster (Resource)',
    slug: '/terraform/resources/zillizcloud_cluster',
    file: 'resources/zillizcloud_cluster.md',
    order: 1,
    summary: 'Cluster resource.',
    lifecycle: {beta: false, addedSince: false},
    attributes: [
      {
        name: 'cluster_name',
        type: 'string',
        required: true,
        optional: false,
        computed: false,
        sensitive: false,
        deprecated: false,
        description: 'The name of the cluster.',
      },
      {
        name: 'bucket_info',
        type: 'object',
        required: false,
        optional: true,
        computed: false,
        sensitive: false,
        deprecated: false,
        description: 'Bucket information for the cluster.',
        nesting: 'single',
        attributes: [
          {
            name: 'bucket_name',
            type: 'string',
            required: true,
            optional: false,
            computed: false,
            sensitive: false,
            deprecated: false,
            description: 'The bucket name.',
          },
        ],
      },
    ],
    ...overrides,
  }
}

function writeStage(stageRoot, page = pageFixture()) {
  writeJson(path.join(stageRoot, 'provider.json'), {
    schemaVersion: '1.0',
    kind: 'provider',
    name: 'zillizcloud',
    title: 'zillizcloud Provider',
    slug: '/terraform',
    file: 'index.md',
    order: 0,
    summary: 'Provider summary.',
    lifecycle: {beta: false, addedSince: false},
    attributes: [],
  })
  writeJson(path.join(stageRoot, 'resources', 'zillizcloud_cluster.json'), page)
  return page
}

function fakeAgentClient({decisions, calls = []} = {}) {
  return {
    model: 'fake-terraform-prose-model',
    async decide({user}) {
      calls.push(user)
      const parsed = JSON.parse(user)
      const resolved = typeof decisions === 'function' ? decisions(parsed) : decisions
      return JSON.stringify({decisions: resolved})
    },
  }
}

test('Terraform lane config defaults the prose-patch stage to off with mode/limits vars and artifact policy', () => {
  const config = loadLaneConfig(laneConfigPath('terraform'), {expectedId: 'terraform'})
  const stage = config.agent.stages.find(entry => entry.id === 'prose-patch')
  assert.ok(stage)
  assert.equal(stage.mode, undefined)
  assert.equal(config.agent.default_mode, 'off')
  assert.equal(stage.mode_var, 'TERRAFORM_UPSTREAM_AGENT_MODE')
  assert.equal(stage.limits_var, 'TERRAFORM_UPSTREAM_AGENT_MAX_ITEMS')
  assert.equal(stage.adapter, 'terraform-prose-patch')
  assert.deepEqual(config.decisions.artifacts, [
    'agent-candidates.json',
    'agent-report.json',
    'agent-decisions.jsonl',
    'prose-patch.proposals.json',
  ])
  assert.deepEqual(config.decisions.legacy_readers, [])
})

test('off is the default and leaves the staged tree untouched with zero calls', async () => {
  const stageRoot = tempDir('tf-agent-off-')
  const page = writeStage(stageRoot)
  const before = fs.readFileSync(path.join(stageRoot, 'resources', 'zillizcloud_cluster.json'), 'utf8')
  let called = 0
  const result = await runTerraformProsePatchStage({
    pages: [page],
    previousPages: [pageFixture({summary: 'Earlier summary.'})],
    stageRoot,
    env: {},
    client: {model: 'x', decide() { called += 1; throw new Error('must not call') }},
  })
  assert.equal(result.mode, 'off')
  assert.equal(result.report, null)
  assert.equal(called, 0)
  assert.equal(fs.readFileSync(path.join(stageRoot, 'resources', 'zillizcloud_cluster.json'), 'utf8'), before)
})

test('proposals mode validates decisions, lists proposals and writes only artifacts', async () => {
  const stageRoot = tempDir('tf-agent-proposals-')
  const artifactDir = tempDir('tf-agent-proposals-out-')
  const page = writeStage(stageRoot)
  const previous = [pageFixture({summary: 'Older summary.'})]
  const before = fs.readFileSync(path.join(stageRoot, 'resources', 'zillizcloud_cluster.json'), 'utf8')
  const calls = []
  const result = await runTerraformProsePatchStage({
    pages: [page],
    previousPages: previous,
    stageRoot,
    env: {TERRAFORM_UPSTREAM_AGENT_MODE: 'proposals'},
    client: fakeAgentClient({
      calls,
      decisions: [{
        id: 'resource:zillizcloud_cluster',
        summary: 'Manages a Zilliz Cloud cluster.',
        descriptions: {cluster_name: 'The name of the Zilliz Cloud cluster.'},
      }],
    }),
    artifactDir,
  })
  assert.equal(result.mode, 'proposals')
  assert.equal(calls.length, 1)
  assert.equal(result.report.status, 'proposals')
  assert.equal(result.report.counts.accepted, 1)
  assert.equal(result.report.counts.proposals, 1)
  assert.equal(result.report.counts.applied, 0)
  assert.equal(result.report.lane, 'terraform')
  assert.equal(result.report.scope, 'terraform')
  assert.equal(result.report.accounting.scopes.terraform.calls, 1)
  assert.equal(fs.readFileSync(path.join(stageRoot, 'resources', 'zillizcloud_cluster.json'), 'utf8'), before)
  assert.deepEqual(fs.readdirSync(artifactDir).sort(), ['agent-candidates.json', 'agent-decisions.jsonl', 'agent-report.json', 'prose-patch.proposals.json'])
  assert.match(calls[0], /zillizcloud_cluster/)
  assert.doesNotMatch(calls[0], /schemaVersion|required|optional|nesting/)
})

test('apply mode updates only existing prose nodes, keeps structural projection, and writes decisions store', async () => {
  const stageRoot = tempDir('tf-agent-apply-')
  const artifactDir = tempDir('tf-agent-apply-out-')
  const storePath = path.join(tempDir('tf-agent-store-'), 'upstream', 'decisions.jsonl')
  const page = writeStage(stageRoot)
  const previous = structuralProjection(page)
  const result = await runTerraformProsePatchStage({
    pages: [page],
    previousPages: [pageFixture({summary: 'Older summary.'})],
    stageRoot,
    env: {TERRAFORM_UPSTREAM_AGENT_MODE: 'apply'},
    client: fakeAgentClient({
      decisions: [{
        id: 'resource:zillizcloud_cluster',
        summary: 'Manages a Zilliz Cloud cluster.',
        descriptions: {
          cluster_name: 'The name of the Zilliz Cloud cluster.',
          'bucket_info.bucket_name': 'The object storage bucket name.',
        },
      }],
    }),
    artifactDir,
    storePath,
    generatedAt: '2026-12-21T00:00:00.000Z',
  })
  assert.equal(result.mode, 'apply')
  assert.equal(result.report.status, 'apply')
  assert.equal(result.report.counts.applied, 1)
  const written = loadPages(stageRoot).byName.get('resource:zillizcloud_cluster')
  assert.equal(written.summary, 'Manages a Zilliz Cloud cluster.')
  assert.equal(written.attributes[0].description, 'The name of the Zilliz Cloud cluster.')
  assert.equal(written.attributes[1].attributes[0].description, 'The object storage bucket name.')
  assert.deepEqual(structuralProjection(written), previous, 'only prose nodes may change')
  assert.ok(result.changedKeys.includes('/terraform/resources/zillizcloud_cluster summary'))
  const records = fs.readFileSync(storePath, 'utf8').trim().split('\n').map(line => JSON.parse(line))
  assert.equal(records.length, 1)
  assert.equal(records[0].lane, 'terraform')
  assert.equal(records[0].stage, 'prose-patch')
  assert.equal(records[0].candidateId, 'resource:zillizcloud_cluster')
  assert.equal(records[0].outcome, 'applied')
  assert.equal(records[0].actor.type, 'agent')
  assert.match(records[0].inputHash, /^[0-9a-f]{64}$/)
  assert.equal(fs.readdirSync(artifactDir).includes('agent-report.json'), true)
})

test('schema and boundary validation reject structural, unknown and non-existing prose nodes', () => {
  const page = pageFixture()
  assert.equal(validateDecisionBoundary({id: 'resource:zillizcloud_cluster', summary: 'Updated.'}, page).ok, true)
  assert.equal(validateDecisionBoundary({id: 'resource:zillizcloud_cluster', descriptions: {'bucket_info.bucket_name': 'Updated.'}}, page).ok, true)
  assert.equal(validateDecisionBoundary({id: 'resource:zillizcloud_cluster', descriptions: {new_attribute: 'x'}}, page).ok, false)
  assert.equal(validateDecisionBoundary({id: 'resource:zillizcloud_cluster', attributes: []}, page).ok, false)
  assert.equal(validateDecisionBoundary({id: 'resource:zillizcloud_cluster', summary: ''}, page).ok, false)
  assert.equal(validateDecisionBoundary({id: 'resource:zillizcloud_cluster'}, page).ok, false)
  assert.equal(validateDecisionBoundary({id: 'resource:zillizcloud_cluster', title: 'hacked'}, page).ok, false)
})

test('invalid decisions are rejected without touching staged files in both modes', async () => {
  for (const mode of ['proposals', 'apply']) {
    const stageRoot = tempDir(`tf-agent-invalid-${mode}-`)
    const page = writeStage(stageRoot)
    const before = fs.readFileSync(path.join(stageRoot, 'resources', 'zillizcloud_cluster.json'), 'utf8')
    const result = await runTerraformProsePatchStage({
      pages: [page],
      previousPages: [pageFixture({summary: 'Older.'})],
      stageRoot,
      env: {TERRAFORM_UPSTREAM_AGENT_MODE: mode},
      client: fakeAgentClient({
        decisions: [
          {id: 'resource:zillizcloud_cluster', descriptions: {missing_path: 'x'}},
          {id: 'resource:zillizcloud_cluster', kind: 'data-source'},
          {id: 'resource:unknown', summary: 'x'},
          {id: 'resource:zillizcloud_cluster', summary: '   '},
        ],
      }),
    })
    assert.equal(result.report.counts.accepted, 0)
    assert.ok(result.report.counts.rejected >= 3)
    assert.equal(fs.readFileSync(path.join(stageRoot, 'resources', 'zillizcloud_cluster.json'), 'utf8'), before)
  }
})

test('max-items, deadline and missing-key degrade semantics are explicit and pending-listed', async () => {
  const stageRoot = tempDir('tf-agent-caps-')
  const page = writeStage(stageRoot)
  const second = pageFixture({
    kind: 'data-source',
    name: 'zillizcloud_clusters',
    title: 'zillizcloud_clusters (Data Source)',
    slug: '/terraform/data-sources/zillizcloud_clusters',
    file: 'data-sources/zillizcloud_clusters.md',
    order: 1,
    summary: 'Lists clusters.',
    attributes: [],
  })
  const pages = [page, second]
  const calls = []
  const capped = await runTerraformProsePatchStage({
    pages,
    previousPages: [],
    stageRoot,
    env: {TERRAFORM_UPSTREAM_AGENT_MODE: 'proposals', TERRAFORM_UPSTREAM_AGENT_MAX_ITEMS: '1'},
    client: fakeAgentClient({calls, decisions: parsed => parsed.items.map(item => ({id: item.id, summary: `${item.summary} Updated.`}))}),
  })
  assert.equal(calls.length, 1)
  assert.equal(capped.report.counts.accepted, 1)
  assert.equal(capped.report.counts.pending, 1)
  assert.equal(capped.report.results.pending[0].reason, 'pending-over-cap')

  let tick = 0
  const deadline = await runTerraformProsePatchStage({
    pages,
    previousPages: [],
    stageRoot,
    env: {TERRAFORM_UPSTREAM_AGENT_MODE: 'proposals'},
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

  const degraded = await runTerraformProsePatchStage({
    pages,
    previousPages: [],
    stageRoot,
    env: {TERRAFORM_UPSTREAM_AGENT_MODE: 'proposals'},
  })
  assert.equal(degraded.report.status, 'degraded')
  assert.equal(degraded.report.counts.calls, 0)
  assert.equal(degraded.report.results.pending[0].reason, 'missing-provider-key')
  assert.match(renderProsePatchAgentMarkdown(degraded.report).join('\n'), /missing-provider-key/)
})

test('--agent-decisions replay applies offline and refuses to overwrite its input artifact', async () => {
  const stageRoot = tempDir('tf-agent-replay-')
  const artifactDir = tempDir('tf-agent-replay-artifact-')
  const page = writeStage(stageRoot)
  await runTerraformProsePatchStage({
    pages: [page],
    previousPages: [pageFixture({summary: 'Older.'})],
    stageRoot,
    env: {TERRAFORM_UPSTREAM_AGENT_MODE: 'proposals'},
    client: fakeAgentClient({decisions: [{id: 'resource:zillizcloud_cluster', summary: 'Replayed summary.'}]}),
    artifactDir,
  })
  const decisionsPath = path.join(artifactDir, 'agent-decisions.jsonl')
  const applyRoot = tempDir('tf-agent-replay-apply-')
  const applyPage = writeStage(applyRoot)
  let called = 0
  const result = await runTerraformProsePatchStage({
    pages: [applyPage],
    previousPages: [pageFixture({summary: 'Older.'})],
    stageRoot: applyRoot,
    env: {TERRAFORM_UPSTREAM_AGENT_MODE: 'apply'},
    client: {model: 'x', decide() { called += 1; throw new Error('replay must not call') }},
    replayDecisionsPath: decisionsPath,
    artifactDir: tempDir('tf-agent-replay-out-'),
  })
  assert.equal(called, 0)
  assert.equal(result.report.replayed, true)
  assert.equal(result.report.replay.lineCount, 1)
  assert.equal(loadPages(applyRoot).byName.get('resource:zillizcloud_cluster').summary, 'Replayed summary.')
  await assert.rejects(
    () => runTerraformProsePatchStage({
      pages: [applyPage],
      previousPages: [pageFixture({summary: 'Older.'})],
      stageRoot: applyRoot,
      env: {TERRAFORM_UPSTREAM_AGENT_MODE: 'apply'},
      replayDecisionsPath: decisionsPath,
      artifactDir,
    }),
    /AGENT_RUNTIME_REPLAY_OVERWRITE/,
  )
})
