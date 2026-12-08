'use strict'

const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const cloudBundle = require('./cloudPageBundle')
const sharedRouting = require('./sharedPageRouting')
const { validateGuidesBasePreflight } = require('./guidesBasePreflight')
const { createSourceSnapshot, createGuidesNavigationState, validateCandidateSnapshot } = require('./sourceSnapshot')
const { validateSourceCompleteness } = require('./sourceCompleteness')
const { planIncrementalFetch } = require('./incrementalFetchPlanner')
const DocWriter = require('./larkDocWriter')
const DocScraper = require('./larkDocScraper')
const LarkSourceIndex = require('./larkSourceIndex')
const { buildGuidesTableMatrix } = require('../../../../scripts/docs-workflow/guides-tables')
const { validateGuidesSourceContract } = require('../../../../scripts/validate-guides-source-contract')

const tempDirs = []

function makeTempDir(prefix = 'zdoc-cloud-bundle-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix))
  tempDirs.push(dir)
  return dir
}

function sha256(content) {
  return crypto.createHash('sha256').update(content).digest('hex')
}

function git(cwd, args) {
  return execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8' }).trim()
}

test.after(() => {
  while (tempDirs.length) {
    fs.rmSync(tempDirs.pop(), { recursive: true, force: true })
  }
})

test('mixed-source EN routing: recognizes cloud-docs, rejects zh-CN, detects CLOUD_FEISHU_DUPLICATE and OWNERSHIP_REVERTED', () => {
  const cloudLink = 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/create-cluster'
  const routeEn = sharedRouting.classifySourceRoute(cloudLink, {
    site: 'en',
    availableCloudPages: new Set(['create-cluster']),
  })
  assert.deepEqual(routeEn, {
    kind: 'cloud-page',
    group: 'guides',
    page: 'create-cluster',
    directory: 'cloud-docs/guides/pages/create-cluster',
    url: cloudLink,
  })

  assert.equal(
    sharedRouting.classifySourceRoute(cloudLink, { site: 'zh-CN', availableCloudPages: new Set(['create-cluster']) }).code,
    'OWNERSHIP_PATH_MISMATCH',
  )
  assert.equal(
    sharedRouting.classifySourceRoute(cloudLink, { site: 'en', availableCloudPages: new Set() }).code,
    'OWNERSHIP_CONFIG_MISSING',
  )
  assert.equal(
    sharedRouting.classifySourceRoute('https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/active', { site: 'en' }).code,
    'OWNERSHIP_PATH_MISMATCH',
  )

  const publishByPageId = new Map([
    ['create-cluster', [{ manual: 'guides-byoc', path: 'tutorials/custom/create-cluster' }]],
  ])
  const tables = [{ table_id: 'tbl1', name: 'Cluster' }]
  const dupRecords = [
    {
      record_id: 'rec-cloud',
      base_table_id: 'tbl1',
      base_table_name: 'Cluster',
      fields: {
        'Placement Type': 'canonical',
        Docs: { link: cloudLink, text: 'Create Cluster' },
        Slug: 'create-cluster',
        Labels: 'Create Cluster',
        Progress: 'Published',
        Targets: ['Zilliz.SaaS'],
        'Page URL': 'tutorials/cluster/create-cluster',
      },
    },
    {
      record_id: 'rec-feishu',
      base_table_id: 'tbl1',
      base_table_name: 'Cluster',
      fields: {
        'Placement Type': 'canonical',
        Docs: { link: 'https://zilliz.feishu.cn/wiki/wikcnOther1', text: 'Duplicate' },
        Slug: 'other-slug',
        Labels: 'Duplicate',
        Progress: 'Published',
        Targets: ['Zilliz.SaaS'],
        'Page URL': 'tutorials/cluster/create-cluster',
      },
    },
  ]
  const dupCtx = sharedRouting.createRoutingContext({
    site: 'en',
    records: dupRecords,
    tables,
    availablePages: [],
    availableCloudPages: new Set(['create-cluster']),
    publishByPageId,
  })
  assert.ok(dupCtx.errors.some(err => err.code === 'CLOUD_FEISHU_DUPLICATE'))
  assert.throws(
    () => validateGuidesBasePreflight({ site: 'en', tables, records: dupRecords, routingContext: dupCtx }),
    /CLOUD_FEISHU_DUPLICATE/,
  )

  // OWNERSHIP_REVERTED when active page_url returns to Feishu link
  const cloudActive = {
    schema_version: 1,
    locale: 'en',
    group: 'guides',
    pages: [
      {
        page_url: 'tutorials/cluster/create-cluster',
        page: 'create-cluster',
        feishu_doc_token: 'wikcnLegacy1',
        feishu_aliases: ['wikcnLegacy1'],
        anchors: { Steps: 'steps' },
        last_seen_record_id: 'rec-old',
        record: 'generated/en/manifests/cloud-pages/guides/create-cluster.json',
        outputs: [{ manual: 'guides-byoc', path: 'tutorials/custom/create-cluster' }],
      },
    ],
  }
  const revertedRecords = [
    {
      record_id: 'rec-new',
      base_table_id: 'tbl1',
      base_table_name: 'Cluster',
      fields: {
        'Placement Type': 'canonical',
        Docs: { link: 'https://zilliz.feishu.cn/wiki/wikcnLegacy1', text: 'Create Cluster' },
        Slug: 'create-cluster',
        Labels: 'Create Cluster',
        Progress: 'Published',
        'Page URL': 'tutorials/cluster/create-cluster',
      },
    },
  ]
  const revertedCtx = sharedRouting.createRoutingContext({
    site: 'en',
    records: revertedRecords,
    tables,
    availablePages: [],
    availableCloudPages: new Set(['create-cluster']),
    cloudActive,
  })
  assert.ok(revertedCtx.errors.some(err => err.code === 'OWNERSHIP_REVERTED'))
  assert.throws(
    () => sharedRouting.routeForRecord(revertedRecords[0], revertedCtx),
    err => err.code === 'OWNERSHIP_REVERTED',
  )
})

test('publish overrides Feishu targets and paths across table matrix, writer emission, sidebars, and source contract', async () => {
  const workspace = makeTempDir('zdoc-cloud-writer-')
  const bundleDir = path.join(workspace, cloudBundle.ROOT)
  fs.mkdirSync(path.join(bundleDir, 'files/content/en/byoc/tutorials/custom'), { recursive: true })
  fs.mkdirSync(path.join(bundleDir, 'files/receipts'), { recursive: true })

  const masterSha = 'a'.repeat(40)
  const devSha = 'b'.repeat(40)
  const mdxBody = [
    '---',
    'title: "Create Cluster | BYOC"',
    'slug: /create-cluster',
    'sidebar_label: "Provision Cluster"',
    'sidebar_position: 1',
    'token: cloud-create-cluster',
    '---',
    '',
    '# Create Cluster',
    '',
    '## Steps{#steps}',
    '',
  ].join('\n')
  const mdxBytes = Buffer.from(mdxBody, 'utf8')
  const mdxSha = sha256(mdxBytes)
  fs.writeFileSync(path.join(bundleDir, 'files/content/en/byoc/tutorials/custom/create-cluster.md'), mdxBytes)

  const receipt = {
    schema_version: 1,
    page_id: 'create-cluster',
    master_sha: masterSha,
    dev_commit: devSha,
    channel: null,
    source_sha256: sha256('source'),
    shared_config_sha256: sha256('config'),
    outputs: [
      {
        manual: 'guides-byoc',
        path: 'content/en/byoc/tutorials/custom/create-cluster.md',
        sha256: mdxSha,
        channels: { current_sha256: mdxSha, next_sha256: mdxSha },
      },
    ],
    legacy_feishu_doc_token: 'wikcnLegacyCluster',
  }
  const receiptBytes = Buffer.from(`${JSON.stringify(receipt, null, 2)}\n`, 'utf8')
  fs.writeFileSync(path.join(bundleDir, 'files/receipts/create-cluster.json'), receiptBytes)

  const activeRegistry = {
    schema_version: 1,
    locale: 'en',
    group: 'guides',
    pages: [
      {
        page_url: 'tutorials/cluster/create-cluster',
        page: 'create-cluster',
        feishu_doc_token: 'wikcnLegacyCluster',
        feishu_aliases: ['wikcnLegacyCluster'],
        anchors: { blkHeading1: 'steps' },
        last_seen_record_id: 'rec-cloud-1',
        record: 'generated/en/manifests/cloud-pages/guides/create-cluster.json',
        outputs: [{ manual: 'guides-byoc', path: 'tutorials/custom/create-cluster' }],
      },
    ],
  }
  const bundle = {
    schema_version: 1,
    locale: 'en',
    group: 'guides',
    master_sha: masterSha,
    dev_baseline_commit: devSha,
    cache_eligible: true,
    baseline_active: { schema_version: 1, locale: 'en', group: 'guides', pages: [] },
    effective_active: activeRegistry,
    outcomes: [
      {
        status: 'success',
        page_url: 'tutorials/cluster/create-cluster',
        page: 'create-cluster',
        record_id: 'rec-cloud-1',
        publish: [{ manual: 'guides-byoc', path: 'tutorials/custom/create-cluster' }],
        inputs_sha256: sha256('inputs-1'),
        outputs: [
          {
            manual: 'guides-byoc',
            path: 'content/en/byoc/tutorials/custom/create-cluster.md',
            file: 'files/content/en/byoc/tutorials/custom/create-cluster.md',
            sha256: mdxSha,
          },
        ],
        receipt: { file: 'files/receipts/create-cluster.json', sha256: sha256(receiptBytes) },
        anchors: { blkHeading1: 'steps' },
      },
    ],
  }
  fs.writeFileSync(path.join(bundleDir, 'bundle.json'), JSON.stringify(bundle, null, 2))
  const handoff = cloudBundle.loadBundle(bundleDir, { masterSha, devBaselineSha: devSha })

  const cloudLink = 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/create-cluster'
  const tables = [{ table_id: 'tbl1', name: 'Cluster' }]
  // Feishu Base says Targets: ['Zilliz.SaaS'], while page.yaml publish says guides-byoc ONLY!
  const records = [
    {
      record_id: 'rec-cloud-1',
      base_table_id: 'tbl1',
      base_table_name: 'Cluster',
      fields: {
        'Placement Type': 'canonical',
        Docs: { link: cloudLink, text: 'Create Cluster' },
        Slug: 'create-cluster',
        Labels: 'Provision Cluster',
        Progress: 'Published',
        Targets: ['Zilliz.SaaS'],
        'Sidebar Order': 1,
      },
    },
    {
      record_id: 'rec-ref-1',
      base_table_id: 'tbl1',
      base_table_name: 'Cluster',
      fields: {
        'Placement Type': 'ref',
        'Ref Target Doc': { link: 'https://zilliz.feishu.cn/wiki/wikcnLegacyCluster#blkHeading1', text: 'Ref' },
        Slug: 'cluster-ref',
        Labels: 'Cluster Ref',
        Progress: 'Published',
        Targets: ['Zilliz.PaaS'],
        'Sidebar Order': 2,
      },
    },
  ]

  const routingContext = sharedRouting.createRoutingContext({
    site: 'en',
    records,
    tables,
    availablePages: [],
    availableCloudPages: new Set(['create-cluster']),
    cloudActive: activeRegistry,
    publishByPageId: new Map([['create-cluster', [{ manual: 'guides-byoc', path: 'tutorials/custom/create-cluster' }]]]),
    cloudInputsByPageUrl: new Map([
      [
        'tutorials/cluster/create-cluster',
        {
          group: 'guides',
          page: 'create-cluster',
          page_url: 'tutorials/cluster/create-cluster',
          record: 'generated/en/manifests/cloud-pages/guides/create-cluster.json',
          inputs_sha256: sha256('inputs-1'),
          publish: [{ manual: 'guides-byoc', path: 'tutorials/custom/create-cluster' }],
        },
      ],
    ]),
  })

  // Preflight accepts ref targeting legacy Feishu alias of cloud-page
  const preflight = validateGuidesBasePreflight({ site: 'en', tables, records, routingContext })
  assert.equal(preflight.records, 2)

  // Table matrix derives ownership from publish (zilliz.paas only), ignoring Feishu Zilliz.SaaS
  const sourceDir = path.join(workspace, 'sources')
  fs.mkdirSync(sourceDir, { recursive: true })
  const rootToken = 'root-tok'
  fs.writeFileSync(path.join(sourceDir, `${rootToken}.json`), JSON.stringify({ node_token: rootToken, children: [] }))
  const scraper = new DocScraper(rootToken, 'base:*', 'wiki', sourceDir)
  scraper.records = records
  scraper.base_tables = tables
  scraper.routingContext = routingContext
  const navRoot = scraper.__virtual_source({ nodeToken: rootToken, parentToken: null, title: 'Root', slug: 'root', children: [] })
  scraper.doc_sources = new Map([[rootToken, navRoot]])
  fs.writeFileSync(path.join(sourceDir, `${rootToken}.json`), JSON.stringify(navRoot))
  await scraper.__apply_base_navigation()

  const snapshot = createSourceSnapshot({
    manualName: 'guides',
    buildEnv: 'uat',
    docSourceDir: sourceDir,
    baseAppToken: 'app-1',
    records,
    routingContext,
  })
  validateCandidateSnapshot(snapshot, { manual: 'guides', buildEnv: 'uat', sourceDir, baseAppToken: 'app-1' })

  const matrix = buildGuidesTableMatrix({
    site: 'en',
    plan: { mode: 'full', affected_tables: ['tbl1'] },
    snapshot,
  })
  assert.deepEqual(matrix.map(e => e.target), ['zilliz.paas'])

  // Completeness accepts cloud-page via receipt
  const completeness = validateSourceCompleteness({
    manual: 'guides',
    buildEnv: 'uat',
    rootToken,
    sourceDir,
    snapshot,
    cloudReceiptsByPageUrl: handoff.receiptsByPageUrl,
  })
  assert.equal(completeness.complete, true)

  // Writer emits prebuilt output to publish[].path under content/en/byoc/ and sidebar uses publish[].path id + ref anchor
  const byocContentRoot = path.join(workspace, 'tmp/docs-tooling/en/guides-byoc/content/en/byoc')
  const byocOutDir = path.join(byocContentRoot, 'tutorials/cluster')
  fs.mkdirSync(byocOutDir, { recursive: true })
  const sourceIndex = LarkSourceIndex.load(sourceDir)
  const writer = new DocWriter(rootToken, 'base:*', 'default', sourceDir, null, 'zilliz.paas', true, false, null, null, sourceIndex)
  writer.cloudBundle = handoff
  writer.cloudWorkspace = workspace
  const rootItems = await writer.generate_sidebar(path.dirname(byocOutDir), byocContentRoot)
  const sidebarItems = rootItems[0]?.items || []

  await writer.write_doc({
    path: byocOutDir,
    page_title: 'Create Cluster',
    page_slug: 'create-cluster',
    page_token: 'rec-cloud-1',
    sidebar_position: 1,
    sidebar_label: 'Provision Cluster',
    page_channel: 'current',
  })

  const emittedFile = path.join(workspace, 'tmp/docs-tooling/en/guides-byoc/content/en/byoc/tutorials/custom/create-cluster.md')
  assert.ok(fs.existsSync(emittedFile), 'prebuilt cloud output written to publish[].path outside Feishu table dir')
  assert.equal(sidebarItems[0].id, 'tutorials/custom/create-cluster')
  assert.equal(sidebarItems[1].type, 'link')
  assert.equal(sidebarItems[1].href, '/docs/byoc/create-cluster#steps')

  // Link replacement shim rewrites legacy Feishu link to cloud route + mapped anchor
  assert.equal(
    writer.__apply_link_replacement_shim('https://zilliz.feishu.cn/wiki/wikcnLegacyCluster#blkHeading1'),
    '/docs/byoc/create-cluster#steps',
  )

  // WP14 guard blocks Feishu write against claimed path or legacy token
  assert.throws(
    () => writer.__assert_feishu_write_not_shared({
      path: path.join(workspace, 'tmp/docs-tooling/en/guides-byoc/content/en/byoc/tutorials/custom'),
      slug: 'create-cluster',
      token: 'wikcnLegacyCluster',
    }),
    /OWNERSHIP_WRITE_DENIED/,
  )

  // validateGuidesSourceContract passes with cloudActiveState
  const contractResult = validateGuidesSourceContract({
    snapshot,
    site: 'en',
    target: 'zilliz.paas',
    outputDir: path.join(workspace, 'tmp/docs-tooling/en/guides-byoc/content/en/byoc/tutorials'),
    sidebar: rootItems,
    cloudActiveState: activeRegistry,
  })
  assert.equal(contractResult.checkedRecords, 2)

  // Incremental planner uses page_url even if record_id drifts
  const driftedRecords = [
    { ...records[0], record_id: 'rec-cloud-drifted' },
    records[1],
  ]
  const plan = planIncrementalFetch({
    manualName: 'guides',
    docSourceDir: sourceDir,
    records: driftedRecords,
    previousSnapshot: snapshot,
    buildEnv: 'uat',
    routingContext: sharedRouting.createRoutingContext({
      site: 'en',
      records: driftedRecords,
      tables,
      availablePages: [],
      availableCloudPages: new Set(['create-cluster']),
      cloudActive: activeRegistry,
      publishByPageId: new Map([['create-cluster', [{ manual: 'guides-byoc', path: 'tutorials/custom/create-cluster' }]]]),
      cloudInputsByPageUrl: new Map([
        [
          'tutorials/cluster/create-cluster',
          {
            group: 'guides',
            page: 'create-cluster',
            page_url: 'tutorials/cluster/create-cluster',
            record: 'generated/en/manifests/cloud-pages/guides/create-cluster.json',
            inputs_sha256: sha256('inputs-1'),
            publish: [{ manual: 'guides-byoc', path: 'tutorials/custom/create-cluster' }],
          },
        ],
      ]),
    }),
    sourceCompleteness: completeness,
  })
  assert.equal(plan.mode, 'incremental')
  assert.equal(plan.removed_records.length, 0)
})
