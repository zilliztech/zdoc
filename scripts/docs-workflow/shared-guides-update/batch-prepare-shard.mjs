import {execFileSync, fork} from 'node:child_process'
import {createHash} from 'node:crypto'
import {appendFileSync, closeSync, constants, fstatSync, lstatSync, mkdirSync, openSync, readdirSync, readSync,
  realpathSync} from 'node:fs'
import {createRequire} from 'node:module'
import {isAbsolute, join, relative, resolve} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {forwardBatchProgressStream} from './batch-prepare.mjs'

const repository = 'zilliztech/zdoc'
const workflow = '.github/workflows/shared-guides-update.yml'
const sourceUrl = 'https://github.com/milvus-io/milvus-docs.git'
const checkout = fileURLToPath(new URL('../../../', import.meta.url))
const script = fileURLToPath(import.meta.url)
const resultLimit = 65536
const fixedEnvironment = {PATH: '/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin', LANG: 'C', LC_ALL: 'C', TZ: 'UTC', JITI_CACHE: 'false'}
const gitEnvironment = {...fixedEnvironment, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_NO_REPLACE_OBJECTS: '1', GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0', GIT_ALLOW_PROTOCOL: ''}
const contextKeys = ['GITHUB_ACTIONS', 'GITHUB_SERVER_URL', 'GITHUB_API_URL', 'GITHUB_REPOSITORY', 'GITHUB_REPOSITORY_ID',
  'GITHUB_REF', 'GITHUB_REF_PROTECTED', 'GITHUB_SHA', 'GITHUB_WORKFLOW_SHA', 'GITHUB_WORKFLOW_REF', 'GITHUB_JOB',
  'GITHUB_RUN_ATTEMPT', 'GITHUB_RUN_ID', 'GITHUB_EVENT_NAME', 'GITHUB_WORKSPACE', 'RUNNER_TEMP',
  'BATCH_SHARD_INDEX', 'BATCH_SHARD_COUNT', 'BATCH_SESSION', 'BATCH_DEV_SHA', 'BATCH_SOURCE_SHA']

const check = (condition, code) => { if (!condition) throw Error(code) }
const validText = value => typeof value === 'string' && !/[\x00-\x1f\x7f]/.test(value)
const digest = value => typeof value === 'string' && value.length === 64 && /^[a-f0-9]{64}$/.test(value)
const oid = value => typeof value === 'string' && value.length === 40 && /^[a-f0-9]{40}$/.test(value) && !/^0+$/.test(value)
const positive = n => Number.isSafeInteger(n) && n > 0

export const batchShardTimeoutMs = 80 * 60_000

export function shardContext(env) {
  const run = Number(env.GITHUB_RUN_ID)
  const shardIndex = Number(env.BATCH_SHARD_INDEX)
  const shardCount = Number(env.BATCH_SHARD_COUNT)
  check(env.GITHUB_ACTIONS === 'true' && env.GITHUB_SERVER_URL === 'https://github.com' &&
    env.GITHUB_API_URL === 'https://api.github.com' && env.GITHUB_REPOSITORY === repository &&
    env.GITHUB_REPOSITORY_ID === '660446555' && env.GITHUB_REF === 'refs/heads/master' &&
    env.GITHUB_REF_PROTECTED === 'true' && oid(env.GITHUB_SHA) && env.GITHUB_WORKFLOW_SHA === env.GITHUB_SHA &&
    env.GITHUB_WORKFLOW_REF === repository + '/' + workflow + '@refs/heads/master' &&
    env.GITHUB_JOB === 'prepare_batch_shard' && env.GITHUB_RUN_ATTEMPT === '1' &&
    ['schedule', 'workflow_dispatch'].includes(env.GITHUB_EVENT_NAME) &&
    positive(run) && String(run) === env.GITHUB_RUN_ID &&
    Number.isSafeInteger(shardCount) && shardCount >= 1 && shardCount <= 32 && String(shardCount) === env.BATCH_SHARD_COUNT &&
    Number.isSafeInteger(shardIndex) && shardIndex >= 0 && shardIndex < shardCount && String(shardIndex) === env.BATCH_SHARD_INDEX &&
    digest(env.BATCH_SESSION) && oid(env.BATCH_DEV_SHA) && oid(env.BATCH_SOURCE_SHA), 'BATCH_SHARD_CONTEXT')
  return {
    master: env.GITHUB_SHA, run, shardIndex, shardCount,
    session: env.BATCH_SESSION, devSha: env.BATCH_DEV_SHA, sourceSha: env.BATCH_SOURCE_SHA,
  }
}

function physicalDirectory(path, code, privateMode = false) {
  check(validText(path) && isAbsolute(path) && resolve(path) === path && realpathSync(path) === path, code)
  const stat = lstatSync(path)
  check(stat.isDirectory() && stat.uid === process.getuid() &&
    (stat.mode & (privateMode ? 0o077 : 0o022)) === 0, code)
  return stat
}

function inside(path, root) {
  const rel = relative(root, path)
  return rel === '' || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('../'))
}

export function shardPaths(env, ctx, workspace = resolve(checkout), cwd = process.cwd()) {
  check(env.GITHUB_WORKSPACE === workspace && cwd === workspace, 'BATCH_SHARD_WORKSPACE')
  physicalDirectory(workspace, 'BATCH_SHARD_WORKSPACE')
  physicalDirectory(env.RUNNER_TEMP, 'BATCH_SHARD_TEMP')
  check(!inside(env.RUNNER_TEMP, workspace) && !inside(workspace, env.RUNNER_TEMP), 'BATCH_SHARD_TEMP')
  const root = join(env.RUNNER_TEMP, `shared-guides-batch-shard-${ctx.run}-1-${ctx.shardIndex}`)
  const source = join(root, 'source.git'), evidence = join(root, 'evidence'), upload = join(root, 'upload')
  physicalDirectory(root, 'BATCH_SHARD_STAGE', true)
  physicalDirectory(source, 'BATCH_SHARD_SOURCE')
  const entries = readdirSync(root)
  check(entries.length === 1 && entries[0] === 'source.git', 'BATCH_SHARD_STAGE')
  return {workspace, root, source, evidence, upload}
}

function git(directory, argv) {
  return execFileSync('/usr/bin/git', ['-C', directory, '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', ...argv],
    {env: gitEnvironment, encoding: 'utf8', timeout: 30000, maxBuffer: resultLimit}).trim()
}

function verifyStores(paths, ctx) {
  check(git(paths.workspace, ['rev-parse', '--verify', 'HEAD^{commit}']) === ctx.master &&
    git(paths.workspace, ['rev-parse', '--is-shallow-repository']) === 'false' &&
    oid(git(paths.workspace, ['rev-parse', '--verify', 'refs/remotes/origin/dev^{commit}'])) &&
    git(paths.workspace, ['status', '--porcelain=v1', '--untracked-files=no', '--ignore-submodules=none']) === '',
    'BATCH_SHARD_CHECKOUT')
  try {
    execFileSync('/usr/bin/git', ['-C', paths.workspace, '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false',
      'merge-base', '--is-ancestor', ctx.devSha, 'refs/remotes/origin/dev'], {env: gitEnvironment, stdio: 'ignore', timeout: 30000})
  } catch {
    throw Error('BATCH_SHARD_CHECKOUT')
  }
  check(git(paths.source, ['rev-parse', '--is-bare-repository']) === 'true' &&
    git(paths.source, ['rev-parse', '--is-shallow-repository']) === 'false' &&
    git(paths.source, ['config', '--local', '--get-all', 'remote.origin.url']) === sourceUrl &&
    git(paths.source, ['rev-parse', '--verify', 'refs/heads/v3.0.x^{commit}']) === ctx.sourceSha, 'BATCH_SHARD_SOURCE')
}

export function shardWorkerEnvironment(env) {
  // Shard workers run strictly without GitHub credentials.
  check((!Object.hasOwn(env, 'GH_TOKEN') || env.GH_TOKEN === '') &&
    (!Object.hasOwn(env, 'GITHUB_TOKEN') || env.GITHUB_TOKEN === ''), 'BATCH_SHARD_CREDENTIAL_FORBIDDEN')
  const rawTocSource = env.GUIDES_TOC_SOURCE === undefined ? '' : String(env.GUIDES_TOC_SOURCE).trim()
  if (rawTocSource !== '') check(rawTocSource === 'git' || rawTocSource === 'feishu', 'BATCH_SHARD_CONTEXT')
  return {...fixedEnvironment, ...Object.fromEntries(contextKeys.map(key => [key, env[key]])),
    ...(rawTocSource !== '' ? {GUIDES_TOC_SOURCE: rawTocSource} : {})}
}

function runShardWorker(env, workspace) {
  return new Promise((resolveResult, reject) => {
    const worker = fork(script, [], {cwd: workspace, env: shardWorkerEnvironment(env), execArgv: [],
      stdio: ['ignore', 'ignore', 'pipe', 'ipc'], timeout: batchShardTimeoutMs, killSignal: 'SIGKILL'})
    forwardBatchProgressStream(worker.stderr)
    let result, messages = 0
    worker.on('message', message => {
      messages++
      if (messages === 1 && typeof message === 'string' && Buffer.byteLength(message) <= resultLimit) result = message
    })
    worker.once('error', reject)
    worker.once('close', code => {
      if (code === 0 && messages === 1 && result !== undefined) resolveResult(result)
      else reject(Error('BATCH_SHARD_WORKER'))
    })
  }).then(jsonText => JSON.parse(jsonText))
}

async function runShardInternal(paths, ctx) {
  const require = createRequire(import.meta.url)
  const {loadTypeScript} = require('../../lib/load-typescript.js')
  const {collectObservedBatchShard} = loadTypeScript(
    join(paths.workspace, 'packages/docs-tooling/src/shared-docs/adapters/updates/batch-collection.ts'))
  const result = JSON.stringify(await collectObservedBatchShard({
    sourceRepository: paths.source,
    out: paths.evidence,
    shardIndex: ctx.shardIndex,
    shardCount: ctx.shardCount,
    session: ctx.session,
    devSha: ctx.devSha,
    sourceSha: ctx.sourceSha,
  }))
  check(Buffer.byteLength(result) <= resultLimit, 'BATCH_SHARD_RESULT_LIMIT')
  await new Promise((resolveSend, reject) => process.send(result, error => error ? reject(error) : resolveSend()))
  process.disconnect()
}

function sha256File(filePath) {
  const fd = openSync(filePath, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat = fstatSync(fd)
    check(stat.isFile() && stat.uid === process.getuid() && stat.nlink === 1 && stat.size > 0, 'BATCH_SHARD_UPLOAD')
    const hasher = createHash('sha256')
    const chunk = Buffer.alloc(1024 * 1024)
    let offset = 0
    while (offset < stat.size) {
      const n = readSync(fd, chunk, 0, Math.min(chunk.length, stat.size - offset), null)
      if (!n) break
      hasher.update(chunk.subarray(0, n))
      offset += n
    }
    check(offset === stat.size, 'BATCH_SHARD_UPLOAD')
    return {sha256: hasher.digest('hex'), bytes: stat.size}
  } finally {
    closeSync(fd)
  }
}

const CREATE_SHARD_TAR_PY = `
import os, sys, tarfile

tar_path, base_dir = sys.argv[1], sys.argv[2]
members = [line.strip() for line in sys.stdin if line.strip()]
fd = os.open(tar_path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
with os.fdopen(fd, 'wb') as raw_out:
    with tarfile.open(fileobj=raw_out, mode='w:', format=tarfile.USTAR_FORMAT) as tf:
        for rel in members:
            full = os.path.join(base_dir, rel)
            mfd = os.open(full, os.O_RDONLY | os.O_NOFOLLOW)
            try:
                st = os.fstat(mfd)
                info = tarfile.TarInfo(name=rel)
                info.size = st.st_size
                info.mode = 0o600
                info.mtime = 0
                info.uid = 0
                info.gid = 0
                info.uname = ''
                info.gname = ''
                with os.fdopen(mfd, 'rb') as src:
                    mfd = -1
                    tf.addfile(info, src)
            finally:
                if mfd != -1:
                    os.close(mfd)
`.trim()

export function packageShardArchive(evidenceDir, uploadDir) {
  const manifestPath = join(evidenceDir, 'shard-manifest.json')
  const manifestStat = lstatSync(manifestPath)
  check(manifestStat.isFile() && manifestStat.nlink === 1 && manifestStat.size > 0 && manifestStat.size <= 16 * 1024 ** 2, 'BATCH_SHARD_MANIFEST')
  const fd = openSync(manifestPath, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  let manifest
  try {
    const buf = Buffer.alloc(manifestStat.size)
    let offset = 0
    while (offset < buf.length) {
      const n = readSync(fd, buf, offset, buf.length - offset, null)
      if (!n) break
      offset += n
    }
    check(offset === buf.length, 'BATCH_SHARD_MANIFEST')
    manifest = JSON.parse(buf.toString('utf8'))
  } finally {
    closeSync(fd)
  }
  check(manifest?.kind === 'guides-batch-shard-v1' && Array.isArray(manifest.blobs), 'BATCH_SHARD_MANIFEST')
  const members = ['shard-manifest.json']
  for (const ref of manifest.blobs) {
    check(typeof ref?.path === 'string' && /^blobs\/[a-f0-9]{64}$/.test(ref.path), 'BATCH_SHARD_MANIFEST')
    const blobStat = lstatSync(join(evidenceDir, ref.path))
    check(blobStat.isFile() && blobStat.nlink === 1 && blobStat.size === ref.bytes, 'BATCH_SHARD_BLOB')
    members.push(ref.path)
  }
  mkdirSync(uploadDir, {mode: 0o700})
  const tarPath = join(uploadDir, 'shard.tar')
  execFileSync('/usr/bin/python3', ['-B', '-c', CREATE_SHARD_TAR_PY, tarPath, evidenceDir], {
    env: {PATH: '/usr/bin:/bin', LC_ALL: 'C', PYTHONNOUSERSITE: '1'}, input: members.join('\n') + '\n',
    stdio: ['pipe', 'ignore', 'ignore'], timeout: 120_000,
  })
  const {sha256, bytes} = sha256File(tarPath)
  check(bytes <= 512 * 1024 ** 2, 'BATCH_SHARD_UPLOAD')
  return {tarPath, sha256, bytes, blobCount: manifest.blobs.length}
}

function workflowOutputPath(env) {
  const path = env.GITHUB_OUTPUT, commandRoot = join(env.RUNNER_TEMP, '_runner_file_commands')
  physicalDirectory(commandRoot, 'BATCH_SHARD_WORKFLOW_OUTPUT')
  check(validText(path) && path.startsWith(commandRoot + '/set_output_') && !relative(commandRoot, path).includes('/') &&
    realpathSync(path) === path, 'BATCH_SHARD_WORKFLOW_OUTPUT')
  const stat = lstatSync(path)
  check(stat.isFile() && stat.uid === process.getuid() && stat.nlink === 1 && (stat.mode & 0o022) === 0,
    'BATCH_SHARD_WORKFLOW_OUTPUT')
  return path
}

async function main(env) {
  check(process.argv.length === 2, 'BATCH_SHARD_ARGUMENTS')
  const ctx = shardContext(env), paths = shardPaths(env, ctx)
  if (process.send) {
    await runShardInternal(paths, ctx)
    return
  }
  verifyStores(paths, ctx)
  const output = workflowOutputPath(env)
  const result = await runShardWorker(env, paths.workspace)
  check(result?.kind === 'guides-batch-shard-result-v1' && result.shardIndex === ctx.shardIndex &&
    result.shardCount === ctx.shardCount, 'BATCH_SHARD_RESULT')
  const packaged = packageShardArchive(paths.evidence, paths.upload)
  const values = `shard_path=${packaged.tarPath}\nshard_sha256=${packaged.sha256}\n`
  check(workflowOutputPath(env) === output, 'BATCH_SHARD_WORKFLOW_OUTPUT')
  appendFileSync(output, values, {flag: constants.O_WRONLY | constants.O_APPEND | constants.O_NOFOLLOW | constants.O_NONBLOCK})
  console.log(JSON.stringify({shardIndex: ctx.shardIndex, shardCount: ctx.shardCount, pageCount: result.pageCount,
    blobCount: packaged.blobCount, archiveBytes: packaged.bytes, archiveSha256: packaged.sha256}))
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    await main(process.env)
  } catch (error) {
    const code = typeof error?.message === 'string' && /^BATCH_SHARD_[A-Z_]+$/.test(error.message)
      ? error.message : 'BATCH_SHARD_FAILED'
    console.error(code)
    process.exitCode = 1
  }
}
