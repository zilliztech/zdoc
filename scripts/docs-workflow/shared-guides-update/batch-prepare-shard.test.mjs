import {createHash} from 'node:crypto'
import {execFileSync, spawnSync} from 'node:child_process'
import {mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import test from 'node:test'
import {packageShardArchive, shardContext, shardPaths, shardWorkerEnvironment} from './batch-prepare-shard.mjs'

const master = '1'.repeat(40)
const devSha = '2'.repeat(40)
const sourceSha = '3'.repeat(40)
const session = 'a'.repeat(64)
const run = 43700000001
const script = fileURLToPath(new URL('./batch-prepare-shard.mjs', import.meta.url))
const hash = bytes => createHash('sha256').update(bytes).digest('hex')

const validEnv = {
  GITHUB_ACTIONS: 'true',
  GITHUB_SERVER_URL: 'https://github.com',
  GITHUB_API_URL: 'https://api.github.com',
  GITHUB_REPOSITORY: 'zilliztech/zdoc',
  GITHUB_REPOSITORY_ID: '660446555',
  GITHUB_REF: 'refs/heads/master',
  GITHUB_REF_PROTECTED: 'true',
  GITHUB_SHA: master,
  GITHUB_WORKFLOW_SHA: master,
  GITHUB_WORKFLOW_REF: 'zilliztech/zdoc/.github/workflows/shared-guides-update.yml@refs/heads/master',
  GITHUB_JOB: 'prepare_batch_shard',
  GITHUB_RUN_ID: String(run),
  GITHUB_RUN_ATTEMPT: '1',
  GITHUB_EVENT_NAME: 'workflow_dispatch',
  BATCH_SHARD_INDEX: '2',
  BATCH_SHARD_COUNT: '5',
  BATCH_SESSION: session,
  BATCH_DEV_SHA: devSha,
  BATCH_SOURCE_SHA: sourceSha,
}

function stage(t, shardIndex = 2) {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'wp12-shard-test-'))
  t.after(() => rmSync(root, {recursive: true, force: true}))
  const workspace = join(root, 'workspace'), temp = join(root, 'runner')
  const shardRoot = join(temp, `shared-guides-batch-shard-${run}-1-${shardIndex}`)
  mkdirSync(workspace, {mode: 0o700})
  mkdirSync(temp, {mode: 0o700})
  mkdirSync(shardRoot, {mode: 0o700})
  mkdirSync(join(shardRoot, 'source.git'), {mode: 0o700})
  return {workspace, temp, shardRoot, env: {...validEnv, BATCH_SHARD_INDEX: String(shardIndex), GITHUB_WORKSPACE: workspace, RUNNER_TEMP: temp}}
}

test('binds shard context strictly to schedule or workflow_dispatch master prepare_batch_shard', () => {
  assert.deepEqual(shardContext(validEnv), {master, run, shardIndex: 2, shardCount: 5, session, devSha, sourceSha})
  assert.deepEqual(shardContext({...validEnv, GITHUB_EVENT_NAME: 'schedule'}), {master, run, shardIndex: 2, shardCount: 5, session, devSha, sourceSha})
  for (const [key, value] of Object.entries({
    GITHUB_JOB: 'prepare_batch',
    GITHUB_EVENT_NAME: 'pull_request',
    GITHUB_RUN_ATTEMPT: '2',
    GITHUB_REF_PROTECTED: 'false',
    BATCH_SHARD_INDEX: '5',
    BATCH_SHARD_COUNT: '0',
    BATCH_SHARD_COUNT_BAD: '33',
    BATCH_SESSION: 'short',
    BATCH_DEV_SHA: '0'.repeat(40),
    BATCH_SOURCE_SHA: 'z'.repeat(40),
  })) {
    const k = key === 'BATCH_SHARD_COUNT_BAD' ? 'BATCH_SHARD_COUNT' : key
    assert.throws(() => shardContext({...validEnv, [k]: value}), /BATCH_SHARD_CONTEXT/, key)
  }
  const badArg = spawnSync(process.execPath, [script, '--extra'], {env: validEnv, encoding: 'utf8'})
  assert.equal(badArg.status, 1)
  assert.match(badArg.stderr, /BATCH_SHARD_ARGUMENTS/)
})

test('requires clean per-shard staging directory and forbids any GitHub credentials', t => {
  const {env, workspace, temp, shardRoot} = stage(t, 2)
  const ctx = shardContext(env)
  assert.deepEqual(shardPaths(env, ctx, workspace, workspace), {
    workspace, root: shardRoot, source: join(shardRoot, 'source.git'),
    evidence: join(shardRoot, 'evidence'), upload: join(shardRoot, 'upload'),
  })
  const workerEnv = shardWorkerEnvironment({...env, NODE_OPTIONS: '--require evil', HTTPS_PROXY: 'http://bad'})
  assert.equal(workerEnv.BATCH_SHARD_INDEX, '2')
  assert.equal(workerEnv.BATCH_SESSION, session)
  assert.equal(Object.hasOwn(workerEnv, 'GH_TOKEN'), false)
  assert.equal(Object.hasOwn(workerEnv, 'GITHUB_TOKEN'), false)
  assert.equal(Object.hasOwn(workerEnv, 'NODE_OPTIONS'), false)
  assert.equal(Object.hasOwn(workerEnv, 'GUIDES_TOC_SOURCE'), false)
  assert.equal(shardWorkerEnvironment({...env, GUIDES_TOC_SOURCE: 'git'}).GUIDES_TOC_SOURCE, 'git')
  assert.equal(shardWorkerEnvironment({...env, GUIDES_TOC_SOURCE: 'feishu'}).GUIDES_TOC_SOURCE, 'feishu')
  assert.throws(() => shardWorkerEnvironment({...env, GUIDES_TOC_SOURCE: 'invalid'}), /BATCH_SHARD_CONTEXT/)
  assert.throws(() => shardWorkerEnvironment({...env, GH_TOKEN: 'ghs_secret'}), /BATCH_SHARD_CREDENTIAL_FORBIDDEN/)
  assert.throws(() => shardWorkerEnvironment({...env, GITHUB_TOKEN: 'ghs_secret'}), /BATCH_SHARD_CREDENTIAL_FORBIDDEN/)
  symlinkSync(workspace, join(shardRoot, 'extra'))
  assert.throws(() => shardPaths(env, ctx, workspace, workspace), /BATCH_SHARD_STAGE/)
})

test('packages canonical USTAR shard tar and rejects symlinks or mismatched blobs', t => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'wp12-shard-pkg-'))
  t.after(() => rmSync(root, {recursive: true, force: true}))
  const evidence = join(root, 'evidence'), blobsDir = join(evidence, 'blobs'), upload = join(root, 'upload')
  mkdirSync(blobsDir, {recursive: true, mode: 0o700})
  const payload = Buffer.from('{"hello":"world"}')
  const sha = hash(payload)
  writeFileSync(join(blobsDir, sha), payload, {mode: 0o600})
  const manifest = {kind: 'guides-batch-shard-v1', blobs: [{path: `blobs/${sha}`, sha256: sha, bytes: payload.length}]}
  writeFileSync(join(evidence, 'shard-manifest.json'), JSON.stringify(manifest), {mode: 0o600})

  const packaged = packageShardArchive(evidence, upload)
  assert.equal(packaged.blobCount, 1)
  assert.equal(packaged.tarPath, join(upload, 'shard.tar'))
  assert.match(packaged.sha256, /^[a-f0-9]{64}$/)
  const members = execFileSync('/usr/bin/python3', ['-B', '-c',
    'import sys, tarfile\nwith tarfile.open(sys.argv[1], "r:") as tf:\n print("\\n".join(m.name for m in tf.getmembers()))',
    packaged.tarPath], {encoding: 'utf8'}).trim().split('\n')
  assert.deepEqual(members, ['shard-manifest.json', `blobs/${sha}`])

  // Reject symlinked blob
  const badEvidence = join(root, 'bad-evidence')
  mkdirSync(join(badEvidence, 'blobs'), {recursive: true, mode: 0o700})
  writeFileSync(join(badEvidence, 'shard-manifest.json'), JSON.stringify(manifest), {mode: 0o600})
  symlinkSync(join(blobsDir, sha), join(badEvidence, 'blobs', sha))
  assert.throws(() => packageShardArchive(badEvidence, join(root, 'bad-upload')), /BATCH_SHARD_BLOB/)
})
