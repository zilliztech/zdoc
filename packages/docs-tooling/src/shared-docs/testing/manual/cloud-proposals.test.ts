// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  CLOUD_PROPOSAL_KINDS,
  collectTransformContentFiles,
  collectTransformContentFilesByPage,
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

/** The cloud-pages lane's body-carrying kind: same shape, different target semantics. */
function validUpdateCloudPageItem(overrides: Partial<CloudProposalItem> = {}): CloudProposalItem {
  return {
    ...validUpdateTransformItem(overrides),
    kind: 'update_cloud_page',
    new_page: false,
    channel: 'next',
  }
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

describe('collectTransformContentFilesByPage', () => {
  it('groups normalized content.file names per logical page and omits pages with no content files', () => {
    const byPage = collectTransformContentFilesByPage({
      transforms: {
        'Collections/createCollection.md': [
          { operation: 'replace', target: { block: 'b1' }, content: { file: 'create-collection.md' } },
          { operation: 'add', target: { block: 'b2' }, position: 'after', content: { file: 'content/extra.md' } },
        ],
        'Client/MilvusClientV2.md': [
          { operation: 'remove', target: { block: 'b3' } },
        ],
      },
    })
    expect([...byPage.keys()]).toEqual(['Collections/createCollection.md'])
    expect([...(byPage.get('Collections/createCollection.md') ?? [])].sort()).toEqual([
      'create-collection.md',
      'extra.md',
    ])
  })
})

describe('validateCloudProposalItem', () => {
  it('accepts valid items for all six closed kinds', () => {
    expect(CLOUD_PROPOSAL_KINDS).toHaveLength(6)
    const items: CloudProposalItem[] = [
      validUpdateTransformItem(),
      validUpdateCloudPageItem(),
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
    expect(res.errors).toContain('proposed_content is only allowed on update_transform_fragment or update_cloud_page items')
  })

  it('treats update_cloud_page as body-carrying with the same target_file and content rules', () => {
    // Accepted exactly like the transform kind: declared content file plus a non-empty body.
    expect(validateCloudProposalItem(validUpdateCloudPageItem(), CONTEXT)).toEqual({ passed: true, errors: [] })
    // Same requirements, and the message names the kind that is missing them.
    expect(validateCloudProposalItem({ ...validUpdateCloudPageItem(), target_file: undefined }, CONTEXT).errors)
      .toContain('target_file is required for update_cloud_page')
    expect(validateCloudProposalItem({ ...validUpdateCloudPageItem(), proposed_content: '' }, CONTEXT).errors)
      .toContain('proposed_content must be a nonempty string when provided')
    // Same declared-file rule as the transform kind, so the two cannot drift apart.
    expect(validateCloudProposalItem({ ...validUpdateCloudPageItem(), target_file: 'not-declared.md' }, CONTEXT).errors)
      .toContain('target_file \"not-declared.md\" is not declared in manual.yaml transforms')
    // The transform kind keeps its own cases untouched.
    expect(validateCloudProposalItem(validUpdateTransformItem(), CONTEXT)).toEqual({ passed: true, errors: [] })
    expect(validateCloudProposalItem({ ...validUpdateTransformItem(), target_file: undefined }, CONTEXT).errors)
      .toContain('target_file is required for update_transform_fragment')
  })

  it('validates the channel marker shape when present', () => {
    for (const channel of ['both', 'current', 'next', 'retire-in-next'] as const) {
      expect(validateCloudProposalItem({ ...validUpdateCloudPageItem(), channel }, CONTEXT), channel).toEqual({ passed: true, errors: [] })
    }
    expect(validateCloudProposalItem({ ...validUpdateCloudPageItem(), channel: 'preview' }, CONTEXT).errors)
      .toContain('channel must be one of both, current, next, retire-in-next')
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

  it('rejects unknown keys on item, evidence, upstream_marker_request, transform_draft, and validation', () => {
    const itemExtra = validateCloudProposalItem({ ...validUpdateTransformItem(), extra_key: 1 }, CONTEXT)
    expect(itemExtra.passed).toBe(false)
    expect(itemExtra.errors).toContain('unknown field extra_key')

    const evidenceExtra = validateCloudProposalItem({
      ...validUpdateTransformItem(),
      evidence: [{ source: 'upstream-diff', ref: 'a:1', snippet: 'bad' }],
    }, CONTEXT)
    expect(evidenceExtra.passed).toBe(false)
    expect(evidenceExtra.errors).toContain('unknown field evidence[0].snippet')

    const reqExtra = validateCloudProposalItem({
      ...validUpstreamMarkerItem(),
      upstream_marker_request: {
        ...validUpstreamMarkerItem().upstream_marker_request!,
        branch: 'master',
      },
    }, CONTEXT)
    expect(reqExtra.passed).toBe(false)
    expect(reqExtra.errors).toContain('unknown field upstream_marker_request.branch')

    const draftExtra = validateCloudProposalItem({
      ...validUpstreamMarkerItem(),
      upstream_marker_request: {
        ...validUpstreamMarkerItem().upstream_marker_request!,
        transform_draft: { operation: 'add', position: 'after', channel: 'next' },
      },
    }, CONTEXT)
    expect(draftExtra.passed).toBe(false)
    expect(draftExtra.errors).toContain('unknown field upstream_marker_request.transform_draft.channel')

    const validationExtra = validateCloudProposalItem({
      ...validUpdateTransformItem(),
      validation: { passed: true, errors: [], note: 'extra' },
    }, CONTEXT)
    expect(validationExtra.passed).toBe(false)
    expect(validationExtra.errors).toContain('unknown field validation.note')
  })

  it('validates item.validation shape when present', () => {
    expect(validateCloudProposalItem({
      ...validUpdateTransformItem(),
      validation: { passed: true, errors: [] },
    }, CONTEXT)).toEqual({ passed: true, errors: [] })

    expect(validateCloudProposalItem({
      ...validUpdateTransformItem(),
      validation: 'passed',
    }, CONTEXT).errors).toContain('validation must be an object')

    const badFields = validateCloudProposalItem({
      ...validUpdateTransformItem(),
      validation: { passed: 'yes', errors: [123] },
    }, CONTEXT)
    expect(badFields.passed).toBe(false)
    expect(badFields.errors).toEqual(expect.arrayContaining([
      'validation.passed must be a boolean',
      'validation.errors must be an array of strings',
    ]))
  })

  it('validates the new_page marker shape when present', () => {
    expect(validateCloudProposalItem({
      ...validUpdateTransformItem(),
      new_page: true,
    }, CONTEXT)).toEqual({ passed: true, errors: [] })
    expect(validateCloudProposalItem({
      ...validUpdateTransformItem(),
      new_page: 'yes',
    }, CONTEXT).errors).toContain('new_page must be a boolean')
    // The shared renderer is deliberately unchanged: the cloud-pages lane appends its own
    // "new pages needing manual registration" section instead.
    expect(renderCloudProposalsMarkdown({
      schema_version: 1,
      group: 'node',
      mode: 'cloud-pages',
      base_pin: 'a'.repeat(40),
      head_pin: 'b'.repeat(40),
      model: 'test-model',
      degraded: false,
      items: [{ ...validUpdateTransformItem(), new_page: true }],
    })).not.toContain('new_page')
  })

  it('rejects target_file on non-update_transform_fragment items and enforces bare filename and per-page binding', () => {
    const onWrongKind = validateCloudProposalItem({
      id: 'cp-011',
      kind: 'update_metadata',
      page: 'Collections/createCollection.md',
      target_file: 'content/create-collection-external-source.md',
      confidence: 'low',
      evidence: [{ source: 'upstream-diff', ref: 'Collections/createCollection.md:1' }],
      summary: 'Update metadata.',
    }, CONTEXT)
    expect(onWrongKind.passed).toBe(false)
    expect(onWrongKind.errors).toContain('target_file is only allowed on update_transform_fragment or update_cloud_page items')

    for (const nestedOrBad of [
      'content/nested/create-collection-external-source.md',
      'nested/create-collection-external-source.md',
      'content/content/create-collection-external-source.md',
      '.hidden.md',
      ' content/create-collection-external-source.md ',
    ]) {
      const res = validateCloudProposalItem({ ...validUpdateTransformItem(), target_file: nestedOrBad }, CONTEXT)
      expect(res.passed, `expected target_file=${JSON.stringify(nestedOrBad)} to fail`).toBe(false)
    }

    const perPageContext: CloudProposalValidationContext = {
      ...CONTEXT,
      transformContentFilesByPage: {
        'Collections/createCollection.md': ['create-collection-external-source.md'],
        'Client/MilvusClientV2.md': ['client-auth.md'],
      },
    }
    expect(validateCloudProposalItem(validUpdateTransformItem(), perPageContext)).toEqual({ passed: true, errors: [] })

    const crossPage = validateCloudProposalItem({
      ...validUpdateTransformItem(),
      target_file: 'content/client-auth.md',
    }, perPageContext)
    expect(crossPage.passed).toBe(false)
    expect(crossPage.errors).toContain(
      'target_file "content/client-auth.md" is not declared in manual.yaml transforms for page "Collections/createCollection.md"',
    )
  })

  it('validates proposed_block_id, transform_draft.position on replace/remove, repository slug, and trimmed req.file', () => {
    for (const badId of ['UpperCase', 'has_underscore', '-leading-dash', 'has space', 'block.dot']) {
      const res = validateCloudProposalItem({
        ...validUpstreamMarkerItem(),
        upstream_marker_request: {
          ...validUpstreamMarkerItem().upstream_marker_request!,
          proposed_block_id: badId,
        },
      }, CONTEXT)
      expect(res.passed, `expected proposed_block_id=${JSON.stringify(badId)} to fail`).toBe(false)
      expect(res.errors).toContain('upstream_marker_request.proposed_block_id must match /^[a-z0-9][a-z0-9-]*$/')
    }

    for (const op of ['replace', 'remove'] as const) {
      const withPos = validateCloudProposalItem({
        ...validUpstreamMarkerItem(),
        upstream_marker_request: {
          ...validUpstreamMarkerItem().upstream_marker_request!,
          transform_draft: { operation: op, position: 'after' },
        },
      }, CONTEXT)
      expect(withPos.passed).toBe(false)
      expect(withPos.errors).toContain('upstream_marker_request.transform_draft.position is only allowed when operation is add')

      const withoutPos = validateCloudProposalItem({
        ...validUpstreamMarkerItem(),
        upstream_marker_request: {
          ...validUpstreamMarkerItem().upstream_marker_request!,
          transform_draft: { operation: op },
        },
      }, CONTEXT)
      expect(withoutPos).toEqual({ passed: true, errors: [] })
    }

    for (const badRepo of ['milvus-io', 'https://github.com/milvus-io/web-content', 'milvus-io/.', 'milvus-io/..', '-bad/repo', 'a/b/c', 'milvus-io/web-content ']) {
      const res = validateCloudProposalItem({
        ...validUpstreamMarkerItem(),
        upstream_marker_request: {
          ...validUpstreamMarkerItem().upstream_marker_request!,
          repository: badRepo,
        },
      }, CONTEXT)
      expect(res.passed, `expected repository=${JSON.stringify(badRepo)} to fail`).toBe(false)
      expect(res.errors).toContain('upstream_marker_request.repository must be an owner/repo slug')
    }

    const untrimmedFile = validateCloudProposalItem({
      ...validUpstreamMarkerItem(),
      upstream_marker_request: {
        ...validUpstreamMarkerItem().upstream_marker_request!,
        file: ' API_Reference/milvus-sdk-node/v3.0.x/Client/MilvusClientV2.md ',
      },
    }, CONTEXT)
    expect(untrimmedFile.passed).toBe(false)
    expect(untrimmedFile.errors).toContain('upstream_marker_request.file must be a repository-relative .md path without traversal')
  })
})

describe('renderCloudProposalsMarkdown', () => {
  it('renders a deterministic golden snapshot independent of input item order and does not mutate input', () => {
    const itemA = validUpdateTransformItem()
    const itemB = validUpstreamMarkerItem()
    const itemsInput = [itemB, itemA]
    const doc1: CloudProposalsDocument = {
      schema_version: 1,
      group: 'node',
      mode: 'shared-page',
      base_pin: '1111111111111111111111111111111111111111',
      head_pin: '2222222222222222222222222222222222222222',
      model: 'gpt-5-mini',
      degraded: false,
      items: itemsInput,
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
    expect(itemsInput.map(i => i.id)).toEqual(['cp-002', 'cp-001'])
  })

  it('uses target_file and summary as deterministic sort tie-breakers', () => {
    const first = validUpdateTransformItem({
      id: 'cp-dup',
      target_file: 'content/a.md',
      summary: 'Alpha summary',
    })
    const second = validUpdateTransformItem({
      id: 'cp-dup',
      target_file: 'content/a.md',
      summary: 'Beta summary',
    })
    const third = validUpdateTransformItem({
      id: 'cp-dup',
      target_file: 'content/b.md',
      summary: 'Alpha summary',
    })
    const docA: CloudProposalsDocument = {
      schema_version: 1,
      group: 'node',
      mode: 'shared-page',
      base_pin: '1111111111111111111111111111111111111111',
      head_pin: '2222222222222222222222222222222222222222',
      model: 'gpt-5-mini',
      degraded: false,
      items: [third, second, first],
    }
    const docB: CloudProposalsDocument = { ...docA, items: [first, third, second] }
    const outA = renderCloudProposalsMarkdown(docA)
    expect(outA).toBe(renderCloudProposalsMarkdown(docB))
    expect(outA.indexOf('Alpha summary')).toBeLessThan(outA.indexOf('Beta summary'))
    expect(outA.indexOf('content/a.md')).toBeLessThan(outA.indexOf('content/b.md'))
  })

  it('sanitizes backticks, newlines, control chars, and HTML angle brackets in Markdown output', () => {
    const doc: CloudProposalsDocument = {
      schema_version: 1,
      group: 'node\n## Injected\x00<script>',
      mode: 'shared-page',
      base_pin: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      head_pin: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
      model: 'gpt-5`mini',
      degraded: true,
      degraded_reason: 'rate limit\n\n## Fake heading\n<img src=x onerror=alert(1)>',
      items: [
        validUpstreamMarkerItem({
          summary: 'Line one\r\n## Fake section\n<script>alert(1)</script>',
          evidence: [
            { source: 'upstream-diff', ref: '`leading-and-trailing`' },
            { source: 'rest-openapi', ref: 'double``ticks' },
          ],
          upstream_marker_request: {
            ...validUpstreamMarkerItem().upstream_marker_request!,
            anchor_heading: 'Using `createCollection()`',
          },
          validation: {
            passed: false,
            errors: ['bad `field`\n## Injected', 'missing <tag>'],
          },
        }),
      ],
    }

    const rendered = renderCloudProposalsMarkdown(doc)
    expect(rendered).toContain('## Cloud-Content Proposals (node ## Injected&lt;script&gt;)')
    expect(rendered).toContain(
      '> **Degraded mode**: Cloud-content proposal generation did not complete normally (rate limit ## Fake heading &lt;img src=x onerror=alert(1)&gt;). Review changed pages manually.',
    )
    expect(rendered).toContain('- Model: ``gpt-5`mini``')
    expect(rendered).toContain('- Summary: Line one ## Fake section &lt;script&gt;alert(1)&lt;/script&gt;')
    expect(rendered).toContain('  - `upstream-diff`: `` `leading-and-trailing` ``')
    expect(rendered).toContain('  - `rest-openapi`: ```double``ticks```')
    expect(rendered).toContain('@ `` Using `createCollection()` `` -> `doc:block:node-client-token-note`')
    expect(rendered).toContain('- Validation: failed (bad `field` ## Injected; missing &lt;tag&gt;)')
    expect(rendered).not.toContain('\n## Fake')
    expect(rendered).not.toContain('\n## Injected')
    expect(rendered).not.toContain('<script>')
    expect(rendered).not.toContain('<img ')
  })

  it('defensively renders failed validation even if errors is not an array at runtime', () => {
    const item = {
      ...validUpdateTransformItem(),
      validation: { passed: false, errors: 'unexpected' as unknown as string[] },
    }
    const doc: CloudProposalsDocument = {
      schema_version: 1,
      group: 'node',
      mode: 'shared-page',
      base_pin: '1111111111111111111111111111111111111111',
      head_pin: '2222222222222222222222222222222222222222',
      model: 'gpt-5-mini',
      degraded: false,
      items: [item],
    }
    const rendered = renderCloudProposalsMarkdown(doc)
    expect(rendered).toContain('- Validation: failed\n')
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

describe('upstream contribution policy validation and truncation reporting', () => {
  function markerItem(overrides: Partial<CloudProposalItem> = {}): CloudProposalItem {
    return {
      id: 'cp-marker',
      kind: 'propose_upstream_marker',
      page: 'Client/MilvusClientV2.md',
      confidence: 'low',
      evidence: [{ source: 'cloud-param-audit', ref: 'Client/MilvusClientV2.md' }],
      summary: 'Add an upstream marker.',
      upstream_marker_request: {
        repository: 'milvus-io/web-content',
        file: 'API_Reference/sdk/v3/Client/MilvusClientV2.md',
        anchor_heading: 'Parameters',
        proposed_block_id: 'node-client-token-note',
        transform_draft: { operation: 'add', position: 'after' },
      },
      ...overrides,
    }
  }

  it('allows marker items only under the configured D2 policy and target repository', () => {
    const policyContext: CloudProposalValidationContext = {
      ...CONTEXT,
      upstreamContribution: {
        content: 'disabled',
        markers: {
          mode: 'propose-pr',
          target_repository: 'milvus-io/web-content',
          marker_only: true,
          approval: 'required',
          draft_pr: true,
        },
      },
    }
    expect(validateCloudProposalItem(markerItem(), policyContext)).toEqual({ passed: true, errors: [] })

    const mismatch = validateCloudProposalItem(markerItem({
      upstream_marker_request: {
        ...markerItem().upstream_marker_request!,
        repository: 'milvus-io/other-repo',
      },
    }), policyContext)
    expect(mismatch.passed).toBe(false)
    expect(mismatch.errors).toContain('upstream_marker_request.repository must equal capabilities.upstream_contribution.markers.target_repository (milvus-io/web-content)')

    const disabled = validateCloudProposalItem(markerItem(), {
      ...CONTEXT,
      upstreamContribution: {
        content: 'disabled',
        markers: { mode: 'disabled', marker_only: true, approval: 'required', draft_pr: true },
      },
    })
    expect(disabled.passed).toBe(false)
    expect(disabled.errors).toContain('propose_upstream_marker is disabled by capabilities.upstream_contribution.markers.mode')

    const unsafe = validateCloudProposalItem(markerItem(), {
      ...CONTEXT,
      upstreamContribution: {
        content: 'enabled',
        markers: { mode: 'propose-pr', marker_only: false, approval: 'advisory', draft_pr: false },
      },
    })
    expect(unsafe.passed).toBe(false)
    expect(unsafe.errors).toEqual(expect.arrayContaining([
      'capabilities.upstream_contribution.content must be disabled; cloud-only content is never written upstream',
      'capabilities.upstream_contribution.markers.marker_only must be true when mode is propose-pr',
      'capabilities.upstream_contribution.markers.approval must be required when mode is propose-pr',
      'capabilities.upstream_contribution.markers.draft_pr must be true when mode is propose-pr',
    ]))
  })

  it('renders explicit truncation accounting when candidates were omitted', () => {
    const doc: CloudProposalsDocument = {
      schema_version: 1,
      group: 'node',
      mode: 'shared-page',
      base_pin: '1111111111111111111111111111111111111111',
      head_pin: '2222222222222222222222222222222222222222',
      model: 'gpt-5-mini',
      degraded: false,
      truncation: {
        omittedPages: 2,
        auditTruncated: true,
        auditOmittedProposals: 4,
        auditSkippedFiles: 3,
      },
      items: [],
    }
    const rendered = renderCloudProposalsMarkdown(doc)
    expect(rendered).toContain('- Truncated: 2 changed page(s) omitted over the cap; the audit artifact was truncated; 4 audit proposal(s) omitted; 3 audit source file(s) skipped.')
  })
})
