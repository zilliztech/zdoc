'use strict'

const assert = require('node:assert/strict')
const crypto = require('node:crypto')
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
    'config/guides/zh-CN/Variables.json',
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
    // Each of these four same-ID translations has a historical dual publication.
    const expectedOutputs = [deleteSnap, mtSnap, sltSnap, scalarSnap].flatMap(record =>
      ['guides', 'byoc'].map(root => `content/zh-CN/${root}/${record.localized_page.page_url}.md`),
    )
    assert.deepEqual(finalized.outputPaths, expectedOutputs.sort())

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

    // 7. Subsequent zero-drift incremental run computes identical inputs_sha256 -> 0 changed_records, 0 affected_tables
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

    const nextScraper = { records: fx.baseRecords }
    const nextInit = await localizedRouting.initializeLocalizedScraper(nextScraper, {
      site: 'zh-CN',
      repositoryRoot: fx.workspace,
      baselineRoot: fx.workspace,
      masterCommit: fx.masterCommit,
      active: activeState,
      previousSnapshot: promoted,
    })
    assert.equal(nextInit.context.localizedInputsByPageUrl.size, 4)
    const promotedFeishu = promoted.records.find(r => r.doc_token === 'FeishuOrdinary01')
    const nextPlan = planIncrementalFetch({
      manualName: 'guides',
      docSourceDir: sourceDir,
      records: fx.baseRecords,
      previousSnapshot: promoted,
      currentNodeMetadataByToken: new Map([
        ['FeishuOrdinary01', promotedFeishu.node_metadata],
      ]),
      buildEnv: 'uat',
      sourceCompleteness: completeness,
      routingContext: nextScraper.routingContext,
    })
    assert.equal(nextPlan.mode, 'incremental')
    assert.equal(nextPlan.changed_records.length, 0)
    assert.equal(nextPlan.affected_tables.length, 0)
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

test('P0 security: loadBundle, emitPrebuilt, and restoreTableFallbacks reject path traversal, bad slugs, and symlinks', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'localized-bundle-sec-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const bundleRoot = path.join(root, 'bundle')
  const payloadFile = 'fallback/abc/output.md'
  const payloadBytes = Buffer.from('---\ntitle: "Safe | Cloud"\n---\n# Safe\n', 'utf8')
  const payloadHash = crypto.createHash('sha256').update(payloadBytes).digest('hex')
  fs.mkdirSync(path.join(bundleRoot, 'fallback/abc'), { recursive: true })
  fs.writeFileSync(path.join(bundleRoot, payloadFile), payloadBytes)

  const makeBundleJson = fallbackOutputPath => ({
    schema_version: 1,
    locale: 'zh-CN',
    group: 'guides',
    master_commit: 'a'.repeat(40),
    dev_commit: 'b'.repeat(40),
    run_id: '1',
    cache_eligible: false,
    baseline_active: null,
    effective_active: { schema_version: 1, locale: 'zh-CN', group: 'guides', pages: [] },
    outcomes: [
      {
        status: 'fallback',
        page: 'delete-entities',
        page_url: 'tutorials/development/delete-entities',
        record_id: 'rec-1',
        code: 'LOCALIZED_BUILD_FAILED',
        message: 'boom',
        baseline: {
          output: { path: fallbackOutputPath, file: payloadFile, sha256: payloadHash },
          receipt: null,
          active: null,
        },
      },
    ],
    errors: [],
  })

  // 1. loadBundle rejects path traversal in fallback output even when receipt is null
  fs.writeFileSync(path.join(bundleRoot, 'bundle.json'), JSON.stringify(makeBundleJson('content/zh-CN/guides/../../../evil.md')))
  assert.throws(() => localizedBundle.loadBundle(bundleRoot), /Unsafe localized fallback output path/)

  // 2. loadBundle rejects outside-boundary path in fallback output when receipt is null
  fs.writeFileSync(path.join(bundleRoot, 'bundle.json'), JSON.stringify(makeBundleJson('content/en/guides/tutorials/evil.md')))
  assert.throws(() => localizedBundle.loadBundle(bundleRoot), /Unsafe localized fallback output path/)

  // 3. Valid fallback bundle loads cleanly
  fs.writeFileSync(path.join(bundleRoot, 'bundle.json'), JSON.stringify(makeBundleJson('content/zh-CN/guides/tutorials/development/delete-entities.md')))
  const loaded = localizedBundle.loadBundle(bundleRoot)

  // 4. restoreTableFallbacks rejects symlink ancestor inside workspace
  const workspace = path.join(root, 'ws')
  const outside = path.join(root, 'outside')
  fs.mkdirSync(outside, { recursive: true })
  fs.mkdirSync(path.join(workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials'), { recursive: true })
  fs.symlinkSync(outside, path.join(workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/development'))
  assert.throws(
    () => localizedBundle.restoreTableFallbacks(loaded, workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/development'),
    /ancestor must be a non-symlink directory/,
  )

  // 5. emitPrebuilt returns true WITHOUT writing on fallback (single placement authority)
  const cleanWs = path.join(root, 'clean-ws')
  const outDir = path.join(cleanWs, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/development')
  fs.mkdirSync(outDir, { recursive: true })
  const fallbackWriter = {
    localizedBundle: loaded,
    localizedWorkspace: cleanWs,
    targets: 'zilliz.saas',
    __fetch_base_source_meta: () => ({
      source_kind: 'localized-page',
      localized_page: { page: 'delete-entities', page_url: 'tutorials/development/delete-entities' },
    }),
  }
  assert.equal(
    localizedBundle.emitPrebuilt(fallbackWriter, { path: outDir, page_title: '删除', page_slug: 'delete-entities', page_token: null }),
    true,
  )
  assert.equal(fs.existsSync(path.join(outDir, 'delete-entities.md')), false)

  // 6. emitPrebuilt rejects path traversal / bad characters in request.page_slug and symlink targets
  const successHandoff = {
    bundle: {
      outcomes: [{
        status: 'success',
        page: 'delete-entities',
        page_url: 'tutorials/development/delete-entities',
        output: { path: 'content/zh-CN/guides/tutorials/development/delete-entities.md', file: payloadFile, sha256: payloadHash },
      }],
    },
    files: new Map([[payloadFile, payloadBytes]]),
  }
  const successWriter = { ...fallbackWriter, localizedBundle: successHandoff }
  for (const badSlug of ['../escape', 'nested/slug', 'back\\slash', 'bad\x00slug', '..']) {
    assert.throws(
      () => localizedBundle.emitPrebuilt(successWriter, { path: outDir, page_title: '删除', page_slug: badSlug, page_token: null }),
      /Unsafe localized page_slug/,
    )
  }
  const symlinkDest = path.join(outDir, 'delete-entities.md')
  fs.symlinkSync(path.join(outside, 'target.md'), symlinkDest)
  assert.throws(
    () => localizedBundle.emitPrebuilt(successWriter, { path: outDir, page_title: '删除', page_slug: 'delete-entities', page_token: null }),
    /must not be a symlink/,
  )

  // 7. P3: adaptFrontMatterSuffixForByoc preserves escaped quotes inside title/description
  const escapedAdapted = localizedBundle.adaptFrontMatterSuffixForByoc(
    '---\ntitle: "使用 \\"Milvus\\" 标量索引 | Cloud"\ndescription: "说明 \\"引号\\" | Cloud"\n---\n正文\n',
  )
  assert.match(escapedAdapted, /title: "使用 \\"Milvus\\" 标量索引 \| BYOC"/)
  assert.match(escapedAdapted, /description: "说明 \\"引号\\" \| BYOC"/)
})

test('P1 #3 & #6: pre-activation first-cutover fallback with empty output_paths reconciles manifest, readiness, contract, and blocks cache save', async t => {
  const fx = createEndToEndZhFixture(t)
  const { validateGuidesRenderReadiness } = require('../../../../scripts/docs-workflow/guides-render-readiness')
  const { createGenerationPayload } = require('../../../../scripts/docs-workflow/guides-source-cache-generation')

  // Break delete-entities in master with forbidden shell import so first-cutover compilation fails while multi-tenancy succeeds
  fs.writeFileSync(
    path.join(fx.workspace, 'localized-docs/zh-CN/guides/pages/delete-entities/source.md'),
    'import UI from "@site/src/components/UI"\n\n# 删除实体\n',
  )
  git(fx.workspace, 'add', '.')
  git(fx.workspace, 'commit', '-m', 'break delete-entities for pre-activation fallback')
  const brokenMasterSha = git(fx.workspace, 'rev-parse', 'HEAD')

  // Simulate real origin/dev: previousSnapshot has output_paths: [], NO active.json exists,
  // and baseline has content/zh-CN/guides/tutorials/development/insert-and-delete/delete-entities.md
  const baselineDeleteRel = 'content/zh-CN/guides/tutorials/development/insert-and-delete/delete-entities.md'
  const baselineDeleteMdx = '---\ntitle: "删除实体 | Cloud"\nslug: /delete-entities\ntoken: J7kywlJIki4aG3kUSj8cErcynnf\n---\n# 旧飞书删除实体\n'
  fs.mkdirSync(path.join(fx.baseline, path.dirname(baselineDeleteRel)), { recursive: true })
  fs.writeFileSync(path.join(fx.baseline, baselineDeleteRel), baselineDeleteMdx)
  git(fx.baseline, 'add', '.')
  git(fx.baseline, 'commit', '-m', 'add baseline feishu delete-entities output')
  const baselineSha = git(fx.baseline, 'rev-parse', 'HEAD')

  const prevSnap = JSON.parse(fs.readFileSync(path.join(fx.baseline, localizedRouting.LOCALIZED_GUIDES_SNAPSHOT_PATH), 'utf8'))
  for (const row of prevSnap.records) row.output_paths = []
  assert.equal(fs.existsSync(path.join(fx.baseline, localizedWorkflow.LOCALIZED_ACTIVE_PATH)), false)

  const candidate = {
    schema_version: 3,
    manual: 'guides',
    build_env: 'uat',
    source_dir: 'packages/docs-tooling/src/lark/meta/sources/guides-zh-CN',
    base_app_token: 'I6YUb1M0JajHrqsJGcLcZNh7neP',
    generated_at: '2026-04-20T00:00:00.000Z',
    records: [
      {
        record_id: 'rec-mt',
        placement_type: 'canonical',
        source_kind: 'localized-page',
        doc_token: null,
        source_file: null,
        source_hash: null,
        outgoing_tokens: [],
        slug: 'multi-tenancy',
        title: '多租户',
        publish_targets: ['zilliz.paas', 'zilliz.saas'],
        localized_page: {
          locale: 'zh-CN',
          group: 'guides',
          page: 'multi-tenancy',
          page_url: 'tutorials/product-architecture/best-practices/multi-tenancy',
          record: 'generated/zh-CN/manifests/localized-pages/guides/multi-tenancy.json',
        },
      },
      {
        record_id: 'rec-delete',
        placement_type: 'canonical',
        source_kind: 'localized-page',
        doc_token: null,
        source_file: null,
        source_hash: null,
        outgoing_tokens: [],
        slug: 'delete-entities',
        title: '删除实体',
        publish_targets: ['zilliz.paas', 'zilliz.saas'],
        localized_page: {
          locale: 'zh-CN',
          group: 'guides',
          page: 'delete-entities',
          page_url: 'tutorials/development/insert-and-delete/delete-entities',
          record: 'generated/zh-CN/manifests/localized-pages/guides/delete-entities.json',
        },
      },
    ],
    navigation_records: fx.baseRecords
      .filter(r => ['sec-bp', 'rec-mt', 'sec-insert', 'rec-delete'].includes(r.record_id))
      .map((r, idx) => ({
        record_id: r.record_id,
        table_id: r.base_table_id,
        table_name: r.base_table_name,
        order: idx,
        placement_type: r.fields['Placement Type'],
        title: r.fields.Labels || r.fields.Docs?.text || r.fields.Slug,
        labels: r.fields.Labels || r.fields.Docs?.text || r.fields.Slug,
        slug: r.fields.Slug,
        progress: r.fields.Progress || '',
        targets: r.fields.Targets || [],
        parent_record_ids: (r.fields.Parent || []).flatMap(p => p.record_ids || [p.record_id]).filter(Boolean),
        doc_link: r.fields.Docs?.link || '',
        doc_token: null,
      })),
    table_digests: {
      'tbl-arch': 'a'.repeat(64),
      'tbl-dev': 'b'.repeat(64),
    },
  }

  const bundleOut = path.join(fx.workspace, localizedBundle.ROOT)
  const subsetRecords = fx.baseRecords.filter(r => ['sec-bp', 'rec-mt', 'sec-insert', 'rec-delete'].includes(r.record_id))
  const bundle = await localizedWorkflow.generateLocalizedSources({
    records: subsetRecords,
    repositoryRoot: fx.workspace,
    baselineRoot: fx.baseline,
    masterCommit: brokenMasterSha,
    devCommit: baselineSha,
    candidate,
    previousSnapshot: prevSnap,
    out: bundleOut,
    runId: '47602598999',
  })

  assert.equal(bundle.cache_eligible, false)
  const delOutcome = bundle.outcomes.find(o => o.page === 'delete-entities')
  assert.equal(delOutcome.status, 'fallback')
  assert.equal(delOutcome.baseline.receipt, null)
  assert.equal(delOutcome.baseline.active, null)
  assert.equal(delOutcome.baseline.output.path, baselineDeleteRel)
  assert.equal(delOutcome.baseline.previous_record.doc_token, 'J7kywlJIki4aG3kUSj8cErcynnf')

  // Seed root source JSON so render readiness passes using authenticatedFallbackIds
  const sourceDir = path.join(fx.workspace, 'packages/docs-tooling/src/lark/meta/sources/guides-zh-CN')
  fs.mkdirSync(sourceDir, { recursive: true })
  fs.writeFileSync(path.join(sourceDir, 'XyeFwdx6kiK9A6kq3yIcLNdEnDd.json'), JSON.stringify({ node_token: 'XyeFwdx6kiK9A6kq3yIcLNdEnDd', children: [{ node_token: 'base:tbl-dev' }] }))
  const candPath = path.join(fx.workspace, 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json')
  fs.mkdirSync(path.dirname(candPath), { recursive: true })
  fs.writeFileSync(candPath, JSON.stringify(candidate, null, 2))

  const readiness = validateGuidesRenderReadiness({
    workspace: fx.workspace,
    site: 'zh-CN',
    snapshotPath: candPath,
  })
  assert.equal(readiness.complete, true)

  // Pre-publish stage helper stages fallback into tmp/docs-tooling/zh-CN/guides
  const staged = localizedWorkflow.stageLocalizedFallbacksForAssembly({
    workspace: fx.workspace,
    bundleRoot: bundleOut,
    masterSha: brokenMasterSha,
    devBaselineSha: baselineSha,
  })
  assert.equal(staged.staged.includes(`tmp/docs-tooling/zh-CN/guides/${baselineDeleteRel}`), true)

  // Seed an existing guides-source-publication.json and verify finalize reconciles it cleanly
  const pubManifestPath = path.join(fx.workspace, 'generated/zh-CN/manifests/guides-source-publication.json')
  fs.mkdirSync(path.dirname(pubManifestPath), { recursive: true })
  fs.writeFileSync(pubManifestPath, JSON.stringify({
    schemaVersion: 1,
    site: 'zh-CN',
    group: 'guides',
    files: [],
    records: [],
  }, null, 2))

  const finalized = localizedWorkflow.finalizeLocalizedPublication({
    workspace: fx.workspace,
    bundleRoot: bundleOut,
    candidate,
    masterSha: brokenMasterSha,
    devBaselineSha: baselineSha,
  })
  assert.equal(finalized.cacheEligible, false)
  assert.equal(finalized.authority.fallbacks.length, 1)

  // guides-source-publication.json was reconciled with both multi-tenancy and fallback delete-entities
  const reconciledManifest = JSON.parse(fs.readFileSync(pubManifestPath, 'utf8'))
  assert.equal(reconciledManifest.files.includes(baselineDeleteRel), true)
  assert.equal(reconciledManifest.files.includes('content/zh-CN/guides/tutorials/product-architecture/best-practices/multi-tenancy.md'), true)
  const delRec = reconciledManifest.records.find(r => r.path === baselineDeleteRel)
  assert.equal(delRec.sha256, crypto.createHash('sha256').update(baselineDeleteMdx).digest('hex'))

  // Effective snapshot restored the Feishu projection for pre-activation fallback delete-entities
  const effDelRecord = finalized.effectiveSnapshot.records.find(r => r.record_id === 'rec-delete')
  assert.equal(effDelRecord.source_kind, undefined)
  assert.equal(effDelRecord.doc_token, 'J7kywlJIki4aG3kUSj8cErcynnf')
  const effDelNav = finalized.effectiveSnapshot.navigation_records.find(r => r.record_id === 'rec-delete')
  assert.equal(effDelNav.doc_token, 'J7kywlJIki4aG3kUSj8cErcynnf')

  // validateGuidesSourceContract passes against restored Feishu frontmatter token
  const activeAfter = localizedRouting.readLocalizedActiveState(fx.workspace)
  const sidebar = [
    {
      type: 'category',
      label: '最佳实践',
      key: 'category:tutorials/product-architecture/best-practices',
      items: [
        { type: 'doc', id: 'tutorials/product-architecture/best-practices/multi-tenancy', key: 'doc:tutorials/product-architecture/best-practices/multi-tenancy' },
      ],
    },
    {
      type: 'category',
      label: '插入与删除',
      key: 'category:tutorials/development/insert-and-delete',
      items: [
        { type: 'doc', id: 'tutorials/development/insert-and-delete/delete-entities', key: 'doc:tutorials/development/insert-and-delete/delete-entities' },
      ],
    },
  ]
  const contractResult = validateGuidesSourceContract({
    snapshot: finalized.effectiveSnapshot,
    site: 'zh-CN',
    target: 'zilliz.saas',
    outputDir: path.join(fx.workspace, 'content/zh-CN/guides/tutorials'),
    sidebar,
    activeState: activeAfter,
  })
  assert.equal(contractResult.errors.length, 0)

  // Round-2 P1: validateGuidesSourceSite succeeds on zh-CN pre-activation fallback even when the
  // fallback's old Feishu .json is absent from sourceDir (fallbackIds filters sourceFilesForSnapshot too!)
  const { validateGuidesSourceSite } = require('../../../../scripts/validate-guides-source-contract')
  assert.equal(fs.existsSync(path.join(sourceDir, effDelRecord.source_file)), false)
  const mediaManifestPath = path.join(fx.workspace, 'packages/docs-tooling/src/lark/meta/media-cache/guides-zh-CN.json')
  fs.mkdirSync(path.dirname(mediaManifestPath), { recursive: true })
  fs.writeFileSync(mediaManifestPath, JSON.stringify({ schemaVersion: 1, entries: [] }, null, 2))
  // Seed BYOC outputs for the site check
  const byocMt = 'content/zh-CN/byoc/tutorials/product-architecture/best-practices/multi-tenancy.md'
  const byocDel = 'content/zh-CN/byoc/tutorials/development/insert-and-delete/delete-entities.md'
  fs.mkdirSync(path.join(fx.workspace, path.dirname(byocMt)), { recursive: true })
  fs.mkdirSync(path.join(fx.workspace, path.dirname(byocDel)), { recursive: true })
  fs.writeFileSync(
    path.join(fx.workspace, byocMt),
    localizedBundle.adaptFrontMatterSuffixForByoc(
      fs.readFileSync(path.join(fx.workspace, 'content/zh-CN/guides/tutorials/product-architecture/best-practices/multi-tenancy.md'), 'utf8'),
    ),
  )
  fs.writeFileSync(path.join(fx.workspace, byocDel), localizedBundle.adaptFrontMatterSuffixForByoc(baselineDeleteMdx))
  const prevCwd = process.cwd()
  process.chdir(fx.workspace)
  try {
    const siteResults = validateGuidesSourceSite({
      site: 'zh-CN',
      config: {
        site: 'zh-CN',
        rootToken: 'XyeFwdx6kiK9A6kq3yIcLNdEnDd',
        sourceDir: 'packages/docs-tooling/src/lark/meta/sources/guides-zh-CN',
        snapshotPath: localizedWorkflow.LOCALIZED_EFFECTIVE_SNAPSHOT,
        mediaManifestPath: 'packages/docs-tooling/src/lark/meta/media-cache/guides-zh-CN.json',
        targets: [
          { target: 'zilliz.saas', outputDir: 'content/zh-CN/guides/tutorials', sidebarPath: 'saas' },
          { target: 'zilliz.paas', outputDir: 'content/zh-CN/byoc/tutorials', sidebarPath: 'byoc' },
        ],
      },
      loadSidebar: () => sidebar,
    })
    assert.equal(siteResults.length, 2)
    assert.equal(siteResults.every(item => item.errors.length === 0), true)
  } finally {
    process.chdir(prevCwd)
  }

  // P2: guides-source-cache-generation rejects saving cache when zh-CN _publication.json cache_eligible === false
  assert.throws(
    () => createGenerationPayload({
      site: 'zh-CN',
      workspace: fx.workspace,
      snapshotPath: candPath,
      rootToken: 'XyeFwdx6kiK9A6kq3yIcLNdEnDd',
      outputDir: path.join(fx.root, 'cache-out'),
    }),
    /Partial localized publication cannot save a cache generation/,
  )
})

test('P1 #4: canonicalLinkAuditor resolves derived localized page_url with routingContext and flags conflicts', t => {
  const fx = createEndToEndZhFixture(t)
  const { auditCanonicalLinks } = require('./canonicalLinkAuditor')
  const active = {
    schema_version: 1,
    locale: 'zh-CN',
    group: 'guides',
    pages: [{
      page: 'delete-entities',
      page_url: 'tutorials/development/insert-and-delete/delete-entities',
      feishu_token: 'J7kywlJIki4aG3kUSj8cErcynnf',
      feishu_aliases: ['J7kywlJIki4aG3kUSj8cErcynnf'],
      anchors: {},
      activated_in: '1',
    }],
  }
  const sourceDir = path.join(fx.root, 'audit-sources')
  fs.mkdirSync(sourceDir, { recursive: true })
  fs.writeFileSync(path.join(sourceDir, 'FeishuOrdinary01.json'), JSON.stringify({
    node_token: 'FeishuOrdinary01',
    slug: 'manage-partitions',
    title: '管理分区',
    base_record_id: 'rec-feishu',
    base_placement_type: 'canonical',
    blocks: { items: [{ block_id: 'p1', block_type: 1, children: [] }] },
  }))

  // Build a routingContext for the healthy records (with derived pageUrlByRecordId), then
  // test canonicalLinkAuditor directly when a conflicting Feishu canonical shares the same token
  const ctx = localizedRouting.createLocalizedRoutingContext({
    site: 'zh-CN',
    records: fx.baseRecords,
    availablePages: ['multi-tenancy', 'delete-entities', 'slt-sort-index-type', 'scalar-index-overview'],
    active,
  })
  const healthyAudit = auditCanonicalLinks({ records: fx.baseRecords, docSourceDir: sourceDir, routingContext: ctx })
  assert.equal(healthyAudit.summary.broken_references, 0)

  // If an ordinary Feishu canonical source (without explicit Page URL) aliases the same token as
  // an active localized page, canonicalLinkAuditor compares derived page_url via routingContext and fails closed.
  fs.writeFileSync(path.join(sourceDir, 'FeishuOrdinary01.json'), JSON.stringify({
    node_token: 'FeishuOrdinary01',
    origin_node_token: 'J7kywlJIki4aG3kUSj8cErcynnf',
    slug: 'manage-partitions',
    title: '管理分区',
    base_record_id: 'rec-feishu',
    base_placement_type: 'canonical',
    blocks: { items: [{ block_id: 'p1', block_type: 1, children: [] }] },
  }))
  assert.throws(
    () => auditCanonicalLinks({ records: fx.baseRecords, docSourceDir: sourceDir, routingContext: ctx }),
    /Conflicting canonical alias: J7kywlJIki4aG3kUSj8cErcynnf/,
  )
})

test('Round-2 P2: initializeLocalizedScraper and guides-localized-sources CLI compute identical inputs_sha256 with explicit Sidebar Order and optional fields', async t => {
  const fx = createEndToEndZhFixture(t)
  const { createSourceSnapshot } = require('./sourceSnapshot')

  const records = structuredClone(fx.baseRecords).filter(r => ['sec-bp', 'rec-mt'].includes(r.record_id))
  const mt = records.find(r => r.record_id === 'rec-mt')
  mt.base_record_index = 1
  mt.fields['Sidebar Order'] = 5
  mt.fields.Beta = 'PRIVATE'
  mt.fields.Title = '仅飞书自定义标题'
  mt.fields.Description = '仅飞书自定义描述'

  const initScraper = { records }
  const init1 = await localizedRouting.initializeLocalizedScraper(initScraper, {
    site: 'zh-CN',
    repositoryRoot: fx.workspace,
    baselineRoot: fx.baseline,
    masterCommit: fx.masterCommit,
  })
  const pageUrl = 'tutorials/product-architecture/best-practices/multi-tenancy'
  const initIdentity = init1.context.localizedInputsByPageUrl.get(pageUrl)
  assert.ok(initIdentity?.inputs_sha256)

  // Write candidate snapshot using the exact same sourceSnapshot pipeline as Fetch
  const sourceDir = path.join(fx.workspace, 'packages/docs-tooling/src/lark/meta/sources/guides-zh-CN')
  fs.mkdirSync(sourceDir, { recursive: true })
  fs.writeFileSync(path.join(sourceDir, 'XyeFwdx6kiK9A6kq3yIcLNdEnDd.json'), JSON.stringify({ node_token: 'XyeFwdx6kiK9A6kq3yIcLNdEnDd', children: [{ node_token: 'base:tbl-arch' }] }))
  const candidate = createSourceSnapshot({
    manualName: 'guides',
    buildEnv: 'uat',
    docSourceDir: sourceDir,
    baseAppToken: 'I6YUb1M0JajHrqsJGcLcZNh7neP',
    records,
    routingContext: initScraper.routingContext,
  })
  const candRel = 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json'
  fs.mkdirSync(path.join(fx.workspace, path.dirname(candRel)), { recursive: true })
  fs.writeFileSync(path.join(fx.workspace, candRel), JSON.stringify(candidate, null, 2))

  // Run guides-localized-sources.js CLI main(['--operation', 'generate', ...]) which reconstructs from candidate.navigation_records
  const bundleOut = path.join(fx.workspace, localizedBundle.ROOT)
  await localizedWorkflow.main([
    '--operation', 'generate',
    '--workspace', fx.workspace,
    '--baseline', fx.baseline,
    '--master-sha', fx.masterCommit,
    '--dev-baseline-sha', fx.devCommit,
    '--snapshot', candRel,
    '--previous-snapshot', localizedRouting.LOCALIZED_GUIDES_SNAPSHOT_PATH,
    '--out', bundleOut,
    '--run-id', '777',
  ])

  const refreshedCandidate = JSON.parse(fs.readFileSync(path.join(fx.workspace, candRel), 'utf8'))
  const generatedIdentity = refreshedCandidate.records.find(r => r.record_id === 'rec-mt')?.localized_page
  assert.equal(generatedIdentity.inputs_sha256, initIdentity.inputs_sha256)

  // Verify next-run incremental planner sees zero drift (0 changed_records, 0 affected_tables)
  localizedWorkflow.finalizeLocalizedPublication({
    workspace: fx.workspace,
    bundleRoot: bundleOut,
    candidate: refreshedCandidate,
    masterSha: fx.masterCommit,
    devBaselineSha: fx.devCommit,
  })
  const activeState = localizedRouting.readLocalizedActiveState(fx.workspace)
  const receipts = localizedRouting.localizedReceiptsForPlanning({
    workspace: fx.workspace,
    sourceDirName: 'guides-zh-CN',
    snapshot: refreshedCandidate,
  })
  const completeness = validateSourceCompleteness({
    manual: 'guides',
    buildEnv: 'uat',
    rootToken: 'XyeFwdx6kiK9A6kq3yIcLNdEnDd',
    sourceDir,
    snapshot: refreshedCandidate,
    localizedReceiptsByPageUrl: receipts,
  })
  assert.equal(completeness.complete, true)

  const nextScraper = { records }
  await localizedRouting.initializeLocalizedScraper(nextScraper, {
    site: 'zh-CN',
    repositoryRoot: fx.workspace,
    baselineRoot: fx.workspace,
    masterCommit: fx.masterCommit,
    active: activeState,
    previousSnapshot: refreshedCandidate,
  })
  const nextPlan = planIncrementalFetch({
    manualName: 'guides',
    docSourceDir: sourceDir,
    records,
    previousSnapshot: refreshedCandidate,
    buildEnv: 'uat',
    sourceCompleteness: completeness,
    routingContext: nextScraper.routingContext,
  })
  assert.equal(nextPlan.mode, 'incremental')
  assert.equal(nextPlan.changed_records.length, 0)
  assert.equal(nextPlan.affected_tables.length, 0)
})

test('localizedPageBundle emits clean SaaS and BYOC prebuilt outputs from multi-output publish bundles without suffix rewrite', () => {
  const workspace = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'localized-multi-emit-'))
  try {
    const bundleRoot = path.join(workspace, localizedBundle.ROOT)
    fs.mkdirSync(path.join(bundleRoot, 'pages/multi-page'), { recursive: true })
    const saasMdx = '---\ntitle: "多手册测试 | Cloud"\nslug: /multi-page\n---\n\n# 多手册测试\n\nSaaS 正文。\n'
    const byocMdx = '---\ntitle: "多手册测试 | BYOC"\nslug: /multi-page\n---\n\n# 多手册测试\n\nBYOC 正文。\n'
    const saasBytes = Buffer.from(saasMdx, 'utf8')
    const byocBytes = Buffer.from(byocMdx, 'utf8')
    const sha = buf => require('node:crypto').createHash('sha256').update(buf).digest('hex')
    const saasSha = sha(saasBytes)
    const byocSha = sha(byocBytes)
    const srcSha = '1'.repeat(64)
    const receiptObj = {
      schema_version: 1,
      locale: 'zh-CN',
      group: 'guides',
      page: 'multi-page',
      page_url: 'tutorials/billing/multi-page',
      inputs: {
        master_commit: 'a'.repeat(40),
        dev_commit: 'b'.repeat(40),
        source_files: [
          { path: 'localized-docs/zh-CN/guides/pages/multi-page/source.md', sha256: srcSha },
          { path: 'localized-docs/zh-CN/guides/pages/multi-page/page.yaml', sha256: srcSha },
          { path: 'config/guides/zh-CN/Variables.json', sha256: srcSha },
        ],
        md2md_version: '1.0.0',
        navigation_digest: srcSha,
        image_base_url: 'https://zdoc-images.zilliz.com.cn',
        images: [],
      },
      output: { path: 'content/zh-CN/guides/tutorials/billing/multi-page.md', sha256: saasSha },
      outputs: [
        { manual: 'guides', path: 'content/zh-CN/guides/tutorials/billing/multi-page.md', sha256: saasSha },
        { manual: 'guides-byoc', path: 'content/zh-CN/byoc/tutorials/billing/multi-page.md', sha256: byocSha },
      ],
      channel: null,
      fetch_run_id: 'run-multi-emit',
    }
    const receiptBytes = Buffer.from(JSON.stringify(receiptObj, null, 2), 'utf8')
    const receiptSha = sha(receiptBytes)
    fs.writeFileSync(path.join(bundleRoot, 'pages/multi-page/guides.md'), saasBytes)
    fs.writeFileSync(path.join(bundleRoot, 'pages/multi-page/guides-byoc.md'), byocBytes)
    fs.writeFileSync(path.join(bundleRoot, 'pages/multi-page/receipt.json'), receiptBytes)
    const bundle = {
      schema_version: 1,
      locale: 'zh-CN',
      group: 'guides',
      master_commit: 'a'.repeat(40),
      dev_commit: 'b'.repeat(40),
      run_id: 'run-multi-emit',
      cache_eligible: true,
      baseline_active: null,
      effective_active: {
        schema_version: 1,
        locale: 'zh-CN',
        group: 'guides',
        pages: [
          {
            page: 'multi-page',
            page_url: 'tutorials/billing/multi-page',
            feishu_token: null,
            anchors: {},
            activated_in: 'run-multi-emit',
          },
        ],
      },
      outcomes: [
        {
          status: 'success',
          page: 'multi-page',
          page_url: 'tutorials/billing/multi-page',
          output: {
            path: 'content/zh-CN/guides/tutorials/billing/multi-page.md',
            file: 'pages/multi-page/guides.md',
            sha256: saasSha,
          },
          outputs: [
            {
              manual: 'guides',
              path: 'content/zh-CN/guides/tutorials/billing/multi-page.md',
              file: 'pages/multi-page/guides.md',
              sha256: saasSha,
            },
            {
              manual: 'guides-byoc',
              path: 'content/zh-CN/byoc/tutorials/billing/multi-page.md',
              file: 'pages/multi-page/guides-byoc.md',
              sha256: byocSha,
            },
          ],
          receipt: {
            path: 'generated/zh-CN/manifests/localized-pages/guides/multi-page.json',
            file: 'pages/multi-page/receipt.json',
            sha256: receiptSha,
          },
        },
      ],
      errors: [],
    }
    fs.writeFileSync(path.join(bundleRoot, 'bundle.json'), JSON.stringify(bundle, null, 2))

    const handoff = localizedBundle.loadBundle(bundleRoot)
    const saasOutDir = path.join(workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/billing')
    const byocOutDir = path.join(workspace, 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials/billing')
    fs.mkdirSync(saasOutDir, { recursive: true })
    fs.mkdirSync(byocOutDir, { recursive: true })

    const makeWriter = targets => ({
      localizedBundle: handoff,
      localizedWorkspace: workspace,
      targets,
      __fetch_base_source_meta: () => ({
        source_kind: 'localized-page',
        localized_page: { page: 'multi-page', page_url: 'tutorials/billing/multi-page' },
      }),
    })

    assert.equal(
      localizedBundle.emitPrebuilt(makeWriter('zilliz.saas'), {
        path: saasOutDir,
        page_title: '多手册测试',
        page_slug: 'multi-page',
        page_token: 'tok',
      }),
      true,
    )
    assert.equal(
      localizedBundle.emitPrebuilt(makeWriter('zilliz.paas'), {
        path: byocOutDir,
        page_title: '多手册测试',
        page_slug: 'multi-page',
        page_token: 'tok',
      }),
      true,
    )
    assert.equal(fs.readFileSync(path.join(saasOutDir, 'multi-page.md'), 'utf8'), saasMdx)
    assert.equal(fs.readFileSync(path.join(byocOutDir, 'multi-page.md'), 'utf8'), byocMdx)
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true })
  }
})

test('emitPrebuilt and larkDocWriter skip unsubscribed manuals and resolve __localized_doc_id for publish pages', async () => {
  const workspace = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'zh-publish-writer-')))
  try {
    const bundleRoot = path.join(workspace, 'bundle')
    fs.mkdirSync(path.join(bundleRoot, 'pages/byoc-only'), { recursive: true })
    const byocMdx = '---\ntoken: zh-byoc-only\n---\n\n# BYOC Only\n'
    const byocSha = crypto.createHash('sha256').update(byocMdx).digest('hex')
    const receiptObj = {
      schema_version: 1,
      locale: 'zh-CN',
      group: 'guides',
      page: 'byoc-only',
      page_url: 'tutorials/billing/byoc-only',
      inputs: {
        master_commit: 'a'.repeat(40),
        dev_commit: 'b'.repeat(40),
        source_files: [
          { path: 'config/guides/zh-CN/Variables.json', sha256: 'c'.repeat(64) },
          { path: 'localized-docs/zh-CN/guides/pages/byoc-only/page.yaml', sha256: 'c'.repeat(64) },
          { path: 'localized-docs/zh-CN/guides/pages/byoc-only/source.md', sha256: 'c'.repeat(64) },
        ],
        md2md_version: '1.0.0',
        navigation_digest: 'd'.repeat(64),
        image_base_url: 'https://zdoc-images.zilliz.com.cn',
        images: [],
      },
      output: { path: 'content/zh-CN/byoc/custom/byoc-only.md', sha256: byocSha },
      outputs: [{ manual: 'guides-byoc', path: 'content/zh-CN/byoc/custom/byoc-only.md', sha256: byocSha }],
      channel: null,
      fetch_run_id: '101',
    }
    const receiptText = `${JSON.stringify(receiptObj, null, 2)}\n`
    const receiptSha = crypto.createHash('sha256').update(receiptText).digest('hex')
    fs.writeFileSync(path.join(bundleRoot, 'pages/byoc-only/guides-byoc.md'), byocMdx)
    fs.writeFileSync(path.join(bundleRoot, 'pages/byoc-only/receipt-draft.json'), receiptText)
    fs.writeFileSync(
      path.join(bundleRoot, 'bundle.json'),
      JSON.stringify({
        schema_version: 1,
        locale: 'zh-CN',
        group: 'guides',
        master_commit: 'a'.repeat(40),
        dev_commit: 'b'.repeat(40),
        run_id: '101',
        cache_eligible: true,
        baseline_active: { schema_version: 1, locale: 'zh-CN', group: 'guides', pages: [] },
        effective_active: { schema_version: 1, locale: 'zh-CN', group: 'guides', pages: [] },
        outcomes: [
          {
            status: 'success',
            page: 'byoc-only',
            page_url: 'tutorials/billing/byoc-only',
            record_id: 'rec-byoc-only',
            identity: {
              locale: 'zh-CN',
              group: 'guides',
              page: 'byoc-only',
              page_url: 'tutorials/billing/byoc-only',
              inputs_sha256: 'f'.repeat(64),
              record: 'generated/zh-CN/manifests/localized-pages/guides/byoc-only.json',
              publish: [{ manual: 'guides-byoc', path: 'custom/byoc-only' }],
            },
            output: {
              manual: 'guides-byoc',
              path: 'content/zh-CN/byoc/custom/byoc-only.md',
              file: 'pages/byoc-only/guides-byoc.md',
              sha256: byocSha,
            },
            outputs: [
              {
                manual: 'guides-byoc',
                path: 'content/zh-CN/byoc/custom/byoc-only.md',
                file: 'pages/byoc-only/guides-byoc.md',
                sha256: byocSha,
              },
            ],
            receipt: {
              path: 'generated/zh-CN/manifests/localized-pages/guides/byoc-only.json',
              file: 'pages/byoc-only/receipt-draft.json',
              sha256: receiptSha,
            },
          },
        ],
        errors: [],
      }),
    )

    const handoff = localizedBundle.loadBundle(bundleRoot)
    const saasDir = path.join(workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/billing')
    const byocNavDir = path.join(workspace, 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials/billing')
    fs.mkdirSync(saasDir, { recursive: true })
    fs.mkdirSync(byocNavDir, { recursive: true })

    const baseSource = {
      source_kind: 'localized-page',
      title: 'BYOC Only',
      base_record_id: 'rec-byoc-only',
      base_status: 'Draft',
      base_targets: ['zilliz.saas'],
      localized_page: {
        page: 'byoc-only',
        page_url: 'tutorials/billing/byoc-only',
        publish: [{ manual: 'guides-byoc', path: 'custom/byoc-only' }],
      },
    }
    const LarkDocWriter = require('./larkDocWriter')
    const docSourceDir = path.join(workspace, 'sources')
    fs.mkdirSync(docSourceDir, { recursive: true })
    const makeWriter = targets => Object.assign(Object.create(LarkDocWriter.prototype), {
      localizedBundle: handoff,
      localizedWorkspace: workspace,
      docSourceDir,
      targets,
      __fetch_base_source_meta: () => baseSource,
      __base_source_is_publishable: () => true,
      __plain_value: v => (v == null ? null : String(v)),
    })

    const saasWriter = makeWriter('zilliz.saas')
    assert.equal(localizedBundle.emitPrebuilt(saasWriter, { path: saasDir, page_title: 'BYOC Only', page_slug: 'byoc-only', page_token: 'tok' }), true)
    assert.equal(fs.existsSync(path.join(saasDir, 'byoc-only.md')), false)
    assert.equal((await saasWriter.__is_to_publish('BYOC Only', 'byoc-only', 'tok')).publish, false)

    const byocWriter = makeWriter('zilliz.paas')
    assert.equal(localizedBundle.emitPrebuilt(byocWriter, { path: byocNavDir, page_title: 'BYOC Only', page_slug: 'byoc-only', page_token: 'tok' }), true)
    const customDest = path.join(workspace, 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/custom/byoc-only.md')
    assert.equal(fs.readFileSync(customDest, 'utf8'), byocMdx)
    assert.equal(byocWriter.__localized_doc_id(baseSource), 'custom/byoc-only')
    assert.equal((await byocWriter.__is_to_publish('BYOC Only', 'byoc-only', 'tok')).publish, true)

    // With localizedTableSlug set during a table render, cross-path publish outputs are skipped
    // so normalizeChineseTableOutput will not double-nest them under <table_slug>/.
    const tableOnlyDir = path.join(workspace, 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials')
    const tableScopedWriter = Object.assign(makeWriter('zilliz.paas'), { localizedTableSlug: 'billing' })
    fs.rmSync(customDest, { force: true })
    assert.equal(localizedBundle.emitPrebuilt(tableScopedWriter, { path: tableOnlyDir, page_title: 'BYOC Only', page_slug: 'byoc-only', page_token: 'tok' }), true)
    assert.equal(fs.existsSync(customDest), false)
    assert.equal(fs.existsSync(path.join(tableOnlyDir, 'billing/byoc-only.md')), false)
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true })
  }
})
