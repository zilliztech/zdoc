'use strict'

const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const workflow = require('./guides-localized-sources')

function writeRel(root, rel, content) {
  const full = path.join(root, rel)
  fs.mkdirSync(path.dirname(full), { recursive: true })
  fs.writeFileSync(full, content, 'utf8')
}

function git(cwd, ...args) {
  return execFileSync('git', ['-C', cwd, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
}

function initRepo(root, branch) {
  git(root, 'init', '--quiet', `--initial-branch=${branch}`)
  git(root, 'config', 'user.name', 'Test Bot')
  git(root, 'config', 'user.email', 'test@example.com')
}

function commitAll(root, msg) {
  git(root, 'add', '.')
  git(root, 'commit', '--quiet', '-m', msg)
  return git(root, 'rev-parse', 'HEAD')
}

function pageYaml(page) {
  return `schema_version: 1
mode: incremental
en_source:
  manual: guides
  shared_page: ${page}
sync_policy: independent
`
}

function baseRecord(recordId, page, pageUrl, docLink = `https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/${page}`) {
  return {
    record_id: recordId,
    base_table_id: 'tbl-zh',
    base_table_name: '从这里开始',
    base_record_index: 0,
    fields: {
      'Placement Type': 'canonical',
      Labels: `标签 ${page}`,
      Slug: page,
      'Page URL': pageUrl,
      Progress: 'Published',
      Targets: ['zilliz.saas'],
      Docs: { text: page, link: docLink },
    },
  }
}

function makeFixture(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'guides-localized-sources-')))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const master = path.join(root, 'master')
  const baseline = path.join(root, 'baseline')
  const workspace = path.join(root, 'workspace')
  fs.mkdirSync(master)
  fs.mkdirSync(baseline)
  fs.mkdirSync(workspace)

  initRepo(master, 'master')
  writeRel(master, 'config/guides/zh-CN/Variables.json', JSON.stringify({ endpoint: 'https://cloud.zilliz.com.cn' }))
  writeRel(master, 'localized-docs/zh-CN/guides/pages/alpha/page.yaml', pageYaml('alpha'))
  writeRel(master, 'localized-docs/zh-CN/guides/pages/alpha/source.md', '# Alpha 页面\n\n使用 {{var.endpoint}} 访问 <UI>集群</UI>。\n')
  writeRel(master, 'localized-docs/zh-CN/guides/pages/beta/page.yaml', pageYaml('beta'))
  writeRel(master, 'localized-docs/zh-CN/guides/pages/beta/source.md', '# Beta 页面\n\n正常兄弟页面内容。\n')
  const masterCommit = commitAll(master, 'initial localized pages')

  initRepo(baseline, 'dev')
  writeRel(baseline, 'content/zh-CN/guides/tutorials/home.md', '---\ntitle: Home\n---\n# Home\n')
  const devCommit = commitAll(baseline, 'initial dev baseline')

  return { root, master, baseline, workspace, masterCommit, devCommit }
}

test('clean no-op when zero localized-page records and zero active pages exist', async t => {
  const fx = makeFixture(t)
  const out = path.join(fx.root, 'out-noop')
  const records = [
    baseRecord('rec-feishu', 'ordinary', 'tutorials/get-started/ordinary', 'https://zilliverse.feishu.cn/wiki/feishutok1'),
  ]
  const bundle = await workflow.generateLocalizedSources({
    records,
    repositoryRoot: fx.master,
    baselineRoot: fx.baseline,
    masterCommit: fx.masterCommit,
    devCommit: fx.devCommit,
    out,
    runId: '100',
  })
  assert.equal(bundle, null)
  assert.equal(fs.existsSync(out), false)
})

test('generates, finalizes, validates, reuses zero-drift, and rebuilds on Git source delta', async t => {
  const fx = makeFixture(t)
  const records = [
    baseRecord('rec-a', 'alpha', 'tutorials/manage-data/alpha'),
    baseRecord('rec-b', 'beta', 'tutorials/manage-data/beta'),
  ]

  // Round 1: cold generation + finalize + validate
  const out1 = path.join(fx.root, 'bundle-1')
  const b1 = await workflow.generateLocalizedSources({
    records,
    repositoryRoot: fx.master,
    baselineRoot: fx.baseline,
    masterCommit: fx.masterCommit,
    devCommit: fx.devCommit,
    out: out1,
    runId: '101',
  })
  assert.equal(b1.cache_eligible, true)
  assert.deepEqual(b1.outcomes.map(o => [o.page, o.status]), [['alpha', 'success'], ['beta', 'success']])

  const fin1 = workflow.finalizeLocalizedPublication({
    workspace: fx.baseline,
    bundleRoot: out1,
    masterSha: fx.masterCommit,
    devBaselineSha: fx.devCommit,
  })
  assert.equal(fin1.outputPaths.length, 2)
  assert.equal(workflow.validateLocalizedPublication({ workspace: fx.baseline }).activeCount, 2)
  const devCommit2 = commitAll(fx.baseline, 'publish round 1')

  // Round 2: identical pinned inputs (even with changed record_id!) => zero-drift reuse
  const recordsMovedId = [
    baseRecord('rec-a-MOVED', 'alpha', 'tutorials/manage-data/alpha'),
    baseRecord('rec-b-MOVED', 'beta', 'tutorials/manage-data/beta'),
  ]
  const out2 = path.join(fx.root, 'bundle-2')
  const b2 = await workflow.generateLocalizedSources({
    records: recordsMovedId,
    repositoryRoot: fx.master,
    baselineRoot: fx.baseline,
    masterCommit: fx.masterCommit,
    devCommit: devCommit2,
    out: out2,
    runId: '102',
  })
  assert.deepEqual(b2.outcomes.map(o => [o.page, o.status]), [['alpha', 'reused'], ['beta', 'reused']])
  assert.equal(b2.effective_active.pages.find(p => p.page === 'alpha').last_seen_record_id, 'rec-a-MOVED')

  // Round 3: Feishu unchanged, Git Chinese source updated on alpha => rebuilds alpha, reuses beta
  writeRel(fx.master, 'localized-docs/zh-CN/guides/pages/alpha/source.md', '# Alpha 页面\n\n更新后的中文内容，使用 {{var.endpoint}}。\n')
  const masterCommit2 = commitAll(fx.master, 'update alpha source')
  const out3 = path.join(fx.root, 'bundle-3')
  const b3 = await workflow.generateLocalizedSources({
    records: recordsMovedId,
    repositoryRoot: fx.master,
    baselineRoot: fx.baseline,
    masterCommit: masterCommit2,
    devCommit: devCommit2,
    out: out3,
    runId: '103',
  })
  assert.deepEqual(b3.outcomes.map(o => [o.page, o.status]), [['alpha', 'success'], ['beta', 'reused']])
  assert.notEqual(b3.outcomes[0].output.sha256, b1.outcomes[0].output.sha256)
  assert.equal(b3.outcomes[1].output.sha256, b1.outcomes[1].output.sha256)
})

test('single-page failure falls back by page_url without blocking sibling and survives record_id change', async t => {
  const fx = makeFixture(t)
  const records = [
    baseRecord('rec-a', 'alpha', 'tutorials/manage-data/alpha'),
    baseRecord('rec-b', 'beta', 'tutorials/manage-data/beta'),
  ]
  const out1 = path.join(fx.root, 'bundle-seed')
  await workflow.generateLocalizedSources({
    records,
    repositoryRoot: fx.master,
    baselineRoot: fx.baseline,
    masterCommit: fx.masterCommit,
    devCommit: fx.devCommit,
    out: out1,
    runId: '201',
  })
  workflow.finalizeLocalizedPublication({ workspace: fx.baseline, bundleRoot: out1 })
  const devCommit2 = commitAll(fx.baseline, 'seed dev')
  const alphaBaselineBytes = fs.readFileSync(path.join(fx.baseline, 'content/zh-CN/guides/tutorials/manage-data/alpha.md'))

  // Corrupt alpha source.md AND update beta source.md AND change record_id!
  writeRel(fx.master, 'localized-docs/zh-CN/guides/pages/alpha/source.md', '---\nslug: /forbidden-shell\n---\n# Broken\n')
  writeRel(fx.master, 'localized-docs/zh-CN/guides/pages/beta/source.md', '# Beta 更新\n\n兄弟页正常发布。\n')
  const masterCommit2 = commitAll(fx.master, 'corrupt alpha update beta')

  const movedRecords = [
    baseRecord('rec-a-NEW-ID', 'alpha', 'tutorials/manage-data/alpha'),
    baseRecord('rec-b-NEW-ID', 'beta', 'tutorials/manage-data/beta'),
  ]
  const out2 = path.join(fx.root, 'bundle-fallback')
  const b2 = await workflow.generateLocalizedSources({
    records: movedRecords,
    repositoryRoot: fx.master,
    baselineRoot: fx.baseline,
    masterCommit: masterCommit2,
    devCommit: devCommit2,
    out: out2,
    runId: '202',
  })

  assert.equal(b2.cache_eligible, false)
  const alphaOutcome = b2.outcomes.find(o => o.page_url === 'tutorials/manage-data/alpha')
  const betaOutcome = b2.outcomes.find(o => o.page_url === 'tutorials/manage-data/beta')
  assert.equal(alphaOutcome.status, 'fallback')
  assert.equal(alphaOutcome.code, 'SOURCE_SHELL_FORBIDDEN')
  assert.equal(betaOutcome.status, 'success')

  workflow.finalizeLocalizedPublication({ workspace: fx.workspace, bundleRoot: out2 })
  assert.deepEqual(
    fs.readFileSync(path.join(fx.workspace, 'content/zh-CN/guides/tutorials/manage-data/alpha.md')),
    alphaBaselineBytes,
  )
  assert.match(
    fs.readFileSync(path.join(fx.workspace, 'content/zh-CN/guides/tutorials/manage-data/beta.md'), 'utf8'),
    /兄弟页正常发布/,
  )
  assert.equal(workflow.validateLocalizedPublication({ workspace: fx.workspace }).activeCount, 2)
})

test('P0 & P1 #5: loadLocalizedBundle/validateLocalizedPayload reject traversal fallback outputs and generateLocalizedSources preserves Release Channel NEXT without Page URL column', async t => {
  const fx = makeFixture(t)
  const masterCommit = git(fx.master, 'rev-parse', 'HEAD')
  const devCommit = git(fx.baseline, 'rev-parse', 'HEAD')

  // 1. Raw Base record WITHOUT explicit Page URL column preserves Release Channel: NEXT, Labels, and derived path
  const rawBaseRecords = [
    {
      record_id: 'rec-next-raw',
      base_table_id: 'tbl-dev',
      base_table_name: '开发指南',
      base_record_index: 4,
      fields: {
        'Placement Type': 'canonical',
        Labels: '标量索引概述',
        Slug: 'alpha',
        Progress: 'Published',
        'Release Channel': 'NEXT',
        Targets: ['Zilliz.SaaS'],
        Docs: { link: 'https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/alpha' },
      },
    },
  ]
  const out = path.join(fx.workspace, workflow.LOCALIZED_BUNDLE_ROOT)
  const bundle = await workflow.generateLocalizedSources({
    records: rawBaseRecords,
    repositoryRoot: fx.master,
    baselineRoot: fx.baseline,
    masterCommit,
    devCommit,
    out,
    runId: '501',
  })
  assert.equal(bundle.outcomes.length, 1)
  const outcome = bundle.outcomes[0]
  assert.equal(outcome.status, 'success')
  assert.equal(outcome.record_id, 'rec-next-raw')
  assert.equal(outcome.page_url, 'tutorials/development/alpha')
  assert.equal(outcome.output.path, 'content/zh-CN/guides/tutorials/development/alpha.md')
  const receipt = JSON.parse(fs.readFileSync(path.join(out, outcome.receipt.file), 'utf8'))
  assert.equal(receipt.channel, 'next')
  const renderedMdx = fs.readFileSync(path.join(out, outcome.output.file), 'utf8')
  assert.match(renderedMdx, /sidebar_label:\s*"?标量索引概述"?/)
  assert.match(renderedMdx, /channel:\s*"?next"?/)

  // 2. loadLocalizedBundle and validateLocalizedPayload reject path traversal in fallback output even when receipt is null
  const badRoot = path.join(fx.root, 'bad-bundle')
  fs.mkdirSync(path.join(badRoot, 'fallback/x'), { recursive: true })
  const payloadBytes = Buffer.from('# bad\n', 'utf8')
  const payloadSha = require('node:crypto').createHash('sha256').update(payloadBytes).digest('hex')
  fs.writeFileSync(path.join(badRoot, 'fallback/x/output.md'), payloadBytes)
  const badBundle = {
    schema_version: 1,
    locale: 'zh-CN',
    group: 'guides',
    master_commit: masterCommit,
    dev_commit: devCommit,
    run_id: '502',
    cache_eligible: false,
    baseline_active: null,
    effective_active: { schema_version: 1, locale: 'zh-CN', group: 'guides', pages: [] },
    outcomes: [{
      status: 'fallback',
      page: 'alpha',
      page_url: 'tutorials/development/alpha',
      record_id: 'rec-next-raw',
      code: 'LOCALIZED_BUILD_FAILED',
      message: 'err',
      baseline: {
        output: { path: 'content/zh-CN/guides/../../escape.md', file: 'fallback/x/output.md', sha256: payloadSha },
        receipt: null,
        active: null,
      },
    }],
    errors: [],
  }
  const badBundleBytes = Buffer.from(JSON.stringify(badBundle, null, 2), 'utf8')
  fs.writeFileSync(path.join(badRoot, 'bundle.json'), badBundleBytes)
  assert.throws(() => workflow.loadLocalizedBundle(badRoot), /Unsafe localized fallback output path/)

  const payloadMap = new Map([
    [`${workflow.LOCALIZED_BUNDLE_ROOT}/bundle.json`, badBundleBytes],
    [`${workflow.LOCALIZED_BUNDLE_ROOT}/fallback/x/output.md`, payloadBytes],
  ])
  assert.throws(() => workflow.validateLocalizedPayload(payloadMap), /Unsafe localized fallback output path/)
})

test('generateLocalizedSources, finalizeLocalizedPublication, and validateLocalizedPublication handle multi-output publish pages and zero-drift reuse', async t => {
  const fx = makeFixture(t)
  writeRel(fx.master, 'config/guides/zh-CN/Variables.json', JSON.stringify({ endpoint: 'https://cloud.zilliz.com.cn' }))
  writeRel(
    fx.master,
    'localized-docs/zh-CN/guides/pages/billing-multi/page.yaml',
    `schema_version: 1
mode: zh_only
publish:
  - manual: guides
    path: tutorials/billing/billing-multi
  - manual: guides-byoc
    path: tutorials/billing/billing-multi
metadata:
  beta: PUBLIC
`,
  )
  writeRel(
    fx.master,
    'localized-docs/zh-CN/guides/pages/billing-multi/source.md',
    `# 计费多手册

<include target="saas">
SaaS 计费详情。
</include>

<include target="paas">
BYOC 计费详情。
</include>
`,
  )
  const masterCommit = commitAll(fx.master, 'multi-output zh_only page')
  const devCommit = fx.devCommit

  const records = [
    {
      ...baseRecord('rec-multi', 'billing-multi', 'tutorials/billing/billing-multi'),
      fields: {
        ...baseRecord('rec-multi', 'billing-multi', 'tutorials/billing/billing-multi').fields,
        Targets: ['zilliz.saas', 'zilliz.paas'],
      },
    },
  ]

  const out1 = path.join(fx.workspace, workflow.LOCALIZED_BUNDLE_ROOT)
  const bundle1 = await workflow.generateLocalizedSources({
    records,
    repositoryRoot: fx.master,
    baselineRoot: fx.baseline,
    masterCommit,
    devCommit,
    out: out1,
    runId: '601',
  })
  assert.equal(bundle1.outcomes.length, 1)
  const outcome1 = bundle1.outcomes[0]
  assert.equal(outcome1.status, 'success')
  assert.equal(outcome1.outputs.length, 2)

  const finalized = workflow.finalizeLocalizedPublication({
    workspace: fx.workspace,
    bundleRoot: out1,
    masterSha: masterCommit,
    devBaselineSha: devCommit,
  })
  assert.ok(finalized.outputPaths.includes('content/zh-CN/guides/tutorials/billing/billing-multi.md'))
  assert.ok(finalized.outputPaths.includes('content/zh-CN/byoc/tutorials/billing/billing-multi.md'))

  const saasWritten = fs.readFileSync(
    path.join(fx.workspace, 'content/zh-CN/guides/tutorials/billing/billing-multi.md'),
    'utf8',
  )
  const byocWritten = fs.readFileSync(
    path.join(fx.workspace, 'content/zh-CN/byoc/tutorials/billing/billing-multi.md'),
    'utf8',
  )
  assert.match(saasWritten, /title: "计费多手册 \| Cloud"/)
  assert.match(saasWritten, /SaaS 计费详情/)
  assert.doesNotMatch(saasWritten, /BYOC 计费详情/)
  assert.match(byocWritten, /title: "计费多手册 \| BYOC"/)
  assert.match(byocWritten, /BYOC 计费详情/)
  assert.doesNotMatch(byocWritten, /SaaS 计费详情/)

  const validated = workflow.validateLocalizedPublication({ workspace: fx.workspace })
  assert.equal(validated.valid, true)

  // Copy finalized state into baseline and verify zero-drift multi-output reuse
  fs.cpSync(path.join(fx.workspace, 'content'), path.join(fx.baseline, 'content'), { recursive: true })
  fs.cpSync(path.join(fx.workspace, 'generated'), path.join(fx.baseline, 'generated'), { recursive: true })
  const out2 = path.join(fx.root, 'bundle-2')
  const bundle2 = await workflow.generateLocalizedSources({
    records,
    repositoryRoot: fx.master,
    baselineRoot: fx.baseline,
    masterCommit,
    devCommit,
    out: out2,
    runId: '602',
  })
  assert.equal(bundle2.outcomes[0].status, 'reused')
  assert.equal(bundle2.outcomes[0].outputs.length, 2)

  // stageLocalizedFallbacksForAssembly stages BOTH success and reused publish outputs
  // into tmp/docs-tooling/zh-CN/{guides,guides-byoc}, creating guides-byoc dirs automatically.
  const stageWorkspace = path.join(fx.root, 'stage-workspace')
  fs.mkdirSync(stageWorkspace, { recursive: true })
  const stageResult1 = workflow.stageLocalizedFallbacksForAssembly({
    workspace: stageWorkspace,
    bundleRoot: out1,
    masterSha: masterCommit,
    devBaselineSha: devCommit,
  })
  assert.deepEqual(stageResult1.staged, [
    'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials/billing/billing-multi.md',
    'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/billing/billing-multi.md',
  ])
  assert.match(
    fs.readFileSync(path.join(stageWorkspace, stageResult1.staged[0]), 'utf8'),
    /BYOC 计费详情/,
  )
  assert.match(
    fs.readFileSync(path.join(stageWorkspace, stageResult1.staged[1]), 'utf8'),
    /SaaS 计费详情/,
  )

  const stageWorkspaceReused = path.join(fx.root, 'stage-workspace-reused')
  fs.mkdirSync(stageWorkspaceReused, { recursive: true })
  const stageResult2 = workflow.stageLocalizedFallbacksForAssembly({
    workspace: stageWorkspaceReused,
    bundleRoot: out2,
    masterSha: masterCommit,
    devBaselineSha: devCommit,
  })
  assert.deepEqual(stageResult2.staged, stageResult1.staged)
})

test('Git TOC reuses both implicit legacy outputs and invalidates the receipt when targets narrow', async t => {
  const fx = makeFixture(t)
  const page = 'trie-index-type'
  const dir = `localized-docs/zh-CN/guides/pages/${page}`
  writeRel(fx.master, `${dir}/page.yaml`, `schema_version: 1\nmode: incremental\nen_source:\n  shared_page: ${page}\n`)
  writeRel(fx.master, `${dir}/source.md`, '# Trie 索引\n\n说明。\n')
  writeRel(fx.master, `shared-docs/guides/pages/${page}/page.yaml`,
    `schema_version: 1\npublish:\n  - { manual: guides, path: tutorials/${page} }\n  - { manual: guides-byoc, path: tutorials/${page} }\n`)
  const masterCommit = commitAll(fx.master, 'add a legacy translation')
  const generate = (runId, devCommit, targets, control = 'git-toc') => workflow.generateLocalizedSources({
    records: [{ ...baseRecord('rec-trie', page, `tutorials/${page}`), publish_targets: targets }],
    candidate: { control_plane_source: control },
    repositoryRoot: fx.master,
    baselineRoot: fx.baseline,
    masterCommit,
    devCommit,
    out: path.join(fx.root, runId),
    runId,
  })
  const both = ['zilliz.saas', 'zilliz.paas']
  const cold = await generate('101', fx.devCommit, both)
  assert.equal(cold.outcomes[0].status, 'success')
  assert.equal(cold.outcomes[0].outputs.length, 2)
  workflow.finalizeLocalizedPublication({
    workspace: fx.baseline,
    bundleRoot: path.join(fx.root, '101'),
    masterSha: masterCommit,
    devBaselineSha: fx.devCommit,
  })
  const devCommit = commitAll(fx.baseline, 'publish both targets')
  const warm = await generate('102', devCommit, both)
  assert.equal(warm.outcomes[0].status, 'reused')
  assert.equal(warm.outcomes[0].outputs.length, 2)
  const rollback = await generate('104', devCommit, both, 'feishu-snapshot')
  assert.equal(rollback.outcomes[0].status, 'reused')
  assert.deepEqual(rollback.outcomes[0].identity.publish.map(item => item.manual), ['guides', 'guides-byoc'])
  assert.equal(rollback.outcomes[0].outputs.length, 2)
  assert.deepEqual(rollback.superseded_outputs ?? [], [])
  const narrowed = await generate('103', devCommit, ['zilliz.saas'])
  assert.equal(narrowed.outcomes[0].status, 'success')
  assert.equal(narrowed.outcomes[0].output.path, `content/zh-CN/guides/tutorials/${page}.md`)
  assert.deepEqual(narrowed.superseded_outputs, [`content/zh-CN/byoc/tutorials/${page}.md`])
})

test('removing a custom path keeps the ownership key, replaces the file and then reuses it', async t => {
  const fx = makeFixture(t)
  const page = 'local-note'
  const dir = `localized-docs/zh-CN/guides/pages/${page}`
  const pageUrl = `tutorials/custom/${page}`
  const config = 'schema_version: 1\nmode: zh_only\n'
  writeRel(fx.master, `${dir}/source.md`, '# 本地说明\n\n中文原创内容。\n')
  let devCommit = fx.devCommit
  let masterCommit
  async function publish(runId, yaml) {
    if (yaml !== undefined) {
      writeRel(fx.master, `${dir}/page.yaml`, yaml)
      masterCommit = commitAll(fx.master, `page configuration ${runId}`)
    }
    const out = path.join(fx.root, runId)
    const bundle = await workflow.generateLocalizedSources({
      records: [{ ...baseRecord('rec-local', page, pageUrl), publish_targets: ['zilliz.saas'] }],
      candidate: { control_plane_source: 'git-toc' },
      repositoryRoot: fx.master, baselineRoot: fx.baseline, masterCommit, devCommit, out, runId,
    })
    if (bundle.outcomes[0].status === 'success') {
      workflow.finalizeLocalizedPublication({ workspace: fx.baseline, bundleRoot: out, masterSha: masterCommit, devBaselineSha: devCommit })
      devCommit = commitAll(fx.baseline, `publish ${runId}`)
    }
    return bundle
  }
  const initial = await publish('111', `${config}publish:\n  - { manual: guides, path: ${pageUrl} }\n`)
  assert.equal(initial.outcomes[0].status, 'success')
  const removed = await publish('112', config)
  const outcome = removed.outcomes[0]
  assert.equal(outcome.status, 'success')
  assert.equal(outcome.page_url, pageUrl)
  assert.equal(outcome.output.path, `content/zh-CN/guides/tutorials/${page}.md`)
  assert.deepEqual(outcome.identity.publish, [{ manual: 'guides', path: `tutorials/${page}` }])
  assert.deepEqual(removed.superseded_outputs, [`content/zh-CN/guides/${pageUrl}.md`])
  const warm = await publish('113')
  assert.equal(warm.outcomes[0].status, 'reused')
  assert.deepEqual(warm.superseded_outputs ?? [], [])
})
