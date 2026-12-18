import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { deflateRawSync } from 'node:zlib'
import yaml from 'js-yaml'
import { publishUat } from './publish-uat.mjs'
import { readCurrentUat } from './deployment.mjs'
import {
  buildIsolatedCliEnv,
  classifyWorkflowSelection,
  formatPromotionSummary,
  parsePromotionDispatchInputs,
  scrubSecrets,
  verifyPromotionPatchScope,
} from './prepare.mjs'
import {
  applyPatchInScratch,
  authenticatePromotionHandoff,
  buildPromotionBranchName,
  checkSinglePrAndBaseline,
  createGitHubApi,
  openSinglePromotionPr,
  parseZip,
  validateWriterContext,
  verifyPatchScope,
} from './open-pr.mjs'

const sha256 = data => createHash('sha256').update(data).digest('hex')

const gitArtifact = { id: 900, name: 'guides-git-publication-888-1', bytes: 101, sha256: '9'.repeat(64) }

function publicationFor(resultBytes) {
  return JSON.stringify({
    kind: 'git', runId: 888, enCommitSha: 'e'.repeat(40), masterSha: 'f'.repeat(40), resultSha256: sha256(resultBytes),
    actorId: 123, headSha: 'f'.repeat(40), event: 'push', scanStartMs: Date.now(), artifacts: [gitArtifact],
  })
}

function publisherTimeline(path, attempt = 1, alteredArtifact = {}, newer = []) {
  const run = {
    id: 888, run_attempt: attempt, event: 'push', head_sha: 'f'.repeat(40), head_branch: 'master',
    path: '.github/workflows/sync-master-tooling-to-dev.yml', workflow_id: 325883305,
    repository: { id: 660446555 }, head_repository: { id: 660446555 },
    status: 'completed', conclusion: 'success', updated_at: '2026-12-01T00:00:00Z',
    actor: { id: 123 }, triggering_actor: { id: 123 },
  }
  const workflow_runs = [...newer.map(row => ({
    ...run, id: row.runId, event: row.event, head_sha: row.headSha,
    actor: { id: row.actorId }, triggering_actor: { id: row.actorId },
    updated_at: new Date(Date.UTC(2026, 11, 1, 1, 0, row.runId - 888)).toISOString(),
    ...row.change,
  })), run]
  if (path === '/actions/workflows/sync-master-tooling-to-dev.yml/runs?branch=master&per_page=20') {
    return { data: { total_count: workflow_runs.length, workflow_runs } }
  }
  if (path === '/actions/workflows/fetch-docs.yml/runs?branch=master&per_page=20') {
    return { data: { total_count: 0, workflow_runs: [] } }
  }
  const producer = workflow_runs.find(row => path.startsWith(`/actions/runs/${row.id}/`))
  if (path === `/actions/runs/${producer?.id}/attempts/1/jobs?per_page=100&page=1`) {
    return { data: { total_count: 1, jobs: [{
      id: producer.id, run_id: producer.id, run_attempt: 1, head_sha: producer.head_sha, status: 'completed', conclusion: 'success',
      name: 'Merge exact master tooling into dev through a validated PR',
      steps: ['Validate and publish Git Guides', 'Retain Git Guides publication evidence'].map(name => ({ name, conclusion: 'success' })),
    }] } }
  }
  if (path === `/actions/runs/${producer?.id}/artifacts?per_page=100&page=1`) {
    const proof = newer.find(item => item.runId === producer.id)?.artifact ?? gitArtifact
    const artifact = {
      id: proof.id, name: proof.name, size_in_bytes: proof.bytes, digest: 'sha256:' + proof.sha256,
      expired: false, expires_at: new Date(Date.now() + 86400_000).toISOString(),
      workflow_run: { id: producer.id, head_sha: producer.head_sha, head_branch: 'master', repository_id: 660446555, head_repository_id: 660446555 },
      ...alteredArtifact,
    }
    const artifacts = alteredArtifact.duplicate ? [artifact, { ...artifact, id: 901 }] : [artifact]
    return { data: { total_count: artifacts.length, artifacts } }
  }
  throw Error('Unexpected publisher query: ' + path)
}

function buildStoredZip(files, compress = false) {
  const localParts = []
  const centralParts = []
  let offset = 0
  for (const [name, content] of Object.entries(files)) {
    const raw = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8')
    const data = compress ? deflateRawSync(raw) : raw
    const method = compress ? 8 : 0
    const nameBytes = Buffer.from(name, 'utf8')

    const local = Buffer.alloc(30 + nameBytes.length)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(method, 8)
    local.writeUInt32LE(data.length, 18)
    local.writeUInt32LE(raw.length, 22)
    local.writeUInt16LE(nameBytes.length, 26)
    nameBytes.copy(local, 30)
    localParts.push(local, data)

    const central = Buffer.alloc(46 + nameBytes.length)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(method, 10)
    central.writeUInt32LE(data.length, 20)
    central.writeUInt32LE(raw.length, 24)
    central.writeUInt16LE(nameBytes.length, 28)
    central.writeUInt32LE(offset, 42)
    nameBytes.copy(central, 46)
    centralParts.push(central)

    offset += local.length + data.length
  }
  const centralBuf = Buffer.concat(centralParts)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(Object.keys(files).length, 8)
  eocd.writeUInt16LE(Object.keys(files).length, 10)
  eocd.writeUInt32LE(centralBuf.length, 12)
  eocd.writeUInt32LE(offset, 16)
  return Buffer.concat([...localParts, centralBuf, eocd])
}

function initMasterRepo(root, files) {
  const git = (...args) => execFileSync('git', ['-C', root, ...args], {
    encoding: 'utf8',
    env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' },
  })
  mkdirSync(root, { recursive: true })
  git('init', '-q', '--initial-branch=master')
  for (const [rel, content] of Object.entries(files)) {
    const file = join(root, rel)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, content)
  }
  git('add', '.')
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'Initial master')
  return {
    masterSha: git('rev-parse', 'HEAD').trim(),
    treeSha: git('rev-parse', 'HEAD^{tree}').trim(),
    git,
  }
}

test('workflow YAML enforces workflow_dispatch-only, dry_run default true, privilege split, and pinned action SHAs', () => {
  const workflow = yaml.load(readFileSync(new URL('../../../.github/workflows/shared-docs-promote-guides.yml', import.meta.url), 'utf8'))
  assert.deepEqual(Object.keys(workflow.on), ['workflow_dispatch'])
  assert.equal(workflow.on.workflow_dispatch.inputs.dry_run.default, true)
  assert.equal(workflow.on.workflow_dispatch.inputs.pages.default, 'all-eligible')
  assert.deepEqual(workflow.permissions, { contents: 'read' })
  assert.equal(workflow.concurrency.group, 'shared-docs-promote-guides')
  assert.equal(workflow.concurrency['cancel-in-progress'], false)
  assert.deepEqual(Object.keys(workflow.jobs), ['prepare_promotion', 'authenticate_publication', 'open_promotion_pr'])
  const verify = workflow.jobs.authenticate_publication
  assert.deepEqual(verify.permissions, { actions: 'read', contents: 'read' })
  assert.match(verify.if, /preview-only/)
  assert.match(verify.if, /prepared/)
  assert.deepEqual(workflow.jobs.open_promotion_pr.needs, ['prepare_promotion', 'authenticate_publication'])
  assert.match(workflow.jobs.open_promotion_pr.if, /needs.authenticate_publication.result == 'success'/)
  assert.equal(verify.steps.at(-1).env.GH_TOKEN, '${{ github.token }}')
  assert.equal(workflow.jobs.prepare_promotion.steps.some(step => step.env?.GH_TOKEN), false)
  assert.deepEqual(workflow.jobs.prepare_promotion.permissions, { contents: 'read' })
  assert.deepEqual(workflow.jobs.open_promotion_pr.permissions, { actions: 'read', contents: 'write', 'pull-requests': 'write' })
  for (const job of Object.values(workflow.jobs)) {
    for (const step of job.steps) {
      if (step.uses) assert.match(step.uses, /@[0-9a-f]{40}$/)
    }
  }
})

function deploymentFixture() {
  const creator = { type: 'Bot', id: 1234 }
  const environment = 'shared-guides-uat-en'
  const payload = {
    site: 'en', environment: 'uat', mode: 'rebuild', sourceRepository: 'zdoc', sourceSha: 'd'.repeat(40),
    finalDeployedDigest: 'sha256:' + 'f'.repeat(64), jenkinsBuildIdentity: 'vdc-jenkins/english-uat/42', status: 'succeeded',
  }
  const deployment = {
    creator, id: 10, task: 'deploy', environment, original_environment: environment,
    production_environment: false, sha: payload.sourceSha, payload,
  }
  const status = {
    creator, id: 20, environment, state: 'success',
    deployment_url: 'https://api.github.com/repos/zilliztech/zdoc/deployments/10',
  }
  return { deployment, status, evidence: { record: payload, github: { deploymentId: 10, statusId: 20, botId: creator.id } } }
}

test('release publisher checks rollout inputs offline and only posts a success for the exact created deployment', async () => {
  const { deployment, status } = deploymentFixture()
  const record = deployment.payload
  const env = { ZDOC_SHA: deployment.sha, DEPLOYED_IMAGE_DIGEST: record.finalDeployedDigest, BUILD_NUMBER: '42' }
  const offline = await publishUat(record, env, false, () => assert.fail())
  assert.equal(offline.deployment.auto_merge, false)
  assert.equal(offline.deployment.ref, record.sourceSha)
  assert.deepEqual(offline.deployment.payload, record)
  const config = { ...env, GUIDES_UAT_BOT_ID: '1234', GUIDES_UAT_DEPLOYMENT_TOKEN: 'fixture' }
  for (const key of Object.keys(env)) {
    await assert.rejects(publishUat(record, { ...config, [key]: 'wrong' }, true, () => assert.fail()), /differs/)
  }
  await assert.rejects(publishUat({ ...record, status: 'failed' }, config, true, () => assert.fail()), /successful/)
  const calls = []
  const run = created => publishUat(record, config, true, async (url, options) => {
    assert.equal(options.method, 'POST')
    assert.equal(options.redirect, 'error')
    assert.equal(options.headers.Authorization, 'Bearer fixture')
    calls.push(url)
    assert.deepEqual(JSON.parse(options.body), calls.length === 1 ? offline.deployment : offline.status)
    return Response.json(calls.length === 1 ? created : status, { status: 201 })
  })
  await assert.rejects(run({ ...deployment, sha: 'c'.repeat(40) }), /differs/)
  assert.equal(calls.length, 1)
  calls.length = 0
  assert.deepEqual(await run(deployment), { deploymentId: 10, statusId: 20 })
  const api = 'https://api.github.com/repos/zilliztech/zdoc/deployments'
  assert.deepEqual(calls, [api, api + '/10/statuses'])
})

test('automatic dispatch needs a dedicated release bot and isolates Jenkins and GitHub credentials', () => {
  const jobs = yaml.load(readFileSync(new URL('../../../.github/workflows/shared-docs-promote-guides.yml', import.meta.url), 'utf8')).jobs
  const validate = jobs.prepare_promotion.steps[0]
  const command = env => execFileSync('bash', ['-c', validate.run], {
    env: { JENKINS_BUILD: '', UAT_BUILD: '', DRY_RUN: 'true', PAGES: 'all-eligible', GUIDES_UAT_BOT_ID: '', ...env },
    stdio: 'pipe',
  })
  assert.throws(() => command({}), /GUIDES_UAT_BOT_ID/)
  assert.throws(() => command({ GUIDES_UAT_BOT_ID: '41898282' }), /GUIDES_UAT_BOT_ID/)
  command({ GUIDES_UAT_BOT_ID: '1234' })
  command({ JENKINS_BUILD: '42' })
  command({ UAT_BUILD: 'vdc-jenkins/english-uat/42' })
  const prepare = jobs.prepare_promotion.steps.find(step => step.id === 'prepare')
  const writer = jobs.open_promotion_pr.steps.find(step => step.id === 'open_pr')
  for (const step of [validate, prepare, writer]) assert.equal(step.env.GUIDES_UAT_BOT_ID, '${{ vars.GUIDES_UAT_BOT_ID }}')
  assert.match(writer.env.PROMOTION_SOURCE, /github-deployment/)
  assert.match(prepare.env.VDC_JENKINS_PREVIEW_API_TOKEN, /inputs.jenkins_build && secrets/)
  const clean = buildIsolatedCliEnv({
    GUIDES_UAT_BOT_ID: '1234', VDC_JENKINS_PREVIEW_USER: 'jenkins', GH_TOKEN: 'secret', VDC_JENKINS_EVIDENCE_ROOT: '/fake',
  }, 'github', 'token')
  assert.equal(clean.GUIDES_UAT_BOT_ID, '1234')
  assert.ok(!Object.keys(clean).some(key => /TOKEN|JENKINS/.test(key)))
})

test('only the newest English deployment and its latest success by the configured bot qualify', async () => {
  const { deployment, status, evidence } = deploymentFixture()
  const read = (first, last = status) => readCurrentUat('1234', async (url, options) => {
    assert.equal(options.redirect, 'error')
    assert.equal(options.headers.Authorization, undefined)
    const base = 'https://api.github.com/repos/zilliztech/zdoc/deployments'
    if (url === base + '?environment=shared-guides-uat-en&per_page=1') return Response.json(first ? [first] : [])
    assert.equal(url, base + '/10/statuses?per_page=1')
    return Response.json(last ? [last] : [])
  })
  assert.deepEqual(await read(deployment), evidence)
  for (const id of ['', '41898282', '1.1', '0012', undefined]) {
    await assert.rejects(readCurrentUat(id, () => assert.fail()), /GUIDES_UAT_BOT_ID/)
  }
  await assert.rejects(read(null), /No English UAT/)
  await assert.rejects(read(deployment, null), /No English UAT/)
  const human = { type: 'User', id: 1234 }
  for (const delta of [{ creator: human }, { creator: { type: 'Bot', id: 4321 } }, { environment: 'prod' }]) {
    await assert.rejects(read({ ...deployment, ...delta }), /Untrusted/)
    await assert.rejects(read(deployment, { ...status, ...delta }), /Untrusted/)
  }
  for (const delta of [{ sha: 'b'.repeat(40) }, { production_environment: true }, { original_environment: 'test' }, { task: 'other' }]) {
    await assert.rejects(read({ ...deployment, ...delta }), /Expected a successful/)
  }
  for (const delta of [{ status: 'pending' }, { finalDeployedDigest: 'tag' }, { site: 'zh-CN' }, { extra: 'value' }]) {
    await assert.rejects(read({ ...deployment, payload: { ...deployment.payload, ...delta } }))
  }
  for (const state of ['inactive', 'error', 'pending', 'failure', 'in_progress']) {
    await assert.rejects(read(deployment, { ...status, state }), /no matching successful/)
  }
  await assert.rejects(read(deployment, { ...status, deployment_url: 'https://other.invalid' }), /no matching successful/)
  await assert.rejects(readCurrentUat('1234', async () => new Response('', { status: 403 })), /HTTP 403/)
  await assert.rejects(readCurrentUat('1234', async () => new Response('x'.repeat(524289))), /512 KiB/)
})

test('parsePromotionDispatchInputs validates build exclusivity, page IDs, and dry_run', () => {
  assert.deepEqual(parsePromotionDispatchInputs({ JENKINS_BUILD: '150', PAGES: 'first,second', DRY_RUN: 'false' }), {
    source: 'jenkins',
    build: '150',
    pages: ['first', 'second'],
    dryRun: false,
  })
  assert.deepEqual(parsePromotionDispatchInputs({ UAT_BUILD: 'vdc-jenkins/english-uat/42', PAGES: 'all-eligible' }), {
    source: 'mount',
    build: 'vdc-jenkins/english-uat/42',
    pages: 'all-eligible',
    dryRun: true,
  })
  assert.throws(() => parsePromotionDispatchInputs({ JENKINS_BUILD: '1', UAT_BUILD: 'vdc-jenkins/english-uat/1' }), /not both/)
  assert.deepEqual(parsePromotionDispatchInputs({}), {
    source: 'github', build: 'current', pages: 'all-eligible', dryRun: true,
  })
  assert.throws(() => parsePromotionDispatchInputs({ JENKINS_BUILD: '0' }), /positive integer/)
  assert.throws(() => parsePromotionDispatchInputs({ JENKINS_BUILD: '12', PAGES: '../escape' }), /comma-separated list/)
  assert.throws(() => parsePromotionDispatchInputs({ JENKINS_BUILD: '12', PAGES: 'first,' }), /comma-separated list/)
  assert.throws(() => parsePromotionDispatchInputs({ JENKINS_BUILD: '12', PAGES: ',first' }), /comma-separated list/)
  assert.throws(() => parsePromotionDispatchInputs({ JENKINS_BUILD: '12', PAGES: 'first,,second' }), /comma-separated list/)
  assert.throws(() => parsePromotionDispatchInputs({ JENKINS_BUILD: '12', PAGES: 'first\nsecond' }), /comma-separated list/)
  assert.throws(() => parsePromotionDispatchInputs({ JENKINS_BUILD: '12', PAGES: 'active' }), /Invalid Guides page ID/)
  assert.throws(() => parsePromotionDispatchInputs({ JENKINS_BUILD: '12', PAGES: 'first,first' }), /duplicate/)
  const basic = Buffer.from('jenkins-user:secret-token', 'utf8').toString('base64')
  assert.equal(scrubSecrets(`Authorization: Basic ${basic} token-xyz`, [basic, 'token-xyz']), 'Authorization: Basic [REDACTED] [REDACTED]')
})

test('classifyWorkflowSelection surfaces PROMOTE_PAGE_NOT_FOUND and PROMOTE_NOTHING_TO_DO as non-error notices and fails closed on blocked pages', () => {
  const preview = {
    status: 'preview',
    pages: [
      { page: 'first', status: 'eligible' },
      { page: 'second', status: 'unnecessary' },
      { page: 'third', status: 'blocked', reason: 'Locked next changed after UAT' },
    ],
  }
  const mixed = classifyWorkflowSelection(preview, ['first', 'second', 'missing-page'])
  assert.deepEqual(mixed.eligible, ['first'])
  assert.deepEqual(mixed.blocked, [])
  assert.deepEqual(mixed.notices.map(n => [n.code, n.page]), [
    ['PROMOTE_NOTHING_TO_DO', 'second'],
    ['PROMOTE_PAGE_NOT_FOUND', 'missing-page'],
  ])

  const onlyMissing = classifyWorkflowSelection(preview, ['missing-page'])
  assert.deepEqual(onlyMissing.eligible, [])
  assert.deepEqual(onlyMissing.blocked, [])
  assert.deepEqual(onlyMissing.notices.map(n => n.code), ['PROMOTE_PAGE_NOT_FOUND', 'PROMOTE_NOTHING_TO_DO'])

  const allUnnecessary = classifyWorkflowSelection({
    status: 'preview',
    pages: [{ page: 'second', status: 'unnecessary' }],
  }, 'all-eligible')
  assert.deepEqual(allUnnecessary.eligible, [])
  assert.deepEqual(allUnnecessary.blocked, [])
  assert.deepEqual(allUnnecessary.notices.map(n => n.code), ['PROMOTE_NOTHING_TO_DO'])

  const blocked = classifyWorkflowSelection(preview, ['first', 'third'])
  assert.equal(blocked.blocked.length, 1)
  assert.match(blocked.blocked[0], /^third: Locked next changed/)

  const automatic = classifyWorkflowSelection(preview, 'all-eligible')
  assert.deepEqual(automatic.eligible, ['first'])
  assert.deepEqual(automatic.blocked, [])
  assert.equal(automatic.notices[0].code, 'PROMOTE_PAGE_BLOCKED')
  assert.match(automatic.notices[0].message, /Locked next changed/)
  const allBlocked = classifyWorkflowSelection({...preview, pages: preview.pages.slice(1)}, 'all-eligible')
  assert.deepEqual(allBlocked.blocked, ['third: Locked next changed after UAT'])
  assert.ok(!allBlocked.notices.some(n => n.code === 'PROMOTE_NOTHING_TO_DO'))

  const summary = formatPromotionSummary({
    status: 'noop',
    source: 'jenkins',
    build: '150',
    dryRun: true,
    requestedPages: ['missing-page', 'second'],
    notices: mixed.notices,
  })
  assert.match(summary, /PROMOTE_PAGE_NOT_FOUND/)
  assert.match(summary, /PROMOTE_NOTHING_TO_DO/)
})

test('verifyPromotionPatchScope and verifyPatchScope enforce strict line-by-line diff grammar and reject bypass payloads', () => {
  const validPatch = [
    'diff --git a/shared-docs/guides/pages/first/lock.yaml b/shared-docs/guides/pages/first/lock.yaml',
    '--- a/shared-docs/guides/pages/first/lock.yaml',
    '+++ b/shared-docs/guides/pages/first/lock.yaml',
    '@@ -1 +1 @@',
    '-current: a',
    '+current: b',
  ].join('\n') + '\n'
  for (const verify of [verifyPromotionPatchScope, verifyPatchScope]) {
    assert.deepEqual(verify(validPatch, ['first']), ['shared-docs/guides/pages/first/lock.yaml'])
    assert.throws(() => verify(validPatch, ['first', 'second']), /[Mm]issing lock\.yaml/)
    assert.throws(() => verify(validPatch.replaceAll('shared-docs/guides/pages/first/lock.yaml', '.github/workflows/evil.yml'), ['first']), /unauthorized path/)
    assert.throws(() => verify(validPatch + 'new mode 100755\n', ['first']), /forbidden or unrecognized/)

    // Quoted diff header bypass attempt
    const quotedPatch = [
      'diff --git "a/shared-docs/guides/pages/first/lock.yaml" "b/shared-docs/guides/pages/first/lock.yaml"',
      '--- a/shared-docs/guides/pages/first/lock.yaml',
      '+++ b/shared-docs/guides/pages/first/lock.yaml',
      '@@ -1 +1 @@',
      '-current: a',
      '+current: b',
    ].join('\n') + '\n'
    assert.throws(() => verify(quotedPatch, ['first']), /invalid diff header/)

    // Plain unified-diff section injected after a valid git diff hunk
    const injectedUnified = validPatch + [
      '--- a/.github/workflows/pwn.yml',
      '+++ b/.github/workflows/pwn.yml',
      '@@ -0,0 +1 @@',
      '+run: evil',
    ].join('\n') + '\n'
    assert.throws(() => verify(injectedUnified, ['first']), /unexpected source header/)

    // Mismatched target header
    const mismatchedTarget = [
      'diff --git a/shared-docs/guides/pages/first/lock.yaml b/shared-docs/guides/pages/first/lock.yaml',
      '--- a/shared-docs/guides/pages/first/lock.yaml',
      '+++ b/.github/workflows/pwn.yml',
      '@@ -1 +1 @@',
      '-current: a',
      '+current: b',
    ].join('\n') + '\n'
    assert.throws(() => verify(mismatchedTarget, ['first']), /unexpected target header/)
  }
})

test('openSinglePromotionPr enforces write permission, authenticates handoff digest, pauses on existing open PR or drift, and opens one PR', async t => {
  const root = mkdtempSync(join(tmpdir(), 'promote-open-pr-test-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const a = 'a'.repeat(40)
  const b = 'b'.repeat(40)
  const lockPath = 'shared-docs/guides/pages/first/lock.yaml'
  const beforeLock = `schema_version: 1\ncurrent: ${a}\nnext: ${b}\n`
  const afterLock = `schema_version: 1\ncurrent: ${b}\nnext: ${b}\n`
  const repoDir = join(root, 'master')
  const { masterSha, treeSha, git } = initMasterRepo(repoDir, { [lockPath]: beforeLock })

  writeFileSync(join(repoDir, lockPath), afterLock)
  const patchText = git('diff', '--no-ext-diff', '--no-textconv', '--no-color', '--full-index')
  git('checkout', '--', lockPath)

  const previewBytes = Buffer.from(JSON.stringify({ schema_version: 1, observation: 'jenkins-direct', status: 'preview', build: '150', pages: [] }) + '\n')
  const resultObj = {
    schema_version: 1,
    observation: 'jenkins-direct',
    status: 'prepared',
    build: '150',
    previewSha256: sha256(previewBytes),
    baseline: { master: masterSha, dev: 'd'.repeat(40), upstream: 'c'.repeat(40) },
    deployment: { status: 'build-validated' },
    selected: ['first'],
    pages: [{ page: 'first', lock: { from: { current: a, next: b }, to: { current: b, next: b } }, edits: [lockPath] }],
    reasons: [],
    patchSha256: sha256(patchText),
    imageLabels: { status: 'pending' },
    operatorAcceptance: { status: 'pending' },
    openUpdatePrs: { status: 'unobserved' },
  }
  const resultBytes = Buffer.from(JSON.stringify(resultObj) + '\n')
  const handoffObj = {
    schemaVersion: 1,
    workflowPath: '.github/workflows/shared-docs-promote-guides.yml',
    runId: 999,
    runAttempt: 1,
    actor: 'alice',
    source: 'jenkins',
    observation: 'jenkins-direct',
    build: '150',
    requestedPages: ['first'],
    selectedPages: ['first'],
    touchedPaths: [lockPath],
    masterSha,
    devSha: 'd'.repeat(40),
    upstreamSha: 'c'.repeat(40),
    previewSha256: sha256(previewBytes),
    resultSha256: sha256(resultBytes),
    patchSha256: sha256(patchText),
    notices: [{ code: 'PROMOTE_PAGE_NOT_FOUND', page: 'ghost', message: 'ghost: Page not found' }],
    honesty: { imageLabels: { status: 'pending' }, operatorAcceptance: { status: 'pending' }, openUpdatePrs: { status: 'unobserved' } },
  }
  const handoffBytes = Buffer.from(JSON.stringify(handoffObj) + '\n')
  const zipBytes = buildStoredZip({
    'promotion-handoff.json': handoffBytes,
    'promotion-preview.json': previewBytes,
    'promotion-result.json': resultBytes,
    'promotion.patch': Buffer.from(patchText, 'utf8'),
  }, true)
  const parsedZip = parseZip(zipBytes)
  assert.equal(parsedZip.size, 4)

  const ctx = validateWriterContext({
    GITHUB_ACTIONS: 'true',
    GITHUB_SERVER_URL: 'https://github.com',
    GITHUB_API_URL: 'https://api.github.com',
    GITHUB_REPOSITORY: 'zilliztech/zdoc',
    GITHUB_REPOSITORY_ID: '660446555',
    GITHUB_REF: 'refs/heads/master',
    GITHUB_REF_PROTECTED: 'true',
    GITHUB_EVENT_NAME: 'workflow_dispatch',
    GITHUB_SHA: masterSha,
    GITHUB_WORKFLOW_SHA: masterSha,
    GITHUB_WORKFLOW_REF: 'zilliztech/zdoc/.github/workflows/shared-docs-promote-guides.yml@refs/heads/master',
    GITHUB_JOB: 'open_promotion_pr',
    GITHUB_RUN_ID: '999',
    GITHUB_RUN_ATTEMPT: '1',
    GITHUB_ACTOR: 'alice',
    PROMOTION_SOURCE: 'jenkins-direct',
    PROMOTION_PUBLICATION: publicationFor(resultBytes),
    HANDOFF_ARTIFACT_ID: '555',
    HANDOFF_ARTIFACT_DIGEST: sha256(zipBytes),
    HANDOFF_SHA256: sha256(handoffBytes),
  })

  function makeMockApi({ permission = 'write', liveDev = 'd'.repeat(40), attempt = 1, alteredArtifact, newer, liveMaster = masterSha, openPulls = [], branchExists = false, zipOverride = zipBytes, runStatus = 'in_progress' } = {}) {
    const mutations = []
    return {
      mutations,
      async request(path, opts = {}) {
        const method = opts.method ?? 'GET'
        if (method !== 'GET') mutations.push({ method, path, body: opts.body })
        if (path === '/collaborators/alice/permission') return { status: 200, data: { permission } }
        if (path === '/actions/runs/999/attempts/1') {
          return {
            status: 200,
            data: {
              id: 999, run_attempt: 1, status: runStatus, head_sha: masterSha, head_branch: 'master', event: 'workflow_dispatch',
              path: '.github/workflows/shared-docs-promote-guides.yml',
              repository: { id: 660446555 }, head_repository: { id: 660446555 },
            },
          }
        }
        if (path === '/actions/runs/999/attempts/1/jobs?per_page=100') {
          return {
            status: 200,
            data: {
              total_count: 2,
              jobs: ['prepare_promotion', 'authenticate_publication'].map(name => ({
                name, run_id: 999, run_attempt: 1, head_sha: masterSha, status: 'completed', conclusion: 'success',
              })),
            },
          }
        }
        if (path === '/actions/runs/999/artifacts?per_page=100') {
          return {
            status: 200,
            data: {
              total_count: 1,
              artifacts: [{
                id: 555,
                name: 'shared-guides-promotion-handoff-999-1',
                expired: false,
                digest: `sha256:${sha256(zipBytes)}`,
                size_in_bytes: zipBytes.length,
                workflow_run: { id: 999, head_sha: masterSha, head_branch: 'master', repository_id: 660446555, head_repository_id: 660446555 },
              }],
            },
          }
        }
        if (path === '/actions/artifacts/555/zip') return { status: 200, data: zipOverride }
        if (path === '/git/ref/heads/master') return { status: 200, data: { object: { sha: liveMaster } } }
        if (path === '/git/ref/heads/dev') return { status: 200, data: { object: { sha: liveDev } } }
        if (path.startsWith('/actions/workflows/') || path.startsWith('/actions/runs/')) return publisherTimeline(path, attempt, alteredArtifact, newer)
        if (path.startsWith('/pulls?state=open')) return { status: 200, data: openPulls }
        if (path === `/git/ref/heads/${buildPromotionBranchName('150', sha256(patchText))}`) {
          return branchExists ? { status: 200, data: { ref: 'exists' } } : { status: 404, data: null }
        }
        if (path === `/git/commits/${masterSha}`) return { status: 200, data: { tree: { sha: treeSha } } }
        if (method === 'POST' && path === '/git/trees') return { status: 201, data: { sha: 'e'.repeat(40) } }
        if (method === 'POST' && path === '/git/commits') return { status: 201, data: { sha: 'f'.repeat(40) } }
        if (method === 'POST' && path === '/git/refs') return { status: 201, data: { ref: opts.body.ref } }
        if (method === 'POST' && path === '/pulls') return { status: 201, data: { number: 1850 } }
        throw new Error(`Unexpected API call: ${method} ${path}`)
      },
    }
  }

  // 1. Unauthorized actor (read-only) fails closed with zero mutations.
  const readOnlyApi = makeMockApi({ permission: 'read' })
  await assert.rejects(() => openSinglePromotionPr({ api: readOnlyApi, workspace: repoDir, ctx }), /lacks write permission/)
  assert.equal(readOnlyApi.mutations.length, 0)

  // 2. Existing same-repo open promotion PR targeting master pauses cleanly with zero mutations (single-PR handoff).
  const existingPrApi = makeMockApi({
    openPulls: [{
      number: 77,
      base: { ref: 'master' },
      head: { ref: 'shared-docs-promote/guides-149-abcdef012345', repo: { id: 660446555 } },
    }],
  })
  const pausedOpen = await openSinglePromotionPr({ api: existingPrApi, workspace: repoDir, ctx })
  assert.deepEqual(pausedOpen, { status: 'paused', mutationRequested: false, reason: 'OPEN_PROMOTION_PR_77' })
  assert.equal(existingPrApi.mutations.length, 0)

  // 2b. External fork PR with matching branch prefix MUST NOT DoS/block promotion!
  const forkPrApi = makeMockApi({
    openPulls: [
      { number: 666, base: { ref: 'master' }, head: { ref: 'shared-docs-promote/guides-dos', repo: { id: 999999 } } },
      { number: 667, base: { ref: 'dev' }, head: { ref: 'shared-docs-promote/guides-non-master', repo: { id: 660446555 } } },
    ],
  })
  const createdDespiteForkPr = await openSinglePromotionPr({ api: forkPrApi, workspace: repoDir, ctx })
  assert.equal(createdDespiteForkPr.status, 'created')
  assert.equal(createdDespiteForkPr.prNumber, 1850)

  // 3. Drifted master pauses cleanly with zero mutations.
  const driftedApi = makeMockApi({ liveMaster: '9'.repeat(40) })
  const pausedDrift = await openSinglePromotionPr({ api: driftedApi, workspace: repoDir, ctx })
  assert.deepEqual(pausedDrift, { status: 'paused', mutationRequested: false, reason: 'MASTER_DRIFTED' })
  assert.equal(driftedApi.mutations.length, 0)

  // 4. Tampered handoff ZIP fails closed with zero mutations.
  const tamperedApi = makeMockApi({ zipOverride: Buffer.from('tampered') })
  await assert.rejects(() => openSinglePromotionPr({ api: tamperedApi, workspace: repoDir, ctx }), /digest mismatch/)
  assert.equal(tamperedApi.mutations.length, 0)

  const altered = makeMockApi()
  const forged = { ...ctx, publication: { ...ctx.publication, resultSha256: '1'.repeat(64) } }
  await assert.rejects(openSinglePromotionPr({ api: altered, workspace: repoDir, ctx: forged }), /authenticated English publication/)
  assert.equal(altered.mutations.length, 0)
  for (const [options, reason] of [[{ liveDev: '1'.repeat(40) }, /dev baseline moved/], [{ attempt: 2 }, /BATCH_FETCH_UNAVAILABLE/]]) {
    const stale = makeMockApi(options)
    await assert.rejects(openSinglePromotionPr({ api: stale, workspace: repoDir, ctx }), reason)
    assert.equal(stale.mutations.length, 0)
  }

  for (const alteredArtifact of [
    { id: 902 }, { digest: 'sha256:' + '1'.repeat(64) }, { expired: true }, { expires_at: new Date(0).toISOString() },
    { size_in_bytes: 200 }, { workflow_run: { id: 777 } }, { duplicate: true }, { name: 'guides-checks-888-1' },
  ]) {
    const stale = makeMockApi({ alteredArtifact })
    await assert.rejects(openSinglePromotionPr({ api: stale, workspace: repoDir, ctx }), /publication artifact changed or expired/)
    assert.equal(stale.mutations.length, 0)
  }
  for (const [change, reason] of [
    [{ actorId: 2 }, /run changed/], [{ headSha: 'a'.repeat(40) }, /run changed/], [{ event: 'schedule' }, /run changed/],
    [{ artifacts: [] }, /Incomplete publication proof/], [{ scanStartMs: Date.now() - 37 * 3600_000 }, /verification window/],
    [{ scanStartMs: Date.now() + 6 * 60_000 }, /verification window/],
  ]) {
    const stale = makeMockApi()
    const staleCtx = { ...ctx, publication: { ...ctx.publication, ...change } }
    await assert.rejects(openSinglePromotionPr({ api: stale, workspace: repoDir, ctx: staleCtx }), reason)
    assert.equal(stale.mutations.length, 0)
  }

  // Watermark-only and Chinese-only writes may follow the English commit.
  const skipped = [890, 889].map(runId => ({
    runId, headSha: 'a'.repeat(40), actorId: 321, event: 'schedule',
    artifact: { id: runId + 20, name: `guides-git-publication-${runId}-1`, bytes: 140, sha256: '7'.repeat(64) },
  }))
  const withSkipped = { ...ctx, publication: { ...ctx.publication, skipped } }
  const unchanged = makeMockApi({ newer: skipped })
  assert.equal((await openSinglePromotionPr({ api: unchanged, workspace: repoDir, ctx: withSkipped })).status, 'created')
  const [latest, older] = skipped
  for (const [newer, expected, reason] of [
    [skipped, ctx, /Skipped Git publication changed/],
    [[], withSkipped, /Skipped Git publication missing/],
    [[latest], withSkipped, /Skipped Git publication missing/],
    [[older], withSkipped, /Skipped Git publication changed/],
    ...[{ actorId: 555 }, { event: 'push' }, { headSha: 'd'.repeat(40) }].map(change =>
      [[{ ...latest, ...change }, older], withSkipped, /Skipped Git publication changed/]),
    ...[{ repository: { id: 1 } }, { head_repository: { id: 1 } }, { triggering_actor: { id: 4 } }].map(change =>
      [[{ ...latest, change }, older], withSkipped, /BATCH_FETCH_UNAVAILABLE|GUIDES_SYNC_UNPROVEN/]),
    ...[{ id: 100 }, { name: 'guides-checks-890' }, { bytes: 30 }, { sha256: '3'.repeat(64) }].map(change =>
      [[latest, { ...older, artifact: { ...older.artifact, ...change } }], withSkipped, /publication artifact changed or expired/]),
  ]) {
    const stale = makeMockApi({ newer })
    await assert.rejects(openSinglePromotionPr({ api: stale, workspace: repoDir, ctx: expected }), reason)
    assert.equal(stale.mutations.length, 0)
  }

  // 5. Happy path: opens ONE clean Promotion PR with full audit trail and notices.
  const happyApi = makeMockApi()
  const created = await openSinglePromotionPr({ api: happyApi, workspace: repoDir, ctx })
  assert.equal(created.status, 'created')
  assert.equal(created.prNumber, 1850)
  assert.equal(created.pages.join(','), 'first')
  assert.deepEqual(happyApi.mutations.map(m => `${m.method} ${m.path}`), [
    'POST /git/trees',
    'POST /git/commits',
    'POST /git/refs',
    'POST /pulls',
  ])
  const treePost = happyApi.mutations[0].body
  assert.equal(treePost.base_tree, treeSha)
  assert.deepEqual(treePost.tree, [{ path: lockPath, mode: '100644', type: 'blob', content: afterLock }])
  const prPost = happyApi.mutations[3].body
  assert.equal(prPost.base, 'master')
  assert.equal(prPost.draft, false)
  assert.match(prPost.body, /PROMOTE_PAGE_NOT_FOUND/)
  assert.match(prPost.body, /actions\/runs\/888/)
  assert.match(prPost.body, /Image labels: `pending`/)
})

test('createGitHubApi validates 302 artifact redirects, strips Authorization on blob fetch, and enforces streaming byte cap', async () => {
  // 1. Happy 302 -> external https signed URL strips Authorization header and uses redirect: error
  const calls = []
  const happyApi = createGitHubApi('secret-gh-token', {
    async fetchImpl(url, opts) {
      calls.push({ url: String(url), opts })
      if (calls.length === 1) {
        return {
          status: 302,
          headers: new Headers({ location: 'https://objects.githubusercontent.example/signed?sig=abc' }),
        }
      }
      return {
        status: 200,
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(Buffer.from('hello '))
            controller.enqueue(Buffer.from('zip'))
            controller.close()
          },
        }),
      }
    },
  })
  const dl = await happyApi.request('/actions/artifacts/1/zip', { binary: true })
  assert.equal(dl.status, 200)
  assert.equal(dl.data.toString('utf8'), 'hello zip')
  assert.equal(calls.length, 2)
  assert.equal(calls[0].opts.redirect, 'manual')
  assert.equal(calls[0].opts.headers.Authorization, 'Bearer secret-gh-token')
  assert.equal(calls[1].opts.redirect, 'error')
  assert.equal(calls[1].opts.headers, undefined)

  // 2. Rejects non-https redirect
  const httpRedirectApi = createGitHubApi('token', {
    async fetchImpl() {
      return { status: 302, headers: new Headers({ location: 'http://objects.example/file.zip' }) }
    },
  })
  await assert.rejects(() => httpRedirectApi.request('/actions/artifacts/1/zip', { binary: true }), /Unsafe artifact download redirect/)

  // 3. Rejects redirect back to api.github.com
  const apiRedirectApi = createGitHubApi('token', {
    async fetchImpl() {
      return { status: 302, headers: new Headers({ location: 'https://api.github.com/repos/zilliztech/zdoc/secrets' }) }
    },
  })
  await assert.rejects(() => apiRedirectApi.request('/actions/artifacts/1/zip', { binary: true }), /Unsafe artifact download redirect/)

  // 4. Rejects non-302 response on binary download
  const noRedirectApi = createGitHubApi('token', {
    async fetchImpl() {
      return { status: 200, headers: new Headers() }
    },
  })
  await assert.rejects(() => noRedirectApi.request('/actions/artifacts/1/zip', { binary: true }), /Expected HTTP 302/)

  // 5. Aborts streaming binary response exceeding 4 MiB without buffering unbounded chunks
  let binaryChunksProduced = 0
  let binaryCancelled = false
  const oversizedBinaryApi = createGitHubApi('token', {
    async fetchImpl(url) {
      if (String(url).includes('api.github.com')) {
        return { status: 302, headers: new Headers({ location: 'https://objects.githubusercontent.example/huge.zip' }) }
      }
      return {
        status: 200,
        body: new ReadableStream({
          pull(controller) {
            binaryChunksProduced++
            controller.enqueue(Buffer.alloc(1024 * 1024))
          },
          cancel() {
            binaryCancelled = true
          },
        }),
      }
    },
  })
  await assert.rejects(() => oversizedBinaryApi.request('/actions/artifacts/1/zip', { binary: true }), /exceeds size limit/)
  assert.ok(binaryChunksProduced <= 6, `expected early abort, produced ${binaryChunksProduced} chunks`)
  assert.equal(binaryCancelled, true)

  // 6. Aborts streaming JSON response exceeding 4 MiB
  let jsonCancelled = false
  const oversizedJsonApi = createGitHubApi('token', {
    async fetchImpl() {
      return {
        status: 200,
        body: new ReadableStream({
          pull(controller) {
            controller.enqueue(Buffer.alloc(1024 * 1024, 0x20))
          },
          cancel() {
            jsonCancelled = true
          },
        }),
      }
    },
  })
  await assert.rejects(() => oversizedJsonApi.request('/git/ref/heads/master'), /exceeds size limit/)
  assert.equal(jsonCancelled, true)
})

test('checkSinglePrAndBaseline fails closed with OPEN_PULLS_SCAN_LIMIT when pagination hits 10 full pages', async () => {
  const masterSha = 'a'.repeat(40)
  const fullPage = Array.from({ length: 100 }, (_, i) => ({
    number: i + 1,
    base: { ref: 'master' },
    head: { ref: `feat/unrelated-${i}`, repo: { id: 660446555 } },
  }))
  const api = {
    async request(path) {
      if (path === '/git/ref/heads/master') return { status: 200, data: { object: { sha: masterSha } } }
      if (path.startsWith('/pulls?state=open')) return { status: 200, data: fullPage }
      throw new Error(`Unexpected call: ${path}`)
    },
  }
  const res = await checkSinglePrAndBaseline(api, { master: masterSha }, 'shared-docs-promote/guides-1-aaaaaaaaaaaa')
  assert.deepEqual(res, { ok: false, reason: 'OPEN_PULLS_SCAN_LIMIT' })
})

test('applyPatchInScratch rejects unchanged lock current pin and extra files created in scratch', t => {
  const root = mkdtempSync(join(tmpdir(), 'promote-apply-sec-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const a = 'a'.repeat(40)
  const b = 'b'.repeat(40)
  const lockPath = 'shared-docs/guides/pages/first/lock.yaml'
  const beforeLock = `schema_version: 1\ncurrent: ${a}\nnext: ${b}\n`
  const repoDir = join(root, 'master')
  const { masterSha } = initMasterRepo(repoDir, { [lockPath]: beforeLock })

  const result = {
    pages: [{ page: 'first', lock: { from: { current: a, next: b }, to: { current: b, next: b } } }],
  }

  // 1. Patch only adds a comment without updating current: a -> b (next: b already exists in file!)
  const fakeCommentPatch = [
    `diff --git a/${lockPath} b/${lockPath}`,
    `--- a/${lockPath}`,
    `+++ b/${lockPath}`,
    '@@ -1,3 +1,4 @@',
    ' schema_version: 1',
    ` current: ${a}`,
    ` next: ${b}`,
    `+# ${b}`,
  ].join('\n') + '\n'
  assert.throws(
    () => applyPatchInScratch(repoDir, masterSha, fakeCommentPatch, [lockPath], result),
    /current pin mismatch/,
  )

  // 2. Patch creates an unauthorized extra file in scratch
  const extraFilePatch = [
    `diff --git a/${lockPath} b/${lockPath}`,
    `--- a/${lockPath}`,
    `+++ b/${lockPath}`,
    '@@ -1,3 +1,3 @@',
    ' schema_version: 1',
    `-current: ${a}`,
    `+current: ${b}`,
    ` next: ${b}`,
    'diff --git a/evil.txt b/evil.txt',
    'new file mode 100644',
    '--- /dev/null',
    '+++ b/evil.txt',
    '@@ -0,0 +1 @@',
    '+owned',
  ].join('\n') + '\n'
  assert.throws(
    () => applyPatchInScratch(repoDir, masterSha, extraFilePatch, [lockPath], result),
    /Scratch file set after git apply differs/,
  )
})

test('authenticatePromotionHandoff enforces run status, actor, observation, build, and deployment validation bindings', async t => {
  const root = mkdtempSync(join(tmpdir(), 'promote-auth-sec-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const a = 'a'.repeat(40)
  const b = 'b'.repeat(40)
  const lockPath = 'shared-docs/guides/pages/first/lock.yaml'
  const repoDir = join(root, 'master')
  const { masterSha, git } = initMasterRepo(repoDir, { [lockPath]: `schema_version: 1\ncurrent: ${a}\nnext: ${b}\n` })
  writeFileSync(join(repoDir, lockPath), `schema_version: 1\ncurrent: ${b}\nnext: ${b}\n`)
  const patchText = git('diff', '--no-ext-diff', '--no-textconv', '--no-color', '--full-index')
  git('checkout', '--', lockPath)

  function makeScenario({
    runStatus = 'in_progress',
    handoffActor = 'alice',
    handoffObservation = 'jenkins-direct',
    resultObservation = 'jenkins-direct',
    handoffBuild = '150',
    resultBuild = '150',
    deploymentStatus = 'build-validated',
  } = {}) {
    const automatic = resultObservation === 'github-deployment'
    const deployment = { status: deploymentStatus, ...(automatic ? deploymentFixture().evidence : {}) }
    const baseline = { master: masterSha, dev: 'd'.repeat(40), upstream: 'c'.repeat(40) }
    const previewBytes = Buffer.from(JSON.stringify({ schema_version: 1, observation: resultObservation, status: 'preview', build: resultBuild, pages: [], deployment, baseline }) + '\n')
    const resultBytes = Buffer.from(JSON.stringify({
      schema_version: 1,
      observation: resultObservation,
      status: 'prepared',
      build: resultBuild,
      previewSha256: sha256(previewBytes),
      baseline: { master: masterSha, dev: 'd'.repeat(40), upstream: 'c'.repeat(40) },
      deployment,
      selected: ['first'],
      pages: [{ page: 'first', lock: { from: { current: a, next: b }, to: { current: b, next: b } }, edits: [lockPath] }],
      reasons: [],
      patchSha256: sha256(patchText),
    }) + '\n')
    const handoffBytes = Buffer.from(JSON.stringify({
      schemaVersion: 1,
      workflowPath: '.github/workflows/shared-docs-promote-guides.yml',
      runId: 999,
      runAttempt: 1,
      actor: handoffActor,
      source: automatic ? 'github' : 'jenkins',
      observation: handoffObservation,
      build: handoffBuild,
      requestedPages: ['first'],
      selectedPages: ['first'],
      touchedPaths: [lockPath],
      masterSha,
      devSha: 'd'.repeat(40),
      upstreamSha: 'c'.repeat(40),
      previewSha256: sha256(previewBytes),
      resultSha256: sha256(resultBytes),
      patchSha256: sha256(patchText),
      notices: [],
    }) + '\n')
    const zipBytes = buildStoredZip({
      'promotion-handoff.json': handoffBytes,
      'promotion-preview.json': previewBytes,
      'promotion-result.json': resultBytes,
      'promotion.patch': Buffer.from(patchText, 'utf8'),
    }, true)
    const ctx = validateWriterContext({
      GITHUB_ACTIONS: 'true',
      GITHUB_SERVER_URL: 'https://github.com',
      GITHUB_API_URL: 'https://api.github.com',
      GITHUB_REPOSITORY: 'zilliztech/zdoc',
      GITHUB_REPOSITORY_ID: '660446555',
      GITHUB_REF: 'refs/heads/master',
      GITHUB_REF_PROTECTED: 'true',
      GITHUB_EVENT_NAME: 'workflow_dispatch',
      GITHUB_SHA: masterSha,
      GITHUB_WORKFLOW_SHA: masterSha,
      GITHUB_WORKFLOW_REF: 'zilliztech/zdoc/.github/workflows/shared-docs-promote-guides.yml@refs/heads/master',
      GITHUB_JOB: 'open_promotion_pr',
      GITHUB_RUN_ID: '999',
      GITHUB_RUN_ATTEMPT: '1',
      GITHUB_ACTOR: 'alice',
      PROMOTION_SOURCE: resultObservation,
      GUIDES_UAT_BOT_ID: '1234',
      PROMOTION_PUBLICATION: publicationFor(resultBytes),
      HANDOFF_ARTIFACT_ID: '555',
      HANDOFF_ARTIFACT_DIGEST: sha256(zipBytes),
      HANDOFF_SHA256: sha256(handoffBytes),
    })
    const api = {
      async request(path) {
        if (path === '/actions/runs/999/attempts/1') {
          return {
            status: 200,
            data: {
              id: 999, run_attempt: 1, status: runStatus, head_sha: masterSha, head_branch: 'master', event: 'workflow_dispatch',
              path: '.github/workflows/shared-docs-promote-guides.yml',
              repository: { id: 660446555 }, head_repository: { id: 660446555 },
            },
          }
        }
        if (path === '/actions/runs/999/attempts/1/jobs?per_page=100') {
          return {
            status: 200,
            data: { total_count: 2, jobs: ['prepare_promotion', 'authenticate_publication'].map(name => ({
              name, run_id: 999, run_attempt: 1, head_sha: masterSha, status: 'completed', conclusion: 'success',
            })) },
          }
        }
        if (path === '/actions/runs/999/artifacts?per_page=100') {
          return {
            status: 200,
            data: {
              total_count: 1,
              artifacts: [{
                id: 555, name: 'shared-guides-promotion-handoff-999-1', expired: false,
                digest: `sha256:${sha256(zipBytes)}`, size_in_bytes: zipBytes.length,
                workflow_run: { id: 999, head_sha: masterSha, head_branch: 'master', repository_id: 660446555, head_repository_id: 660446555 },
              }],
            },
          }
        }
        if (path === '/actions/artifacts/555/zip') return { status: 200, data: zipBytes }
        throw new Error(`Unexpected: ${path}`)
      },
    }
    return { api, ctx }
  }

  // Happy baselines (jenkins-direct and uat-evidence)
  const okJenkins = makeScenario()
  assert.equal((await authenticatePromotionHandoff(okJenkins.api, okJenkins.ctx)).result.build, '150')
  const okUat = makeScenario({
    handoffObservation: 'uat-evidence',
    resultObservation: 'uat-evidence',
    handoffBuild: 'vdc-jenkins/english-uat/42',
    resultBuild: 'vdc-jenkins/english-uat/42',
    deploymentStatus: 'record-validated',
  })
  assert.equal((await authenticatePromotionHandoff(okUat.api, okUat.ctx)).result.observation, 'uat-evidence')

  const { evidence } = deploymentFixture()
  const { api, ctx } = makeScenario({
    handoffObservation: 'github-deployment', resultObservation: 'github-deployment',
    handoffBuild: evidence.record.jenkinsBuildIdentity, resultBuild: evidence.record.jenkinsBuildIdentity,
    deploymentStatus: 'record-validated',
  })
  await assert.rejects(authenticatePromotionHandoff(okJenkins.api, { ...okJenkins.ctx, expectedObservation: 'github-deployment' }),
    /observation or build mismatch/)
  let devSha = 'd'.repeat(40)
  const mutations = []
  const writerApi = {
    async request(path, options) {
      if (options?.method === 'POST') {
        mutations.push({ path, body: options.body })
        return { data: { sha: 'e'.repeat(40), number: 42 } }
      }
      if (path === '/collaborators/alice/permission') return { data: { permission: 'write' } }
      if (path === '/git/ref/heads/master') return { data: { object: { sha: masterSha } } }
      if (path === '/git/ref/heads/dev') return { data: { object: { sha: devSha } } }
      if (path.startsWith('/actions/workflows/') || path.startsWith('/actions/runs/888/')) return publisherTimeline(path)
      if (path.startsWith('/pulls?')) return { data: [] }
      if (path.startsWith('/git/ref/heads/shared-docs-promote/')) return { status: 404, data: null }
      if (path.startsWith('/git/commits/')) return { data: { tree: { sha: 'a'.repeat(40) } } }
      return api.request(path, options)
    },
  }
  const open = current => openSinglePromotionPr({
    api: writerApi, ctx, workspace: repoDir, readUat: async bot => {
      assert.equal(bot, '1234')
      return current
    },
  })
  await assert.rejects(open({ ...evidence, github: { ...evidence.github, statusId: 21 } }), /deployment changed/)
  devSha = 'a'.repeat(40)
  await assert.rejects(open(evidence), /dev baseline moved/)
  assert.deepEqual(mutations, [])
  devSha = 'd'.repeat(40)
  assert.equal((await open(evidence)).status, 'created')
  assert.deepEqual(mutations.map(m => m.path), ['/git/trees', '/git/commits', '/git/refs', '/pulls'])
  assert.ok(mutations.at(-1).body.body.includes(evidence.record.finalDeployedDigest))

  // Rejects each missing binding
  const completedRun = makeScenario({ runStatus: 'completed' })
  await assert.rejects(() => authenticatePromotionHandoff(completedRun.api, completedRun.ctx), /run identity mismatch/)

  const wrongActor = makeScenario({ handoffActor: 'bob' })
  await assert.rejects(() => authenticatePromotionHandoff(wrongActor.api, wrongActor.ctx), /actor binding mismatch/)

  const wrongObs = makeScenario({ handoffObservation: 'uat-evidence', resultObservation: 'jenkins-direct' })
  await assert.rejects(() => authenticatePromotionHandoff(wrongObs.api, wrongObs.ctx), /observation or build mismatch/)

  const wrongBuild = makeScenario({ handoffBuild: '150', resultBuild: '151' })
  await assert.rejects(() => authenticatePromotionHandoff(wrongBuild.api, wrongBuild.ctx), /observation or build mismatch/)

  const wrongDeploy = makeScenario({ deploymentStatus: 'record-validated' })
  await assert.rejects(() => authenticatePromotionHandoff(wrongDeploy.api, wrongDeploy.ctx), /deployment is not authenticated/)
})

test('parseZip rejects multi-disk EOCD, encrypted entries, local/central header mismatches, and symlink attributes', () => {
  const baseZip = buildStoredZip({ 'promotion.patch': Buffer.from('ok\n') }, false)
  assert.equal(parseZip(baseZip).get('promotion.patch').toString('utf8'), 'ok\n')

  const eocdPos = baseZip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
  const cdPos = baseZip.readUInt32LE(eocdPos + 16)

  // 1. Multi-disk EOCD
  const multiDisk = Buffer.from(baseZip)
  multiDisk.writeUInt16LE(1, eocdPos + 4)
  assert.throws(() => parseZip(multiDisk), /Multi-disk/)

  // 2. Encrypted entry flag in central directory
  const encrypted = Buffer.from(baseZip)
  encrypted.writeUInt16LE(1, cdPos + 8)
  assert.throws(() => parseZip(encrypted), /Encrypted/)

  // 3. Local vs central filename mismatch
  const nameMismatch = Buffer.from(baseZip)
  nameMismatch[30] = 'x'.charCodeAt(0)
  assert.throws(() => parseZip(nameMismatch), /filename mismatch/)

  // 4. Local vs central method mismatch
  const methodMismatch = Buffer.from(baseZip)
  methodMismatch.writeUInt16LE(8, 8)
  assert.throws(() => parseZip(methodMismatch), /method mismatch/)

  // 5. Symlink external file attributes (0o120777 << 16)
  const symlinkZip = Buffer.from(baseZip)
  symlinkZip.writeUInt32LE((0o120777 << 16) >>> 0, cdPos + 38)
  assert.throws(() => parseZip(symlinkZip), /symlink/)
})

test('workflow YAML input validator rejects trailing commas, empty segments, multiline input, reserved IDs, and duplicates', () => {
  const workflow = yaml.load(readFileSync(new URL('../../../.github/workflows/shared-docs-promote-guides.yml', import.meta.url), 'utf8'))
  const validateStep = workflow.jobs.prepare_promotion.steps.find(step => step.name === 'Validate promotion dispatch inputs')
  assert.ok(validateStep?.run)

  const runValidator = pages => {
    try {
      execFileSync('bash', ['-c', validateStep.run], {
        env: { PATH: process.env.PATH, JENKINS_BUILD: '150', UAT_BUILD: '', DRY_RUN: 'true', PAGES: pages },
        stdio: 'pipe',
      })
      return true
    } catch {
      return false
    }
  }
  assert.equal(runValidator('all-eligible'), true)
  assert.equal(runValidator('first,second-page'), true)
  assert.equal(runValidator('first,'), false)
  assert.equal(runValidator(',first'), false)
  assert.equal(runValidator('first,,second'), false)
  assert.equal(runValidator('first\nsecond'), false)
  assert.equal(runValidator('first,first'), false)
  assert.equal(runValidator('active'), false)
})

test('promotion workflow wires GUIDES_TOC_SOURCE via env with feishu default and buildIsolatedCliEnv allowlists and validates it', () => {
  const workflow = yaml.load(readFileSync(new URL('../../../.github/workflows/shared-docs-promote-guides.yml', import.meta.url), 'utf8'))
  const prepareStep = workflow.jobs.prepare_promotion.steps.find(step => step.id === 'prepare')
  assert.equal(prepareStep?.env?.GUIDES_TOC_SOURCE, "${{ vars.GUIDES_TOC_SOURCE || 'feishu' }}")
  assert.equal(prepareStep?.run?.includes('vars.GUIDES_TOC_SOURCE'), false)

  const defaultEnv = buildIsolatedCliEnv({ PATH: '/usr/bin', UNRELATED_SECRET: 'nope' }, 'uat-build', '')
  assert.equal('GUIDES_TOC_SOURCE' in defaultEnv, false)
  assert.equal('UNRELATED_SECRET' in defaultEnv, false)

  const gitEnv = buildIsolatedCliEnv({ PATH: '/usr/bin', GUIDES_TOC_SOURCE: 'git' }, 'uat-build', '')
  assert.equal(gitEnv.GUIDES_TOC_SOURCE, 'git')

  const feishuEnv = buildIsolatedCliEnv({ PATH: '/usr/bin', GUIDES_TOC_SOURCE: 'feishu' }, 'uat-build', '')
  assert.equal(feishuEnv.GUIDES_TOC_SOURCE, 'feishu')

  const blankEnv = buildIsolatedCliEnv({ PATH: '/usr/bin', GUIDES_TOC_SOURCE: '   ' }, 'uat-build', '')
  assert.equal('GUIDES_TOC_SOURCE' in blankEnv, false)

  assert.throws(
    () => buildIsolatedCliEnv({ PATH: '/usr/bin', GUIDES_TOC_SOURCE: 'invalid' }, 'uat-build', ''),
    /Invalid GUIDES_TOC_SOURCE/,
  )
})
