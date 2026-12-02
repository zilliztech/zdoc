// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  CLOUD_PROPOSAL_KINDS,
  collectTransformContentFiles,
  renderCloudProposalsMarkdown,
  validateCloudProposalItem,
  type CloudProposalItem,
  type CloudProposalValidationContext,
  type CloudProposalsDocument,
} from '../../core/cloud-proposals'

const CONTEXT: CloudProposalValidationContext = {
  pages: new Set([
    'Client/MilvusClientV2.md',
    'Collections/createCollection.md',
    'Management/listUsers.md',
  ]),
  transformContentFiles: new Set([
    'create-collection-external-source.md',
    'content/client-auth.md',
  ]),
}

function validUpdateTransformItem(overrides: Partial<CloudProposalItem> = {}): CloudProposalItem {
  return {
    id: 'cp-001',
    kind: 'update_transform_fragment',
    page: 'Collections/createCollection.md',
    target_file: 'content/create-collection-external-source.md',
    confidence: 'high',
    evidence: [
      { source: 'upstream-diff', ref: 'Collections/createCollection.md:42-68' },
      { source: 'rest-openapi', ref: 'packages/docs-tooling/src/reference/rest/meta/openapi/collections.json' },
    ],
    summary: 'Upstream added external_spec parameter details not covered in the cloud fragment.',
    proposed_content: 'Use Zilliz Cloud console or REST API for external collection sources.',
    ...overrides,
  }
}

function validUpstreamMarkerItem(overrides: Partial<CloudProposalItem> = {}): CloudProposalItem {
  return {
    id: 'cp-002',
    kind: 'propose_upstream_marker',
    page: 'Client/MilvusClientV2.md',
    confidence: 'medium',
    evidence: [
      { source: 'upstream-diff', ref: 'Client/MilvusClientV2.md:10-25' },
    ],
    summary: 'Need a dedicated doc:block marker after Parameters to inject Zilliz Cloud token guidance.',
    upstream_marker_request: {
      repository: 'milvus-io/web-content',
      file: 'API_Reference/milvus-sdk-node/v3.0.x/Client/MilvusClientV2.md',
      anchor_heading: 'Parameters',
      proposed_block_id: 'node-client-token-note',
      transform_draft: { operation: 'add', position: 'after' },
    },
    ...overrides,
  }
}

describe('collectTransformContentFiles', () => {
  it('extracts normalized content.file names from manual.yaml transforms', () => {
    const files = collectTransformContentFiles({
      transforms: {
        'Collections/createCollection.md': [
          { operation: 'replace', target: { block: 'b1' }, content: { file: 'create-collection.md' } },
          { operation: 'add', target: { block: 'b2' }, position: 'after', content: { file: 'content/extra.md' } },
          { operation: 'remove', target: { block: 'b3' } },
        ],
      },
    })
    expect([...files].sort()).toEqual(['create-collection.md', 'extra.md'])
  })
})

describe('validateCloudProposalItem', () => {
  it('accepts valid items for all five closed kinds', () => {
    expect(CLOUD_PROPOSAL_KINDS).toHaveLength(5)
    const items: CloudProposalItem[] = [
      validUpdateTransformItem(),
      validUpstreamMarkerItem(),
      {
        id: 'cp-003',
        kind: 'add_milvus_value',
        page: 'Client/MilvusClientV2.md',
        confidence: 'high',
        evidence: [{ source: 'upstream-diff', ref: 'Client/MilvusClientV2.md:5' }],
        summary: 'Add hardcoded local endpoint to milvus_values.',
      },
      {
        id: 'cp-004',
        kind: 'update_metadata',
        page: 'Management/listUsers.md',
        confidence: 'low',
        evidence: [{ source: 'upstream-diff', ref: 'Management/listUsers.md:1' }],
        summary: 'Mark page as beta: PUBLIC.',
      },
      {
        id: 'cp-005',
        kind: 'flag_cloud_incompatibility',
        page: 'Management/listUsers.md',
        confidence: 'medium',
        evidence: [{ source: 'rest-openapi', ref: 'management/users' }],
        summary: 'Endpoint is not supported on serverless clusters.',
      },
    ]
    for (const item of items) {
      expect(validateCloudProposalItem(item, CONTEXT)).toEqual({ passed: true, errors: [] })
    }
  })

  it('rejects non-object items and unknown kind', () => {
    expect(validateCloudProposalItem(null, CONTEXT).passed).toBe(false)
    const res = validateCloudProposalItem({ ...validUpdateTransformItem(), kind: 'rewrite_manual' }, CONTEXT)
    expect(res.passed).toBe(false)
    expect(res.errors.some(e => e.includes('kind must be one of'))).toBe(true)
  })

  it('rejects missing, non-.md, invented, or traversal page paths', () => {
    for (const badPage of ['', 'Collections/createCollection.txt', 'Collections/invented.md', '../escape.md', '/abs/path.md', 'Collections\\win.md']) {
      const res = validateCloudProposalItem({ ...validUpdateTransformItem(), page: badPage }, CONTEXT)
      expect(res.passed, `expected page=${JSON.stringify(badPage)} to fail`).toBe(false)
    }
  })

  it('rejects missing, non-.md, traversal, or undeclared target_file on update_transform_fragment', () => {
    const missing = validateCloudProposalItem({ ...validUpdateTransformItem(), target_file: undefined }, CONTEXT)
    expect(missing.passed).toBe(false)
    expect(missing.errors.some(e => e.includes('target_file is required'))).toBe(true)

    for (const badTarget of ['', 'content/foo.txt', '../secret.md', '/etc/passwd.md', 'content\\foo.md', 'content/not-declared.md']) {
      const res = validateCloudProposalItem({ ...validUpdateTransformItem(), target_file: badTarget }, CONTEXT)
      expect(res.passed, `expected target_file=${JSON.stringify(badTarget)} to fail`).toBe(false)
    }
  })

  it('rejects missing or empty evidence and evidence entries without source or ref', () => {
    expect(validateCloudProposalItem({ ...validUpdateTransformItem(), evidence: undefined }, CONTEXT).passed).toBe(false)
    expect(validateCloudProposalItem({ ...validUpdateTransformItem(), evidence: [] }, CONTEXT).passed).toBe(false)
    expect(validateCloudProposalItem({ ...validUpdateTransformItem(), evidence: [{ source: 'upstream-diff', ref: '' }] }, CONTEXT).passed).toBe(false)
    expect(validateCloudProposalItem({ ...validUpdateTransformItem(), evidence: [{ source: '', ref: 'line:1' }] }, CONTEXT).passed).toBe(false)
  })

  it('rejects proposed_content on kinds other than update_transform_fragment', () => {
    const res = validateCloudProposalItem({
      id: 'cp-010',
      kind: 'update_metadata',
      page: 'Client/MilvusClientV2.md',
      confidence: 'low',
      evidence: [{ source: 'upstream-diff', ref: 'Client/MilvusClientV2.md:1' }],
      summary: 'Update metadata.',
      proposed_content: 'should not be allowed here',
    }, CONTEXT)
    expect(res.passed).toBe(false)
    expect(res.errors).toContain('proposed_content is only allowed on update_transform_fragment items')
  })

  it('enforces upstream_marker_request presence and required fields only on propose_upstream_marker', () => {
    const onWrongKind = validateCloudProposalItem({
      ...validUpdateTransformItem(),
      upstream_marker_request: validUpstreamMarkerItem().upstream_marker_request,
    }, CONTEXT)
    expect(onWrongKind.passed).toBe(false)
    expect(onWrongKind.errors).toContain('upstream_marker_request is only allowed on propose_upstream_marker items')

    const missingReq = validateCloudProposalItem({
      ...validUpstreamMarkerItem(),
      upstream_marker_request: undefined,
    }, CONTEXT)
    expect(missingReq.passed).toBe(false)
    expect(missingReq.errors).toContain('upstream_marker_request is required for propose_upstream_marker')

    const incompleteReq = validateCloudProposalItem({
      ...validUpstreamMarkerItem(),
      upstream_marker_request: {
        repository: '',
        file: '../bad.md',
        anchor_heading: '',
        proposed_block_id: '',
        transform_draft: { operation: 'add' },
      },
    }, CONTEXT)
    expect(incompleteReq.passed).toBe(false)
    expect(incompleteReq.errors).toEqual(expect.arrayContaining([
      'upstream_marker_request.repository must be a nonempty string',
      'upstream_marker_request.file must be a repository-relative .md path without traversal',
      'upstream_marker_request.anchor_heading must be a nonempty string',
      'upstream_marker_request.proposed_block_id must be a nonempty string',
      'upstream_marker_request.transform_draft.position is required when operation is add',
    ]))
  })
})

describe('renderCloudProposalsMarkdown', () => {
  it('renders a deterministic golden snapshot independent of input item order', () => {
    const itemA = validUpdateTransformItem()
    const itemB = validUpstreamMarkerItem()
    const doc1: CloudProposalsDocument = {
      schema_version: 1,
      group: 'node',
      mode: 'shared-page',
      base_pin: '1111111111111111111111111111111111111111',
      head_pin: '2222222222222222222222222222222222222222',
      model: 'gpt-5-mini',
      degraded: false,
      items: [itemB, itemA],
    }
    const doc2: CloudProposalsDocument = { ...doc1, items: [itemA, itemB] }

    const expected = [
      '## Cloud-Content Proposals (node)',
      '',
      '- Mode: `shared-page`',
      '- Range: `111111111111..222222222222`',
      '- Model: `gpt-5-mini`',
      '- Proposals: 2',
      '',
      '### `cp-001` · `update_transform_fragment` · `Collections/createCollection.md`',
      '- Confidence: `high`',
      '- Target file: `content/create-collection-external-source.md`',
      '- Summary: Upstream added external_spec parameter details not covered in the cloud fragment.',
      '- Evidence:',
      '  - `upstream-diff`: `Collections/createCollection.md:42-68`',
      '  - `rest-openapi`: `packages/docs-tooling/src/reference/rest/meta/openapi/collections.json`',
      '',
      '### `cp-002` · `propose_upstream_marker` · `Client/MilvusClientV2.md`',
      '- Confidence: `medium`',
      '- Summary: Need a dedicated doc:block marker after Parameters to inject Zilliz Cloud token guidance.',
      '- Evidence:',
      '  - `upstream-diff`: `Client/MilvusClientV2.md:10-25`',
      '- Upstream marker request: `milvus-io/web-content` `API_Reference/milvus-sdk-node/v3.0.x/Client/MilvusClientV2.md` @ `Parameters` -> `doc:block:node-client-token-note` (`add` (after))',
      '',
    ].join('\n')

    expect(renderCloudProposalsMarkdown(doc1)).toBe(expected)
    expect(renderCloudProposalsMarkdown(doc2)).toBe(expected)
  })

  it('renders a degraded banner when degraded is true', () => {
    const doc: CloudProposalsDocument = {
      schema_version: 1,
      group: 'rust',
      mode: 'shared-page',
      base_pin: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      head_pin: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
      model: 'none',
      degraded: true,
      degraded_reason: 'missing API key',
      items: [],
    }
    const rendered = renderCloudProposalsMarkdown(doc)
    expect(rendered).toContain('> **Degraded mode**: Cloud-content proposal generation did not complete normally (missing API key). Review changed pages manually.')
    expect(rendered).toContain('No cloud-content proposals.')
  })
})
