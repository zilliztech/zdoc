'use strict'

const assert = require('node:assert/strict')
const { execFileSync, spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const replay = require('./replay-cloud-pages')
const cloudSources = require('./guides-cloud-sources')
const localizedWorkflow = require('./guides-localized-sources')
const { createCheckpointArtifact } = require('./create-checkpoint-artifact')
const cloudBundle = require('../../packages/docs-tooling/src/lark/cloudPageBundle')
const sharedRouting = require('../../packages/docs-tooling/src/lark/sharedPageRouting')
const localizedRouting = require('../../packages/docs-tooling/src/lark/localizedPageRouting')
const { validateGuidesBasePreflight } = require('../../packages/docs-tooling/src/lark/guidesBasePreflight')
const { createSourceSnapshot, validateCandidateSnapshot, createGuidesNavigationState } = require('../../packages/docs-tooling/src/lark/sourceSnapshot')
const { planIncrementalFetch } = require('../../packages/docs-tooling/src/lark/incrementalFetchPlanner')
const {
  detectGuidesLegacyDriftInTree,
  resolveGuidesSharedConfigSync,
} = require('../../packages/docs-tooling/src/shared-docs/adapters/guides-config-paths.cjs')
const { loadTypeScript } = require('../lib/load-typescript')

const { readActiveState: readSharedActiveState } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/shared-docs/adapters/handoff/routing.ts'),
)

const { runPrCheck } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/cloud-docs/commands/pr-check.ts'),
)
const { runOffloadImages } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/cloud-docs/commands/offload-images.ts'),
)
const { readVerifiedEnSnapshot } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/localized-docs/adapters/en-reader.ts'),
)
const { parseLocalizedPageConfig } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/localized-docs/core/config.ts'),
)
const { runCheck } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/localized-docs/commands/check.ts'),
)
const { planPageSchedule } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/localized-docs/core/schedule.ts'),
)

const timeout = 120000

test('[CD-WP6-1] Cloud cold publish and warm zero-drift reuse against isolated local bare remote', { timeout }, async t => {
  const fx = replay.createIsolatedFixture(t)
  const initialDev = fx.devCommit

  const cold = await replay.runEnCloudRound(fx, { runId: 'cd-wp6-1-cold' })
  assert.deepEqual(
    cold.genResult.bundle.outcomes.map(o => [o.page, o.status]),
    [
      ['billing-overview', 'success'],
      ['access-overview', 'success'],
    ],
  )
  // page.yaml publish overrides Feishu Targets: billing-overview publishes to both guides and guides-byoc
  assert.ok(cold.changed.includes('content/en/guides/tutorials/management/billing-overview.md'))
  assert.ok(cold.changed.includes('content/en/byoc/tutorials/management/billing-overview.md'))
  assert.ok(cold.changed.includes('content/en/guides/tutorials/management/access-overview.md'))
  assert.ok(cold.changed.includes('generated/en/manifests/cloud-pages/guides/active.json'))
  assert.ok(cold.changed.includes('generated/en/manifests/cloud-pages/guides/_publication.json'))
  assert.ok(cold.changed.includes('generated/en/manifests/cloud-pages/guides/billing-overview.json'))
  assert.ok(cold.changed.includes('generated/en/manifests/cloud-pages/guides/access-overview.json'))
  replay.assertStrictWriteBoundaryIsolation(fx, cold.pubResult.resultSha, initialDev, { site: 'en' })

  // Dual-channel projection prevents duplicate heading anchor suffixes ({#prerequisites-1}) across <NextChannel>
  const billingSaas = fs.readFileSync(
    path.join(fx.devRoot, 'content/en/guides/tutorials/management/billing-overview.md'),
    'utf8',
  )
  const billingByoc = fs.readFileSync(
    path.join(fx.devRoot, 'content/en/byoc/tutorials/management/billing-overview.md'),
    'utf8',
  )
  assert.match(billingSaas, /SaaS pay-as-you-go billing details/)
  assert.doesNotMatch(billingSaas, /BYOC infrastructure billing details/)
  assert.match(billingByoc, /BYOC infrastructure billing details/)
  assert.doesNotMatch(billingByoc, /SaaS pay-as-you-go billing details/)
  assert.doesNotMatch(billingSaas, /#prerequisites-1/)
  assert.match(billingSaas, /custom_edit_url: "https:\/\/github\.com\/zilliztech\/zdoc\/edit\/master\/cloud-docs\/guides\/pages\/billing-overview\/source\.md"/)

  // Warm zero-drift run reuses all pages by page_url without touching MDX outputs, per-page receipts, active.json, or snapshot
  const warm = await replay.runEnCloudRound(fx, {
    runId: 'cd-wp6-1-warm',
  })
  assert.deepEqual(
    warm.genResult.bundle.outcomes.map(o => [o.page, o.status]),
    [
      ['billing-overview', 'reused'],
      ['access-overview', 'reused'],
    ],
  )
  assert.deepEqual(warm.changed, ['generated/en/manifests/cloud-pages/guides/_publication.json'])

  // Drifted Feishu record_id still reuses generated page outputs by page_url while updating last_seen_record_id
  const movedRecords = [
    replay.cloudBaseRecord('rec-billing-NEW-ID', 'billing-overview', 'tutorials/management/billing-overview', {
      targets: ['Zilliz.SaaS'],
      order: 0,
      labels: 'Billing Overview',
    }),
    replay.cloudBaseRecord('rec-access-NEW-ID', 'access-overview', 'tutorials/management/access-overview', {
      targets: ['Zilliz.SaaS'],
      order: 1,
      labels: 'Access Overview',
    }),
  ]
  await replay.runEnCloudRound(fx, {
    records: movedRecords,
    runId: 'cd-wp6-1-record-drift',
  })
  const movedActive = JSON.parse(
    fs.readFileSync(path.join(fx.devRoot, 'generated/en/manifests/cloud-pages/guides/active.json'), 'utf8'),
  )
  assert.equal(
    movedActive.pages.find(p => p.page === 'billing-overview')?.last_seen_record_id,
    'rec-billing-NEW-ID',
  )

  // Legacy shared-pages/ receipt coexists cleanly and preserves OWNERSHIP_REVERTED without colliding with cloud-pages/
  assert.ok(fs.existsSync(path.join(fx.devRoot, 'generated/en/manifests/shared-pages/guides/legacy-shared.json')))
  assert.throws(
    () =>
      sharedRouting.createRoutingContext({
        site: 'en',
        tables: fx.tables,
        repositoryRoot: fx.masterRoot,
        baselineRoot: fx.devRoot,
        masterCommit: fx.masterCommit,
        active: readSharedActiveState(fx.devRoot, 'guides'),
        records: [
          ...movedRecords,
          replay.feishuBaseRecord('rec-shared-legacy', 'legacy-shared', 'wikcnLegacyShared', { order: 2 }),
        ],
      }),
    /OWNERSHIP_REVERTED/,
  )

  // Verify SHARED_CONFIG_LEGACY_DRIFT through real PR check & shared-config loader when shared-docs/guides/Variables.json coexists
  replay.writeRel(fx.masterRoot, 'shared-docs/guides/Variables.json', '{}\n')
  let driftOut = ''
  const driftCode = await runPrCheck(
    {
      root: path.join(fx.masterRoot, 'cloud-docs/guides'),
      repositoryRoot: fx.masterRoot,
      pages: ['billing-overview'],
      skipImageReachability: true,
      json: true,
    },
    text => { driftOut += text },
    () => {},
  )
  assert.equal(driftCode, 1)
  assert.ok(JSON.parse(driftOut).errors.some(e => e.code === 'SHARED_CONFIG_LEGACY_DRIFT'))
  assert.throws(
    () => resolveGuidesSharedConfigSync({ site: 'en', repositoryRoot: fx.masterRoot }),
    /SHARED_CONFIG_LEGACY_DRIFT/,
  )
  fs.rmSync(path.join(fx.masterRoot, 'shared-docs'), { recursive: true, force: true })
})

test('[CD-WP6-2] mixed source.md and Feishu Bitable updates publish atomically while ignoring dirty worktree', { timeout }, async t => {
  const fx = replay.createIsolatedFixture(t)
  await replay.runEnCloudRound(fx, { runId: 'cd-wp6-2-seed' })

  const origBillingMd = fs.readFileSync(
    path.join(fx.masterRoot, 'cloud-docs/guides/pages/billing-overview/source.md'),
    'utf8',
  )
  replay.writeRel(
    fx.masterRoot,
    'cloud-docs/guides/pages/billing-overview/source.md',
    origBillingMd.replace('Review monthly invoice cycles', 'Review updated monthly invoice cycles from master'),
  )
  fx.masterCommit = replay.commitAll(fx.masterRoot, 'update cloud source.md')

  // Dirty uncommitted worktree edit on master MUST be ignored by pinned commit build
  replay.writeRel(
    fx.masterRoot,
    'cloud-docs/guides/pages/billing-overview/source.md',
    '---\ntitle: DIRTY\n---\n# DIRTY_UNCOMMITTED_LEAK\n',
  )

  // Simultaneously update an ordinary Feishu record linking to the migrated Cloud page's legacy_feishu.doc_token
  const mixedRecords = [
    ...fx.records,
    replay.feishuBaseRecord('rec-feishu-faq', 'billing-faq', 'wikcnFeishuFaq', {
      order: 2,
      labels: 'Billing FAQ',
    }),
  ]
  fx.feishuDocs.set(
    'wikcnFeishuFaq',
    replay.makeFeishuDocPayload(
      'wikcnFeishuFaq',
      'billing-faq',
      'Billing FAQ',
      ['Feishu ordinary body updated simultaneously.'],
      [
        {
          url: 'https://zilliverse.feishu.cn/wiki/doxcnBillingLegacy#billing-cycles',
          title: 'Billing Cycles',
          token: 'doxcnBillingLegacy',
        },
      ],
    ),
  )

  const mixed = await replay.runEnCloudRound(fx, { records: mixedRecords, runId: 'cd-wp6-2-mixed' })
  assert.equal(mixed.pubResult.status, 'published')
  replay.git(fx.masterRoot, 'checkout', '--', 'cloud-docs/guides/pages/billing-overview/source.md')

  const billingMdx = fs.readFileSync(
    path.join(fx.devRoot, 'content/en/guides/tutorials/management/billing-overview.md'),
    'utf8',
  )
  assert.match(billingMdx, /Review updated monthly invoice cycles from master/)
  assert.doesNotMatch(billingMdx, /DIRTY_UNCOMMITTED_LEAK/)

  const faqMdx = fs.readFileSync(
    path.join(fx.devRoot, 'content/en/guides/tutorials/management/billing-faq.md'),
    'utf8',
  )
  assert.match(faqMdx, /Feishu ordinary body updated simultaneously/)
  assert.match(faqMdx, /\/docs\/billing-overview#billing-cycles/)

  // Update config/guides/en/Variables.json while keeping mixedRecords unchanged -> invalidates cache and updates MDX + receipt hash
  const receiptBeforeVars = JSON.parse(
    fs.readFileSync(path.join(fx.devRoot, 'generated/en/manifests/cloud-pages/guides/billing-overview.json'), 'utf8'),
  )
  const varsJson = JSON.parse(fs.readFileSync(path.join(fx.masterRoot, replay.REAL_ASSET_PATHS.enVariables), 'utf8'))
  varsJson.product_name = 'Zilliz Cloud vNext'
  replay.writeRel(fx.masterRoot, replay.REAL_ASSET_PATHS.enVariables, `${JSON.stringify(varsJson, null, 2)}\n`)
  fx.masterCommit = replay.commitAll(fx.masterRoot, 'update EN Variables.json product_name')

  const varsRound = await replay.runEnCloudRound(fx, { records: mixedRecords, runId: 'cd-wp6-2-vars' })
  assert.equal(varsRound.genResult.bundle.outcomes.find(o => o.page === 'billing-overview').status, 'success')
  const billingAfterVars = fs.readFileSync(
    path.join(fx.devRoot, 'content/en/guides/tutorials/management/billing-overview.md'),
    'utf8',
  )
  assert.match(billingAfterVars, /Zilliz Cloud vNext/)
  const receiptAfterVars = JSON.parse(
    fs.readFileSync(path.join(fx.devRoot, 'generated/en/manifests/cloud-pages/guides/billing-overview.json'), 'utf8'),
  )
  assert.notEqual(receiptAfterVars.shared_config_sha256, receiptBeforeVars.shared_config_sha256)
})

test('[CD-WP6-3] localized cloud_page mode reads CloudPageReceipt, expands ZH Variables, and enforces PROMOTE_EN_MISMATCH', { timeout }, async t => {
  const fx = replay.createIsolatedFixture(t)
  await replay.runEnCloudRound(fx, { runId: 'cd-wp6-3-en-seed' })

  // Verify localized-docs en-reader authenticates EN CloudPageReceipt in provenanceMode: 'cloud-receipt'
  for (const manual of ['guides', 'guides-byoc']) {
    const enSnap = await readVerifiedEnSnapshot({
      devRoot: fx.devRoot,
      manual,
      cloudPage: 'billing-overview',
    })
    assert.equal('snapshot' in enSnap, true)
    assert.equal(enSnap.snapshot.provenance.provenanceMode, 'cloud-receipt')
    assert.equal(enSnap.snapshot.provenance.cloudPage, 'billing-overview')
  }

  const enReceipt = JSON.parse(
    fs.readFileSync(path.join(fx.devRoot, 'generated/en/manifests/cloud-pages/guides/billing-overview.json'), 'utf8'),
  )
  const enSaasOut = enReceipt.outputs.find(o => o.manual === 'guides')

  const zhSource = `# 计费概览

使用 {{var.product_name}} 管理 {{var.connection_target}} 的账单。

{{fragments/cn-tip.md}}

<NextChannel action="exclude">
旧版账单说明。
</NextChannel>

<NextChannel action="include">
新版账单说明。
</NextChannel>

<include target="saas">
SaaS 按量计费详情。
</include>

<include target="paas">
BYOC 专属计费详情。
</include>
`
  replay.writeRel(
    fx.masterRoot,
    'localized-docs/zh-CN/guides/pages/billing-overview/page.yaml',
    `schema_version: 1
mode: incremental
en_source:
  manual: guides
  cloud_page: billing-overview
publish:
  - manual: guides
    path: tutorials/management/billing-overview
  - manual: guides-byoc
    path: tutorials/management/billing-overview
`,
  )
  replay.writeRel(fx.masterRoot, 'localized-docs/zh-CN/guides/pages/billing-overview/source.md', zhSource)
  replay.writeRel(
    fx.masterRoot,
    'localized-docs/zh-CN/guides/pages/billing-overview/.baseline.json',
    replay.makeZhCloudBaselineJson(
      'billing-overview',
      'billing-overview',
      zhSource,
      fx.devCommit,
      enSaasOut.path,
      enSaasOut.sha256,
      enSaasOut.channels.next_sha256,
    ),
  )
  fx.masterCommit = replay.commitAll(fx.masterRoot, 'add localized cloud_page billing-overview')

  const zhRecords = [
    replay.zhBaseRecord('rec-zh-billing', 'billing-overview', 'tutorials/management/billing-overview'),
  ]
  const enSaasBeforeZh = fs.readFileSync(path.join(fx.devRoot, enSaasOut.path))
  const zhRound = await replay.runZhLocalizedRound(fx, { records: zhRecords, runId: 'cd-wp6-3-zh' })
  assert.equal(zhRound.bundle.outcomes[0].status, 'success')
  replay.assertStrictWriteBoundaryIsolation(fx, zhRound.pubResult.resultSha, zhRound.pubResult.baseSha, { site: 'zh-CN' })
  assert.deepEqual(fs.readFileSync(path.join(fx.devRoot, enSaasOut.path)), enSaasBeforeZh)

  const zhSaasMdx = fs.readFileSync(
    path.join(fx.devRoot, 'content/zh-CN/guides/tutorials/management/billing-overview.md'),
    'utf8',
  )
  const zhByocMdx = fs.readFileSync(
    path.join(fx.devRoot, 'content/zh-CN/byoc/tutorials/management/billing-overview.md'),
    'utf8',
  )
  assert.match(zhSaasMdx, /您的集群/)
  assert.match(zhSaasMdx, /中国站提示/)
  assert.match(zhSaasMdx, /SaaS 按量计费详情/)
  assert.doesNotMatch(zhSaasMdx, /BYOC 专属计费详情/)
  assert.match(zhByocMdx, /BYOC 专属计费详情/)
  assert.doesNotMatch(zhByocMdx, /SaaS 按量计费详情/)

  // Mismatched EN cloud_page NEXT SHA -> PROMOTE_EN_MISMATCH preserves previous live Chinese bytes
  const mismatchRound = await replay.runZhLocalizedRound(fx, {
    records: zhRecords,
    promoteByPageUrl: {
      'tutorials/management/billing-overview': { expectedEnNextSha: '9'.repeat(64) },
    },
    runId: 'cd-wp6-3-mismatch',
  })
  assert.equal(mismatchRound.bundle.outcomes[0].code, 'PROMOTE_EN_MISMATCH')
  assert.equal(
    fs.readFileSync(path.join(fx.devRoot, 'content/zh-CN/guides/tutorials/management/billing-overview.md'), 'utf8'),
    zhSaasMdx,
  )

  // Matching EN cloud_page NEXT SHA -> unwraps <NextChannel> cleanly
  const promoteOk = await replay.runZhLocalizedRound(fx, {
    records: zhRecords,
    promoteByPageUrl: {
      'tutorials/management/billing-overview': { expectedEnNextSha: enSaasOut.channels.next_sha256 },
    },
    runId: 'cd-wp6-3-promote',
  })
  assert.equal(promoteOk.bundle.outcomes[0].status, 'success')
  const promotedMdx = fs.readFileSync(
    path.join(fx.devRoot, 'content/zh-CN/guides/tutorials/management/billing-overview.md'),
    'utf8',
  )
  assert.match(promotedMdx, /新版账单说明/)
  assert.doesNotMatch(promotedMdx, /旧版账单说明/)
})

test('[CD-WP6-4] localized zh_only mode publishes cleanly without en_source and skips translation scheduling', { timeout }, async t => {
  const fx = replay.createIsolatedFixture(t)
  const devBefore = fx.devCommit

  replay.writeRel(
    fx.masterRoot,
    'localized-docs/zh-CN/guides/pages/aliyun-marketplace/page.yaml',
    `schema_version: 1
mode: zh_only
publish:
  - manual: guides
    path: tutorials/management/aliyun-marketplace
  - manual: guides-byoc
    path: tutorials/management/aliyun-marketplace
metadata:
  beta: PUBLIC
`,
  )
  replay.writeRel(
    fx.masterRoot,
    'localized-docs/zh-CN/guides/pages/aliyun-marketplace/source.md',
    `# 阿里云市场购买指南

在阿里云市场开通 {{var.product_name}} 服务（{{var.connection_target}}）。
`,
  )
  fx.masterCommit = replay.commitAll(fx.masterRoot, 'add zh_only page')

  // Negative checks: zh_only with en_source -> CONFIG_FIELD_INVALID; zh_only with .baseline.json -> ZH_ONLY_PAGE_HAS_BASELINE
  const badEnSource = parseLocalizedPageConfig(
    'bad-zh-only',
    'schema_version: 1\nmode: zh_only\nen_source:\n  cloud_page: billing-overview\n',
  )
  assert.equal('errors' in badEnSource, true)
  assert.equal(badEnSource.errors[0].code, 'CONFIG_FIELD_INVALID')

  const badBaselineDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cd-wp6-zh-only-bad-'))
  t.after(() => fs.rmSync(badBaselineDir, { recursive: true, force: true }))
  replay.writeRel(
    badBaselineDir,
    'config/guides/zh-CN/Variables.json',
    JSON.stringify({ product_name: 'Zilliz Cloud' }),
  )
  replay.writeRel(
    badBaselineDir,
    'localized-docs/zh-CN/guides/pages/aliyun-marketplace/page.yaml',
    'schema_version: 1\nmode: zh_only\n',
  )
  replay.writeRel(badBaselineDir, 'localized-docs/zh-CN/guides/pages/aliyun-marketplace/source.md', '# 阿里云\n')
  replay.writeRel(badBaselineDir, 'localized-docs/zh-CN/guides/pages/aliyun-marketplace/.baseline.json', '{}')
  let checkStderr = ''
  const checkCode = await runCheck(
    {
      root: path.join(badBaselineDir, 'localized-docs/zh-CN/guides'),
      sharedConfig: path.join(badBaselineDir, 'config/guides/zh-CN'),
      page: 'aliyun-marketplace',
    },
    () => {},
    text => { checkStderr += text },
  )
  assert.equal(checkCode, 1)
  assert.match(checkStderr, /ZH_ONLY_PAGE_HAS_BASELINE/)

  // Scheduler skips zh_only
  const validCfg = parseLocalizedPageConfig(
    'aliyun-marketplace',
    fs.readFileSync(path.join(fx.masterRoot, 'localized-docs/zh-CN/guides/pages/aliyun-marketplace/page.yaml'), 'utf8'),
  )
  assert.equal('config' in validCfg, true)
  const decision = planPageSchedule({
    pageId: 'aliyun-marketplace',
    pageConfig: validCfg.config,
    lifecycleState: 'zh-only-ready',
    baseline: null,
    newEn: null,
    activePr: null,
    repo: 'zilliztech/zdoc',
    baseBranch: 'master',
    nowIso: '2026-12-08T08:00:00.000Z',
  })
  assert.equal(decision.action, 'skip-zh-only')

  const zhRound = await replay.runZhLocalizedRound(fx, {
    records: [replay.zhBaseRecord('rec-zh-aliyun', 'aliyun-marketplace', 'tutorials/management/aliyun-marketplace')],
    runId: 'cd-wp6-4-zh-only',
  })
  assert.equal(zhRound.bundle.outcomes[0].status, 'success')
  replay.assertStrictWriteBoundaryIsolation(fx, zhRound.pubResult.resultSha, devBefore, { site: 'zh-CN' })
  assert.match(
    fs.readFileSync(path.join(fx.devRoot, 'content/zh-CN/guides/tutorials/management/aliyun-marketplace.md'), 'utf8'),
    /beta: PUBLIC/,
  )
  assert.match(
    fs.readFileSync(path.join(fx.devRoot, 'content/zh-CN/byoc/tutorials/management/aliyun-marketplace.md'), 'utf8'),
    /title: "阿里云市场购买指南 \| BYOC"/,
  )
})

test('[CD-WP6-5] single-page build failure falls back by page_url across EN cloud-docs and ZH localized-docs while healthy sibling publishes', { timeout }, async t => {
  const fx = replay.createIsolatedFixture(t)
  await replay.runEnCloudRound(fx, { runId: 'cd-wp6-5-en-seed' })
  const enReceipt = JSON.parse(
    fs.readFileSync(path.join(fx.devRoot, 'generated/en/manifests/cloud-pages/guides/billing-overview.json'), 'utf8'),
  )
  const enSaasOut = enReceipt.outputs.find(o => o.manual === 'guides')

  const zhBillingMd = '# 计费概览\n\n使用 {{var.product_name}}。\n'
  const zhAliyunMd = '# 阿里云市场\n\n初始正文。\n'
  replay.writeRel(
    fx.masterRoot,
    'localized-docs/zh-CN/guides/pages/billing-overview/page.yaml',
    'schema_version: 1\nmode: incremental\nen_source:\n  manual: guides\n  cloud_page: billing-overview\n',
  )
  replay.writeRel(fx.masterRoot, 'localized-docs/zh-CN/guides/pages/billing-overview/source.md', zhBillingMd)
  replay.writeRel(
    fx.masterRoot,
    'localized-docs/zh-CN/guides/pages/billing-overview/.baseline.json',
    replay.makeZhCloudBaselineJson(
      'billing-overview',
      'billing-overview',
      zhBillingMd,
      fx.devCommit,
      enSaasOut.path,
      enSaasOut.sha256,
      enSaasOut.channels.next_sha256,
    ),
  )
  replay.writeRel(
    fx.masterRoot,
    'localized-docs/zh-CN/guides/pages/aliyun-marketplace/page.yaml',
    'schema_version: 1\nmode: zh_only\n',
  )
  replay.writeRel(fx.masterRoot, 'localized-docs/zh-CN/guides/pages/aliyun-marketplace/source.md', zhAliyunMd)
  fx.masterCommit = replay.commitAll(fx.masterRoot, 'seed zh pages for fallback test')

  const zhRecords = [
    replay.zhBaseRecord('rec-zh-billing', 'billing-overview', 'tutorials/management/billing-overview', { order: 0 }),
    replay.zhBaseRecord('rec-zh-aliyun', 'aliyun-marketplace', 'tutorials/management/aliyun-marketplace', { order: 1 }),
  ]
  await replay.runZhLocalizedRound(fx, { records: zhRecords, runId: 'cd-wp6-5-zh-seed' })

  const savedEnAccess = fs.readFileSync(path.join(fx.devRoot, 'content/en/guides/tutorials/management/access-overview.md'))
  const savedEnAccessReceipt = fs.readFileSync(path.join(fx.devRoot, 'generated/en/manifests/cloud-pages/guides/access-overview.json'))
  const savedZhBilling = fs.readFileSync(path.join(fx.devRoot, 'content/zh-CN/guides/tutorials/management/billing-overview.md'))

  // Break access-overview on EN + update billing-overview on EN
  const origBillingEn = fs.readFileSync(path.join(fx.masterRoot, 'cloud-docs/guides/pages/billing-overview/source.md'), 'utf8')
  replay.writeRel(
    fx.masterRoot,
    'cloud-docs/guides/pages/access-overview/source.md',
    '---\nslug: /forbidden\n---\n# Broken EN\n',
  )
  replay.writeRel(
    fx.masterRoot,
    'cloud-docs/guides/pages/billing-overview/source.md',
    origBillingEn.replace('Review monthly invoice cycles', 'Healthy EN sibling v2'),
  )
  // Break billing-overview on ZH + update aliyun-marketplace on ZH
  replay.writeRel(
    fx.masterRoot,
    'localized-docs/zh-CN/guides/pages/billing-overview/source.md',
    'import Bad from "x";\n# Broken ZH\n',
  )
  replay.writeRel(
    fx.masterRoot,
    'localized-docs/zh-CN/guides/pages/aliyun-marketplace/source.md',
    '# 阿里云市场\n\n健康兄弟页面更新成功。\n',
  )
  fx.masterCommit = replay.commitAll(fx.masterRoot, 'break one EN and one ZH page while updating siblings')

  // EN round: access-overview falls back by page_url (even with drifted record_id!), billing-overview publishes
  const enDrifted = [
    replay.cloudBaseRecord('rec-billing-2', 'billing-overview', 'tutorials/management/billing-overview', {
      targets: ['Zilliz.SaaS'],
      order: 0,
      labels: 'Billing Overview',
    }),
    replay.cloudBaseRecord('rec-access-DRIFTED', 'access-overview', 'tutorials/management/access-overview', {
      targets: ['Zilliz.SaaS'],
      order: 1,
      labels: 'Access Overview',
    }),
  ]
  const enFallback = await replay.runEnCloudRound(fx, { records: enDrifted, runId: 'cd-wp6-5-en-fallback' })
  assert.equal(enFallback.genResult.bundle.cache_eligible, false)
  assert.equal(enFallback.genResult.bundle.outcomes.find(o => o.page === 'access-overview').status, 'fallback')
  assert.equal(enFallback.genResult.bundle.outcomes.find(o => o.page === 'billing-overview').status, 'success')
  assert.deepEqual(
    fs.readFileSync(path.join(fx.devRoot, 'content/en/guides/tutorials/management/access-overview.md')),
    savedEnAccess,
  )
  assert.deepEqual(
    fs.readFileSync(path.join(fx.devRoot, 'generated/en/manifests/cloud-pages/guides/access-overview.json')),
    savedEnAccessReceipt,
  )
  assert.match(
    fs.readFileSync(path.join(fx.devRoot, 'content/en/guides/tutorials/management/billing-overview.md'), 'utf8'),
    /Healthy EN sibling v2/,
  )

  // ZH round: billing-overview falls back by page_url, aliyun-marketplace publishes
  const zhFallback = await replay.runZhLocalizedRound(fx, { records: zhRecords, runId: 'cd-wp6-5-zh-fallback' })
  assert.equal(zhFallback.bundle.cache_eligible, false)
  assert.equal(zhFallback.bundle.outcomes.find(o => o.page === 'billing-overview').status, 'fallback')
  assert.equal(zhFallback.bundle.outcomes.find(o => o.page === 'aliyun-marketplace').status, 'success')
  assert.deepEqual(
    fs.readFileSync(path.join(fx.devRoot, 'content/zh-CN/guides/tutorials/management/billing-overview.md')),
    savedZhBilling,
  )
  assert.match(
    fs.readFileSync(path.join(fx.devRoot, 'content/zh-CN/guides/tutorials/management/aliyun-marketplace.md'), 'utf8'),
    /健康兄弟页面更新成功/,
  )
})

test('[CD-WP6-6] image offload SHA drift and Plan B2 zero-binary-image hard guard (EN S3 & ZH OSS)', { timeout }, async t => {
  const fx = replay.createIsolatedFixture(t)
  await replay.runEnCloudRound(fx, { runId: 'cd-wp6-6-seed' })
  const origAccess = fs.readFileSync(path.join(fx.masterRoot, 'cloud-docs/guides/pages/access-overview/source.md'), 'utf8')

  // 6a: Local image & binary PNG fail pr-check (CLOUD_LOCAL_IMAGE_FORBIDDEN) and buildCloudFetchPage
  const base1 = fx.masterCommit
  replay.writeRel(fx.masterRoot, 'cloud-docs/guides/pages/access-overview/assets/shot.png', replay.SAMPLE_PNG_V1)
  replay.writeRel(
    fx.masterRoot,
    'cloud-docs/guides/pages/access-overview/source.md',
    `${origAccess}\n![Shot](./assets/shot.png)\n`,
  )
  const head1 = replay.commitAll(fx.masterRoot, 'add local image v1')

  let prJson = ''
  const offlineOk = replay.createOfflineImageFetch({ defaultStatus: 200 })
  const failPrCode = await runPrCheck(
    {
      root: path.join(fx.masterRoot, 'cloud-docs/guides'),
      repositoryRoot: fx.masterRoot,
      pages: ['access-overview'],
      fetchImpl: offlineOk.fetchImpl,
      json: true,
    },
    text => { prJson += text },
    () => {},
  )
  assert.equal(failPrCode, 1)
  const failPrReport = JSON.parse(prJson)
  assert.ok(failPrReport.errors.some(e => e.code === 'CLOUD_LOCAL_IMAGE_FORBIDDEN'))

  // Also verify untrusted external image URL is rejected with CLOUD_UNTRUSTED_IMAGE_URL
  const untrustedSource = `${origAccess}\n![Bad](https://evil.example.test/hack.png)\n`
  replay.writeRel(fx.masterRoot, 'cloud-docs/guides/pages/access-overview/source.md', untrustedSource)
  let untrustedJson = ''
  const untrustedCode = await runPrCheck(
    {
      root: path.join(fx.masterRoot, 'cloud-docs/guides'),
      repositoryRoot: fx.masterRoot,
      pages: ['access-overview'],
      fetchImpl: offlineOk.fetchImpl,
      json: true,
    },
    text => { untrustedJson += text },
    () => {},
  )
  assert.equal(untrustedCode, 1)
  assert.ok(JSON.parse(untrustedJson).errors.some(e => e.code === 'CLOUD_UNTRUSTED_IMAGE_URL'))

  // Unreferenced binary PNG triggers CLOUD_ORPHANED_LOCAL_IMAGE in offload-images
  replay.writeRel(
    fx.masterRoot,
    'cloud-docs/guides/pages/access-overview/source.md',
    `${origAccess}\n![Shot](./assets/shot.png)\n`,
  )
  replay.writeRel(fx.masterRoot, 'cloud-docs/guides/pages/access-overview/assets/orphan.png', replay.SAMPLE_PNG_V2)
  const orphanHead = replay.commitAll(fx.masterRoot, 'add orphaned image')
  let orphanJson = ''
  const orphanExit = await runOffloadImages(
    {
      repositoryRoot: fx.masterRoot,
      base: base1,
      head: orphanHead,
      enBaseUrl: replay.EN_IMAGE_BED_URL,
      enBucket: 'zdoc-images',
      s3Client: fx.imageStore.s3Client,
      ossClient: fx.imageStore.ossClient,
      json: true,
    },
    text => { orphanJson += text },
    () => {},
  )
  assert.equal(orphanExit, 1)
  assert.ok(JSON.parse(orphanJson).errors.some(e => e.code === 'CLOUD_ORPHANED_LOCAL_IMAGE'))
  fs.rmSync(path.join(fx.masterRoot, 'cloud-docs/guides/pages/access-overview/assets/orphan.png'), { force: true })
  const cleanHead1 = replay.commitAll(fx.masterRoot, 'remove orphaned image before offload')

  // 6b: runOffloadImages uploads v1 PNG to S3, rewrites source.md, deletes binary PNG
  const zhStore = replay.createInMemoryImageStore(replay.ZH_IMAGE_BED_URL)
  const offload1 = await runOffloadImages(
    {
      repositoryRoot: fx.masterRoot,
      base: base1,
      head: cleanHead1,
      enBaseUrl: replay.EN_IMAGE_BED_URL,
      enBucket: 'zdoc-images',
      zhCnBaseUrl: replay.ZH_IMAGE_BED_URL,
      s3Client: fx.imageStore.s3Client,
      ossClient: zhStore.ossClient,
    },
    () => {},
    () => {},
  )
  assert.equal(offload1, 0)
  assert.equal(fs.existsSync(path.join(fx.masterRoot, 'cloud-docs/guides/pages/access-overview/assets/shot.png')), false)
  const v1Hash = replay.sha256(replay.SAMPLE_PNG_V1)
  const v1CdnUrl = `${replay.EN_IMAGE_BED_URL}/shared/${v1Hash}.png`
  const afterOffloadMd = fs.readFileSync(path.join(fx.masterRoot, 'cloud-docs/guides/pages/access-overview/source.md'), 'utf8')
  assert.match(afterOffloadMd, new RegExp(`${replay.EN_IMAGE_BED_URL}/shared/${v1Hash}\\.png`))
  assert.doesNotMatch(afterOffloadMd, /\.\/assets\/shot\.png/)

  // Offline reachability: 200 OK passes & checks URL, 404 triggers CLOUD_IMAGE_UNREACHABLE
  let okPrJson = ''
  const okPrCode = await runPrCheck(
    {
      root: path.join(fx.masterRoot, 'cloud-docs/guides'),
      repositoryRoot: fx.masterRoot,
      pages: ['access-overview'],
      fetchImpl: replay.createOfflineImageFetch({ statusByUrl: { [v1CdnUrl]: 200 } }).fetchImpl,
      json: true,
    },
    text => { okPrJson += text },
    () => {},
  )
  assert.equal(okPrCode, 0, okPrJson)
  assert.ok(JSON.parse(okPrJson).checkedImageUrls.includes(v1CdnUrl))

  let badPrJson = ''
  const badPrCode = await runPrCheck(
    {
      root: path.join(fx.masterRoot, 'cloud-docs/guides'),
      repositoryRoot: fx.masterRoot,
      pages: ['access-overview'],
      fetchImpl: replay.createOfflineImageFetch({ statusByUrl: { [v1CdnUrl]: 404 } }).fetchImpl,
      json: true,
    },
    text => { badPrJson += text },
    () => {},
  )
  assert.equal(badPrCode, 1)
  assert.ok(JSON.parse(badPrJson).errors.some(e => e.code === 'CLOUD_IMAGE_UNREACHABLE'))

  fx.masterCommit = replay.commitAll(fx.masterRoot, 'offload v1 image')
  await replay.runEnCloudRound(fx, { runId: 'cd-wp6-6-v1' })
  const mdxV1 = fs.readFileSync(
    path.join(fx.devRoot, 'content/en/guides/tutorials/management/access-overview.md'),
    'utf8',
  )
  assert.match(mdxV1, new RegExp(`${replay.EN_IMAGE_BED_URL}/shared/${v1Hash}\\.png`))

  // 6c: Image SHA drift (v2 PNG + ZH OSS offload) -> new immutable CDN hash & updated MDX output
  const base2 = fx.masterCommit
  replay.writeRel(fx.masterRoot, 'cloud-docs/guides/pages/access-overview/assets/shot.png', replay.SAMPLE_PNG_V2)
  replay.writeRel(
    fx.masterRoot,
    'cloud-docs/guides/pages/access-overview/source.md',
    `${origAccess}\n![Shot](./assets/shot.png)\n`,
  )
  replay.writeRel(
    fx.masterRoot,
    'localized-docs/zh-CN/guides/pages/zh-img-page/page.yaml',
    'schema_version: 1\nmode: zh_only\n',
  )
  replay.writeRel(
    fx.masterRoot,
    'localized-docs/zh-CN/guides/pages/zh-img-page/assets/zh-ui.png',
    replay.SAMPLE_PNG_V2,
  )
  replay.writeRel(
    fx.masterRoot,
    'localized-docs/zh-CN/guides/pages/zh-img-page/source.md',
    '# 中文截图\n\n![中文图](./assets/zh-ui.png)\n',
  )
  const head2 = replay.commitAll(fx.masterRoot, 'add v2 EN and ZH images')

  const offload2 = await runOffloadImages(
    {
      repositoryRoot: fx.masterRoot,
      base: base2,
      head: head2,
      enBaseUrl: replay.EN_IMAGE_BED_URL,
      enBucket: 'zdoc-images',
      zhCnBaseUrl: replay.ZH_IMAGE_BED_URL,
      s3Client: fx.imageStore.s3Client,
      ossClient: zhStore.ossClient,
    },
    () => {},
    () => {},
  )
  assert.equal(offload2, 0)
  const v2Hash = replay.sha256(replay.SAMPLE_PNG_V2)
  assert.notEqual(v2Hash, v1Hash)
  assert.match(
    fs.readFileSync(path.join(fx.masterRoot, 'localized-docs/zh-CN/guides/pages/zh-img-page/source.md'), 'utf8'),
    new RegExp(`${replay.ZH_IMAGE_BED_URL}/shared/${v2Hash}\\.png`),
  )
  fx.masterCommit = replay.commitAll(fx.masterRoot, 'offload v2 EN and ZH images')
  await replay.runEnCloudRound(fx, { runId: 'cd-wp6-6-v2' })
  const mdxV2 = fs.readFileSync(
    path.join(fx.devRoot, 'content/en/guides/tutorials/management/access-overview.md'),
    'utf8',
  )
  assert.match(mdxV2, new RegExp(`${replay.EN_IMAGE_BED_URL}/shared/${v2Hash}\\.png`))
  assert.doesNotMatch(mdxV2, new RegExp(v1Hash))
})

test('[CD-WP6-7] ownership conflicts (CLOUD_FEISHU_DUPLICATE), WP14 guards, and deletion/rename safety gates', { timeout }, async t => {
  const fx = replay.createIsolatedFixture(t)
  await replay.runEnCloudRound(fx, { runId: 'cd-wp6-7-seed' })
  const bareBefore = replay.git(fx.bareRemote, 'rev-parse', 'refs/heads/dev')

  // 7a: CLOUD_FEISHU_DUPLICATE when Feishu canonical record collides with cloud-page on page_url, publish[].path, or duplicate page-id
  const dupPageUrlCtx = sharedRouting.createRoutingContext({
    site: 'en',
    tables: fx.tables,
    repositoryRoot: fx.masterRoot,
    baselineRoot: fx.devRoot,
    masterCommit: fx.masterCommit,
    records: [
      ...fx.records,
      replay.feishuBaseRecord('rec-dup-feishu', 'other-slug', 'wikcnDup1', {
        pageUrl: 'tutorials/management/billing-overview',
        targets: ['Zilliz.SaaS'],
      }),
    ],
  })
  assert.ok(dupPageUrlCtx.errors.some(e => e.code === 'CLOUD_FEISHU_DUPLICATE'))
  assert.throws(
    () => validateGuidesBasePreflight({ site: 'en', tables: fx.tables, records: fx.records, routingContext: dupPageUrlCtx }),
    /CLOUD_FEISHU_DUPLICATE/,
  )

  const dupPageIdCtx = sharedRouting.createRoutingContext({
    site: 'en',
    tables: fx.tables,
    repositoryRoot: fx.masterRoot,
    baselineRoot: fx.devRoot,
    masterCommit: fx.masterCommit,
    records: [
      ...fx.records,
      replay.cloudBaseRecord('rec-dup-cloud', 'billing-overview', 'tutorials/management/billing-overview-2'),
    ],
  })
  assert.ok(dupPageIdCtx.errors.some(e => e.code === 'CLOUD_FEISHU_DUPLICATE'))

  // 7b: OWNERSHIP_REVERTED when active cloud page_url reverts to Feishu link
  const revertedCtx = sharedRouting.createRoutingContext({
    site: 'en',
    tables: fx.tables,
    repositoryRoot: fx.masterRoot,
    baselineRoot: fx.devRoot,
    masterCommit: fx.masterCommit,
    records: [
      replay.feishuBaseRecord('rec-reverted', 'billing-overview', 'doxcnBillingLegacy', {
        pageUrl: 'tutorials/management/billing-overview',
      }),
      fx.records[1],
    ],
  })
  assert.ok(revertedCtx.errors.some(e => e.code === 'OWNERSHIP_REVERTED'))
  assert.throws(
    () => sharedRouting.routeForRecord(
      replay.feishuBaseRecord('rec-reverted', 'billing-overview', 'doxcnBillingLegacy', {
        pageUrl: 'tutorials/management/billing-overview',
      }),
      revertedCtx,
    ),
    { code: 'OWNERSHIP_REVERTED' },
  )

  // 7c: Cross-site OWNERSHIP_PATH_MISMATCH symmetrically across en and zh-CN
  assert.equal(
    sharedRouting.classifySourceRoute(
      'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/billing-overview',
      { site: 'zh-CN' },
    ).code,
    'OWNERSHIP_PATH_MISMATCH',
  )
  assert.equal(
    sharedRouting.classifySourceRoute(
      'https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/billing-overview',
      { site: 'en' },
    ).code,
    'OWNERSHIP_PATH_MISMATCH',
  )
  assert.equal(
    localizedRouting.classifyLocalizedSourceRoute(
      'https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/billing-overview',
      { site: 'en' },
    ).code,
    'OWNERSHIP_PATH_MISMATCH',
  )
  assert.equal(
    localizedRouting.classifyLocalizedSourceRoute(
      'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/billing-overview',
      { site: 'zh-CN' },
    ).code,
    'OWNERSHIP_CONFIG_MISSING',
  )

  // 7d: WP14 OWNERSHIP_WRITE_DENIED when Feishu writer targets claimed output path or legacy doc token
  const activeCloud = cloudBundle.readCloudActiveState(fx.devRoot)
  const claimedOutputs = sharedRouting.readActiveCloudOutputPaths(fx.devRoot)
  assert.throws(
    () => sharedRouting.assertFeishuWriteAllowed({
      cloudActive: activeCloud,
      claimedCloudOutputPaths: claimedOutputs,
      outputPaths: ['content/en/byoc/tutorials/management/billing-overview.md'],
    }),
    /OWNERSHIP_WRITE_DENIED/,
  )
  assert.throws(
    () => sharedRouting.assertFeishuWriteAllowed({
      cloudActive: activeCloud,
      claimedCloudOutputPaths: claimedOutputs,
      token: 'doxcnBillingLegacy',
    }),
    /OWNERSHIP_WRITE_DENIED/,
  )

  // 7e: Missing/deleted pinned master directory -> fail-closed routing OWNERSHIP_CONFIG_MISSING & fallback preserves anchors/aliases
  const savedAccessMdx = fs.readFileSync(path.join(fx.devRoot, 'content/en/guides/tutorials/management/access-overview.md'))
  const preDeleteSnapshotPath = path.join(fx.devRoot, replay.REAL_ASSET_PATHS.snapshot)
  fs.rmSync(path.join(fx.masterRoot, 'cloud-docs/guides/pages/access-overview'), { recursive: true, force: true })
  fx.masterCommit = replay.commitAll(fx.masterRoot, 'remove access-overview from master')
  await assert.rejects(
    replay.runEnCloudRound(fx, { runId: 'cd-wp6-7-missing-routing' }),
    /OWNERSHIP_CONFIG_MISSING/,
  )
  const fallbackGen = await cloudSources.generateCloudSources({
    workspace: fx.masterRoot,
    baselineRoot: fx.devRoot,
    masterSha: fx.masterCommit,
    devBaselineSha: fx.devCommit,
    snapshotPath: preDeleteSnapshotPath,
    previousSnapshotPath: preDeleteSnapshotPath,
    outDir: path.join(fx.root, 'cd-wp6-7-fallback-bundle'),
    runId: 'cd-wp6-7-fallback',
  })
  const missingOutcome = fallbackGen.bundle.outcomes.find(o => o.page === 'access-overview')
  assert.equal(missingOutcome.status, 'fallback')
  assert.match(missingOutcome.reason, /OWNERSHIP_CONFIG_MISSING/)
  assert.deepEqual(
    fs.readFileSync(path.join(fx.devRoot, 'content/en/guides/tutorials/management/access-overview.md')),
    savedAccessMdx,
  )
  // active.json preserves billing-overview anchors & legacy_feishu_doc_token
  const billingActive = cloudBundle.readCloudActiveState(fx.devRoot).pages.find(p => p.page === 'billing-overview')
  assert.equal(billingActive.feishu_doc_token, 'doxcnBillingLegacy')
  assert.equal(billingActive.anchors['Billing Cycles'], 'billing-cycles')
  assert.equal(replay.git(fx.bareRemote, 'rev-parse', 'refs/heads/dev'), bareBefore)
})

test('[CD-WP6-8] real retained guides-uat-last-success.json + checkpoint preflight (.tar.gz & dir) + strict CLI arg validation', { timeout }, async t => {
  const realAssets = replay.loadRealRepoAssets()
  assert.ok(realAssets.snapshotJson.records.length > 300)

  // Verify CD-WP0 shared config convergence and SHARED_CONFIG_LEGACY_DRIFT guard
  assert.equal(
    detectGuidesLegacyDriftInTree('en', [replay.REAL_ASSET_PATHS.enVariables]).drift,
    false,
  )
  assert.equal(
    detectGuidesLegacyDriftInTree('en', [replay.REAL_ASSET_PATHS.enVariables, 'shared-docs/guides/Variables.json']).drift,
    true,
  )
  assert.equal(
    detectGuidesLegacyDriftInTree('zh-CN', [replay.REAL_ASSET_PATHS.zhVariables, 'localized-docs/zh-CN/guides/Variables.json']).drift,
    true,
  )

  // Validate real 10-record slice from guides-uat-last-success.json through real routing, snapshot validation, and incremental planning.
  // The slice is the snapshot's head, which legitimately contains cloud-cut-over records: seed the real
  // pinned pages so routing resolves them exactly as production's pinned master commit would.
  const fx = replay.createIsolatedFixture(t, { seedRealCloudPages: true })
  const realSliceRecords = realAssets.snapshotJson.records.slice(0, 10).map((row, index) => ({
    record_id: row.record_id,
    base_table_id: row.table_id,
    base_table_name: row.table_name,
    base_record_index: index,
    fields: {
      Docs: { text: row.title, link: row.doc_link },
      Slug: row.slug,
      Labels: row.title,
      'Placement Type': row.placement_type || 'canonical',
      Targets: ['Zilliz.SaaS', 'Zilliz.BYOC'],
      Status: 'Published',
    },
  }))
  const realTables = [...new Map(realSliceRecords.map(r => [r.base_table_id, { table_id: r.base_table_id, name: r.base_table_name }])).values()]
  const realRouting = sharedRouting.createRoutingContext({
    site: 'en',
    tables: realTables,
    records: realSliceRecords,
    repositoryRoot: fx.masterRoot,
    baselineRoot: fx.devRoot,
    masterCommit: fx.masterCommit,
  })
  assert.equal(realRouting.errors.length, 0)
  const sliceSourceDir = path.join(fx.root, 'real-slice-sources')
  fs.mkdirSync(sliceSourceDir, { recursive: true })
  for (const row of realAssets.snapshotJson.records.slice(0, 10)) {
    if (row.doc_token) {
      replay.writeRel(
        sliceSourceDir,
        `${row.doc_token}.json`,
        `${JSON.stringify(replay.makeFeishuDocPayload(row.doc_token, row.slug, row.title, [`Real slice ${row.slug}`]), null, 2)}\n`,
      )
    }
  }
  const realNav = createGuidesNavigationState(realSliceRecords, { routingContext: realRouting })
  const prevSliceNav = createGuidesNavigationState(realSliceRecords.slice(0, 8), { routingContext: realRouting })
  const upgradedRealSlice = createSourceSnapshot({
    manualName: 'guides',
    buildEnv: realAssets.snapshotJson.build_env || 'uat',
    docSourceDir: sliceSourceDir,
    baseAppToken: realAssets.snapshotJson.base_app_token || 'Ac7xbs2k1ad7bjsCXr0ccHe9nMh',
    records: realSliceRecords,
    routingContext: realRouting,
    guidesNavigation: realNav,
  })
  upgradedRealSlice.generated_at = '2026-12-08T08:00:00.000Z'
  validateCandidateSnapshot(upgradedRealSlice, { manual: 'guides', buildEnv: upgradedRealSlice.build_env })
  const slicePlan = planIncrementalFetch({
    manualName: 'guides',
    docSourceDir: sliceSourceDir,
    records: realSliceRecords,
    previousSnapshot: {
      ...upgradedRealSlice,
      records: upgradedRealSlice.records.slice(0, 8),
      navigation_records: prevSliceNav.navigationRecords,
      table_digests: prevSliceNav.tableDigests,
    },
    routingContext: realRouting,
  })
  assert.equal(slicePlan.mode, 'incremental')
  assert.equal(slicePlan.changed_records.length, 2)

  // Dedicated tests for BOTH verifyRetainedCheckpointRoot branches (.tar.gz archive + extracted directory) & negative tamper rejection
  const rawCpParent = path.join(fx.root, 'cp-raw')
  const rawCpOut = path.join(rawCpParent, 'checkpoint-group')
  const retainedDirRoot = path.join(fx.root, 'retained-dir-only')
  const retainedTarRoot = path.join(fx.root, 'retained-tar-only')
  fs.mkdirSync(rawCpParent, { recursive: true })
  fs.mkdirSync(retainedDirRoot, { recursive: true })
  fs.mkdirSync(retainedTarRoot, { recursive: true })
  const prevSite = process.env.ZDOC_SITE
  process.env.ZDOC_SITE = 'en'
  try {
    await createCheckpointArtifact({
      group: 'guides',
      masterSha: fx.masterCommit,
      devBaselineSha: fx.devCommit,
      baselineDir: fx.devRoot,
      workspace: fx.devRoot,
      output: rawCpOut,
      validationCommands: ['node --version'],
      createdAt: '2026-12-08T08:00:00.000Z',
    })
  } finally {
    if (prevSite === undefined) delete process.env.ZDOC_SITE
    else process.env.ZDOC_SITE = prevSite
  }
  const realCpDir = path.join(retainedDirRoot, 'checkpoint-group')
  fs.cpSync(fs.realpathSync(rawCpOut), realCpDir, { recursive: true })
  const cpTar = path.join(retainedTarRoot, 'guides-checkpoint.tar.gz')
  execFileSync('tar', ['-czf', cpTar, '-C', retainedDirRoot, 'checkpoint-group'])

  const verifiedDir = await replay.verifyRetainedCheckpointRoot(retainedDirRoot, { expectedMasterSha: fx.masterCommit })
  const verifiedTar = await replay.verifyRetainedCheckpointRoot(retainedTarRoot, { expectedMasterSha: fx.masterCommit })
  assert.equal(verifiedDir.length, 1)
  assert.equal(verifiedDir[0].kind, 'directory')
  assert.equal(verifiedTar.length, 1)
  assert.equal(verifiedTar[0].kind, 'archive')
  assert.equal(verifiedTar[0].masterSha, fx.masterCommit)
  assert.equal(verifiedTar[0].fileCount, verifiedDir[0].fileCount)

  // Negative tamper checks: wrong masterSha + symlink entry inside .tar.gz + tampered payload in directory
  await assert.rejects(
    replay.verifyRetainedCheckpointRoot(retainedTarRoot, { expectedMasterSha: '0'.repeat(40) }),
    /mismatch/i,
  )
  const evilTarRoot = path.join(fx.root, 'evil-tar-root')
  const evilStage = path.join(fx.root, 'evil-stage')
  fs.mkdirSync(evilTarRoot, { recursive: true })
  fs.cpSync(realCpDir, path.join(evilStage, 'checkpoint-group'), { recursive: true })
  fs.symlinkSync('/etc/passwd', path.join(evilStage, 'checkpoint-group/evil-link'))
  const evilTar = path.join(evilTarRoot, 'evil.tar.gz')
  execFileSync('tar', ['-czf', evilTar, '-C', evilStage, 'checkpoint-group'])
  await assert.rejects(
    replay.verifyRetainedCheckpointRoot(evilTarRoot),
    /Unsafe archive entry type/,
  )
  const manifestData = JSON.parse(fs.readFileSync(path.join(realCpDir, 'manifest.json'), 'utf8'))
  const firstPayloadFile = manifestData.files[0]?.path
  if (firstPayloadFile) {
    fs.writeFileSync(path.join(realCpDir, 'payload', firstPayloadFile), 'TAMPERED_BYTES\n')
    await assert.rejects(
      replay.verifyRetainedCheckpointRoot(retainedDirRoot),
      /digest|hash|tamper|mismatch/i,
    )
  }

  // Strict CLI arg validation rejects unknown flags, missing values, duplicates, and positional args cleanly
  assert.throws(() => replay.parseCliArgs(['--unknown-flag']), /Unknown CLI flag: --unknown-flag/)
  assert.throws(() => replay.parseCliArgs(['--evidence-root']), /Missing value for --evidence-root/)
  assert.throws(() => replay.parseCliArgs(['unexpected-arg']), /Unexpected positional argument/)

  const badCli = spawnSync(
    process.execPath,
    [path.join(__dirname, 'replay-cloud-pages.js'), '--bogus'],
    { encoding: 'utf8', timeout: 15000 },
  )
  assert.notEqual(badCli.status, 0)
  assert.match(badCli.stderr, /Unknown CLI flag: --bogus/)

  // Run standalone CLI --evidence-root to generate cloud-pages-replay-report.json
  const evidenceDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cd-wp6-evidence-'))
  t.after(() => fs.rmSync(evidenceDir, { recursive: true, force: true }))

  const res = spawnSync(
    process.execPath,
    [path.join(__dirname, 'replay-cloud-pages.js'), '--evidence-root', evidenceDir],
    { encoding: 'utf8', timeout },
  )
  assert.equal(res.status, 0, res.stderr || res.stdout)

  const reportPath = path.join(evidenceDir, 'cloud-pages-replay-report.json')
  assert.equal(fs.existsSync(reportPath), true)
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'))
  assert.equal(report.all_passed, true)
  assert.equal(report.scenario_count, 8)
  assert.deepEqual(
    report.scenarios.map(s => s.id),
    [1, 2, 3, 4, 5, 6, 7, 8],
  )
  assert.equal(report.retained_repo_assets.snapshot.sha256, realAssets.snapshot.sha256)
  assert.equal(report.retained_repo_assets.en_variables.sha256, realAssets.enVariables.sha256)
  assert.equal(report.retained_repo_assets.zh_variables.sha256, realAssets.zhVariables.sha256)
})
