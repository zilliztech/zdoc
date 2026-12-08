'use strict'

const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const { buildGuidesTableMatrix } = require('./guides-tables')

const TABLES = [
  ['deployment', 'Deployment', ['zilliz.paas']],
  ['get-started', 'Get Started', ['zilliz.saas', 'zilliz.paas']],
  ['development', 'Development', ['zilliz.saas', 'zilliz.paas']],
  ['management', 'Management', ['zilliz.saas', 'zilliz.paas']],
  ['client-libraries', 'Client Libraries', ['zilliz.saas', 'zilliz.paas']],
  ['tools', 'Tools', ['zilliz.saas', 'zilliz.paas']],
  ['ai-models', 'AI Models', ['zilliz.saas']],
  ['architecture', 'Architecture', ['zilliz.saas', 'zilliz.paas']],
]

function snapshot(extra = []) {
  return {
    schema_version: 3,
    manual: 'guides',
    navigation_records: [
      ...TABLES.flatMap(([tableId, tableName, targets]) => targets.map((target, index) => ({
        record_id: `${tableId}-${index}`,
        table_id: tableId,
        table_name: tableName,
        placement_type: 'canonical',
        progress: 'Draft',
        targets: [target],
      }))),
      { record_id: 'solution-section', table_id: 'solution', table_name: 'Solution', placement_type: 'section', progress: '', targets: [] },
      ...extra,
    ],
    table_digests: {},
  }
}

test('full Guides matrix contains the current 14 publishable target/table combinations', () => {
  const matrix = buildGuidesTableMatrix({ site: 'en', plan: { mode: 'full', affected_tables: TABLES.map(([id]) => id) }, snapshot: snapshot() })
  assert.equal(matrix.length, 14)
  assert.deepEqual(matrix.filter(item => item.table_name === 'Client Libraries').map(item => item.target), ['zilliz.paas', 'zilliz.saas'])
  assert.deepEqual(matrix.filter(item => item.table_name === 'Tools').map(item => item.target), ['zilliz.paas', 'zilliz.saas'])
  assert.equal(matrix.some(item => item.table_name === 'Solution'), false)
  assert.equal(matrix.every(item => item.cleanup === false), true)
  assert.equal(matrix.every(item => item.site === 'en'), true)
})

test('forced full recovery renders all current tables when the incremental cache delta is empty', () => {
  const matrix = buildGuidesTableMatrix({
    site: 'en',
    plan: { mode: 'incremental', affected_tables: [], previous_table_targets: {} },
    snapshot: snapshot(),
    forceFull: true,
  })

  assert.equal(matrix.length, 14)
  assert.deepEqual(new Set(matrix.map(entry => entry.table_id)), new Set(TABLES.map(([tableId]) => tableId)))
})

test('incremental matrix adds newly targeted canonical and ignores empty Progress canonical', () => {
  const current = snapshot([
    { record_id: 'solution-page', table_id: 'solution', table_name: 'Solution', placement_type: 'canonical', progress: 'Draft', targets: ['zilliz.saas'] },
    { record_id: 'hidden-page', table_id: 'hidden', table_name: 'Hidden', placement_type: 'canonical', progress: '', targets: ['zilliz.saas'] },
  ])
  const matrix = buildGuidesTableMatrix({ site: 'en', plan: { mode: 'incremental', affected_tables: ['solution', 'hidden'] }, snapshot: current })
  assert.deepEqual(matrix, [{ site: 'en', table_id: 'solution', table_name: 'Solution', table_slug: 'solution', target: 'zilliz.saas', target_name: 'saas', cleanup: false }])
})

test('incremental matrix emits one cleanup entry after the last canonical target is deleted', () => {
  const matrix = buildGuidesTableMatrix({
    site: 'en',
    plan: {
      mode: 'incremental',
      affected_tables: ['tools'],
      previous_table_targets: { tools: ['zilliz.saas'] },
      previous_table_names: { tools: 'Tools' },
    },
    snapshot: {
      schema_version: 3,
      manual: 'guides',
      navigation_records: [{ record_id: 'tools-section', table_id: 'tools', table_name: 'Tools', placement_type: 'section', progress: '', targets: [] }],
      table_digests: {},
    },
  })
  assert.deepEqual(matrix, [{ site: 'en', table_id: 'tools', table_name: 'Tools', table_slug: 'tools', target: 'zilliz.saas', target_name: 'saas', cleanup: true }])
})

test('full matrix also cleans a table removed entirely since the previous snapshot', () => {
  const matrix = buildGuidesTableMatrix({
    site: 'en',
    plan: { mode: 'full', previous_table_targets: { removed: ['zilliz.paas'] }, previous_table_names: { removed: 'Removed Table' } },
    snapshot: snapshot(),
  })
  assert.deepEqual(matrix.find(item => item.table_id === 'removed'), {
    site: 'en', table_id: 'removed', table_name: 'Removed Table', table_slug: 'removed-table',
    target: 'zilliz.paas', target_name: 'byoc', cleanup: true,
  })
})

test('incremental matrix ignores an affected table with no current or previous targets', () => {
  const matrix = buildGuidesTableMatrix({
    site: 'en',
    plan: { mode: 'incremental', affected_tables: ['empty'] },
    snapshot: {
      schema_version: 3,
      manual: 'guides',
      navigation_records: [],
      table_digests: {},
    },
  })
  assert.deepEqual(matrix, [])
})

test('Chinese Guides matrix renders Tools as part of the regular Cloud and BYOC Guides tables', () => {
  const matrix = buildGuidesTableMatrix({
    site: 'zh-CN',
    plan: {
      mode: 'incremental',
      affected_tables: ['tools', 'removed'],
      previous_table_targets: {
        tools: ['zilliz.saas', 'zilliz.paas'],
        removed: ['zilliz.paas'],
      },
      previous_table_names: {
        tools: '工具',
        removed: 'Removed Table',
      },
    },
    snapshot: {
      schema_version: 3,
      manual: 'guides',
      navigation_records: [],
      table_digests: {},
    },
  })

  assert.deepEqual(matrix, [
    {
      site: 'zh-CN', table_id: 'removed', table_name: 'Removed Table', table_slug: 'removed-table',
      target: 'zilliz.paas', target_name: 'byoc', cleanup: true,
    },
    {
      site: 'zh-CN', table_id: 'tools', table_name: '工具', table_slug: 'tools',
      target: 'zilliz.paas', target_name: 'byoc', cleanup: true,
    },
    {
      site: 'zh-CN', table_id: 'tools', table_name: '工具', table_slug: 'tools',
      target: 'zilliz.saas', target_name: 'saas', cleanup: true,
    },
  ])
})

test('Chinese Guides matrix uses the corresponding English table name slugs', () => {
  const chineseTables = [
    ['tbl-start', '从这里开始', 'get-started'],
    ['tbl-development', '开发指南', 'development'],
    ['tbl-management', '运维指南', 'management'],
    ['tbl-clients', '客户端参考', 'client-libraries'],
    ['tbl-models', 'AI 模型', 'ai-models'],
  ]
  const current = {
    schema_version: 3,
    manual: 'guides',
    navigation_records: chineseTables.map(([tableId, tableName], index) => ({
      record_id: `record-${index}`,
      table_id: tableId,
      table_name: tableName,
      placement_type: 'canonical',
      progress: 'Draft',
      targets: ['zilliz.saas'],
    })),
    table_digests: {},
  }
  const matrix = buildGuidesTableMatrix({site: 'zh-CN', plan: {mode: 'full'}, snapshot: current})
  assert.deepEqual(new Map(matrix.map(entry => [entry.table_name, entry.table_slug])), new Map(
    chineseTables.map(([, tableName, tableSlug]) => [tableName, tableSlug]),
  ))
})

test('Chinese Guides matrix fails before render when a table has no English slug mapping', () => {
  assert.throws(() => buildGuidesTableMatrix({
    site: 'zh-CN',
    plan: {mode: 'full'},
    snapshot: {
      schema_version: 3,
      manual: 'guides',
      navigation_records: [{
        record_id: 'unknown-0', table_id: 'tbl-unknown', table_name: '未知表格',
        placement_type: 'canonical', progress: 'Draft', targets: ['zilliz.saas'],
      }],
      table_digests: {},
    },
  }), /Missing English Guides table slug mapping for Chinese table/)
})

test('matrix CLI rejects a missing or unsupported site with a clear contract error', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'guides-table-site-cli-'))
  try {
    const planFile = path.join(directory, 'plan.json')
    const snapshotFile = path.join(directory, 'snapshot.json')
    fs.writeFileSync(planFile, JSON.stringify({ mode: 'incremental', affected_tables: [] }))
    fs.writeFileSync(snapshotFile, JSON.stringify(snapshot()))
    const script = path.join(__dirname, 'guides-tables.js')

    const missing = spawnSync(process.execPath, [script, 'matrix', '--plan', planFile, '--snapshot', snapshotFile], { encoding: 'utf8' })
    assert.notEqual(missing.status, 0)
    assert.match(missing.stderr, /--site, --plan, and --snapshot are required/)

    const unsupported = spawnSync(process.execPath, [script, 'matrix', '--site', 'fr', '--plan', planFile, '--snapshot', snapshotFile], { encoding: 'utf8' })
    assert.notEqual(unsupported.status, 0)
    assert.match(unsupported.stderr, /Guides table matrix site must be en or zh-CN/)
  } finally {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

test('requested plans build the matrix from rebuild entries and reject full expansion', () => {
  const requestedPlan = {
    schema_version: 1,
    manual: 'guides',
    site: 'en',
    mode: 'incremental',
    selection_mode: 'requested',
    affected_tables: ['deployment'],
    table_rebuilds: [{
      table_id: 'deployment',
      scope: 'full-table',
      reasons: ['requested document'],
      current_targets: ['zilliz.paas'],
      previous_targets: ['zilliz.paas'],
      cleanup: false,
    }],
    previous_table_targets: { deployment: ['zilliz.paas'] },
  }

  const matrix = buildGuidesTableMatrix({ site: 'en', plan: requestedPlan, snapshot: snapshot() })
  assert.deepEqual(matrix.map(entry => entry.table_id), ['deployment'])
  assert.deepEqual(matrix.map(entry => entry.target), ['zilliz.paas'])
  assert.equal(matrix[0].table_slug, 'deployment')
  assert.equal(matrix[0].cleanup, false)

  assert.throws(
    () => buildGuidesTableMatrix({ site: 'en', plan: requestedPlan, snapshot: snapshot(), forceFull: true }),
    /must not expand into a full table matrix/,
  )
  const mismatched = { ...requestedPlan, affected_tables: ['deployment', 'get-started'] }
  assert.throws(
    () => buildGuidesTableMatrix({ site: 'en', plan: mismatched, snapshot: snapshot() }),
    /must match the affected table closure exactly/,
  )
})

test('localized-page currentOwnership derives targets from localized_page.publish rather than raw Feishu Targets', () => {
  const localizedSnap = {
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
          page_url: 'tutorials/development/zh-byoc-only',
          record: 'generated/zh-CN/manifests/localized-pages/guides/zh-byoc-only.json',
          publish: [{ manual: 'guides-byoc', path: 'tutorials/byoc/zh-byoc-only' }],
        },
      },
      {
        record_id: 'rec-zh-legacy',
        source_kind: 'localized-page',
        localized_page: {
          locale: 'zh-CN',
          group: 'guides',
          page: 'zh-legacy',
          page_url: 'tutorials/ai-models/zh-legacy',
          record: 'generated/zh-CN/manifests/localized-pages/guides/zh-legacy.json',
        },
      },
    ],
    navigation_records: [
      {
        record_id: 'rec-zh-byoc',
        table_id: 'tbl-dev',
        table_name: '开发指南',
        placement_type: 'canonical',
        progress: 'Draft',
        targets: ['zilliz.saas'],
      },
      {
        record_id: 'rec-zh-legacy',
        table_id: 'tbl-ai',
        table_name: 'AI 模型',
        placement_type: 'canonical',
        progress: 'Draft',
        targets: ['zilliz.saas'],
      },
    ],
    table_digests: {},
  }
  const matrix = buildGuidesTableMatrix({
    site: 'zh-CN',
    plan: { mode: 'incremental', affected_tables: ['tbl-dev', 'tbl-ai'] },
    snapshot: localizedSnap,
  })
  assert.deepEqual(
    matrix.filter(item => item.table_id === 'tbl-dev').map(item => [item.target, item.cleanup]),
    [['zilliz.paas', false]],
  )
  assert.deepEqual(
    matrix.filter(item => item.table_id === 'tbl-ai').map(item => [item.target, item.cleanup]),
    [['zilliz.saas', false]],
  )
})
