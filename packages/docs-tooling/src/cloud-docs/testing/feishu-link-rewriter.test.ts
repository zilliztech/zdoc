// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  buildFeishuLinkIndex,
  parseLinkOverridesJson,
  rewriteFeishuLinks,
} from '../core/feishu-link-rewriter.ts'

describe('feishu-link-rewriter', () => {
  const sampleSnapshot = {
    schema_version: 3,
    manual: 'guides',
    records: [
      {
        record_id: 'recTargetA',
        slug: 'cluster-privileges',
        title: 'Cluster Privileges',
        doc_token: 'docTokenA1111111111111111',
        node_token: 'nodeTokenA222222222222222',
        origin_node_token: 'origTokenA333333333333333',
        obj_token: 'objTokenA4444444444444444',
        publish_targets: ['Zilliz.SaaS', 'Zilliz.PaaS'],
      },
      {
        record_id: 'recByocOnly',
        slug: 'byoc-network-setup',
        title: 'BYOC Network Setup',
        doc_token: 'byocTokenB111111111111111',
        publish_targets: ['Zilliz.PaaS'],
      },
    ],
  }

  const activePages = [
    {
      page: 'cluster-privileges',
      record: 'recTargetA',
      feishu_token: 'nodeTokenA222222222222222',
      feishu_aliases: ['activeAliasA5555555555555'],
      anchors: {
        doxcnBlockRole1234567890: 'role-matrix',
      },
    },
  ]

  it('resolves all 4 Feishu token aliases, larksuite.com URLs, and block_id anchors while skipping code blocks and inline code', () => {
    const index = buildFeishuLinkIndex({
      snapshot: sampleSnapshot,
      activePages,
    })

    const inputMd = `# Guide

See [Doc Token](https://zilliverse.feishu.cn/docx/docTokenA1111111111111111).
See [Node Token](https://zilliverse.feishu.cn/wiki/nodeTokenA222222222222222#doxcnBlockRole1234567890).
See [Origin Token](https://tenant.larksuite.com/docs/origTokenA333333333333333#overview).
See [Obj Token](https://zilliverse.feishu.cn/doc/objTokenA4444444444444444).
See [Active Alias](https://zilliverse.feishu.cn/wiki/activeAliasA5555555555555).
See [BYOC Only](https://zilliverse.feishu.cn/wiki/byocTokenB111111111111111).

Inline code \`https://zilliverse.feishu.cn/wiki/unmappedInlineToken123\` is ignored.

\`\`\`markdown
[Fenced Link](https://zilliverse.feishu.cn/wiki/unmappedFenceToken123)
\`\`\`
`

    const res = rewriteFeishuLinks({
      markdown: inputMd,
      currentPageId: 'sample-guide',
      currentManuals: ['guides'],
      index,
      context: { file: 'cloud-docs/guides/pages/sample-guide/source.md' },
    })

    expect(res.errors).toEqual([])
    expect(res.rewrites).toHaveLength(6)
    expect(res.markdown).toContain('[Doc Token](./cluster-privileges)')
    expect(res.markdown).toContain('[Node Token](./cluster-privileges#role-matrix)')
    expect(res.markdown).toContain('[Origin Token](./cluster-privileges#overview)')
    expect(res.markdown).toContain('[Obj Token](./cluster-privileges)')
    expect(res.markdown).toContain('[Active Alias](./cluster-privileges)')
    expect(res.markdown).toContain('[BYOC Only](/docs/byoc/byoc-network-setup)')
    expect(res.markdown).toContain('`https://zilliverse.feishu.cn/wiki/unmappedInlineToken123`')
    expect(res.markdown).toContain('https://zilliverse.feishu.cn/wiki/unmappedFenceToken123')
  })

  it('fails explicitly with IMPORT_UNRESOLVED_FEISHU_LINK for unknown tokens or unmapped block anchors and succeeds with --link-overrides', () => {
    const baseIndex = buildFeishuLinkIndex({
      snapshot: sampleSnapshot,
      activePages,
    })

    const brokenMd = `# Guide

Broken link to [Missing Page](https://zilliverse.feishu.cn/wiki/UnknownToken9999999999#UnknownBlockId1234567890).
`
    const failed = rewriteFeishuLinks({
      markdown: brokenMd,
      currentPageId: 'sample-guide',
      currentManuals: ['guides'],
      index: baseIndex,
      context: { file: 'cloud-docs/guides/pages/sample-guide/source.md', page: 'sample-guide' },
    })

    expect(failed.errors).toHaveLength(1)
    expect(failed.errors[0].code).toBe('IMPORT_UNRESOLVED_FEISHU_LINK')
    expect(failed.errors[0].line).toBe(3)
    expect(failed.errors[0].file).toBe('cloud-docs/guides/pages/sample-guide/source.md')
    expect(failed.errors[0].detail).toMatchObject({
      token: 'UnknownToken9999999999',
    })

    const overrides = parseLinkOverridesJson(
      JSON.stringify({
        UnknownToken9999999999: {
          target: './resolved-target',
          anchors: {
            UnknownBlockId1234567890: 'target-section',
          },
        },
      }),
    )
    const fixedIndex = buildFeishuLinkIndex({
      snapshot: sampleSnapshot,
      activePages,
      linkOverrides: overrides,
    })

    const fixed = rewriteFeishuLinks({
      markdown: brokenMd,
      currentPageId: 'sample-guide',
      currentManuals: ['guides'],
      index: fixedIndex,
      context: { file: 'cloud-docs/guides/pages/sample-guide/source.md', page: 'sample-guide' },
    })

    expect(fixed.errors).toEqual([])
    expect(fixed.markdown).toContain('[Missing Page](./resolved-target#target-section)')
  })

  it('allows normal kebab-case heading anchors >= 20 chars while still rejecting unmapped Feishu block IDs', () => {
    const baseIndex = buildFeishuLinkIndex({
      snapshot: sampleSnapshot,
      activePages,
    })

    const slugAnchorMd = `# Guide

See [Update Email](https://zilliverse.feishu.cn/wiki/docTokenA1111111111111111#update-account-email-address).
`
    const slugOk = rewriteFeishuLinks({
      markdown: slugAnchorMd,
      currentPageId: 'sample-guide',
      currentManuals: ['guides'],
      index: baseIndex,
      context: { file: 'cloud-docs/guides/pages/sample-guide/source.md', page: 'sample-guide' },
    })
    expect(slugOk.errors).toEqual([])
    expect(slugOk.markdown).toContain('[Update Email](./cluster-privileges#update-account-email-address)')

    const unmappedBlockMd = `# Guide

Bad dox block: [Dox](https://zilliverse.feishu.cn/wiki/docTokenA1111111111111111#doxcnUnmappedBlock123456).
Bad base62 block: [Base62](https://zilliverse.feishu.cn/wiki/docTokenA1111111111111111#UnknownBlockId1234567890).
`
    const blockFailed = rewriteFeishuLinks({
      markdown: unmappedBlockMd,
      currentPageId: 'sample-guide',
      currentManuals: ['guides'],
      index: baseIndex,
      context: { file: 'cloud-docs/guides/pages/sample-guide/source.md', page: 'sample-guide' },
    })
    expect(blockFailed.errors).toHaveLength(2)
    expect(blockFailed.errors.map(e => e.code)).toEqual([
      'IMPORT_UNRESOLVED_FEISHU_LINK',
      'IMPORT_UNRESOLVED_FEISHU_LINK',
    ])
  })

  it('preserves public Lark/Feishu developer platform documentation links while still blocking tenant internal URLs', () => {
    const baseIndex = buildFeishuLinkIndex({
      snapshot: sampleSnapshot,
      activePages,
    })

    const markdown = `# Notification Channels

Follow [Lark Custom Bot](https://open.larksuite.com/document/client-docs/bot-v3/add-custom-bot) and [Feishu Open Platform](https://open.feishu.cn/document/client-docs/bot-v3/add-custom-bot) or [Lark Home](https://www.larksuite.com/en_us/).
`
    const ok = rewriteFeishuLinks({
      markdown,
      currentPageId: 'manage-notification-channels',
      currentManuals: ['guides', 'guides-byoc'],
      index: baseIndex,
      context: { file: 'cloud-docs/guides/pages/manage-notification-channels/source.md', page: 'manage-notification-channels' },
    })
    expect(ok.errors).toEqual([])
    expect(ok.rewrites).toEqual([])
    expect(ok.markdown).toContain('https://open.larksuite.com/document/client-docs/bot-v3/add-custom-bot')
    expect(ok.markdown).toContain('https://open.feishu.cn/document/client-docs/bot-v3/add-custom-bot')

    const tenantInternal = `# Bad

See [Internal Base](https://zilliverse.feishu.cn/base/AppToken1234567890) and [Public Wiki](https://open.larksuite.com/wiki/UnmappedToken123456).
`
    const blocked = rewriteFeishuLinks({
      markdown: tenantInternal,
      currentPageId: 'manage-notification-channels',
      currentManuals: ['guides'],
      index: baseIndex,
      context: { file: 'cloud-docs/guides/pages/manage-notification-channels/source.md', page: 'manage-notification-channels' },
    })
    expect(blocked.errors.map(e => e.code)).toEqual([
      'IMPORT_UNRESOLVED_FEISHU_LINK',
      'IMPORT_UNRESOLVED_FEISHU_LINK',
    ])
  })
})
