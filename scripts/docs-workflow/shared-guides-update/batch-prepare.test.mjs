import {formatPreparation} from './batch-decision.mjs'
import {createHash} from 'node:crypto'
import {execFileSync, spawnSync} from 'node:child_process'
import {existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, unlinkSync,
  symlinkSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {PassThrough} from 'node:stream'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import test from 'node:test'
import {authenticateBatchShardInventory, batchDecisionSummary, collectorEnvironment, extractShardZipToTar, formatBatchDecision, forwardBatchProgressStream, parseShardPlan, prepareContext, preparePaths, readBatchMeasurements, settleBatchPrepare} from './batch-prepare.mjs'

const master = '1'.repeat(40)
const producer = '2'.repeat(40)
const run = 43700000000
const ctx = {master, run}
const script = fileURLToPath(new URL('./batch-prepare.mjs', import.meta.url))
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const ref = raw => ({path: 'blobs/' + hash(raw), sha256: hash(raw), bytes: raw.length})
const batchOrigin = {kind: 'observed', purpose: 'isolated-candidate'}
const validEnv = {GITHUB_ACTIONS: 'true', GITHUB_SERVER_URL: 'https://github.com', GITHUB_API_URL: 'https://api.github.com',
  GITHUB_REPOSITORY: 'zilliztech/zdoc', GITHUB_REPOSITORY_ID: '660446555', GITHUB_REF: 'refs/heads/master',
  GITHUB_REF_PROTECTED: 'true', GITHUB_SHA: master, GITHUB_WORKFLOW_SHA: master,
  GITHUB_WORKFLOW_REF: 'zilliztech/zdoc/.github/workflows/shared-guides-update.yml@refs/heads/master',
  GITHUB_JOB: 'prepare_batch', GITHUB_RUN_ID: String(run), GITHUB_RUN_ATTEMPT: '1', GITHUB_EVENT_NAME: 'schedule'}

function stage(t) {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'wp12-prepare-test-'))
  t.after(() => rmSync(root, {recursive: true, force: true}))
  const workspace = join(root, 'workspace'), temp = join(root, 'runner')
  const batchRoot = join(temp, `shared-guides-batch-prepare-${run}-1`)
  mkdirSync(workspace, {mode: 0o700})
  mkdirSync(temp, {mode: 0o700})
  mkdirSync(batchRoot, {mode: 0o700})
  mkdirSync(join(batchRoot, 'source.git'), {mode: 0o700})
  return {workspace, temp, batchRoot, env: {...validEnv, GITHUB_WORKSPACE: workspace, RUNNER_TEMP: temp}}
}

function fixture(t, {change = true, batchPages} = {}) {
  const s = stage(t), paths = preparePaths(s.env, ctx, s.workspace, s.workspace)
  mkdirSync(join(paths.evidence, 'blobs'), {recursive: true, mode: 0o700})
  const retain = value => {
    const raw = Buffer.from(JSON.stringify(value))
    const reference = ref(raw)
    writeFileSync(join(paths.evidence, reference.path), raw, {mode: 0o600})
    return {reference, raw}
  }
  const base = {origin: batchOrigin, session: '3'.repeat(64), pins: {
    master, trustedTools: master, dev: '4'.repeat(40), source: '5'.repeat(40), toolsetSha256: '6'.repeat(64)}}
  const documents = []
  const document = raw => {
    const reference = ref(raw)
    documents.push({ref: reference, base64: raw.toString('base64')})
    return reference
  }
  const doc = value => document(Buffer.from(value))
  const object = (type, value) => {
    const raw = Buffer.from(value), oid = createHash('sha1').update(`${type} ${raw.length}\0`).update(raw).digest('hex')
    return {oid, type, base64: raw.toString('base64')}
  }
  const commit = object('commit', 'commit bytes'), tree = object('tree', 'tree bytes')
  const reportRef = ref(Buffer.from('qualified report')), qualifierRef = doc('qualification'), disposition = change ? 'advance' : 'noop'
  const pages = batchPages?.map(pageId => ({pageId, disposition, reportRef})) ??
    [{pageId: 'example-a', disposition, reportRef}, {pageId: 'example-b', disposition: 'noop', reportRef}]
  const closureRaw = Buffer.from(JSON.stringify({base,memberIds:pages.map(page => page.pageId),seedKeys:['pr:3848']}))
  const closureRef = document(closureRaw)
  const groupSha256 = hash(Buffer.concat([Buffer.from('zdoc/guides-batch/closure/v1\n'), closureRaw]))
  const index = {kind: 'guides-batch-collection-index-v1', base, run: {id: run - 100, attempt: 1, head: producer},
    groupSha256, closureRef, qualifierRef, pages, writeEligible: false, operations: []}
  const {reference: indexRef, raw: indexRaw} = retain(index)
  document(indexRaw)
  const indexDigest = hash(Buffer.concat([Buffer.from('zdoc/guides-batch/index/v1\n'), indexRaw]))
  const bindingRaw = Buffer.from(JSON.stringify({kind: 'guides-batch-candidate-binding-v1', index: {ref: indexRef, digest: indexDigest},
    closure: {ref: closureRef,digest: groupSha256}, qualification: {ref: qualifierRef},
    pages: index.pages.map(page => ({pageId: page.pageId, disposition: page.disposition,
      qualifiedReportRef: page.reportRef}))}))
  const localCandidate = {status: change ? 'candidate' : 'no-change', observation: 'observed',
    candidate: commit.oid, bindingDigest: hash(Buffer.concat([Buffer.from('zdoc/guides-batch/candidate-binding/v1\n'), bindingRaw])),
    binding: document(bindingRaw),
    plan: doc('plan'), proof: doc('proof')}
  const frame = {manifest: {kind: 'guides-batch-compact-handoff-v2', base, groupSha256: index.groupSha256,
    collection: {origin: batchOrigin, controlDigest: 'a'.repeat(64), indexRef, indexDigest},
    fetch: {run: index.run}, candidate: localCandidate.candidate, candidateTree: tree.oid,
    toolset: {sha256: base.pins.toolsetSha256}, binding: {digest: localCandidate.bindingDigest, ref: localCandidate.binding},
    plan: localCandidate.plan, proof: localCandidate.proof, patch: doc('patch'), qualification: {ref: qualifierRef}, members: index.pages.map(page => {
      const report = doc('collected report for ' + page.pageId)
      const context = doc(JSON.stringify({subject: {kind: 'guides-page', pageId: page.pageId}, reportBlob: report}))
      return {pageId: page.pageId, disposition: page.disposition, report, context}
    })},
    documents, objects: [commit, tree]}
  const result = {...held('collected', []), index: indexRef, localCandidate}
  if (batchPages) {
    for (const pageId of batchPages) {
      doc('history for ' + pageId)
      frame.objects.push(object('blob','lock for ' + pageId),object('tree','tree for ' + pageId))
    }
    // Four shared changed directories include the root tree already in the frame.
    frame.objects.push(...['shared-docs','guides','pages'].map(path => object('tree',path)))
  }
  return {paths, frame, retain, result}
}

function held(status = 'held', reasons = ['STALE_MASTER']) {
  return {kind: 'guides-batch-collection-v1', observation: 'observed', status, reasons, index: null, writeEligible: false, operations: []}
}

test('binds the initial scheduled or dispatched production prepare job', () => {
  assert.deepEqual(prepareContext(validEnv), ctx)
  assert.deepEqual(prepareContext({...validEnv, GITHUB_EVENT_NAME: 'workflow_dispatch'}), ctx)
  for (const [key, value] of Object.entries({GITHUB_REPOSITORY_ID: '42', GITHUB_REPOSITORY: 'liyun95/zdoc',
    GITHUB_JOB: 'prepare', GITHUB_RUN_ATTEMPT: '2', GITHUB_RUN_ID: '0' + run, GITHUB_EVENT_NAME: 'pull_request_target',
    GITHUB_REF: 'refs/heads/feature', GITHUB_REF_PROTECTED: 'false', GITHUB_WORKFLOW_SHA: producer,
    GITHUB_WORKFLOW_REF: 'zilliztech/zdoc/.github/workflows/other.yml@refs/heads/master'})) {
    assert.throws(() => prepareContext({...validEnv, [key]: value}), /BATCH_PREPARE_CONTEXT/, key)
  }
  const badCommand = spawnSync(process.execPath, [script, '--replay'], {env: validEnv, encoding: 'utf8'})
  assert.equal(badCommand.status, 1)
  assert.equal(badCommand.stdout, '')
  assert.match(badCommand.stderr, /BATCH_PREPARE_ARGUMENTS/)
})

test('requires distinct physical workspace and runner temp and a fresh private staging root', t => {
  const {env, workspace, temp, batchRoot} = stage(t)
  assert.deepEqual(preparePaths(env, ctx, workspace, workspace), {workspace, root: batchRoot, source: join(batchRoot, 'source.git'),
    evidence: join(batchRoot, 'evidence'), upload: join(batchRoot, 'upload')})
  assert.throws(() => preparePaths(env, ctx, workspace, temp), /BATCH_PREPARE_WORKSPACE/)
  const tempAlias = join(temp, 'temp-link')
  symlinkSync(temp, tempAlias)
  assert.throws(() => preparePaths({...env, RUNNER_TEMP: tempAlias}, ctx, workspace, workspace), /BATCH_PREPARE_TEMP/)
  symlinkSync(workspace, join(batchRoot, 'upload'))
  assert.throws(() => preparePaths(env, ctx, workspace, workspace), /BATCH_PREPARE_STAGE/)
})

test('drops unrelated credentials and executable configuration from the collector environment', () => {
  const child = collectorEnvironment({...validEnv, GH_TOKEN: 'test-read-only-token', GITHUB_TOKEN: 'ignore',
    NODE_OPTIONS: '--require anything', JITI_CACHE: 'true', HTTPS_PROXY: 'ignore', PYTHONPATH: 'ignore', GIT_CONFIG_COUNT: '1'})
  assert.equal(child.GH_TOKEN, 'test-read-only-token')
  assert.equal(child.JITI_CACHE, 'false')
  assert.equal(child.GITHUB_SHA, master)
  for (const key of ['GITHUB_TOKEN', 'NODE_OPTIONS', 'HTTPS_PROXY', 'PYTHONPATH', 'GIT_CONFIG_COUNT']) {
    assert.equal(Object.hasOwn(child, key), false)
  }
  assert.throws(() => collectorEnvironment({...validEnv, GH_TOKEN: 'bad\nvalue'}), /BATCH_PREPARE_TOKEN/)
  assert.equal(Object.hasOwn(child, 'GUIDES_TOC_SOURCE'), false)
  assert.equal(collectorEnvironment({...validEnv, GH_TOKEN: 'tok', GUIDES_TOC_SOURCE: 'git'}).GUIDES_TOC_SOURCE, 'git')
  assert.equal(collectorEnvironment({...validEnv, GH_TOKEN: 'tok', GUIDES_TOC_SOURCE: 'feishu'}).GUIDES_TOC_SOURCE, 'feishu')
  assert.throws(() => collectorEnvironment({...validEnv, GH_TOKEN: 'tok', GUIDES_TOC_SOURCE: 'invalid'}), /BATCH_PREPARE_CONTEXT/)
})

test('retains only the positively bound handoff and exposes only counts', t => {
  const {paths, result, frame, retain} = fixture(t)
  const {reference, raw} = retain(frame)
  const settled = settleBatchPrepare({...result, handoff: reference}, paths, ctx)
  assert.deepEqual(settled, {status: 'prepared', pageCount: 2, changeCount: 1,
    handoffPath: join(paths.upload, 'handoff.json'), handoffSha256: reference.sha256})
  assert.deepEqual(readdirSync(paths.upload), ['handoff.json'])
  assert.deepEqual(readFileSync(settled.handoffPath), raw)
})

test('a 12-page candidate fits the same bounded transport with its full inventory', t => {
  const batchPages = Array.from({length:12},(_,i) => 'page-' + String(i).padStart(2,'0'))
  const {paths,result,frame,retain} = fixture(t,{batchPages})
  assert.equal(1 + frame.documents.length + frame.objects.length,73)
  const tooMany = structuredClone(frame)
  tooMany.objects.push({oid:'1'.repeat(40),type:'tree',base64:'eA=='})
  assert.throws(() => settleBatchPrepare({...result,handoff:retain(tooMany).reference},paths,ctx), /BATCH_PREPARE_HANDOFF/)
  const {reference} = retain(frame)
  assert.equal(settleBatchPrepare({...result,handoff:reference},paths,ctx).pageCount,12)
})

test('keeps holds, no group, and a no-op out of the upload directory', t => {
  const {paths, result} = fixture(t, {change: false})
  assert.deepEqual(settleBatchPrepare(held(), paths, ctx), {status: 'held', reasons: ['STALE_MASTER']})
  assert.deepEqual(settleBatchPrepare(held('no-group', []), paths, ctx), {status: 'no-group', reasons: []})
  assert.deepEqual(settleBatchPrepare(result, paths, ctx), {status: 'unchanged', pageCount: 2, changeCount: 0})
  assert.throws(() => settleBatchPrepare({...held(), localCandidate: result.localCandidate}, paths, ctx), /BATCH_PREPARE_RESULT/)
  assert.throws(() => settleBatchPrepare(held('held', ['credential=raw']), paths, ctx), /BATCH_PREPARE_RESULT/)
  assert.equal(existsSync(paths.upload), false)
})

test('reports a held batch separately from a verified no-op and never announces a PR before writing', () => {
  const decision = formatBatchDecision({status: 'held', reasons: ['GIT_RECEIPT_BYTE_LIMIT', 'GIT_RECEIPT_BYTE_LIMIT'], stderr: 'private'})
  assert.equal(decision, 'Batch held. No PR was prepared. GIT_RECEIPT_BYTE_LIMIT')
  assert.match(formatBatchDecision({status: 'unchanged', pageCount: 134}), /134 checked pages are up to date/)
  assert.match(formatBatchDecision({status: 'no-group'}), /No group qualified/)
  assert.match(formatBatchDecision({status: 'prepared', pageCount: 134, changeCount: 3}), /3 changes across 134.*writer job/)
})

test('projects only bounded page measurements and material progress from the owned journal', t => {
  const {paths} = fixture(t)
  const path = join(paths.evidence, 'measurement.json')
  assert.equal(readBatchMeasurements(paths), undefined)
  const page = {pageId: 'example-a', elapsedMs: 800, responseBytes: 128 * 1024 ** 2, materialBytes: 500}
  const failure = {phase: 'worker', pageId: 'example-b', completedPages: 1, phaseElapsedMs: 100}
  const measurement = {kind: 'guides-batch-measurement-v1', observation: 'observed', elapsedMs: 1000,
    pages: [{...page, path: '/private/evidence'}], materialFailure: {...failure, stderr: 'do not expose'}}
  const save = value => writeFileSync(path, JSON.stringify(value), {mode: 0o600})
  save(measurement)
  assert.deepEqual(readBatchMeasurements(paths), {elapsedMs: 1000, pages: [page], materialFailure: failure})
  save({...measurement, pages: [{...page, responseBytes: page.responseBytes + 1}]})
  assert.throws(() => readBatchMeasurements(paths), /BATCH_PREPARE_MEASUREMENT/)
  save({...measurement, materialFailure: {...failure, pageId: page.pageId}})
  assert.throws(() => readBatchMeasurements(paths), /BATCH_PREPARE_MEASUREMENT/)
  unlinkSync(path)
  symlinkSync(join(paths.evidence, 'blobs'), path)
  assert.throws(() => readBatchMeasurements(paths), /BATCH_PREPARE_MEASUREMENT/)
})

test('retains last page progress on a deadline without treating it as a terminal measurement or handoff', t => {
  const {paths} = fixture(t)
  const decision = settleBatchPrepare(held('held', ['BATCH_OPERATION_DEADLINE']), paths, ctx)
  const page = {pageId: 'example-a', elapsedMs: 470, responseBytes: 1024, materialBytes: 512, authenticationMs: 300}
  const lastProgress = {phase: 'worker', pageId: 'example-b', elapsedMs: 650, totalPages: 3, pages: [page]}
  const save = overrides => writeFileSync(join(paths.evidence, 'progress.json'), JSON.stringify({
    kind: 'guides-batch-progress-v1', observation: 'observed', ...lastProgress, secret: 'omit', ...overrides,
  }), {mode: 0o600})
  save({})
  assert.deepEqual(batchDecisionSummary(decision, paths), {...decision, lastProgress})
  for (const update of [{phase: 'launch-authentication'}, {phase: 'render-worker', authenticationMs: 180}]) {
    save(update)
    assert.deepEqual(batchDecisionSummary(decision, paths), {...decision, lastProgress: {...lastProgress, ...update}})
  }
  assert.deepEqual(batchDecisionSummary({status: 'unchanged'}, paths), {status: 'unchanged'})
  for (const bad of [{observation: 'replay'}, {totalPages: 1}, {pageId: page.pageId}, {phase: 'arbitrary'},
    {phase: 'render-worker'}, {phase: 'launch-authentication', authenticationMs: 1}, {pages: [{...page, authenticationMs: 471}]}]) {
    save(bad)
    assert.deepEqual(batchDecisionSummary(decision, paths), {...decision, measurementStatus: 'unavailable'})
  }
  assert.equal(existsSync(paths.upload), false)
})

test('retains a held decision when its optional measurement cannot be read', t => {
  const {paths} = fixture(t)
  const decision = settleBatchPrepare(held(), paths, ctx)
  assert.deepEqual(batchDecisionSummary(decision, paths), {status: 'held', reasons: ['STALE_MASTER']})
  writeFileSync(join(paths.evidence, 'measurement.json'), 'invalid measurement', {mode: 0o600})
  assert.deepEqual(batchDecisionSummary(decision, paths),
    {status: 'held', reasons: ['STALE_MASTER'], measurementStatus: 'unavailable'})
  assert.equal(existsSync(paths.upload), false)
})

test('rejects replay, mismatched measured data, CAS aliases, and tampering before upload', t => {
  const {paths, result, frame, retain} = fixture(t)
  const {reference, raw} = retain(frame)
  const ready = {...result, handoff: reference}
  const fail = (mutated, reason, context = ctx) => assert.throws(() => settleBatchPrepare(mutated, paths, context), reason)
  fail({...ready, observation: 'replay'}, /BATCH_PREPARE_RESULT/)
  fail(ready, /BATCH_PREPARE_INDEX/, {...ctx, master: producer})
  fail({...ready, handoff: {...reference, path: 'blobs/../../escape'}}, /BATCH_PREPARE_REFERENCE/)
  fail({...ready, handoff: {...reference, bytes: reference.bytes + 1}}, /BATCH_PREPARE_BLOB_IDENTITY/)
  fail({...ready, handoff: {...reference, bytes: 32 * 1024 ** 2 + 1}}, /BATCH_PREPARE_REFERENCE/)
  const substitutions = [
    [value => { value.manifest.collection.origin = {kind: 'replay'} }, /BATCH_PREPARE_HANDOFF/],
    [value => { value.manifest.collection.indexDigest = 'c'.repeat(64) }, /BATCH_PREPARE_HANDOFF/],
    [value => { value.manifest.fetch.run.head = master }, /BATCH_PREPARE_HANDOFF/],
    [value => { value.manifest.candidate = producer }, /BATCH_PREPARE_HANDOFF/],
    [value => { value.manifest.members[0].pageId = 'unrelated' }, /BATCH_PREPARE_HANDOFF_MEMBER/],
    [value => { value.manifest.members[0].report = value.manifest.members[1].report }, /BATCH_PREPARE_HANDOFF_MEMBER/],
    [value => { value.documents.splice(1, 1) }, /BATCH_PREPARE_HANDOFF_MEMBER/],
    [value => { value.documents[0].base64 = 'YXNk' }, /BATCH_PREPARE_HANDOFF_MEMBER/],
    [value => { value.objects[0].base64 = 'YXNk' }, /BATCH_PREPARE_HANDOFF_OBJECT/],
  ]
  for (const [mutate, reason] of substitutions) {
    const altered = structuredClone(frame)
    mutate(altered)
    fail({...ready, handoff: retain(altered).reference}, reason)
  }
  const path = join(paths.evidence, reference.path)
  raw[0] = 32
  writeFileSync(path, raw)
  fail(ready, /BATCH_PREPARE_BLOB_BINDING/)
  rmSync(path)
  symlinkSync(join(paths.evidence, result.index.path), path)
  fail(ready, /ELOOP/)
  assert.equal(existsSync(paths.upload), false)
})

test('forwards only bounded sanitized batch-progress lines from collector stderr', async () => {
  const stream = new PassThrough()
  const lines = []
  forwardBatchProgressStream(stream, line => lines.push(line))
  const done = once(stream, 'end')
  stream.write('[batch-progress] phase=discovery elapsed=1.2s done=0 total=95\n')
  stream.write('Error: /Users/secret/token=ghp_12345\n')
  stream.write('[batch-progress] leaked /path/with/slash\n')
  stream.write('[batch-progress] ghp_1234567890abcdef\n')
  stream.write('[batch-progress] ' + 'a'.repeat(300) + '\n')
  stream.write('[batch-progress] page=1 total=95 ')
  stream.write('id=manage-collections elapsed=42.5s wall=0.7m\r\n')
  stream.write('[batch-progress] shard=2 of=5 page=4 total=19 id=single-vector-search elapsed=12.3s wall=1.4m\n')
  stream.write('[batch-progress] shard=5 of=5 done=95 total=95 wall=0.4m\n')
  stream.write('[batch-progress] shard=1 of=5 toolset-mismatch sections=runtime,deps\n')
  stream.write('[batch-progress] shard=1 of=5 toolset-mismatch sections=bad/path\n')
  stream.write('[batch-progress] ' + 'a'.repeat(5000) + '\n')
  stream.end('[batch-progress] phase=closure elapsed=600.0s done=95 total=95')
  await done
  assert.deepEqual(lines, [
    '[batch-progress] phase=discovery elapsed=1.2s done=0 total=95\n',
    '[batch-progress] page=1 total=95 id=manage-collections elapsed=42.5s wall=0.7m\n',
    '[batch-progress] shard=2 of=5 page=4 total=19 id=single-vector-search elapsed=12.3s wall=1.4m\n',
    '[batch-progress] shard=5 of=5 done=95 total=95 wall=0.4m\n',
    '[batch-progress] shard=1 of=5 toolset-mismatch sections=runtime,deps\n',
    '[batch-progress] phase=closure elapsed=600.0s done=95 total=95\n',
  ])

  const faulty = new PassThrough()
  forwardBatchProgressStream(faulty, () => { throw new Error('EPIPE') })
  faulty.write('[batch-progress] phase=capture elapsed=0.1s done=0 total=pending\n')
  faulty.emit('error', new Error('stream broken'))
  faulty.end()
})

test('parses sharded batch plan and forwards shard pins only when configured', () => {
  assert.equal(parseShardPlan(validEnv), null)
  const shardEnv = {
    ...validEnv, GH_TOKEN: 'read-token',
    BATCH_SHARD_COUNT: '5', BATCH_SESSION: 'a'.repeat(64),
    BATCH_DEV_SHA: '4'.repeat(40), BATCH_SOURCE_SHA: '5'.repeat(40),
  }
  assert.deepEqual(parseShardPlan(shardEnv), {
    shardCount: 5, session: 'a'.repeat(64), devSha: '4'.repeat(40), sourceSha: '5'.repeat(40),
  })
  const child = collectorEnvironment(shardEnv)
  assert.equal(child.BATCH_SHARD_COUNT, '5')
  assert.equal(child.BATCH_SESSION, 'a'.repeat(64))
  assert.equal(child.BATCH_DEV_SHA, '4'.repeat(40))
  assert.equal(child.BATCH_SOURCE_SHA, '5'.repeat(40))
  assert.throws(() => parseShardPlan({...validEnv, BATCH_SHARD_COUNT: '5'}), /BATCH_PREPARE_SHARD_PLAN/)
  assert.throws(() => parseShardPlan({...shardEnv, BATCH_SHARD_COUNT: '0'}), /BATCH_PREPARE_SHARD_PLAN/)
  assert.throws(() => parseShardPlan({...shardEnv, BATCH_SESSION: 'bad'}), /BATCH_PREPARE_SHARD_PLAN/)
})

test('authenticates exact shard jobs and artifact upload windows before download', () => {
  const mkShard = (i, overrides = {}) => ({
    job: {
      name: `prepare_batch_shard (${i})`, run_id: run, run_attempt: 1, head_sha: master,
      status: 'completed', conclusion: 'success',
      started_at: '2026-12-05T10:00:00Z', completed_at: '2026-12-05T10:20:10Z',
      steps: [{name: 'Upload batch shard artifact', status: 'completed', conclusion: 'success',
        started_at: '2026-12-05T10:20:00Z', completed_at: '2026-12-05T10:20:05Z'}],
      ...overrides.job,
    },
    artifact: {
      id: 9000 + i, name: `shared-guides-batch-shard-${run}-1-${i}`, expired: false,
      size_in_bytes: 1024 + i, digest: 'sha256:' + String(i).repeat(64),
      created_at: '2026-12-05T10:20:07Z', // +2s clock skew boundary allowed inside jobEnd
      workflow_run: {id: run, head_sha: master, head_branch: 'master', repository_id: 660446555, head_repository_id: 660446555},
      ...overrides.artifact,
    },
  })
  const rows = [0, 1, 2, 3, 4].map(i => mkShard(i))
  const jobList = {total_count: 5, jobs: rows.map(r => r.job)}
  const artifactList = {total_count: 5, artifacts: rows.map(r => r.artifact)}
  const authenticated = authenticateBatchShardInventory(jobList, artifactList, ctx, 5)
  assert.equal(authenticated.length, 5)
  assert.equal(authenticated[0].id, 9000)

  // Reject >2s skew past uploadEnd
  const late = structuredClone(artifactList)
  late.artifacts[2].created_at = '2026-12-05T10:20:08Z'
  assert.throws(() => authenticateBatchShardInventory(jobList, late, ctx, 5), /BATCH_PREPARE_SHARD_ARTIFACT/)

  // Reject missing shard
  const missing = {total_count: 4, jobs: jobList.jobs.slice(0, 4)}
  assert.throws(() => authenticateBatchShardInventory(missing, artifactList, ctx, 5), /BATCH_PREPARE_SHARD_JOB/)

  // Reject wrong head_sha on artifact workflow_run
  const wrongHead = structuredClone(artifactList)
  wrongHead.artifacts[1].workflow_run.head_sha = producer
  assert.throws(() => authenticateBatchShardInventory(jobList, wrongHead, ctx, 5), /BATCH_PREPARE_SHARD_ARTIFACT/)

  // Reject truncated inventory (>= 100)
  assert.throws(() => authenticateBatchShardInventory({...jobList, total_count: 100}, artifactList, ctx, 5), /BATCH_PREPARE_SHARD_INVENTORY/)

  // Reject duplicate artifact ID across shards
  const dupId = structuredClone(artifactList)
  dupId.artifacts[1].id = dupId.artifacts[0].id
  assert.throws(() => authenticateBatchShardInventory(jobList, dupId, ctx, 5), /BATCH_PREPARE_SHARD_ARTIFACT/)
})

test('accepts shard-import non-page progress and enforces shard plan pins in settleBatchPrepare', t => {
  const {paths, result, frame, retain} = fixture(t)
  const decision = settleBatchPrepare(held('held', ['BATCH_OPERATION_DEADLINE']), paths, ctx)
  const lastProgress = {phase: 'shard-import', pageId: null, elapsedMs: 320, totalPages: 2, pages: []}
  writeFileSync(join(paths.evidence, 'progress.json'), JSON.stringify({
    kind: 'guides-batch-progress-v1', observation: 'observed', ...lastProgress,
  }), {mode: 0o600})
  assert.deepEqual(batchDecisionSummary(decision, paths), {...decision, lastProgress})

  const {reference} = retain(frame)
  const goodPlan = {shardCount: 5, session: '3'.repeat(64), devSha: '4'.repeat(40), sourceSha: '5'.repeat(40)}
  assert.throws(() => settleBatchPrepare({...result, handoff: reference}, paths, ctx, {...goodPlan, session: '9'.repeat(64)}), /BATCH_PREPARE_INDEX/)
  assert.throws(() => settleBatchPrepare({...result, handoff: reference}, paths, ctx, {...goodPlan, devSha: '9'.repeat(40)}), /BATCH_PREPARE_INDEX/)
  assert.equal(settleBatchPrepare({...result, handoff: reference}, paths, ctx, goodPlan).status, 'prepared')
})

test('extracts strictly one regular shard.tar from a shard zip and rejects malformed zips', t => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'wp12-zip-test-'))
  t.after(() => rmSync(root, {recursive: true, force: true}))
  const okZip = join(root, 'ok.zip'), okTar = join(root, 'ok.tar')
  execFileSync('/usr/bin/python3', ['-B', '-c',
    'import sys, zipfile\nwith zipfile.ZipFile(sys.argv[1], "w") as z:\n z.writestr("shard.tar", b"tar-bytes")',
    okZip])
  extractShardZipToTar(okZip, okTar)
  assert.equal(readFileSync(okTar, 'utf8'), 'tar-bytes')

  const extraZip = join(root, 'extra.zip')
  execFileSync('/usr/bin/python3', ['-B', '-c',
    'import sys, zipfile\nwith zipfile.ZipFile(sys.argv[1], "w") as z:\n z.writestr("shard.tar", b"a")\n z.writestr("evil.txt", b"b")',
    extraZip])
  assert.throws(() => extractShardZipToTar(extraZip, join(root, 'extra.tar')), /BATCH_PREPARE_SHARD_ZIP/)

  const symZip = join(root, 'sym.zip')
  execFileSync('/usr/bin/python3', ['-B', '-c',
    'import sys, zipfile\nwith zipfile.ZipFile(sys.argv[1], "w") as z:\n zi = zipfile.ZipInfo("shard.tar")\n zi.external_attr = (0o120777 << 16)\n z.writestr(zi, b"/etc/passwd")',
    symZip])
  assert.throws(() => extractShardZipToTar(symZip, join(root, 'sym.tar')), /BATCH_PREPARE_SHARD_ZIP/)
})

function decisionFixture(t) {
  const {paths} = fixture(t)
  const save = data => writeFileSync(join(paths.evidence, 'decision.json'), JSON.stringify(data), {mode: 0o600})
  const plan = {session: '3'.repeat(64), devSha: '4'.repeat(40), sourceSha: '5'.repeat(40)}
  const raw = {kind: 'guides-batch-decision-v1',
    base: {origin: batchOrigin, session: plan.session, pins: {master, dev: plan.devSha, source: plan.sourceSha}},
    checkedPages: 134, globalReasons: ['CONFIG_SOURCE_NOT_FOUND'],
    groups: ['advance', 'held', 'noop'].map((disposition, i) => ({selected: false, seeds: ['pr:3939'], dependencies: [],
      pages: [{pageId: 'page-' + i, disposition, reasons: i === 1 ? ['PRODUCT_NAME_FOUND', 'MANUAL_RENDER_UNAVAILABLE'] : []}]})),
    locations: [{pageId: 'missing-page', version: 'history', commit: producer, scope: 'batch', code: 'CONFIG_SOURCE_NOT_FOUND',
      file: 'site/en/index.md', manual: 'guides-byoc', line: 14, evidence: '7'.repeat(64), message: '::error::private'}],
    paths: [{pageIds: ['page-1'], seeds: ['pr:3939'], paths: ['site/en/demo.md'], commits: [master], reasons: ['PR_CHANGED_PATH_UNVERIFIED']}]}
  return {paths, raw, plan, save}
}

test('preserves the settled hold and reports the actual global veto separately from local failures', t => {
  const {paths, raw, plan, save} = decisionFixture(t)
  const decision = {status: 'held', reasons: ['CONFIG_SOURCE_NOT_FOUND', 'PRODUCT_NAME_FOUND']}
  save(raw)
  const report = batchDecisionSummary(decision, paths, ctx, plan)
  assert.deepEqual(report.reasons, decision.reasons)
  assert.deepEqual(report.diagnostics.counts, {ready: 1, held: 1, unchanged: 1})
  assert.equal(report.diagnostics.selected, null)
  assert.deepEqual(report.diagnostics.globalReasons, ['CONFIG_SOURCE_NOT_FOUND'])
  assert.equal(report.diagnostics.findings[0].line, 14)
  assert.doesNotMatch(JSON.stringify(report), /private/)
  const text = formatPreparation(report, false)
  assert.match(text, /134 .* 3 .* 1 .* 1 .* 1/)
  assert.match(text, /Some groups passed locally. No group was selected/)
  assert.match(text, /missing-page.*history.*guides-byoc.*CONFIG_SOURCE_NOT_FOUND/)
  assert.match(text, /page-1.*milvus-docs\/pull\/3939/)
  assert.ok(text.includes('milvus-docs/commit/' + producer))
  assert.doesNotMatch(text, /index.md/)
  assert.doesNotMatch(text, /MANUAL_RENDER_UNAVAILABLE|::error::/)
  assert.equal(existsSync(paths.upload), false)
})

test('shows the selected group independently from the read-only or scheduled writer intent', t => {
  const {paths, raw, plan, save} = decisionFixture(t)
  raw.globalReasons = []
  raw.groups[0].selected = true
  save(raw)
  const report = batchDecisionSummary({status: 'prepared', pageCount: 1, changeCount: 1}, paths, ctx, plan)
  assert.equal(report.diagnostics.selected.id, report.diagnostics.groups[0].id)
  assert.match(formatPreparation(report, true), /Read-only run. No Draft was requested/)
  assert.match(formatPreparation(report, false), /Check the writer job/)
  assert.match(formatPreparation(report, true), /page-0.*advance/)
  assert.doesNotMatch(formatPreparation(report, true), /Created|writer job/)
  const lateHold = batchDecisionSummary({status: 'held', reasons: ['FETCH_UNAVAILABLE']}, paths, ctx, plan)
  assert.match(formatPreparation(lateHold, false), /FETCH_UNAVAILABLE[\s\S]*Selected at closure/)
})

test('missing, oversized, stale or malformed details cannot overwrite the settled result or leak into Markdown', t => {
  const {paths, raw, plan, save} = decisionFixture(t)
  const decision = {status: 'held', reasons: ['CONFIG_SOURCE_NOT_FOUND']}
  const unavailable = () => {
    const report = batchDecisionSummary(decision, paths, ctx, plan)
    assert.deepEqual(report, {...decision, diagnosticsStatus: 'unavailable'})
    assert.match(formatPreparation(report, false), /Group breakdown unavailable/)
  }
  unavailable()
  for (const bad of ['x'.repeat(1024 ** 2), {...raw, base: {...raw.base, session: '0'.repeat(64)}},
    {...raw, groups: [...raw.groups, raw.groups[0]]}, {...raw, locations: [{...raw.locations[0], pageId: 'bad\n::error::'}]},
    {...raw, globalReasons: ['X|[click](https://evil.invalid)']}]) {
    save(bad)
    unavailable()
  }
  raw.locations[0].file = '/private/folder'
  raw.paths[0].paths = ['site/en/../../secret']
  save(raw)
  const report = batchDecisionSummary(decision, paths, ctx, plan)
  assert.ok(report.diagnostics)
  assert.doesNotMatch(JSON.stringify(report), /private|secret/)
  unlinkSync(join(paths.evidence, 'decision.json'))
  symlinkSync(join(paths.evidence, 'blobs'), join(paths.evidence, 'decision.json'))
  unavailable()
})

test('bounds the displayed issues and keeps the complete roster in the artifact', t => {
  const {paths, raw, plan, save} = decisionFixture(t)
  raw.groups = []
  raw.paths = []
  raw.locations = Array.from({length: 25}, (_, i) => ({...raw.locations[0], pageId: 'page-' + i}))
  save(raw)
  const report = batchDecisionSummary({status: 'held', reasons: raw.globalReasons}, paths, ctx, plan)
  assert.equal(report.diagnostics.findings.length, 25)
  assert.match(formatPreparation(report, false), /13 more page\/reason pairs/)
  assert.doesNotMatch(formatPreparation(report, false), /page-12/)
})

test('history warnings and unresolved group paths stay separate from a verified selection', t => {
  const {paths, raw, plan, save} = decisionFixture(t)
  const decision = {status: 'prepared', pageCount: 1, changeCount: 1}
  raw.globalReasons = []
  raw.groups[0].selected = true
  raw.paths[0].scope = 'group'
  raw.warnings = [{pageId:'page-1',code:'ADAPT_MDX_INVALID',evidence:'a'.repeat(64),commits:[master,producer]}]
  save(raw)
  const report = batchDecisionSummary(decision, paths, ctx, plan)
  assert.equal(report.diagnostics.warnings.length, 1)
  assert.equal(report.diagnostics.pathFindings[0].scope, 'group')
  assert.match(formatPreparation(report, false), /2 historical warnings/)
  raw.warnings[0].commits.push('::error::injected')
  save(raw)
  assert.deepEqual(batchDecisionSummary(decision, paths, ctx, plan), {...decision, diagnosticsStatus:'unavailable'})
})
