import {formatPreparation, projectDecision} from './batch-decision.mjs'
import {execFileSync, fork} from 'node:child_process'
import {createHash} from 'node:crypto'
import {appendFileSync, closeSync, constants, fstatSync, lstatSync, mkdirSync, openSync, readdirSync, readSync,
  realpathSync, rmSync, unlinkSync, writeFileSync, writeSync} from 'node:fs'
import {request as httpsRequest} from 'node:https'
import {createRequire} from 'node:module'
import {isAbsolute, join, relative, resolve} from 'node:path'
import {rootCertificates} from 'node:tls'
import {fileURLToPath, pathToFileURL} from 'node:url'

const repository = 'zilliztech/zdoc'
const repositoryId = 660446555
const workflow = '.github/workflows/shared-guides-update.yml'
const sourceUrl = 'https://github.com/milvus-io/milvus-docs.git'
const checkout = fileURLToPath(new URL('../../../', import.meta.url))
const script = fileURLToPath(import.meta.url)
// Keep this outer archive allowance aligned with BATCH_HANDOFF_LIMITS.
const handoffLimit = 32 * 1024 ** 2
const memberLimit = 16 * 1024 ** 2
const resultLimit = 65536
const pageResponseLimit = 128 * 1024 ** 2
const shardZipLimit = 512 * 1024 ** 2
const shardArchiveLimit = 512 * 1024 ** 2
const materialPhases = new Set(['discovery-retention', 'launcher', 'allocation', 'worker', 'page-retention', 'shard-import', 'projection', 'closure'])
const progressPhases = new Set([...materialPhases, 'launch-authentication', 'render-worker', 'capture', 'discovery', 'qualification', 'candidate'])
const pagePhases = new Set(['launch-authentication', 'render-worker', 'allocation', 'worker', 'page-retention', 'projection'])
const fixedEnvironment = {PATH: '/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin', LANG: 'C', LC_ALL: 'C', TZ: 'UTC', JITI_CACHE: 'false'}
const gitEnvironment = {...fixedEnvironment, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_NO_REPLACE_OBJECTS: '1', GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0', GIT_ALLOW_PROTOCOL: ''}
const contextKeys = ['GITHUB_ACTIONS', 'GITHUB_SERVER_URL', 'GITHUB_API_URL', 'GITHUB_REPOSITORY', 'GITHUB_REPOSITORY_ID',
  'GITHUB_REF', 'GITHUB_REF_PROTECTED', 'GITHUB_SHA', 'GITHUB_WORKFLOW_SHA', 'GITHUB_WORKFLOW_REF', 'GITHUB_JOB',
  'GITHUB_RUN_ATTEMPT', 'GITHUB_RUN_ID', 'GITHUB_EVENT_NAME', 'GITHUB_WORKSPACE', 'RUNNER_TEMP']
const shardContextKeys = ['BATCH_SHARD_COUNT', 'BATCH_SESSION', 'BATCH_DEV_SHA', 'BATCH_SOURCE_SHA']

const check = (condition, code) => { if (!condition) throw Error(code) }
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const validText = value => typeof value === 'string' && !/[\x00-\x1f\x7f]/.test(value)
const digest = value => typeof value === 'string' && value.length === 64 && /^[a-f0-9]{64}$/.test(value)
const oid = value => typeof value === 'string' && value.length === 40 && /^[a-f0-9]{40}$/.test(value) && !/^0+$/.test(value)
const positive = n => Number.isSafeInteger(n) && n > 0
const count = n => Number.isSafeInteger(n) && n >= 0
const pageId = id => typeof id === 'string' && id.length <= 255 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const shape = (value, names) => isRecord(value) && Object.keys(value).length === names.length &&
  names.every(name => Object.hasOwn(value, name))
const origin = value => shape(value, ['kind', 'purpose']) && value.kind === 'observed' && value.purpose === 'isolated-candidate'
const noWrites = value => value.writeEligible === false && Array.isArray(value.operations) && value.operations.length === 0

export function prepareContext(env) {
  const run = Number(env.GITHUB_RUN_ID)
  check(env.GITHUB_ACTIONS === 'true' && env.GITHUB_SERVER_URL === 'https://github.com' &&
    env.GITHUB_API_URL === 'https://api.github.com' && env.GITHUB_REPOSITORY === repository &&
    env.GITHUB_REPOSITORY_ID === '660446555' && env.GITHUB_REF === 'refs/heads/master' &&
    env.GITHUB_REF_PROTECTED === 'true' && oid(env.GITHUB_SHA) && env.GITHUB_WORKFLOW_SHA === env.GITHUB_SHA &&
    env.GITHUB_WORKFLOW_REF === repository + '/' + workflow + '@refs/heads/master' &&
    env.GITHUB_JOB === 'prepare_batch' && env.GITHUB_RUN_ATTEMPT === '1' &&
    ['schedule', 'workflow_dispatch'].includes(env.GITHUB_EVENT_NAME) &&
    positive(run) && String(run) === env.GITHUB_RUN_ID, 'BATCH_PREPARE_CONTEXT')
  return {master: env.GITHUB_SHA, run}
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

export function preparePaths(env, ctx, workspace = resolve(checkout), cwd = process.cwd()) {
  check(env.GITHUB_WORKSPACE === workspace && cwd === workspace, 'BATCH_PREPARE_WORKSPACE')
  physicalDirectory(workspace, 'BATCH_PREPARE_WORKSPACE')
  physicalDirectory(env.RUNNER_TEMP, 'BATCH_PREPARE_TEMP')
  check(!inside(env.RUNNER_TEMP, workspace) && !inside(workspace, env.RUNNER_TEMP), 'BATCH_PREPARE_TEMP')
  const root = join(env.RUNNER_TEMP, `shared-guides-batch-prepare-${ctx.run}-1`)
  const source = join(root, 'source.git'), evidence = join(root, 'evidence'), upload = join(root, 'upload')
  physicalDirectory(root, 'BATCH_PREPARE_STAGE', true)
  physicalDirectory(source, 'BATCH_PREPARE_SOURCE')
  const entries = readdirSync(root)
  check(entries.length === 1 && entries[0] === 'source.git', 'BATCH_PREPARE_STAGE')
  return {workspace, root, source, evidence, upload}
}

function git(directory, argv) {
  return execFileSync('/usr/bin/git', ['-C', directory, '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', ...argv],
    {env: gitEnvironment, encoding: 'utf8', timeout: 30000, maxBuffer: resultLimit}).trim()
}

function verifyStores(paths, ctx, plan = null) {
  check(git(paths.workspace, ['rev-parse', '--verify', 'HEAD^{commit}']) === ctx.master &&
    git(paths.workspace, ['rev-parse', '--is-shallow-repository']) === 'false' &&
    oid(git(paths.workspace, ['rev-parse', '--verify', 'refs/remotes/origin/dev^{commit}'])) &&
    git(paths.workspace, ['status', '--porcelain=v1', '--untracked-files=no', '--ignore-submodules=none']) === '',
    'BATCH_PREPARE_CHECKOUT')
  if (plan) {
    try {
      execFileSync('/usr/bin/git', ['-C', paths.workspace, '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false',
        'merge-base', '--is-ancestor', plan.devSha, 'refs/remotes/origin/dev'], {env: gitEnvironment, stdio: 'ignore', timeout: 30000})
    } catch {
      throw Error('BATCH_PREPARE_CHECKOUT')
    }
  }
  const sourceHead = git(paths.source, ['rev-parse', '--verify', 'refs/heads/v3.0.x^{commit}'])
  check(git(paths.source, ['rev-parse', '--is-bare-repository']) === 'true' &&
    git(paths.source, ['rev-parse', '--is-shallow-repository']) === 'false' &&
    git(paths.source, ['config', '--local', '--get-all', 'remote.origin.url']) === sourceUrl &&
    oid(sourceHead) && (!plan || sourceHead === plan.sourceSha), 'BATCH_PREPARE_SOURCE')
}

export function parseShardPlan(env) {
  const present = shardContextKeys.filter(key => env[key] !== undefined && env[key] !== '')
  if (present.length === 0) return null
  check(present.length === shardContextKeys.length, 'BATCH_PREPARE_SHARD_PLAN')
  const shardCount = Number(env.BATCH_SHARD_COUNT)
  check(Number.isSafeInteger(shardCount) && shardCount >= 1 && shardCount <= 32 &&
    String(shardCount) === env.BATCH_SHARD_COUNT && digest(env.BATCH_SESSION) &&
    oid(env.BATCH_DEV_SHA) && oid(env.BATCH_SOURCE_SHA), 'BATCH_PREPARE_SHARD_PLAN')
  return {shardCount, session: env.BATCH_SESSION, devSha: env.BATCH_DEV_SHA, sourceSha: env.BATCH_SOURCE_SHA}
}

export function shardStageDirectory(env, ctx) {
  return join(env.RUNNER_TEMP, `shared-guides-batch-shards-${ctx.run}-1`)
}

export function verifyShardArtifactBinding(artifact, expected, ctx) {
  const created = Date.parse(artifact?.created_at)
  const origin = artifact?.workflow_run
  const uploadUpperBound = Math.min(expected.jobEnd, expected.uploadEnd + 2000)
  check(isRecord(artifact) && artifact.id === expected.id && artifact.name === expected.name &&
    artifact.expired === false && positive(artifact.size_in_bytes) && artifact.size_in_bytes <= shardZipLimit &&
    artifact.digest === 'sha256:' + expected.digest && Number.isFinite(created) &&
    created >= expected.uploadStart && created <= uploadUpperBound &&
    origin?.id === ctx.run && origin.head_sha === ctx.master && origin.head_branch === 'master' &&
    origin.repository_id === repositoryId && origin.head_repository_id === repositoryId,
    'BATCH_PREPARE_SHARD_ARTIFACT')
  return artifact
}

export function authenticateBatchShardInventory(jobList, artifactList, ctx, shardCount) {
  check(Number.isSafeInteger(shardCount) && shardCount >= 1 && shardCount <= 32, 'BATCH_PREPARE_SHARD_PLAN')
  check(Array.isArray(jobList?.jobs) && jobList.total_count === jobList.jobs.length && jobList.total_count < 100 &&
    Array.isArray(artifactList?.artifacts) && artifactList.total_count === artifactList.artifacts.length && artifactList.total_count < 100,
    'BATCH_PREPARE_SHARD_INVENTORY')
  const descriptors = []
  const seenIds = new Set()
  for (let shardIndex = 0; shardIndex < shardCount; shardIndex++) {
    const jobName = `prepare_batch_shard (${shardIndex})`
    const jobs = jobList.jobs.filter(j => j?.name === jobName)
    const job = jobs[0]
    check(jobs.length === 1 && job.run_id === ctx.run && job.run_attempt === 1 && job.head_sha === ctx.master &&
      job.status === 'completed' && job.conclusion === 'success' && Array.isArray(job.steps), 'BATCH_PREPARE_SHARD_JOB')
    const steps = job.steps.filter(s => s?.name === 'Upload batch shard artifact')
    const upload = steps[0]
    check(steps.length === 1 && upload.status === 'completed' && upload.conclusion === 'success', 'BATCH_PREPARE_SHARD_JOB')
    const [jobStart, jobEnd, uploadStart, uploadEnd] = [job.started_at, job.completed_at, upload.started_at, upload.completed_at].map(Date.parse)
    check([jobStart, jobEnd, uploadStart, uploadEnd].every(Number.isFinite) &&
      jobStart <= uploadStart && uploadStart <= uploadEnd && uploadEnd <= jobEnd, 'BATCH_PREPARE_SHARD_WINDOW')
    const artifactName = `shared-guides-batch-shard-${ctx.run}-1-${shardIndex}`
    const matches = artifactList.artifacts.filter(a => a?.name === artifactName)
    check(matches.length === 1, 'BATCH_PREPARE_SHARD_ARTIFACT')
    const rawArtifact = matches[0]
    check(positive(rawArtifact.id) && !seenIds.has(rawArtifact.id) && typeof rawArtifact.digest === 'string' && /^sha256:[a-f0-9]{64}$/.test(rawArtifact.digest),
      'BATCH_PREPARE_SHARD_ARTIFACT')
    seenIds.add(rawArtifact.id)
    const expected = {
      shardIndex, id: rawArtifact.id, name: artifactName, size: rawArtifact.size_in_bytes,
      digest: rawArtifact.digest.slice(7), createdAt: rawArtifact.created_at,
      jobStart, jobEnd, uploadStart, uploadEnd,
    }
    verifyShardArtifactBinding(rawArtifact, expected, ctx)
    descriptors.push(expected)
  }
  return descriptors
}

function githubApiGet(token, path, maxBytes = 2 * 1024 * 1024, socket = httpsRequest) {
  return new Promise((resolveJson, reject) => {
    const url = new URL(path, 'https://api.github.com')
    check(url.origin === 'https://api.github.com' && url.pathname === path.split('?')[0], 'BATCH_PREPARE_SHARD_API')
    const req = socket(url, {
      method: 'GET', agent: false, ca: [...rootCertificates], rejectUnauthorized: true,
      signal: AbortSignal.timeout(30_000),
      headers: {Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`,
        'User-Agent': 'zdoc-batch-prepare', 'X-GitHub-Api-Version': '2022-11-28'},
    }, res => {
      if (res.statusCode !== 200 || res.headers.link) {
        res.resume()
        reject(Error('BATCH_PREPARE_SHARD_API'))
        return
      }
      const chunks = []
      let total = 0
      res.on('data', chunk => {
        total += chunk.length
        if (total > maxBytes) { res.destroy(); req.destroy(); reject(Error('BATCH_PREPARE_SHARD_API')); return }
        chunks.push(chunk)
      })
      res.on('error', () => reject(Error('BATCH_PREPARE_SHARD_API')))
      res.on('end', () => {
        try { resolveJson(JSON.parse(Buffer.concat(chunks).toString('utf8'))) }
        catch { reject(Error('BATCH_PREPARE_SHARD_API')) }
      })
    })
    req.on('error', () => reject(Error('BATCH_PREPARE_SHARD_API')))
    req.end()
  })
}

function streamResponseToFile(url, token, destPath, expectedBytes, expectedDigest, allowRedirect, socket = httpsRequest) {
  return new Promise((resolveStream, reject) => {
    const headers = {Accept: 'application/vnd.github+json', 'User-Agent': 'zdoc-batch-prepare', 'X-GitHub-Api-Version': '2022-11-28'}
    if (token) headers.Authorization = `Bearer ${token}`
    let fd = -1, failed = false
    const closeFd = () => { if (fd !== -1) { const handle = fd; fd = -1; try { closeSync(handle) } catch {} } }
    const req = socket(url, {
      method: 'GET', agent: false, ca: [...rootCertificates], rejectUnauthorized: true,
      signal: AbortSignal.timeout(120_000), headers,
    }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400) {
        const location = res.headers.location
        res.resume()
        if (!allowRedirect || typeof location !== 'string') { reject(Error('BATCH_PREPARE_SHARD_DOWNLOAD')); return }
        let target
        try { target = new URL(location) } catch { reject(Error('BATCH_PREPARE_SHARD_DOWNLOAD')); return }
        if (target.protocol !== 'https:' || target.username || target.password || (target.port && target.port !== '443') ||
            !['.blob.core.windows.net', '.actions.githubusercontent.com'].some(suffix => target.hostname.endsWith(suffix))) {
          reject(Error('BATCH_PREPARE_SHARD_DOWNLOAD'))
          return
        }
        streamResponseToFile(target, null, destPath, expectedBytes, expectedDigest, false, socket).then(resolveStream, reject)
        return
      }
      if (res.statusCode !== 200) {
        res.resume()
        reject(Error('BATCH_PREPARE_SHARD_DOWNLOAD'))
        return
      }
      try {
        fd = openSync(destPath, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600)
      } catch {
        res.resume()
        reject(Error('BATCH_PREPARE_SHARD_DOWNLOAD'))
        return
      }
      const hasher = createHash('sha256')
      let written = 0
      const fail = () => {
        if (failed) return
        failed = true
        closeFd()
        res.destroy()
        req.destroy()
        reject(Error('BATCH_PREPARE_SHARD_DOWNLOAD'))
      }
      res.on('data', chunk => {
        if (failed) return
        const buf = Buffer.from(chunk)
        written += buf.length
        if (written > expectedBytes || written > shardZipLimit) { fail(); return }
        hasher.update(buf)
        try {
          let off = 0
          while (off < buf.length) off += writeSync(fd, buf, off, buf.length - off)
        } catch { fail() }
      })
      res.on('error', fail)
      res.on('close', () => { if (!failed && !res.complete) fail() })
      res.on('end', () => {
        if (failed) return
        closeFd()
        if (!res.complete || written !== expectedBytes || hasher.digest('hex') !== expectedDigest) {
          failed = true
          reject(Error('BATCH_PREPARE_SHARD_DIGEST'))
          return
        }
        resolveStream()
      })
    })
    req.on('error', () => {
      if (failed) return
      failed = true
      closeFd()
      reject(Error('BATCH_PREPARE_SHARD_DOWNLOAD'))
    })
    req.end()
  })
}

const EXTRACT_SHARD_ZIP_PY = `
import os, sys, zipfile

zip_path, tar_path, max_bytes = sys.argv[1], sys.argv[2], int(sys.argv[3])
with zipfile.ZipFile(zip_path, 'r') as zf:
    infos = zf.infolist()
    if len(infos) != 1:
        sys.exit(2)
    info = infos[0]
    mode = (info.external_attr >> 16) & 0o170000
    if info.filename != 'shard.tar' or info.is_dir() or mode not in (0, 0o100000):
        sys.exit(2)
    if info.file_size <= 0 or info.file_size > max_bytes:
        sys.exit(2)
    fd = os.open(tar_path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    written = 0
    with os.fdopen(fd, 'wb') as dst, zf.open(info, 'r') as src:
        while True:
            chunk = src.read(1024 * 1024)
            if not chunk:
                break
            written += len(chunk)
            if written > info.file_size or written > max_bytes:
                sys.exit(2)
            dst.write(chunk)
    if written != info.file_size:
        sys.exit(2)
`.trim()

export function extractShardZipToTar(zipPath, tarPath) {
  try {
    execFileSync('/usr/bin/python3', ['-B', '-c', EXTRACT_SHARD_ZIP_PY, zipPath, tarPath, String(shardArchiveLimit)], {
      env: {PATH: '/usr/bin:/bin', LC_ALL: 'C', PYTHONNOUSERSITE: '1'},
      stdio: 'ignore', timeout: 120_000,
    })
  } catch {
    throw Error('BATCH_PREPARE_SHARD_ZIP')
  }
}

async function stageAuthenticatedShards(env, ctx, plan) {
  check(validText(env.GH_TOKEN) && env.GH_TOKEN.length > 0, 'BATCH_PREPARE_TOKEN')
  const [jobList, artifactList] = await Promise.all([
    githubApiGet(env.GH_TOKEN, `/repos/${repository}/actions/runs/${ctx.run}/attempts/1/jobs?per_page=100`),
    githubApiGet(env.GH_TOKEN, `/repos/${repository}/actions/runs/${ctx.run}/artifacts?per_page=100`),
  ])
  const descriptors = authenticateBatchShardInventory(jobList, artifactList, ctx, plan.shardCount)
  const shardsDir = shardStageDirectory(env, ctx)
  mkdirSync(shardsDir, {mode: 0o700})
  physicalDirectory(shardsDir, 'BATCH_PREPARE_SHARD_STAGE', true)
  try {
    for (const desc of descriptors) {
      const zipPath = join(shardsDir, `shard-${desc.shardIndex}.zip`)
      const tarPath = join(shardsDir, `shard-${desc.shardIndex}.tar`)
      const url = new URL(`/repos/${repository}/actions/artifacts/${desc.id}/zip`, 'https://api.github.com')
      try {
        await streamResponseToFile(url, env.GH_TOKEN, zipPath, desc.size, desc.digest, true)
        const after = await githubApiGet(env.GH_TOKEN, `/repos/${repository}/actions/artifacts/${desc.id}`)
        verifyShardArtifactBinding(after, desc, ctx)
        check(after.size_in_bytes === desc.size && after.created_at === desc.createdAt, 'BATCH_PREPARE_SHARD_ARTIFACT')
        extractShardZipToTar(zipPath, tarPath)
      } finally {
        try { unlinkSync(zipPath) } catch {}
      }
    }
    return shardsDir
  } catch (error) {
    rmSync(shardsDir, {recursive: true, force: true})
    throw error
  }
}

function checkedReference(ref, limit = handoffLimit) {
  check(shape(ref, ['path', 'sha256', 'bytes']) && digest(ref.sha256) && ref.path === 'blobs/' + ref.sha256 &&
    positive(ref.bytes) && ref.bytes <= limit, 'BATCH_PREPARE_REFERENCE')
  return ref
}

function sameReference(a, b) {
  const ref = checkedReference(a)
  return ref.path === b.path && ref.sha256 === b.sha256 && ref.bytes === b.bytes
}

function ownedBytes(path, bytes) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat = fstatSync(fd)
    check(stat.isFile() && stat.uid === process.getuid() && stat.nlink === 1 && (stat.mode & 0o022) === 0 &&
      stat.size === bytes, 'BATCH_PREPARE_BLOB_IDENTITY')
    const raw = Buffer.alloc(bytes + 1)
    let read = 0
    while (read < raw.length) {
      const count = readSync(fd, raw, read, raw.length - read, null)
      if (!count) break
      read += count
    }
    const after = lstatSync(path)
    check(read === bytes && stat.dev === after.dev && stat.ino === after.ino && stat.size === after.size &&
      stat.mtimeMs === after.mtimeMs && stat.ctimeMs === after.ctimeMs,
      'BATCH_PREPARE_BLOB_BINDING')
    return raw.subarray(0, read)
  } finally {
    closeSync(fd)
  }
}

function ownedBlob(path, ref) {
  const raw = ownedBytes(path, ref.bytes)
  check(hash(raw) === ref.sha256, 'BATCH_PREPARE_BLOB_BINDING')
  return raw
}

// Only project bounded public fields from the settled evidence into the
// decision artifact. No log, worker text, local path or capability leaves here.
function readJournal(paths, journal, limit) {
  const path = join(paths.evidence, journal)
  physicalDirectory(paths.root, 'BATCH_PREPARE_STAGE', true)
  let stat
  try { stat = lstatSync(path) }
  catch (error) { if (error.code === 'ENOENT') return undefined; throw error }
  physicalDirectory(paths.evidence, 'BATCH_PREPARE_EVIDENCE', true)
  check(stat.isFile() && positive(stat.size) && stat.size <= limit, 'BATCH_PREPARE_MEASUREMENT')
  return json(ownedBytes(path, stat.size))
}

function readDiagnostic(paths, journal, kind) {
  const value = readJournal(paths, journal, resultLimit)
  if (value === undefined) return
  check(value?.kind === kind && value.observation === 'observed' &&
    Array.isArray(value.pages) && count(value.elapsedMs), 'BATCH_PREPARE_MEASUREMENT')
  const seen = new Set()
  const pages = value.pages.map(({pageId: id, elapsedMs, responseBytes, materialBytes, authenticationMs}) => {
    check(pageId(id) && !seen.has(id) && count(elapsedMs) && positive(responseBytes) && responseBytes <= pageResponseLimit &&
      positive(materialBytes) && materialBytes <= 64 * 1024 ** 2, 'BATCH_PREPARE_MEASUREMENT')
    seen.add(id)
    check(authenticationMs === undefined || count(authenticationMs) && authenticationMs <= elapsedMs, 'BATCH_PREPARE_MEASUREMENT')
    return {pageId: id, elapsedMs, responseBytes, materialBytes, ...(authenticationMs === undefined ? {} : {authenticationMs})}
  })
  return {value, seen, pages}
}

export function readBatchMeasurements(paths) {
  const diagnostic = readDiagnostic(paths, 'measurement.json', 'guides-batch-measurement-v1')
  if (!diagnostic) return undefined
  const {value, seen, pages} = diagnostic
  const result = {elapsedMs: value.elapsedMs, pages}
  if (value.materialFailure !== undefined) {
    const {phase, pageId: id, completedPages, phaseElapsedMs} = value.materialFailure
    check(materialPhases.has(phase) && (id === null || pageId(id) && !seen.has(id)) &&
      completedPages === pages.length && count(phaseElapsedMs), 'BATCH_PREPARE_MEASUREMENT')
    result.materialFailure = {phase, pageId: id, completedPages, phaseElapsedMs}
  }
  return result
}

function readLastProgress(paths) {
  const diagnostic = readDiagnostic(paths, 'progress.json', 'guides-batch-progress-v1')
  if (!diagnostic) return undefined
  const {value, seen, pages} = diagnostic
  const {phase, pageId: id, elapsedMs, totalPages} = value
  const discovering = phase === 'capture' || phase === 'discovery'
  check(progressPhases.has(phase) && (pagePhases.has(phase) ? pageId(id) && !seen.has(id) : id === null) &&
    (discovering ? totalPages === null && pages.length === 0 : count(totalPages) && pages.length + Number(id !== null) <= totalPages),
    'BATCH_PREPARE_MEASUREMENT')
  const {authenticationMs} = value
  check(phase === 'render-worker' ? count(authenticationMs) && authenticationMs <= elapsedMs : authenticationMs === undefined,
    'BATCH_PREPARE_MEASUREMENT')
  return {phase, pageId: id, elapsedMs, totalPages, pages, ...(authenticationMs === undefined ? {} : {authenticationMs})}
}

export function batchDecisionSummary(summary, paths, ctx, plan) {
  const report = withMeasurements(summary, paths)
  if (!ctx) return report
  try {
    const raw = readJournal(paths, 'decision.json', 1024 * 1024)
    return {...report, diagnostics: projectDecision(raw, ctx.master, plan, summary)}
  } catch {
    return {...report, diagnosticsStatus: 'unavailable'}
  }
}

function withMeasurements(summary, paths) {
  physicalDirectory(paths.root, 'BATCH_PREPARE_STAGE', true)
  try {
    const measurements = readBatchMeasurements(paths)
    if (measurements) return {...summary, measurements}
    if (summary.status === 'held') {
      const lastProgress = readLastProgress(paths)
      if (lastProgress) return {...summary, lastProgress}
    }
    return summary
  } catch {
    // The independently settled decision remains useful when diagnostics fail.
    return {...summary, measurementStatus: 'unavailable'}
  }
}

function readRetained(evidence, ref) {
  checkedReference(ref)
  return ownedBlob(join(evidence, ref.path), ref)
}

function json(raw) {
  return JSON.parse(new TextDecoder('utf-8', {fatal: true, ignoreBOM: true}).decode(raw))
}

function validateIndex(index, master) {
  check(isRecord(index) && index.kind === 'guides-batch-collection-index-v1' && origin(index.base?.origin) &&
    digest(index.base.session) && index.base.pins?.master === master && index.base.pins?.trustedTools === master &&
    oid(index.base.pins?.dev) && oid(index.base.pins?.source) && digest(index.base.pins?.toolsetSha256) &&
    digest(index.groupSha256) && noWrites(index) && positive(index.run?.id) &&
    index.run.attempt === 1 && oid(index.run.head) && Array.isArray(index.pages) &&
    index.pages.length > 0 && index.pages.length <= 64, 'BATCH_PREPARE_INDEX')
  let changed = 0
  for (const [i, page] of index.pages.entries()) {
    check(typeof page?.pageId === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(page.pageId) &&
      (i === 0 || index.pages[i - 1].pageId < page.pageId) && ['advance', 'noop'].includes(page.disposition),
      'BATCH_PREPARE_INDEX')
    if (page.disposition === 'advance') changed++
  }
  return changed
}

function validateFrame(frame, index, indexRaw, indexRef, candidate) {
  check(shape(frame, ['manifest', 'documents', 'objects']) && Array.isArray(frame.documents) && Array.isArray(frame.objects) &&
    frame.documents.length > 0 && frame.objects.length > 0 &&
    frame.documents.length <= 7 + 3 * index.pages.length &&
    frame.objects.length <= 5 + 2 * index.pages.filter(page => page.disposition === 'advance').length, 'BATCH_PREPARE_HANDOFF')
  const m = frame.manifest
  const p = index.base.pins
  check(m?.kind === 'guides-batch-compact-handoff-v2' && origin(m.base?.origin) &&
    m.base.session === index.base.session && m.base.pins?.master === p.master && m.base.pins.trustedTools === p.trustedTools &&
    m.base.pins.dev === p.dev && m.base.pins.source === p.source && m.base.pins.toolsetSha256 === p.toolsetSha256 &&
    m.groupSha256 === index.groupSha256 && origin(m.collection?.origin) && digest(m.collection.controlDigest) &&
    sameReference(m.collection.indexRef, indexRef) &&
    m.collection.indexDigest === hash(Buffer.concat([Buffer.from('zdoc/guides-batch/index/v1\n'), indexRaw])) &&
    m.fetch?.run?.id === index.run.id && m.fetch.run.attempt === index.run.attempt && m.fetch.run.head === index.run.head &&
    m.candidate === candidate.candidate && oid(m.candidateTree) && m.toolset?.sha256 === p.toolsetSha256 &&
    m.binding?.digest === candidate.bindingDigest && sameReference(m.binding.ref, candidate.binding) &&
    sameReference(m.plan, candidate.plan) && sameReference(m.proof, candidate.proof) &&
    Array.isArray(m.members) && m.members.length === index.pages.length, 'BATCH_PREPARE_HANDOFF')
  const requiredDocuments = [indexRef, index.closureRef, m.binding.ref, m.plan, m.proof, m.patch, m.qualification?.ref]
  for (const [i, page] of index.pages.entries()) {
    const retained = m.members[i]
    check(retained?.pageId === page.pageId && retained.disposition === page.disposition &&
      checkedReference(retained.report), 'BATCH_PREPARE_HANDOFF_MEMBER')
    requiredDocuments.push(retained.report, retained.context)
  }
  const documents = new Map()
  for (const entry of frame.documents) {
    check(shape(entry, ['ref', 'base64']), 'BATCH_PREPARE_HANDOFF_MEMBER')
    const ref = checkedReference(entry.ref, memberLimit), bytes = decodeMember(entry.base64)
    check(ref.bytes === bytes.length && ref.sha256 === hash(bytes) && !documents.has(ref.sha256),
      'BATCH_PREPARE_HANDOFF_MEMBER')
    documents.set(ref.sha256, {ref, bytes})
  }
  function document(ref) {
    const entry = documents.get(checkedReference(ref, memberLimit).sha256)
    check(entry && sameReference(ref, entry.ref), 'BATCH_PREPARE_HANDOFF_MEMBER')
    return entry.bytes
  }
  for (const ref of requiredDocuments) document(ref)
  const bindingRaw = document(m.binding.ref), binding = json(bindingRaw)
  check(binding?.kind === 'guides-batch-candidate-binding-v1' && sameReference(binding.index?.ref, indexRef) &&
    binding.index.digest === m.collection.indexDigest &&
    sameReference(binding.closure?.ref, index.closureRef) && binding.closure.digest === m.groupSha256 &&
    m.groupSha256 === hash(Buffer.concat([Buffer.from('zdoc/guides-batch/closure/v1\n'), document(index.closureRef)])) &&
    m.binding.digest === hash(Buffer.concat([Buffer.from('zdoc/guides-batch/candidate-binding/v1\n'), bindingRaw])) &&
    sameReference(binding.qualification?.ref, m.qualification.ref) &&
    sameReference(m.qualification.ref, checkedReference(index.qualifierRef)) &&
    Array.isArray(binding.pages) && binding.pages.length === index.pages.length, 'BATCH_PREPARE_HANDOFF_BINDING')
  for (const [i, page] of index.pages.entries()) {
    const row = binding.pages[i], member = m.members[i], context = json(document(member.context))
    check(row?.pageId === page.pageId && row.disposition === page.disposition &&
      sameReference(row.qualifiedReportRef, checkedReference(page.reportRef)) &&
      context?.subject?.kind === 'guides-page' && context.subject.pageId === page.pageId &&
      sameReference(context.reportBlob, member.report), 'BATCH_PREPARE_HANDOFF_MEMBER')
  }
  const objects = new Map()
  for (const entry of frame.objects) {
    check(shape(entry, ['oid', 'type', 'base64']) && oid(entry.oid) &&
      ['commit', 'tree', 'blob'].includes(entry.type) && !objects.has(entry.oid), 'BATCH_PREPARE_HANDOFF_OBJECT')
    const bytes = decodeMember(entry.base64)
    check(createHash('sha1').update(`${entry.type} ${bytes.length}\0`).update(bytes).digest('hex') === entry.oid,
      'BATCH_PREPARE_HANDOFF_OBJECT')
    objects.set(entry.oid, entry.type)
  }
  check(objects.get(m.candidate) === 'commit' && objects.get(m.candidateTree) === 'tree', 'BATCH_PREPARE_HANDOFF_OBJECT')
}

function decodeMember(value) {
  check(typeof value === 'string' && value.length <= Math.ceil(memberLimit / 3) * 4, 'BATCH_PREPARE_HANDOFF_MEMBER')
  const raw = Buffer.from(value, 'base64')
  check(raw.length <= memberLimit && raw.toString('base64') === value, 'BATCH_PREPARE_HANDOFF_MEMBER')
  return raw
}

// The trusted collector is the only producer. Rebind its settled index and
// handoff outside the collector before exposing a file to the upload step.
export function settleBatchPrepare(result, paths, ctx, plan = null) {
  check(isRecord(result) && result.kind === 'guides-batch-collection-v1' && result.observation === 'observed' &&
    noWrites(result) && Array.isArray(result.reasons) && result.reasons.length <= 32 &&
    result.reasons.every(code => typeof code === 'string' && code.length <= 96 && /^[A-Z][0-9A-Z_]*$/.test(code)),
    'BATCH_PREPARE_RESULT')
  if (result.status === 'held' || result.status === 'no-group') {
    check(!Object.hasOwn(result, 'handoff') && !Object.hasOwn(result, 'localCandidate') &&
      (result.status === 'held' ? result.reasons.length > 0 : result.index === null), 'BATCH_PREPARE_RESULT')
    return {status: result.status, reasons: result.reasons}
  }
  const candidate = result.localCandidate
  check(result.status === 'collected' && result.reasons.length === 0 && candidate?.observation === 'observed',
    'BATCH_PREPARE_RESULT')
  physicalDirectory(paths.root, 'BATCH_PREPARE_STAGE', true)
  physicalDirectory(paths.evidence, 'BATCH_PREPARE_EVIDENCE', true)
  physicalDirectory(join(paths.evidence, 'blobs'), 'BATCH_PREPARE_EVIDENCE', true)
  const indexRaw = readRetained(paths.evidence, result.index), index = json(indexRaw)
  const changed = validateIndex(index, ctx.master)
  if (plan) {
    check(index.base.session === plan.session && index.base.pins.dev === plan.devSha &&
      index.base.pins.source === plan.sourceSha, 'BATCH_PREPARE_INDEX')
  }
  const summary = {pageCount: index.pages.length, changeCount: changed}
  if (candidate.status === 'no-change') {
    check(!Object.hasOwn(result, 'handoff') && changed === 0, 'BATCH_PREPARE_RESULT')
    return {status: 'unchanged', ...summary}
  }
  check(candidate.status === 'candidate' && changed > 0 && oid(candidate.candidate) && digest(candidate.bindingDigest),
    'BATCH_PREPARE_RESULT')
  for (const ref of [candidate.binding, candidate.plan, candidate.proof]) checkedReference(ref)
  const raw = readRetained(paths.evidence, result.handoff)
  validateFrame(json(raw), index, indexRaw, result.index, candidate)

  mkdirSync(paths.upload, {mode: 0o700})
  const handoffPath = join(paths.upload, 'handoff.json')
  writeFileSync(handoffPath, raw, {flag: 'wx', mode: 0o600})
  physicalDirectory(paths.upload, 'BATCH_PREPARE_UPLOAD', true)
  const entries = readdirSync(paths.upload)
  check(entries.length === 1 && entries[0] === 'handoff.json' &&
    raw.equals(ownedBlob(handoffPath, result.handoff)), 'BATCH_PREPARE_UPLOAD')
  return {status: 'prepared', ...summary, handoffPath, handoffSha256: result.handoff.sha256}
}

export function collectorEnvironment(env) {
  check(validText(env.GH_TOKEN) && env.GH_TOKEN.length > 0, 'BATCH_PREPARE_TOKEN')
  const extra = Object.fromEntries(shardContextKeys.filter(key => env[key] !== undefined && env[key] !== '').map(key => [key, env[key]]))
  const rawTocSource = env.GUIDES_TOC_SOURCE === undefined ? '' : String(env.GUIDES_TOC_SOURCE).trim()
  if (rawTocSource !== '') check(rawTocSource === 'git' || rawTocSource === 'feishu', 'BATCH_PREPARE_CONTEXT')
  return {...fixedEnvironment, ...Object.fromEntries(contextKeys.map(key => [key, env[key]])), ...extra,
    ...(rawTocSource !== '' ? {GUIDES_TOC_SOURCE: rawTocSource} : {}), GH_TOKEN: env.GH_TOKEN}
}

export const batchCollectorTimeoutMs = 245 * 60000
const safeProgressLine = /^\[batch-progress\] (?:phase=[a-z-]+ elapsed=\d+\.\ds done=\d+ total=(?:\d+|pending)|page=\d+ total=\d+ id=[a-z0-9-]+ elapsed=\d+\.\ds wall=\d+\.\dm|shard=\d+ of=\d+ (?:page=\d+ total=\d+ id=[a-z0-9-]+ elapsed=\d+\.\ds wall=\d+\.\dm|done=\d+ total=\d+ wall=\d+\.\dm|toolset-mismatch sections=(?:runtime|repo|deps|lookupScopes|resolutions|digest)(?:,(?:runtime|repo|deps|lookupScopes|resolutions|digest)){0,4}))$/
const maxForwardedProgressLines = 10_000

export function forwardBatchProgressStream(stream, write = line => process.stderr.write(line)) {
  if (!stream) return
  let pending = '', overflow = false, forwarded = 0
  const emit = line => {
    if (forwarded >= maxForwardedProgressLines) return
    const clean = line.endsWith('\r') ? line.slice(0, -1) : line
    if (!safeProgressLine.test(clean)) return
    forwarded++
    try { write(`${clean}\n`) } catch { /* best-effort operator telemetry */ }
  }
  stream.on('error', () => {})
  stream.setEncoding('utf8')
  stream.on('data', chunk => {
    const parts = String(chunk).split('\n')
    for (let i = 0; i < parts.length; i++) {
      const isComplete = i < parts.length - 1
      if (!overflow) {
        pending += parts[i]
        if (pending.length > 4096) {
          pending = ''
          overflow = true
        }
      }
      if (isComplete) {
        if (!overflow) emit(pending)
        pending = ''
        overflow = false
      }
    }
  })
  stream.on('end', () => {
    if (!overflow && pending) emit(pending)
    pending = ''
    overflow = false
  })
}

function collect(env, workspace) {
  return new Promise((resolveResult, reject) => {
    const worker = fork(script, [], {cwd: workspace, env: collectorEnvironment(env), execArgv: [],
      stdio: ['ignore', 'ignore', 'pipe', 'ipc'], timeout: batchCollectorTimeoutMs, killSignal: 'SIGKILL'})
    forwardBatchProgressStream(worker.stderr)
    let result, messages = 0
    worker.on('message', message => {
      messages++
      if (messages === 1 && typeof message === 'string' && Buffer.byteLength(message) <= resultLimit) result = message
    })
    worker.once('error', reject)
    worker.once('close', code => {
      if (code === 0 && messages === 1 && result !== undefined) resolveResult(result)
      else reject(Error('BATCH_PREPARE_COLLECTOR'))
    })
  }).then(jsonText => JSON.parse(jsonText))
}

async function collectInternal(paths, env, ctx, plan) {
  const require = createRequire(import.meta.url)
  const {loadTypeScript} = require('../../lib/load-typescript.js')
  const {prepareObservedBatchHandoff, prepareObservedShardedBatchHandoff} = loadTypeScript(
    join(paths.workspace, 'packages/docs-tooling/src/shared-docs/adapters/updates/batch-collection.ts'))
  let value
  if (plan) {
    const shardsDir = shardStageDirectory(env, ctx)
    physicalDirectory(shardsDir, 'BATCH_PREPARE_SHARD_STAGE', true)
    const shardTars = []
    for (let i = 0; i < plan.shardCount; i++) {
      const tarPath = join(shardsDir, `shard-${i}.tar`)
      const stat = lstatSync(tarPath)
      check(stat.isFile() && stat.uid === process.getuid() && stat.nlink === 1 && (stat.mode & 0o077) === 0 &&
        positive(stat.size) && stat.size <= shardArchiveLimit, 'BATCH_PREPARE_SHARD_STAGE')
      shardTars.push(tarPath)
    }
    value = await prepareObservedShardedBatchHandoff({
      sourceRepository: paths.source, out: paths.evidence,
      session: plan.session, devSha: plan.devSha, sourceSha: plan.sourceSha,
      shardCount: plan.shardCount, shardTars,
    })
  } else {
    value = await prepareObservedBatchHandoff({sourceRepository: paths.source, out: paths.evidence})
  }
  const result = JSON.stringify(value)
  check(Buffer.byteLength(result) <= resultLimit, 'BATCH_PREPARE_RESULT_LIMIT')
  await new Promise((resolveSend, reject) => process.send(result, error => error ? reject(error) : resolveSend()))
  process.disconnect()
}

export function formatBatchDecision(summary) {
  // Only use the counts and reason codes validated by settleBatchPrepare.
  switch (summary.status) {
    case 'held': return 'Batch held. No PR was prepared. ' + [...new Set(summary.reasons)].slice(0, 10).join(', ')
    case 'no-group': return 'No group qualified for an upstream update.'
    case 'unchanged': return `All ${summary.pageCount} checked pages are up to date.`
    case 'prepared': return `Prepared ${summary.changeCount} changes across ${summary.pageCount} checked pages. Check the writer job for PR status.`
    default: throw Error('BATCH_PREPARE_RESULT')
  }
}

function workflowOutputPath(env, summary = false) {
  const path = summary ? env.GITHUB_STEP_SUMMARY : env.GITHUB_OUTPUT
  const prefix = summary ? '/step_summary_' : '/set_output_'
  const commandRoot = join(env.RUNNER_TEMP, '_runner_file_commands')
  physicalDirectory(commandRoot, 'BATCH_PREPARE_WORKFLOW_OUTPUT')
  check(validText(path) && path.startsWith(commandRoot + prefix) && !relative(commandRoot, path).includes('/') &&
    realpathSync(path) === path, 'BATCH_PREPARE_WORKFLOW_OUTPUT')
  const stat = lstatSync(path)
  check(stat.isFile() && stat.uid === process.getuid() && stat.nlink === 1 && (stat.mode & 0o022) === 0,
    'BATCH_PREPARE_WORKFLOW_OUTPUT')
  return path
}

async function main(env) {
  check(process.argv.length === 2, 'BATCH_PREPARE_ARGUMENTS')
  const ctx = prepareContext(env), paths = preparePaths(env, ctx), plan = parseShardPlan(env)
  if (process.send) {
    await collectInternal(paths, env, ctx, plan)
    return
  }
  verifyStores(paths, ctx, plan)
  const output = workflowOutputPath(env)
  let shardsDir, collected
  try {
    if (plan) shardsDir = await stageAuthenticatedShards(env, ctx, plan)
    collected = await collect(env, paths.workspace)
  } finally {
    if (shardsDir) rmSync(shardsDir, {recursive: true, force: true})
  }
  const result = settleBatchPrepare(collected, paths, ctx, plan)
  const {handoffPath, handoffSha256, ...summary} = result
  const report = batchDecisionSummary(summary, paths, ctx, plan)
  writeFileSync(join(paths.root, 'summary.json'), JSON.stringify(report) + '\n', {flag: 'wx', mode: 0o600})
  let values = 'status=' + result.status + '\n'
  if (result.status === 'prepared') values += `handoff_path=${handoffPath}\nhandoff_sha256=${handoffSha256}\n`
  check(workflowOutputPath(env) === output, 'BATCH_PREPARE_WORKFLOW_OUTPUT')
  appendFileSync(output, values, {flag: constants.O_WRONLY | constants.O_APPEND | constants.O_NOFOLLOW | constants.O_NONBLOCK})
  const decision = formatBatchDecision(summary)
  if (summary.status === 'held') console.warn('::warning::' + decision)
  if (env.GITHUB_STEP_SUMMARY) {
    appendFileSync(workflowOutputPath(env, true), formatPreparation(report, env.GITHUB_EVENT_NAME === 'workflow_dispatch'),
      {flag: constants.O_WRONLY | constants.O_APPEND | constants.O_NOFOLLOW | constants.O_NONBLOCK})
  }
  console.log(JSON.stringify(summary))
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    await main(process.env)
  } catch (error) {
    const code = typeof error?.message === 'string' && /^BATCH_PREPARE_[A-Z_]+$/.test(error.message)
      ? error.message : 'BATCH_PREPARE_FAILED'
    console.error(code)
    process.exitCode = 1
  }
}
