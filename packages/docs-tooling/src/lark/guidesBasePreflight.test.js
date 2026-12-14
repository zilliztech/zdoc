'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')
const {validateGuidesBasePreflight} = require('./guidesBasePreflight')
const {createRoutingContext} = require('./sharedPageRouting')

function canonical(overrides = {}) {
  return {
    record_id: 'record-1', base_table_id: 'table-1', base_table_name: '从这里开始', base_record_index: 0,
    fields: {
      'Placement Type': 'canonical', Progress: 'Draft', Slug: 'intro', Targets: ['zilliz.saas'],
      Docs: {text: 'Intro', link: 'https://zilliverse.feishu.cn/wiki/token-1'},
    },
    ...overrides,
  }
}

test('Guides Base preflight validates table mappings and publishable records before source fetch', () => {
  assert.deepEqual(validateGuidesBasePreflight({
    site: 'zh-CN', tables: [{table_id: 'table-1', name: '从这里开始'}], records: [canonical()],
  }), {tables: 1, records: 1})
})

test('Guides Base preflight rejects render blockers available from Base metadata', () => {
  assert.throws(() => validateGuidesBasePreflight({
    site: 'zh-CN', tables: [{table_id: 'table-1', name: '未知表格'}], records: [canonical()],
  }), /slug mapping/)
  assert.throws(() => validateGuidesBasePreflight({
    site: 'zh-CN', tables: [{table_id: 'table-1', name: '从这里开始'}], records: [canonical({fields: {...canonical().fields, Slug: ''}})],
  }), /missing Slug/)
  assert.throws(() => validateGuidesBasePreflight({
    site: 'zh-CN', tables: [{table_id: 'table-1', name: '从这里开始'}], records: [canonical({fields: {...canonical().fields, Targets: ['unknown']}})],
  }), /unsupported publish target/)
})

for (const fixture of [
  {site: 'en', tableName: 'Get Started'},
  {site: 'zh-CN', tableName: '从这里开始'},
]) {
  test(`Guides Base preflight requires section Slug for ${fixture.site}`, () => {
    assert.throws(() => validateGuidesBasePreflight({
      site: fixture.site,
      tables: [{table_id: 'table-1', name: fixture.tableName}],
      records: [{
        record_id: 'section-1', base_table_id: 'table-1', base_table_name: fixture.tableName, base_record_index: 0,
        fields: {'Placement Type': 'section', Labels: 'Section', Slug: ''},
      }],
    }), new RegExp([
      'section is missing Slug',
      `Site: ${fixture.site}`,
      `Table: ${fixture.tableName}`,
      'Record: section-1',
      'Title: Section',
      'Field: Slug',
      'How to fix: Set a stable English kebab-case Slug',
    ].join('[\\s\\S]*')))
  })

  test(`Guides Base preflight requires ref target canonical for ${fixture.site}`, () => {
    const ref = {
      record_id: 'ref-1', base_table_id: 'table-1', base_table_name: fixture.tableName, base_record_index: 1,
      fields: {'Placement Type': 'ref', Labels: 'Reference', Slug: 'reference', 'Ref Target Doc': 'missing-token'},
    }
    assert.throws(() => validateGuidesBasePreflight({
      site: fixture.site,
      tables: [{table_id: 'table-1', name: fixture.tableName}],
      records: [canonical({base_table_name: fixture.tableName}), ref],
    }), new RegExp([
      'ref must resolve to exactly one canonical record',
      `Site: ${fixture.site}`,
      `Table: ${fixture.tableName}`,
      'Record: ref-1',
      'Title: Reference',
      'Field: Ref Target Doc',
      'Current value: missing-token',
      'How to fix:',
    ].join('[\\s\\S]*')))
  })

  test(`Guides Base preflight resolves URL ref target canonical for ${fixture.site}`, () => {
    const target = canonical({base_table_name: fixture.tableName})
    const ref = {
      record_id: 'ref-1', base_table_id: 'table-1', base_table_name: fixture.tableName, base_record_index: 1,
      fields: {
        'Placement Type': 'ref', Labels: 'Reference', Slug: 'reference',
        'Ref Target Doc': {text: 'Intro', link: 'https://zilliverse.feishu.cn/wiki/token-1'},
      },
    }
    assert.deepEqual(validateGuidesBasePreflight({
      site: fixture.site,
      tables: [{table_id: 'table-1', name: fixture.tableName}],
      records: [target, ref],
    }), {tables: 1, records: 2})
  })

  test(`Guides Base preflight resolves anchored ref target canonical for ${fixture.site}`, () => {
    const target = canonical({base_table_name: fixture.tableName})
    const ref = {
      record_id: 'ref-anchor', base_table_id: 'table-1', base_table_name: fixture.tableName, base_record_index: 1,
      fields: {
        'Placement Type': 'ref', Labels: 'Install',
        'Ref Target Doc': {text: 'Intro', link: 'https://zilliverse.feishu.cn/wiki/token-1#install'},
      },
    }
    assert.deepEqual(validateGuidesBasePreflight({
      site: fixture.site,
      tables: [{table_id: 'table-1', name: fixture.tableName}],
      records: [target, ref],
    }), {tables: 1, records: 2})
  })
}

test('Guides Base preflight resolves ref to a cut-over cloud page via pending legacy alias', () => {
  const cutOverTarget = canonical({
    base_table_name: 'Get Started',
    fields: {
      'Placement Type': 'canonical', Progress: 'Draft', Slug: 'intro', Targets: ['zilliz.saas'],
      Docs: {text: 'Intro', link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/intro'},
    },
  })
  const ref = {
    record_id: 'ref-1', base_table_id: 'table-1', base_table_name: 'Get Started', base_record_index: 1,
    fields: {
      'Placement Type': 'ref', Labels: 'Reference',
      'Ref Target Doc': {text: 'Intro', link: 'https://zilliverse.feishu.cn/wiki/pending-token'},
    },
  }
  const tables = [{table_id: 'table-1', name: 'Get Started'}]
  const records = [cutOverTarget, ref]

  // Without the pending alias the cut-over record owns no Feishu token and the ref fails.
  assert.throws(() => validateGuidesBasePreflight({
    site: 'en', tables, records,
    routingContext: createRoutingContext({site: 'en', records, tables, availableCloudPages: new Set(['intro'])}),
  }), /ref must resolve to exactly one canonical record/)

  // With the pending alias derived from the pinned page.yaml the ref resolves to
  // the cut-over canonical before the activation run writes the active registry.
  const routingContext = createRoutingContext({
    site: 'en', records, tables,
    availableCloudPages: new Set(['intro']),
    pendingLegacyAliases: new Map([['pending-token', 'tutorials/get-started/intro']]),
  })
  assert.deepEqual(validateGuidesBasePreflight({
    site: 'en', tables, records, routingContext,
  }), {tables: 1, records: 2})
})

test('Guides Base preflight keeps the multiple-owners guard ahead of a pending claim', () => {
  const liveFeishuTarget = canonical({
    base_table_name: 'Get Started',
    fields: {
      'Placement Type': 'canonical', Progress: 'Draft', Slug: 'intro', Targets: ['zilliz.saas'],
      Docs: {text: 'Intro', link: 'https://zilliverse.feishu.cn/wiki/pending-token'},
    },
  })
  const cutOverTarget = canonical({
    record_id: 'record-2', base_record_index: 1,
    base_table_name: 'Get Started',
    fields: {
      'Placement Type': 'canonical', Progress: 'Draft', Slug: 'intro-cloud', Targets: ['zilliz.saas'],
      Docs: {text: 'Intro Cloud', link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/intro-cloud'},
    },
  })
  const ref = {
    record_id: 'ref-1', base_table_id: 'table-1', base_table_name: 'Get Started', base_record_index: 2,
    fields: {
      'Placement Type': 'ref', Labels: 'Reference',
      'Ref Target Doc': {text: 'Intro', link: 'https://zilliverse.feishu.cn/wiki/pending-token'},
    },
  }
  const tables = [{table_id: 'table-1', name: 'Get Started'}]
  const records = [liveFeishuTarget, cutOverTarget, ref]
  const routingContext = createRoutingContext({
    site: 'en', records, tables,
    availableCloudPages: new Set(['intro-cloud']),
    pendingLegacyAliases: new Map([['pending-token', 'tutorials/get-started/intro-cloud']]),
  })
  assert.throws(() => validateGuidesBasePreflight({
    site: 'en', tables, records, routingContext,
  }), /multiple canonical records own Feishu document pending-token/)
})

test('Guides Base preflight fails on conflicting pending legacy aliases', () => {
  const cutOverTarget = canonical({
    base_table_name: 'Get Started',
    fields: {
      'Placement Type': 'canonical', Progress: 'Draft', Slug: 'intro', Targets: ['zilliz.saas'],
      Docs: {text: 'Intro', link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/intro'},
    },
  })
  const tables = [{table_id: 'table-1', name: 'Get Started'}]
  const records = [cutOverTarget]
  const routingContext = createRoutingContext({
    site: 'en', records, tables,
    availableCloudPages: new Set(['intro']),
    pendingLegacyAliasConflicts: [{token: 'pending-token', page_urls: ['tutorials/get-started/intro', 'tutorials/get-started/intro-copy']}],
  })
  assert.throws(() => validateGuidesBasePreflight({
    site: 'en', tables, records, routingContext,
  }), /CLOUD_PENDING_ALIAS_CONFLICT[\s\S]*claimed by multiple cloud pages/)
})

test('Guides Base preflight requires an explicit placement type with repair guidance', () => {
  const record = canonical({fields: {...canonical().fields}})
  delete record.fields['Placement Type']
  assert.throws(() => validateGuidesBasePreflight({
    site: 'en', tables: [{table_id: 'table-1', name: 'Get Started'}], records: [record],
  }), /Placement Type[\s\S]*Record: record-1[\s\S]*How to fix:/)
})

test('Guides Base preflight rejects duplicate canonical ownership with repair guidance', () => {
  assert.throws(() => validateGuidesBasePreflight({
    site: 'en', tables: [{table_id: 'table-1', name: 'Get Started'}], records: [
      canonical(),
      canonical({record_id: 'record-2', base_record_index: 1, fields: {...canonical().fields, Slug: 'intro-copy'}}),
    ],
  }), /multiple canonical[\s\S]*token-1[\s\S]*How to fix:/)
})

test('Guides Base preflight treats non-Feishu section Docs as empty', () => {
  assert.doesNotThrow(() => validateGuidesBasePreflight({
    site: 'en', tables: [{table_id: 'table-1', name: 'Get Started'}], records: [{
      record_id: 'section-1', base_table_id: 'table-1', base_table_name: 'Get Started', base_record_index: 0,
      fields: {'Placement Type': 'section', Labels: 'Section', Slug: 'section', Docs: {text: 'Section', link: 'https://example.com/not-feishu'}},
    }],
  }))
})

test('Guides Base preflight accepts CURRENT, NEXT, and RETIRE-IN-NEXT release channels', () => {
  for (const releaseChannel of ['CURRENT', 'NEXT', 'RETIRE-IN-NEXT', 'current', 'next', 'retire-in-next', '']) {
    assert.doesNotThrow(() => validateGuidesBasePreflight({
      site: 'en', tables: [{table_id: 'table-1', name: 'Get Started'}], records: [
        canonical({fields: {...canonical().fields, 'Release Channel': releaseChannel}}),
      ],
    }), `Release Channel ${releaseChannel || '(empty)'} should be accepted`)
  }
})

test('Guides Base preflight rejects unsupported release channel values with repair guidance', () => {
  assert.throws(() => validateGuidesBasePreflight({
    site: 'en', tables: [{table_id: 'table-1', name: 'Get Started'}], records: [
      canonical({fields: {...canonical().fields, 'Release Channel': 'beta'}}),
    ],
  }), /Release Channel[\s\S]*Current value: beta[\s\S]*How to fix:/)
})

test('zh-CN Base preflight rejects duplicate localized_page.publish paths across localized pages and Feishu rows while sparing legacy pages', () => {
  const { createLocalizedRoutingContext } = require('./localizedPageRouting')
  const pageUrlA = 'tutorials/get-started/zh-a'
  const pageUrlB = 'tutorials/get-started/zh-b'
  const pageA = {
    record_id: 'rec-zh-a',
    base_table_id: 'table-1',
    base_table_name: '从这里开始',
    base_record_index: 0,
    fields: {
      'Placement Type': 'canonical',
      Progress: 'Draft',
      Slug: 'zh-a',
      Targets: ['zilliz.saas'],
      Docs: { text: 'ZH A', link: 'https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/zh-a' },
    },
  }
  const pageB = {
    record_id: 'rec-zh-b',
    base_table_id: 'table-1',
    base_table_name: '从这里开始',
    base_record_index: 1,
    fields: {
      'Placement Type': 'canonical',
      Progress: 'Draft',
      Slug: 'zh-b',
      Targets: ['zilliz.saas'],
      Docs: { text: 'ZH B', link: 'https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/zh-b' },
    },
  }

  // Two localized pages claiming identical (guides, custom/dup) fail with OWNERSHIP_DUPLICATE_PATH
  const dupCtx = createLocalizedRoutingContext({
    site: 'zh-CN',
    records: [pageA, pageB],
    availablePages: ['zh-a', 'zh-b'],
    publishByPageId: new Map([
      ['zh-a', [{ manual: 'guides', path: 'custom/dup' }]],
      ['zh-b', [{ manual: 'guides', path: 'custom/dup' }]],
    ]),
  })
  assert.throws(
    () => validateGuidesBasePreflight({
      site: 'zh-CN',
      tables: [{ table_id: 'table-1', name: '从这里开始' }],
      records: [pageA, pageB],
      routingContext: dupCtx,
    }),
    /OWNERSHIP_DUPLICATE_PATH/,
  )

  // Localized publish colliding with a Feishu canonical output fails with OWNERSHIP_DUPLICATE_PATH
  const feishuCollision = canonical({
    record_id: 'rec-feishu-collision',
    base_record_index: 1,
    fields: {
      'Placement Type': 'canonical',
      Progress: 'Draft',
      Slug: 'intro',
      Targets: ['zilliz.saas'],
      Docs: { text: 'Intro', link: 'https://zilliverse.feishu.cn/wiki/token-1' },
    },
  })
  const feishuCollisionCtx = createLocalizedRoutingContext({
    site: 'zh-CN',
    records: [pageA, feishuCollision],
    availablePages: ['zh-a'],
    publishByPageId: new Map([
      ['zh-a', [{ manual: 'guides', path: 'tutorials/get-started/intro' }]],
    ]),
  })
  assert.throws(
    () => validateGuidesBasePreflight({
      site: 'zh-CN',
      tables: [{ table_id: 'table-1', name: '从这里开始' }],
      records: [pageA, feishuCollision],
      routingContext: feishuCollisionCtx,
    }),
    /OWNERSHIP_DUPLICATE_PATH/,
  )

  // Legacy localized pages without publish remain unaffected
  const legacyCtx = createLocalizedRoutingContext({
    site: 'zh-CN',
    records: [pageA, pageB],
    availablePages: ['zh-a', 'zh-b'],
  })
  assert.deepEqual(
    validateGuidesBasePreflight({
      site: 'zh-CN',
      tables: [{ table_id: 'table-1', name: '从这里开始' }],
      records: [pageA, pageB],
      routingContext: legacyCtx,
    }),
    { tables: 1, records: 2 },
  )
  void pageUrlA
  void pageUrlB
})
