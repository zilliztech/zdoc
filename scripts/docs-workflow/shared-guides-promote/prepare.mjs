// Read-only promotion preview and preparation helper for shared-docs-promote-guides.yml.
// Never receives GitHub tokens. The separate publication job authenticates the prepared result.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { deploymentSummary, inlineReason } from './deployment.mjs'
import { pathToFileURL } from 'node:url'

const WORKFLOW_PATH = '.github/workflows/shared-docs-promote-guides.yml'
const PAGE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const JENKINS_BUILD_RE = /^[1-9][0-9]*$/
const UAT_BUILD_RE = /^vdc-jenkins\/english-uat\/[1-9][0-9]*$/
const PATCH_FILE_RE = /^shared-docs\/guides\/pages\/([a-z0-9]+(?:-[a-z0-9]+)*)\/(lock|page)\.yaml$/
const DIFF_HEADER_RE = /^diff --git a\/(\S+) b\/(\S+)$/
const INDEX_HEADER_RE = /^index [0-9a-f]{40}\.\.[0-9a-f]{40} 100(?:644|755)$/
const HUNK_HEADER_RE = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(?: .*)?$/
const SHA40_RE = /^[0-9a-f]{40}$/
const SHA64_RE = /^[0-9a-f]{64}$/

const sha256 = data => createHash('sha256').update(data).digest('hex')
const serialize = value => JSON.stringify(value, null, 2) + '\n'
const isValidPageId = value => PAGE_ID.test(value) && value !== 'active' && value !== 'all-eligible'

function need(condition, message) {
  if (!condition) throw new Error(message)
}

export function scrubSecrets(text, secrets = []) {
  let cleaned = String(text ?? '')
  for (const secret of secrets) {
    if (typeof secret === 'string' && secret.length > 0) {
      cleaned = cleaned.replaceAll(secret, '[REDACTED]')
    }
  }
  return cleaned
}

export function parsePromotionDispatchInputs(env) {
  const jenkinsBuild = String(env.JENKINS_BUILD ?? '').trim()
  const uatBuild = String(env.UAT_BUILD ?? '').trim()
  need(!(jenkinsBuild && uatBuild), 'Provide either JENKINS_BUILD or UAT_BUILD, not both.')
  let source
  let build
  if (jenkinsBuild) {
    need(JENKINS_BUILD_RE.test(jenkinsBuild), 'JENKINS_BUILD must be a positive integer.')
    source = 'jenkins'
    build = jenkinsBuild
  } else if (uatBuild) {
    need(UAT_BUILD_RE.test(uatBuild), 'UAT_BUILD must match vdc-jenkins/english-uat/<positive-integer>.')
    source = 'mount'
    build = uatBuild
  } else {
    source = 'github'
    build = 'current'
  }
  const rawDryRun = env.DRY_RUN === undefined || env.DRY_RUN === '' ? 'true' : String(env.DRY_RUN).trim()
  need(rawDryRun === 'true' || rawDryRun === 'false', 'DRY_RUN must be true or false.')
  const dryRun = rawDryRun === 'true'

  const rawPages = String(env.PAGES ?? 'all-eligible').trim()
  let pages
  if (rawPages === 'all-eligible') {
    pages = 'all-eligible'
  } else {
    need(/^[a-z0-9]+(?:-[a-z0-9]+)*(?:,[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(rawPages),
      'PAGES must be all-eligible or a comma-separated list of Guides page IDs.')
    const list = rawPages.split(',')
    for (const id of list) need(isValidPageId(id), `Invalid Guides page ID: ${id}`)
    need(new Set(list).size === list.length, 'PAGES must not contain duplicate page IDs.')
    pages = list
  }
  return { source, build, pages, dryRun }
}

/**
 * Classify requested pages against an authenticated multi-page preview.
 * PROMOTE_PAGE_NOT_FOUND and PROMOTE_NOTHING_TO_DO are recorded as non-error notices
 * to be surfaced in the run summary; blocked requested pages fail closed.
 */
export function classifyWorkflowSelection(preview, selection) {
  need(preview && typeof preview === 'object' && preview.status === 'preview' && Array.isArray(preview.pages),
    'An authenticated multi-page preview is required.')
  const notices = []
  const blocked = []
  const eligible = []

  if (selection === 'all-eligible') {
    for (const row of preview.pages) {
      if (row.status === 'eligible') eligible.push(row.page)
      else if (row.status !== 'unnecessary') {
        notices.push({ code: 'PROMOTE_PAGE_BLOCKED', page: row.page, message: row.reason ?? 'Blocked by promotion checks' })
      }
    }
    if (!eligible.length && notices.length) {
      for (const notice of notices) blocked.push(`${notice.page}: ${notice.message}`)
      return { eligible, blocked, notices: [] }
    }
    if (eligible.length === 0) {
      notices.push({
        code: 'PROMOTE_NOTHING_TO_DO',
        message: 'No active pages require promotion.',
      })
    }
    return { eligible, blocked, notices }
  }

  for (const id of selection) {
    const row = preview.pages.find(item => item.page === id)
    if (!row) {
      notices.push({
        code: 'PROMOTE_PAGE_NOT_FOUND',
        page: id,
        message: `${id}: Page not found in the authenticated UAT preview.`,
      })
    } else if (row.status === 'unnecessary') {
      notices.push({
        code: 'PROMOTE_NOTHING_TO_DO',
        page: id,
        message: `${id}: Already promoted (current === next).`,
      })
    } else if (row.status === 'eligible') {
      eligible.push(id)
    } else {
      blocked.push(`${id}: ${row.reason ?? 'Blocked by promotion checks'}`)
    }
  }

  if (eligible.length === 0 && blocked.length === 0 && !notices.some(n => n.code === 'PROMOTE_NOTHING_TO_DO')) {
    notices.push({
      code: 'PROMOTE_NOTHING_TO_DO',
      message: 'No eligible pages remain after filtering requested pages.',
    })
  }
  return { eligible, blocked, notices }
}

/**
 * Strict line-by-line unified git-diff verifier.
 * Tracks exact hunk line counts so every non-hunk line is strictly authenticated,
 * rejecting quoted paths, stray plain unified-diff headers, mode changes, renames,
 * deletions, creations, symlinks, and binary patches.
 */
export function verifyPromotionPatchScope(patchText, expectedPages) {
  need(typeof patchText === 'string' && patchText.length > 0 && !patchText.includes('\0'),
    'Promotion patch must be a non-empty UTF-8 diff.')
  const rawLines = patchText.split('\n')
  if (rawLines.length > 0 && rawLines[rawLines.length - 1] === '') rawLines.pop()
  need(rawLines.length > 0, 'Promotion patch contains no lines.')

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
        need(oldRemaining > 0 && newRemaining > 0, 'Promotion patch hunk context exceeds declared line count.')
        oldRemaining--
        newRemaining--
      } else if (prefix === '-') {
        need(oldRemaining > 0, 'Promotion patch hunk deletion exceeds declared line count.')
        oldRemaining--
      } else if (prefix === '+') {
        need(newRemaining > 0, 'Promotion patch hunk addition exceeds declared line count.')
        newRemaining--
      } else {
        throw new Error(`Unexpected hunk line in promotion patch: ${line.slice(0, 80)}`)
      }
      continue
    }

    if (line === '\\ No newline at end of file') {
      need(sawHunkForFile, 'Unexpected no-newline marker outside hunk.')
      continue
    }
    if (line.startsWith('diff ')) {
      if (activePath !== null) {
        need(sawMinus && sawPlus && sawHunkForFile, `Incomplete diff section for ${activePath}.`)
      }
      const match = DIFF_HEADER_RE.exec(line)
      need(match, `Promotion patch contains invalid diff header: ${line.slice(0, 120)}`)
      const [, aPath, bPath] = match
      need(aPath === bPath, `Promotion patch path mismatch: ${aPath} vs ${bPath}`)
      const scope = PATCH_FILE_RE.exec(aPath)
      need(scope && expectedSet.has(scope[1]), `Promotion patch modifies unauthorized path: ${aPath}`)
      need(!seenPaths.has(aPath), `Promotion patch contains duplicate file entry: ${aPath}`)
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
      need(activePath !== null && sawMinus && sawPlus, 'Promotion patch hunk header appeared before file headers.')
      const hunk = HUNK_HEADER_RE.exec(line)
      need(hunk, `Promotion patch contains malformed hunk header: ${line.slice(0, 120)}`)
      oldRemaining = hunk[2] === undefined ? 1 : Number(hunk[2])
      newRemaining = hunk[4] === undefined ? 1 : Number(hunk[4])
      need(Number.isSafeInteger(oldRemaining) && Number.isSafeInteger(newRemaining) && (oldRemaining > 0 || newRemaining > 0),
        'Promotion patch hunk line counts are invalid.')
      sawHunkForFile = true
      continue
    }
    throw new Error(`Promotion patch contains forbidden or unrecognized header/content: ${line.slice(0, 120)}`)
  }

  need(oldRemaining === 0 && newRemaining === 0, 'Promotion patch ended mid-hunk.')
  need(activePath !== null && sawMinus && sawPlus && sawHunkForFile, 'Promotion patch contains no complete file diff.')
  for (const page of expectedPages) {
    need(lockPages.has(page), `Promotion patch is missing lock.yaml update for ${page}.`)
  }
  return [...seenPaths].sort()
}

export function formatPromotionSummary(summary) {
  const lines = [
    `## Shared Guides Promotion (${summary.status})`,
    '',
    `- **Build**: \`${summary.build}\` (\`${summary.observation ?? summary.source}\`)`,
    `- **Dry run**: \`${summary.dryRun}\``,
    `- **Requested pages**: \`${Array.isArray(summary.requestedPages) ? summary.requestedPages.join(',') : summary.requestedPages}\``,
  ]
  lines.push(...deploymentSummary(summary.deployment))
  if (summary.baseline) {
    lines.push(`- **Pinned master**: \`${summary.baseline.master}\``)
    lines.push(`- **Pinned dev**: \`${summary.baseline.dev}\``)
    lines.push(`- **Pinned upstream**: \`${summary.baseline.upstream}\``)
  }
  if (summary.patchSha256) {
    lines.push(`- **Verified patch SHA-256**: \`${summary.patchSha256}\``)
    lines.push('', 'Check `authenticate_publication` for the final decision.')
  }
  if (summary.pages?.length) {
    lines.push('', '### Promoted Pages', '', '| Page | `current` before | `current` after (`next`) | Edited files |', '| --- | --- | --- | --- |')
    for (const page of summary.pages) {
      lines.push(`| \`${page.page}\` | \`${page.lock.from.current.slice(0, 12)}\` | \`${page.lock.to.current.slice(0, 12)}\` | ${page.edits.map(file => `\`${file}\``).join(', ')} |`)
    }
  }
  if (summary.notices?.length) {
    lines.push('', '### Notices (Non-Error)', '')
    for (const notice of summary.notices) {
      lines.push(`- \`${notice.code}\`${notice.page ? ` (\`${notice.page}\`)` : ''}: ${inlineReason(notice.message)}`)
    }
  }
  if (summary.reasons?.length) {
    lines.push('', '### Blocked / Paused Reasons', '')
    for (const reason of summary.reasons) {
      lines.push(`- ${inlineReason(reason)}`)
    }
  }
  lines.push(
    '',
    '### Verification & Honesty Markers',
    '- Image label verification: `pending`',
    '- Operator acceptance: `pending`',
    '- Open upstream-update PRs: `unobserved`',
    '',
  )
  return lines.join('\n')
}

export function buildIsolatedCliEnv(env, source, capturedJenkinsToken) {
  const clean = {
    PATH: env.PATH || '/usr/local/bin:/usr/bin:/bin',
    HOME: env.HOME || '/tmp',
    TMPDIR: env.TMPDIR || env.RUNNER_TEMP || '/tmp',
    LC_ALL: 'C',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_TERMINAL_PROMPT: '0',
    GIT_ALLOW_PROTOCOL: '',
  }
  const rawTocSource = env.GUIDES_TOC_SOURCE === undefined ? '' : String(env.GUIDES_TOC_SOURCE).trim()
  if (rawTocSource !== '') {
    need(rawTocSource === 'git' || rawTocSource === 'feishu', `Invalid GUIDES_TOC_SOURCE: ${rawTocSource}`)
    clean.GUIDES_TOC_SOURCE = rawTocSource
  }
  if (source === 'jenkins') {
    if (env.VDC_JENKINS_PREVIEW_ORIGIN) clean.VDC_JENKINS_PREVIEW_ORIGIN = env.VDC_JENKINS_PREVIEW_ORIGIN
    if (env.VDC_JENKINS_PREVIEW_JOB) clean.VDC_JENKINS_PREVIEW_JOB = env.VDC_JENKINS_PREVIEW_JOB
    if (env.VDC_JENKINS_PREVIEW_USER) clean.VDC_JENKINS_PREVIEW_USER = env.VDC_JENKINS_PREVIEW_USER
    if (capturedJenkinsToken) clean.VDC_JENKINS_PREVIEW_API_TOKEN = capturedJenkinsToken
  } else if (source === 'github') {
    clean.GUIDES_UAT_BOT_ID = env.GUIDES_UAT_BOT_ID
  } else {
    if (env.VDC_JENKINS_EVIDENCE_ROOT) clean.VDC_JENKINS_EVIDENCE_ROOT = env.VDC_JENKINS_EVIDENCE_ROOT
    if (env.VDC_JENKINS_EVIDENCE_PROTECTION) clean.VDC_JENKINS_EVIDENCE_PROTECTION = env.VDC_JENKINS_EVIDENCE_PROTECTION
  }
  return clean
}

function runPromoteCli({ workspace, launcherPath, args, env, secrets }) {
  const result = spawnSync(process.execPath, [launcherPath, 'shared-docs', 'promote-guides', ...args], {
    cwd: workspace,
    env,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  })
  return {
    status: result.status ?? 1,
    stdout: scrubSecrets(result.stdout, secrets),
    stderr: scrubSecrets(result.stderr, secrets),
  }
}

// Rendering can print many diagnostics before the final decision. Prefer the
// structured refusal and never let earlier compiler output obscure it.
function pauseReason(path, run, phase, secrets) {
  if (existsSync(path)) {
    try {
      const report = JSON.parse(readFileSync(path, 'utf8'))
      if (report.status === 'paused') {
        const reason = report.reason || report.reasons?.[0] || report.deployment?.reason ||
          report.pages?.find(row => row.reason)?.reason
        if (typeof reason === 'string' && reason.trim()) return scrubSecrets(reason, secrets)
      }
    } catch {
      // A failed process can leave an incomplete report. Never trust it for a handoff.
    }
  }
  const diagnostic = run.stdout.split(/\r?\n/).findLast(line => line.startsWith('Guides '))
  return scrubSecrets(diagnostic || run.stderr.trim() || run.stdout.trim() || 'Guides promotion ' + phase + ' failed.', secrets)
}

export function preparePromotionWorkflow({
  workspace,
  workDir,
  upstreamRepo,
  devRepo,
  env,
  launcherPath = join(workspace, 'scripts/docs-tooling.js'),
  masterSha = env.GITHUB_SHA,
  runId = env.GITHUB_RUN_ID ? Number(env.GITHUB_RUN_ID) : 0,
  runAttempt = env.GITHUB_RUN_ATTEMPT ? Number(env.GITHUB_RUN_ATTEMPT) : 1,
  actor = env.GITHUB_ACTOR || 'unknown',
}) {
  const capturedToken = env.VDC_JENKINS_PREVIEW_API_TOKEN ?? ''
  const capturedUser = env.VDC_JENKINS_PREVIEW_USER ?? ''
  const basicAuth = capturedUser && capturedToken ? Buffer.from(`${capturedUser}:${capturedToken}`, 'utf8').toString('base64') : ''
  const secrets = [basicAuth, capturedToken, capturedUser, env.GH_TOKEN ?? '', env.GITHUB_TOKEN ?? '']
  const inputs = parsePromotionDispatchInputs(env)
  need(typeof upstreamRepo === 'string' && upstreamRepo.length > 0, 'UPSTREAM_REPO is required.')
  need(typeof devRepo === 'string' && devRepo.length > 0, 'DEV_REPO is required.')
  need(typeof workDir === 'string' && workDir.length > 0, 'PROMOTE_WORK_DIR is required.')

  mkdirSync(workDir, { recursive: true, mode: 0o700 })
  const summaryFile = join(workDir, 'promotion-summary.md')
  const previewDir = join(workDir, 'preview')
  const prepareDir = join(workDir, 'prepare')
  const handoffDir = join(workDir, 'handoff')

  const buildFlag = { jenkins: '--jenkins-build', mount: '--uat-build', github: '--github-uat' }[inputs.source]
  const cliEnv = buildIsolatedCliEnv(env, inputs.source, capturedToken)

  const previewRun = runPromoteCli({
    workspace,
    launcherPath,
    args: ['--mode', 'preview', buildFlag, inputs.build, '--repo', upstreamRepo, '--dev', devRepo, '--out', previewDir],
    env: cliEnv,
    secrets,
  })
  const previewPath = join(previewDir, 'promotion-preview.json')
  if (previewRun.status !== 0 || !existsSync(previewPath)) {
    const reason = pauseReason(previewPath, previewRun, 'preview', secrets)
    const summaryMarkdown = formatPromotionSummary({
      status: 'paused',
      source: inputs.source,
      build: inputs.build,
      dryRun: inputs.dryRun,
      requestedPages: inputs.pages,
      reasons: [reason],
      notices: [],
    })
    writeFileSync(summaryFile, summaryMarkdown, { mode: 0o600 })
    return { status: 'paused', exitCode: 1, summaryFile, summaryMarkdown, reasons: [reason], notices: [] }
  }

  const previewBytes = readFileSync(previewPath)
  const preview = JSON.parse(previewBytes.toString('utf8'))
  if (preview.status !== 'preview') {
    const reason = scrubSecrets(preview.reason || preview.deployment?.reason || 'Guides promotion preview paused.', secrets)
    const summaryMarkdown = formatPromotionSummary({
      status: 'paused',
      source: inputs.source,
      observation: preview.observation,
      build: inputs.build,
      dryRun: inputs.dryRun,
      requestedPages: inputs.pages,
      baseline: preview.baseline,
      reasons: [reason],
      notices: preview.notices ?? [],
    })
    writeFileSync(summaryFile, summaryMarkdown, { mode: 0o600 })
    return { status: 'paused', exitCode: 1, summaryFile, summaryMarkdown, reasons: [reason], notices: preview.notices ?? [] }
  }

  const { build, deployment } = preview
  if (inputs.source === 'github') {
    need(preview.observation === 'github-deployment' && deployment?.github && UAT_BUILD_RE.test(build) &&
      deployment.record?.jenkinsBuildIdentity === build, 'Expected a verified current English UAT deployment.')
  } else {
    need(build === inputs.build, 'Preview build differs from dispatch input.')
  }
  const classified = classifyWorkflowSelection(preview, inputs.pages)
  if (classified.blocked.length > 0) {
    const summaryMarkdown = formatPromotionSummary({
      status: 'paused',
      source: inputs.source,
      observation: preview.observation,
      build, deployment,
      dryRun: inputs.dryRun,
      requestedPages: inputs.pages,
      baseline: preview.baseline,
      reasons: classified.blocked,
      notices: classified.notices,
    })
    writeFileSync(summaryFile, summaryMarkdown, { mode: 0o600 })
    return { status: 'paused', exitCode: 1, summaryFile, summaryMarkdown, reasons: classified.blocked, notices: classified.notices }
  }

  if (classified.eligible.length === 0) {
    const summaryMarkdown = formatPromotionSummary({
      status: 'noop',
      source: inputs.source,
      observation: preview.observation,
      build, deployment,
      dryRun: inputs.dryRun,
      requestedPages: inputs.pages,
      baseline: preview.baseline,
      notices: classified.notices,
    })
    writeFileSync(summaryFile, summaryMarkdown, { mode: 0o600 })
    return { status: 'noop', exitCode: 0, summaryFile, summaryMarkdown, reasons: [], notices: classified.notices }
  }

  const prepareRun = runPromoteCli({
    workspace,
    launcherPath,
    args: [
      '--mode', 'prepare',
      buildFlag, inputs.build,
      '--repo', upstreamRepo,
      '--dev', devRepo,
      '--preview', previewPath,
      '--pages', classified.eligible.join(','),
      '--out', prepareDir,
    ],
    env: cliEnv,
    secrets,
  })
  const resultPath = join(prepareDir, 'promotion-result.json')
  const patchPath = join(prepareDir, 'promotion.patch')
  if (prepareRun.status !== 0 || !existsSync(resultPath) || !existsSync(patchPath)) {
    const reason = pauseReason(resultPath, prepareRun, 'prepare', secrets)
    const summaryMarkdown = formatPromotionSummary({
      status: 'paused',
      source: inputs.source,
      observation: preview.observation,
      build, deployment,
      dryRun: inputs.dryRun,
      requestedPages: inputs.pages,
      baseline: preview.baseline,
      reasons: [reason],
      notices: classified.notices,
    })
    writeFileSync(summaryFile, summaryMarkdown, { mode: 0o600 })
    return { status: 'paused', exitCode: 1, summaryFile, summaryMarkdown, reasons: [reason], notices: classified.notices }
  }

  const resultBytes = readFileSync(resultPath)
  const patchBytes = readFileSync(patchPath)
  const result = JSON.parse(resultBytes.toString('utf8'))
  const patchText = patchBytes.toString('utf8')
  const actualPatchSha = sha256(patchBytes)
  const actualPreviewSha = sha256(previewBytes)
  const actualResultSha = sha256(resultBytes)

  need(result.status === 'prepared', `Expected prepared result status, got ${result.status}.`)
  need(result.build === build && result.observation === preview.observation &&
    isDeepStrictEqual(result.deployment, deployment), 'UAT evidence changed between preview and preparation.')
  need(isDeepStrictEqual([...result.selected].sort(), [...classified.eligible].sort()), 'Prepared pages differ from selection.')
  need(SHA64_RE.test(result.patchSha256) && result.patchSha256 === actualPatchSha, 'Prepared patch SHA-256 mismatch.')
  need(SHA64_RE.test(result.previewSha256) && result.previewSha256 === actualPreviewSha, 'Prepared preview SHA-256 mismatch.')
  if (masterSha) {
    need(SHA40_RE.test(masterSha) && result.baseline?.master === masterSha, 'Prepared baseline master differs from workflow GITHUB_SHA.')
  }
  const touchedPaths = verifyPromotionPatchScope(patchText, result.selected)

  // Transfer pins, receipt digests and public UAT evidence. The CLI verified each receipt's
  // actual deployed and dev outputs, both views and images in both phases.
  need(isDeepStrictEqual(preview.baseline, result.baseline), 'Promotion baseline changed during preparation.')
  const verification = {
    resultSha256: actualResultSha,
    master: result.baseline.master,
    dev: result.baseline.dev,
    deployed: (deployment.record ?? deployment).sourceSha,
    ...(inputs.source === 'github' ? { uat: { record: deployment.record, github: deployment.github } } : {}),
    pages: result.selected.map(page => {
      const row = preview.pages.find(item => item.page === page)
      const checked = result.pages.find(item => item.page === page)
      need(row?.status === 'eligible' && SHA64_RE.test(row.inputs?.receipt) &&
        isDeepStrictEqual(row.views, checked?.views) && isDeepStrictEqual(row.lock, checked?.lock?.from),
        `Unbound UAT page result for ${page}`)
      return { page, receipt: row.inputs.receipt }
    }),
  }

  if (inputs.dryRun) {
    const summaryMarkdown = formatPromotionSummary({
      status: 'preview-only',
      source: inputs.source,
      observation: result.observation,
      build, deployment,
      dryRun: true,
      requestedPages: inputs.pages,
      baseline: result.baseline,
      pages: result.pages,
      patchSha256: actualPatchSha,
      notices: classified.notices,
    })
    writeFileSync(summaryFile, summaryMarkdown, { mode: 0o600 })
    return {
      status: 'preview-only',
      verification,
      exitCode: 0,
      summaryFile,
      summaryMarkdown,
      patchSha256: actualPatchSha,
      touchedPaths,
      notices: classified.notices,
      reasons: [],
    }
  }

  mkdirSync(handoffDir, { recursive: true, mode: 0o700 })
  const handoff = {
    schemaVersion: 1,
    workflowPath: WORKFLOW_PATH,
    runId,
    runAttempt,
    actor,
    source: inputs.source,
    observation: result.observation,
    build,
    requestedPages: inputs.pages,
    selectedPages: result.selected,
    touchedPaths,
    masterSha: result.baseline.master,
    devSha: result.baseline.dev,
    upstreamSha: result.baseline.upstream,
    previewSha256: actualPreviewSha,
    resultSha256: actualResultSha,
    patchSha256: actualPatchSha,
    notices: classified.notices,
    honesty: {
      imageLabels: result.imageLabels,
      operatorAcceptance: result.operatorAcceptance,
      openUpdatePrs: result.openUpdatePrs,
    },
  }
  const handoffBytes = Buffer.from(serialize(handoff), 'utf8')
  const handoffSha256 = sha256(handoffBytes)
  copyFileSync(previewPath, join(handoffDir, 'promotion-preview.json'))
  copyFileSync(resultPath, join(handoffDir, 'promotion-result.json'))
  copyFileSync(patchPath, join(handoffDir, 'promotion.patch'))
  writeFileSync(join(handoffDir, 'promotion-handoff.json'), handoffBytes, { flag: 'wx', mode: 0o600 })

  const summaryMarkdown = formatPromotionSummary({
    status: 'prepared',
    source: inputs.source,
    observation: result.observation,
    build, deployment,
    dryRun: false,
    requestedPages: inputs.pages,
    baseline: result.baseline,
    pages: result.pages,
    patchSha256: actualPatchSha,
    notices: classified.notices,
  })
  writeFileSync(summaryFile, summaryMarkdown, { mode: 0o600 })

  return {
    status: 'prepared',
    verification,
    exitCode: 0,
    summaryFile,
    summaryMarkdown,
    handoffDir,
    handoffSha256,
    patchSha256: actualPatchSha,
    touchedPaths,
    notices: classified.notices,
    reasons: [],
  }
}

function main() {
  const tokenCopy = process.env.VDC_JENKINS_PREVIEW_API_TOKEN
  delete process.env.VDC_JENKINS_PREVIEW_API_TOKEN
  const workspace = resolve(process.env.GITHUB_WORKSPACE || process.cwd())
  const result = preparePromotionWorkflow({
    workspace,
    workDir: process.env.PROMOTE_WORK_DIR,
    upstreamRepo: process.env.UPSTREAM_REPO,
    devRepo: process.env.DEV_REPO,
    env: { ...process.env, VDC_JENKINS_PREVIEW_API_TOKEN: tokenCopy ?? '' },
  })
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, result.summaryMarkdown)
  }
  if (process.env.GITHUB_OUTPUT) {
    const out = [
      `status=${result.status}`,
      ...(result.verification ? [`verification=${JSON.stringify(result.verification)}`] : []),
      `summary_file=${result.summaryFile}`,
      ...(result.handoffDir ? [`handoff_dir=${result.handoffDir}`] : []),
      ...(result.handoffSha256 ? [`handoff_sha256=${result.handoffSha256}`] : []),
    ].join('\n') + '\n'
    appendFileSync(process.env.GITHUB_OUTPUT, out)
  }
  process.stdout.write(`Guides promotion prepare finished with status=${result.status}\n`)
  process.exitCode = result.exitCode
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
}
