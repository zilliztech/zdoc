'use strict'

const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const Module = require('node:module')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const pluginPath = require.resolve('./index.js')
const localizedRouting = require('./localizedPageRouting')
const localizedBundle = require('./localizedPageBundle')
const sharedRouting = require('./sharedPageRouting')
const { planIncrementalFetch } = require('./incrementalFetchPlanner')
const { validateSourceCompleteness } = require('./sourceCompleteness')
const localizedWorkflow = require('../../../../scripts/docs-workflow/guides-localized-sources')
const { validateGuidesSourceContract } = require('../../../../scripts/validate-guides-source-contract')
const { createSourceCacheManifest, validateSourceCache } = require('../../../../scripts/docs-workflow/guides-source-cache')
const { validateGuidesCoverage } = require('../../../../scripts/validate-guides-coverage')

function git(cwd, ...args) {
  return execFileSync('git', ['-C', cwd, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
}

function writeRel(root, rel, content) {
  const full = path.join(root, rel)
  fs.mkdirSync(path.dirname(full), { recursive: true })
  fs.writeFileSync(full, content, 'utf8')
}

function initGit(root, branch) {
  git(root, 'init', '--quiet', `--initial-branch=${branch}`)
  git(root, 'config', 'user.name', 'Test Bot')
  git(root, 'config', 'user.email', 'test@example.com')
}

function commitAll(root, msg) {
  git(root, 'add', '-A')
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

function docxSource(token, title, slug, linkToken = null) {
  const elements = [{ text_run: { content: `Body of ${title}. `, text_element_style: {} } }]
  if (linkToken) {
    elements.push({
      text_run: {
        content: 'See delete entities',
        text_element_style: {
          link: { url: `https://zilliverse.feishu.cn/wiki/${linkToken}` },
        },
      },
    })
  }
  return {
    node_token: token,
    origin_node_token: token,
    obj_token: `${token}_obj`,
    obj_type: 'docx',
    node_type: 'origin',
    title,
    name: title,
    slug,
    revision_id: '10',
    blocks: {
      counts: 2,
      items: [
        { block_id: `${token}_page`, block_type: 1, parent_id: '', children: [`${token}_p1`], page: { elements: [{ text_run: { content: title, text_element_style: {} } }] } },
        { block_id: `${token}_p1`, block_type: 2, parent_id: `${token}_page`, text: { elements } },
      ],
    },
  }
}

function createEndToEndZhFixture(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'zh-localized-e2e-')))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  const workspace = path.join(root, 'workspace')
  const baseline = path.join(root, 'baseline')
  fs.mkdirSync(workspace, { recursive: true })
  fs.mkdirSync(baseline, { recursive: true })

  // 1. Seed master workspace with 3 cutover + 1 brand-new NEXT localized pilot pages
  initGit(workspace, 'master')
  writeRel(
    workspace,
    'localized-docs/zh-CN/guides/Variables.json',
    JSON.stringify({ endpoint: 'https://cloud.zilliz.com.cn' }, null, 2),
  )
  const pilotSources = {
    'multi-tenancy': '---\ntitle: "多租户策略"\ndescription: "多租户说明。"\n---\n\n# 多租户策略\n\n使用 {{var.endpoint}} 配置多租户。\n',
    'delete-entities': '---\ntitle: "删除 Entity"\ndescription: "删除实体说明。"\n---\n\n# 删除 Entity\n\n使用 {{var.endpoint}} 删除实体。\n',
    'slt-sort-index-type': '---\ntitle: "STL_SORT"\ndescription: "STL_SORT 索引说明。"\n---\n\n# STL_SORT\n\n使用 {{var.endpoint}} 创建标量排序索引。\n',
    'scalar-index-overview': '# 标量索引\n\n标量索引概览说明。\n',
  }
  for (const [page, md] of Object.entries(pilotSources)) {
    writeRel(workspace, `localized-docs/zh-CN/guides/pages/${page}/page.yaml`, pageYaml(page))
    writeRel(workspace, `localized-docs/zh-CN/guides/pages/${page}/source.md`, md)
  }
  const masterCommit = commitAll(workspace, 'seed localized pilot pages')

  // 2. Seed baseline (`dev`) WITHOUT active.json (first cutover!), WITH prior Feishu snapshot
  initGit(baseline, 'dev')
  const priorSnapshot = {
    schema_version: 3,
    manual: 'guides',
    targets_built: ['zilliz.saas', 'zilliz.paas'],
    build_env: 'uat',
    source_branch: 'dev',
    publish_url: 'https://docs.cloud-uat3.zilliz.com.cn',
    link_check_remote: 'https://docs.zilliz.com.cn',
    generated_at: '2026-12-01T00:00:00.000Z',
    source_dir: 'packages/docs-tooling/src/lark/meta/sources/guides-zh-CN',
    base_app_token: 'base-zh',
    records: [
      {
        record_id: 'rec-ordinary',
        table_id: 'tbl-dev',
        table_name: '开发指南',
        placement_type: 'canonical',
        title: '管理 Partition',
        slug: 'manage-partitions',
        doc_token: 'FeishuOrdinary01',
        doc_link: 'https://zilliverse.feishu.cn/wiki/FeishuOrdinary01',
        source_file: 'FeishuOrdinary01.json',
        source_hash: '1'.repeat(64),
        node_metadata: { revision_id: '10' },
        node_token: 'FeishuOrdinary01',
        origin_node_token: 'FeishuOrdinary01',
        obj_token: 'FeishuOrdinary01_obj',
        obj_type: 'docx',
        obj_edit_time: '100',
        revision_id: '10',
        publish_targets: ['Zilliz.PaaS', 'Zilliz.SaaS'],
        publish_status: 'Draft',
        release_channel: 'current',
        outgoing_tokens: ['J7kywlJIki4aG3kUSj8cErcynnf'],
        output_paths: [],
      },
      {
        record_id: 'rec-delete',
        table_id: 'tbl-dev',
        table_name: '开发指南',
        placement_type: 'canonical',
        title: '删除 Entity',
        slug: 'delete-entities',
        doc_token: 'J7kywlJIki4aG3kUSj8cErcynnf',
        doc_link: 'https://zilliverse.feishu.cn/wiki/J7kywlJIki4aG3kUSj8cErcynnf',
        source_file: 'J7kywlJIki4aG3kUSj8cErcynnf.json',
        source_hash: '2'.repeat(64),
        node_metadata: { revision_id: '20' },
        node_token: 'J7kywlJIki4aG3kUSj8cErcynnf',
        origin_node_token: 'J7kywlJIki4aG3kUSj8cErcynnf',
        obj_token: 'Yr66dUOMyoSC9jxEHyWcayQWnwg',
        obj_type: 'docx',
        obj_edit_time: '200',
        revision_id: '20',
        publish_targets: ['Zilliz.PaaS', 'Zilliz.SaaS'],
        publish_status: 'Draft',
        release_channel: 'current',
        outgoing_tokens: [],
        output_paths: [],
      },
      {
        record_id: 'rec-mt',
        table_id: 'tbl-arch',
        table_name: '产品架构',
        placement_type: 'canonical',
        title: '多租户策略',
        slug: 'multi-tenancy',
        doc_token: 'H996wdrf3iU9vjkAARzcnA5enId',
        doc_link: 'https://zilliverse.feishu.cn/wiki/H996wdrf3iU9vjkAARzcnA5enId',
        source_file: 'H996wdrf3iU9vjkAARzcnA5enId.json',
        source_hash: '3'.repeat(64),
        node_metadata: { revision_id: '30' },
        node_token: 'H996wdrf3iU9vjkAARzcnA5enId',
        origin_node_token: 'H996wdrf3iU9vjkAARzcnA5enId',
        obj_token: 'LSGad0r8wow5RGxwQqpcfCPtn5g',
        obj_type: 'docx',
        obj_edit_time: '300',
        revision_id: '30',
        publish_targets: ['Zilliz.PaaS', 'Zilliz.SaaS'],
        publish_status: 'Draft',
        release_channel: 'current',
        outgoing_tokens: [],
        output_paths: [],
      },
      {
        record_id: 'rec-slt',
        table_id: 'tbl-dev',
        table_name: '开发指南',
        placement_type: 'canonical',
        title: 'STL_SORT',
        slug: 'slt-sort-index-type',
        doc_token: 'EfjMwCJrAiY2M4kyo8vcPhOhn1c',
        doc_link: 'https://zilliverse.feishu.cn/wiki/EfjMwCJrAiY2M4kyo8vcPhOhn1c',
        source_file: 'EfjMwCJrAiY2M4kyo8vcPhOhn1c.json',
        source_hash: '4'.repeat(64),
        node_metadata: { revision_id: '40' },
        node_token: 'EfjMwCJrAiY2M4kyo8vcPhOhn1c',
        origin_node_token: 'EfjMwCJrAiY2M4kyo8vcPhOhn1c',
        obj_token: 'O2qmdBb2mooEngxfRYnc24Q6nJf',
        obj_type: 'docx',
        obj_edit_time: '400',
        revision_id: '40',
        publish_targets: ['Zilliz.PaaS', 'Zilliz.SaaS'],
        publish_status: 'Draft',
        release_channel: 'current',
        outgoing_tokens: [],
        output_paths: [],
      },
    ],
    navigation_records: [
      { record_id: 'sec-insert', table_id: 'tbl-dev', table_name: '开发指南', placement_type: 'section', parent_record_ids: [], order: 0, title: '插入和删除', labels: '插入和删除', slug: 'insert-and-delete', targets: ['zilliz.paas', 'zilliz.saas'], progress: 'Draft', doc_token: null, doc_link: '', ref_target: null, ref_target_token: null, ref_target_anchor: null },
      { record_id: 'rec-ordinary', table_id: 'tbl-dev', table_name: '开发指南', placement_type: 'canonical', parent_record_ids: ['sec-insert'], order: 1, title: '管理 Partition', labels: '管理 Partition', slug: 'manage-partitions', targets: ['zilliz.paas', 'zilliz.saas'], progress: 'Draft', doc_token: 'FeishuOrdinary01', doc_link: 'https://zilliverse.feishu.cn/wiki/FeishuOrdinary01', ref_target: null, ref_target_token: null, ref_target_anchor: null },
      { record_id: 'rec-delete', table_id: 'tbl-dev', table_name: '开发指南', placement_type: 'canonical', parent_record_ids: ['sec-insert'], order: 2, title: '删除 Entity', labels: '删除 Entity', slug: 'delete-entities', targets: ['zilliz.paas', 'zilliz.saas'], progress: 'Draft', doc_token: 'J7kywlJIki4aG3kUSj8cErcynnf', doc_link: 'https://zilliverse.feishu.cn/wiki/J7kywlJIki4aG3kUSj8cErcynnf', ref_target: null, ref_target_token: null, ref_target_anchor: null },
      { record_id: 'sec-scalar', table_id: 'tbl-dev', table_name: '开发指南', placement_type: 'section', parent_record_ids: [], order: 3, title: '标量索引', labels: '标量索引', slug: 'scalar-index', targets: ['zilliz.paas', 'zilliz.saas'], progress: 'Draft', doc_token: null, doc_link: '', ref_target: null, ref_target_token: null, ref_target_anchor: null },
      { record_id: 'rec-slt', table_id: 'tbl-dev', table_name: '开发指南', placement_type: 'canonical', parent_record_ids: ['sec-scalar'], order: 4, title: 'STL_SORT', labels: 'STL_SORT', slug: 'slt-sort-index-type', targets: ['zilliz.paas', 'zilliz.saas'], progress: 'Draft', doc_token: 'EfjMwCJrAiY2M4kyo8vcPhOhn1c', doc_link: 'https://zilliverse.feishu.cn/wiki/EfjMwCJrAiY2M4kyo8vcPhOhn1c', ref_target: null, ref_target_token: null, ref_target_anchor: null },
      { record_id: 'sec-bp', table_id: 'tbl-arch', table_name: '产品架构', placement_type: 'section', parent_record_ids: [], order: 0, title: '最佳实践', labels: '最佳实践', slug: 'best-practices', targets: ['zilliz.paas', 'zilliz.saas'], progress: 'Draft', doc_token: null, doc_link: '', ref_target: null, ref_target_token: null, ref_target_anchor: null },
      { record_id: 'rec-mt', table_id: 'tbl-arch', table_name: '产品架构', placement_type: 'canonical', parent_record_ids: ['sec-bp'], order: 1, title: '多租户策略', labels: '', slug: 'multi-tenancy', targets: ['zilliz.paas', 'zilliz.saas'], progress: 'Draft', doc_token: 'H996wdrf3iU9vjkAARzcnA5enId', doc_link: 'https://zilliverse.feishu.cn/wiki/H996wdrf3iU9vjkAARzcnA5enId', ref_target: null, ref_target_token: null, ref_target_anchor: null },
    ],
    table_digests: { 'tbl-dev': 'a'.repeat(64), 'tbl-arch': 'b'.repeat(64) },
  }
  writeRel(baseline, localizedRouting.LOCALIZED_GUIDES_SNAPSHOT_PATH, `${JSON.stringify(priorSnapshot, null, 2)}\n`)
  const devCommit = commitAll(baseline, 'seed dev baseline without active.json')

  const baseTables = [
    { table_id: 'tbl-dev', name: '开发指南', index: 0 },
    { table_id: 'tbl-arch', name: '产品架构', index: 1 },
  ]
  const baseRecords = [
    {
      record_id: 'sec-insert', base_table_id: 'tbl-dev', base_table_name: '开发指南', base_record_index: 0,
      fields: { 'Placement Type': 'section', Labels: '插入和删除', Slug: 'insert-and-delete', Progress: 'Draft', Targets: ['Zilliz.PaaS', 'Zilliz.SaaS'] },
    },
    {
      record_id: 'rec-ordinary', base_table_id: 'tbl-dev', base_table_name: '开发指南', base_record_index: 1,
      fields: {
        'Placement Type': 'canonical', Labels: '管理 Partition', Slug: 'manage-partitions', Progress: 'Draft',
        Targets: ['Zilliz.PaaS', 'Zilliz.SaaS'], Parent: [{ record_ids: ['sec-insert'] }],
        Docs: { text: '管理 Partition', link: 'https://zilliverse.feishu.cn/wiki/FeishuOrdinary01' },
      },
    },
    {
      record_id: 'rec-delete', base_table_id: 'tbl-dev', base_table_name: '开发指南', base_record_index: 2,
      fields: {
        'Placement Type': 'canonical', Labels: '删除 Entity', Slug: 'delete-entities', Progress: 'Draft',
        Targets: ['Zilliz.PaaS', 'Zilliz.SaaS'], Parent: [{ record_ids: ['sec-insert'] }],
        'Release Channel': 'CURRENT',
        Docs: { text: '删除 Entity', link: 'https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/delete-entities' },
      },
    },
    {
      record_id: 'sec-scalar', base_table_id: 'tbl-dev', base_table_name: '开发指南', base_record_index: 3,
      fields: { 'Placement Type': 'section', Labels: '标量索引', Slug: 'scalar-index', Progress: 'Draft', Targets: ['Zilliz.PaaS', 'Zilliz.SaaS'] },
    },
    {
      record_id: 'rec-slt', base_table_id: 'tbl-dev', base_table_name: '开发指南', base_record_index: 4,
      fields: {
        'Placement Type': 'canonical', Labels: 'STL_SORT', Slug: 'slt-sort-index-type', Progress: 'Draft',
        Targets: ['Zilliz.PaaS', 'Zilliz.SaaS'], Parent: [{ record_ids: ['sec-scalar'] }],
        'Release Channel': 'CURRENT',
        Docs: { text: 'STL_SORT', link: 'https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/slt-sort-index-type' },
      },
    },
    {
      record_id: 'rec-scalar-overview', base_table_id: 'tbl-dev', base_table_name: '开发指南', base_record_index: 5,
      fields: {
        'Placement Type': 'canonical', Labels: '标量索引概览', Slug: 'scalar-index-overview', Progress: 'Draft',
        Targets: ['Zilliz.PaaS', 'Zilliz.SaaS'], Parent: [{ record_ids: ['sec-scalar'] }],
        'Release Channel': 'NEXT',
        Docs: { text: '标量索引', link: 'https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/scalar-index-overview' },
      },
    },
    {
      record_id: 'rec-ref-delete', base_table_id: 'tbl-dev', base_table_name: '开发指南', base_record_index: 6,
      fields: {
        'Placement Type': 'ref', Labels: '删除实体快捷方式', Slug: '', Progress: 'Draft',
        Targets: ['Zilliz.PaaS', 'Zilliz.SaaS'], Parent: [{ record_ids: ['sec-scalar'] }],
        'Ref Target Doc': { link: 'https://zilliverse.feishu.cn/wiki/J7kywlJIki4aG3kUSj8cErcynnf' },
      },
    },
    {
      record_id: 'sec-bp', base_table_id: 'tbl-arch', base_table_name: '产品架构', base_record_index: 0,
      fields: { 'Placement Type': 'section', Labels: '最佳实践', Slug: 'best-practices', Progress: 'Draft', Targets: ['Zilliz.PaaS', 'Zilliz.SaaS'] },
    },
    {
      record_id: 'rec-mt', base_table_id: 'tbl-arch', base_table_name: '产品架构', base_record_index: 1,
      fields: {
        'Placement Type': 'canonical', Labels: '', Slug: 'multi-tenancy', Progress: 'Draft',
        Targets: ['Zilliz.PaaS', 'Zilliz.SaaS'], Parent: [{ record_ids: ['sec-bp'] }],
        'Release Channel': 'CURRENT',
        Docs: { text: '多租户策略', link: 'https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/multi-tenancy' },
      },
    },
  ]

  return { root, workspace, baseline, masterCommit, devCommit, baseTables, baseRecords, priorSnapshot }
}

test('zh-CN Guides full Fetch -> Generate -> Audit -> Offline Render -> Sidebars -> Finalize -> Contract -> Source Cache -> Next Incremental', { concurrency: false }, async t => {
  const fx = createEndToEndZhFixture(t)
  const previousCwd = process.cwd()
  const originalLoad = Module._load
  const savedEnv = {
    ZDOC_SITE: process.env.ZDOC_SITE,
    DOCS_TOOLING_GUIDES_STAGE: process.env.DOCS_TOOLING_GUIDES_STAGE,
    DOCS_TOOLING_SHARED_BASELINE: process.env.DOCS_TOOLING_SHARED_BASELINE,
    DOCS_TOOLING_SHARED_MASTER_SHA: process.env.DOCS_TOOLING_SHARED_MASTER_SHA,
    DOCS_TOOLING_SHARED_DEV_SHA: process.env.DOCS_TOOLING_SHARED_DEV_SHA,
    REPO_BRANCH: process.env.REPO_BRANCH,
  }

  const RealScraper = require('./larkDocScraper.js')
  class StubbedZhScraper extends RealScraper {
    async __base() {
      this.records = structuredClone(fx.baseRecords)
      this.base_tables = structuredClone(fx.baseTables)
    }
    async fetch_wiki_node_metadata(records) {
      const metadata = new Map()
      for (const row of records || []) {
        const route = sharedRouting.routeForRecord(row, this.routingContext)
        if (route.kind === 'feishu') {
          metadata.set(route.token, {
            requested_token: route.token,
            node_token: route.token,
            origin_node_token: route.token,
            obj_token: `${route.token}_obj`,
            obj_type: 'docx',
            revision_id: '10',
          })
        }
      }
      this.nodeMetadataByToken = metadata
      return metadata
    }
    async fetch() {
      fs.mkdirSync(this.doc_source_dir, { recursive: true })
      fs.writeFileSync(
        path.join(this.doc_source_dir, 'FeishuOrdinary01.json'),
        JSON.stringify(docxSource('FeishuOrdinary01', '管理 Partition', 'manage-partitions', 'J7kywlJIki4aG3kUSj8cErcynnf'), null, 2),
      )
      await this.__apply_base_navigation({ hydrateLinkedDocs: false })
    }
    async fetch_source_tokens() {
      await this.fetch(true)
    }
  }

  const manualConfig = {
    root: 'XyeFwdx6kiK9A6kq3yIcLNdEnDd',
    base: 'base-zh:*',
    sourceType: 'wiki',
    displayedSidebar: 'default',
    docSourceDir: './packages/docs-tooling/src/lark/meta/sources/guides-zh-CN',
    sidebarPath: './tmp/docs-tooling/zh-CN/guides/generated/zh-CN/sidebars/guides.sidebar.js',
    contentRoot: 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides',
    targets: {
      zilliz: {
        saas: {
          outputDir: 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials',
          contentRoot: 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides',
          imageDir: 'static/img',
        },
        paas: {
          outputDir: 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials',
          contentRoot: 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc',
          imageDir: 'static/img',
          sidebarPath: './tmp/docs-tooling/zh-CN/guides-byoc/generated/zh-CN/sidebars/guides-byoc.sidebar.js',
        },
      },
    },
  }

  const runPluginAction = async opts => {
    delete require.cache[pluginPath]
    const plugin = require(pluginPath)
    let action
    const cli = {
      command() { return this },
      option() { return this },
      action(callback) { action = callback; return this },
    }
    plugin({}, { guides: manualConfig }).extendCli(cli)
    await action(opts)
  }

  Module._load = function mockedLoad(request, parent, isMain) {
    if (parent?.filename === pluginPath && request === './larkDocScraper.js') return StubbedZhScraper
    return originalLoad.call(this, request, parent, isMain)
  }

  try {
    process.chdir(fx.workspace)
    process.env.ZDOC_SITE = 'zh-CN'
    process.env.DOCS_TOOLING_SHARED_BASELINE = fx.baseline
    process.env.DOCS_TOOLING_SHARED_MASTER_SHA = fx.masterCommit
    process.env.DOCS_TOOLING_SHARED_DEV_SHA = fx.devCommit

    // 1. Preflight passes cleanly on zh-CN with 3 cutover + 1 brand-new NEXT localized pages (no active.json yet)
    await runPluginAction({ manual: 'guides', guidesBasePreflight: true, buildEnv: 'uat' })

    // 2. Source stage fetch + candidate snapshot (DOCS_TOOLING_GUIDES_STAGE=source)
    process.env.DOCS_TOOLING_GUIDES_STAGE = 'source'
    const candidateRel = 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json'
    await runPluginAction({
      manual: 'guides',
      sourceOnly: true,
      incremental: true,
      forceFullFetch: true,
      buildEnv: 'uat',
      snapshotPath: localizedRouting.LOCALIZED_GUIDES_SNAPSHOT_PATH,
      snapshotCandidatePath: candidateRel,
    })

    const candidate = JSON.parse(fs.readFileSync(path.join(fx.workspace, candidateRel), 'utf8'))
    const deleteSnap = candidate.records.find(r => r.record_id === 'rec-delete')
    const mtSnap = candidate.records.find(r => r.record_id === 'rec-mt')
    const sltSnap = candidate.records.find(r => r.record_id === 'rec-slt')
    const scalarSnap = candidate.records.find(r => r.record_id === 'rec-scalar-overview')
    assert.equal(deleteSnap.source_kind, 'localized-page')
    assert.equal(deleteSnap.localized_page.page_url, 'tutorials/development/insert-and-delete/delete-entities')
    assert.equal(mtSnap.localized_page.page_url, 'tutorials/product-architecture/best-practices/multi-tenancy')
    assert.equal(sltSnap.localized_page.page_url, 'tutorials/development/scalar-index/slt-sort-index-type')
    assert.equal(scalarSnap.localized_page.page_url, 'tutorials/development/scalar-index/scalar-index-overview')
    assert.equal(scalarSnap.release_channel, 'next')

    // Confirm virtual source JSONs carry source_kind: 'localized-page' and ref target resolved
    const sourceDir = path.join(fx.workspace, 'packages/docs-tooling/src/lark/meta/sources/guides-zh-CN')
    const deleteNavSource = JSON.parse(fs.readFileSync(path.join(sourceDir, 'base_tbl-dev_rec-delete.json'), 'utf8'))
    assert.equal(deleteNavSource.source_kind, 'localized-page')
    assert.equal(deleteNavSource.localized_page.page_url, 'tutorials/development/insert-and-delete/delete-entities')
    const refNavSource = JSON.parse(fs.readFileSync(path.join(sourceDir, 'base_tbl-dev_rec-ref-delete.json'), 'utf8'))
    assert.equal(refNavSource.slug, 'delete-entities')

    // 3. Generate localized bundle directly from the candidate snapshot written by lark/index.js
    const bundle = await localizedWorkflow.main([
      '--operation', 'generate',
      '--workspace', fx.workspace,
      '--baseline', fx.baseline,
      '--master-sha', fx.masterCommit,
      '--dev-baseline-sha', fx.devCommit,
      '--snapshot', candidateRel,
      '--previous-snapshot', localizedRouting.LOCALIZED_GUIDES_SNAPSHOT_PATH,
      '--out', localizedBundle.ROOT,
      '--run-id', '47602598130',
    ])
    assert.equal(bundle.cache_eligible, true)
    assert.equal(bundle.outcomes.length, 4)
    assert.ok(bundle.outcomes.every(o => o.status === 'success'))
    const activeDelete = bundle.effective_active.pages.find(p => p.page === 'delete-entities')
    assert.equal(activeDelete.feishu_token, 'J7kywlJIki4aG3kUSj8cErcynnf')
    assert.ok(activeDelete.feishu_aliases.includes('Yr66dUOMyoSC9jxEHyWcayQWnwg'))
    const activeScalar = bundle.effective_active.pages.find(p => p.page === 'scalar-index-overview')
    assert.equal(activeScalar.feishu_token, null)

    // 4. Standalone post-generation canonical link audit must succeed with 0 broken links
    delete process.env.DOCS_TOOLING_GUIDES_STAGE
    const auditPrefix = 'packages/docs-tooling/src/lark/meta/reports/guides-zh-CN-canonical-link-audit'
    await runPluginAction({
      manual: 'guides',
      auditCanonicalLinks: true,
      canonicalLinkReportPrefix: auditPrefix,
    })
    const auditReport = JSON.parse(fs.readFileSync(path.join(fx.workspace, `${auditPrefix}.json`), 'utf8'))
    assert.equal(auditReport.summary.broken_references, 0)
    assert.equal(auditReport.summary.valid_references, 1)

    // 5. Offline table renders (SaaS + BYOC) & combined offline sidebars with --localizedBundle
    const mediaManifestRel = 'packages/docs-tooling/src/lark/meta/media-cache/guides-zh-CN.json'
    writeRel(fx.workspace, mediaManifestRel, JSON.stringify({ schemaVersion: 1, entries: [] }, null, 2))
    for (const target of ['zilliz.saas', 'zilliz.paas']) {
      for (const table of fx.baseTables) {
        await runPluginAction({
          manual: 'guides',
          pubTarget: target,
          docToken: `base:${table.table_id}`,
          skipSourceDown: true,
          offline: true,
          buildEnv: 'uat',
          snapshotCandidatePath: candidateRel,
          mediaManifest: mediaManifestRel,
          localizedBundle: localizedBundle.ROOT,
        })
      }
    }
    await runPluginAction({
      manual: 'guides',
      sidebarOnly: true,
      sidebarTargets: 'zilliz.saas,zilliz.paas',
      skipSourceDown: true,
      offline: true,
      mediaManifest: mediaManifestRel,
      localizedBundle: localizedBundle.ROOT,
    })

    // Copy staged SaaS + BYOC outputs and sidebars into workspace content/ and generated/ (mirroring publish-group --stage publish)
    fs.cpSync(path.join(fx.workspace, 'tmp/docs-tooling/zh-CN/guides/content'), path.join(fx.workspace, 'content'), { recursive: true })
    fs.cpSync(path.join(fx.workspace, 'tmp/docs-tooling/zh-CN/guides-byoc/content'), path.join(fx.workspace, 'content'), { recursive: true })
    fs.cpSync(path.join(fx.workspace, 'tmp/docs-tooling/zh-CN/guides/generated'), path.join(fx.workspace, 'generated'), { recursive: true })
    fs.cpSync(path.join(fx.workspace, 'tmp/docs-tooling/zh-CN/guides-byoc/generated'), path.join(fx.workspace, 'generated'), { recursive: true })

    // Verify Cloud vs BYOC suffix & Feishu link rewrite in ordinary Feishu page
    const saasDelete = fs.readFileSync(path.join(fx.workspace, 'content/zh-CN/guides/tutorials/development/insert-and-delete/delete-entities.md'), 'utf8')
    const byocDelete = fs.readFileSync(path.join(fx.workspace, 'content/zh-CN/byoc/tutorials/development/insert-and-delete/delete-entities.md'), 'utf8')
    assert.match(saasDelete, /^title: "删除 Entity \| Cloud"$/m)
    assert.match(byocDelete, /^title: "删除 Entity \| BYOC"$/m)
    assert.match(byocDelete, /^token: zh-delete-entities$/m)

    const saasOrdinary = fs.readFileSync(path.join(fx.workspace, 'content/zh-CN/guides/tutorials/development/insert-and-delete/manage-partitions.md'), 'utf8')
    assert.match(saasOrdinary, /\.\/delete-entities/)

    // 6. Finalize, validate, promote, and verify source contract + coverage + source cache
    const updatedCandidate = JSON.parse(fs.readFileSync(path.join(fx.workspace, candidateRel), 'utf8'))
    const finalized = localizedWorkflow.finalizeLocalizedPublication({
      workspace: fx.workspace,
      bundleRoot: path.join(fx.workspace, localizedBundle.ROOT),
      candidate: updatedCandidate,
      masterSha: fx.masterCommit,
      devBaselineSha: fx.devCommit,
    })
    assert.equal(finalized.outputPaths.length, 4)

    const promoted = localizedWorkflow.promoteLocalizedSnapshot({
      workspace: fx.workspace,
      outputPath: localizedRouting.LOCALIZED_GUIDES_SNAPSHOT_PATH,
      sourceDir: 'packages/docs-tooling/src/lark/meta/sources/guides-zh-CN',
      sourceBranch: 'dev',
    })
    assert.ok(promoted)

    const saasSidebar = require(path.join(fx.workspace, 'generated/zh-CN/sidebars/guides.sidebar.js'))
    const byocSidebar = require(path.join(fx.workspace, 'generated/zh-CN/sidebars/guides-byoc.sidebar.js'))
    const activeState = localizedRouting.readLocalizedActiveState(fx.workspace)

    validateGuidesSourceContract({
      snapshot: promoted,
      site: 'zh-CN',
      target: 'zilliz.saas',
      outputDir: path.join(fx.workspace, 'content/zh-CN/guides/tutorials'),
      sidebar: saasSidebar,
      activeState,
    })
    validateGuidesSourceContract({
      snapshot: promoted,
      site: 'zh-CN',
      target: 'zilliz.paas',
      outputDir: path.join(fx.workspace, 'content/zh-CN/byoc/tutorials'),
      sidebar: byocSidebar,
      activeState,
    })
    validateGuidesCoverage({
      outputDir: path.join(fx.workspace, 'content/zh-CN/guides/tutorials'),
      sidebar: saasSidebar,
    })
    validateGuidesCoverage({
      outputDir: path.join(fx.workspace, 'content/zh-CN/byoc/tutorials'),
      sidebar: byocSidebar,
    })

    // Source cache creation + validation with localized receipts
    const cacheManifestPath = path.join(fx.workspace, 'packages/docs-tooling/src/lark/meta/source-cache/guides-zh-CN-manifest.json')
    const createdManifest = createSourceCacheManifest({
      workspace: fx.workspace,
      site: 'zh-CN',
      sourceDir,
      snapshotPath: path.join(fx.workspace, localizedRouting.LOCALIZED_GUIDES_SNAPSHOT_PATH),
      manifestPath: cacheManifestPath,
      mediaManifestPath: path.join(fx.workspace, mediaManifestRel),
      rootToken: manualConfig.root,
    })
    assert.equal(Object.keys(createdManifest.localizedReceipts).length, 4)
    const validatedCache = validateSourceCache({
      site: 'zh-CN',
      sourceDir,
      snapshotPath: path.join(fx.workspace, localizedRouting.LOCALIZED_GUIDES_SNAPSHOT_PATH),
      manifestPath: cacheManifestPath,
      rootToken: manualConfig.root,
    })
    assert.equal(validatedCache.complete, true)

    // 7. Subsequent incremental run stays incremental using localizedReceiptsForPlanning
    const planningReceipts = localizedRouting.localizedReceiptsForPlanning({
      workspace: fx.workspace,
      sourceDirName: 'guides-zh-CN',
      snapshot: promoted,
    })
    assert.equal(planningReceipts.size, 4)
    const completeness = validateSourceCompleteness({
      manual: 'guides',
      buildEnv: 'uat',
      rootToken: manualConfig.root,
      sourceDir,
      snapshot: promoted,
      localizedReceiptsByPageUrl: planningReceipts,
    })
    assert.equal(completeness.complete, true)

    const nextRoutingCtx = localizedRouting.createLocalizedRoutingContext({
      site: 'zh-CN',
      records: fx.baseRecords,
      availablePages: ['multi-tenancy', 'delete-entities', 'slt-sort-index-type', 'scalar-index-overview'],
      active: activeState,
      previousSnapshot: promoted,
    })
    const nextPlan = planIncrementalFetch({
      manualName: 'guides',
      docSourceDir: sourceDir,
      records: fx.baseRecords,
      previousSnapshot: promoted,
      buildEnv: 'uat',
      sourceCompleteness: completeness,
      routingContext: nextRoutingCtx,
    })
    assert.equal(nextPlan.mode, 'incremental')
  } finally {
    process.chdir(previousCwd)
    Module._load = originalLoad
    delete require.cache[pluginPath]
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})

test('fail-closed site isolation: EN rejects localized-docs, zh-CN rejects revert without Page URL column, and pendingLocalizedSourceSnapshot rejects unauthenticated rows', async t => {
  const fx = createEndToEndZhFixture(t)

  // 1. Reverted active localized page without explicit Page URL column MUST throw OWNERSHIP_REVERTED
  const active = {
    schema_version: 1,
    locale: 'zh-CN',
    group: 'guides',
    pages: [
      {
        page: 'delete-entities',
        page_url: 'tutorials/development/insert-and-delete/delete-entities',
        feishu_token: 'J7kywlJIki4aG3kUSj8cErcynnf',
        feishu_aliases: ['J7kywlJIki4aG3kUSj8cErcynnf'],
        anchors: {},
        activated_in: '47602598130',
      },
    ],
  }
  const revertedRecords = structuredClone(fx.baseRecords)
  revertedRecords.find(r => r.record_id === 'rec-delete').fields.Docs.link = 'https://zilliverse.feishu.cn/wiki/J7kywlJIki4aG3kUSj8cErcynnf'
  assert.throws(
    () => localizedRouting.createLocalizedRoutingContext({
      site: 'zh-CN',
      records: revertedRecords,
      availablePages: ['multi-tenancy', 'delete-entities', 'slt-sort-index-type', 'scalar-index-overview'],
      active,
    }),
    { code: 'OWNERSHIP_REVERTED' },
  )

  // 2. pendingLocalizedSourceSnapshot rejects records not authenticated by routingContext
  const emptyCtx = localizedRouting.createLocalizedRoutingContext({
    site: 'zh-CN',
    records: [],
    availablePages: [],
  })
  assert.throws(
    () => localizedRouting.pendingLocalizedSourceSnapshot({
      records: [{
        record_id: 'rec-spoof',
        source_kind: 'localized-page',
        doc_token: null,
        source_file: null,
        source_hash: null,
        outgoing_tokens: [],
        localized_page: {
          locale: 'zh-CN',
          group: 'guides',
          page: 'delete-entities',
          page_url: 'tutorials/development/insert-and-delete/delete-entities',
          record: 'generated/zh-CN/manifests/localized-pages/guides/delete-entities.json',
        },
      }],
    }, emptyCtx),
    /Unauthenticated pending localized source/,
  )

  // 3. adaptFrontMatterSuffixForByoc rewrites only Cloud suffix in title/description frontmatter
  const sampleMdx = '---\ntitle: "删除 Entity | Cloud"\ndescription: "说明 | Cloud"\n---\n\n正文中的 | Cloud 不受影响。\n'
  const adapted = localizedBundle.adaptFrontMatterSuffixForByoc(sampleMdx)
  assert.match(adapted, /^title: "删除 Entity \| BYOC"$/m)
  assert.match(adapted, /^description: "说明 \| BYOC"$/m)
  assert.match(adapted, /正文中的 \| Cloud 不受影响/)
})
