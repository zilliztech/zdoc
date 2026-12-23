import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {test} from 'node:test'
import yaml from 'js-yaml'
import {isProvenNonGuidesFetchJobs, previewBatchFetch} from './batch-qualify-workflow.mjs'

const run = {
  id: 101, updated_at: '2026-12-17T00:00:00Z', repository: {id: 660446555}, head_repository: {id: 660446555}, workflow_id: 83360731,
  path: '.github/workflows/fetch-docs.yml', head_branch: 'master', event: 'schedule', run_attempt: 1,
  head_sha: 'a'.repeat(40), status: 'completed', conclusion: 'success',
}

function preview({workflow_runs}, skipped = [], sync = []) {
  return previewBatchFetch(path => {
    if (path.includes('workflows/')) {
      const runs = path.includes('fetch-docs') ? workflow_runs : sync
      return {workflow_runs: runs, total_count: runs?.length}
    }
    const id = Number(path.split('/runs/')[1].split('/')[0])
    const jobs = (skipped.includes(id) ? ['produce_guides_sources', 'produce_guides'] : ['produce_guides_sources / fetch'])
      .map((name, i) => ({id: i + 1, name, run_id: id, run_attempt: 1, status: 'completed', conclusion: skipped.includes(id) ? 'skipped' : 'success'}))
    return {total_count: jobs.length, jobs}
  })
}

test('preview looks past a full page of no-write syncs before selecting an older Fetch', async () => {
  const sync = {...run, workflow_id: 325883305, path: '.github/workflows/sync-master-tooling-to-dev.yml',
    event: 'push', actor: {id: 1}, triggering_actor: {id: 1}}
  const query = 'repos/zilliztech/zdoc/actions/workflows/sync-master-tooling-to-dev.yml/runs?branch=master&per_page=20'
  const history = Array.from({length: 101}, (_, i) => ({...sync, id: 500 - i,
    updated_at: new Date(Date.parse(run.updated_at) + (102 - i) * 1000).toISOString()}))
  const lookup = async (winner, count, mutate = page => page, older = run) => {
    const pages = []
    const result = await previewBatchFetch(path => {
      if (path.includes('/workflows/fetch-docs.yml/')) return {total_count: 1, workflow_runs: [older]}
      if (path.startsWith(query)) {
        const page = path === query ? 1 : Number(path.slice((query + '&page=').length))
        pages.push(page)
        const data = {total_count: count, workflow_runs: history.slice((page - 1) * 20, Math.min(page * 20, count))}
        return page === 2 ? mutate(data) : data
      }
      const id = Number(path.split('/runs/')[1].split('/')[0])
      const job = {id: 10, run_id: id, run_attempt: 1, head_sha: sync.head_sha, status: 'completed', conclusion: 'success'}
      if (id === older.id) return {total_count: 1, jobs: [{...job, name: 'produce_guides_sources / fetch'}]}
      return {total_count: 1, jobs: [{...job, name: 'Merge exact master tooling into dev through a validated PR', steps: [
        {name: 'Validate and publish Git Guides', conclusion: 'success'},
        {name: 'Retain Git Guides publication evidence', conclusion: id === winner ? 'success' : 'skipped'},
      ]}]}
    })
    return {result, pages}
  }
  const selected = id => ({status: 'check', runId: id, head: run.head_sha})
  assert.deepEqual(await lookup(480, 21), {result: selected(480), pages: [1, 2]})
  for (const count of [20, 21]) {
    const tied = {...run, updated_at: history[19].updated_at}
    assert.deepEqual(await lookup(481, count, undefined, tied), {result: selected(run.id), pages: [1]})
  }
  assert.deepEqual(await lookup(500, 21), {result: selected(500), pages: [1]})
  assert.deepEqual(await lookup(0, 21), {result: selected(101), pages: [1, 2]})
  assert.deepEqual(await lookup(480, 21, undefined, {...run, updated_at: '2026-12-18T00:00:00Z'}),
    {result: selected(101), pages: [1]})
  assert.deepEqual(await lookup(401, 100), {result: selected(401), pages: [1, 2, 3, 4, 5]})
  const capped = await lookup(400, 101)
  assert.equal(capped.result.status, 'held')
  assert.deepEqual(capped.pages, [1, 2, 3, 4, 5])
  for (const change of [
    data => ({...data, total_count: 22}),
    data => ({...data, workflow_runs: []}),
    data => ({...data, workflow_runs: [history[0]]}),
    data => ({...data, workflow_runs: [{...history[20], updated_at: '2026-12-18T00:00:00Z'}]}),
    data => ({...data, workflow_runs: [{...history[20], status: 'in_progress'}]}),
  ]) assert.equal((await lookup(480, 21, change)).result.status, 'held')
})

test('preview considers both producers on master and holds on unsupported attempts', async () => {
  assert.deepEqual(await preview({workflow_runs: [run]}), {status: 'check', runId: run.id, head: run.head_sha})
  const manual = {...run, event: 'workflow_dispatch', actor: {id: 100}, triggering_actor: {id: 100}}
  assert.deepEqual(await preview({workflow_runs: [manual]}), {status: 'check', runId: run.id, head: run.head_sha})
  for (const patch of [{actor: {id: 999}}, {triggering_actor: {}}, {repository: {id: 1}}, {path: '.github/workflows/fetch-guides-requested.yml'}]) {
    assert.equal((await preview({workflow_runs: [{...manual, ...patch}]})).status, 'held')
  }
  for (const patch of [{conclusion: 'failure'}, {status: 'in_progress'}, {event: 'workflow_dispatch'}, {event: 'push'}, {run_attempt: 2},
    {workflow_id: 123}, {head_repository: {id: 1}}, {head_branch: 'dev'}, {head_sha: null}]) {
    assert.equal((await preview({workflow_runs: [{...run, ...patch}]})).status, 'held')
  }
  for (const workflow_runs of [undefined, [], [run, run]]) {
    assert.equal((await preview({workflow_runs})).status, 'held')
  }
})

test('preview skips proven non-Guides Fetch runs and fails closed on Guides-affecting runs', async () => {
  const nonGuidesFailed = {...run, id: 102, event: 'workflow_dispatch', actor: {id: 100}, triggering_actor: {id: 100}, conclusion: 'failure'}
  const nonGuidesSucceeded = {...run, id: 103, event: 'workflow_dispatch', actor: {id: 100}, triggering_actor: {id: 100}, conclusion: 'success'}
  const guidesFailed = {...run, id: 104, event: 'workflow_dispatch', actor: {id: 100}, triggering_actor: {id: 100}, conclusion: 'failure'}
  const job = (runId, name, conclusion = 'skipped', status = 'completed', attempt = 1) => ({id: Math.floor(Math.random() * 1e6) + 1, run_id: runId, run_attempt: attempt, name, status, conclusion})
  assert.equal(isProvenNonGuidesFetchJobs([
    job(102, 'prepare', 'success'),
    job(102, 'produce_rust / produce', 'failure'),
    job(102, 'produce_guides_sources', 'skipped'),
    job(102, 'produce_guides', 'skipped'),
    job(102, 'render_guides_tables / ${{ matrix.target_name }} / ${{ matrix.table_name }}', 'skipped'),
  ], nonGuidesFailed), true)
  const newerReference = {...run, id: 107, updated_at: '2026-12-18T00:00:00Z'}
  assert.equal((await preview({workflow_runs: [newerReference, run]}, [107])).runId, run.id)
  assert.equal((await preview({workflow_runs: [newerReference]}, [107])).status, 'held')
  // Running or non-skipped Guides jobs fail closed.
  assert.equal(isProvenNonGuidesFetchJobs([
    job(104, 'produce_guides_sources / fetch', 'success'),
    job(104, 'produce_guides / assemble', 'failure'),
  ], guidesFailed), false)
  assert.equal(isProvenNonGuidesFetchJobs([
    job(102, 'produce_guides_sources', 'skipped'),
    job(102, 'produce_guides', '', 'in_progress'),
  ], nonGuidesFailed), false)
  assert.equal(isProvenNonGuidesFetchJobs([], {...nonGuidesFailed, status: 'completed', conclusion: 'cancelled'}), true)
  assert.equal(isProvenNonGuidesFetchJobs([
    job(102, 'prepare', 'success'),
    job(102, 'produce_zh_guides_sources / fetch', 'failure'),
    job(102, 'produce_guides_sources / fetch', 'cancelled'),
  ], {...nonGuidesFailed, status: 'completed', conclusion: 'cancelled'}), true)
  assert.equal(isProvenNonGuidesFetchJobs([
    job(102, 'prepare', 'success'),
    job(102, 'produce_guides_sources / fetch', 'success'),
    job(102, 'produce_guides / assemble', 'cancelled'),
  ], {...nonGuidesFailed, status: 'completed', conclusion: 'cancelled'}), false)
  assert.equal(isProvenNonGuidesFetchJobs([], {...nonGuidesFailed, status: 'queued', conclusion: null}), false)
  assert.equal(isProvenNonGuidesFetchJobs([], {...nonGuidesFailed, status: 'completed', conclusion: 'failure'}), false)
  assert.equal(isProvenNonGuidesFetchJobs([
    job(102, 'produce_guides_sources', 'skipped'),
    job(102, 'produce_guides', 'skipped'),
  ], {...nonGuidesFailed, run_attempt: 2}), false)

  assert.deepEqual(
    await preview({workflow_runs: [nonGuidesFailed, nonGuidesSucceeded, run]}, [102, 103]),
    {status: 'check', runId: run.id, head: run.head_sha},
  )
  assert.deepEqual(
    await preview({workflow_runs: [nonGuidesFailed, guidesFailed, run]}, [102]),
    {status: 'held', reason: 'BATCH_FETCH_UNAVAILABLE'},
  )
})

test('Fetch records the successful manual preparation step only for the exact production Guides dispatch', t => {
  const workflow = yaml.load(readFileSync(new URL('../../../.github/workflows/fetch-docs.yml', import.meta.url), 'utf8'))
  const steps = workflow.jobs.prepare.steps
  const marker = steps.findIndex(step => step.name === 'Qualify exact manual Guides dispatch inputs')
  assert.ok(marker > 0 && marker < steps.findIndex(step => step.name === 'Upload immutable Fetch publication selection'))
  assert.equal(steps[marker].if, "${{ steps.refs.outputs.batch_qualification == 'true' }}")
  const refs = steps.find(step => step.id === 'refs')
  assert.equal(refs.env.REF_PROTECTED, '${{ github.ref_protected }}')
  const start = refs.run.indexOf('batch_qualification=false')
  const end = refs.run.indexOf('\n', refs.run.indexOf('batch_qualification=%s', start))
  assert.ok(start >= 0 && end > start)
  const script = refs.run.slice(start, end)
  const directory = mkdtempSync(join(tmpdir(), 'guides-fetch-predicate-'))
  t.after(() => rmSync(directory, {recursive: true, force: true}))
  const output = join(directory, 'github-output')
  const expected = {GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_REF: 'refs/heads/master',
    GITHUB_REPOSITORY: 'zilliztech/zdoc', GITHUB_REPOSITORY_ID: '660446555', GITHUB_RUN_ATTEMPT: '1',
    GITHUB_SHA: 'a'.repeat(40), tooling_sha: 'a'.repeat(40), REF_PROTECTED: 'true', SELECTED_GROUP: 'guides',
    TARGET_BRANCH: 'dev', TOOLING_REF: 'master', SOURCE_REF: 'dev', PUBLISH: 'true',
    MEDIA_UPLOAD_MODE: 'write', FORCE_FULL_FETCH: 'false', GITHUB_OUTPUT: output, BASH_ENV: '/dev/null'}
  const record = patch => {
    writeFileSync(output, '')
    execFileSync('/bin/bash', ['--noprofile', '--norc', '-eu', '-c', script],
      {env: {...expected, ...patch}, stdio: ['ignore', 'pipe', 'pipe']})
    return readFileSync(output, 'utf8').trim()
  }
  assert.equal(record({}), 'batch_qualification=true')
  assert.equal(record({SELECTED_GROUP: 'all'}), 'batch_qualification=true')
  for (const patch of [{GITHUB_EVENT_NAME: 'schedule'}, {GITHUB_REF: 'refs/heads/dev'}, {GITHUB_REPOSITORY_ID: '99'},
    {GITHUB_REPOSITORY: 'wrong/zdoc'}, {GITHUB_RUN_ATTEMPT: '2'}, {tooling_sha: 'b'.repeat(40)}, {REF_PROTECTED: 'false'},
    {SELECTED_GROUP: 'python'}, {SELECTED_GROUP: 'guides,python'}, {TARGET_BRANCH: 'branch'}, {TOOLING_REF: 'MASTER'},
    {SOURCE_REF: 'refs/heads/dev'}, {PUBLISH: 'false'}, {MEDIA_UPLOAD_MODE: 'skip'},
    {FORCE_FULL_FETCH: 'true'}]) assert.equal(record(patch), 'batch_qualification=false', JSON.stringify(patch))
})
