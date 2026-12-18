// Write-only Promotion PR creator for shared-docs-promote-guides.yml.
// Uses Node.js built-ins only — zero package dependencies, zero untrusted code execution,
// and zero `git push` (uses GitHub Git Data API with minimal contents: write + pull-requests: write).
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { deploymentSummary, inlineReason, readCurrentUat } from './deployment.mjs'
import { inflateRawSync } from 'node:zlib'
import publisher from '../../../packages/docs-tooling/src/shared-docs/adapters/updates/git-publisher.cjs'

const REPO = 'zilliztech/zdoc'
const REPO_ID = 660446555
const WORKFLOW_PATH = '.github/workflows/shared-docs-promote-guides.yml'
const BRANCH_PREFIX = 'shared-docs-promote/guides-'
const EXPECTED_MEMBERS = [
  'promotion-handoff.json',
  'promotion-preview.json',
  'promotion-result.json',
  'promotion.patch',
]
const PATCH_FILE_RE = /^shared-docs\/guides\/pages\/([a-z0-9]+(?:-[a-z0-9]+)*)\/(lock|page)\.yaml$/
const DIFF_HEADER_RE = /^diff --git a\/(\S+) b\/(\S+)$/
const INDEX_HEADER_RE = /^index [0-9a-f]{40}\.\.[0-9a-f]{40} 100(?:644|755)$/
const HUNK_HEADER_RE = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(?: .*)?$/
const LOCK_CURRENT_LINE_RE = /^current:[ \t]*(?:([0-9a-f]{40})|'([0-9a-f]{40})'|"([0-9a-f]{40})")[ \t]*(?:#[^\r\n]*)?$/gm
const LOCK_NEXT_LINE_RE = /^next:[ \t]*(?:([0-9a-f]{40})|'([0-9a-f]{40})'|"([0-9a-f]{40})")[ \t]*(?:#[^\r\n]*)?$/gm
const SHA40_RE = /^[0-9a-f]{40}$/
const SHA64_RE = /^[0-9a-f]{64}$/
const ALLOWED_PERMISSIONS = new Set(['admin', 'maintain', 'write'])
const ALLOWED_OBSERVATIONS = new Set(['uat-evidence', 'jenkins-direct', 'github-deployment'])
const MAX_ARCHIVE_BYTES = 4 * 1024 * 1024
const MAX_MEMBER_BYTES = 2 * 1024 * 1024
const MAX_OPEN_PULL_PAGES = 10

const sha256 = data => createHash('sha256').update(data).digest('hex')
const serialize = value => JSON.stringify(value, null, 2) + '\n'
const isOid = value => typeof value === 'string' && SHA40_RE.test(value) && !/^0+$/.test(value)

function need(condition, message) {
  if (!condition) throw new Error(message)
}

function positiveInt(value, label) {
  const n = Number(value)
  need(Number.isSafeInteger(n) && n > 0 && String(n) === String(value), `Invalid ${label}`)
  return n
}

export function parseZip(buffer) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer)
  need(buf.length >= 22 && buf.length <= MAX_ARCHIVE_BYTES, 'ZIP archive size out of bounds')
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i
      break
    }
  }
  need(eocd >= 0, 'Invalid ZIP end-of-central-directory record')
  const diskNum = buf.readUInt16LE(eocd + 4)
  const centralDisk = buf.readUInt16LE(eocd + 6)
  const diskEntries = buf.readUInt16LE(eocd + 8)
  const totalEntries = buf.readUInt16LE(eocd + 10)
  const centralSize = buf.readUInt32LE(eocd + 12)
  const centralOffset = buf.readUInt32LE(eocd + 16)
  need(diskNum === 0 && centralDisk === 0 && diskEntries === totalEntries, 'Multi-disk ZIP archives are unsupported')
  need(totalEntries > 0 && totalEntries <= 16, 'Unexpected ZIP entry count')
  need(centralOffset + centralSize <= eocd, 'Invalid ZIP central directory bounds')

  const entries = new Map()
  let cursor = centralOffset
  for (let i = 0; i < totalEntries; i++) {
    need(cursor + 46 <= centralOffset + centralSize && buf.readUInt32LE(cursor) === 0x02014b50, 'Invalid ZIP central directory entry')
    const centralFlags = buf.readUInt16LE(cursor + 8)
    const method = buf.readUInt16LE(cursor + 10)
    const compressedSize = buf.readUInt32LE(cursor + 20)
    const uncompressedSize = buf.readUInt32LE(cursor + 24)
    const nameLen = buf.readUInt16LE(cursor + 28)
    const extraLen = buf.readUInt16LE(cursor + 30)
    const commentLen = buf.readUInt16LE(cursor + 32)
    const extAttr = buf.readUInt32LE(cursor + 38)
    const localOffset = buf.readUInt32LE(cursor + 42)
    need((centralFlags & 1) === 0, 'Encrypted ZIP entries are unsupported')
    need(((extAttr >>> 16) & 0o170000) !== 0o120000, 'ZIP symlink entries are unsupported')
    need(uncompressedSize <= MAX_MEMBER_BYTES && compressedSize <= MAX_ARCHIVE_BYTES, 'ZIP member exceeds size limit')
    const name = buf.subarray(cursor + 46, cursor + 46 + nameLen).toString('utf8')
    need(name.length > 0 && !name.includes('/') && !name.includes('\\') && name !== '.' && name !== '..' && !entries.has(name),
      `Unsafe or duplicate ZIP member name: ${name}`)
    cursor += 46 + nameLen + extraLen + commentLen

    need(localOffset + 30 <= centralOffset && buf.readUInt32LE(localOffset) === 0x04034b50, 'Invalid ZIP local file header')
    const localFlags = buf.readUInt16LE(localOffset + 6)
    const localMethod = buf.readUInt16LE(localOffset + 8)
    const localNameLen = buf.readUInt16LE(localOffset + 26)
    const localExtraLen = buf.readUInt16LE(localOffset + 28)
    need((localFlags & 1) === 0, 'Encrypted ZIP local entries are unsupported')
    need(localMethod === method, `ZIP local/central method mismatch: ${name}`)
    need(localOffset + 30 + localNameLen <= centralOffset, 'ZIP local filename out of bounds')
    const localName = buf.subarray(localOffset + 30, localOffset + 30 + localNameLen).toString('utf8')
    need(localName === name, `ZIP local/central filename mismatch: ${name}`)

    const dataStart = localOffset + 30 + localNameLen + localExtraLen
    const dataEnd = dataStart + compressedSize
    need(dataEnd <= centralOffset, 'ZIP member data out of bounds')
    const slice = buf.subarray(dataStart, dataEnd)
    let raw
    if (method === 0) {
      raw = Buffer.from(slice)
    } else if (method === 8) {
      raw = inflateRawSync(slice, { maxOutputLength: MAX_MEMBER_BYTES })
    } else {
      throw new Error(`Unsupported ZIP compression method: ${method}`)
    }
    need(raw.length === uncompressedSize, `ZIP member length mismatch: ${name}`)
    entries.set(name, raw)
  }
  return entries
}

export function validateWriterContext(env) {
  need(env.GITHUB_ACTIONS === 'true', 'GITHUB_ACTIONS must be true')
  need(env.GITHUB_SERVER_URL === 'https://github.com', 'GITHUB_SERVER_URL must be https://github.com')
  need(env.GITHUB_API_URL === 'https://api.github.com', 'GITHUB_API_URL must be https://api.github.com')
  need(env.GITHUB_REPOSITORY === REPO && env.GITHUB_REPOSITORY_ID === String(REPO_ID), 'Untrusted repository context')
  need(env.GITHUB_REF === 'refs/heads/master' && env.GITHUB_REF_PROTECTED === 'true', 'Promotion PR writer requires protected master')
  need(env.GITHUB_EVENT_NAME === 'workflow_dispatch', 'Promotion PR writer requires workflow_dispatch')
  need(isOid(env.GITHUB_SHA) && env.GITHUB_WORKFLOW_SHA === env.GITHUB_SHA, 'Workflow SHA must match GITHUB_SHA')
  need(env.GITHUB_WORKFLOW_REF === `${REPO}/${WORKFLOW_PATH}@refs/heads/master`, 'Untrusted workflow ref')
  need(env.GITHUB_JOB === 'open_promotion_pr' && env.GITHUB_RUN_ATTEMPT === '1', 'Untrusted job or attempt')
  need(typeof env.GITHUB_ACTOR === 'string' && /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(env.GITHUB_ACTOR), 'Invalid GITHUB_ACTOR')
  need(ALLOWED_OBSERVATIONS.has(env.PROMOTION_SOURCE), 'Missing or invalid promotion evidence source')
  const publication = JSON.parse(env.PROMOTION_PUBLICATION || 'null')
  need(['git', 'fetch'].includes(publication?.kind) && Number.isSafeInteger(publication.runId) && publication.runId > 0 &&
    isOid(publication.headSha) && isOid(publication.enCommitSha) && isOid(publication.masterSha) &&
    Number.isSafeInteger(publication.actorId) && publication.actorId > 0 && Number.isSafeInteger(publication.scanStartMs) &&
    Array.isArray(publication.artifacts) && SHA64_RE.test(publication.resultSha256),
    'Missing or invalid English publication proof')
  const artifactDigest = String(env.HANDOFF_ARTIFACT_DIGEST ?? '')
  const handoffSha256 = String(env.HANDOFF_SHA256 ?? '')
  need(SHA64_RE.test(artifactDigest), 'Invalid HANDOFF_ARTIFACT_DIGEST')
  need(SHA64_RE.test(handoffSha256), 'Invalid HANDOFF_SHA256')
  return {
    master: env.GITHUB_SHA,
    expectedObservation: env.PROMOTION_SOURCE,
    publication,
    uatBotId: env.GUIDES_UAT_BOT_ID,
    run: positiveInt(env.GITHUB_RUN_ID, 'GITHUB_RUN_ID'),
    attempt: 1,
    actor: env.GITHUB_ACTOR,
    artifactId: positiveInt(env.HANDOFF_ARTIFACT_ID, 'HANDOFF_ARTIFACT_ID'),
    artifactDigest,
    handoffSha256,
  }
}

/**
 * Strict line-by-line unified git-diff verifier.
 * Tracks hunk line counts so every non-hunk line is authenticated strictly against the active file.
 */
export function verifyPatchScope(patchText, expectedPages) {
  need(typeof patchText === 'string' && patchText.length > 0 && !patchText.includes('\0'),
    'Promotion patch must be a non-empty UTF-8 diff')
  const rawLines = patchText.split('\n')
  if (rawLines.length > 0 && rawLines[rawLines.length - 1] === '') rawLines.pop()
  need(rawLines.length > 0, 'Promotion patch contains no lines')

  const expectedSet = new Set(expectedPages)
  const seenPaths = new Set()
  const lockPages = new Set()
  let activePath = null
  let sawMinus = false
  let sawPlus = false
  let sawHunkForFile = false
  let oldRemaining = 0
  let newRemaining = 0

  for (const line of rawLines) {
    if (oldRemaining > 0 || newRemaining > 0) {
      if (line === '\\ No newline at end of file') continue
      const prefix = line[0]
      if (prefix === ' ') {
        need(oldRemaining > 0 && newRemaining > 0, 'Promotion patch hunk context exceeds declared line count')
        oldRemaining--
        newRemaining--
      } else if (prefix === '-') {
        need(oldRemaining > 0, 'Promotion patch hunk deletion exceeds declared line count')
        oldRemaining--
      } else if (prefix === '+') {
        need(newRemaining > 0, 'Promotion patch hunk addition exceeds declared line count')
        newRemaining--
      } else {
        throw new Error(`Unexpected hunk line in promotion patch: ${line.slice(0, 80)}`)
      }
      continue
    }

    if (line === '\\ No newline at end of file') {
      need(sawHunkForFile, 'Unexpected no-newline marker outside hunk')
      continue
    }
    if (line.startsWith('diff ')) {
      if (activePath !== null) {
        need(sawMinus && sawPlus && sawHunkForFile, `Incomplete diff section for ${activePath}`)
      }
      const match = DIFF_HEADER_RE.exec(line)
      need(match, `Promotion patch contains invalid diff header: ${line.slice(0, 120)}`)
      const [, aPath, bPath] = match
      need(aPath === bPath, `Promotion patch path mismatch: ${aPath}`)
      const scope = PATCH_FILE_RE.exec(aPath)
      need(scope && expectedSet.has(scope[1]), `Promotion patch modifies unauthorized path: ${aPath}`)
      need(!seenPaths.has(aPath), `Duplicate file entry in promotion patch: ${aPath}`)
      seenPaths.add(aPath)
      if (scope[2] === 'lock') lockPages.add(scope[1])
      activePath = aPath
      sawMinus = false
      sawPlus = false
      sawHunkForFile = false
      continue
    }
    if (line.startsWith('index ')) {
      need(activePath !== null && !sawMinus && !sawPlus && INDEX_HEADER_RE.test(line),
        `Promotion patch contains unsupported index header: ${line.slice(0, 120)}`)
      continue
    }
    if (line.startsWith('--- ')) {
      need(activePath !== null && !sawMinus && !sawPlus && line === `--- a/${activePath}`,
        `Promotion patch contains unexpected source header: ${line.slice(0, 120)}`)
      sawMinus = true
      continue
    }
    if (line.startsWith('+++ ')) {
      need(activePath !== null && sawMinus && !sawPlus && line === `+++ b/${activePath}`,
        `Promotion patch contains unexpected target header: ${line.slice(0, 120)}`)
      sawPlus = true
      continue
    }
    if (line.startsWith('@@ ')) {
      need(activePath !== null && sawMinus && sawPlus, 'Promotion patch hunk header appeared before file headers')
      const hunk = HUNK_HEADER_RE.exec(line)
      need(hunk, `Promotion patch contains malformed hunk header: ${line.slice(0, 120)}`)
      oldRemaining = hunk[2] === undefined ? 1 : Number(hunk[2])
      newRemaining = hunk[4] === undefined ? 1 : Number(hunk[4])
      need(Number.isSafeInteger(oldRemaining) && Number.isSafeInteger(newRemaining) && (oldRemaining > 0 || newRemaining > 0),
        'Promotion patch hunk line counts are invalid')
      sawHunkForFile = true
      continue
    }
    throw new Error(`Promotion patch contains forbidden or unrecognized header/content: ${line.slice(0, 120)}`)
  }

  need(oldRemaining === 0 && newRemaining === 0, 'Promotion patch ended mid-hunk')
  need(activePath !== null && sawMinus && sawPlus && sawHunkForFile, 'Promotion patch contains no complete file diff')
  for (const page of expectedPages) need(lockPages.has(page), `Missing lock.yaml edit for ${page}`)
  return [...seenPaths].sort()
}

async function readBoundedBody(response, limit = MAX_ARCHIVE_BYTES) {
  if (!response.body) {
    const data = Buffer.from(await response.arrayBuffer())
    need(data.length <= limit, 'GitHub API response exceeds size limit')
    return data
  }
  const chunks = []
  let total = 0
  for await (const chunk of response.body) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    total += buf.length
    if (total > limit) {
      try { await response.body.cancel?.() } catch { /* best-effort stream cancel */ }
      throw new Error('GitHub API response exceeds size limit')
    }
    chunks.push(buf)
  }
  return Buffer.concat(chunks, total)
}

export function createGitHubApi(token, { fetchImpl = globalThis.fetch } = {}) {
  need(typeof token === 'string' && token.length > 0, 'GH_TOKEN is required')
  async function request(path, { method = 'GET', body, expectedStatus = 200, binary = false, allowNotFound = false } = {}) {
    need(path.startsWith('/'), 'API path must start with /')
    const url = new URL(`https://api.github.com/repos/${REPO}${path}`)
    const headers = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
    }
    if (body !== undefined) headers['Content-Type'] = 'application/json'

    if (binary) {
      need(method === 'GET' && body === undefined, 'Binary downloads require GET without body')
      const redirectResp = await fetchImpl(url, {
        method: 'GET',
        headers,
        redirect: 'manual',
        signal: AbortSignal.timeout(30_000),
      })
      need(redirectResp.status === 302, `Expected HTTP 302 redirect for artifact download ${path}, got ${redirectResp.status}`)
      const location = redirectResp.headers?.get?.('location')
      need(typeof location === 'string' && location.length > 0, 'Missing Location header on artifact download redirect')
      let targetUrl
      try {
        targetUrl = new URL(location)
      } catch {
        throw new Error('Invalid artifact download redirect URL')
      }
      need(
        targetUrl.protocol === 'https:' &&
        targetUrl.hostname !== 'api.github.com' &&
        !targetUrl.username &&
        !targetUrl.password,
        `Unsafe artifact download redirect target: ${targetUrl.protocol}//${targetUrl.hostname}`,
      )
      // Fetch the signed artifact URL with NO Authorization header and NO further redirects.
      const downloadResp = await fetchImpl(targetUrl, {
        method: 'GET',
        redirect: 'error',
        signal: AbortSignal.timeout(30_000),
      })
      need(downloadResp.status === 200, `Artifact blob download failed with HTTP ${downloadResp.status}`)
      const data = await readBoundedBody(downloadResp, MAX_ARCHIVE_BYTES)
      return { status: downloadResp.status, data }
    }

    const response = await fetchImpl(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
    })
    if (allowNotFound && response.status === 404) return { status: 404, data: null }
    need(response.status === expectedStatus, `GitHub API ${method} ${path} failed with HTTP ${response.status}`)
    const raw = await readBoundedBody(response, MAX_ARCHIVE_BYTES)
    return { status: response.status, data: JSON.parse(raw.toString('utf8')) }
  }
  return { request }
}

export async function verifyActorWritePermission(api, actor) {
  const { data } = await api.request(`/collaborators/${encodeURIComponent(actor)}/permission`)
  need(data && ALLOWED_PERMISSIONS.has(data.permission),
    `Actor ${actor} lacks write permission on ${REPO} (observed: ${data?.permission ?? 'none'})`)
  return data.permission
}

export async function authenticatePromotionHandoff(api, ctx) {
  const [{ data: run }, { data: jobs }, { data: artifacts }] = await Promise.all([
    api.request(`/actions/runs/${ctx.run}/attempts/1`),
    api.request(`/actions/runs/${ctx.run}/attempts/1/jobs?per_page=100`),
    api.request(`/actions/runs/${ctx.run}/artifacts?per_page=100`),
  ])
  need(
    run.id === ctx.run && run.run_attempt === 1 && run.head_sha === ctx.master && run.head_branch === 'master' &&
    run.event === 'workflow_dispatch' && run.status === 'in_progress' && run.path === WORKFLOW_PATH &&
    run.repository?.id === REPO_ID && run.head_repository?.id === REPO_ID,
    'Promotion workflow run identity mismatch',
  )
  need(jobs.total_count === jobs.jobs.length && jobs.total_count <= 100, 'Incomplete job inventory')
  for (const name of ['prepare_promotion', 'authenticate_publication']) {
    const matches = jobs.jobs.filter(job => job.name === name)
    need(matches.length === 1 && matches[0].run_id === ctx.run && matches[0].run_attempt === 1 &&
      matches[0].head_sha === ctx.master && matches[0].status === 'completed' && matches[0].conclusion === 'success',
      `${name} job is not authenticated as succeeded`)
  }
  need(artifacts.total_count === artifacts.artifacts.length && artifacts.total_count <= 100, 'Incomplete artifact inventory')
  const expectedName = `shared-guides-promotion-handoff-${ctx.run}-1`
  const matches = artifacts.artifacts.filter(item => item.name === expectedName)
  need(matches.length === 1, `Missing or ambiguous handoff artifact ${expectedName}`)
  const artifact = matches[0]
  need(
    artifact.id === ctx.artifactId && artifact.expired === false &&
    artifact.digest === `sha256:${ctx.artifactDigest}` &&
    artifact.size_in_bytes > 0 && artifact.size_in_bytes <= MAX_ARCHIVE_BYTES &&
    artifact.workflow_run?.id === ctx.run && artifact.workflow_run?.head_sha === ctx.master &&
    artifact.workflow_run?.head_branch === 'master' &&
    artifact.workflow_run?.repository_id === REPO_ID && artifact.workflow_run?.head_repository_id === REPO_ID,
    'Handoff artifact metadata or digest mismatch',
  )

  const { data: zipBytes } = await api.request(`/actions/artifacts/${artifact.id}/zip`, { binary: true })
  need(zipBytes.length === artifact.size_in_bytes && sha256(zipBytes) === ctx.artifactDigest, 'Downloaded handoff ZIP digest mismatch')
  const members = parseZip(zipBytes)
  need([...members.keys()].sort().join(',') === EXPECTED_MEMBERS.join(','), 'Unexpected handoff archive membership')

  const handoffBytes = members.get('promotion-handoff.json')
  const previewBytes = members.get('promotion-preview.json')
  const resultBytes = members.get('promotion-result.json')
  const patchBytes = members.get('promotion.patch')

  need(sha256(handoffBytes) === ctx.handoffSha256, 'promotion-handoff.json digest mismatch')
  const handoff = JSON.parse(handoffBytes.toString('utf8'))
  const result = JSON.parse(resultBytes.toString('utf8'))
  const patchText = patchBytes.toString('utf8')

  need(handoff.schemaVersion === 1 && handoff.workflowPath === WORKFLOW_PATH, 'Invalid handoff metadata')
  need(handoff.runId === ctx.run && handoff.runAttempt === 1 && handoff.actor === ctx.actor, 'Handoff run or actor binding mismatch')
  need(handoff.masterSha === ctx.master && result.baseline?.master === ctx.master, 'Handoff master SHA mismatch')
  need(result.status === 'prepared', 'Promotion result is not in prepared status')
  need(
    ALLOWED_OBSERVATIONS.has(result.observation) && result.observation === ctx.expectedObservation &&
    handoff.observation === result.observation &&
    handoff.build === result.build,
    'Handoff observation or build mismatch',
  )
  const expectedDeploymentStatus = result.observation === 'jenkins-direct' ? 'build-validated' : 'record-validated'
  need(result.deployment?.status === expectedDeploymentStatus,
    `Promotion result deployment is not authenticated (${result.deployment?.status ?? 'missing'})`)
  need(sha256(previewBytes) === handoff.previewSha256 && handoff.previewSha256 === result.previewSha256, 'Preview digest mismatch')
  need(sha256(resultBytes) === handoff.resultSha256, 'Result digest mismatch')
  need(ctx.publication.resultSha256 === handoff.resultSha256 && isOid(handoff.devSha) &&
    handoff.devSha === result.baseline.dev && handoff.upstreamSha === result.baseline.upstream,
    'Promotion result or baseline differs from the authenticated English publication')
  need(sha256(patchBytes) === handoff.patchSha256 && handoff.patchSha256 === result.patchSha256, 'Patch digest mismatch')
  if (result.observation === 'github-deployment') {
    const preview = JSON.parse(previewBytes.toString('utf8'))
    need(handoff.source === 'github' && result.build === result.deployment.record?.jenkinsBuildIdentity &&
      preview.status === 'preview' && preview.observation === result.observation && preview.build === result.build &&
      isDeepStrictEqual(preview.deployment, result.deployment) && isDeepStrictEqual(preview.baseline, result.baseline),
      'Inconsistent GitHub deployment handoff')
  }
  need(Array.isArray(result.selected) && result.selected.length > 0, 'No selected pages in promotion result')
  need(JSON.stringify(handoff.selectedPages) === JSON.stringify(result.selected), 'Selected pages mismatch between handoff and result')

  const touchedPaths = verifyPatchScope(patchText, result.selected)
  need(JSON.stringify(handoff.touchedPaths) === JSON.stringify(touchedPaths), 'Touched paths mismatch between handoff and patch')
  return { handoff, result, patchText, touchedPaths }
}

export async function checkSinglePrAndBaseline(api, ctx, branchName) {
  const { data: masterRef } = await api.request('/git/ref/heads/master')
  if (masterRef?.object?.sha !== ctx.master) {
    return { ok: false, reason: 'MASTER_DRIFTED' }
  }
  const openPulls = []
  for (let page = 1; page <= MAX_OPEN_PULL_PAGES; page++) {
    const { data: batch } = await api.request(`/pulls?state=open&per_page=100&page=${page}`)
    need(Array.isArray(batch), 'Invalid open PR list response')
    openPulls.push(...batch)
    if (batch.length < 100) break
    if (page === MAX_OPEN_PULL_PAGES) {
      return { ok: false, reason: 'OPEN_PULLS_SCAN_LIMIT' }
    }
  }
  const existingPromotionPr = openPulls.find(
    pr => pr.head?.repo?.id === REPO_ID && pr.base?.ref === 'master' &&
      typeof pr.head?.ref === 'string' && pr.head.ref.startsWith(BRANCH_PREFIX),
  )
  if (existingPromotionPr) {
    return { ok: false, reason: `OPEN_PROMOTION_PR_${existingPromotionPr.number}` }
  }
  const branchCheck = await api.request(`/git/ref/heads/${branchName}`, { allowNotFound: true })
  if (branchCheck.status !== 404) {
    return { ok: false, reason: 'PROMOTION_BRANCH_EXISTS' }
  }
  return { ok: true }
}

function collectRegularFiles(rootDir, currentDir = rootDir, found = []) {
  for (const name of readdirSync(currentDir)) {
    const full = join(currentDir, name)
    const stat = lstatSync(full)
    need(!stat.isSymbolicLink(), `Unexpected symlink created by patch: ${relative(rootDir, full)}`)
    if (stat.isDirectory()) {
      collectRegularFiles(rootDir, full, found)
    } else {
      need(stat.isFile(), `Unexpected non-regular file created by patch: ${relative(rootDir, full)}`)
      found.push(relative(rootDir, full).replaceAll('\\', '/'))
    }
  }
  return found
}

function verifyExactPromotedLock(content, expectedPin, pageId) {
  const currents = [...content.matchAll(LOCK_CURRENT_LINE_RE)].map(m => m[1] || m[2] || m[3])
  const nexts = [...content.matchAll(LOCK_NEXT_LINE_RE)].map(m => m[1] || m[2] || m[3])
  need(currents.length === 1 && currents[0] === expectedPin,
    `Patched lock.yaml current pin mismatch for ${pageId}`)
  need(nexts.length === 1 && nexts[0] === expectedPin,
    `Patched lock.yaml next pin mismatch for ${pageId}`)
}

export function applyPatchInScratch(workspace, masterSha, patchText, touchedPaths, result) {
  const safeEnv = {
    PATH: '/usr/bin:/bin',
    LC_ALL: 'C',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_NO_REPLACE_OBJECTS: '1',
    GIT_TERMINAL_PROMPT: '0',
    GIT_ALLOW_PROTOCOL: '',
  }
  const git = (cwd, args) => execFileSync('git', ['-C', cwd, '-c', 'core.hooksPath=/dev/null', ...args], {
    env: safeEnv,
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  })
  need(git(workspace, ['rev-parse', 'HEAD']).trim() === masterSha, 'Workspace HEAD does not match pinned masterSha')
  const scratch = mkdtempSync(join(tmpdir(), 'shared-guides-promote-apply-'))
  try {
    for (const relPath of touchedPaths) {
      const original = execFileSync('git', ['-C', workspace, '-c', 'core.hooksPath=/dev/null', 'show', `${masterSha}:${relPath}`], {
        env: safeEnv,
        maxBuffer: 4 * 1024 * 1024,
      })
      const target = join(scratch, relPath)
      mkdirSync(dirname(target), { recursive: true })
      writeFileSync(target, original, { flag: 'wx' })
    }
    const patchFile = join(scratch, '.promotion.patch')
    writeFileSync(patchFile, patchText, { flag: 'wx' })
    git(scratch, ['apply', '--check', '--', patchFile])
    git(scratch, ['apply', '--', patchFile])

    // Walk scratch recursively and prove no symlinks, extra files, or missing files exist.
    const actualFiles = collectRegularFiles(scratch).sort()
    const expectedFiles = [...touchedPaths, '.promotion.patch'].sort()
    need(JSON.stringify(actualFiles) === JSON.stringify(expectedFiles),
      `Scratch file set after git apply differs from authorized paths: ${actualFiles.join(', ')}`)

    const updated = []
    for (const relPath of touchedPaths) {
      const raw = readFileSync(join(scratch, relPath))
      const content = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(raw)
      need(Buffer.from(content, 'utf8').equals(raw), `Non-UTF-8 patched file: ${relPath}`)
      const lockMatch = /^shared-docs\/guides\/pages\/([^/]+)\/lock\.yaml$/.exec(relPath)
      if (lockMatch) {
        const pageCheck = result.pages.find(item => item.page === lockMatch[1])
        need(pageCheck?.lock?.to?.current && pageCheck.lock.to.current === pageCheck.lock.to.next,
          `Missing expected lock transition for ${lockMatch[1]}`)
        verifyExactPromotedLock(content, pageCheck.lock.to.current, lockMatch[1])
      }
      updated.push({ path: relPath, content })
    }
    return updated
  } finally {
    rmSync(scratch, { recursive: true, force: true })
  }
}

export function buildPromotionBranchName(build, patchSha256) {
  const slug = String(build).replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase()
  return `${BRANCH_PREFIX}${slug}-${patchSha256.slice(0, 12)}`
}

export function formatPromotionPrBody({ ctx, handoff, result }) {
  const rows = result.pages.map(page =>
    `| \`${page.page}\` | \`${page.lock.from.current.slice(0, 12)}\` | \`${page.lock.to.current.slice(0, 12)}\` | ${page.edits.map(file => `\`${file}\``).join(', ')} |`,
  )
  const lines = [
    `Promote verified English UAT Guides pages from build \`${handoff.build}\` (\`${handoff.observation}\`).`,
    '',
    '### Audit Trail',
    ...deploymentSummary(result.deployment),
    `- **English publication** [${ctx.publication.kind} run ${ctx.publication.runId}](https://github.com/${REPO}/actions/runs/${ctx.publication.runId}) at \`${ctx.publication.enCommitSha}\``,
    `- **UAT Build**: \`${handoff.build}\` (\`${handoff.observation}\`)`,
    `- **Pinned \`master\` SHA**: \`${handoff.masterSha}\``,
    `- **Pinned \`dev\` baseline SHA**: \`${handoff.devSha}\``,
    `- **Pinned upstream SHA**: \`${handoff.upstreamSha}\``,
    `- **Verified patch SHA-256**: \`${handoff.patchSha256}\``,
    `- **Triggered by**: @${ctx.actor} ([workflow run](https://github.com/${REPO}/actions/runs/${ctx.run}))`,
    '',
    '### Promoted Pages',
    '',
    '| Page | Previous `current` | Promoted `current` (`next`) | Edited files |',
    '| --- | --- | --- | --- |',
    ...rows,
  ]
  if (handoff.notices?.length) {
    lines.push('', '### Non-Error Notices', '')
    for (const notice of handoff.notices) {
      lines.push(`- \`${notice.code}\`${notice.page ? ` (\`${notice.page}\`)` : ''}: ${inlineReason(notice.message)}`)
    }
  }
  lines.push(
    '',
    '### Honesty Markers',
    `- Image labels: \`${handoff.honesty?.imageLabels?.status ?? 'pending'}\``,
    `- Operator acceptance: \`${handoff.honesty?.operatorAcceptance?.status ?? 'pending'}\``,
    `- Open upstream-update PRs: \`${handoff.honesty?.openUpdatePrs?.status ?? 'unobserved'}\``,
    '',
    'Review and merge this PR normally. Promoted pages enter the site on the next Guides publication.',
  )
  return lines.join('\n')
}

function samePublisher(run, proof) {
  return run.id === proof?.runId && run.run_attempt === 1 && run.head_sha === proof.headSha &&
    run.repository?.id === REPO_ID && run.head_repository?.id === REPO_ID && run.event === proof.event &&
    run.actor?.id === proof.actorId && run.triggering_actor?.id === proof.actorId
}

// The verifier authenticated the ZIP bytes. Re-read the publisher's full
// artifact inventory so expiry or replacement cannot reuse that proof.
async function recheckArtifacts(api, producer, expectedArtifacts) {
  const names = publisher.isGitRun(producer) ? [`guides-git-publication-${producer.id}-1`] :
    [`guides-sources-en-${producer.id}`, `publication-results-fetch-${producer.id}-1`]
  if (producer.event === 'workflow_dispatch') names.push(`publication-selection-fetch-${producer.id}-1`)
  need(expectedArtifacts.length === names.length, 'Incomplete publication proof')
  const inventory = new Map()
  let total
  for (let page = 1; page <= 20; page++) {
    const { data } = await api.request(`/actions/runs/${producer.id}/artifacts?per_page=100&page=${page}`)
    need(Number.isSafeInteger(data.total_count) && data.total_count > 0 && data.total_count <= 2000 &&
      (total === undefined || total === data.total_count) && Array.isArray(data.artifacts) &&
      data.artifacts.length === Math.min(100, data.total_count - inventory.size), 'Incomplete publication artifact inventory')
    total = data.total_count
    for (const row of data.artifacts) {
      need(Number.isSafeInteger(row.id) && row.id > 0 && !inventory.has(row.id), 'Ambiguous publication artifact ID')
      inventory.set(row.id, row)
    }
    if (inventory.size === total) break
  }
  const now = Date.now()
  for (const name of names) {
    const expected = expectedArtifacts.find(item => item?.name === name)
    const matches = [...inventory.values()].filter(item => item.name === name)
    const artifact = matches[0]
    need(expected && matches.length === 1 && artifact.id === expected.id && artifact.expired === false &&
      Date.parse(artifact.expires_at) > now && SHA64_RE.test(expected.sha256) && artifact.digest === 'sha256:' + expected.sha256 &&
      Number.isSafeInteger(expected.bytes) && expected.bytes > 0 && artifact.size_in_bytes === expected.bytes &&
      artifact.workflow_run?.id === producer.id && artifact.workflow_run.head_sha === producer.head_sha &&
      artifact.workflow_run.head_branch === 'master' && artifact.workflow_run.repository_id === REPO_ID &&
      artifact.workflow_run.head_repository_id === REPO_ID, 'Guides publication artifact changed or expired')
  }
}

async function recheckPublication(api, proof) {
  const { skipped = [] } = proof
  need(Array.isArray(skipped), 'Invalid skipped publication inventory')
  let index = 0
  const producer = await publisher.selectCandidate(async path => {
    need(path.startsWith(`repos/${REPO}/actions/`), 'Unexpected publication query')
    return (await api.request(path.slice(`repos/${REPO}`.length))).data
  }, async run => {
    if (run.id === proof.runId) return false
    // Only the exact ordered non-English publications authenticated by the
    // read-only job may be passed over. Never infer this from an artifact name.
    const previous = skipped[index++]
    need(publisher.isGitRun(run) && samePublisher(run, previous), 'Skipped Git publication changed')
    await recheckArtifacts(api, run, [previous.artifact])
    return true
  })
  need(index === skipped.length, 'Skipped Git publication missing')
  need(samePublisher(producer, proof) && (publisher.isGitRun(producer) ? 'git' : 'fetch') === proof.kind,
    'The English publication run changed. Run a fresh preview.')
  await recheckArtifacts(api, producer, proof.artifacts)
  const now = Date.now()
  need(now - proof.scanStartMs <= 36 * 3600_000 && proof.scanStartMs - now <= 5 * 60_000,
    'English publication is outside the verification window')
}

export async function openSinglePromotionPr({ api, workspace, ctx, journal = () => {}, readUat = readCurrentUat }) {
  let mutationRequested = false
  const record = entry => {
    journal(entry)
    if (entry.state === 'requested') mutationRequested = true
  }
  record({ state: 'started', run: ctx.run, master: ctx.master })
  try {
    const permission = await verifyActorWritePermission(api, ctx.actor)
    record({ state: 'actor-verified', actor: ctx.actor, permission })

    const { handoff, result, patchText, touchedPaths } = await authenticatePromotionHandoff(api, ctx)
    record({ state: 'handoff-authenticated', patchSha256: handoff.patchSha256, pages: handoff.selectedPages })

    const branchName = buildPromotionBranchName(handoff.build, handoff.patchSha256)
    const precheck = await checkSinglePrAndBaseline(api, ctx, branchName)
    if (!precheck.ok) {
      record({ state: 'paused', mutationRequested: false, reason: precheck.reason })
      return { status: 'paused', mutationRequested: false, reason: precheck.reason }
    }

    const updatedFiles = applyPatchInScratch(workspace, ctx.master, patchText, touchedPaths, result)
    const { data: masterCommit } = await api.request(`/git/commits/${ctx.master}`)
    need(isOid(masterCommit?.tree?.sha), 'Unable to read pinned master commit tree')

    const recheck = await checkSinglePrAndBaseline(api, ctx, branchName)
    if (!recheck.ok) {
      record({ state: 'paused', mutationRequested: false, reason: recheck.reason })
      return { status: 'paused', mutationRequested: false, reason: recheck.reason }
    }

    await recheckPublication(api, ctx.publication)
    const { data: dev } = await api.request('/git/ref/heads/dev')
    need(dev?.object?.sha === handoff.devSha, 'The dev baseline moved. Run a fresh preview.')
    if (result.observation === 'github-deployment') {
      const { record: release, github } = result.deployment
      need(isDeepStrictEqual(await readUat(ctx.uatBotId), { record: release, github }),
        'English UAT deployment changed. Run a fresh preview.')
    }

    record({ state: 'requested', step: 'create-tree' })
    const { data: tree } = await api.request('/git/trees', {
      method: 'POST',
      expectedStatus: 201,
      body: {
        base_tree: masterCommit.tree.sha,
        tree: updatedFiles.map(file => ({ path: file.path, mode: '100644', type: 'blob', content: file.content })),
      },
    })
    need(isOid(tree?.sha), 'GitHub returned invalid tree SHA')

    const title = `docs(shared-docs): promote ${handoff.selectedPages.length} Guides page${handoff.selectedPages.length === 1 ? '' : 's'} from UAT ${handoff.build}`
    const commitMessage = `${title}\n\nPinned master: ${handoff.masterSha}\nPinned dev: ${handoff.devSha}\nPatch SHA-256: ${handoff.patchSha256}\n`
    record({ state: 'requested', step: 'create-commit' })
    const { data: commit } = await api.request('/git/commits', {
      method: 'POST',
      expectedStatus: 201,
      body: { message: commitMessage, tree: tree.sha, parents: [ctx.master] },
    })
    need(isOid(commit?.sha), 'GitHub returned invalid commit SHA')

    record({ state: 'requested', step: 'create-ref', branchName })
    await api.request('/git/refs', {
      method: 'POST',
      expectedStatus: 201,
      body: { ref: `refs/heads/${branchName}`, sha: commit.sha },
    })

    record({ state: 'requested', step: 'create-pr', branchName })
    const { data: pr } = await api.request('/pulls', {
      method: 'POST',
      expectedStatus: 201,
      body: {
        title,
        head: branchName,
        base: 'master',
        draft: false,
        body: formatPromotionPrBody({ ctx, handoff, result }),
      },
    })
    const prNumber = positiveInt(pr?.number, 'pull request number')
    const url = `https://github.com/${REPO}/pull/${prNumber}`
    record({ state: 'created', prNumber, branchName, commitSha: commit.sha, url })
    return { status: 'created', prNumber, branchName, commitSha: commit.sha, url, pages: handoff.selectedPages }
  } catch (error) {
    const reason = String(error instanceof Error ? error.message : error).split(/[\r\n]/, 1)[0].slice(0, 250)
    record({ state: mutationRequested ? 'failed-after-mutation' : 'rejected', mutationRequested, reason })
    throw error
  }
}

async function main() {
  need(process.argv.length === 2, 'open-pr.mjs accepts no command-line arguments')
  const token = process.env.GH_TOKEN
  const workspace = resolve(process.env.GITHUB_WORKSPACE || process.cwd())
  const temp = process.env.RUNNER_TEMP
  const outputDir = process.env.WRITER_OUTPUT
  need(typeof temp === 'string' && resolve(temp) === temp && outputDir === join(temp, 'shared-guides-promote-writer'),
    'Invalid writer output path')
  mkdirSync(outputDir, { recursive: true, mode: 0o700 })
  const append = entry => appendFileSync(join(outputDir, 'journal.ndjson'), JSON.stringify({ ...entry, timestamp: new Date().toISOString() }) + '\n', { mode: 0o600 })

  const ctx = validateWriterContext(process.env)
  const api = createGitHubApi(token)
  const outcome = await openSinglePromotionPr({ api, workspace, ctx, journal: append })
  writeFileSync(join(outputDir, 'result.json'), serialize(outcome), { flag: 'wx', mode: 0o600 })

  const summary = outcome.status === 'created'
    ? `Created single Promotion [PR #${outcome.prNumber}](${outcome.url}) on branch \`${outcome.branchName}\` (${outcome.pages.length} page(s)).\n`
    : `Paused before requesting any GitHub mutation: \`${outcome.reason}\`.\n`
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary)
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `status=${outcome.status}\n`)
  process.stdout.write(summary)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  })
}
