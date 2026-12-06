import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { deflateRawSync } from 'node:zlib'
import yaml from 'js-yaml'
import {
  classifyWorkflowSelection,
  formatPromotionSummary,
  parsePromotionDispatchInputs,
  scrubSecrets,
  verifyPromotionPatchScope,
} from './prepare.mjs'
import {
  buildPromotionBranchName,
  openSinglePromotionPr,
  parseZip,
  validateWriterContext,
} from './open-pr.mjs'

const sha256 = data => createHash('sha256').update(data).digest('hex')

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
  assert.deepEqual(Object.keys(workflow.jobs), ['prepare_promotion', 'open_promotion_pr'])
  assert.deepEqual(workflow.jobs.prepare_promotion.permissions, { contents: 'read' })
  assert.deepEqual(workflow.jobs.open_promotion_pr.permissions, { actions: 'read', contents: 'write', 'pull-requests': 'write' })
  for (const job of Object.values(workflow.jobs)) {
    for (const step of job.steps) {
      if (step.uses) assert.match(step.uses, /@[0-9a-f]{40}$/)
    }
  }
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
  assert.throws(() => parsePromotionDispatchInputs({}), /exactly one/)
  assert.throws(() => parsePromotionDispatchInputs({ JENKINS_BUILD: '0' }), /positive integer/)
  assert.throws(() => parsePromotionDispatchInputs({ JENKINS_BUILD: '12', PAGES: '../escape' }), /Invalid Guides page ID/)
  assert.throws(() => parsePromotionDispatchInputs({ JENKINS_BUILD: '12', PAGES: 'first,first' }), /duplicate/)
  assert.equal(scrubSecrets('leaked token-xyz here', ['token-xyz']), 'leaked [REDACTED] here')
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

test('verifyPromotionPatchScope accepts authorized lock/page patches and rejects unauthorized paths or mode changes', () => {
  const validPatch = [
    'diff --git a/shared-docs/guides/pages/first/lock.yaml b/shared-docs/guides/pages/first/lock.yaml',
    '--- a/shared-docs/guides/pages/first/lock.yaml',
    '+++ b/shared-docs/guides/pages/first/lock.yaml',
    '@@ -1 +1 @@',
    '-current: a',
    '+current: b',
  ].join('\n') + '\n'
  assert.deepEqual(verifyPromotionPatchScope(validPatch, ['first']), ['shared-docs/guides/pages/first/lock.yaml'])
  assert.throws(() => verifyPromotionPatchScope(validPatch, ['first', 'second']), /missing lock\.yaml/)
  assert.throws(() => verifyPromotionPatchScope(validPatch.replaceAll('shared-docs/guides/pages/first/lock.yaml', '.github/workflows/evil.yml'), ['first']), /unauthorized path/)
  assert.throws(() => verifyPromotionPatchScope(validPatch + 'new mode 100755\n', ['first']), /forbidden file mode/)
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
    HANDOFF_ARTIFACT_ID: '555',
    HANDOFF_ARTIFACT_DIGEST: sha256(zipBytes),
    HANDOFF_SHA256: sha256(handoffBytes),
  })

  function makeMockApi({ permission = 'write', liveMaster = masterSha, openPulls = [], branchExists = false, zipOverride = zipBytes } = {}) {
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
              id: 999, run_attempt: 1, head_sha: masterSha, head_branch: 'master', event: 'workflow_dispatch',
              path: '.github/workflows/shared-docs-promote-guides.yml',
              repository: { id: 660446555 }, head_repository: { id: 660446555 },
            },
          }
        }
        if (path === '/actions/runs/999/attempts/1/jobs?per_page=100') {
          return {
            status: 200,
            data: {
              total_count: 1,
              jobs: [{ name: 'prepare_promotion', run_id: 999, run_attempt: 1, head_sha: masterSha, status: 'completed', conclusion: 'success' }],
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

  // 2. Existing open promotion PR pauses cleanly with zero mutations (single-PR handoff).
  const existingPrApi = makeMockApi({
    openPulls: [{ number: 77, head: { ref: 'shared-docs-promote/guides-149-abcdef012345' } }],
  })
  const pausedOpen = await openSinglePromotionPr({ api: existingPrApi, workspace: repoDir, ctx })
  assert.deepEqual(pausedOpen, { status: 'paused', mutationRequested: false, reason: 'OPEN_PROMOTION_PR_77' })
  assert.equal(existingPrApi.mutations.length, 0)

  // 3. Drifted master pauses cleanly with zero mutations.
  const driftedApi = makeMockApi({ liveMaster: '9'.repeat(40) })
  const pausedDrift = await openSinglePromotionPr({ api: driftedApi, workspace: repoDir, ctx })
  assert.deepEqual(pausedDrift, { status: 'paused', mutationRequested: false, reason: 'MASTER_DRIFTED' })
  assert.equal(driftedApi.mutations.length, 0)

  // 4. Tampered handoff ZIP fails closed with zero mutations.
  const tamperedApi = makeMockApi({ zipOverride: Buffer.from('tampered') })
  await assert.rejects(() => openSinglePromotionPr({ api: tamperedApi, workspace: repoDir, ctx }), /digest mismatch/)
  assert.equal(tamperedApi.mutations.length, 0)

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
  assert.match(prPost.body, /Image labels: `pending`/)
})
