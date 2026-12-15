// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  detectPublishPathChanges,
  parseCloudPageConfig,
  validateCloudPageId,
} from '../core/config.ts'
import { cloudReceiptPath, validateCloudPageReceipt } from '../core/receipt.ts'

const BETA_VALUES = ['PUBLIC PREVIEW', 'PRIVATE PREVIEW', 'BETA'] as const

describe('cloud-docs config and page.yaml schema', () => {
  it('accepts valid page IDs and rejects reserved, uppercase, underscore, and traversal IDs', () => {
    expect('pageId' in validateCloudPageId('cluster-privileges')).toBe(true)
    expect('pageId' in validateCloudPageId('v2-connect-1')).toBe(true)

    for (const invalid of ['active', 'Active-Page', 'cluster_privileges', '../escape', 'a/b', '']) {
      const result = validateCloudPageId(invalid)
      expect('errors' in result, invalid).toBe(true)
      if ('errors' in result) {
        expect(result.errors[0].code).toMatch(/^CONFIG_/)
      }
    }
  })

  it('parses a complete valid page.yaml with both manuals and optional legacy_feishu', () => {
    const yaml = `schema_version: 1
publish:
  - manual: guides
    path: security/cluster-privileges
  - manual: guides-byoc
    path: security/cluster-privileges
metadata:
  title: Cluster Privileges
  description: Manage fine-grained privileges.
  beta: PUBLIC PREVIEW
  added_since: "2.5"
  last_modified: "2026-08-01"
  deprecate_since: "3.0"
  notebook: false
  type: guide
  token: custom-ignored-or-explicit
  sidebar_position: 4
  keywords:
    - rbac
    - security
legacy_feishu:
  doc_token: doxcnAbc123
  migrated_from_dev_sha: "0123456789abcdef0123456789abcdef01234567"
`
    const parsed = parseCloudPageConfig('cluster-privileges', yaml, { betaValues: BETA_VALUES })
    expect('config' in parsed).toBe(true)
    if ('config' in parsed) {
      expect(parsed.config.publish).toHaveLength(2)
      expect(parsed.config.metadata?.beta).toBe('PUBLIC PREVIEW')
      expect(parsed.config.legacy_feishu?.doc_token).toBe('doxcnAbc123')
    }
  })

  it('rejects forbidden legacy fields such as source, transforms, feishu_record_id, owner, and slug', () => {
    for (const forbiddenField of [
      'source:\n  type: feishu\n  doc_token: abc',
      'transforms:\n  strip_h1: true',
      'feishu_record_id: rec123',
      'owner: docs-team',
      'slug: /custom-slug',
    ]) {
      const yaml = `schema_version: 1
publish:
  - manual: guides
    path: get-started/foo
${forbiddenField}
`
      const parsed = parseCloudPageConfig('foo', yaml, { betaValues: BETA_VALUES })
      expect('errors' in parsed, forbiddenField).toBe(true)
    }
  })

  it('rejects duplicate publish manuals, path traversal, and invalid metadata fields like BYOC beta or title_suffix', () => {
    const dupManual = parseCloudPageConfig(
      'foo',
      `schema_version: 1
publish:
  - manual: guides
    path: a/b
  - manual: guides
    path: c/d
`,
      { betaValues: BETA_VALUES },
    )
    expect('errors' in dupManual).toBe(true)

    const traversal = parseCloudPageConfig(
      'foo',
      `schema_version: 1
publish:
  - manual: guides
    path: ../escape
`,
      { betaValues: BETA_VALUES },
    )
    expect('errors' in traversal).toBe(true)

    const byocBeta = parseCloudPageConfig(
      'foo',
      `schema_version: 1
publish:
  - manual: guides
    path: a/b
metadata:
  beta: BYOC
`,
      { betaValues: BETA_VALUES },
    )
    expect('errors' in byocBeta).toBe(true)

    const forbiddenTitleSuffix = parseCloudPageConfig(
      'foo',
      `schema_version: 1
publish:
  - manual: guides
    path: a/b
metadata:
  title_suffix: Cloud
`,
      { betaValues: BETA_VALUES },
    )
    expect('errors' in forbiddenTitleSuffix).toBe(true)
  })

  it('validates optional metadata.displayed_sidebar against supported guides sidebars', () => {
    for (const sidebar of ['default', 'releasesSidebar'] as const) {
      const parsed = parseCloudPageConfig(
        'release-notes-2612',
        `schema_version: 1
publish:
  - manual: guides
    path: tutorials/get-started/release-notes/release-notes-2612
metadata:
  displayed_sidebar: ${sidebar}
`,
        { betaValues: BETA_VALUES },
      )
      expect('config' in parsed, sidebar).toBe(true)
      if ('config' in parsed) {
        expect(parsed.config.metadata?.displayed_sidebar).toBe(sidebar)
      }
    }

    for (const invalid of ['releaseSidebar', '""', '123', 'true']) {
      const parsed = parseCloudPageConfig(
        'release-notes-2612',
        `schema_version: 1
publish:
  - manual: guides
    path: tutorials/get-started/release-notes/release-notes-2612
metadata:
  displayed_sidebar: ${invalid}
`,
        { betaValues: BETA_VALUES },
      )
      expect('errors' in parsed, invalid).toBe(true)
      if ('errors' in parsed) {
        expect(parsed.errors.some(e => e.code === 'CONFIG_FIELD_INVALID')).toBe(true)
      }
    }
  })

  it('detects publish[].path changes and computes ja-JP retranslation impact warnings', () => {
    const base = parseCloudPageConfig(
      'cluster-privileges',
      `schema_version: 1
publish:
  - manual: guides
    path: old-dir/cluster-privileges
  - manual: guides-byoc
    path: security/cluster-privileges
`,
      { betaValues: BETA_VALUES },
    )
    const head = parseCloudPageConfig(
      'cluster-privileges',
      `schema_version: 1
publish:
  - manual: guides
    path: security/cluster-privileges
  - manual: guides-byoc
    path: security/cluster-privileges
`,
      { betaValues: BETA_VALUES },
    )
    expect('config' in base && 'config' in head).toBe(true)
    if ('config' in base && 'config' in head) {
      const warnings = detectPublishPathChanges(base.config, head.config)
      expect(warnings).toHaveLength(1)
      expect(warnings[0]).toMatchObject({
        code: 'PUBLISH_PATH_CHANGED',
        manual: 'guides',
        previousPath: 'old-dir/cluster-privileges',
        currentPath: 'security/cluster-privileges',
        jaJpImpact: {
          previousJaPath: 'i18n/ja-JP/docusaurus-plugin-content-docs/current/old-dir/cluster-privileges.md',
          currentJaPath: 'i18n/ja-JP/docusaurus-plugin-content-docs/current/security/cluster-privileges.md',
        },
      })
    }

    const tutBase = parseCloudPageConfig(
      'cluster-privileges',
      `schema_version: 1
publish:
  - manual: guides-byoc
    path: tutorials/old-dir/cluster-privileges
`,
      { betaValues: BETA_VALUES },
    )
    const tutHead = parseCloudPageConfig(
      'cluster-privileges',
      `schema_version: 1
publish:
  - manual: guides-byoc
    path: tutorials/security/cluster-privileges
`,
      { betaValues: BETA_VALUES },
    )
    expect('config' in tutBase && 'config' in tutHead).toBe(true)
    if ('config' in tutBase && 'config' in tutHead) {
      const warnings = detectPublishPathChanges(tutBase.config, tutHead.config)
      expect(warnings[0].jaJpImpact).toEqual({
        previousJaPath: 'i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current/tutorials/old-dir/cluster-privileges.md',
        currentJaPath: 'i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current/tutorials/security/cluster-privileges.md',
      })
    }
  })

  it('validates receipt paths and receipt JSON schema strictly', () => {
    expect(cloudReceiptPath('sample-guide')).toBe('generated/en/manifests/cloud-pages/guides/sample-guide.json')
    const valid = validateCloudPageReceipt({
      schema_version: 1,
      page_id: 'sample-guide',
      master_sha: 'a'.repeat(40),
      dev_commit: 'b'.repeat(40),
      channel: 'next',
      source_sha256: 'c'.repeat(64),
      shared_config_sha256: 'd'.repeat(64),
      outputs: [
        {
          manual: 'guides',
          path: 'content/en/guides/get-started/sample-guide.md',
          sha256: 'e'.repeat(64),
          channels: {
            current_sha256: 'f'.repeat(64),
            next_sha256: '0'.repeat(64),
          },
        },
      ],
      legacy_feishu_doc_token: 'doxcn123',
    })
    expect(valid.page_id).toBe('sample-guide')
  })
})
