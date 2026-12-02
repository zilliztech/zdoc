'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const {
  deriveTranslationProgressState,
  parseGuidesBatchJob,
  parseSdkTranslationJob,
  reviewActionsFor,
  selectEffectiveTranslationJobs,
} = require('./translation-progress-state')
const {loadTypeScript} = require('../lib/load-typescript')
const {sdkGroupIds} = loadTypeScript('../../packages/docs-tooling/src/manuals/derive/workflowUnits.ts')

function fixture(name) {
  return JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'translation-progress', name), 'utf8'))
}

const selectedUnits = [
  {target: 'ja-JP', group: 'guides'},
  {target: 'ja-JP', group: 'python'},
  {target: 'zh-CN-reference', group: 'python'},
]

const sdkGroups = [...sdkGroupIds(), 'reference-landings']

test('parses bounded job names observed in child workflow runs', () => {
  assert.deepEqual(parseSdkTranslationJob({name: 'translate:zh-CN-reference/rust / translate'}), {target: 'zh-CN-reference', group: 'rust'})
  assert.deepEqual(parseSdkTranslationJob({name: 'translate:ja-JP/rust / translate'}), {target: 'ja-JP', group: 'rust'})
  assert.deepEqual(parseSdkTranslationJob({name: 'translate_sdk (ja-JP, python, python, e1d9a70506356cd8d985d557734ee0ae4bd1c269, 1) / translate'}), {target: 'ja-JP', group: 'python'})
  assert.deepEqual(parseGuidesBatchJob({name: 'translate_guides_batches (10, 11) / translate'}), {batchIndex: 10, batchNumber: 11})
  assert.equal(parseSdkTranslationJob({name: 'translate_sdk (ja-JP, python) / translate'}), null)
  assert.equal(parseSdkTranslationJob({name: 'prefix translate_sdk (ja-JP, python, python, sha, 1) / translate'}), null)
  assert.equal(parseGuidesBatchJob({name: 'translate_guides_batches (x, 1) / translate'}), null)
})

test('accepts full and truncated Japanese Reference landing jobs', () => {
  const names = [
    'translate_sdk (ja-JP, reference-landings, reference-landings, a9a7dc1a4e51a77fcfdc2e30a57198963ea003c1, 1) / translate',
    'translate_sdk (ja-JP, reference-landings, reference-landings, a9a7dc1a4e51a77fcfdc2e30a57198963ea... / translate',
  ]
  assert.deepEqual(names.map(name => parseSdkTranslationJob({name})), [
    {target: 'ja-JP', group: 'reference-landings'},
    {target: 'ja-JP', group: 'reference-landings'},
  ])
})

test('parses live truncated SDK matrix names and counts completed SDK translations', () => {
  const exactReferenceLandingsName = 'translate_sdk (zh-CN-reference, reference-landings, reference-landings, a9a7dc1a4e51a77fcfdc2e30a... / translate'
  const jobs = [...fixture('sdk-truncated-real-run.json').jobs, {name: exactReferenceLandingsName, status: 'completed', conclusion: 'success'}]
  const exactLiveName = 'translate_sdk (ja-JP, python, python, a9a7dc1a4e51a77fcfdc2e30a57198963ea003c1, 0270f6c6387123545... / translate'
  assert.deepEqual(parseSdkTranslationJob({name: exactLiveName}), {target: 'ja-JP', group: 'python'})
  assert.deepEqual(parseSdkTranslationJob({name: exactReferenceLandingsName}), {target: 'zh-CN-reference', group: 'reference-landings'})
  assert.equal(parseSdkTranslationJob({name: `prefix ${exactLiveName}`}), null)
  assert.equal(parseSdkTranslationJob({name: exactLiveName.replace('ja-JP', 'en')}), null)
  assert.equal(parseSdkTranslationJob({name: exactLiveName.replace('python, python', 'guides, guides')}), null)
  assert.equal(parseSdkTranslationJob({name: exactLiveName.replace('/ translate', '/ publish')}), null)
  assert.equal(parseSdkTranslationJob({name: exactLiveName.replace('python, python', 'python, java')}), null)
  assert.equal(parseSdkTranslationJob({name: 'translate_sdk (ja-JP, python, python, sha) / translate'}), null)
  assert.equal(parseSdkTranslationJob({name: exactLiveName.replace('a9a7dc1', 'a9a7dc1\n')}), null)
  assert.equal(parseSdkTranslationJob({name: exactLiveName.replace('a9a7dc1', 'a9a7dc1(')}), null)

  const units = [
    ...sdkGroups.filter(group => group !== 'reference-landings' && group !== 'rest').map(group => ({target: 'ja-JP', group})),
    ...sdkGroups.filter(group => group !== 'rest').map(group => ({target: 'zh-CN-reference', group})),
  ]
  const state = deriveTranslationProgressState({selectedUnits: units, publishEnabled: false, jobs: [{name: 'prepare', status: 'completed', conclusion: 'success'}, ...jobs]})
  // The fixture is a real historical run that predates cpp and rust: newer manuals are
  // selected (they are in the registry-derived SDK group list) but have no completed job,
  // so each target stays running. ja-JP/rest is spec-generated, not translated.
  const jaTotal = sdkGroups.filter(group => group !== 'reference-landings' && group !== 'rest').length
  const zhTotal = sdkGroups.filter(group => group !== 'rest').length
  assert.deepEqual(state.targets.map(target => target.translate), [
    {done: 5, total: jaTotal, status: 'running', detail: null},
    {done: 6, total: zhTotal, status: 'running', detail: null},
  ])
  assert.deepEqual(state.phases.find(phase => phase.key === 'translate'), {key: 'translate', label: 'Translate', done: 11, total: jaTotal + zhTotal, status: 'running', detail: null})
})

test('derives the approved Translation card categories from selected handoff units', () => {
  const jobs = [...fixture('guides-real-run.json').jobs, ...fixture('sdk-real-run.json').jobs]
  const state = deriveTranslationProgressState({selectedUnits, publishEnabled: true, jobs})

  assert.equal(state.kind, 'translation')
  assert.equal(state.title, 'Zilliz Cloud Docs Translation')
  assert.deepEqual(state.phases.map(phase => phase.key), ['prepare', 'translate', 'publish', 'aggregate'])
  assert.deepEqual(state.targets.map(target => target.key), ['ja-guides', 'ja-sdks', 'zh-reference-sdks'])
  assert.ok(state.units.some(unit => unit.id === 'ja-JP/python'))
  assert.ok(state.units.some(unit => unit.id === 'zh-CN-reference/python'))
  assert.equal(state.units.some(unit => unit.id === 'ja-JP/java'), false)
})

test('reports real Guides batch progress and the active batch task', () => {
  const state = deriveTranslationProgressState({
    selectedUnits: [{target: 'ja-JP', group: 'guides'}],
    publishEnabled: true,
    jobs: fixture('guides-real-run.json').jobs,
  })
  const guides = state.units.find(unit => unit.id === 'ja-JP/guides')
  assert.equal(guides.status, 'running')
  assert.equal(guides.currentTask, 'Run translation agents')
  assert.equal(guides.detail, '2/4 batches complete · 1 active · 1 pending · 0 failed')
  assert.deepEqual(state.targets[0].translate, {done: 2, total: 4, status: 'running', detail: '2/4 batches'})
})

test('surfaces a failed selected SDK translator and its failed step', () => {
  const state = deriveTranslationProgressState({
    selectedUnits: [{target: 'zh-CN-reference', group: 'python'}],
    publishEnabled: true,
    jobs: fixture('sdk-real-run.json').jobs,
  })
  assert.deepEqual(state.units[0], {
    id: 'zh-CN-reference/python', label: 'Chinese Reference Python SDK', phase: 'translate', status: 'failed',
    currentTask: 'Validate Reference source checkpoint identity', detail: null,
  })
  assert.equal(state.overallStatus, 'failure')
})

test('shows the ready FIFO coordinator while a translated SDK waits for publication progress', () => {
  const state = deriveTranslationProgressState({
    selectedUnits: [{target: 'ja-JP', group: 'python'}], publishEnabled: true,
    jobs: [
      {id: 1, name: 'prepare', status: 'completed', conclusion: 'success'},
      {id: 2, name: 'translate_sdk (ja-JP, python, python, abc, 1) / translate', status: 'completed', conclusion: 'success'},
      {id: 3, name: 'publish_ready', status: 'in_progress', conclusion: null},
    ],
  })
  assert.equal(state.units[0].phase, 'publish')
  assert.equal(state.units[0].status, 'waiting')
  assert.equal(state.units[0].currentTask, 'Waiting for publication FIFO')
})

test('does not infer units from skipped unselected publishers', () => {
  const state = deriveTranslationProgressState({
    selectedUnits: [{target: 'ja-JP', group: 'python'}], publishEnabled: true,
    jobs: fixture('sdk-real-run.json').jobs,
  })
  assert.deepEqual(state.units.map(unit => unit.id), ['ja-JP/python'])
  assert.deepEqual(state.targets.map(target => target.key), ['ja-sdks'])
})

test('selects only the newest retry for each translation identity', () => {
  const older = {id: 1, run_attempt: 1, name: 'translate_sdk (ja-JP, python, python, abc, 1) / translate', status: 'completed', conclusion: 'failure'}
  const newer = {id: 2, run_attempt: 2, name: older.name, status: 'completed', conclusion: 'success'}
  const selected = selectEffectiveTranslationJobs([newer, older])
  assert.deepEqual(selected.filter(job => parseSdkTranslationJob(job)).map(job => job.id), [2])
})

test('a failed handoff preparation blocks every selected unit', () => {
  const state = deriveTranslationProgressState({
    selectedUnits: [{target: 'ja-JP', group: 'python'}], publishEnabled: true,
    jobs: [{id: 1, name: 'prepare', status: 'completed', conclusion: 'failure', steps: [{name: 'Resolve and validate the complete translation handoff', status: 'completed', conclusion: 'failure'}]}],
  })
  assert.equal(state.phases[0].status, 'failed')
  assert.equal(state.units[0].phase, 'prepare')
  assert.equal(state.units[0].status, 'failed')
  assert.equal(state.units[0].currentTask, 'Resolve and validate the complete translation handoff')
})

test('successful aggregate normalization completes all selected units and metrics', () => {
  const state = deriveTranslationProgressState({
    selectedUnits, publishEnabled: true, jobs: fixture('sdk-real-run.json').jobs, terminalStatus: 'success',
  })
  assert.equal(state.overallStatus, 'success')
  assert.ok(state.phases.every(phase => phase.status === 'completed' && phase.done === phase.total))
  assert.ok(state.units.every(unit => unit.status === 'completed' && unit.currentTask === 'Workflow completed'))
  assert.ok(state.targets.every(target => target.translate.status === 'completed' && target.publish.status === 'completed'))
})

test('retains a failed publication unit while a later ready unit advances in the FIFO', () => {
  const units = [
    {target: 'ja-JP', group: 'python'},
    {target: 'zh-CN-reference', group: 'python'},
  ]
  const state = deriveTranslationProgressState({
    selectedUnits: units,
    publishEnabled: true,
    jobs: [
      {id: 1, name: 'prepare', status: 'completed', conclusion: 'success'},
      {id: 2, name: 'translate:ja-JP/python / translate', status: 'completed', conclusion: 'success'},
      {id: 3, name: 'translate:zh-CN-reference/python / translate', status: 'completed', conclusion: 'success'},
      {id: 4, name: 'publish_ready', status: 'in_progress', conclusion: null},
      {id: 5, name: 'aggregate', status: 'queued', conclusion: null},
    ],
    publicationProgress: {
      revision: 7,
      activeUnitKey: null,
      queue: ['translation/zh-CN-reference/python'],
      units: [
        {unitKey: 'translation/ja-JP/python', state: 'publish_failed', sequence: 1, failure: {message: 'validation failed'}},
        {unitKey: 'translation/zh-CN-reference/python', state: 'ready', sequence: null, failure: null},
      ],
    },
  })

  assert.deepEqual(state.units.map(unit => ({id: unit.id, status: unit.status, currentTask: unit.currentTask})), [
    {id: 'ja-JP/python', status: 'failed', currentTask: 'validation failed'},
    {id: 'zh-CN-reference/python', status: 'waiting', currentTask: 'Ready to publish · queue #1'},
  ])
  assert.equal(state.phases.find(item => item.key === 'publish').status, 'failed')
})

test('derives approve and reject actions from worker review-state JSON', () => {
  const state = {
    schemaVersion: 1,
    document: 'translation-reconciliation-review-state',
    runId: 99,
    runAttempt: 4,
    target: 'zh-CN-reference',
    group: 'python',
    planSha256: `sha256:${'1'.repeat(64)}`,
    policyId: 'translation-reconciliation-v1',
    status: 'review_required',
    operationCount: 1,
    operations: [],
    reviewArtifactSha256: `sha256:${'3'.repeat(64)}`,
    githubRunUrl: 'https://github.com/zilliztech/zdoc/actions/runs/99',
    batchNumber: 0,
  }
  const actions = reviewActionsFor([state])
  assert.deepEqual(actions.map(action => action.type), ['primary_filled', 'danger'])
  assert.deepEqual(actions.map(action => JSON.parse(action.value).action), ['approve', 'reject'])
  assert.equal(JSON.parse(actions[0].value).batchNumber, 0)
})
