'use strict'

const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const { sourceContractConfig, validateGuidesSourceContract, validateGuidesSourceSite } = require('./validate-guides-source-contract')

function write(root, relative, token = null) {
  const file = path.join(root, relative)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, token ? `---\ntoken: ${token}\n---\n# page` : '# page')
}

function fixture() {
  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'guides-contract-'))
  write(outputDir, 'tools/section/page.md', 'page-token')
  const snapshot = {
    schema_version: 3,
    manual: 'guides',
    navigation_records: [
      { record_id: 'section', table_id: 'tools', table_name: 'Tools', placement_type: 'section', parent_record_ids: [], title: 'Section', slug: '', targets: [] },
      { record_id: 'page', table_id: 'tools', table_name: 'Tools', placement_type: 'canonical', parent_record_ids: ['section'], title: 'Page', slug: 'page', progress: 'Draft', targets: ['zilliz.saas'], doc_token: 'page-token' },
      { record_id: 'link', table_id: 'tools', table_name: 'Tools', placement_type: 'link', parent_record_ids: [], title: 'External', slug: 'external', targets: [], doc_link: 'https://example.com/docs' },
      { record_id: 'ref', table_id: 'tools', table_name: 'Tools', placement_type: 'ref', parent_record_ids: [], title: 'Reuse', slug: 'reuse', targets: [], ref_target: 'page-token' },
    ],
  }
  const sidebar = [{
    type: 'category', label: 'Tools', key: 'category:tutorials/tools', items: [
      { type: 'category', label: 'Section', key: 'category:tutorials/tools/section', items: [
        { type: 'doc', id: 'tutorials/tools/section/page', key: 'doc:tutorials/tools/section/page', label: 'Page' },
      ] },
      { type: 'link', href: 'https://example.com/docs', key: 'link:tutorials/tools/external', label: 'External' },
      { type: 'link', href: '/docs/page', key: 'ref:tutorials/tools/reuse', label: 'Reuse' },
    ],
  }]
  return { outputDir, snapshot, sidebar }
}

test('accepts canonical, section, link, and ref records with their distinct contracts', () => {
  const f = fixture()
  assert.equal(validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }).checkedRecords, 4)
})

test('canonical requires both a generated file and a sidebar node', () => {
  const f = fixture()
  fs.rmSync(path.join(f.outputDir, 'tools/section/page.md'))
  assert.throws(() => validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }), /canonical.*missing file/i)
  write(f.outputDir, 'tools/section/page.md', 'page-token')
  f.sidebar[0].items[0].items = []
  assert.throws(() => validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }), /canonical.*missing navigation/i)
})

test('pure section requires navigation but forbids a landing page', () => {
  const f = fixture()
  f.sidebar[0].items = f.sidebar[0].items.filter(item => item.key !== 'category:tutorials/tools/section')
  assert.throws(() => validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }), /section.*missing category/i)
  const g = fixture()
  g.sidebar[0].items[0].link = { type: 'doc', id: 'tutorials/tools/section/section' }
  assert.throws(() => validateGuidesSourceContract({ ...g, target: 'zilliz.saas' }), /section.*landing page/i)
})

test('canonical identity follows generated token frontmatter paths while ref keeps the canonical route', () => {
  const f = fixture()
  fs.rmSync(path.join(f.outputDir, 'tools/section/page.md'))
  write(f.outputDir, 'tools/section/page/page.md', 'page-token')
  f.sidebar[0].items[0].items[0].id = 'tutorials/tools/section/page/page'

  assert.equal(validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }).checkedRecords, 4)
})

test('section with Docs generates exactly one index and links the category to it', () => {
  const f = fixture()
  const section = f.snapshot.navigation_records.find(record => record.record_id === 'section')
  section.doc_token = 'section-token'
  write(f.outputDir, 'tools/section/index.md', 'section-token')
  f.sidebar[0].items[0].link = { type: 'doc', id: 'tutorials/tools/section/index' }

  assert.equal(validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }).checkedRecords, 4)

  write(f.outputDir, 'tools/section/duplicate.md', 'section-token')
  assert.throws(() => validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }), /section.*exactly one index/i)
})

test('accepts the shared canonical route for internal links', () => {
  const f = fixture()
  f.snapshot.navigation_records.find(record => record.record_id === 'link').doc_link = null
  f.snapshot.navigation_records.find(record => record.record_id === 'link').ref_target = '/reference/cli/overview'
  f.sidebar[0].items.find(item => item.type === 'link').href = '/reference/cli/cli/overview'

  assert.equal(validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }).checkedRecords, 4)
})

test('link href and ref href target must match', () => {
  const f = fixture()
  f.sidebar[0].items.find(item => item.type === 'link').href = 'https://example.com/wrong'
  assert.throws(() => validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }), /link.*href/i)
  const g = fixture()
  g.sidebar[0].items.find(item => item.key?.startsWith('ref:')).href = '/docs/missing'
  assert.throws(() => validateGuidesSourceContract({ ...g, target: 'zilliz.saas' }), /ref.*target/i)
})

test('ref key uses the canonical slug when the Base ref slug is empty', () => {
  const f = fixture()
  const canonical = f.snapshot.navigation_records.find(record => record.record_id === 'page')
  canonical.slug = 'canonical-page'
  const ref = f.snapshot.navigation_records.find(record => record.record_id === 'ref')
  ref.title = 'Different Ref Label'
  ref.slug = ''
  fs.rmSync(path.join(f.outputDir, 'tools/section/page.md'))
  write(f.outputDir, 'tools/section/canonical-page.md', 'page-token')
  f.sidebar[0].items[0].items[0].id = 'tutorials/tools/section/canonical-page'
  const refItem = f.sidebar[0].items.find(item => item.key?.startsWith('ref:'))
  refItem.key = 'ref:tutorials/tools/canonical-page'
  refItem.href = '/docs/canonical-page'

  assert.equal(validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }).checkedRecords, 4)
})

test('resolves duplicate canonical titles by the active publish target', () => {
  const f = fixture()
  const saasCanonical = f.snapshot.navigation_records.find(record => record.record_id === 'page')
  saasCanonical.title = 'Shared storage'
  saasCanonical.slug = 'shared-storage'
  const saasRef = f.snapshot.navigation_records.find(record => record.record_id === 'ref')
  saasRef.title = 'Shared storage'
  saasRef.slug = ''

  const paasCanonical = {
    record_id: 'page-paas', table_id: 'tools', table_name: 'Tools', placement_type: 'canonical',
    parent_record_ids: ['section'], title: 'Shared storage', slug: 'shared-storage', progress: 'Draft',
    targets: ['zilliz.paas'], doc_token: 'page-paas-token',
  }
  const paasRef = {
    record_id: 'ref-paas', table_id: 'tools', table_name: 'Tools', placement_type: 'ref',
    parent_record_ids: [], title: 'Shared storage', slug: '', targets: [], ref_target: 'page-paas-token',
  }
  f.snapshot.navigation_records.push(paasCanonical, paasRef)
  fs.rmSync(path.join(f.outputDir, 'tools/section/page.md'))
  write(f.outputDir, 'tools/section/shared-storage.md', 'page-token')
  f.sidebar[0].items[0].items[0].id = 'tutorials/tools/section/shared-storage'
  const refItem = f.sidebar[0].items.find(item => item.key?.startsWith('ref:'))
  refItem.key = 'ref:tutorials/tools/shared-storage'
  refItem.href = '/docs/shared-storage'

  assert.equal(validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }).checkedRecords, 5)
})

test('anchored ref requires a resolved fragment on the canonical route', () => {
  const f = fixture()
  const ref = f.snapshot.navigation_records.find(record => record.record_id === 'ref')
  ref.ref_target_anchor = 'block-id'
  const refItem = f.sidebar[0].items.find(item => item.key?.startsWith('ref:'))
  refItem.href = '/docs/page#resolved-heading'

  assert.equal(validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }).checkedRecords, 4)
  refItem.href = '/docs/page'
  assert.throws(() => validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }), /ref.*target/i)
})

test('canonical token must generate exactly one body even when referenced elsewhere', () => {
  const h = fixture()
  write(h.outputDir, 'tools/reuse.md', 'page-token')
  assert.throws(() => validateGuidesSourceContract({ ...h, target: 'zilliz.saas' }), /canonical.*duplicate files/i)
})

test('a docx Base link resolves to the wiki node token the writer stamps into frontmatter', () => {
  const f = fixture()
  const canonical = f.snapshot.navigation_records.find(record => record.record_id === 'page')
  canonical.doc_token = 'U94pdocxObjToken'
  canonical.doc_link = 'https://zilliverse.feishu.cn/docx/U94pdocxObjToken'
  f.snapshot.records = [{ record_id: 'page', doc_token: 'U94pdocxObjToken', obj_token: 'U94pdocxObjToken', node_token: 'JaTxwikiNodeToken', origin_node_token: 'JaTxwikiNodeToken' }]
  fs.rmSync(path.join(f.outputDir, 'tools/section/page.md'))
  write(f.outputDir, 'tools/section/page.md', 'JaTxwikiNodeToken')
  const ref = f.snapshot.navigation_records.find(record => record.record_id === 'ref')
  ref.ref_target = 'https://zilliverse.feishu.cn/wiki/JaTxwikiNodeToken'

  assert.equal(validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }).checkedRecords, 4)

  f.snapshot.records = []
  assert.throws(() => validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }), /canonical page missing file for token: U94pdocxObjToken/)

  f.snapshot.records = [{ record_id: 'page', node_token: 'JaTxwikiNodeToken' }]
  write(f.outputDir, 'tools/section/copy.md', 'U94pdocxObjToken')
  assert.throws(() => validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }), /canonical.*duplicate files/i)
})

test('a section landing page linked by docx URL resolves through the same token aliases', () => {
  const f = fixture()
  const section = f.snapshot.navigation_records.find(record => record.record_id === 'section')
  section.doc_token = 'SectionDocxToken'
  f.snapshot.records = [{ record_id: 'section', doc_token: 'SectionDocxToken', node_token: 'SectionNodeToken' }]
  write(f.outputDir, 'tools/section/index.md', 'SectionNodeToken')
  f.sidebar[0].items[0].link = { type: 'doc', id: 'tutorials/tools/section/index' }

  assert.equal(validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }).checkedRecords, 4)
})

test('Chinese contract uses the canonical English slug for localized table names', () => {
  const f = fixture()
  for (const record of f.snapshot.navigation_records) record.table_name = '运维指南'
  fs.renameSync(path.join(f.outputDir, 'tools'), path.join(f.outputDir, 'management'))
  f.sidebar = JSON.parse(JSON.stringify(f.sidebar).replaceAll('tutorials/tools', 'tutorials/management'))

  assert.equal(validateGuidesSourceContract({ ...f, site: 'zh-CN', target: 'zilliz.saas' }).checkedRecords, 4)
})

test('FAQ canonical accepts generated child pages that inherit the source token', () => {
  const f = fixture()
  const canonical = f.snapshot.navigation_records.find(record => record.record_id === 'page')
  canonical.title = 'FAQs'
  canonical.slug = 'faqs'
  f.snapshot.navigation_records = f.snapshot.navigation_records.filter(record => record.record_id !== 'ref')
  fs.rmSync(path.join(f.outputDir, 'tools/section/page.md'))
  write(f.outputDir, 'tools/section/faqs/faq-account.md', 'page-token')
  f.sidebar[0].items = f.sidebar[0].items.filter(item => !item.key?.startsWith('ref:'))
  f.sidebar[0].items[0].items = [{
    type: 'category',
    label: 'FAQs',
    key: 'category:tutorials/tools/section/faqs',
    items: [{ type: 'doc', id: 'tutorials/tools/section/faqs/faq-account', key: 'doc:tutorials/tools/section/faqs/faq-account', label: 'Account' }],
  }]

  assert.equal(validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }).checkedRecords, 3)
})

test('Chinese source contract resolves its own source, snapshot, media, Cloud, and BYOC paths', () => {
  const config = sourceContractConfig('zh-CN')
  assert.equal(config.sourceDir, 'packages/docs-tooling/src/lark/meta/sources/guides-zh-CN')
  assert.equal(config.snapshotPath, 'packages/docs-tooling/src/lark/meta/snapshots/guides-zh-CN-uat-last-success.json')
  assert.equal(config.mediaManifestPath, 'packages/docs-tooling/src/lark/meta/media-cache/guides-zh-CN.json')
  assert.deepEqual(config.targets.map(target => target.outputDir), [
    'content/zh-CN/guides/tutorials',
    'content/zh-CN/byoc/tutorials',
  ])
})

test('CLI accepts an explicit candidate snapshot for first-run validation', () => {
  const missing = path.join(os.tmpdir(), `guides-candidate-${process.pid}.json`)
  const result = spawnSync(process.execPath, [
    path.join(__dirname, 'validate-guides-source-contract.js'),
    '--site', 'zh-CN', '--snapshot', missing,
  ], { encoding: 'utf8' })
  assert.notEqual(result.status, 0)
  assert.doesNotMatch(result.stderr, /Usage:/)
  assert.match(result.stderr, new RegExp(path.basename(missing).replaceAll('.', '\\.')))
})

test('site validation fails separately for an incomplete source graph and missing media manifest', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'guides-source-site-'))
  const sourceDir = path.join(root, 'sources')
  const snapshotPath = path.join(root, 'snapshot.json')
  const mediaManifestPath = path.join(root, 'media.json')
  fs.mkdirSync(sourceDir)
  const config = {
    site: 'zh-CN', rootToken: 'root', sourceDir, snapshotPath, mediaManifestPath, targets: [],
  }
  fs.writeFileSync(snapshotPath, JSON.stringify({
    schema_version: 3, manual: 'guides', build_env: 'uat', records: [], navigation_records: [],
  }))
  fs.writeFileSync(mediaManifestPath, JSON.stringify({ schemaVersion: 1, entries: [] }))
  assert.throws(() => validateGuidesSourceSite({ site: 'zh-CN', config }), /source graph is incomplete|root source/i)

  fs.writeFileSync(path.join(sourceDir, 'root.json'), JSON.stringify({ children: ['child'] }))
  fs.rmSync(mediaManifestPath)
  assert.throws(() => validateGuidesSourceSite({ site: 'zh-CN', config }), /media\.json|no such file|ENOENT/i)
})

test('shared docx object aliases render their mapped anchor and validate the canonical route', () => {
  for (const legacy of [false, true]) {
    const f = fixture(), token = legacy ? 'old' : 'object'
    const active = {page: 'page', record: 'page', feishu_token: 'old', anchors: {block: 'resolved-heading'}, activated_in: '123',
      ...(legacy ? {} : {feishu_aliases: ['object', 'old', 'origin']})}
    f.activeState = {schema_version: 1, pages: [active]}
    f.snapshot.records = [{record_id: 'page', source_kind: 'shared-page', shared_page: {group: 'guides', page: 'page'}}]
    write(f.outputDir, 'tools/section/page.md', 'shared-page')
    const ref = f.snapshot.navigation_records.find(row => row.record_id === 'ref')
    ref.ref_target = `https://zilliverse.feishu.cn/docx/${token}#block`
    ref.ref_target_token = token; ref.ref_target_anchor = 'block'
    const writer = Object.create(require('../packages/docs-tooling/src/lark/larkDocWriter').prototype)
    writer.sharedBundle = {bundle: {effective_active: f.activeState}}
    assert.equal(writer.__apply_link_replacement_shim(ref.ref_target), './page#resolved-heading')
    const item = f.sidebar[0].items.find(item => item.key?.startsWith('ref:'))
    item.href = '/docs/page#resolved-heading'
    assert.equal(validateGuidesSourceContract({...f, target: 'zilliz.saas'}).checkedRecords, 4)
    item.href = '/docs/page#wrong-heading'
    assert.throws(() => validateGuidesSourceContract({...f, target: 'zilliz.saas'}), /ref.*target mismatch/)
  }
})
test('ref target mismatch names the expected key and the entry actually found', () => {
  const f = fixture()
  const canonical = f.snapshot.navigation_records.find(record => record.record_id === 'page')
  canonical.slug = 'canonical-page'
  const ref = f.snapshot.navigation_records.find(record => record.record_id === 'ref')
  ref.title = 'Different Ref Label'
  ref.slug = ''
  fs.rmSync(path.join(f.outputDir, 'tools/section/page.md'))
  write(f.outputDir, 'tools/section/canonical-page.md', 'page-token')
  f.sidebar[0].items[0].items[0].id = 'tutorials/tools/section/canonical-page'
  const refItem = f.sidebar[0].items.find(item => item.key?.startsWith('ref:'))
  refItem.key = 'ref:tutorials/tools/different-ref-label'
  refItem.href = '/docs/canonical-page'
  assert.throws(() => validateGuidesSourceContract({ ...f, target: 'zilliz.saas' }),
    /no link entry at ref:tutorials\/tools\/canonical-page/)

  const g = fixture()
  const gRefItem = g.sidebar[0].items.find(item => item.key?.startsWith('ref:'))
  gRefItem.href = '/docs/wrong-page'
  assert.throws(() => validateGuidesSourceContract({ ...g, target: 'zilliz.saas' }),
    /expected \/docs\/page via ref:tutorials\/tools\/reuse, found \/docs\/wrong-page at ref:tutorials\/tools\/reuse/)
})

test('Chinese localized-page publish targets route custom paths and exclude unsubscribed manuals', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zh-publish-contract-'))
  try {
    const byocOutputDir = path.join(root, 'content/zh-CN/byoc/tutorials')
    const saasOutputDir = path.join(root, 'content/zh-CN/guides/tutorials')
    write(path.join(root, 'content/zh-CN/byoc'), 'custom/zh-byoc-custom.md', 'zh-zh-byoc-only')
    fs.mkdirSync(saasOutputDir, { recursive: true })

    const snapshot = {
      schema_version: 3,
      manual: 'guides',
      records: [
        {
          record_id: 'rec-zh-byoc',
          source_kind: 'localized-page',
          localized_page: {
            locale: 'zh-CN',
            group: 'guides',
            page: 'zh-byoc-only',
            page_url: 'tutorials/tools/zh-byoc-only',
            record: 'generated/zh-CN/manifests/localized-pages/guides/zh-byoc-only.json',
            publish: [{ manual: 'guides-byoc', path: 'custom/zh-byoc-custom' }],
          },
        },
      ],
      navigation_records: [
        {
          record_id: 'rec-zh-byoc',
          table_id: 'tools',
          table_name: '工具',
          placement_type: 'canonical',
          parent_record_ids: [],
          title: 'BYOC 专属页',
          slug: 'zh-byoc-only',
          progress: 'Draft',
          targets: ['zilliz.saas'],
          doc_token: 'zh-zh-byoc-only',
        },
      ],
    }

    // Subscribed BYOC manual passes even when Feishu Targets says Zilliz.SaaS and output lives outside tutorials/
    const byocSidebar = [{
      type: 'category',
      label: '工具',
      key: 'category:tutorials/tools',
      items: [{ type: 'doc', id: 'custom/zh-byoc-custom', key: 'doc:tutorials/tools/zh-byoc-only', label: 'BYOC 专属页' }],
    }]
    assert.equal(
      validateGuidesSourceContract({
        snapshot,
        site: 'zh-CN',
        target: 'zilliz.paas',
        outputDir: byocOutputDir,
        idPrefix: 'tutorials',
        sidebar: byocSidebar,
      }).checkedRecords,
      1,
    )

    // Unsubscribed SaaS manual cleanly ignores the BYOC-only page
    assert.equal(
      validateGuidesSourceContract({
        snapshot,
        site: 'zh-CN',
        target: 'zilliz.saas',
        outputDir: saasOutputDir,
        idPrefix: 'tutorials',
        sidebar: [],
      }).checkedRecords,
      0,
    )

    // Source completeness verifies receipt.outputs covers localized_page.publish
    const { validateSourceCompleteness } = require('../packages/docs-tooling/src/lark/sourceCompleteness')
    const sourceDir = path.join(root, 'sources')
    fs.mkdirSync(sourceDir, { recursive: true })
    fs.writeFileSync(path.join(sourceDir, 'root.json'), JSON.stringify({ children: ['rec-zh-byoc'] }))
    const completenessSnapshot = {
      schema_version: 3,
      manual: 'guides',
      build_env: 'uat',
      records: [
        {
          ...snapshot.records[0],
          placement_type: 'canonical',
        },
      ],
      navigation_records: snapshot.navigation_records,
    }
    const baseReceipt = {
      schema_version: 1,
      locale: 'zh-CN',
      group: 'guides',
      page: 'zh-byoc-only',
      page_url: 'tutorials/tools/zh-byoc-only',
      inputs: {
        master_commit: 'a'.repeat(40),
        dev_commit: 'b'.repeat(40),
        source_files: [
          { path: 'config/guides/zh-CN/Variables.json', sha256: 'c'.repeat(64) },
          { path: 'localized-docs/zh-CN/guides/pages/zh-byoc-only/page.yaml', sha256: 'c'.repeat(64) },
          { path: 'localized-docs/zh-CN/guides/pages/zh-byoc-only/source.md', sha256: 'c'.repeat(64) },
        ],
        md2md_version: '1.0.0',
        navigation_digest: 'd'.repeat(64),
        image_base_url: 'https://zdoc-images.zilliz.com.cn',
        images: [],
      },
      output: { path: 'content/zh-CN/byoc/custom/zh-byoc-custom.md', sha256: 'e'.repeat(64) },
      channel: null,
      fetch_run_id: 'run-1',
    }
    const missingOutputs = validateSourceCompleteness({
      sourceDir,
      rootToken: 'root',
      snapshot: completenessSnapshot,
      manual: 'guides',
      buildEnv: 'uat',
      localizedReceiptsByPageUrl: new Map([['tutorials/tools/zh-byoc-only', baseReceipt]]),
    })
    assert.equal(missingOutputs.complete, false)
    assert.match(missingOutputs.identityErrors.join('\n'), /missing outputs for declared publish targets/)
    const completeOutputs = validateSourceCompleteness({
      sourceDir,
      rootToken: 'root',
      snapshot: completenessSnapshot,
      manual: 'guides',
      buildEnv: 'uat',
      localizedReceiptsByPageUrl: new Map([[
        'tutorials/tools/zh-byoc-only',
        {
          ...baseReceipt,
          outputs: [{ manual: 'guides-byoc', path: 'content/zh-CN/byoc/custom/zh-byoc-custom.md', sha256: 'e'.repeat(64) }],
        },
      ]]),
    })
    assert.equal(completeOutputs.complete, true)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('git-toc snapshots include optional releases.sidebar.js for SaaS and tolerate missing Feishu media manifest', () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'guides-contract-git-toc-')))
  const prevCwd = process.cwd()
  try {
    const sourceDir = path.join(root, 'sources')
    fs.mkdirSync(sourceDir, { recursive: true })
    fs.writeFileSync(path.join(sourceDir, 'Tg6mwbRGDitPQ3kLUQzc44I7nth.json'), JSON.stringify({ children: [{ node_token: 'v1' }] }))

    const cloudOutputRel = 'content/en/guides/tutorials/get-started/release-notes/release-notes-2604.md'
    const cloudOutputAbs = path.join(root, cloudOutputRel)
    fs.mkdirSync(path.dirname(cloudOutputAbs), { recursive: true })
    const outputBytes = '---\ntoken: cloud-release-notes-2604\ndisplayed_sidebar: releasesSidebar\n---\n# 2604\n'
    fs.writeFileSync(cloudOutputAbs, outputBytes)
    const outputSha = require('node:crypto').createHash('sha256').update(outputBytes).digest('hex')

    const manifestDir = path.join(root, 'generated/en/manifests/cloud-pages/guides')
    fs.mkdirSync(manifestDir, { recursive: true })
    fs.writeFileSync(
      path.join(manifestDir, 'active.json'),
      JSON.stringify({
        schema_version: 1,
        locale: 'en',
        group: 'guides',
        pages: [{
          page: 'release-notes-2604',
          page_url: 'tutorials/get-started/release-notes/release-notes-2604',
          feishu_doc_token: null,
          feishu_aliases: [],
          anchors: {},
          last_seen_record_id: 'toc000000000000000000000001',
          record: 'generated/en/manifests/cloud-pages/guides/release-notes-2604.json',
          outputs: [{ manual: 'guides', path: 'tutorials/get-started/release-notes/release-notes-2604' }],
        }],
      }),
    )
    fs.writeFileSync(
      path.join(manifestDir, 'release-notes-2604.json'),
      JSON.stringify({
        schema_version: 1,
        page_id: 'release-notes-2604',
        master_sha: 'a'.repeat(40),
        dev_commit: 'b'.repeat(40),
        channel: null,
        source_sha256: 'c'.repeat(64),
        shared_config_sha256: 'd'.repeat(64),
        outputs: [{
          manual: 'guides',
          path: cloudOutputRel,
          sha256: outputSha,
          channels: {
            current_sha256: outputSha,
            next_sha256: outputSha,
          },
        }],
      }),
    )

    const snapshotPath = path.join(root, 'snapshot.json')
    const snapshot = {
      schema_version: 3,
      manual: 'guides',
      control_plane_source: 'git-toc',
      build_env: 'uat',
      records: [{
        record_id: 'toc000000000000000000000001',
        table_id: 'toctbl000000000000000001',
        table_name: 'Get Started',
        placement_type: 'canonical',
        title: 'April 2026',
        slug: 'release-notes-2604',
        doc_token: null,
        source_file: null,
        publish_targets: ['zilliz.saas'],
        publish_status: 'Published',
        source_kind: 'cloud-page',
        cloud_page: {
          group: 'guides',
          page: 'release-notes-2604',
          page_url: 'tutorials/get-started/release-notes/release-notes-2604',
          record: 'generated/en/manifests/cloud-pages/guides/release-notes-2604.json',
          publish: [{ manual: 'guides', path: 'tutorials/get-started/release-notes/release-notes-2604' }],
        },
      }],
      navigation_records: [{
        record_id: 'toc000000000000000000000001',
        table_id: 'toctbl000000000000000001',
        table_name: 'Get Started',
        placement_type: 'canonical',
        parent_record_ids: [],
        order: 1,
        title: 'April 2026',
        slug: 'release-notes-2604',
        targets: ['zilliz.saas'],
        progress: 'Published',
        doc_token: null,
      }],
    }
    fs.writeFileSync(snapshotPath, JSON.stringify(snapshot))

    const sidebarsDir = path.join(root, 'generated/en/sidebars')
    fs.mkdirSync(sidebarsDir, { recursive: true })
    fs.writeFileSync(path.join(sidebarsDir, 'guides.sidebar.js'), 'module.exports = []\n')
    fs.writeFileSync(path.join(sidebarsDir, 'guides-byoc.sidebar.js'), 'module.exports = []\n')
    fs.writeFileSync(
      path.join(sidebarsDir, 'releases.sidebar.js'),
      `module.exports = ${JSON.stringify([{ type: 'doc', id: 'tutorials/get-started/release-notes/release-notes-2604', label: 'April 2026' }])}\n`,
    )

    process.chdir(root)
    const config = {
      ...sourceContractConfig('en'),
      sourceDir,
      snapshotPath,
      mediaManifestPath: path.join(root, 'missing-media-manifest.json'),
    }
    const results = validateGuidesSourceSite({ site: 'en', config })
    assert.equal(results[0].checkedRecords, 1)
    assert.equal(results[1].checkedRecords, 0)
  } finally {
    process.chdir(prevCwd)
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('git-toc source contract accepts paired category-index retire-in-next + next channel swap while rejecting true duplicates (P2-4)', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'guides-source-contract-paired-cat-'))
  try {
    const outputDir = path.join(root, 'content/en/guides/tutorials')
    fs.mkdirSync(path.join(outputDir, 'management'), { recursive: true })
    fs.writeFileSync(
      path.join(outputDir, 'management/overview.md'),
      '---\ntitle: Overview\nslug: /overview\ntoken: cloud-overview\n---\n# Overview\n',
    )

    const snapshot = {
      schema_version: 3,
      manual: 'guides',
      control_plane_source: 'git-toc',
      build_env: 'uat',
      records: [{
        record_id: 'toc000000000000000000000099',
        table_id: 'toctbl000000000000000099',
        table_name: 'Manage',
        placement_type: 'canonical',
        title: 'Overview',
        slug: 'overview',
        doc_token: null,
        source_file: null,
        publish_targets: ['zilliz.saas'],
        publish_status: 'Published',
        source_kind: 'cloud-page',
        cloud_page: {
          group: 'guides',
          page: 'overview',
          page_url: 'tutorials/management/overview',
          record: 'generated/en/manifests/cloud-pages/guides/overview.json',
          publish: [{ manual: 'guides', path: 'tutorials/management/overview' }],
        },
      }],
      navigation_records: [{
        record_id: 'toc000000000000000000000099',
        table_id: 'toctbl000000000000000099',
        table_name: 'Manage',
        placement_type: 'canonical',
        parent_record_ids: [],
        order: 1,
        title: 'Overview',
        slug: 'overview',
        targets: ['zilliz.saas'],
        progress: 'Published',
        doc_token: null,
      }],
    }

    const pairedSidebar = [
      {
        type: 'category',
        label: 'Old Group',
        key: 'category:tutorials/management/old-group',
        link: { type: 'doc', id: 'tutorials/management/overview' },
        customProps: { channel: 'retire-in-next', navOnly: true },
        items: [],
      },
      {
        type: 'category',
        label: 'New Group',
        key: 'category:tutorials/management/new-group',
        link: { type: 'doc', id: 'tutorials/management/overview' },
        customProps: { channel: 'next', navOnly: true },
        items: [],
      },
    ]

    assert.equal(
      validateGuidesSourceContract({
        snapshot,
        site: 'en',
        target: 'zilliz.saas',
        outputDir,
        idPrefix: 'tutorials',
        sidebar: pairedSidebar,
      }).checkedRecords,
      1,
    )

    // Genuine duplicate (same channel, non-paired) must still fail!
    const duplicateSidebar = [
      {
        type: 'category',
        label: 'Dup A',
        key: 'category:tutorials/management/dup-a',
        link: { type: 'doc', id: 'tutorials/management/overview' },
        items: [],
      },
      {
        type: 'category',
        label: 'Dup B',
        key: 'category:tutorials/management/dup-b',
        link: { type: 'doc', id: 'tutorials/management/overview' },
        items: [],
      },
    ]
    assert.throws(
      () => validateGuidesSourceContract({
        snapshot,
        site: 'en',
        target: 'zilliz.saas',
        outputDir,
        idPrefix: 'tutorials',
        sidebar: duplicateSidebar,
      }),
      /missing navigation or duplicated/,
    )
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})
