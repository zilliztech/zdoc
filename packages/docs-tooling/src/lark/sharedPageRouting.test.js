'use strict'
const assert = require('node:assert/strict')
const {test} = require('node:test')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {canonicalRecordsFrom, buildCanonicalMap} = require('./canonicalLinkAuditor')
const {createSourceSnapshot, validateCandidateSnapshot, createGuidesNavigationState} = require('./sourceSnapshot')
const {planIncrementalFetch} = require('./incrementalFetchPlanner')
const {planRequestedGuidesFetch} = require('./requestedGuidesFetchPlanner')
const link = 'https://github.com/zilliztech/zdoc/tree/master/shared-docs/guides/pages/example'
const digest = 'a'.repeat(64)
function row(id = 'rec-shared', docs = link, table = 'tbl') {
  return {record_id: id, base_table_id: table, base_table_name: 'Development', fields: {
    Docs: {link: docs, text: id}, 'Placement Type': 'canonical', Slug: id, Progress: 'Draft',
  }}
}
function context(records, extra = {}) {
  return require('./sharedPageRouting').createRoutingContext({records, availablePages: ['guides/example'],
    sharedInputsByRecordId: new Map([['rec-shared', {group: 'guides', page: 'example', inputs_sha256: digest,
      record: 'generated/en/manifests/shared-pages/guides/example.json'}]]), ...extra})
}
function temporary(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shared-routing-'))
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}))
  return dir
}
test('canonical membership never treats a Git directory or arbitrary URL as a Feishu token', () => {
  const records = canonicalRecordsFrom([row(), row('invalid', 'https://example.com/docs/page')])
  assert.equal(records.length, 2)
  assert.equal(records[0].doc_token, null)
  assert.equal(records[1].doc_token, null)
  assert.equal(records[1].routing_error.code, 'OWNERSHIP_CONFIG_MISSING')
})
test('[9-3][OWNERSHIP_REVERTED] routing preflight returns page failures and refuses active Feishu reversion', () => {
  const routing = context([row(), row('bad', 'https://example.com/page')])
  assert.equal(routing.routesByRecordId.get('rec-shared').kind, 'shared-page')
  assert.equal(routing.errors[0].record_id, 'bad')
  assert.throws(() => context([row('rec-shared', 'https://zilliverse.feishu.cn/wiki/old')], {
    active: {schema_version: 1, pages: [{page: 'example', record: 'rec-shared', feishu_token: 'old', anchors: {}, activated_in: '123'}]},
  }), {code: 'OWNERSHIP_REVERTED'})
  const failed = context([row('rec-shared', 'https://example.com/invalid')], {
    previousSnapshot: {records: [{record_id: 'rec-shared', doc_token: 'old'}]},
  })
  assert.equal(failed.aliasesByToken.get('old'), 'rec-shared')
})
test('consumers preserve an invalid active-page decision even when the new directory exists', () => {
  const routing = require('./sharedPageRouting')
  const records = [row('rec-shared', link.replace('/example', '/new-page'))]
  const routingContext = context(records, {availablePages: ['guides/new-page'],
    active: {schema_version: 1, pages: [{page: 'old-page', record: 'rec-shared', feishu_token: 'old', anchors: {}, activated_in: '123'}]},
    sharedInputsByRecordId: new Map([['rec-shared', {group: 'guides', page: 'new-page', inputs_sha256: digest,
      record: routing.sharedReceiptPath('guides', 'new-page')}]]),
  })
  assert.equal(routingContext.routesByRecordId.get('rec-shared').kind, 'invalid')
  assert.deepEqual(routing.routeForRecord(records[0], routingContext), routingContext.routesByRecordId.get('rec-shared'))
  for (const record of [canonicalRecordsFrom(records, {routingContext})[0], createGuidesNavigationState(records, {routingContext}).navigationRecords[0]]) {
    assert.equal(record.routing_error.code, 'OWNERSHIP_CONFIG_MISSING')
    assert.equal(record.source_kind, undefined)
  }
})
test('routing decisions cannot be reused after inspected Docs bytes change', () => {
  const {routeForRecord} = require('./sharedPageRouting')
  const records = [row()]
  const routingContext = context(records, {availablePages: ['guides/example', 'guides/new-page'],
    active: {schema_version: 1, pages: [{page: 'example', record: 'rec-shared', feishu_token: 'old', anchors: {}, activated_in: '123'}]},
  })
  assert.equal(routeForRecord(records[0], routingContext).kind, 'shared-page')
  records[0].fields.Docs.link = link.replace('/example', '/new-page')
  assert.equal(routeForRecord(records[0], routingContext).code, 'OWNERSHIP_CONFIG_MISSING')
  records[0].fields.Docs.link = 'https://zilliverse.feishu.cn/wiki/old'
  assert.throws(() => routeForRecord(records[0], routingContext), {code: 'OWNERSHIP_REVERTED'})
  const feishu = [row('feishu', 'https://zilliverse.feishu.cn/wiki/before')]
  const feishuContext = context(feishu)
  feishu[0].fields.Docs.link = 'https://zilliverse.feishu.cn/wiki/after'
  const projected = canonicalRecordsFrom(feishu, {routingContext: feishuContext})[0]
  assert.equal(projected.doc_token, null)
  assert.equal(projected.routing_error.code, 'OWNERSHIP_CONFIG_MISSING')
})
test('scraper retains the invalid route instead of a cached title-matched Feishu body', async t => {
  const Scraper = require('./larkDocScraper')
  const records = [row('rec-shared', link.replace('/example', '/new-page'))]
  const routingContext = context(records, {availablePages: ['guides/new-page'],
    active: {schema_version: 1, pages: [{page: 'old-page', record: 'rec-shared', feishu_token: 'old', anchors: {}, activated_in: '123'}]},
  })
  const dir = temporary(t)
  fs.writeFileSync(path.join(dir, 'cached.json'), JSON.stringify({node_token: 'old', title: 'rec-shared',
    blocks: {items: [{block_type: 1}, {block_type: 2}]}}))
  const scraper = new Scraper('root', 'base:*', 'wiki', dir)
  scraper.records = records
  scraper.base_tables = [{table_id: 'tbl', name: 'Development'}]
  scraper.routingContext = routingContext
  await scraper.__apply_base_navigation()
  const source = require('./larkSourceIndex').load(dir).find('base_record_id', 'rec-shared')
  assert.equal(source.routing_error.code, 'OWNERSHIP_CONFIG_MISSING')
  assert.equal(source.blocks, undefined)
  assert.equal(source.source_kind, undefined)
})
function guidesSnapshot(t) {
  const records = [row()]
  return createSourceSnapshot({manualName: 'guides', docSourceDir: temporary(t), records,
    buildEnv: 'uat', baseAppToken: 'base', routingContext: context(records)})
}
function pythonRecord(record) {
  return {...record, record_id: 'rec-python', doc_link: link.replace('/guides/', '/python/'),
    shared_page: {...record.shared_page, group: 'python', record: 'generated/en/manifests/shared-pages/python/example.json'}}
}
function schema2Snapshot({build_env, source_dir, base_app_token, generated_at}, manual, records) {
  return {schema_version: 2, manual, build_env, source_dir, base_app_token, generated_at, records}
}
test('shared snapshot variant is explicit, tokenless and strictly validated', t => {
  const snapshot = guidesSnapshot(t)
  assert.equal(snapshot.records[0].source_kind, 'shared-page')
  assert.equal(snapshot.records[0].doc_token, null)
  assert.equal(snapshot.records[0].node_metadata, null)
  assert.equal(snapshot.records[0].source_file, null)
  assert.deepEqual(snapshot.records[0].outgoing_tokens, [])
  assert.doesNotThrow(() => validateCandidateSnapshot(snapshot))
  assert.throws(() => validateCandidateSnapshot(schema2Snapshot(snapshot, 'rest', snapshot.records)), /Unsupported shared-docs group: rest/)
  assert.throws(() => validateCandidateSnapshot({...snapshot, manual: 'node', schema_version: 3}), /node.*schema 2|schema version must be 2/i)
  for (const patch of [{doc_token: 'fake'}, {source_hash: digest}, {shared_page: {...snapshot.records[0].shared_page, inputs_sha256: 'bad'}},
    {shared_page: {...snapshot.records[0].shared_page, record: '../receipt.json'}}, {outgoing_tokens: ['fake']}, {source_kind: 'unknown'}]) {
    assert.throws(() => validateCandidateSnapshot({...snapshot, records: [{...snapshot.records[0], ...patch}]}))
  }
})
test('a schema 2 snapshot accepts a matching Python shared record', t => {
  const snapshot = guidesSnapshot(t)
  assert.doesNotThrow(() => validateCandidateSnapshot(schema2Snapshot(snapshot, 'python', [pythonRecord(snapshot.records[0])])))
})
for (const [manual, group, mixed] of [
  ['python', 'guides', false], ['node', 'python', false], ['guides', 'python', false], ['guides', 'python', true],
]) {
  test(`${manual} rejects a ${group} record${mixed ? ' after a matching record' : ''}`, t => {
    const snapshot = guidesSnapshot(t)
    const [guides] = snapshot.records
    const foreign = group === 'guides' ? guides : pythonRecord(guides)
    const records = mixed ? [guides, foreign] : [foreign]
    const candidate = manual === 'guides' ? {...snapshot, records} : schema2Snapshot(snapshot, manual, records)
    assert.throws(() => validateCandidateSnapshot(candidate), /Shared snapshot group does not match manual/)
  })
}
for (const graph of ['current', 'baseline']) {
  test(`requested closure refuses a cross-table shared alias from ${graph} links before returning fetch tokens`, t => {
    const {canonicalTokenSet} = require('./incrementalFetchPlanner')
    const {expandRequestedClosure} = require('./requestedGuidesFetchPlanner')
    const records = [row('rec-shared', link, 'shared-table'), row('feishu', 'https://zilliverse.feishu.cn/wiki/feishu', 'feishu-table')]
    const routingContext = context(records, {
      active: {schema_version: 1, pages: [{page: 'example', record: 'rec-shared', feishu_token: 'old', anchors: {}, activated_in: '123'}]},
    })
    const nav = createGuidesNavigationState(records, {routingContext})
    const canonical = canonicalRecordsFrom(records, {routingContext})
    const previousSnapshot = {schema_version: 3, navigation_records: nav.navigationRecords, table_digests: nav.tableDigests,
      records: canonical.map(record => ({...record, placement_type: 'canonical', source_file: null, source_hash: null,
        node_metadata: null, outgoing_tokens: record.record_id === 'feishu' ? ['old'] : []}))}
    const source = {node_token: 'feishu', blocks: {items: [{block_type: 2, text: {elements: [{text_run: {
      content: 'Shared page', text_element_style: {link: {url: 'https://zilliverse.feishu.cn/wiki/old'}},
    }}]}}]}}
    const sourceByToken = graph === 'current' ? new Map([['feishu', source]]) : new Map()
    const refreshedTokens = graph === 'current' ? ['feishu'] : []
    const input = {requestedTokens: ['feishu'], sourceByToken, previousSnapshot, routingContext, refreshedTokens: new Set(refreshedTokens),
      canonicalTokens: canonicalTokenSet(canonical, sourceByToken)}
    assert.throws(() => expandRequestedClosure(input), error => error.code === 'REQUESTED_SCOPE_CONFLICT'
      && error.details.shared_records.includes('rec-shared'))
    assert.throws(() => planRequestedGuidesFetch({...input, site: 'en', records, docSourceDir: temporary(t), refreshedTokens}),
      {code: 'REQUESTED_SCOPE_CONFLICT'})
  })
}
test('Feishu to shared transition keeps record membership and schedules inbound tables without fetching the old token', t => {
  const records = [row(), row('rec-inbound', 'https://zilliverse.feishu.cn/wiki/inbound', 'inbound-table')]
  const routingContext = context(records)
  const navigation = createGuidesNavigationState(records, {routingContext})
  const previousSnapshot = {schema_version: 3, navigation_records: navigation.navigationRecords, table_digests: navigation.tableDigests, records: [
    {record_id: 'rec-shared', table_id: 'tbl', doc_token: 'old', title: 'rec-shared', slug: 'rec-shared', outgoing_tokens: []},
    {record_id: 'rec-inbound', table_id: 'inbound-table', doc_token: 'inbound', title: 'rec-inbound', slug: 'rec-inbound', outgoing_tokens: ['old']},
  ]}
  const plan = planIncrementalFetch({manualName: 'guides', records, previousSnapshot, docSourceDir: temporary(t), routingContext})
  assert.deepEqual(plan.removed_records, [])
  assert.deepEqual(plan.changed_tokens, [])
  assert.deepEqual(plan.expanded_tokens, ['inbound'])
  assert.deepEqual(plan.affected_tables, ['inbound-table', 'tbl'])
  assert.match(plan.changed_records[0].reasons.join(' '), /source ownership changed/)
})
test('shared input changes schedule the owning table without adding null fetch tokens', t => {
  const records = [row()]
  const routingContext = context(records)
  const navigation = createGuidesNavigationState(records, {routingContext})
  const previousSnapshot = {schema_version: 3, navigation_records: navigation.navigationRecords, table_digests: navigation.tableDigests,
    records: [{...canonicalRecordsFrom(records, {routingContext})[0], shared_page: {...routingContext.sharedInputsByRecordId.get('rec-shared'), inputs_sha256: 'b'.repeat(64)}}]}
  const plan = planIncrementalFetch({manualName: 'guides', records, previousSnapshot, docSourceDir: temporary(t), routingContext})
  assert.deepEqual(plan.changed_tokens, [])
  assert.deepEqual(plan.expanded_tokens, [])
  assert.deepEqual(plan.affected_tables, ['tbl'])
})
test('requested closure refuses a shared table and leaves unrelated shared records intact', t => {
  const records = [row(), row('feishu', 'https://zilliverse.feishu.cn/wiki/feishu')]
  const routingContext = context(records)
  const nav = createGuidesNavigationState(records, {routingContext})
  const previousSnapshot = {schema_version: 3, navigation_records: nav.navigationRecords, table_digests: nav.tableDigests,
    records: canonicalRecordsFrom(records, {routingContext}).map(r => ({...r, placement_type: 'canonical', source_file: null, source_hash: null, node_metadata: null, outgoing_tokens: []}))}
  const input = {site: 'en', records, previousSnapshot, docSourceDir: temporary(t), sourceByToken: new Map(),
    requestedTokens: ['feishu'], routingContext}
  assert.throws(() => planRequestedGuidesFetch(input), {code: 'REQUESTED_SCOPE_CONFLICT'})
  records[1].base_table_id = 'other'
  const otherNav = createGuidesNavigationState(records, {routingContext})
  previousSnapshot.navigation_records = otherNav.navigationRecords
  previousSnapshot.table_digests = otherNav.tableDigests
  previousSnapshot.records[1].table_id = 'other'
  const plan = planRequestedGuidesFetch(input)
  assert.deepEqual(plan.affected_tables, ['other'])
  assert.deepEqual(plan.scope_conflicts, [])
  const withoutBuildContext = planRequestedGuidesFetch({...input, routingContext: undefined})
  assert.deepEqual(withoutBuildContext.scope_conflicts, [])
  assert.deepEqual(withoutBuildContext.affected_tables, ['other'])
})
test('active and transition aliases resolve to their stable canonical owner', () => {
  const records = [row()]
  const routingContext = context(records, {previousSnapshot: {records: [{record_id: 'rec-shared', doc_token: 'old', obj_token: 'old-object'}]}})
  const maps = buildCanonicalMap(records, new Map(), {routingContext})
  assert.equal(maps.canonicalByRecordId.get('rec-shared').doc_token, null)
  assert.equal(maps.canonicalByToken.get('old-object').record_id, 'rec-shared')
  assert.equal(maps.canonicalByToken.has(null), false)
})

test('Base preflight accepts shared sources, resolves old-token refs and reports malformed Docs per page', () => {
  const {validateGuidesBasePreflight} = require('./guidesBasePreflight')
  const records = [row(), {record_id: 'ref', base_table_id: 'tbl', fields: {'Placement Type': 'ref', 'Ref Target Doc': 'old'}}]
  const routingContext = context(records, {previousSnapshot: {records: [{record_id: 'rec-shared', doc_token: 'old'}]}})
  assert.deepEqual(validateGuidesBasePreflight({site: 'en', tables: [{table_id: 'tbl', name: 'Development'}], records, routingContext}), {tables: 1, records: 2})
  const invalid = [row('bad', 'https://example.com')]
  const result = validateGuidesBasePreflight({site: 'en', tables: [{table_id: 'tbl', name: 'Development'}], records: invalid})
  assert.equal(result.routing_errors[0].code, 'OWNERSHIP_CONFIG_MISSING')
  const duplicate = [row(), row('rec-second')]
  assert.throws(() => validateGuidesBasePreflight({site: 'en', tables: [{table_id: 'tbl', name: 'Development'}], records: duplicate,
    routingContext: context(duplicate)}), /multiple canonical records own shared page/)
})
test('media and semantic projections recognize shared records and never download them through Feishu', t => {
  const records = [row()]
  const snapshot = createSourceSnapshot({manualName: 'guides', docSourceDir: temporary(t), records,
    buildEnv: 'uat', baseAppToken: 'base', routingContext: context(records)})
  const {sourceFilesForSnapshot} = require('../../../../scripts/docs-workflow/guides-media-prefetch')
  assert.deepEqual(sourceFilesForSnapshot(snapshot.source_dir, snapshot), [])
  const {semanticSourceProjection} = require('../../../../scripts/docs-workflow/guides-assembly-identity')
  const {semanticGuidesSnapshotProjection} = require('../../../../scripts/docs-workflow/guides-cache-save-decision')
  const a = semanticSourceProjection(snapshot)
  const b = semanticGuidesSnapshotProjection(snapshot)
  assert.deepEqual(a.records[0].shared_page, snapshot.records[0].shared_page)
  assert.deepEqual(b.records[0].shared_page, snapshot.records[0].shared_page)
  snapshot.records[0].shared_page.inputs_sha256 = 'c'.repeat(64)
  assert.notDeepEqual(semanticSourceProjection(snapshot), a)
  assert.notDeepEqual(semanticGuidesSnapshotProjection(snapshot), b)
  snapshot.records[0].source_file = 'fake.json'
  assert.throws(() => sourceFilesForSnapshot(snapshot.source_dir, snapshot))
})
test('scraper excludes shared URLs from wiki requests and preserves explicit canonical structure', async t => {
  const Scraper = require('./larkDocScraper')
  const records = [row()]
  const scraper = new Scraper('root', 'base:*', 'wiki', temporary(t))
  scraper.records = records
  scraper.base_tables = [{table_id: 'tbl', name: 'Development'}]
  scraper.routingContext = context(records, {previousSnapshot: {records: [{record_id: 'rec-shared', doc_token: 'old', obj_token: 'old-object'}]}})
  scraper.fetch_wiki_node = () => {throw new Error('Shared page must never request Feishu metadata')}
  assert.equal((await scraper.fetch_wiki_node_metadata(records)).size, 0)
  scraper.fetch_docx_metadata = () => {throw new Error('Shared aliases must never fetch Feishu bodies')}
  await scraper.__fetch_blocks({obj_token: 'old-object', obj_type: 'docx'})
  assert.equal(scraper.__doc_token(records[0].fields.Docs), null)
  await scraper.__apply_base_navigation()
  const source = require('./larkSourceIndex').load(scraper.doc_source_dir).find('base_record_id', 'rec-shared')
  assert.equal(source.source_kind, 'shared-page')
  assert.equal(source.base_placement_type, 'canonical')
  assert.equal(source.shared_page.inputs_sha256, digest)
})
test('[9-2] full wiki walk skips the legacy node of an activated record and keeps the frozen body', async t => {
  const Scraper = require('./larkDocScraper')
  const records = [row()]
  const scraper = new Scraper('root', 'base:*', 'wiki', temporary(t))
  scraper.records = records
  scraper.base_tables = [{table_id: 'tbl', name: 'Development'}]
  scraper.routingContext = context(records, {active: {schema_version: 1,
    pages: [{page: 'example', record: 'rec-shared', feishu_token: 'old', anchors: {}, activated_in: '123'}]}})
  const frozen = JSON.stringify({obj_type: 'docx', node_token: 'old-node', obj_token: 'old', title: 'Example',
    slug: 'example', blocks: {items: [{block_id: 'page', block_type: 1}], counts: 1}}, null, 2)
  fs.writeFileSync(path.join(scraper.doc_source_dir, 'old.json'), frozen)
  scraper.__slugify = () => {throw new Error('Legacy nodes of activated records must not be walked')}
  await scraper.__fetch_wiki_children({node_token: 'old-node', obj_token: 'old', obj_type: 'docx', title: 'Example', has_child: false})
  assert.equal(fs.readFileSync(path.join(scraper.doc_source_dir, 'old.json'), 'utf8'), frozen)
  assert.deepEqual(fs.readdirSync(scraper.doc_source_dir), ['old.json'])
})

test('docx block completeness fails closed for live documents but never for frozen shared legacies', t => {
  const Scraper = require('./larkDocScraper')
  const records = [row()]
  const dir = temporary(t)
  fs.writeFileSync(path.join(dir, 'old.json'), JSON.stringify({obj_type: 'docx', node_token: 'old-node', obj_token: 'old', title: 'Example'}))
  fs.writeFileSync(path.join(dir, 'broken.json'), JSON.stringify({obj_type: 'docx', node_token: 'broken-node', obj_token: 'broken',
    title: 'Broken', blocks: {items: [], counts: 0}}))
  const scraper = new Scraper('root', 'base:*', 'wiki', dir)
  scraper.records = records
  scraper.routingContext = context(records, {active: {schema_version: 1,
    pages: [{page: 'example', record: 'rec-shared', feishu_token: 'old', anchors: {}, activated_in: '123'}]}})
  assert.deepEqual(scraper.__docx_sources_missing_blocks(), ['  - broken.json (Broken)'])
  const withoutRouting = new Scraper('root', 'base:*', 'wiki', dir)
  const unwaived = withoutRouting.__docx_sources_missing_blocks().join('\n')
  assert.match(unwaived, /old\.json \(Example\)/)
  assert.match(unwaived, /broken\.json \(Broken\)/)
})

test('drive walk skips the legacy document of an activated record and keeps the frozen body', async t => {
  const Scraper = require('./larkDocScraper')
  const records = [row()]
  const scraper = new Scraper('root', 'base:*', 'drive', temporary(t))
  scraper.records = records
  scraper.base_tables = [{table_id: 'tbl', name: 'Development'}]
  scraper.routingContext = context(records, {active: {schema_version: 1,
    pages: [{page: 'example', record: 'rec-shared', feishu_token: 'old', anchors: {}, activated_in: '123'}]}})
  const frozen = JSON.stringify({type: 'docx', token: 'old', name: 'Legacy page', slug: 'legacy-page',
    blocks: {items: [{block_id: 'page', block_type: 1}], counts: 1}}, null, 2)
  fs.writeFileSync(path.join(scraper.doc_source_dir, 'old.json'), frozen)
  scraper.docs = {token: 'folder', name: 'Manual', type: 'folder', slug: 'manual', children: []}
  scraper.slugs = {}
  scraper.__slugify = async () => 'resolved-slug'
  const metadataCalls = []
  scraper.fetch_docx_metadata = async token => { metadataCalls.push(token); return {revision_id: 7} }
  scraper.__fetch_block_pages = async (node, token) => { node.blocks = {items: [{block_id: 'page', block_type: 1}], counts: 1} }
  scraper.__fetchFeishuJson = async url => {
    assert.match(url, /\/drive\/v1\/files\?folder_token=folder/)
    return {code: 0, data: {files: [
      {token: 'old', name: 'Legacy page', type: 'docx'},
      {token: 'live', name: 'Live page', type: 'docx'},
    ]}, has_more: false}
  }
  await scraper.__fetch_drive_children('folder', null, true)
  assert.deepEqual(metadataCalls, ['live'], 'The legacy document must never request Feishu metadata')
  assert.equal(fs.readFileSync(path.join(scraper.doc_source_dir, 'old.json'), 'utf8'), frozen)
  const live = JSON.parse(fs.readFileSync(path.join(scraper.doc_source_dir, 'live.json'), 'utf8'))
  assert.equal(live.blocks.items.length, 1)
  assert.deepEqual(fs.readdirSync(scraper.doc_source_dir).sort(), ['folder.json', 'live.json', 'old.json'])
})

test('cleanup refuses to delete a stable record undergoing source transition', t => {
  const root = temporary(t)
  fs.mkdirSync(path.join(root, 'sources'))
  fs.mkdirSync(path.join(root, 'output'))
  fs.writeFileSync(path.join(root, 'output/old.md'), 'original')
  const {cleanupRemovedIncrementalRecords} = require('./incrementalReconciliation')
  assert.throws(() => cleanupRemovedIncrementalRecords({cwd: root, docSourceDir: path.join(root, 'sources'), targetOutputDir: path.join(root, 'output'),
    currentRecords: [row()], plan: {removed_records: [{record_id: 'rec-shared', doc_token: 'old', output_paths: ['output/old.md']}]}}), /source transition|still canonical/)
  assert.equal(fs.readFileSync(path.join(root, 'output/old.md'), 'utf8'), 'original')
})

test('shared completeness requires a validated receipt instead of accepting absent Feishu body files', t => {
  const records = [row()]
  const dir = temporary(t)
  fs.writeFileSync(path.join(dir, 'root.json'), JSON.stringify({children: [{base_record_id: 'rec-shared'}]}))
  const snapshot = createSourceSnapshot({manualName: 'guides', docSourceDir: dir, records,
    buildEnv: 'uat', baseAppToken: 'base', routingContext: context(records)})
  const {validateSourceCompleteness} = require('./sourceCompleteness')
  const result = validateSourceCompleteness({manual: 'guides', buildEnv: 'uat', rootToken: 'root', sourceDir: dir, snapshot})
  assert.equal(result.expectedCanonicalSources, 1)
  assert.equal(result.complete, false)
  assert.match(result.identityErrors.join(' '), /shared receipt/)
})

test('planning receipts located from a source-cache manifest are still authenticated per record', t => {
  const records = [row()]
  const dir = temporary(t)
  fs.writeFileSync(path.join(dir, 'root.json'), JSON.stringify({children: [{base_record_id: 'rec-shared'}]}))
  const snapshot = createSourceSnapshot({manualName: 'guides', docSourceDir: dir, records,
    buildEnv: 'uat', baseAppToken: 'base', routingContext: context(records)})
  const {hashSnapshot, validateSourceCompleteness} = require('./sourceCompleteness')
  const workspace = temporary(t)
  const manifest = path.join(workspace, 'packages/docs-tooling/src/lark/meta/source-cache/guides-manifest.json')
  fs.mkdirSync(path.dirname(manifest), {recursive: true})
  fs.writeFileSync(manifest, JSON.stringify({schemaVersion: 2, manual: 'guides', snapshotHash: hashSnapshot(snapshot),
    sharedReceipts: {'rec-shared': {token: 'forged', inputs: {fetch: {navigation: {navigationRecords: []}}}, outputs: []}}}))
  const receipts = require('./incrementalSharedReceipts').sharedReceiptsForPlanning({workspace, sourceDirName: 'guides', snapshot})
  assert.equal(receipts.size, 1, 'the manifest tier locates the forged receipt')
  const result = validateSourceCompleteness({manual: 'guides', buildEnv: 'uat', rootToken: 'root', sourceDir: dir, snapshot, sharedReceiptsByRecordId: receipts})
  assert.equal(result.validCanonicalSources, 0)
  assert.equal(result.complete, false)
  assert.match(result.identityErrors.join(' '), /shared receipt rec-shared/)
  const {planIncrementalFetch} = require('./incrementalFetchPlanner')
  const plan = planIncrementalFetch({manualName: 'guides', docSourceDir: dir, records, routingContext: context(records),
    previousSnapshot: snapshot, buildEnv: 'uat', sourceCompleteness: result})
  assert.equal(plan.mode, 'full')
  assert.match(plan.warnings.join(' '), /Source cache is incomplete/)
})

test('pinned directory evidence ignores uncommitted shared pages and rejects a symlink page', t => {
  const {execFileSync} = require('node:child_process')
  const {pinnedSharedPages} = require('./sharedPageRouting')
  const root = temporary(t)
  const git = args => execFileSync('git', ['-C', root, ...args], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}).trim()
  git(['init']); git(['config', 'user.email', 'test@example.com']); git(['config', 'user.name', 'Test'])
  fs.writeFileSync(path.join(root, 'README'), 'initial')
  git(['add', 'README']); git(['commit', '-m', 'fixture'])
  const initial = git(['rev-parse', 'HEAD'])
  fs.mkdirSync(path.join(root, 'shared-docs/guides/pages/example'), {recursive: true})
  fs.writeFileSync(path.join(root, 'shared-docs/guides/pages/example/page.yaml'), 'schema_version: 1')
  assert.deepEqual(pinnedSharedPages(root, initial, [link]), [])
  git(['add', 'shared-docs']); git(['commit', '-m', 'page fixture'])
  const pinned = git(['rev-parse', 'HEAD'])
  fs.rmSync(path.join(root, 'shared-docs'), {recursive: true, force: true})
  assert.deepEqual(pinnedSharedPages(root, pinned, [link]), ['guides/example'])
  fs.mkdirSync(path.join(root, 'shared-docs/guides/pages'), {recursive: true})
  fs.symlinkSync('../../../..', path.join(root, 'shared-docs/guides/pages/example'))
  git(['add', 'shared-docs']); git(['commit', '-m', 'symlink fixture'])
  assert.deepEqual(pinnedSharedPages(root, git(['rev-parse', 'HEAD']), [link]), [])
  assert.throws(() => pinnedSharedPages(root, 'master', [link]), /full Git SHA/)
})
test('active state I/O distinguishes absent authority from corrupt or symlink authority', t => {
  const {readActiveState} = require('./sharedPageRouting')
  const root = temporary(t)
  assert.equal(readActiveState(root), null)
  const file = path.join(root, 'generated/en/manifests/shared-pages/guides/active.json')
  fs.mkdirSync(path.dirname(file), {recursive: true})
  fs.writeFileSync(file, '{')
  assert.throws(() => readActiveState(root))
  fs.rmSync(file)
  fs.symlinkSync(path.join(root, 'missing.json'), file)
  assert.throws(() => readActiveState(root), /symlink/)
})
test('[base-nav] an empty-Slug ref row derives its navigation slug from the shared target Base slug', async t => {
  const Scraper = require('./larkDocScraper')
  const sharedRow = row()
  sharedRow.fields.Slug = 'example-page'
  const refRow = {record_id: 'rec-ref', base_table_id: 'tbl', base_table_name: 'Development', fields: {
    Labels: 'Database in Serving Clusters', 'Placement Type': 'ref', Slug: '',
    'Ref Target Doc': {text: 'Example', link: 'https://zilliverse.feishu.cn/wiki/old'}}}
  const missingRow = {record_id: 'rec-missing-ref', base_table_id: 'tbl', base_table_name: 'Development', fields: {
    Labels: 'Ghost Ref Entry', 'Placement Type': 'ref', Slug: '',
    'Ref Target Doc': {text: 'Ghost', link: 'https://zilliverse.feishu.cn/wiki/ghost-token'}}}
  const records = [sharedRow, refRow, missingRow]
  const routingContext = context(records, {active: {schema_version: 1,
    pages: [{page: 'example', record: 'rec-shared', feishu_token: 'old', anchors: {}, activated_in: '123'}]}})
  const scraper = new Scraper('root', 'base:*', 'wiki', temporary(t))
  scraper.records = records
  scraper.base_tables = [{table_id: 'tbl', name: 'Development'}]
  scraper.routingContext = routingContext
  // A legacy wiki source restored from the cross-run source cache can still sit in
  // the sources directory with a stale title-era slug after the record moved to a
  // shared page; the ref slug must come from the Base record, not this file.
  fs.writeFileSync(path.join(scraper.doc_source_dir, 'old.json'), JSON.stringify({
    obj_type: 'docx', node_token: 'old', origin_node_token: 'old', obj_token: 'old-object',
    title: 'Example', slug: 'stale-legacy-example', blocks: {items: [], counts: 0}}))
  const warnings = []
  const originalWarn = console.warn
  console.warn = message => { warnings.push(String(message)) }
  try {
    await scraper.__apply_base_navigation()
  } finally {
    console.warn = originalWarn
  }
  const sources = require('./larkSourceIndex').load(scraper.doc_source_dir)
  const refSource = sources.find('base_record_id', 'rec-ref')
  // The source-contract validator derives the ref key as record.slug || canonical
  // target slug: the shared target's Base slug must win over the slugified ref row
  // title and over any stale slug a cache-restored legacy source still carries.
  assert.equal(refSource.slug, 'example-page')
  assert.notEqual(refSource.slug, 'stale-legacy-example')
  assert.equal(refSource.base_nav_ref_target_token, 'old')
  assert.equal(warnings.some(message => message.includes('Ref target not found') && message.includes('(rec-ref)')), false)
  const missingSource = sources.find('base_record_id', 'rec-missing-ref')
  assert.equal(missingSource.slug, 'ghost-ref-entry')
  assert.equal(warnings.some(message => message.includes('Ref target not found') && message.includes('ghost-token')), true)
})

test('[base-nav] a ref row whose Docs cell duplicates the target token never shadows the canonical target', async t => {
  // Production shape from fetch run 41977500568: the AI Models ref row and the
  // Development canonical row both carry the target wiki token in their Docs
  // cells, and the Base scan materializes the ref row last. A token->record map
  // that indexes ref rows lets the row resolve as its own target, degrading the
  // ref navigation slug to the slugified ref title ('cohere-ranker') while the
  // contract validator expects the canonical Base slug ('cohere-model-ranker').
  const Scraper = require('./larkDocScraper')
  const wiki = 'https://zilliverse.feishu.cn/wiki/target-token'
  const canonicalRow = {record_id: 'rec-target', base_table_id: 'tbl-dev', base_table_name: 'Development', fields: {
    Docs: {link: wiki, text: 'Cohere Ranker'}, 'Placement Type': 'canonical', Slug: 'cohere-model-ranker', Progress: 'Draft'}}
  const refRow = {record_id: 'rec-ref', base_table_id: 'tbl-ai', base_table_name: 'AI Models', fields: {
    Docs: {link: wiki, text: 'Cohere Ranker'}, Labels: 'Cohere Ranker', 'Placement Type': 'ref', Slug: '',
    'Ref Target Doc': {text: 'Cohere Ranker', link: wiki}}}

  for (const ordering of [['ref row materialized last (production table order)', [canonicalRow, refRow]],
    ['canonical row materialized last', [refRow, canonicalRow]]]) {
    const scraper = new Scraper('root', 'base:*', 'wiki', temporary(t))
    scraper.records = ordering[1]
    scraper.base_tables = [{table_id: 'tbl-dev', name: 'Development'}, {table_id: 'tbl-ai', name: 'AI Models'}]
    const warnings = []
    const originalWarn = console.warn
    console.warn = message => { warnings.push(String(message)) }
    try {
      await scraper.__apply_base_navigation()
    } finally {
      console.warn = originalWarn
    }
    const refSource = require('./larkSourceIndex').load(scraper.doc_source_dir).find('base_record_id', 'rec-ref')
    assert.equal(refSource.slug, 'cohere-model-ranker', `ref slug must be the canonical Base slug regardless of map order (${ordering[0]})`)
    assert.notEqual(refSource.slug, 'cohere-ranker')
    assert.equal(warnings.some(message => message.includes('Ref target not found') && message.includes('(rec-ref)')), false)
  }
})

test('OWNERSHIP_DUPLICATE_PATH rejects Feishu and Git shared-page records claiming the same path or slug', () => {
  const {validateGuidesBasePreflight} = require('./guidesBasePreflight')
  const sharedRow = row('rec-shared', link, 'tbl')
  sharedRow.fields.Slug = 'example'
  const feishuDup = row('rec-feishu', 'https://zilliverse.feishu.cn/wiki/feishu-tok', 'tbl')
  feishuDup.fields.Slug = 'example'
  const records = [sharedRow, feishuDup]
  const routingContext = context(records)
  assert.throws(() => validateGuidesBasePreflight({
    site: 'en',
    tables: [{table_id: 'tbl', name: 'Development'}],
    records,
    routingContext,
  }), error => error.code === 'OWNERSHIP_DUPLICATE_PATH' && /OWNERSHIP_DUPLICATE_PATH/.test(error.message))
})

test('OWNERSHIP_WRITE_DENIED protects active Git pages and their ja-JP translations during Feishu incremental cleanup', t => {
  const root = temporary(t)
  const sourcesDir = path.join(root, 'sources')
  const guidesDir = path.join(root, 'content/en/guides/tutorials/manage-data')
  const jaDir = path.join(root, 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/manage-data')
  fs.mkdirSync(sourcesDir, {recursive: true})
  fs.mkdirSync(guidesDir, {recursive: true})
  fs.mkdirSync(jaDir, {recursive: true})
  fs.writeFileSync(path.join(guidesDir, 'example.md'), '---\ntoken: shared-example\nslug: /example\n---\nGit page.\n')
  fs.writeFileSync(path.join(jaDir, 'example.md'), '---\ntoken: shared-example\nslug: /example\n---\nJA Git page.\n')
  const active = {schema_version: 1, pages: [{page: 'example', record: 'rec-shared', feishu_token: 'old', anchors: {}, activated_in: '123'}]}
  const {cleanupRemovedIncrementalRecords} = require('./incrementalReconciliation')
  assert.throws(() => cleanupRemovedIncrementalRecords({
    cwd: root,
    docSourceDir: sourcesDir,
    targetOutputDir: path.join(root, 'content/en/guides'),
    plan: {removed_records: [{record_id: 'rec-shared', doc_token: 'old', output_paths: ['content/en/guides/tutorials/manage-data/example.md']}]},
    activeSharedState: active,
    activeOutputPaths: ['content/en/guides/tutorials/manage-data/example.md'],
  }), error => error.code === 'OWNERSHIP_WRITE_DENIED')
  assert.throws(() => cleanupRemovedIncrementalRecords({
    cwd: root,
    docSourceDir: sourcesDir,
    targetOutputDir: path.join(root, 'i18n'),
    plan: {removed_records: [{record_id: 'other-rec', doc_token: 'other', output_paths: ['i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/manage-data/example.md']}]},
    activeSharedState: active,
    activeOutputPaths: ['content/en/guides/tutorials/manage-data/example.md'],
  }), error => error.code === 'OWNERSHIP_WRITE_DENIED')
  assert.equal(fs.existsSync(path.join(guidesDir, 'example.md')), true)
  assert.equal(fs.existsSync(path.join(jaDir, 'example.md')), true)
})

test('extractFrontMatterToken parses YAML comments and BOMs, listPinnedSharedPages rejects invalid groups, and zh-CN cleanup stays isolated', () => {
  const {extractFrontMatterToken, listPinnedSharedPages} = require('./sharedPageRouting')
  const {cleanupRemovedIncrementalRecords} = require('./incrementalReconciliation')
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wp14-hardening-'))
  const bomFile = path.join(root, 'bom.md')
  fs.writeFileSync(bomFile, '\uFEFF---\nslug: /example\ntoken: shared-example # trailing yaml comment\n---\nBody\n')
  assert.equal(extractFrontMatterToken(bomFile), 'shared-example')
  assert.throws(() => listPinnedSharedPages(root, 'a'.repeat(40), '../escape'), /Invalid shared group name/)

  const activeDir = path.join(root, 'generated/en/manifests/shared-pages/guides')
  const zhDir = path.join(root, 'content/zh-CN/guides/tutorials/manage-data')
  const sourcesDir = path.join(root, 'sources')
  fs.mkdirSync(activeDir, {recursive: true})
  fs.mkdirSync(zhDir, {recursive: true})
  fs.mkdirSync(sourcesDir, {recursive: true})
  fs.writeFileSync(path.join(activeDir, 'active.json'), JSON.stringify({
    schema_version: 1,
    pages: [{page: 'example', record: 'rec-en', feishu_token: 'en-old', anchors: {}, activated_in: '1'}],
  }))
  fs.writeFileSync(path.join(zhDir, 'example.md'), '---\ntoken: zh-tok\nslug: /example\n---\nZH page\n')
  const result = cleanupRemovedIncrementalRecords({
    cwd: root,
    docSourceDir: sourcesDir,
    targetOutputDir: path.join(root, 'content/zh-CN/guides'),
    plan: {removed_records: [{record_id: 'rec-zh', slug: 'example', doc_token: 'zh-tok', output_paths: ['content/zh-CN/guides/tutorials/manage-data/example.md']}]},
  })
  assert.deepEqual(result.removedOutputs, ['content/zh-CN/guides/tutorials/manage-data/example.md'])
  assert.equal(fs.existsSync(path.join(zhDir, 'example.md')), false)
  fs.rmSync(root, {recursive: true, force: true})
})

test('prepareSharedSources and initializeSharedScraper preserve pinned Git context and routingContext when only cloud-pages exist', async t => {
  const {execFileSync} = require('node:child_process')
  const root = temporary(t)
  const git = args => execFileSync('git', ['-C', root, ...args], {encoding: 'utf8'}).trim()
  git(['init', '-b', 'master'])
  git(['config', 'user.email', 'test@example.com'])
  git(['config', 'user.name', 'Test'])

  fs.mkdirSync(path.join(root, 'config/guides/en'), {recursive: true})
  fs.writeFileSync(path.join(root, 'config/guides/en/Variables.json'), '{}')
  fs.mkdirSync(path.join(root, 'cloud-docs/guides/pages/cloud-only'), {recursive: true})
  fs.writeFileSync(
    path.join(root, 'cloud-docs/guides/pages/cloud-only/page.yaml'),
    'schema_version: 1\npublish:\n  - manual: guides-byoc\n    path: tutorials/development/cloud-only\n',
  )
  fs.writeFileSync(
    path.join(root, 'cloud-docs/guides/pages/cloud-only/source.md'),
    '---\ntitle: Cloud Only\nsummary: Summary\n---\n\n# Cloud Only\n\nBody\n',
  )
  fs.mkdirSync(path.join(root, 'packages/docs-tooling/src/lark/meta/sources/guides'), {recursive: true})
  fs.writeFileSync(path.join(root, 'packages/docs-tooling/src/lark/meta/sources/guides/root.json'), JSON.stringify({node_token: 'root', children: []}))
  fs.mkdirSync(path.join(root, 'generated/en/manifests/shared-pages/guides'), {recursive: true})
  fs.writeFileSync(path.join(root, 'generated/en/manifests/shared-pages/guides/active.json'), JSON.stringify({schema_version: 1, pages: []}))
  fs.mkdirSync(path.join(root, 'generated/en/manifests/cloud-pages/guides'), {recursive: true})
  fs.writeFileSync(path.join(root, 'generated/en/manifests/cloud-pages/guides/active.json'), JSON.stringify({
    schema_version: 1,
    locale: 'en',
    group: 'guides',
    pages: [{
      page_url: 'tutorials/development/cloud-only',
      page: 'cloud-only',
      record: 'generated/en/manifests/cloud-pages/guides/cloud-only.json',
      feishu_doc_token: 'legacy-tok',
      feishu_aliases: ['legacy-tok'],
      last_seen_record_id: 'rec-old',
      anchors: {},
      outputs: [{manual: 'guides-byoc', path: 'tutorials/development/cloud-only'}],
      publish: [{manual: 'guides-byoc', path: 'tutorials/development/cloud-only'}],
    }],
  }))
  git(['add', '.'])
  git(['commit', '-m', 'init'])
  const sha = git(['rev-parse', 'HEAD'])

  const {initializeSharedScraper} = require('./sharedPageFetch')
  const cloudRecord = {
    record_id: 'rec-cloud-only',
    base_table_id: 'tbl-dev',
    base_table_name: 'Development',
    fields: {
      Docs: {link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/cloud-only', text: 'Cloud Only'},
      Slug: 'cloud-only',
      Targets: ['Zilliz.SaaS'],
      'Placement Type': 'canonical',
      Progress: 'Draft',
    },
  }
  const scraper = {
    root: 'root',
    records: [cloudRecord],
    async __base() {},
  }
  const prepOutput = path.join(root, 'prep.json')
  const prepared = await initializeSharedScraper(scraper, {
    site: 'en',
    group: 'guides',
    repositoryRoot: root,
    baselineRoot: root,
    masterCommit: sha,
    devCommit: sha,
    sourceDir: path.join(root, 'packages/docs-tooling/src/lark/meta/sources/guides'),
    output: prepOutput,
  })
  assert.ok(prepared, 'initializeSharedScraper must not short-circuit when only cloud-pages exist')
  assert.ok(scraper.routingContext, 'scraper.routingContext must be populated for cloud-only Guides')
  assert.equal(scraper.routingContext.cloudAliasByToken.get('legacy-tok'), 'tutorials/development/cloud-only')

  const candidate = createSourceSnapshot({
    manualName: 'guides',
    buildEnv: 'uat',
    docSourceDir: path.join(root, 'packages/docs-tooling/src/lark/meta/sources/guides'),
    baseAppToken: 'base',
    records: [cloudRecord],
    routingContext: scraper.routingContext,
  })
  assert.equal(candidate.records.length, 1)
  assert.equal(candidate.records[0].source_kind, 'cloud-page')
  assert.deepEqual(candidate.records[0].cloud_page.publish, [{manual: 'guides-byoc', path: 'tutorials/development/cloud-only'}])
  assert.match(candidate.records[0].cloud_page.inputs_sha256, /^[a-f0-9]{64}$/)
  assert.deepEqual(candidate.records[0].publish_targets, ['zilliz.paas'])

  // Missing cloud directory -> OWNERSHIP_CONFIG_MISSING populates errors even with zero shared-pages
  const missingRecord = {
    ...cloudRecord,
    record_id: 'rec-missing-cloud',
    fields: {
      ...cloudRecord.fields,
      Docs: {link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/missing-dir', text: 'Missing'},
      Slug: 'missing-dir',
    },
  }
  const missingScraper = {root: 'root', records: [missingRecord], async __base() {}}
  const missingPrep = await initializeSharedScraper(missingScraper, {
    site: 'en',
    group: 'guides',
    repositoryRoot: root,
    baselineRoot: root,
    masterCommit: sha,
    devCommit: sha,
    sourceDir: path.join(root, 'packages/docs-tooling/src/lark/meta/sources/guides'),
  })
  assert.ok(missingPrep)
  assert.equal(missingPrep.context.errors.some(e => e.code === 'OWNERSHIP_CONFIG_MISSING'), true)

  // Reversion of an active cloud page back to Feishu -> OWNERSHIP_REVERTED even with zero shared-pages
  const revertedScraper = {
    root: 'root',
    records: [{
      ...cloudRecord,
      record_id: 'rec-reverted',
      fields: {
        ...cloudRecord.fields,
        Docs: {link: 'https://zilliverse.feishu.cn/wiki/legacy-tok', text: 'Reverted'},
      },
    }],
    async __base() {},
  }
  await assert.rejects(() => initializeSharedScraper(revertedScraper, {
    site: 'en',
    group: 'guides',
    repositoryRoot: root,
    baselineRoot: root,
    masterCommit: sha,
    devCommit: sha,
    sourceDir: path.join(root, 'packages/docs-tooling/src/lark/meta/sources/guides'),
  }), error => error.code === 'OWNERSHIP_REVERTED')
})

test('sharedPageRouting enforces cloud-page route hygiene, zh-CN mismatch, page_url continuity, publish override, duplicates, and Feishu write guard', () => {
  const routing = require('./sharedPageRouting')
  const cloudLink = 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/create-cluster'

  // Rejects reserved active, percent-encoding, traversal, and zh-CN site
  for (const bad of [
    'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/active',
    'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/create%2dcluster',
    'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/../secret',
  ]) {
    const r = routing.classifySourceRoute(bad, {site: 'en', availableCloudPages: new Set(['active', 'create-cluster'])})
    assert.notEqual(r.kind, 'cloud-page')
  }
  assert.equal(
    routing.classifySourceRoute(cloudLink, {site: 'zh-CN', availableCloudPages: new Set(['create-cluster'])}).code,
    'OWNERSHIP_PATH_MISMATCH',
  )

  // page_url primary key stays bound across record_id drift and overrides Feishu Targets with page.yaml publish
  const activeCloud = {
    schema_version: 1,
    locale: 'en',
    group: 'guides',
    pages: [{
      page_url: 'tutorials/development/rec-new-id',
      page: 'create-cluster',
      feishu_doc_token: 'old-tok',
      feishu_aliases: ['old-tok'],
      last_seen_record_id: 'rec-old-id',
      anchors: {},
      publish: [{manual: 'guides-byoc', path: 'get-started/create-cluster'}],
    }],
  }
  const drifted = row('rec-new-id', cloudLink)
  drifted.fields.Targets = ['Zilliz.SaaS']
  const ctx = routing.createRoutingContext({
    site: 'en',
    records: [drifted],
    availablePages: [],
    availableCloudPages: ['create-cluster'],
    cloudActive: activeCloud,
    publishByPageId: new Map([['create-cluster', [{manual: 'guides-byoc', path: 'get-started/create-cluster'}]]]),
  })
  assert.equal(ctx.errors.length, 0)
  assert.deepEqual(ctx.cloudRouting.recordsById.get('rec-new-id').effective_targets, ['zilliz.paas'])
  assert.equal(ctx.cloudAliasByToken.get('old-tok'), 'tutorials/development/rec-new-id')

  // CLOUD_FEISHU_DUPLICATE when cloud page and Feishu row collide on slug/manual
  const feishuDup = row('rec-feishu', 'https://zilliverse.feishu.cn/wiki/feishu-dup')
  feishuDup.fields.Slug = 'create-cluster'
  feishuDup.fields.Targets = ['Zilliz.PaaS']
  const dupCtx = routing.createRoutingContext({
    site: 'en',
    records: [drifted, feishuDup],
    availablePages: [],
    availableCloudPages: ['create-cluster'],
    cloudActive: activeCloud,
    publishByPageId: new Map([['create-cluster', [{manual: 'guides-byoc', path: 'get-started/create-cluster'}]]]),
  })
  assert.equal(dupCtx.errors.some(e => e.code === 'CLOUD_FEISHU_DUPLICATE'), true)

  // OWNERSHIP_REVERTED when active cloud page returns to Feishu link
  const revertedRow = row('rec-new-id', 'https://zilliverse.feishu.cn/wiki/feishu-back')
  const revertedCtx = routing.createRoutingContext({
    site: 'en',
    records: [revertedRow],
    availablePages: [],
    availableCloudPages: ['create-cluster'],
    cloudActive: activeCloud,
  })
  assert.equal(revertedCtx.errors.some(e => e.code === 'OWNERSHIP_REVERTED'), true)
  assert.throws(() => routing.routeForRecord(revertedRow, revertedCtx), error => error.code === 'OWNERSHIP_REVERTED')

  // OWNERSHIP_WRITE_DENIED when Feishu attempts to write to a cloud-claimed output path
  assert.throws(() => routing.assertFeishuWriteAllowed({
    outputPaths: ['content/en/byoc/get-started/create-cluster.md'],
    cloudActive: activeCloud,
    claimedCloudOutputPaths: new Map([['content/en/byoc/get-started/create-cluster.md', {page: 'create-cluster', page_url: 'tutorials/development/rec-new-id'}]]),
  }), error => error.code === 'OWNERSHIP_WRITE_DENIED')
})
