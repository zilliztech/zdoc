import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import test from 'node:test'
import { discover, findRetiredOpenPulls, inspectBatchWriterHistory, inspectBatchWriterScope, parseMasterTocPages, readFeatureStage, targetRef, workflowRestrictsWritesToWriteJob } from './discover.mjs'

const repo = 'zilliztech/zdoc'
const source = 'milvus-io/milvus-docs'
const master = '1'.repeat(40)
const dev = '2'.repeat(40)
const current = '3'.repeat(40)
const next = '4'.repeat(40)
const head = '5'.repeat(40)
const writerOid = '6'.repeat(40)
const stageRef = `shared-update-staging/${'a'.repeat(64)}`
const page = 'json-field-overview'
const lockFile = `shared-docs/guides/pages/${page}/lock.yaml`
const repository = { full_name: repo, id: 660446555, default_branch: 'master' }

function file(path) { return { filename: path, status: 'modified' } }
function branch(name, sha) { return { name, commit: { sha } } }
function pull(number, files, ref = 'docs/edit') {
  return { number, state: 'open', draft: true, base: { ref: 'master', sha: master, repo: repository },
    head: { ref, sha: writerOid, repo: repository }, user: { id: 41898282, login: 'github-actions[bot]' },
    changed_files: files.length, files }
}

const workflow = { id: 99, path: '.github/workflows/shared-guides-update.yml', state: 'active' }
function run(number, overrides = {}) {
  return { id: 1000 + number, run_number: number, run_attempt: 1, head_sha: master, head_branch: 'master',
    head_repository: repository, repository, workflow_id: workflow.id, path: workflow.path, status: 'completed',
    event: 'schedule', ...overrides }
}
function writerJob(run, attempt, conclusion) {
  return { run_id: run.id, run_attempt: attempt, head_sha: run.head_sha, name: 'write', status: 'completed', conclusion }
}

function inventory() {
  const fixture = { branches: [branch('master', master), branch('dev', dev)], pulls: [], calls: [],
    runNumber: 1, runId: 1001, runs: [run(1, { status: 'in_progress' })], jobs: {}, checkpointFiles: {},
    config: 'schema_version: 1\nrepository: https://github.com/milvus-io/milvus-docs\ntrack: v3.0.x\n',
    lock: `schema_version: 1\ncurrent: ${current}\nnext: ${next}\n` }
  function respond(owner, route) {
    const [path, query] = route.split('?')
    const params = new URLSearchParams(query)
    const batch = records => {
      assert.equal(params.get('per_page'), '100')
      const index = Number(params.get('page')) - 1
      return records.slice(index * 100, (index + 1) * 100)
    }
    if (path === '') return owner === repo ? repository : { id: 267273319, full_name: source }
    if (path.startsWith('/git/ref/heads/')) {
      const name = path.slice('/git/ref/heads/'.length)
      const oid = owner === repo ? { master, dev }[name] : name === 'v3.0.x' ? head : null
      assert.ok(oid)
      return { ref: `refs/heads/${name}`, object: { type: 'commit', sha: oid } }
    }
    if (path.startsWith('/compare/')) {
      const key = `${owner}:${route}`
      if (fixture.compares && Object.hasOwn(fixture.compares, key)) return structuredClone(fixture.compares[key])
      if (owner === source) {
        const [base, target] = path.slice('/compare/'.length).split('...')
        if ([current, next, head].includes(base) && [next, head].includes(target)) {
          return { status: 'ahead', ahead_by: 1, behind_by: 0, base_commit: { sha: base }, merge_base_commit: { sha: base } }
        }
      }
      throw new Error(`GITHUB_READ_FAILED 404 /repos/${owner}${path}`)
    }
    assert.equal(owner, repo)
    if (path.startsWith('/contents/')) {
      const commit = params.get('ref')
      const name = path.slice('/contents/'.length)
      let text
      if ([workflow.path, 'scripts/docs-workflow/shared-guides-update/discover.mjs'].includes(name)) {
        text = fixture.checkpointFiles[commit]?.[name]
        assert.ok(text)
      } else {
        assert.equal(commit, master)
        text = name === lockFile ? fixture.lock : fixture.config
      }
      const bytes = Buffer.from(text)
      return { type: 'file', path: name, encoding: 'base64', size: bytes.length, content: bytes.toString('base64'),
        sha: createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex') }
    }
    if (path === '/actions/workflows/shared-guides-update.yml') return workflow
    if (path === '/actions/workflows/shared-guides-update.yml/runs') return { total_count: fixture.runs.length, workflow_runs: batch([...fixture.runs].sort((a,b) => b.run_number - a.run_number)) }
    if (path === '/check-suites/42') return fixture.suite
    if (path.startsWith('/actions/runs/')) {
      const jobs = fixture.jobs[path]
      assert.ok(jobs, 'expected attempt-specific jobs read')
      return { total_count: jobs.length, jobs }
    }
    if (path === '/branches') return batch(fixture.branches)
    if (path === '/pulls') {
      assert.equal(params.get('state'), 'open')
      return batch(fixture.pulls)
    }
    const match = /^\/pulls\/(\d+)(\/files)?$/.exec(path)
    if (match) {
      const item = fixture.pulls.find(pr => pr.number === Number(match[1]))
      assert.ok(item)
      return match[2] ? batch(item.files) : item
    }
    assert.fail(`Unexpected request: ${route}`)
  }
  fixture.read = async (owner, route) => {
    fixture.calls.push([owner, route])
    const observed = structuredClone(respond(owner, route))
    return fixture.adjust?.(owner, route, observed) ?? observed
  }
  return fixture
}

test('uses the configured immutable track tip for full dependency analysis and pins reads to master', async () => {
  const f = inventory()
  f.pulls.push(pull(1, [file('packages/docs-tooling/README.md')]))
  assert.deepEqual(await discover(f), {
    schemaVersion: 1, page, master, dev, sourceTrack: 'v3.0.x', sourceHead: head, sourceTarget: head,
    current, next, historyVerified: true, status: 'candidate', reasons: [],
  })
  assert.ok(f.calls.some(([, route]) => route.startsWith(`/compare/${current}...${next}`)))
  assert.ok(f.calls.some(([, route]) => route.startsWith(`/compare/${next}...${head}`)))
  assert.ok(f.calls.every(([, route]) => !route.startsWith('/commits?path=')))
  f.lock = f.lock.replace(next, head)
  assert.equal((await discover(f)).status, 'unchanged')
})

test('considers late pages of open PRs, files (including old rename paths), and owned branch inventories', async () => {
  const f = inventory()
  f.pulls = Array.from({ length: 100 }, (_, i) => pull(i + 1, [file(`docs/file-${i}`)]))
  const files = Array.from({ length: 100 }, (_, i) => file(`docs/${i}.md`))
  files.push({ filename: 'archived/lock.yaml', previous_filename: lockFile, status: 'renamed' })
  f.pulls.push(pull(101, files))
  f.branches.push(...Array.from({ length: 98 }, (_, i) => branch(`feat/${i}`, head)), branch(targetRef, writerOid))
  const result = await discover(f)
  assert.equal(result.status, 'held')
  assert.equal(result.historyVerified, true)
  assert.deepEqual(result.reasons, ['OPEN_UPDATE_PR_101', 'EXISTING_UPDATE_BRANCH'])
})

test('an owned PR with no visible lock diff and an orphan staging branch stop on their own', async () => {
  const f = inventory()
  f.pulls.push(pull(11, [file('README.md')], targetRef))
  assert.deepEqual((await discover(f)).reasons, ['OPEN_UPDATE_PR_11'])
  f.pulls = []
  f.branches.push(branch(stageRef, writerOid))
  assert.deepEqual((await discover(f)).reasons, ['EXISTING_UPDATE_BRANCH'])
})

test('readbacks require exact owned refs and the exact same-repo bot draft and single changed lock', async () => {
  const f = inventory()
  f.branches.push(branch(targetRef, writerOid), branch(stageRef, head))
  f.ownedHead = { ref: targetRef, sha: writerOid }
  f.ownedStage = { ref: stageRef, sha: head }
  assert.equal((await discover(f)).status, 'candidate')
  f.pulls = [pull(7, [file(lockFile)], targetRef)]
  assert.deepEqual((await discover(f)).reasons, ['OPEN_UPDATE_PR_7'])
  f.ownedPull = { number: 7, ref: targetRef, sha: writerOid }
  assert.equal((await discover(f)).status, 'candidate')
  f.pulls[0].draft = false
  await assert.rejects(discover(f), /OWNED_PR_CHANGED/)
  f.pulls[0].draft = true
  f.pulls[0].files = [file('README.md')]
  await assert.rejects(discover(f), /OWNED_PR_FILES_CHANGED/)
  f.pulls = []
  await assert.rejects(discover(f), /OWNED_PR_EXCEPTION/)
  delete f.ownedPull
  f.ownedHead.sha = dev
  await assert.rejects(discover(f), /OWNED_REF_CHANGED/)
})

test('checks the whole batch against open PRs and verifies precisely the changed locks on the owned Draft', async () => {
  const f = inventory()
  const target = 'shared-update/' + 'b'.repeat(64)
  const pageIds = ['member-a','member-b','member-noop']
  const changedPageIds = ['member-a','member-b']
  const args = {expected:{master,dev,source:head},pageIds,changedPageIds,target,stage:stageRef}
  const inspect = () => inspectBatchWriterScope({...f,...args})
  const lock = id => 'shared-docs/guides/pages/' + id + '/lock.yaml'
  f.pulls = [pull(1,[file('shared-docs/node/lock.yaml')],'shared-docs-update/node-30bdd85bd4cc')]
  assert.deepEqual(await inspect(),{status:'clear',historyVerified:true,reasons:[]})
  f.pulls.push(pull(2,[{filename:'archive.json',status:'renamed',previous_filename:lock('member-noop')}]))
  assert.deepEqual((await inspect()).reasons,['OPEN_UPDATE_PR_2'])

  f.pulls = [pull(3,changedPageIds.map(id => file(lock(id))),target)]
  f.branches.push(branch(target,writerOid),branch(stageRef,head))
  assert.deepEqual((await inspect()).reasons,['OPEN_UPDATE_PR_3','EXISTING_UPDATE_BRANCH'])
  f.ownedHead = {ref:target,sha:writerOid}
  f.ownedStage = {ref:stageRef,sha:head}
  f.ownedPull = {number:3,ref:target,sha:writerOid}
  assert.equal((await inspect()).status,'clear')
  f.pulls[0].files[1] = file(lock('member-noop'))
  await assert.rejects(inspect,/OWNED_PR_FILES_CHANGED/)
  f.pulls[0].files[1] = file(lock('member-b'))

  f.ownedStage.ref = 'shared-update-staging/' + 'c'.repeat(64)
  await assert.rejects(inspect,/OWNED_REF_EXCEPTION/)
  f.ownedStage.ref = stageRef
  let refReads = 0
  f.adjust = (_repo,route,result) => {
    if (route === '/git/ref/heads/v3.0.x' && ++refReads === 2) result.object.sha = dev
    return result
  }
  await assert.rejects(inspect,/BATCH_WRITER_PINS_CHANGED/)

  // Scoped forward commits on master (unrelated), dev (translations), and milvus-docs v3.0.x pass, while protected paths fail closed.
  const nextMaster = '7'.repeat(40), nextDev = '8'.repeat(40), nextSource = '9'.repeat(40)
  f.runs = [run(1, { status: 'in_progress', head_sha: nextMaster })]
  f.compares = {
    [`${repo}:/compare/${master}...${nextMaster}?per_page=100`]: {
      status: 'ahead', ahead_by: 1, behind_by: 0, total_commits: 1,
      base_commit: { sha: master }, merge_base_commit: { sha: master },
      files: [
        { filename: 'deploy/en/nginx.conf', status: 'modified' },
        { filename: 'package.json', status: 'modified' },
        { filename: 'packages/docs-tooling/src/shared-docs/README.md', status: 'modified' },
        { filename: 'packages/docs-tooling/src/shared-docs/core/cloud-source.ts', status: 'modified' },
        { filename: 'packages/docs-tooling/src/shared-docs/core/cloud-adjudication.ts', status: 'modified' },
        { filename: 'packages/docs-tooling/src/shared-docs/adapters/cloud-source-diff.ts', status: 'modified' },
        { filename: 'packages/docs-tooling/src/shared-docs/testing/manual/cloud-source.test.ts', status: 'modified' },
      ],
    },
    [`${repo}:/compare/${dev}...${nextDev}?per_page=100`]: {
      status: 'ahead', ahead_by: 1, behind_by: 0, total_commits: 1,
      base_commit: { sha: dev }, merge_base_commit: { sha: dev },
      files: [{ filename: 'content/zh-CN/guides/tutorials/home.md', status: 'modified' }],
    },
    [`${source}:/compare/${head}...${nextSource}?per_page=1`]: {
      status: 'ahead', ahead_by: 2, behind_by: 0,
      base_commit: { sha: head }, merge_base_commit: { sha: head },
    },
  }
  f.adjust = (owner, route, result) => {
    if (owner === repo && route === '/git/ref/heads/master') result.object.sha = nextMaster
    if (owner === repo && route === '/git/ref/heads/dev') result.object.sha = nextDev
    if (owner === source && route === '/git/ref/heads/v3.0.x') result.object.sha = nextSource
    return result
  }
  let observedLive
  assert.deepEqual(await inspectBatchWriterScope({...f,...args,writerMaster:nextMaster,onLivePins:pins => { observedLive = pins }}),
    {status:'clear',historyVerified:true,reasons:[]})
  assert.deepEqual(observedLive,{master:nextMaster,dev:nextDev,source:nextSource})

  for (const protectedFile of [
    'scripts/docs-workflow/master-tooling-sync-guides-state.js',
    'config/guides/en/Variables.json',
    'config/guides/en/product-names.yaml',
    'config/guides/en/fragments/note.md',
    'packages/docs-tooling/src/shared-docs/adapters/updates/batch-github.ts',
    'packages/docs-tooling/src/shared-docs/adapters/fake/milvus-docs-reader.ts',
  ]) {
    f.compares[`${repo}:/compare/${master}...${nextMaster}?per_page=100`].files = [
      { filename: protectedFile, status: 'modified' },
    ]
    await assert.rejects(inspectBatchWriterScope({...f,...args,writerMaster:nextMaster}),/BATCH_WRITER_PINS_CHANGED/)
  }
  f.compares[`${repo}:/compare/${master}...${nextMaster}?per_page=100`].files = [
    { filename: 'deploy/en/nginx.conf', status: 'modified' },
  ]
  f.compares[`${repo}:/compare/${dev}...${nextDev}?per_page=100`].files = [
    { filename: 'generated/en/manifests/shared-pages/guides/active.json', status: 'modified' },
  ]
  await assert.rejects(inspectBatchWriterScope({...f,...args,writerMaster:nextMaster}),/BATCH_WRITER_PINS_CHANGED/)
})

test('rejects incomplete, capped, duplicate or moved PR observations', async () => {
  const f = inventory()
  f.pulls = [pull(1, [file('a')])]
  f.pulls[0].changed_files = 2
  await assert.rejects(discover(f), /INCOMPLETE_PR_FILES/)
  f.pulls[0].changed_files = 3001
  await assert.rejects(discover(f), /INCOMPLETE_PR_FILES/)
  f.pulls[0].changed_files = 2
  f.pulls[0].files.push(file('a'))
  await assert.rejects(discover(f), /INCOMPLETE_PR_FILES/)
  f.pulls = [pull(1, [])]
  let reads = 0
  f.adjust = (_owner, path, reply) => {
    if (path === '/pulls/1' && ++reads > 1) reply.head.sha = dev
    return reply
  }
  await assert.rejects(discover(f), /OPEN_PR_CHANGED/)
  reads = 0
  f.adjust = (_owner, path, reply) => path.startsWith('/pulls?') && ++reads > 1 ? [] : reply
  await assert.rejects(discover(f), /OPEN_PR_INVENTORY_CHANGED/)
  reads = 0
  f.adjust = (_owner, path, reply) => path.startsWith('/branches?') && ++reads > 1 ? [...reply, branch(stageRef, head)] : reply
  await assert.rejects(discover(f), /UPDATE_BRANCH_INVENTORY_CHANGED/)
})

test('refuses unrecognized configs, invalid blobs, rewritten history, mutable pins and remote errors', async () => {
  const f = inventory()
  const original = f.config
  f.config = f.config.replace('v3.0.x', 'master')
  await assert.rejects(discover(f), /UNRECOGNIZED_SOURCE_CONFIG/)
  f.config = original
  f.adjust = (_owner, route, data) => route === '' ? { ...data, id: 1 } : data
  await assert.rejects(discover(f), /REPOSITORY_IDENTITY_MISMATCH/)
  f.adjust = (_owner, route, data) => route.startsWith('/contents/') ? { ...data, sha: head } : data
  await assert.rejects(discover(f), /INVALID_CONFIG_BYTES/)
  f.adjust = (_owner, route, data) => route.startsWith('/compare/') ? { ...data, status: 'diverged' } : data
  await assert.rejects(discover(f), /SOURCE_HISTORY_NOT_FORWARD/)
  let reads = 0
  f.adjust = (_owner, route, data) => {
    if (route === '/git/ref/heads/dev' && ++reads === 2) data.object.sha = head
    return data
  }
  await assert.rejects(discover(f), /DISCOVERY_PINS_CHANGED/)
  f.adjust = () => { throw new Error('unavailable') }
  await assert.rejects(discover(f), /unavailable/)
  await assert.rejects(discover(), /READ_TOKEN_REQUIRED/)
})

test('checks every earlier write attempt even if a later attempt skips and no branch was created', async () => {
  const f = inventory()
  const prior = run(1, { run_attempt: 2 })
  const allowedPr = run(2, { event: 'pull_request' })
  f.runNumber = 3
  f.runId = 1003
  f.runs = [run(3, { status: 'in_progress' }), allowedPr, prior]
  const key = attempt => `/actions/runs/${prior.id}/attempts/${attempt}/jobs`
  f.jobs[key(2)] = [writerJob(prior, 2, 'skipped')]
  for (const failed of ['failure', 'cancelled', 'timed_out', null]) {
    f.jobs[key(1)] = [writerJob(prior, 1, failed)]
    assert.deepEqual((await discover(f)).reasons, ['UNRESOLVED_WRITER_RUN_1001_ATTEMPT_1'])
  }
  f.jobs[key(1)] = [{ ...writerJob(prior, 1, 'success'), name: 'prepare' }]
  assert.deepEqual((await discover(f)).reasons, ['UNRESOLVED_WRITER_RUN_1001_ATTEMPT_1'])
  for (const safe of ['skipped', 'success']) {
    f.jobs[key(1)] = [writerJob(prior, 1, safe)]
    assert.equal((await discover(f)).status, 'candidate')
  }
  f.jobs[key(2)] = [writerJob(prior, 2, 'success')]
  assert.deepEqual((await discover(f)).reasons, ['UNRESOLVED_WRITER_RUN_1001_ATTEMPT_2'])
})

test('queued successors do not block the active pilot or batch, but possible writers still do', async () => {
  const f = inventory()
  const pending = run(2, {event: 'workflow_dispatch', status: 'pending', conclusion: null})
  f.runs.push(pending, run(3, {status: 'queued', conclusion: null}))
  assert.equal((await discover(f)).status, 'candidate')
  assert.equal((await inspectBatchWriterHistory({...f, master, event: 'schedule'})).historyVerified, true)
  for (const overrides of [{status:'in_progress'}, {status:'completed'}, {status:'waiting'}, {run_attempt:2},
    {head_branch:'other'}, {head_repository:null}, {head_sha:dev}, {conclusion:'failure'}]) {
    f.runs[1] = {...pending, ...overrides}
    assert.deepEqual((await discover(f)).reasons, ['UNSETTLED_PRODUCTION_RUN_1002'])
  }
})

test('a confirmed cancellation before any job skips only that attempt and never certifies older writers', async () => {
  const f = inventory()
  const prior = run(1)
  const cancelled = run(2, {event:'workflow_dispatch', conclusion:'cancelled', check_suite_id:42, head_sha:current})
  f.runId = 1003
  f.runNumber = 3
  f.runs = [run(3, {status:'in_progress'}), cancelled, prior]
  const suite = {id:42, app:{id:15368}, repository, head_sha:current, head_branch:'master',
    status:'completed', conclusion:'cancelled', latest_check_runs_count:0}
  f.suite = suite
  const path = '/actions/runs/1002/attempts/1/jobs'
  f.jobs[path] = []
  const writer = writerJob(prior, 1, 'skipped')
  f.jobs['/actions/runs/1001/attempts/1/jobs'] = [writer]
  const history = () => inspectBatchWriterHistory({...f, master, event:'schedule'})
  assert.deepEqual(await history(), {historyVerified:true, reasons:[]})
  assert.equal((await discover(f)).status, 'candidate')
  writer.conclusion = 'failure'
  assert.deepEqual((await history()).reasons, ['UNRESOLVED_WRITER_RUN_1001_ATTEMPT_1'])
  for (const overrides of [{id:43}, {app:{id:1}}, {repository:null}, {head_sha:dev}, {head_branch:'other'},
    {status:'in_progress'}, {conclusion:'success'}, {latest_check_runs_count:1}, {latest_check_runs_count:undefined}]) {
    f.suite = {...suite, ...overrides}
    await assert.rejects(history, /INCOMPLETE_WRITER_ATTEMPT_JOBS/)
  }
  f.suite = suite
  for (const overrides of [{conclusion:'success'}, {conclusion:'failure'}, {run_attempt:2}, {head_repository:null},
    {head_branch:'other'}, {check_suite_id:null}]) {
    f.runs[1] = {...cancelled, ...overrides}
    await assert.rejects(history, /INCOMPLETE_WRITER_ATTEMPT_JOBS/)
  }
  f.runs[1] = cancelled
  for (const response of [{total_count:1, jobs:[]}, {total_count:0, jobs:[writer]}, {total_count:0}]) {
    f.adjust = (_, route) => route.startsWith(path) ? response : undefined
    await assert.rejects(history, /INCOMPLETE_WRITER_ATTEMPT_JOBS/)
  }
})

test('requires continuous workflow provenance and holds if a prior run is unsettled', async () => {
  const f = inventory()
  f.runNumber = 103
  f.runId = 1103
  const prior = run(1)
  f.runs = [run(103, { status: 'in_progress' }), ...Array.from({ length: 101 }, (_, i) => run(i + 2, { event: 'pull_request' })), prior]
  f.jobs['/actions/runs/1001/attempts/1/jobs'] = [writerJob(prior, 1, 'cancelled')]
  assert.deepEqual((await discover(f)).reasons, ['UNRESOLVED_WRITER_RUN_1001_ATTEMPT_1'])
  prior.status = 'queued'
  assert.deepEqual((await discover(f)).reasons, ['UNSETTLED_PRODUCTION_RUN_1001'])
  f.runs.pop()
  await assert.rejects(discover(f), /WRITER_WORKFLOW_HISTORY_GAP/)
  f.runs.push(prior)
  f.runs[0].head_sha = dev
  await assert.rejects(discover(f), /CURRENT_WRITER_RUN_MISMATCH/)
})

function attestedCheckpoint(run, writer = 'skipped', batch = false) {
  return [writerJob(run, 1, writer), ...[
    batch ? ['preview_batch', 'Check earlier writer attempts'] : ['discover', 'Check upstream pins and open updates'],
    ['history_checkpoint', 'Record verified writer history'],
  ].map(([name, step]) => ({ ...writerJob(run, 1, 'success'), name, steps: [{ name: step, status: 'completed', conclusion: 'success' }] }))]
}

test('run 3000 accepts a clean checkpoint even with expired old runs and unrelated PR activity', async () => {
  const f = inventory()
  f.runNumber = 3000
  f.runId = 4000
  const checkpoint = run(2998, { head_sha: current, event: 'workflow_dispatch' })
  f.runs = [run(3001, { event: 'pull_request' }), run(3000, { status: 'in_progress' }), run(2999, { event: 'pull_request' }), checkpoint,
    ...Array.from({ length: 2200 }, (_, i) => run(i + 2))]
  const path = '/actions/runs/3998/attempts/1/jobs'
  f.jobs[path] = attestedCheckpoint(checkpoint)
  const helper = 'scripts/docs-workflow/shared-guides-update/discover.mjs'
  f.checkpointFiles[current] = { [workflow.path]: 'reviewed workflow', [helper]: 'reviewed history code' }
  f.checkpointFiles[master] = { ...f.checkpointFiles[current] }
  assert.equal((await discover(f)).historyVerified, true)
  assert.ok(!f.calls.some(([, route]) => route === '/actions/workflows/shared-guides-update.yml/runs?per_page=100&page=2'))
  f.checkpointFiles[current][helper] = 'other code'
  await assert.rejects(discover(f), /WRITER_WORKFLOW_HISTORY_GAP/)
  f.checkpointFiles[current][helper] = 'reviewed history code'
  f.jobs[path][2].steps[0].name = 'unrelated green step'
  await assert.rejects(discover(f), /WRITER_WORKFLOW_HISTORY_GAP/)
})

test('a scheduled batch checkpoint certifies earlier runs only after a trusted scan', async () => {
  const f = inventory()
  f.runNumber = 3000
  f.runId = 4000
  const checkpoint = run(2999, { head_sha: current })
  f.runs = [run(3000, { status: 'in_progress' }), checkpoint]
  const history = () => inspectBatchWriterHistory({...f, master, event: 'schedule'})
  const path = '/actions/runs/3999/attempts/1/jobs'
  const helper = 'scripts/docs-workflow/shared-guides-update/discover.mjs'
  f.checkpointFiles[current] = { [workflow.path]: 'reviewed batch workflow', [helper]: 'reviewed history code' }
  f.checkpointFiles[master] = { ...f.checkpointFiles[current] }
  f.jobs[path] = attestedCheckpoint(checkpoint, 'skipped', true)
  assert.deepEqual(await history(), {historyVerified:true, reasons:[]})

  f.jobs[path] = attestedCheckpoint(checkpoint, 'failure', true)
  assert.deepEqual(await history(), {historyVerified:false, reasons:['UNRESOLVED_WRITER_RUN_3999_ATTEMPT_1']})
  f.jobs[path] = attestedCheckpoint(checkpoint, 'skipped', true)
  f.jobs[path][1].steps[0].conclusion = 'skipped'
  await assert.rejects(history, /WRITER_WORKFLOW_HISTORY_GAP/)
  f.jobs[path] = attestedCheckpoint(checkpoint, 'skipped', true)
  f.checkpointFiles[current][helper] = 'different history code'
  await assert.rejects(history, /WRITER_WORKFLOW_HISTORY_GAP/)
  f.checkpointFiles[current][helper] = 'reviewed history code'
  f.runs[0].event = 'workflow_dispatch'
  await assert.rejects(history, /CURRENT_WRITER_RUN_MISMATCH/)
  f.runs[0].event = 'schedule'
  f.adjust = (_repo, route, result) => {
    if (route === '/git/ref/heads/master') result.object.sha = dev
    return result
  }
  await assert.rejects(history, /BATCH_WRITER_MASTER_CHANGED/)
})

test('a checkpoint cannot certify its own writer, a newer failed writer, an unverified gap or a rerun', async () => {
  const f = inventory()
  f.runNumber = 3000
  f.runId = 4000
  const checkpoint = run(2998)
  const later = run(2999)
  f.runs = [run(3000, { status: 'in_progress' }), later, checkpoint]
  const path = '/actions/runs/3998/attempts/1/jobs'
  f.jobs[path] = attestedCheckpoint(checkpoint, 'cancelled')
  f.jobs['/actions/runs/3999/attempts/1/jobs'] = [writerJob(later, 1, 'skipped')]
  let result = await discover(f)
  assert.equal(result.historyVerified, false)
  assert.deepEqual(result.reasons, ['UNRESOLVED_WRITER_RUN_3998_ATTEMPT_1'])
  f.jobs[path] = attestedCheckpoint(checkpoint)
  f.jobs['/actions/runs/3999/attempts/1/jobs'][0].conclusion = 'failure'
  result = await discover(f)
  assert.deepEqual(result.reasons, ['UNRESOLVED_WRITER_RUN_3999_ATTEMPT_1'])
  f.runs.splice(1, 1)
  await assert.rejects(discover(f), /WRITER_WORKFLOW_HISTORY_GAP/)
  f.runs.splice(1, 0, later)
  later.event = 'pull_request'
  checkpoint.run_attempt = 2
  f.jobs['/actions/runs/3998/attempts/2/jobs'] = [writerJob(checkpoint, 2, 'skipped')]
  await assert.rejects(discover(f), /WRITER_WORKFLOW_HISTORY_GAP/)
  checkpoint.run_attempt = 1
  checkpoint.head_branch = 'feature'
  await assert.rejects(discover(f), /WRITER_WORKFLOW_HISTORY_GAP/)
})

test('a verified setup failure before the only mutation step permits another run', async () => {
  const f = inventory()
  const prior = run(1, { head_sha: current })
  f.runNumber = 2
  f.runId = 1002
  f.runs = [run(2, { status: 'in_progress' }), prior]
  const job = writerJob(prior, 1, 'failure')
  job.steps = [{ name: 'Recheck inputs and create the draft', status: 'completed', conclusion: 'skipped' }]
  f.jobs['/actions/runs/1001/attempts/1/jobs'] = [job]
  const helper = 'scripts/docs-workflow/shared-guides-update/discover.mjs'
  f.checkpointFiles[current] = { [workflow.path]: 'reviewed workflow', [helper]: 'prior verifier' }
  f.checkpointFiles[master] = { [workflow.path]: 'reviewed workflow', [helper]: 'current verifier' }
  assert.equal((await discover(f)).historyVerified, true)
  f.checkpointFiles[current][workflow.path] = 'different workflow'
  assert.equal((await discover(f)).historyVerified, false)
  f.checkpointFiles[current][workflow.path] = 'reviewed workflow'
  job.steps[0].conclusion = 'failure'
  assert.equal((await discover(f)).historyVerified, false)
})

test('a cancelled write job that never reached a runner permits another run on the same workflow', async () => {
  const f = inventory()
  const prior = run(1, { head_sha: current })
  f.runNumber = 2
  f.runId = 1002
  f.runs = [run(2, { status: 'in_progress' }), prior]
  const job = { ...writerJob(prior, 1, 'cancelled'), runner_id: null, runner_name: null, steps: [] }
  f.jobs['/actions/runs/1001/attempts/1/jobs'] = [job]
  const helper = 'scripts/docs-workflow/shared-guides-update/discover.mjs'
  f.checkpointFiles[current] = { [workflow.path]: 'reviewed workflow', [helper]: 'prior verifier' }
  f.checkpointFiles[master] = { [workflow.path]: 'reviewed workflow', [helper]: 'current verifier' }
  assert.equal((await discover(f)).historyVerified, true)
  // Assigned to a runner -> fail closed
  f.jobs['/actions/runs/1001/attempts/1/jobs'] = [{ ...job, runner_id: 42, runner_name: 'GitHub Actions 1' }]
  assert.equal((await discover(f)).historyVerified, false)
  // Non-empty steps -> fail closed
  f.jobs['/actions/runs/1001/attempts/1/jobs'] = [{ ...job, steps: [{ name: 'Set up job', status: 'completed', conclusion: 'success' }] }]
  assert.equal((await discover(f)).historyVerified, false)
  // Different workflow bytes with write permissions still restricted to write job -> allowed
  f.jobs['/actions/runs/1001/attempts/1/jobs'] = [job]
  f.checkpointFiles[current][workflow.path] = 'permissions:\n  contents: read\njobs:\n  prepare:\n    permissions:\n      contents: read\n  write:\n    permissions:\n      contents: write\n'
  assert.equal((await discover(f)).historyVerified, true)
  // Different workflow bytes granting write outside write job -> fail closed
  f.checkpointFiles[current][workflow.path] = 'permissions:\n  contents: read\njobs:\n  prepare:\n    permissions:\n      contents: write\n  write:\n    permissions:\n      contents: write\n'
  assert.equal((await discover(f)).historyVerified, false)
  // Top-level write-all -> fail closed
  f.checkpointFiles[current][workflow.path] = 'permissions: write-all\njobs:\n  write:\n    permissions:\n      contents: write\n'
  assert.equal((await discover(f)).historyVerified, false)
  // Non-null runner_group_id -> fail closed
  f.checkpointFiles[current][workflow.path] = 'reviewed workflow'
  f.jobs['/actions/runs/1001/attempts/1/jobs'] = [{ ...job, runner_group_id: 1 }]
  assert.equal((await discover(f)).historyVerified, false)
})

test('workflowRestrictsWritesToWriteJob accepts current workflow and fails closed on YAML bypasses', () => {
  const liveWorkflow = readFileSync(new URL('../../../.github/workflows/shared-guides-update.yml', import.meta.url))
  assert.equal(workflowRestrictsWritesToWriteJob(liveWorkflow), true)
  const checkYaml = yamlText => workflowRestrictsWritesToWriteJob(Buffer.from(yamlText, 'utf8'))
  assert.equal(checkYaml('permissions:\n  contents: read\njobs:\n  prepare:\n    permissions: {}\n  write:\n    permissions:\n      contents: write\n'), true)
  for (const [label, bad] of [
    ['missing top-level permissions', 'jobs:\n  prepare:\n    runs-on: ubuntu-24.04\n  write:\n    permissions:\n      contents: write\n'],
    ['quoted write permission', "permissions:\n  contents: read\njobs:\n  prepare:\n    permissions:\n      contents: 'write'\n  write:\n    permissions:\n      contents: write\n"],
    ['double-quoted write permission', 'permissions:\n  contents: read\njobs:\n  prepare:\n    permissions:\n      contents: "write"\n  write:\n    permissions:\n      contents: write\n'],
    ['YAML alias reuse', 'permissions:\n  contents: read\njobs:\n  write:\n    permissions: &w\n      contents: write\n  evil:\n    permissions: *w\n'],
    ['flow job after write', 'permissions:\n  contents: read\njobs:\n  write:\n    permissions:\n      contents: write\n  evil: { runs-on: ubuntu-latest, permissions: { contents: write } }\n'],
    ['job name aliasing write', 'permissions:\n  contents: read\njobs:\n  write:\n    name: real-writer\n    permissions:\n      contents: write\n  other:\n    name: write\n    permissions: {}\n'],
    ['reusable workflow uses', 'permissions:\n  contents: read\njobs:\n  prepare:\n    uses: org/repo/.github/workflows/w.yml@main\n  write:\n    permissions:\n      contents: write\n'],
    ['custom secret in non-write job', 'permissions:\n  contents: read\njobs:\n  prepare:\n    permissions:\n      contents: read\n    steps:\n      - env:\n          TOKEN: ${{ secrets.PAT }}\n  write:\n    permissions:\n      contents: write\n'],
    ['multi-document YAML', '---\npermissions:\n  contents: read\njobs:\n  write:\n    permissions:\n      contents: write\n'],
  ]) {
    assert.equal(checkYaml(bad), false, label)
  }
  assert.equal(workflowRestrictsWritesToWriteJob(Buffer.from([0xff, 0xfe])), false)
})

function buildGitTreeMock(commitSha, fileMap) {
  const blobs = new Map()
  const trees = new Map()
  const root = {}
  for (const [relPath, bytes] of Object.entries(fileMap)) {
    const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes, 'utf8')
    const blobSha = createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex')
    blobs.set(blobSha, { sha: blobSha, size: buf.length, encoding: 'base64', content: buf.toString('base64') })
    const parts = relPath.split('/')
    let node = root
    for (let i = 0; i < parts.length - 1; i++) {
      node[parts[i]] ??= {}
      node = node[parts[i]]
    }
    node[parts[parts.length - 1]] = { type: 'blob', mode: '100644', sha: blobSha, size: buf.length }
  }
  function materialize(dir) {
    const entries = Object.entries(dir).sort(([a], [b]) => a.localeCompare(b)).map(([name, val]) => {
      if (val.type === 'blob') return { path: name, mode: val.mode, type: 'blob', sha: val.sha, size: val.size }
      const subSha = materialize(val)
      return { path: name, mode: '040000', type: 'tree', sha: subSha }
    })
    const treeSha = createHash('sha1').update(`tree ${JSON.stringify(entries)}`).digest('hex')
    trees.set(treeSha, { sha: treeSha, truncated: false, tree: entries })
    return treeSha
  }
  const rootTreeSha = materialize(root)
  return { commitSha, rootTreeSha, trees, blobs }
}

test('findRetiredOpenPulls reads > 1 MiB dev snapshots via Git Trees/Blobs API and enforces freshness and record identity', async () => {
  const nowIso = '2026-11-05T15:00:00Z'
  const nowMs = Date.parse(nowIso)
  const snapshotPath = 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'
  const activePath = 'generated/en/manifests/shared-pages/guides/active.json'
  const headRefRetired = `shared-update/${'b'.repeat(64)}`
  const headRefBadId = `shared-update/${'c'.repeat(64)}`
  const headRefDeleted = `shared-update/${'d'.repeat(64)}`

  // Construct a > 1.2 MiB guides-uat-last-success.json payload (exceeding GitHub /contents/ 1 MiB cap).
  const paddingRecords = Array.from({ length: 1200 }, (_, i) => ({
    record_id: `rec_pad_${i}`,
    table_id: 'tblGuides',
    slug: `pad-page-${i}`,
    placement_type: 'canonical',
    release_channel: 'current',
    source_kind: 'shared-page',
    shared_page: { group: 'guides', page: `pad-page-${i}`, record: `generated/en/manifests/shared-pages/guides/pad-page-${i}.json` },
    output_paths: [`content/en/guides/pad-page-${i}.mdx`],
    doc_link: `https://github.com/zilliztech/zdoc/tree/master/shared-docs/guides/pages/pad-page-${i}`,
    publish_targets: ['cloud', 'byoc'],
    padding: 'x'.repeat(800),
  }))
  const baseSnapshot = {
    schema_version: 1,
    generated_at: '2026-11-05T14:00:00Z',
    records: [
      ...paddingRecords,
      {
        record_id: 'rec_retire_ok',
        table_id: 'tblGuides',
        slug: 'retire-ok',
        placement_type: 'canonical',
        release_channel: 'retire-in-next',
        source_kind: 'shared-page',
        shared_page: { group: 'guides', page: 'retire-ok' },
      },
      {
        record_id: 'rec_bad_id',
        table_id: '',
        slug: 'bad-identity',
        placement_type: 'canonical',
        release_channel: 'retire-in-next',
        source_kind: 'feishu',
      },
    ],
    retired_shared_pages: ['deleted-page'],
  }
  const rawSnapshot = Buffer.from(JSON.stringify(baseSnapshot), 'utf8')
  assert.ok(rawSnapshot.length > 1024 * 1024, `expected > 1 MiB snapshot, got ${rawSnapshot.length}`)

  const openPrs = [
    pull(501, [file('shared-docs/guides/pages/retire-ok/lock.yaml')], headRefRetired),
    pull(502, [file('shared-docs/guides/pages/bad-identity/lock.yaml')], headRefBadId),
    pull(503, [file('shared-docs/guides/pages/deleted-page/lock.yaml')], headRefDeleted),
  ]

  function makeReader(snapshotObj, activeObj = { schema_version: 1, pages: [{ page: 'pad-page-0' }] }) {
    const files = { [snapshotPath]: JSON.stringify(snapshotObj) }
    if (activeObj !== null) files[activePath] = JSON.stringify(activeObj)
    const gitTree = buildGitTreeMock(dev, files)
    const calls = []
    const read = async (targetRepo, route) => {
      calls.push([targetRepo, route])
      if (route.startsWith('/contents/')) throw new Error('MUST_NOT_USE_CONTENTS_FOR_DEV_SNAPSHOT')
      if (targetRepo === repo && route === '') return repository
      if (targetRepo === source && route === '') return { full_name: source, id: 267273319 }
      if (route === '/git/ref/heads/dev') return { ref: 'refs/heads/dev', object: { type: 'commit', sha: dev } }
      if (route === `/git/commits/${dev}`) return { sha: dev, tree: { sha: gitTree.rootTreeSha } }
      const treeMatch = /^\/git\/trees\/([0-9a-f]{40})$/.exec(route)
      if (treeMatch) return gitTree.trees.get(treeMatch[1])
      const blobMatch = /^\/git\/blobs\/([0-9a-f]{40})$/.exec(route)
      if (blobMatch) return gitTree.blobs.get(blobMatch[1])
      if (route.startsWith('/pulls?state=open')) return openPrs
      const prMatch = /^\/pulls\/(\d+)$/.exec(route)
      if (prMatch) return openPrs.find(p => p.number === Number(prMatch[1]))
      const filesMatch = /^\/pulls\/(\d+)\/files/.exec(route)
      if (filesMatch) return openPrs.find(p => p.number === Number(filesMatch[1])).files
      throw new Error(`Unexpected read: ${targetRepo} ${route}`)
    }
    return { read, calls }
  }

  const ok = makeReader(baseSnapshot)
  const found = await findRetiredOpenPulls({ read: ok.read, nowMs })
  assert.equal(found.hasRetiredPrs, true)
  assert.ok(ok.calls.every(([, route]) => !route.startsWith('/contents/')))
  assert.deepEqual(found.pages.find(p => p.pageId === 'retire-ok')?.lifecycle, {
    state: 'retire',
    retireReason: 'retire-in-next',
    recordId: 'rec_retire_ok',
    retainedSource: 'shared-page',
    reasons: [],
  })
  assert.deepEqual(found.pages.find(p => p.pageId === 'deleted-page')?.lifecycle, {
    state: 'retire',
    retireReason: 'record-deleted',
    reasons: [],
  })
  // Malformed retire-in-next record fails closed to unknown (RECORD_IDENTITY_MISMATCH).
  assert.deepEqual(found.pages.find(p => p.pageId === 'bad-identity')?.lifecycle, {
    state: 'unknown',
    reasons: ['RECORD_IDENTITY_MISMATCH'],
  })

  // Stale / missing / future generated_at fails closed.
  await assert.rejects(() => findRetiredOpenPulls({ read: makeReader({ ...baseSnapshot, generated_at: '2026-11-01T00:00:00Z' }).read, nowMs }), /STALE_OBSERVATION/)
  await assert.rejects(() => findRetiredOpenPulls({ read: makeReader({ ...baseSnapshot, generated_at: '2026-11-05T16:00:00Z' }).read, nowMs }), /FUTURE_OBSERVATION/)
  await assert.rejects(() => findRetiredOpenPulls({ read: makeReader({ ...baseSnapshot, generated_at: undefined }).read, nowMs }), /MISSING_OBSERVATION_TIME/)
  // Corrupt active.json fails closed (INVALID_ACTIVE_STATE).
  await assert.rejects(() => findRetiredOpenPulls({ read: makeReader(baseSnapshot, { pages: 'not-an-array' }).read, nowMs }), /INVALID_ACTIVE_STATE/)
})

test('retirement discovery rejects ambiguous bindings and incomplete declarations', () => {
  assert.equal(readFeatureStage('{id: launch, stage: "next", summary: Launch}', 'launch'), 'next')
  for (const declaration of ['id: other\nstage: next', 'id: launch\nsummary: stage: current', 'id: launch\nstage: next\nstage: current']) {
    assert.throws(() => readFeatureStage(declaration, 'launch'), /INVALID_MASTER_FEATURE/)
  }
  const pages = entry => parseMasterTocPages(new Map([
    ['index.yaml', 'sections:\n  - { group: Start, file: start.yaml }\n'],
    ['start.yaml', 'pages:\n  - ' + entry + '\n'],
  ]), new Map([['launch', 'next']]))
  for (const entry of [
    '{ page: old, feature: launch, retired_by: launch }',
    'retired_by: launch\n    page: old\n    nav_only: true',
    'page: old\n    feature: launch\n    channel: current',
  ]) assert.throws(() => pages(entry), /INVALID_MASTER_TOC_YAML/)
})

test('parseMasterTocPages parses real repository toc/en/guides/*.yaml files with zero external dependencies', () => {
  const tocDir = fileURLToPath(new URL('../../../toc/en/guides/', import.meta.url))
  const files = new Map()
  for (const name of readdirSync(tocDir)) {
    if (/\.ya?ml$/i.test(name)) {
      files.set(name, readFileSync(join(tocDir, name), 'utf8'))
    }
  }
  const featureDir = fileURLToPath(new URL('../../../releases/features/', import.meta.url))
  const stages = new Map()
  for (const name of existsSync(featureDir) ? readdirSync(featureDir) : []) {
    const id = name.replace(/\.yaml$/, '')
    stages.set(id, readFeatureStage(readFileSync(join(featureDir, name), 'utf8'), id))
  }
  const pages = parseMasterTocPages(files, stages)
  assert.ok(pages.size > 100, `expected >100 real TOC pages, got ${pages.size}`)
  assert.deepEqual(pages.get('integrate-with-gcp'), { channel: 'current', hidden: false })
  for (const [pageId, meta] of pages) {
    assert.match(pageId, /^[a-z0-9][a-z0-9-]*$/)
    assert.ok(['current', 'next', 'retire-in-next'].includes(meta.channel), `unexpected channel ${meta.channel} for ${pageId}`)
    assert.equal(typeof meta.hidden, 'boolean')
  }
  // Duplicate page on overlapping deployment views fails closed; hidden + live on same target fails closed.
  assert.throws(
    () => parseMasterTocPages(new Map([
      ['index.yaml', 'sections:\n  - { group: G, file: g.yaml, key: category:tutorials/g }\n'],
      ['g.yaml', 'pages:\n  - { page: dup-a, targets: [saas] }\n  - { page: dup-a, targets: [saas] }\n'],
    ])),
    /DUPLICATE_MASTER_TOC_PAGE/,
  )
  assert.throws(
    () => parseMasterTocPages(new Map([
      ['index.yaml', 'sections:\n  - { group: G, file: g.yaml, key: category:tutorials/g }\n'],
      ['g.yaml', 'pages:\n  - { page: dup-view, targets: [saas], channel: current }\n  - { page: dup-view, targets: [saas], channel: next }\n'],
    ])),
    /DUPLICATE_MASTER_TOC_PAGE/,
  )
  assert.throws(
    () => parseMasterTocPages(new Map([
      ['index.yaml', 'sections:\n  - { group: G, file: g.yaml, key: category:tutorials/g }\n'],
      ['g.yaml', 'pages:\n  - { page: conflict-a, targets: [saas], status: hidden }\n  - { page: conflict-a, targets: [saas], channel: current }\n'],
    ])),
    /CONFLICTING_MASTER_TOC_PAGE/,
  )

  // Paired retire-in-next + next section move on the same target is valid and resolves to effective channel 'current' (P0-6)
  const paired = parseMasterTocPages(new Map([
    ['index.yaml', [
      'sections:',
      '  - group: Old Section',
      '    file: old.yaml',
      '    index: old-index',
      '    targets:',
      '      - saas',
      '  - group: New Section',
      '    file: new.yaml',
      'extra_sidebars:',
      '  releasesSidebar:',
      '    file: releases.yaml',
      '',
    ].join('\n')],
    ['old.yaml', [
      'pages:',
      '  - page: moved-page',
      '    channel: retire-in-next',
      '    targets:',
      '      - saas',
      '  - group: Retiring Group',
      '    index: group-index',
      '    channel: retire-in-next',
      '    targets:',
      '      - saas',
      '    pages:',
      '      - { page: hidden-readded, status: hidden }',
      '',
    ].join('\n')],
    ['new.yaml', [
      'pages:',
      '  - page: moved-page',
      '    channel: next',
      '    targets:',
      '      - saas',
      '  - page: rel-shared',
      '    targets:',
      '      - paas',
      '',
    ].join('\n')],
    ['releases.yaml', 'pages:\n  - rel-shared\n'],
  ]))
  assert.deepEqual(paired.get('moved-page'), { channel: 'current', hidden: false })
  assert.deepEqual(paired.get('old-index'), { channel: 'current', hidden: false })
  assert.deepEqual(paired.get('group-index'), { channel: 'retire-in-next', hidden: false })
  assert.deepEqual(paired.get('hidden-readded'), { channel: 'retire-in-next', hidden: true })
  // releasesSidebar defaults targets to [saas], so mounting rel-shared there and [paas] in new.yaml is disjoint and valid
  assert.deepEqual(paired.get('rel-shared'), { channel: 'current', hidden: false })

  // extra_sidebars.releasesSidebar string shorthand (unquoted, single-quoted, double-quoted, with trailing comments)
  for (const shorthandLine of [
    '  releasesSidebar: releases.yaml',
    "  releasesSidebar: 'releases.yaml' # single-quoted",
    '  releasesSidebar: "releases.yaml" # double-quoted',
    '  releasesSidebar: { file: releases.yaml }',
  ]) {
    const parsedShort = parseMasterTocPages(new Map([
      ['index.yaml', [
        'sections:',
        '  - { group: Get Started, file: get-started.yaml }',
        'extra_sidebars:',
        shorthandLine,
        '',
      ].join('\n')],
      ['get-started.yaml', 'pages:\n  - quick-start\n  - { page: rel-shared, targets: [paas] }\n'],
      ['releases.yaml', 'pages:\n  - rel-shared\n  - release-notes-2612\n'],
    ]))
    assert.deepEqual(parsedShort.get('quick-start'), { channel: 'current', hidden: false })
    assert.deepEqual(parsedShort.get('rel-shared'), { channel: 'current', hidden: false })
    assert.deepEqual(parsedShort.get('release-notes-2612'), { channel: 'current', hidden: false })
  }

  // Invalid extra_sidebars.releasesSidebar shorthand values (including missing space after ':') are rejected
  for (const invalidLine of [
    '  releasesSidebar: ""',
    '  releasesSidebar: index.yaml',
    '  releasesSidebar: ../escape.yaml',
    '  releasesSidebar: sub/releases.yaml',
    '  releasesSidebar: releases.txt',
    '  releasesSidebar: 123',
    '  releasesSidebar: [releases.yaml]',
    '  releasesSidebar:releases.yaml',
  ]) {
    assert.throws(
      () =>
        parseMasterTocPages(new Map([
          ['index.yaml', `sections:\n  - { group: Get Started, file: get-started.yaml }\nextra_sidebars:\n${invalidLine}\n`],
          ['get-started.yaml', 'pages:\n  - quick-start\n'],
          ['releases.yaml', 'pages:\n  - release-notes-2612\n'],
        ])),
      /INVALID_MASTER_TOC_YAML/,
      `expected INVALID_MASTER_TOC_YAML for ${invalidLine.trim()}`,
    )
  }
})

test('findRetiredOpenPulls operates in git-toc mode without guides-uat-last-success.json or 36-hour STALE_OBSERVATION', async () => {
  // Use a timestamp 10 days ahead to prove git-toc does not depend on guides-uat-last-success.json freshness.
  const nowMs = Date.parse('2026-12-25T15:00:00Z')
  const pubPath = 'generated/en/manifests/shared-pages/guides/_publication.json'
  const headRefRetired = `shared-update/${'b'.repeat(64)}`
  const headRefDeleted = `shared-update/${'d'.repeat(64)}`
  const headRefActive = `shared-update/${'e'.repeat(64)}`

  const masterFiles = {
    'toc/en/guides/index.yaml': 'sections:\n  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }\n',
    'toc/en/guides/get-started.yaml': [
      'pages:',
      '  - active-page',
      '  - { page: retire-ok, channel: retire-in-next }',
      '',
    ].join('\n'),
  }
  const devFiles = {
    [pubPath]: JSON.stringify({
      schema_version: 1,
      retired_pages: [{ page: 'deleted-page', record: 'tocen1234567890abcdef' }],
    }),
    'generated/en/manifests/shared-pages/guides/active-page.json': JSON.stringify({ schema_version: 1, page: 'active-page' }),
  }
  const openPrs = [
    pull(601, [file('shared-docs/guides/pages/retire-ok/lock.yaml')], headRefRetired),
    pull(602, [file('shared-docs/guides/pages/deleted-page/lock.yaml')], headRefDeleted),
    pull(603, [file('shared-docs/guides/pages/active-page/lock.yaml')], headRefActive),
  ]

  function makeGitTocReader({ includeStaleSnapshot = false } = {}) {
    const devMap = { ...devFiles }
    if (includeStaleSnapshot) {
      devMap['packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'] = JSON.stringify({
        schema_version: 1,
        generated_at: '2020-01-01T00:00:00Z',
        records: [],
      })
    }
    const masterTree = buildGitTreeMock(master, masterFiles)
    const devTree = buildGitTreeMock(dev, devMap)
    const allTrees = new Map([...masterTree.trees, ...devTree.trees])
    const allBlobs = new Map([...masterTree.blobs, ...devTree.blobs])
    return async (targetRepo, route) => {
      if (targetRepo === repo && route === '') return repository
      if (targetRepo === source && route === '') return { full_name: source, id: 267273319 }
      if (route === '/git/ref/heads/master') return { ref: 'refs/heads/master', object: { type: 'commit', sha: master } }
      if (route === '/git/ref/heads/dev') return { ref: 'refs/heads/dev', object: { type: 'commit', sha: dev } }
      if (route === `/git/commits/${master}`) return { sha: master, tree: { sha: masterTree.rootTreeSha } }
      if (route === `/git/commits/${dev}`) return { sha: dev, tree: { sha: devTree.rootTreeSha } }
      const treeMatch = /^\/git\/trees\/([0-9a-f]{40})$/.exec(route)
      if (treeMatch) return allTrees.get(treeMatch[1])
      const blobMatch = /^\/git\/blobs\/([0-9a-f]{40})$/.exec(route)
      if (blobMatch) return allBlobs.get(blobMatch[1])
      if (route.startsWith('/pulls?state=open')) return openPrs
      const prMatch = /^\/pulls\/(\d+)$/.exec(route)
      if (prMatch) return openPrs.find(p => p.number === Number(prMatch[1]))
      const filesMatch = /^\/pulls\/(\d+)\/files/.exec(route)
      if (filesMatch) return openPrs.find(p => p.number === Number(filesMatch[1])).files
      throw new Error(`Unexpected read: ${targetRepo} ${route}`)
    }
  }

  // 1. Auto-detect git-toc when dev snapshot is absent and master has toc/en/guides/index.yaml
  const autoFound = await findRetiredOpenPulls({ read: makeGitTocReader(), master, dev, nowMs, env: {} })
  assert.equal(autoFound.controlPlaneSource, 'git-toc')
  assert.equal(autoFound.hasRetiredPrs, true)
  const expectedRetireId = `toc${createHash('sha256').update('guides-record:en:retire-ok').digest('hex').slice(0, 24)}`
  assert.deepEqual(autoFound.pages.find(p => p.pageId === 'retire-ok')?.lifecycle, {
    state: 'retire',
    retireReason: 'retire-in-next',
    recordId: expectedRetireId,
    retainedSource: 'shared-page',
    reasons: [],
  })
  assert.deepEqual(autoFound.pages.find(p => p.pageId === 'deleted-page')?.lifecycle, {
    state: 'retire',
    retireReason: 'record-deleted',
    reasons: [],
  })
  assert.equal(autoFound.pages.find(p => p.pageId === 'active-page')?.lifecycle.state, 'active')

  const originalSection = masterFiles['toc/en/guides/get-started.yaml']
  masterFiles['toc/en/guides/get-started.yaml'] = originalSection
    .replace('  - active-page', '  - page: active-page\n    feature: launch')
    .replace('channel: retire-in-next', 'retired_by: launch')
  masterFiles['releases/features/launch.yaml'] = 'id: launch\nsummary: Launch\nstage: next\n'
  const bound = () => findRetiredOpenPulls({ read: makeGitTocReader(), master, dev, nowMs, env: {} })
  const pending = await bound()
  assert.equal(pending.pages.find(p => p.pageId === 'retire-ok')?.lifecycle.state, 'retire')
  assert.equal(pending.pages.find(p => p.pageId === 'active-page')?.lifecycle.channel, 'next')
  masterFiles['releases/features/launch.yaml'] = 'id: launch\nsummary: Launch\nstage: current\n'
  const live = await bound()
  assert.equal(live.pages.find(p => p.pageId === 'retire-ok')?.lifecycle.state, 'unknown')
  assert.equal(live.pages.find(p => p.pageId === 'active-page')?.lifecycle.channel, 'current')
  delete masterFiles['releases/features/launch.yaml']
  await assert.rejects(bound(), /FEATURE_UNKNOWN_ID/)
  masterFiles['toc/en/guides/get-started.yaml'] = originalSection

  // 2. Explicit GUIDES_TOC_SOURCE=git overrides even an old guides-uat-last-success.json without STALE_OBSERVATION
  const explicitGit = await findRetiredOpenPulls({
    read: makeGitTocReader({ includeStaleSnapshot: true }),
    master,
    dev,
    nowMs,
    env: { GUIDES_TOC_SOURCE: 'git' },
  })
  assert.equal(explicitGit.controlPlaneSource, 'git-toc')
  assert.equal(explicitGit.hasRetiredPrs, true)

  // 3. Unset GUIDES_TOC_SOURCE with snapshot present preserves feishu-snapshot default (and hits STALE_OBSERVATION on 2020 stamp)
  await assert.rejects(
    () => findRetiredOpenPulls({
      read: makeGitTocReader({ includeStaleSnapshot: true }),
      master,
      dev,
      nowMs,
      env: {},
    }),
    /STALE_OBSERVATION/,
  )

  // 4. Invalid GUIDES_TOC_SOURCE fails closed
  await assert.rejects(
    () => findRetiredOpenPulls({
      read: makeGitTocReader(),
      master,
      dev,
      nowMs,
      env: { GUIDES_TOC_SOURCE: 'invalid' },
    }),
    /INVALID_GUIDES_TOC_SOURCE/,
  )

  // 5. P0-5 + P1-4: Cumulative retired_shared_pages survives Round N+1 (when single-round retired_pages is absent),
  // frozen legacy active.json does NOT block record-deleted when receipt is absent, AND a hidden TOC page is NEVER
  // misclassified as record-deleted even if previously listed in retired_shared_pages!
  const headRefHidden = `shared-update/${'f'.repeat(64)}`
  const round2Master = {
    'toc/en/guides/index.yaml': 'sections:\n  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }\n',
    'toc/en/guides/get-started.yaml': [
      'pages:',
      '  - active-page',
      '  - { page: hidden-readded, status: hidden }',
      '',
    ].join('\n'),
  }
  const round2Dev = {
    // Round N+1 _publication.json: retired_pages is omitted, cumulative retired_shared_pages persists
    [pubPath]: JSON.stringify({
      schema_version: 1,
      retired_shared_pages: ['deleted-page', 'hidden-readded'],
    }),
    // Frozen legacy active.json still lists deleted-page, but receipt is gone
    'generated/en/manifests/shared-pages/guides/active.json': JSON.stringify({
      schema_version: 1,
      pages: [
        { page: 'active-page', record: 'recActive1', feishu_token: null, anchors: {}, activated_in: '100' },
        { page: 'deleted-page', record: 'recLegacyOld', feishu_token: null, anchors: {}, activated_in: '100' },
      ],
    }),
    'generated/en/manifests/shared-pages/guides/active-page.json': JSON.stringify({ schema_version: 1, page: 'active-page' }),
  }
  const round2Prs = [
    pull(602, [file('shared-docs/guides/pages/deleted-page/lock.yaml')], headRefDeleted),
    pull(604, [file('shared-docs/guides/pages/hidden-readded/lock.yaml')], headRefHidden),
  ]
  const mTree = buildGitTreeMock(master, round2Master)
  const dTree = buildGitTreeMock(dev, round2Dev)
  const allTrees2 = new Map([...mTree.trees, ...dTree.trees])
  const allBlobs2 = new Map([...mTree.blobs, ...dTree.blobs])
  const round2Reader = async (targetRepo, route) => {
    if (targetRepo === repo && route === '') return repository
    if (targetRepo === source && route === '') return { full_name: source, id: 267273319 }
    if (route === '/git/ref/heads/master') return { ref: 'refs/heads/master', object: { type: 'commit', sha: master } }
    if (route === '/git/ref/heads/dev') return { ref: 'refs/heads/dev', object: { type: 'commit', sha: dev } }
    if (route === `/git/commits/${master}`) return { sha: master, tree: { sha: mTree.rootTreeSha } }
    if (route === `/git/commits/${dev}`) return { sha: dev, tree: { sha: dTree.rootTreeSha } }
    const treeMatch = /^\/git\/trees\/([0-9a-f]{40})$/.exec(route)
    if (treeMatch) return allTrees2.get(treeMatch[1])
    const blobMatch = /^\/git\/blobs\/([0-9a-f]{40})$/.exec(route)
    if (blobMatch) return allBlobs2.get(blobMatch[1])
    if (route.startsWith('/pulls?state=open')) return round2Prs
    const prMatch = /^\/pulls\/(\d+)$/.exec(route)
    if (prMatch) return round2Prs.find(p => p.number === Number(prMatch[1]))
    const filesMatch = /^\/pulls\/(\d+)\/files/.exec(route)
    if (filesMatch) return round2Prs.find(p => p.number === Number(filesMatch[1])).files
    throw new Error(`Unexpected read: ${targetRepo} ${route}`)
  }
  const round2Found = await findRetiredOpenPulls({ read: round2Reader, master, dev, nowMs, env: { GUIDES_TOC_SOURCE: 'git' } })
  assert.deepEqual(round2Found.pages.find(p => p.pageId === 'deleted-page')?.lifecycle, {
    state: 'retire',
    retireReason: 'record-deleted',
    reasons: [],
  })
  assert.deepEqual(round2Found.pages.find(p => p.pageId === 'hidden-readded')?.lifecycle, {
    state: 'unknown',
    reasons: ['NO_RECORD_NOT_DELETION'],
  })
})

test('run 397 overlap sample blocks every eligible component including a late rename', async () => {
  const f = inventory()
  const groups = [['full-text-search'], ['decay-ranker-oveview'], ['text-match'], ['modify-collections'],
    ['decompounder-filter', 'stop-filter']]
  const lock = id => 'shared-docs/guides/pages/' + id + '/lock.yaml'
  const inspect = pageIds => inspectBatchWriterScope({...f, expected:{master,dev,source:head}, pageIds, changedPageIds:pageIds,
    target:'shared-update/' + 'b'.repeat(64), stage:stageRef})
  const overlap = pull(2776, groups.flat().map(id => file(lock(id))))
  for (const group of groups) {
    f.pulls = []
    assert.equal((await inspect(group)).status, 'clear')
    f.pulls = [overlap]
    assert.deepEqual((await inspect(group)).reasons, ['OPEN_UPDATE_PR_2776'])
  }
  f.pulls = [pull(2776,[{filename:'archive/old.md', previous_filename:lock('stop-filter'), status:'renamed'}])]
  assert.deepEqual((await inspect(groups.at(-1))).reasons, ['OPEN_UPDATE_PR_2776'])
})
