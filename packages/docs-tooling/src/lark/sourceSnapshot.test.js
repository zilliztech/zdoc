const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { test } = require('node:test')
const {
  createSourceSnapshot,
  outputPathsByTokenFromDirs,
  promoteCandidateSnapshot,
  readSnapshot,
  validateCandidateSnapshot,
  writeSnapshot,
} = require('./sourceSnapshot')

test('outputPathsByTokenFromDirs indexes generated markdown by token', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-output-paths-'))
  fs.mkdirSync(path.join(root, 'docs/tutorials'), { recursive: true })
  fs.mkdirSync(path.join(root, 'docs-byoc/tutorials'), { recursive: true })
  fs.writeFileSync(path.join(root, 'docs/tutorials/source.md'), '---\ntoken: source-token\n---\n')
  fs.writeFileSync(path.join(root, 'docs-byoc/tutorials/source.mdx'), '---\ntoken: "source-token"\n---\n')
  fs.writeFileSync(path.join(root, 'docs/tutorials/manual.md'), '# no generated token\n')

  const result = outputPathsByTokenFromDirs({
    cwd: root,
    outputDirs: ['docs/tutorials', 'docs-byoc/tutorials'],
  })

  assert.deepEqual(result.get('source-token'), [
    'docs-byoc/tutorials/source.mdx',
    'docs/tutorials/source.md',
  ])
  assert.equal(result.has('manual'), false)
})

test('createSourceSnapshot records hashes and outgoing tokens', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-'))
  fs.writeFileSync(path.join(dir, 'source-token.json'), JSON.stringify({
    title: 'Source',
    slug: 'source',
    node_token: 'source-token',
    base_record_id: 'rec-source',
    base_placement_type: 'canonical',
    blocks: { items: [{
      block_id: 'b1',
      text: { elements: [{ mention_doc: { title: 'Target', url: 'https://zilliverse.feishu.cn/wiki/target-token' } }] },
    }] },
  }))

  const snapshot = createSourceSnapshot({
    manualName: 'guides',
    targetsBuilt: ['zilliz.saas', 'zilliz.paas'],
    buildEnv: 'uat',
    sourceBranch: 'dev',
    publishUrl: 'https://docs.cloud-uat3.zilliz.com',
    linkCheckRemote: 'https://docs.zilliz.com',
    docSourceDir: dir,
    baseAppToken: 'base-token',
    outputPathsByToken: new Map([[
      'source-token',
      ['docs/tutorials/source.md', 'docs-byoc/tutorials/source.md'],
    ]]),
    nodeMetadataByToken: new Map([['source-token', {
      node_token: 'source-token',
      obj_token: 'docx-token',
      obj_type: 'docx',
      obj_edit_time: '1800000000',
      revision_id: 'rev-1',
    }]]),
    records: [{
      record_id: 'rec-source',
      base_table_id: 'tbl',
      base_table_name: 'Development',
      fields: {
        Docs: { text: 'Source', link: 'https://zilliverse.feishu.cn/wiki/source-token' },
        Slug: 'source',
        Progress: 'Draft',
        'Placement Type': 'canonical',
      },
    }],
  })

  assert.equal(snapshot.manual, 'guides')
  assert.equal(snapshot.schema_version, 3)
  assert.deepEqual(snapshot.targets_built, ['zilliz.saas', 'zilliz.paas'])
  assert.equal(snapshot.build_env, 'uat')
  assert.equal(snapshot.source_branch, 'dev')
  assert.equal(snapshot.publish_url, 'https://docs.cloud-uat3.zilliz.com')
  assert.equal(snapshot.link_check_remote, 'https://docs.zilliz.com')
  assert.equal(snapshot.records.length, 1)
  assert.equal(snapshot.records[0].source_file, 'source-token.json')
  assert.equal(snapshot.records[0].obj_edit_time, '1800000000')
  assert.equal(snapshot.records[0].revision_id, 'rev-1')
  assert.equal(snapshot.records[0].node_metadata.obj_token, 'docx-token')
  assert.equal(snapshot.records[0].outgoing_tokens[0], 'target-token')
  assert.deepEqual(snapshot.records[0].output_paths, [
    'docs-byoc/tutorials/source.md',
    'docs/tutorials/source.md',
  ])
  assert.match(snapshot.records[0].source_hash, /^[a-f0-9]{64}$/)
  assert.equal(snapshot.records[0].release_channel, 'current')
  assert.equal(snapshot.navigation_records.length, 1)
  assert.equal(snapshot.navigation_records[0].placement_type, 'canonical')
  assert.match(snapshot.table_digests.tbl, /^[a-f0-9]{64}$/)
})

test('createSourceSnapshot records output paths for a docx Base link through the wiki node token', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-docx-'))
  fs.writeFileSync(path.join(dir, 'node-token.json'), JSON.stringify({
    title: 'Source', slug: 'source', node_token: 'node-token', origin_node_token: 'node-token', obj_token: 'docx-token',
    base_record_id: 'rec-source', base_placement_type: 'canonical', blocks: { items: [] },
  }))

  const build = outputPathsByToken => createSourceSnapshot({
    manualName: 'guides', targetsBuilt: ['zilliz.saas'], buildEnv: 'uat', sourceBranch: 'dev',
    docSourceDir: dir, baseAppToken: 'base-token', outputPathsByToken,
    nodeMetadataByToken: new Map([['docx-token', { node_token: 'node-token', origin_node_token: 'node-token', obj_token: 'docx-token', obj_type: 'docx', revision_id: 'rev-1' }]]),
    records: [{
      record_id: 'rec-source', base_table_id: 'tbl', base_table_name: 'Development',
      fields: { Docs: { text: 'Source', link: 'https://zilliverse.feishu.cn/docx/docx-token' }, Slug: 'source', Progress: 'Draft', 'Placement Type': 'canonical' },
    }],
  }).records[0]

  const generatedByNodeToken = build(new Map([['node-token', ['docs/tutorials/source.md']]]))
  assert.equal(generatedByNodeToken.doc_token, 'docx-token')
  assert.equal(generatedByNodeToken.source_file, 'node-token.json')
  assert.deepEqual(generatedByNodeToken.output_paths, ['docs/tutorials/source.md'])

  const generatedByBothTokens = build(new Map([['node-token', ['docs/tutorials/source.md']], ['docx-token', ['docs/tutorials/source.md']]]))
  assert.deepEqual(generatedByBothTokens.output_paths, ['docs/tutorials/source.md'])

  assert.deepEqual(build(new Map([['unrelated-token', ['docs/tutorials/other.md']]])).output_paths, [])
})

test('createSourceSnapshot persists Release Channel and candidate validation rejects unknown channels', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-'))
  try {
    fs.writeFileSync(path.join(dir, 'source-token.json'), JSON.stringify({
      title: 'Source',
      slug: 'source',
      node_token: 'source-token',
      base_record_id: 'rec-source',
      base_placement_type: 'canonical',
      blocks: { items: [] },
    }))

    const input = {
      manualName: 'guides',
      buildEnv: 'uat',
      sourceBranch: 'dev',
      docSourceDir: dir,
      baseAppToken: 'base-token',
      records: [{
        record_id: 'rec-source',
        base_table_id: 'tbl',
        base_table_name: 'Development',
        fields: {
          Docs: { text: 'Source', link: 'https://zilliverse.feishu.cn/wiki/source-token' },
          Slug: 'source',
          Progress: 'Draft',
          'Placement Type': 'canonical',
          'Release Channel': 'NEXT',
        },
      }],
    }

    const snapshot = createSourceSnapshot(input)
    assert.equal(snapshot.records[0].release_channel, 'next')

    assert.throws(() => validateCandidateSnapshot({
      ...snapshot,
      records: [{...snapshot.records[0], release_channel: 'beta'}],
    }), /release channel is invalid/)

    // Legacy snapshots written before the field existed stay valid.
    const legacy = JSON.parse(JSON.stringify(snapshot))
    for (const record of legacy.records) delete record.release_channel
    assert.doesNotThrow(() => validateCandidateSnapshot(legacy))
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('createSourceSnapshot records Base publication eligibility for canonical SDK sources', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-publication-'))
  fs.writeFileSync(path.join(dir, 'java-token.json'), JSON.stringify({
    token: 'java-token',
    blocks: { items: [{ block_id: 'page', block_type: 1 }, { block_id: 'body', block_type: 2 }] },
  }))

  const snapshot = createSourceSnapshot({
    manualName: 'javaV230',
    targetsBuilt: ['zilliz'],
    buildEnv: 'uat',
    sourceBranch: 'dev',
    publishUrl: 'https://docs.cloud-uat3.zilliz.com',
    docSourceDir: dir,
    baseAppToken: 'base-token',
    records: [{
      record_id: 'rec-java',
      base_table_id: 'tbl-java',
      base_table_name: 'Java',
      fields: {
        Docs: { text: 'getPartitionStats()', link: 'https://zilliverse.feishu.cn/docx/java-token' },
        Slug: 'v2-Partitions-getPartitionStats',
        Status: 'Draft',
        Targets: [],
      },
    }],
  })

  assert.deepEqual(snapshot.records[0].publish_targets, [])
  assert.equal(snapshot.records[0].publish_status, 'Draft')
})

test('Guides snapshot requires sources only for publishable canonical records', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-progress-'))
  fs.writeFileSync(path.join(dir, 'draft.json'), JSON.stringify({
    node_token: 'draft',
    blocks: { items: [{ block_id: 'page', block_type: 1 }, { block_id: 'body', block_type: 2 }] },
  }))
  const records = [
    {
      record_id: 'draft', base_table_id: 'tbl', base_table_name: 'Management',
      fields: { Docs: { text: 'Draft', link: 'https://example.feishu.cn/wiki/draft' }, Progress: 'Draft', 'Placement Type': 'canonical' },
    },
    {
      record_id: 'empty', base_table_id: 'tbl', base_table_name: 'Management',
      fields: { Docs: { text: 'Hidden', link: 'https://example.feishu.cn/wiki/hidden' }, Progress: '', 'Placement Type': 'canonical' },
    },
  ]

  const snapshot = createSourceSnapshot({ manualName: 'guides', buildEnv: 'uat', docSourceDir: dir, records })

  assert.deepEqual(snapshot.records.map(record => record.record_id), ['draft'])
  assert.deepEqual(snapshot.navigation_records.map(record => record.record_id), ['draft', 'empty'])
})

test('Guides snapshot includes section records only when the section owns Docs', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-section-docs-'))
  fs.writeFileSync(path.join(dir, 'section-doc.json'), JSON.stringify({
    node_token: 'section-doc',
    base_placement_type: 'section',
    blocks: { items: [{ block_id: 'page', block_type: 1 }, { block_id: 'body', block_type: 2 }] },
  }))
  const records = [
    {
      record_id: 'section-doc', base_table_id: 'tbl', base_table_name: 'Development',
      fields: { Docs: { text: 'Overview', link: 'https://example.feishu.cn/wiki/section-doc' }, Labels: 'Overview', Slug: 'overview', 'Placement Type': 'section' },
    },
    {
      record_id: 'section-pure', base_table_id: 'tbl', base_table_name: 'Development',
      fields: { Labels: 'Pure', Slug: 'pure', 'Placement Type': 'section' },
    },
  ]

  const snapshot = createSourceSnapshot({ manualName: 'guides', buildEnv: 'uat', docSourceDir: dir, records })

  assert.deepEqual(snapshot.records.map(record => [record.record_id, record.placement_type]), [['section-doc', 'section']])
  assert.deepEqual(snapshot.navigation_records.map(record => [record.record_id, record.doc_token]), [
    ['section-doc', 'section-doc'],
    ['section-pure', null],
  ])
})

test('Guides snapshot treats a non-Feishu section Link value as no Docs source', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-section-placeholder-'))
  const records = [{
    record_id: 'section-placeholder', base_table_id: 'tbl', base_table_name: 'Get Started',
    fields: { Docs: { text: 'Quickstarts', link: 'http://Quickstarts' }, Labels: 'Quickstarts', Slug: 'quickstarts', 'Placement Type': 'section' },
  }]

  const snapshot = createSourceSnapshot({ manualName: 'guides', buildEnv: 'uat', docSourceDir: dir, records })

  assert.deepEqual(snapshot.records, [])
  assert.equal(snapshot.navigation_records[0].doc_token, null)
  assert.equal(snapshot.navigation_records[0].doc_link, '')
})

test('Guides navigation snapshot changes table digest for section, link, and ref edits', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-nav-'))
  fs.writeFileSync(path.join(dir, 'doc.json'), JSON.stringify({ node_token: 'doc', blocks: { items: [] } }))
  const baseRecords = [
    { record_id: 'section', base_table_id: 'tbl', base_table_name: 'Development', base_record_index: 0, fields: { Labels: 'Section', Slug: 'section', 'Placement Type': 'section' } },
    { record_id: 'doc', base_table_id: 'tbl', base_table_name: 'Development', base_record_index: 1, fields: { Docs: { text: 'Doc', link: 'https://example.feishu.cn/wiki/doc' }, Slug: 'doc', Parent: [{ record_id: 'section' }], Targets: ['Zilliz.SaaS'], Progress: 'Draft', 'Placement Type': 'canonical' } },
    { record_id: 'link', base_table_id: 'tbl', base_table_name: 'Development', base_record_index: 2, fields: { Docs: { text: 'External', link: 'https://example.com/a' }, Slug: 'external', 'Placement Type': 'link' } },
    { record_id: 'ref', base_table_id: 'tbl', base_table_name: 'Development', base_record_index: 3, fields: { Labels: 'Reuse', Slug: 'reuse', 'Ref Target Doc': 'doc', 'Placement Type': 'ref' } },
  ]
  const create = records => createSourceSnapshot({ manualName: 'guides', buildEnv: 'uat', docSourceDir: dir, baseAppToken: 'base', records })
  const initial = create(baseRecords)

  assert.equal(initial.schema_version, 3)
  assert.deepEqual(initial.navigation_records.map(record => record.placement_type), ['section', 'canonical', 'link', 'ref'])
  assert.deepEqual(initial.navigation_records.find(record => record.record_id === 'doc').parent_record_ids, ['section'])
  assert.deepEqual(initial.navigation_records.find(record => record.record_id === 'doc').targets, ['zilliz.saas'])

  const mutations = [
    records => { records[1].fields.Parent = []; },
    records => { records[2].fields.Docs.link = 'https://example.com/b'; },
    records => { records[3].fields['Ref Target Doc'] = 'other-doc'; },
    records => { records[0].fields.Chapter = 'Development'; },
  ]
  for (const mutate of mutations) {
    const records = structuredClone(baseRecords)
    mutate(records)
    assert.notEqual(create(records).table_digests.tbl, initial.table_digests.tbl)
  }

  // Unchaptered rows omit `chapter` so existing table digests stay unchanged.
  assert.equal('chapter' in initial.navigation_records[0], false)
  const chaptered = structuredClone(baseRecords)
  chaptered[0].fields.Chapter = 'Development'
  const chapteredSnapshot = create(chaptered)
  assert.equal(chapteredSnapshot.navigation_records.find(record => record.record_id === 'section').chapter, 'Development')
})

test('SDK snapshots remain schema v2 without Guides navigation records', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-sdk-'))
  fs.writeFileSync(path.join(dir, 'doc.json'), JSON.stringify({ node_token: 'doc' }))
  const snapshot = createSourceSnapshot({
    manualName: 'pymilvus30', buildEnv: 'uat', docSourceDir: dir, baseAppToken: 'base',
    records: [{ record_id: 'doc', base_table_id: 'tbl', fields: { Docs: { text: 'Doc', link: 'https://example.feishu.cn/wiki/doc' }, Slug: 'doc' } }],
  })
  assert.equal(snapshot.schema_version, 2)
  assert.equal(snapshot.navigation_records, undefined)
  assert.equal(snapshot.table_digests, undefined)
})

test('writeSnapshot and readSnapshot round trip JSON', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-'))
  const file = path.join(dir, 'guides-last-success.json')
  const snapshot = { schema_version: 1, manual: 'guides', records: [] }
  writeSnapshot(file, snapshot)
  assert.deepEqual(readSnapshot(file), snapshot)
})

test('validates and promotes a candidate without changing source facts', () => {
  const candidate = {
    schema_version: 3,
    manual: 'guides',
    targets_built: [],
    build_env: 'uat',
    source_branch: null,
    publish_url: null,
    link_check_remote: 'https://docs.zilliz.com',
    generated_at: '2026-07-14T01:00:00.000Z',
    source_dir: 'packages/docs-tooling/src/lark/meta/sources/guides',
    base_app_token: 'base-token',
    records: [{
      record_id: 'rec-1', table_id: 'tbl-1', table_name: 'Development', placement_type: 'canonical',
      title: 'Guide', slug: 'guide', doc_token: 'doc-1', doc_link: 'https://example.test/doc-1',
      source_file: 'doc-1.json', source_hash: 'a'.repeat(64), node_metadata: { revision_id: 'rev-1' },
      node_token: 'node-1', origin_node_token: null, obj_token: 'obj-1', obj_type: 'docx', obj_edit_time: '1', revision_id: 'rev-1', outgoing_tokens: [],
    }],
    navigation_records: [{ record_id: 'rec-1', table_id: 'tbl-1', placement_type: 'canonical' }],
    table_digests: { 'tbl-1': 'b'.repeat(64) },
  }
  assert.equal(validateCandidateSnapshot(candidate, {
    manual: 'guides', buildEnv: 'uat', sourceDir: candidate.source_dir, baseAppToken: 'base-token',
  }), candidate)
  const promoted = promoteCandidateSnapshot(candidate, {
    manual: 'guides', buildEnv: 'uat', sourceDir: candidate.source_dir,
    targetsBuilt: ['zilliz.saas', 'zilliz.paas'], sourceBranch: 'dev',
    publishUrl: 'https://docs.cloud-uat3.zilliz.com', linkCheckRemote: 'https://docs.zilliz.com',
  })
  assert.deepEqual(promoted.records, candidate.records)
  assert.equal(promoted.generated_at, candidate.generated_at)
  assert.deepEqual(promoted.targets_built, ['zilliz.saas', 'zilliz.paas'])
  assert.equal(promoted.source_branch, 'dev')
  assert.equal(promoted.publish_url, 'https://docs.cloud-uat3.zilliz.com')
  assert.notEqual(promoted, candidate)
})

test('candidate validation rejects mismatches, duplicate records, and malformed hashes', () => {
  const base = {
    schema_version: 3, manual: 'guides', targets_built: [], build_env: 'uat', source_branch: null,
    publish_url: null, link_check_remote: 'https://docs.zilliz.com', generated_at: '2026-07-14T01:00:00.000Z',
    source_dir: 'sources/guides', base_app_token: 'base-token',
    records: [{ record_id: 'rec-1', doc_token: 'doc-1', source_file: 'doc-1.json', source_hash: 'a'.repeat(64), outgoing_tokens: [] }],
    navigation_records: [{ record_id: 'rec-1', table_id: 'tbl-1', placement_type: 'canonical' }],
    table_digests: { 'tbl-1': 'b'.repeat(64) },
  }
  const expected = { manual: 'guides', buildEnv: 'uat', sourceDir: 'sources/guides', baseAppToken: 'base-token' }
  assert.throws(() => validateCandidateSnapshot({ ...base, manual: 'other' }, expected), /manual/i)
  assert.throws(() => validateCandidateSnapshot({ ...base, records: [...base.records, { ...base.records[0] }] }, expected), /duplicate/i)
  assert.throws(() => validateCandidateSnapshot({ ...base, records: [{ ...base.records[0], source_hash: 'bad' }] }, expected), /source hash/i)
  assert.throws(() => validateCandidateSnapshot({ ...base, records: [{ ...base.records[0], output_paths: 'bad' }] }, expected), /output paths/i)
  assert.throws(() => validateCandidateSnapshot({ ...base, records: [{ ...base.records[0], output_paths: ['../escape.md'] }] }, expected), /output path/i)
  assert.throws(() => validateCandidateSnapshot({ ...base, records: [{ ...base.records[0], publish_targets: 'bad' }] }, expected), /publish targets/i)
  assert.throws(() => validateCandidateSnapshot({ ...base, records: [{ ...base.records[0], publish_targets: [42] }] }, expected), /publish target/i)
  assert.throws(() => validateCandidateSnapshot({ ...base, records: [{ ...base.records[0], publish_status: [] }] }, expected), /publish status/i)
  assert.throws(() => validateCandidateSnapshot({ ...base, records: [] }, expected), /non-empty/i)
})

test('Guides navigation_records derive targets from cloud_page.publish rather than raw Feishu Targets', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-cloud-nav-'))
  try {
    const cloudUrl = 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/hello-cloud'
    const records = [{
      record_id: 'rec-cloud',
      base_table_id: 'tbl-1',
      base_table_name: 'Development',
      base_record_index: 0,
      fields: {
        Docs: { text: 'Hello Cloud', link: cloudUrl },
        Slug: 'hello-cloud',
        Targets: ['Zilliz.SaaS'],
        Progress: 'Draft',
        'Placement Type': 'canonical',
      },
    }]
    const { createRoutingContext } = require('./sharedPageRouting')
    const routingContext = createRoutingContext({
      site: 'en',
      records,
      availablePages: [],
      availableCloudPages: ['hello-cloud'],
      publishByPageId: new Map([['hello-cloud', [{ manual: 'guides-byoc', path: 'tutorials/hello-cloud' }]]]),
      cloudInputsByPageUrl: new Map([[
        'tutorials/development/hello-cloud',
        {
          group: 'guides',
          page: 'hello-cloud',
          page_url: 'tutorials/development/hello-cloud',
          record: 'generated/en/manifests/cloud-pages/guides/hello-cloud.json',
          inputs_sha256: 'a'.repeat(64),
          publish: [{ manual: 'guides-byoc', path: 'tutorials/hello-cloud' }],
        },
      ]]),
    })
    const snapshot = createSourceSnapshot({ manualName: 'guides', buildEnv: 'uat', docSourceDir: dir, records, routingContext })
    assert.deepEqual(snapshot.navigation_records[0].targets, ['zilliz.paas'])
    assert.deepEqual(snapshot.records[0].publish_targets, ['zilliz.paas'])
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('Guides navigation_records derive targets and output_paths from localized_page.publish rather than raw Feishu Targets', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-localized-nav-'))
  try {
    const localizedUrl = 'https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/hello-zh-byoc'
    const records = [{
      record_id: 'rec-zh-byoc',
      base_table_id: 'tbl-1',
      base_table_name: 'Development',
      base_record_index: 0,
      fields: {
        Docs: { text: 'Hello ZH BYOC', link: localizedUrl },
        Slug: 'hello-zh-byoc',
        Targets: ['Zilliz.SaaS'],
        Progress: 'Draft',
        'Placement Type': 'canonical',
      },
    }]
    const { createLocalizedRoutingContext } = require('./localizedPageRouting')
    const routingContext = createLocalizedRoutingContext({
      site: 'zh-CN',
      records,
      availablePages: ['hello-zh-byoc'],
      localizedInputsByPageUrl: new Map([[
        'tutorials/development/hello-zh-byoc',
        {
          locale: 'zh-CN',
          group: 'guides',
          page: 'hello-zh-byoc',
          page_url: 'tutorials/development/hello-zh-byoc',
          record: 'generated/zh-CN/manifests/localized-pages/guides/hello-zh-byoc.json',
          inputs_sha256: 'b'.repeat(64),
          publish: [{ manual: 'guides-byoc', path: 'tutorials/hello-zh-byoc' }],
        },
      ]]),
    })
    const snapshot = createSourceSnapshot({ manualName: 'guides', buildEnv: 'uat', docSourceDir: dir, records, routingContext })
    assert.deepEqual(snapshot.navigation_records[0].targets, ['zilliz.paas'])
    assert.deepEqual(snapshot.records[0].publish_targets, ['zilliz.paas'])
    assert.deepEqual(snapshot.records[0].output_paths, ['content/zh-CN/byoc/tutorials/hello-zh-byoc.md'])
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
