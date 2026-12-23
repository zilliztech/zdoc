import {describe, expect, it} from 'vitest'

import {
  REVISION_GROUPS,
  buildRevisionInventory,
  diffRevisionInventories,
  editedToday,
  renderRevisionDiffMarkdown,
  serializeRevisionInventory,
  validateRevisionInventory,
  type RevisionInventory,
  type RevisionInventoryRecord,
  type SourceSnapshot,
  type SourceSnapshotRecord,
} from './revisionInventory'

it('projects receipt-validated shared records out of the Feishu inventory and reports released ownership separately', () => {
  const sha = 'a'.repeat(64), commit = 'b'.repeat(40)
  const record = {record_id: 'rec-shared', source_kind: 'shared-page', placement_type: 'canonical', doc_token: null,
    doc_link: 'https://github.com/zilliztech/zdoc/tree/master/shared-docs/guides/pages/example',
    shared_page: {group: 'guides', page: 'example', inputs_sha256: sha, record: 'generated/en/manifests/shared-pages/guides/example.json'},
    source_file: null, source_hash: null, node_metadata: null, outgoing_tokens: [], output_paths: ['content/en/guides/tutorials/example.md']}
  const receipt = {schema_version: 1, page: 'example', token: 'shared-example', inputs: {
    milvus_docs: {repository: 'milvus-io/milvus-docs', current: commit, next: commit, files: []},
    zdoc: {repository: 'zilliztech/zdoc', commit, files: []}, dev: {commit, files: []},
    fetch: {navigation: sha, image_base_url: 'https://images.example.com'}, tools: {zdoc: commit, md2md: '1.3.0'}, images: [],
  }, outputs: [{manual: 'guides', path: 'tutorials/example.md', sha256: sha}], channel: null, notes: []}
  const input = {group: 'guides', complete: true, generatedAt: '2026-10-26T00:00:00Z', sourceRunId: '123', snapshots: [{records: [record]}]}
  expect(() => buildRevisionInventory(input)).toThrow(/shared receipt/i)
  const candidate = buildRevisionInventory({...input, sharedReceiptsByRecordId: new Map([['rec-shared', receipt]])})
  expect(candidate.records).toEqual([])
  const baseline = buildRevisionInventory({...input, snapshots: [{records: [source('old')]}]})
  expect(diffRevisionInventories(baseline, candidate, {noLongerFeishuOwnedTokens: ['old']})).toMatchObject([{type: 'no_longer_feishu_owned', canonicalToken: 'old'}])
  expect(() => buildRevisionInventory({...input, sharedReceiptsByRecordId: new Map([['rec-shared', {...receipt, token: 'fake'}]])})).toThrow()
})

const source = (
  doc_token: string,
  overrides: Partial<SourceSnapshotRecord> = {},
): SourceSnapshotRecord => ({
  doc_token,
  title: `Title ${doc_token}`,
  source_file: `${doc_token}.json`,
  source_hash: `hash-${doc_token}`,
  output_paths: [`z/${doc_token}.md`, `a/${doc_token}.md`],
  node_metadata: {
    obj_token: `object-${doc_token}`,
    parent_node_token: 'parent',
    revision_id: '1',
    obj_edit_time: '1785254400',
  },
  ...overrides,
})

const revisionRecord = (
  record: Partial<RevisionInventoryRecord> & Pick<RevisionInventoryRecord, 'canonicalToken'>,
): RevisionInventoryRecord => ({
    title: record.canonicalToken,
    contentPath: null,
    objectToken: null,
    parentToken: null,
    revisionId: null,
    objectEditTime: null,
    ...record,
  })

const inventory = (
  records: Array<Partial<RevisionInventoryRecord> & Pick<RevisionInventoryRecord, 'canonicalToken'>>,
  overrides: Partial<RevisionInventory> = {},
): RevisionInventory => ({
  schemaVersion: 1,
  group: 'guides',
  complete: true,
  generatedAt: '2026-07-29T00:00:00.000Z',
  sourceRunId: 'run-1',
  records: records.map(revisionRecord),
  ...overrides,
})

const snapshot = (...records: SourceSnapshotRecord[]): SourceSnapshot => ({records})

describe('revision inventory projection', () => {
  it('supports every group and projects snapshots in stable token order', () => {
    expect(REVISION_GROUPS).toEqual(['guides', 'python', 'java', 'node', 'go', 'cli', 'cpp', 'rust', 'rest', 'terraform', 'cloud-sdk'])
    const result = buildRevisionInventory({
      group: 'python',
      complete: true,
      generatedAt: '2026-07-29T00:00:00.000Z',
      sourceRunId: 'run-2',
      snapshots: [snapshot(source('b')), snapshot(source('a'))],
    })

    expect(result.records).toEqual([
      {
        canonicalToken: 'a', title: 'Title a', contentPath: 'a/a.md', objectToken: 'object-a',
        parentToken: 'parent', revisionId: '1', objectEditTime: '1785254400',
      },
      {
        canonicalToken: 'b', title: 'Title b', contentPath: 'a/b.md', objectToken: 'object-b',
        parentToken: 'parent', revisionId: '1', objectEditTime: '1785254400',
      },
    ])
  })

  it('rejects missing tokens and conflicting duplicate canonical tokens', () => {
    expect(() => buildRevisionInventory({group: 'guides', complete: true, generatedAt: 'x', sourceRunId: 'x', snapshots: [snapshot(source(''))]})).toThrow(/missing.*token/i)
    expect(() => buildRevisionInventory({
      group: 'guides', complete: true, generatedAt: 'x', sourceRunId: 'x',
      snapshots: [snapshot(source('a')), snapshot(source('a', {title: 'Conflicting title'}))],
    })).toThrow(/conflicting duplicate.*a/i)
  })

  it('collapses identical duplicate source records to one canonical revision record', () => {
    expect(buildRevisionInventory({
      group: 'node', complete: true, generatedAt: 'x', sourceRunId: 'x',
      snapshots: [snapshot(source('a')), snapshot(source('a'))],
    }).records).toEqual([{
      canonicalToken: 'a', title: 'Title a', contentPath: 'a/a.md', objectToken: 'object-a',
      parentToken: 'parent', revisionId: '1', objectEditTime: '1785254400',
    }])
  })

  it.each([
    ['source hash', {source_hash: 'different-hash'}],
    ['source file', {source_file: 'different.json'}],
    ['later output path', {output_paths: ['a/a.md', 'different/a.md']}],
  ])('rejects duplicate canonical tokens with conflicting %s evidence', (_label, overrides) => {
    expect(() => buildRevisionInventory({
      group: 'node', complete: true, generatedAt: 'x', sourceRunId: 'x',
      snapshots: [snapshot(source('a')), snapshot(source('a', overrides))],
    })).toThrow(/conflicting duplicate.*a/i)
  })

  it('builds a complete empty REST inventory', () => {
    expect(buildRevisionInventory({group: 'rest', complete: true, generatedAt: 'now', sourceRunId: 'rest-1', snapshots: []})).toEqual({
      schemaVersion: 1, group: 'rest', complete: true, generatedAt: 'now', sourceRunId: 'rest-1', records: [],
    })
  })

  it('projects absent source values as explicit nulls and falls back title to the token', () => {
    expect(buildRevisionInventory({
      group: 'guides', complete: true, generatedAt: 'now', sourceRunId: 'run',
      snapshots: [snapshot({doc_token: 'token-only'})],
    }).records).toEqual([{
      canonicalToken: 'token-only',
      title: 'token-only',
      contentPath: null,
      objectToken: null,
      parentToken: null,
      revisionId: null,
      objectEditTime: null,
      fetchError: undefined,
    }])
  })
})

describe('stable serialization', () => {
  it('retains exact baseline bytes when only run metadata changed', () => {
    const baseline = inventory([{canonicalToken: 'a', title: 'A', contentPath: 'a.md', revisionId: '1'}])
    const bytes = '{"preserved":"exact baseline bytes"}\n'
    const candidate = {...baseline, generatedAt: 'later', sourceRunId: 'run-2'}
    expect(serializeRevisionInventory(candidate, {inventory: baseline, bytes})).toBe(bytes)
  })
})

describe('diff classification', () => {
  it('classifies every non-error record as created without a baseline', () => {
    const candidate = inventory([
      {canonicalToken: 'created', title: 'Created', revisionId: '1'},
      {canonicalToken: 'failed', title: 'Failed', fetchError: 'unavailable'},
    ], {complete: false})
    expect(diffRevisionInventories(null, candidate).map(change => [change.type, change.canonicalToken])).toEqual([
      ['created', 'created'],
      ['fetch_failed', 'failed'],
    ])
  })

  it('classifies created, revision-updated, moved, renamed, and deleted records', () => {
    const baseline = inventory([
      {canonicalToken: 'deleted', title: 'Deleted', revisionId: '1'},
      {canonicalToken: 'moved', title: 'Moved', parentToken: 'old-parent', revisionId: '1'},
      {canonicalToken: 'renamed', title: 'Old title', parentToken: 'parent', revisionId: '1'},
      {canonicalToken: 'updated', title: 'Old', parentToken: 'old-parent', revisionId: '1'},
    ])
    const candidate = inventory([
      {canonicalToken: 'created', title: 'Created', revisionId: '1'},
      {canonicalToken: 'moved', title: 'Moved', parentToken: 'new-parent', revisionId: '1'},
      {canonicalToken: 'renamed', title: 'New title', parentToken: 'parent', revisionId: '1'},
      {canonicalToken: 'updated', title: 'Also renamed', parentToken: 'new-parent', revisionId: '2'},
    ])

    expect(diffRevisionInventories(baseline, candidate).map(change => [change.type, change.canonicalToken])).toEqual([
      ['created', 'created'],
      ['deleted', 'deleted'],
      ['moved', 'moved'],
      ['renamed', 'renamed'],
      ['updated', 'updated'],
    ])
  })

  it('classifies fetch failures in an incomplete candidate', () => {
    const baseline = inventory([{canonicalToken: 'failed', title: 'Failed', revisionId: '1'}])
    const candidate = inventory(
      [{canonicalToken: 'failed', title: 'Failed', fetchError: 'rate limited'}],
      {complete: false},
    )
    expect(diffRevisionInventories(baseline, candidate)).toEqual([
      {
        type: 'fetch_failed', canonicalToken: 'failed', title: 'Failed',
        previousContentPath: null,
        previousRevisionId: '1', revisionId: null, objectEditTime: null, contentPath: null,
      },
    ])
  })

  it('refuses missing baseline records in an incomplete candidate', () => {
    expect(() => diffRevisionInventories(
      inventory([{canonicalToken: 'missing', title: 'Missing'}]),
      inventory([], {complete: false}),
    )).toThrow(/incomplete.*deletion/i)
  })

  it('renders deterministic Markdown', () => {
    const markdown = renderRevisionDiffMarkdown('python', [
      {
        type: 'updated', canonicalToken: 'b', title: 'Bee | docs', previousRevisionId: '1',
        previousContentPath: 'reference/b.md',
        revisionId: '2', objectEditTime: '1785254400', contentPath: 'reference/b.md',
      },
      {
        type: 'created', canonicalToken: 'a', title: 'Aye', previousRevisionId: null,
        previousContentPath: null,
        revisionId: '1', objectEditTime: '1785168000', contentPath: 'reference/a.md',
      },
    ])
    expect(markdown).toBe([
      '# python Feishu revision changes',
      '',
      '| Change | Title | Previous revision | Revision | Edit time | Content path | Token |',
      '| --- | --- | --- | --- | --- | --- | --- |',
      '| created | Aye |  | 1 | 1785168000 | reference/a.md | `a` |',
      '| updated | Bee \\| docs | 1 | 2 | 1785254400 | reference/b.md | `b` |',
      '',
    ].join('\n'))
  })
})

describe('editedToday', () => {
  it('uses epoch seconds in the requested timezone', () => {
    const records = [
      {canonicalToken: 'today', objectEditTime: '1785254400'}, // 2026-07-28 16:00 UTC = Jul 29 Shanghai
      {canonicalToken: 'yesterday', objectEditTime: '1785167999'},
      {canonicalToken: 'invalid', objectEditTime: 'nope'},
    ].map(revisionRecord)
    expect(editedToday(records, new Date('2026-07-29T12:00:00Z')).map(record => record.canonicalToken)).toEqual(['today'])
  })
})

describe('validation', () => {
  it('accepts a valid inventory', () => {
    expect(validateRevisionInventory(inventory([{canonicalToken: 'a'}, {canonicalToken: 'b'}]))).toBe(true)
  })

  it.each([
    [inventory([], {schemaVersion: 2 as 1}), /schema/i],
    [inventory([], {group: 'ruby' as 'guides'}), /group/i],
    [inventory([{canonicalToken: 'b'}, {canonicalToken: 'a'}]), /sorted/i],
    [inventory([{canonicalToken: 'a'}, {canonicalToken: 'a'}]), /duplicate/i],
    [inventory([{canonicalToken: 'a', fetchError: 'failed'}]), /complete.*fetch/i],
  ])('rejects invalid inventory %#', (value, error) => {
    expect(() => validateRevisionInventory(value)).toThrow(error)
  })

  it.each([
    [null, /object/i],
    [{schemaVersion: 1, group: 'guides', complete: 'false', generatedAt: 'now', sourceRunId: 'run', records: []}, /complete.*boolean/i],
    [{schemaVersion: 1, group: 'guides', complete: true, generatedAt: 'now', sourceRunId: 'run', records: {}}, /records.*array/i],
    [{schemaVersion: 1, group: 'guides', complete: true, generatedAt: 'now', sourceRunId: 'run', records: [{canonicalToken: 'a'}]}, /title.*string/i],
    [{
      schemaVersion: 1, group: 'guides', complete: true, generatedAt: 'now', sourceRunId: 'run',
      records: [{canonicalToken: 'a', title: 'A', contentPath: null, objectToken: undefined, parentToken: null, revisionId: null, objectEditTime: null}],
    }, /objectToken.*string.*null/i],
    [{
      schemaVersion: 1, group: 'guides', complete: false, generatedAt: 'now', sourceRunId: 'run',
      records: [{canonicalToken: 'a', title: 'A', contentPath: null, objectToken: null, parentToken: null, revisionId: null, objectEditTime: null, fetchError: 500}],
    }, /fetchError.*string/i],
  ] as const)('rejects malformed runtime JSON %#', (value, error) => {
    expect(() => validateRevisionInventory(value)).toThrow(error)
  })

  it('validates and excludes cloud-page records from Feishu revision accounting', () => {
    const cloudRecord = {
      record_id: 'rec-cloud-1',
      source_kind: 'cloud-page',
      doc_token: 'cloud-aws-kms',
      title: 'AWS KMS',
      cloud_page: {
        group: 'guides',
        page: 'aws-kms',
        page_url: 'tutorials/management/cmek/aws-kms',
        record: 'generated/en/manifests/cloud-pages/guides/aws-kms.json',
        inputs_sha256: 'a'.repeat(64),
      },
    }
    const cloudReceipt = {
      schema_version: 1,
      page_id: 'aws-kms',
      master_sha: '1'.repeat(40),
      dev_commit: null,
      channel: null,
      source_sha256: 'b'.repeat(64),
      shared_config_sha256: 'c'.repeat(64),
      outputs: [{
        manual: 'guides',
        path: 'content/en/guides/tutorials/management/cmek/aws-kms.md',
        sha256: 'd'.repeat(64),
        channels: {
          current_sha256: 'e'.repeat(64),
          next_sha256: 'f'.repeat(64),
        },
      }],
    }
    const built = buildRevisionInventory({
      group: 'guides',
      complete: true,
      generatedAt: '2026-12-09T08:00:00Z',
      sourceRunId: 'run-1',
      snapshots: [{
        records: [
          {doc_token: 'feishu-1', title: 'Feishu Page', source_file: 'a.json', source_hash: 'h1', output_paths: ['content/en/guides/a.md']},
          cloudRecord,
        ],
      }],
      cloudReceiptsByRecordId: new Map([['rec-cloud-1', cloudReceipt]]),
    })
    expect(built.records.map(r => r.canonicalToken)).toEqual(['feishu-1'])

    expect(() => buildRevisionInventory({
      group: 'guides',
      complete: true,
      generatedAt: '2026-12-09T08:00:00Z',
      sourceRunId: 'run-1',
      snapshots: [{ records: [cloudRecord] }],
    })).toThrow(/Missing cloud receipt/i)
  })
})
