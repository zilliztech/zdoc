// Write-only Promotion PR creator for shared-docs-promote-guides.yml.
// Uses Node.js built-ins only — zero package dependencies, zero untrusted code execution,
// and zero `git push` (uses GitHub Git Data API with minimal contents: write + pull-requests: write).
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { inflateRawSync } from 'node:zlib'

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
const SHA40_RE = /^[0-9a-f]{40}$/
const SHA64_RE = /^[0-9a-f]{64}$/
const ALLOWED_PERMISSIONS = new Set(['admin', 'maintain', 'write'])
const MAX_ARCHIVE_BYTES = 4 * 1024 * 1024
const MAX_MEMBER_BYTES = 2 * 1024 * 1024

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
  const totalEntries = buf.readUInt16LE(eocd + 10)
  const centralSize = buf.readUInt32LE(eocd + 12)
  const centralOffset = buf.readUInt32LE(eocd + 16)
  need(totalEntries > 0 && totalEntries <= 16, 'Unexpected ZIP entry count')
  need(centralOffset + centralSize <= eocd, 'Invalid ZIP central directory bounds')

  const entries = new Map()
  let cursor = centralOffset
  for (let i = 0; i < totalEntries; i++) {
    need(cursor + 46 <= centralOffset + centralSize && buf.readUInt32LE(cursor) === 0x02014b50, 'Invalid ZIP central directory entry')
    const method = buf.readUInt16LE(cursor + 10)
    const compressedSize = buf.readUInt32LE(cursor + 20)
    const uncompressedSize = buf.readUInt32LE(cursor + 24)
    const nameLen = buf.readUInt16LE(cursor + 28)
    const extraLen = buf.readUInt16LE(cursor + 30)
    const commentLen = buf.readUInt16LE(cursor + 32)
    const localOffset = buf.readUInt32LE(cursor + 42)
    need(uncompressedSize <= MAX_MEMBER_BYTES && compressedSize <= MAX_ARCHIVE_BYTES, 'ZIP member exceeds size limit')
    const name = buf.subarray(cursor + 46, cursor + 46 + nameLen).toString('utf8')
    need(name.length > 0 && !name.includes('/') && !name.includes('\\') && name !== '.' && name !== '..' && !entries.has(name),
      `Unsafe or duplicate ZIP member name: ${name}`)
    cursor += 46 + nameLen + extraLen + commentLen

    need(localOffset + 30 <= centralOffset && buf.readUInt32LE(localOffset) === 0x04034b50, 'Invalid ZIP local file header')
    const localNameLen = buf.readUInt16LE(localOffset + 26)
    const localExtraLen = buf.readUInt16LE(localOffset + 28)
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
  const artifactDigest = String(env.HANDOFF_ARTIFACT_DIGEST ?? '')
  const handoffSha256 = String(env.HANDOFF_SHA256 ?? '')
  need(SHA64_RE.test(artifactDigest), 'Invalid HANDOFF_ARTIFACT_DIGEST')
  need(SHA64_RE.test(handoffSha256), 'Invalid HANDOFF_SHA256')
  return {
    master: env.GITHUB_SHA,
    run: positiveInt(env.GITHUB_RUN_ID, 'GITHUB_RUN_ID'),
    attempt: 1,
    actor: env.GITHUB_ACTOR,
    artifactId: positiveInt(env.HANDOFF_ARTIFACT_ID, 'HANDOFF_ARTIFACT_ID'),
    artifactDigest,
    handoffSha256,
  }
}

export function verifyPatchScope(patchText, expectedPages) {
  need(typeof patchText === 'string' && patchText.length > 0, 'Promotion patch must be non-empty')
  need(!/^(?:GIT binary patch|Binary files |old mode |new mode |deleted file mode |new file mode |rename from |rename to |copy from |copy to )/m.test(patchText),
    'Promotion patch contains forbidden file mode, rename, deletion, creation, or binary changes')
  const headers = [...patchText.matchAll(/^diff --git a\/(\S+) b\/(\S+)$/gm)]
  need(headers.length > 0, 'Promotion patch contains no file headers')
  const expectedSet = new Set(expectedPages)
  const touched = []
  const lockPages = new Set()
  for (const [, aPath, bPath] of headers) {
    need(aPath === bPath, `Promotion patch path mismatch: ${aPath}`)
    const match = PATCH_FILE_RE.exec(aPath)
    need(match && expectedSet.has(match[1]), `Promotion patch modifies unauthorized path: ${aPath}`)
    if (match[2] === 'lock') lockPages.add(match[1])
    touched.push(aPath)
  }
  need(new Set(touched).size === touched.length, 'Duplicate file entries in promotion patch')
  for (const page of expectedPages) need(lockPages.has(page), `Missing lock.yaml edit for ${page}`)
  return touched.sort()
}

export function createGitHubApi(token) {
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
    const response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: binary ? 'follow' : 'error',
      signal: AbortSignal.timeout(30_000),
    })
    if (allowNotFound && response.status === 404) return { status: 404, data: null }
    need(response.status === expectedStatus, `GitHub API ${method} ${path} failed with HTTP ${response.status}`)
    if (binary) {
      const data = Buffer.from(await response.arrayBuffer())
      need(data.length <= MAX_ARCHIVE_BYTES, 'Downloaded artifact exceeds size limit')
      return { status: response.status, data }
    }
    return { status: response.status, data: await response.json() }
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
    run.event === 'workflow_dispatch' && run.path === WORKFLOW_PATH &&
    run.repository?.id === REPO_ID && run.head_repository?.id === REPO_ID,
    'Promotion workflow run identity mismatch',
  )
  need(jobs.total_count === jobs.jobs.length && jobs.total_count <= 100, 'Incomplete job inventory')
  const prepareJobs = jobs.jobs.filter(job => job.name === 'prepare_promotion')
  need(
    prepareJobs.length === 1 && prepareJobs[0].run_id === ctx.run && prepareJobs[0].run_attempt === 1 &&
    prepareJobs[0].head_sha === ctx.master && prepareJobs[0].status === 'completed' && prepareJobs[0].conclusion === 'success',
    'prepare_promotion job is not authenticated as succeeded',
  )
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
  need(handoff.runId === ctx.run && handoff.runAttempt === 1, 'Handoff run binding mismatch')
  need(handoff.masterSha === ctx.master && result.baseline?.master === ctx.master, 'Handoff master SHA mismatch')
  need(result.status === 'prepared', 'Promotion result is not in prepared status')
  need(sha256(previewBytes) === handoff.previewSha256 && handoff.previewSha256 === result.previewSha256, 'Preview digest mismatch')
  need(sha256(resultBytes) === handoff.resultSha256, 'Result digest mismatch')
  need(sha256(patchBytes) === handoff.patchSha256 && handoff.patchSha256 === result.patchSha256, 'Patch digest mismatch')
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
  for (let page = 1; page <= 10; page++) {
    const { data: batch } = await api.request(`/pulls?state=open&per_page=100&page=${page}`)
    need(Array.isArray(batch), 'Invalid open PR list response')
    openPulls.push(...batch)
    if (batch.length < 100) break
  }
  const existingPromotionPr = openPulls.find(pr => typeof pr.head?.ref === 'string' && pr.head.ref.startsWith(BRANCH_PREFIX))
  if (existingPromotionPr) {
    return { ok: false, reason: `OPEN_PROMOTION_PR_${existingPromotionPr.number}` }
  }
  const branchCheck = await api.request(`/git/ref/heads/${branchName}`, { allowNotFound: true })
  if (branchCheck.status !== 404) {
    return { ok: false, reason: 'PROMOTION_BRANCH_EXISTS' }
  }
  return { ok: true }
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
        const expectedPin = pageCheck.lock.to.current
        need(content.includes(expectedPin), `Patched lock.yaml for ${lockMatch[1]} does not contain promoted commit ${expectedPin}`)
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
      lines.push(`- \`${notice.code}\`${notice.page ? ` (\`${notice.page}\`)` : ''}: ${notice.message}`)
    }
  }
  lines.push(
    '',
    '### Honesty Markers',
    `- Image labels: \`${handoff.honesty?.imageLabels?.status ?? 'pending'}\``,
    `- Operator acceptance: \`${handoff.honesty?.operatorAcceptance?.status ?? 'pending'}\``,
    `- Open upstream-update PRs: \`${handoff.honesty?.openUpdatePrs?.status ?? 'unobserved'}\``,
    '',
    'Review and merge this PR normally. Promoted pages enter the site on the next Fetch publication run.',
  )
  return lines.join('\n')
}

export async function openSinglePromotionPr({ api, workspace, ctx, journal = () => {} }) {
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
