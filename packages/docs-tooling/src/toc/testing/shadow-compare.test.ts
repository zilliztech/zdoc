// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { parseTocShadowCompareArgs, runTocShadowCompare } from '../commands/shadow-compare.ts'
import {
  TOC_SHADOW_DIFF_CODE,
  classifySnapshotRecordOwner,
  compareTocShadow,
  deriveLiveChannelRoutesFromDocuments,
  formatShadowCompareSummary,
  type DevContentDocMeta,
  type LiveSourceBinding,
  type ShadowCompareInput,
} from '../core/shadow-compare.ts'
import type {
  SidebarItem,
  TocPageInventory,
  TocSiteAnchorIndex,
  TocTreeDocument,
} from '../core/types.ts'

const tempDirs: string[] = []
function makeTempDir(prefix: string): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!
    rmSync(dir, { recursive: true, force: true })
  }
})

function buildEnFixture(): ShadowCompareInput {
  const tree: TocTreeDocument = {
    site: 'en',
    index: {
      schema_version: 1,
      sections: [
        {
          group: 'Deployment',
          file: 'deployment.yaml',
          key: 'category:tutorials/deployment',
          targets: ['paas'],
        },
        {
          group: 'Get Started',
          file: 'get-started.yaml',
          key: 'category:tutorials/get-started',
        },
      ],
      extra_sidebars: {
        releasesSidebar: {
          file: 'releases.yaml',
          key: 'category:tutorials/get-started/release-notes',
          label: 'Release notes',
          targets: ['saas'],
        },
      },
    },
    sections: new Map([
      [
        'deployment.yaml',
        {
          schema_version: 1,
          file: 'deployment.yaml',
          pages: [{ kind: 'page', page: 'byoc-intro' }],
        },
      ],
      [
        'get-started.yaml',
        {
          schema_version: 1,
          file: 'get-started.yaml',
          pages: [
            { kind: 'page', page: 'quick-start' },
            { kind: 'page', page: 'next-preview', channel: 'next' },
            { kind: 'page', page: 'legacy-guide', channel: 'retire-in-next' },
            {
              kind: 'link',
              label: 'Overview Shortcut',
              link: 'quick-start#overview',
              key: 'ref:tutorials/get-started/quick-start-overview',
            },
            {
              kind: 'link',
              label: 'Release notes',
              link: '/docs/changelogs',
              targets: ['saas'],
            },
          ],
        },
      ],
    ]),
    extraSidebars: new Map([
      [
        'releases.yaml',
        {
          schema_version: 1,
          file: 'releases.yaml',
          pages: [{ kind: 'page', page: 'release-notes-26' }],
        },
      ],
    ]),
    allYamlFiles: ['deployment.yaml', 'get-started.yaml', 'index.yaml', 'releases.yaml'],
  }

  const inventory: TocPageInventory = {
    site: 'en',
    pages: new Map([
      [
        'byoc-intro',
        {
          pageId: 'byoc-intro',
          owner: 'cloud-docs',
          publish: [{ manual: 'guides-byoc', path: 'tutorials/deployment/byoc-intro' }],
          title: 'BYOC Overview',
          defaultLabel: 'BYOC Overview',
        },
      ],
      [
        'quick-start',
        {
          pageId: 'quick-start',
          owner: 'shared-docs',
          publish: [
            { manual: 'guides', path: 'tutorials/get-started/quick-start' },
            { manual: 'guides-byoc', path: 'tutorials/get-started/quick-start' },
          ],
          title: 'Quickstart',
          defaultLabel: 'Quickstart',
        },
      ],
      [
        'next-preview',
        {
          pageId: 'next-preview',
          owner: 'cloud-docs',
          publish: [
            { manual: 'guides', path: 'tutorials/get-started/next-preview' },
            { manual: 'guides-byoc', path: 'tutorials/get-started/next-preview' },
          ],
          title: 'Next Preview',
          defaultLabel: 'Next Preview',
        },
      ],
      [
        'legacy-guide',
        {
          pageId: 'legacy-guide',
          owner: 'dev-fallback',
          publish: [{ manual: 'guides', path: 'tutorials/get-started/legacy-guide' }],
          title: 'Legacy Guide',
          defaultLabel: 'Legacy Guide',
        },
      ],
      [
        'release-notes-26',
        {
          pageId: 'release-notes-26',
          owner: 'dev-fallback',
          publish: [{ manual: 'guides', path: 'tutorials/get-started/release-notes/release-notes-26' }],
          title: 'Release Notes 2.6',
          defaultLabel: 'Release Notes 2.6',
        },
      ],
    ]),
  }

  const guidesSidebar: SidebarItem[] = [
    {
      type: 'category',
      label: 'Get Started',
      key: 'category:tutorials/get-started',
      items: [
        {
          type: 'doc',
          id: 'tutorials/get-started/quick-start',
          label: 'Quickstart',
          key: 'doc:tutorials/get-started/quick-start',
        },
        {
          type: 'doc',
          id: 'tutorials/get-started/next-preview',
          label: 'Next Preview',
          key: 'doc:tutorials/get-started/next-preview',
          customProps: { channel: 'next' },
        },
        {
          type: 'doc',
          id: 'tutorials/get-started/legacy-guide',
          label: 'Legacy Guide',
          key: 'doc:tutorials/get-started/legacy-guide',
          customProps: { channel: 'retire-in-next' },
        },
        {
          type: 'link',
          href: '/docs/quick-start#overview',
          label: 'Overview Shortcut',
          key: 'ref:tutorials/get-started/quick-start-overview',
        },
        {
          type: 'category',
          label: 'Release notes',
          key: 'category:tutorials/get-started/release-notes',
          items: [
            {
              type: 'doc',
              id: 'tutorials/get-started/release-notes/release-notes-26',
              label: 'Release Notes 2.6',
              key: 'doc:tutorials/get-started/release-notes/release-notes-26',
            },
          ],
        },
      ],
    },
  ]

  const guidesByocSidebar: SidebarItem[] = [
    {
      type: 'category',
      label: 'Deployment',
      key: 'category:tutorials/deployment',
      items: [
        {
          type: 'doc',
          id: 'tutorials/deployment/byoc-intro',
          label: 'BYOC Overview',
          key: 'doc:tutorials/deployment/byoc-intro',
        },
      ],
    },
    {
      type: 'category',
      label: 'Get Started',
      key: 'category:tutorials/get-started',
      items: [
        {
          type: 'doc',
          id: 'tutorials/get-started/quick-start',
          label: 'Quickstart',
          key: 'doc:tutorials/get-started/quick-start',
        },
        {
          type: 'doc',
          id: 'tutorials/get-started/next-preview',
          label: 'Next Preview',
          key: 'doc:tutorials/get-started/next-preview',
          customProps: { channel: 'next' },
        },
        {
          type: 'link',
          href: '/docs/byoc/quick-start#overview',
          label: 'Overview Shortcut',
          key: 'ref:tutorials/get-started/quick-start-overview',
        },
      ],
    },
  ]

  const devContentDocs: DevContentDocMeta[] = [
    { manual: 'guides', relativePath: 'tutorials/get-started/quick-start.md', slug: '/quick-start' },
    { manual: 'guides-byoc', relativePath: 'tutorials/get-started/quick-start.md', slug: '/quick-start' },
    { manual: 'guides-byoc', relativePath: 'tutorials/deployment/byoc-intro.md', slug: '/byoc-intro' },
    {
      manual: 'guides',
      relativePath: 'tutorials/get-started/next-preview.md',
      slug: '/next-preview',
      channel: 'next',
      token: 'tok-next-preview',
    },
    {
      manual: 'guides-byoc',
      relativePath: 'tutorials/get-started/next-preview.md',
      slug: '/next-preview',
      channel: 'next',
      token: 'tok-next-preview',
    },
    {
      manual: 'guides',
      relativePath: 'tutorials/get-started/legacy-guide.md',
      slug: '/legacy-guide',
      channel: 'retire-in-next',
      token: 'tok-legacy',
    },
    {
      manual: 'guides',
      relativePath: 'tutorials/get-started/release-notes/release-notes-26.md',
      slug: '/release-notes-26',
    },
  ]

  const liveSourceBindings: LiveSourceBinding[] = [
    { pageId: 'byoc-intro', owner: 'cloud-docs' },
    { pageId: 'quick-start', owner: 'shared-docs' },
    { pageId: 'next-preview', owner: 'cloud-docs' },
    { pageId: 'legacy-guide', owner: 'legacy-feishu' },
    { pageId: 'release-notes-26', owner: 'legacy-feishu' },
  ]

  const siteAnchors: TocSiteAnchorIndex = {
    routes: new Map([
      ['/docs/quick-start', { route: '/docs/quick-start', anchors: new Set(['overview']) }],
      ['/docs/byoc/quick-start', { route: '/docs/byoc/quick-start', anchors: new Set(['overview']) }],
    ]),
  }

  const jaLabels: Record<string, string> = {
    'category:tutorials/deployment': 'デプロイ',
    'category:tutorials/get-started': 'はじめに',
    'ref:tutorials/get-started/quick-start-overview': '概要',
    'Release notes': 'リリースノート',
  }

  return {
    site: 'en',
    tree,
    inventory,
    devSidebars: { guidesSidebar, guidesByocSidebar },
    devContentDocs,
    liveSourceBindings,
    siteAnchors,
    jaLabels,
    masterSha: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    devBaselineSha: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  }
}

function buildZhFixture(): ShadowCompareInput {
  const tree: TocTreeDocument = {
    site: 'zh-CN',
    index: {
      schema_version: 1,
      sections: [
        { group: '从这里开始', file: 'get-started.yaml', key: 'category:tutorials/get-started' },
        { group: '开发指南', file: 'development.yaml', key: 'category:tutorials/development' },
        { group: '运维指南', file: 'management.yaml', key: 'category:tutorials/management' },
        { group: '客户端参考', file: 'client-libraries.yaml', key: 'category:tutorials/client-libraries' },
        { group: '工具', file: 'tools.yaml', key: 'category:tutorials/tools' },
        { group: '产品架构', file: 'architecture.yaml', key: 'category:tutorials/product-architecture' },
      ],
      extra_sidebars: {
        releasesSidebar: {
          file: 'releases.yaml',
          key: 'category:tutorials/get-started/release-notes',
          label: '版本说明书',
          targets: ['saas'],
        },
      },
    },
    sections: new Map([
      [
        'get-started.yaml',
        {
          schema_version: 1,
          file: 'get-started.yaml',
          pages: [
            { kind: 'page', page: 'quick-start' },
            { kind: 'link', label: '版本说明书', link: '/docs/changelogs', targets: ['saas'] },
          ],
        },
      ],
      [
        'development.yaml',
        { schema_version: 1, file: 'development.yaml', pages: [{ kind: 'page', page: 'dev-a' }] },
      ],
      [
        'management.yaml',
        { schema_version: 1, file: 'management.yaml', pages: [{ kind: 'page', page: 'mgmt-a' }] },
      ],
      [
        'client-libraries.yaml',
        {
          schema_version: 1,
          file: 'client-libraries.yaml',
          pages: [{ kind: 'link', label: 'Python', link: '/reference/python', key: 'link:tutorials/client-libraries/python' }],
        },
      ],
      [
        'tools.yaml',
        {
          schema_version: 1,
          file: 'tools.yaml',
          pages: [
            { kind: 'page', page: 'zilliz-skill', targets: ['saas'] },
            { kind: 'link', label: 'Zilliz CLI', link: '/reference/cli/cli/overview', key: 'link:tutorials/tools/zilliz-cli' },
          ],
        },
      ],
      [
        'architecture.yaml',
        { schema_version: 1, file: 'architecture.yaml', pages: [{ kind: 'page', page: 'arch-a' }] },
      ],
    ]),
    extraSidebars: new Map([
      [
        'releases.yaml',
        { schema_version: 1, file: 'releases.yaml', pages: [{ kind: 'page', page: 'zh-rel-1' }] },
      ],
    ]),
    allYamlFiles: [
      'architecture.yaml',
      'client-libraries.yaml',
      'development.yaml',
      'get-started.yaml',
      'index.yaml',
      'management.yaml',
      'releases.yaml',
      'tools.yaml',
    ],
  }

  const inventory: TocPageInventory = {
    site: 'zh-CN',
    pages: new Map([
      [
        'quick-start',
        {
          pageId: 'quick-start',
          owner: 'localized-docs',
          publish: [
            { manual: 'guides', path: 'tutorials/get-started/quick-start' },
            { manual: 'guides-byoc', path: 'tutorials/get-started/quick-start' },
          ],
          title: '快速开始',
          defaultLabel: '快速开始',
        },
      ],
      [
        'dev-a',
        {
          pageId: 'dev-a',
          owner: 'localized-docs',
          publish: [
            { manual: 'guides', path: 'tutorials/development/dev-a' },
            { manual: 'guides-byoc', path: 'tutorials/development/dev-a' },
          ],
          title: '开发 A',
          defaultLabel: '开发 A',
        },
      ],
      [
        'mgmt-a',
        {
          pageId: 'mgmt-a',
          owner: 'dev-fallback',
          publish: [
            { manual: 'guides', path: 'tutorials/management/mgmt-a' },
            { manual: 'guides-byoc', path: 'tutorials/management/mgmt-a' },
          ],
          title: '运维 A',
          defaultLabel: '运维 A',
        },
      ],
      [
        'zilliz-skill',
        {
          pageId: 'zilliz-skill',
          owner: 'localized-docs',
          publish: [{ manual: 'guides', path: 'tutorials/tools/zilliz-skill' }],
          title: 'Zilliz Skill',
          defaultLabel: 'Zilliz Skill',
        },
      ],
      [
        'arch-a',
        {
          pageId: 'arch-a',
          owner: 'dev-fallback',
          publish: [
            { manual: 'guides', path: 'tutorials/product-architecture/arch-a' },
            { manual: 'guides-byoc', path: 'tutorials/product-architecture/arch-a' },
          ],
          title: '架构 A',
          defaultLabel: '架构 A',
        },
      ],
      [
        'zh-rel-1',
        {
          pageId: 'zh-rel-1',
          owner: 'dev-fallback',
          publish: [{ manual: 'guides', path: 'tutorials/get-started/release-notes/zh-rel-1' }],
          title: '发版 1',
          defaultLabel: '发版 1',
        },
      ],
    ]),
  }

  // Raw zh-CN guides.sidebar.js still carries the thin "工具" slot that
  // spliceZhToolsSidebar replaces at TOOLS_NAV_POSITION = 4 with tools.sidebar.js
  const guidesSidebar: SidebarItem[] = [
    {
      type: 'category',
      label: '从这里开始',
      key: 'category:tutorials/get-started',
      items: [
        { type: 'doc', id: 'tutorials/get-started/quick-start', label: '快速开始', key: 'doc:tutorials/get-started/quick-start' },
        {
          type: 'category',
          label: '版本说明书',
          key: 'category:tutorials/get-started/release-notes',
          items: [
            { type: 'doc', id: 'tutorials/get-started/release-notes/zh-rel-1', label: '发版 1', key: 'doc:tutorials/get-started/release-notes/zh-rel-1' },
          ],
        },
      ],
    },
    {
      type: 'category',
      label: '开发指南',
      key: 'category:tutorials/development',
      items: [{ type: 'doc', id: 'tutorials/development/dev-a', label: '开发 A', key: 'doc:tutorials/development/dev-a' }],
    },
    {
      type: 'category',
      label: '运维指南',
      key: 'category:tutorials/management',
      items: [{ type: 'doc', id: 'tutorials/management/mgmt-a', label: '运维 A', key: 'doc:tutorials/management/mgmt-a' }],
    },
    {
      type: 'category',
      label: '客户端参考',
      key: 'category:tutorials/client-libraries',
      items: [{ type: 'link', href: '/reference/python', label: 'Python', key: 'link:tutorials/client-libraries/python' }],
    },
    {
      type: 'category',
      label: '工具',
      key: 'category:tutorials/tools',
      items: [{ type: 'link', href: '/reference/cli/cli/overview', label: 'Zilliz CLI', key: 'link:tutorials/tools/zilliz-cli' }],
    },
    {
      type: 'category',
      label: '产品架构',
      key: 'category:tutorials/product-architecture',
      items: [{ type: 'doc', id: 'tutorials/product-architecture/arch-a', label: '架构 A', key: 'doc:tutorials/product-architecture/arch-a' }],
    },
  ]

  const toolsSidebar: SidebarItem[] = [
    {
      type: 'category',
      label: '工具',
      key: 'category:tutorials/tools',
      items: [
        { type: 'doc', id: 'tutorials/tools/zilliz-skill', label: 'Zilliz Skill', key: 'doc:tutorials/tools/zilliz-skill' },
        { type: 'link', href: '/reference/cli/cli/overview', label: 'Zilliz CLI', key: 'link:tutorials/tools/zilliz-cli' },
      ],
    },
  ]

  const guidesByocSidebar: SidebarItem[] = [
    {
      type: 'category',
      label: '从这里开始',
      key: 'category:tutorials/get-started',
      items: [{ type: 'doc', id: 'tutorials/get-started/quick-start', label: '快速开始', key: 'doc:tutorials/get-started/quick-start' }],
    },
    {
      type: 'category',
      label: '开发指南',
      key: 'category:tutorials/development',
      items: [{ type: 'doc', id: 'tutorials/development/dev-a', label: '开发 A', key: 'doc:tutorials/development/dev-a' }],
    },
    {
      type: 'category',
      label: '运维指南',
      key: 'category:tutorials/management',
      items: [{ type: 'doc', id: 'tutorials/management/mgmt-a', label: '运维 A', key: 'doc:tutorials/management/mgmt-a' }],
    },
    {
      type: 'category',
      label: '客户端参考',
      key: 'category:tutorials/client-libraries',
      items: [{ type: 'link', href: '/reference/python', label: 'Python', key: 'link:tutorials/client-libraries/python' }],
    },
    {
      type: 'category',
      label: '工具',
      key: 'category:tutorials/tools',
      items: [{ type: 'link', href: '/reference/cli/cli/overview', label: 'Zilliz CLI', key: 'link:tutorials/tools/zilliz-cli' }],
    },
    {
      type: 'category',
      label: '产品架构',
      key: 'category:tutorials/product-architecture',
      items: [{ type: 'doc', id: 'tutorials/product-architecture/arch-a', label: '架构 A', key: 'doc:tutorials/product-architecture/arch-a' }],
    },
  ]

  const liveSourceBindings: LiveSourceBinding[] = [
    { pageId: 'quick-start', owner: 'localized-docs' },
    { pageId: 'dev-a', owner: 'localized-docs' },
    { pageId: 'mgmt-a', owner: 'legacy-feishu' },
    { pageId: 'zilliz-skill', owner: 'localized-docs' },
    { pageId: 'arch-a', owner: 'legacy-feishu' },
    { pageId: 'zh-rel-1', owner: 'legacy-feishu' },
  ]

  return {
    site: 'zh-CN',
    tree,
    inventory,
    devSidebars: { guidesSidebar, guidesByocSidebar, toolsSidebar },
    devContentDocs: [],
    liveSourceBindings,
  }
}

describe('TOC Shadow Mode 6-axis comparison core', () => {
  it('passes with 0 diffs across all 6 axes for EN and formats a clean Markdown summary', () => {
    const report = compareTocShadow(buildEnFixture())
    expect(report.schema_version).toBe(1)
    expect(report.site).toBe('en')
    expect(report.ok).toBe(true)
    expect(report.total_diffs).toBe(0)
    expect(report.diagnostic_code).toBeNull()
    expect(report.diffs).toEqual([])
    expect(report.axes.sidebars.ok).toBe(true)
    expect(report.axes.publish_sets.ok).toBe(true)
    expect(report.axes.channel_routes).toMatchObject({ ok: true, expected_count: 3, actual_count: 3 })
    expect(report.axes.inline_links).toMatchObject({ ok: true, expected_count: 3, actual_count: 3 })
    expect(report.axes.source_bindings).toMatchObject({ ok: true, expected_count: 5, actual_count: 5 })
    expect(report.axes.ja_sidebar_labels.ok).toBe(true)
    expect(report.axes.ja_sidebar_labels.skipped).toBeUndefined()

    const summary = formatShadowCompareSummary(report)
    expect(summary).toContain('PASS (0 diffs)')
    expect(summary).toContain('`sidebars` | PASS')
    expect(summary).toContain('`ja_sidebar_labels` | PASS')
  })

  it('passes with 0 diffs for zh-CN with tools.sidebar.js spliced at position 4 and ja_sidebar_labels skipped', () => {
    const report = compareTocShadow(buildZhFixture())
    expect(report.ok).toBe(true)
    expect(report.total_diffs).toBe(0)
    expect(report.axes.sidebars.ok).toBe(true)
    expect(report.axes.publish_sets.ok).toBe(true)
    expect(report.axes.source_bindings.ok).toBe(true)
    expect(report.axes.ja_sidebar_labels).toMatchObject({
      ok: true,
      diff_count: 0,
      skipped: true,
    })
  })

  it('Axis 1 (sidebars): detects sibling order shift and missing releasesSidebar item with TOC_SHADOW_DIFF_NONZERO', () => {
    const fixture = buildEnFixture()
    // Swap quick-start and next-preview order in toc/get-started.yaml
    const getStarted = fixture.tree.sections.get('get-started.yaml')!
    const reorderedPages = [...getStarted.pages]
    ;[reorderedPages[0], reorderedPages[1]] = [reorderedPages[1], reorderedPages[0]]
    ;(fixture.tree.sections as Map<string, typeof getStarted>).set('get-started.yaml', {
      ...getStarted,
      pages: reorderedPages,
    })
    // Drop release-notes-26 from releases.yaml
    ;(fixture.tree.extraSidebars as Map<string, { schema_version: 1; file: string; pages: [] }>).set(
      'releases.yaml',
      { schema_version: 1, file: 'releases.yaml', pages: [] },
    )

    const report = compareTocShadow(fixture)
    expect(report.ok).toBe(false)
    expect(report.diagnostic_code).toBe(TOC_SHADOW_DIFF_CODE)
    expect(report.axes.sidebars.ok).toBe(false)

    const sidebarDiffs = report.diffs.filter(d => d.axis === 'sidebars')
    expect(sidebarDiffs.every(d => d.code === TOC_SHADOW_DIFF_CODE)).toBe(true)
    expect(sidebarDiffs.some(d => d.scope === 'guides' && d.path.endsWith('.order'))).toBe(true)
    expect(
      sidebarDiffs.some(
        d => d.scope === 'releasesSidebar' && d.kind === 'missing_in_toc' && d.path.includes('release-notes-26'),
      ),
    ).toBe(true)

    const summary = formatShadowCompareSummary(report, { maxDiffs: 2 })
    expect(summary).toContain(TOC_SHADOW_DIFF_CODE)
    expect(summary).toContain('additional diff(s)')
  })

  it('Axis 2 (publish_sets): detects target ownership narrowing and missing BYOC page', () => {
    const fixture = buildEnFixture()
    const getStarted = fixture.tree.sections.get('get-started.yaml')!
    ;(fixture.tree.sections as Map<string, typeof getStarted>).set('get-started.yaml', {
      ...getStarted,
      pages: getStarted.pages.map(node =>
        node.kind === 'page' && node.page === 'quick-start'
          ? { ...node, targets: ['saas'] as const }
          : node,
      ),
    })

    const report = compareTocShadow(fixture)
    expect(report.ok).toBe(false)
    expect(report.axes.publish_sets.ok).toBe(false)
    const pubDiffs = report.diffs.filter(d => d.axis === 'publish_sets')
    expect(pubDiffs.some(d => d.scope === 'guides-byoc' && d.kind === 'missing_in_toc' && d.path === 'docId:tutorials/get-started/quick-start')).toBe(true)
    expect(pubDiffs.some(d => d.scope === 'ownership' && d.kind === 'mismatch' && d.path === 'slug:quick-start')).toBe(true)
  })

  it('Axis 3 (channel_routes): detects missing next route and applies release-channel-routes token propagation', () => {
    // 1. Token propagation parity with apps/docs/plugins/release-channel-routes/index.js
    const propagated = deriveLiveChannelRoutesFromDocuments([
      {
        manual: 'guides',
        relativePath: 'tutorials/a.md',
        slug: '/page-a',
        channel: 'next',
        token: 'shared-feishu-token',
      },
      {
        manual: 'guides-byoc',
        relativePath: 'tutorials/a.md',
        slug: '/page-a',
        // no explicit channel on BYOC copy, but shares token -> must propagate!
        token: 'shared-feishu-token',
      },
      {
        manual: 'guides',
        relativePath: 'tutorials/old.md',
        slug: '/old-page',
        channel: 'retire-in-next',
        token: 'retired-token',
      },
    ])
    expect(propagated.nextRoutes).toEqual(['/docs/byoc/page-a', '/docs/page-a'])
    expect(propagated.retiredRoutes).toEqual(['/docs/old-page'])

    // 2. Missing NEXT route in toc/ (next-preview flipped to current in toc/ while live frontmatter says next)
    const fixture = buildEnFixture()
    const getStarted = fixture.tree.sections.get('get-started.yaml')!
    ;(fixture.tree.sections as Map<string, typeof getStarted>).set('get-started.yaml', {
      ...getStarted,
      pages: getStarted.pages.map(node =>
        node.kind === 'page' && node.page === 'next-preview'
          ? { kind: 'page' as const, page: 'next-preview' }
          : node,
      ),
    })

    const report = compareTocShadow(fixture)
    expect(report.ok).toBe(false)
    expect(report.axes.channel_routes.ok).toBe(false)
    const channelDiffs = report.diffs.filter(d => d.axis === 'channel_routes')
    expect(channelDiffs.map(d => `${d.scope}:${d.kind}:${d.path}`)).toEqual([
      'nextRoutes:missing_in_toc:/docs/byoc/next-preview',
      'nextRoutes:missing_in_toc:/docs/next-preview',
    ])
  })

  it('Axis 4 (inline_links): detects href/anchor drift and unresolved anchors against siteAnchors', () => {
    const fixture = buildEnFixture()
    const getStarted = fixture.tree.sections.get('get-started.yaml')!
    ;(fixture.tree.sections as Map<string, typeof getStarted>).set('get-started.yaml', {
      ...getStarted,
      pages: getStarted.pages.map(node =>
        node.kind === 'link' && node.key === 'ref:tutorials/get-started/quick-start-overview'
          ? { ...node, link: 'quick-start#broken-anchor' }
          : node,
      ),
    })

    const report = compareTocShadow(fixture)
    expect(report.ok).toBe(false)
    expect(report.axes.inline_links.ok).toBe(false)
    const linkDiffs = report.diffs.filter(d => d.axis === 'inline_links')
    expect(linkDiffs.some(d => d.scope === 'guides' && d.path.endsWith('.href'))).toBe(true)
    expect(linkDiffs.some(d => d.scope === 'guides-byoc' && d.path.endsWith('.href'))).toBe(true)
    expect(linkDiffs.some(d => d.scope === 'guides' && d.path.endsWith('.anchor'))).toBe(true)
    expect(linkDiffs.some(d => d.scope === 'guides-byoc' && d.path.endsWith('.anchor'))).toBe(true)
  })

  it('Axis 5 (source_bindings): catches owner mismatches, ambiguous owners, unbound GitHub doc_links, and tracks Phase 2 pre-cutover staged pages cleanly', () => {
    // classifySnapshotRecordOwner semantics
    expect(
      classifySnapshotRecordOwner({
        source_kind: undefined,
        doc_link: 'https://zilliverse.feishu.cn/wiki/ABC',
      }),
    ).toEqual({ owner: 'legacy-feishu', pendingFeishuCutover: true })

    expect(
      classifySnapshotRecordOwner({
        source_kind: undefined,
        doc_link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/byoc-intro',
      }),
    ).toEqual({
      owner: 'legacy-feishu',
      pendingFeishuCutover: false,
      declaredGitHubOwner: 'cloud-docs',
    })

    // 1. Phase 2 pre-cutover staged Git page (doc_link still Feishu) -> 0 diffs, tracked count
    const stagedFixture = buildEnFixture()
    stagedFixture.inventory.pages.get('legacy-guide')!.owner = 'cloud-docs'
    stagedFixture.liveSourceBindings = stagedFixture.liveSourceBindings!.map(binding =>
      binding.pageId === 'legacy-guide'
        ? { pageId: 'legacy-guide', owner: 'legacy-feishu', pendingFeishuCutover: true }
        : binding,
    )
    const stagedReport = compareTocShadow(stagedFixture)
    expect(stagedReport.ok).toBe(true)
    expect(stagedReport.axes.source_bindings.staged_pre_cutover_count).toBe(1)

    // 2. Real owner mismatch (live consumed shared-docs, inventory says cloud-docs) -> DIFF
    const mismatchFixture = buildEnFixture()
    mismatchFixture.inventory.pages.get('quick-start')!.owner = 'cloud-docs'
    const mismatchReport = compareTocShadow(mismatchFixture)
    expect(mismatchReport.ok).toBe(false)
    expect(mismatchReport.axes.source_bindings.ok).toBe(false)
    expect(mismatchReport.diffs).toContainEqual(
      expect.objectContaining({
        code: TOC_SHADOW_DIFF_CODE,
        axis: 'source_bindings',
        path: 'page:quick-start',
        kind: 'mismatch',
        expected: 'shared-docs',
        actual: 'cloud-docs',
      }),
    )

    // 3. Ambiguous owner -> DIFF
    const ambiguousFixture = buildEnFixture()
    ambiguousFixture.inventory.pages.get('byoc-intro')!.ambiguousOwners = ['shared-docs', 'cloud-docs']
    const ambiguousReport = compareTocShadow(ambiguousFixture)
    expect(ambiguousReport.axes.source_bindings.ok).toBe(false)
    expect(
      ambiguousReport.diffs.some(
        d => d.axis === 'source_bindings' && d.path === 'page:byoc-intro' && /ambiguous/i.test(d.message),
      ),
    ).toBe(true)
  })

  it('Axis 6 (ja_sidebar_labels): detects ja-JP key mismatch and untranslated key regressions across guides and guides-byoc', () => {
    const fixture = buildEnFixture()
    // Mutate the Deployment category key in index.yaml so ja-JP translation key breaks
    fixture.tree.index = {
      ...fixture.tree.index,
      sections: fixture.tree.index.sections.map(section =>
        section.file === 'deployment.yaml'
          ? { ...section, key: 'category:tutorials/deployment-renamed' }
          : section,
      ),
    }

    const report = compareTocShadow(fixture)
    expect(report.ok).toBe(false)
    expect(report.axes.ja_sidebar_labels.ok).toBe(false)
    const jaDiffs = report.diffs.filter(d => d.axis === 'ja_sidebar_labels')
    expect(
      jaDiffs.some(
        d =>
          d.scope === 'ja:guides-byoc' &&
          d.kind === 'missing_in_toc' &&
          d.path === 'sidebar.default.category.category:tutorials/deployment',
      ),
    ).toBe(true)
    expect(
      jaDiffs.some(
        d =>
          d.scope === 'ja:guides-byoc' &&
          d.kind === 'extra_in_toc' &&
          d.path.includes('category:tutorials/deployment-renamed'),
      ),
    ).toBe(true)
  })
})

describe('toc shadow-compare CLI & adapter safety', () => {
  it('validates CLI arguments cleanly', () => {
    expect(() => parseTocShadowCompareArgs(['--site', 'en'])).toThrow(/--dev-root is required/)
    expect(() =>
      parseTocShadowCompareArgs(['--site', 'en', '--dev-root', '/tmp/d', '--report-only', '--fail-on-diff']),
    ).toThrow(/Cannot combine --report-only and --fail-on-diff/)
    expect(() => parseTocShadowCompareArgs(['--site', 'fr', '--dev-root', '/tmp/d'])).toThrow(
      /Unsupported --site value/,
    )
    expect(
      parseTocShadowCompareArgs([
        '--site',
        'all',
        '--dev-root',
        '/tmp/d',
        '--report-only',
        '--master-sha',
        'abc',
        '--dev-sha',
        'def',
        '--json',
      ]),
    ).toEqual({
      site: 'all',
      tocRoot: 'toc',
      devRoot: '/tmp/d',
      reportOnly: true,
      masterSha: 'abc',
      devSha: 'def',
      json: true,
    })
  })

  it('runs --site all end-to-end, enforces --fail-on-diff vs --report-only, and blocks protected/symlink writes', async () => {
    const workspace = makeTempDir('toc-shadow-cli-')
    const repoRoot = join(workspace, 'repo')
    const devRoot = join(workspace, 'dev')
    const outRoot = join(workspace, 'out')
    mkdirSync(outRoot, { recursive: true })

    // Seed minimal EN + ZH repo & dev roots
    mkdirSync(join(repoRoot, 'cloud-docs/guides/pages/quick-start'), { recursive: true })
    writeFileSync(
      join(repoRoot, 'cloud-docs/guides/pages/quick-start/page.yaml'),
      'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/get-started/quick-start\n  - manual: guides-byoc\n    path: tutorials/get-started/quick-start\n',
    )
    writeFileSync(
      join(repoRoot, 'cloud-docs/guides/pages/quick-start/source.md'),
      '---\ntitle: "Quickstart"\n---\n\n# Quickstart\n',
    )
    mkdirSync(join(repoRoot, 'localized-docs/zh-CN/guides/pages/quick-start'), { recursive: true })
    writeFileSync(
      join(repoRoot, 'localized-docs/zh-CN/guides/pages/quick-start/page.yaml'),
      'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/get-started/quick-start\n  - manual: guides-byoc\n    path: tutorials/get-started/quick-start\n',
    )
    writeFileSync(
      join(repoRoot, 'localized-docs/zh-CN/guides/pages/quick-start/source.md'),
      '---\ntitle: "快速开始"\n---\n\n# 快速开始\n',
    )
    mkdirSync(join(repoRoot, 'config/translation'), { recursive: true })
    writeFileSync(
      join(repoRoot, 'config/translation/ja-JP-sidebar-labels.json'),
      JSON.stringify({ schemaVersion: 1, labels: { 'category:tutorials/get-started': 'はじめに' } }),
    )

    mkdirSync(join(repoRoot, 'toc/en/guides'), { recursive: true })
    writeFileSync(
      join(repoRoot, 'toc/en/guides/index.yaml'),
      'sections:\n  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }\n',
    )
    writeFileSync(join(repoRoot, 'toc/en/guides/get-started.yaml'), 'pages:\n  - quick-start\n')

    mkdirSync(join(repoRoot, 'toc/zh-CN/guides'), { recursive: true })
    writeFileSync(
      join(repoRoot, 'toc/zh-CN/guides/index.yaml'),
      'sections:\n  - { group: 从这里开始, file: get-started.yaml, key: category:tutorials/get-started }\n',
    )
    writeFileSync(join(repoRoot, 'toc/zh-CN/guides/get-started.yaml'), 'pages:\n  - quick-start\n')

    // Dev sidebars, content, snapshots for both sites
    for (const [site, groupLabel, pageTitle, sourceKind] of [
      ['en', 'Get Started', 'Quickstart', 'cloud-page'],
      ['zh-CN', '从这里开始', '快速开始', 'localized-page'],
    ] as const) {
      mkdirSync(join(devRoot, `generated/${site}/sidebars`), { recursive: true })
      const sidebar = [
        {
          type: 'category',
          label: groupLabel,
          key: 'category:tutorials/get-started',
          items: [
            {
              type: 'doc',
              id: 'tutorials/get-started/quick-start',
              label: pageTitle,
              key: 'doc:tutorials/get-started/quick-start',
            },
          ],
        },
      ]
      writeFileSync(join(devRoot, `generated/${site}/sidebars/guides.sidebar.js`), `module.exports = ${JSON.stringify(sidebar)};\n`)
      writeFileSync(join(devRoot, `generated/${site}/sidebars/guides-byoc.sidebar.js`), `module.exports = ${JSON.stringify(sidebar)};\n`)
      mkdirSync(join(devRoot, `content/${site}/guides/tutorials/get-started`), { recursive: true })
      mkdirSync(join(devRoot, `content/${site}/byoc/tutorials/get-started`), { recursive: true })
      writeFileSync(join(devRoot, `content/${site}/guides/tutorials/get-started/quick-start.md`), `---\ntitle: "${pageTitle}"\nslug: /quick-start\n---\n`)
      writeFileSync(join(devRoot, `content/${site}/byoc/tutorials/get-started/quick-start.md`), `---\ntitle: "${pageTitle}"\nslug: /quick-start\n---\n`)
      mkdirSync(join(devRoot, 'packages/docs-tooling/src/lark/meta/snapshots'), { recursive: true })
      const snapName = site === 'en' ? 'guides-uat-last-success.json' : 'guides-zh-CN-uat-last-success.json'
      writeFileSync(
        join(devRoot, 'packages/docs-tooling/src/lark/meta/snapshots', snapName),
        JSON.stringify({ records: [{ slug: 'quick-start', placement_type: 'canonical', source_kind: sourceKind }] }),
      )
    }

    // 1. Clean --site all pass
    const reportPath = join(outRoot, 'all-report.json')
    const summaryPath = join(outRoot, 'all-summary.md')
    let stdout = ''
    const passCode = await runTocShadowCompare(
      {
        site: 'all',
        tocRoot: 'toc',
        devRoot,
        repositoryRoot: repoRoot,
        reportOut: reportPath,
        summaryOut: summaryPath,
        reportOnly: false,
        json: true,
      },
      text => { stdout += text },
      () => {},
    )
    expect(passCode).toBe(0)
    expect(JSON.parse(stdout)).toMatchObject({ schema_version: 1, site: 'all', ok: true, total_diffs: 0 })
    expect(JSON.parse(readFileSync(reportPath, 'utf8'))).toMatchObject({ ok: true, total_diffs: 0 })
    expect(readFileSync(summaryPath, 'utf8')).toContain('PASS (0 diffs)')

    // 2. Reject writing report into protected paths or symlinks
    const symlinkTarget = join(workspace, 'symlink-dir')
    mkdirSync(symlinkTarget, { recursive: true })
    const symlinkOut = join(workspace, 'symlink-out')
    symlinkSync(symlinkTarget, symlinkOut)

    for (const badPath of [
      join(devRoot, 'generated/en/shadow.json'),
      join(devRoot, 'content/en/shadow.json'),
      join(repoRoot, 'toc/en/shadow.json'),
      join(symlinkOut, 'shadow.json'),
    ]) {
      let err = ''
      const badCode = await runTocShadowCompare(
        {
          site: 'en',
          tocRoot: 'toc',
          devRoot,
          repositoryRoot: repoRoot,
          reportOut: badPath,
          reportOnly: true,
        },
        () => {},
        text => { err += text },
      )
      expect(badCode).toBe(1)
      expect(err).toMatch(/protected|must not use symlinks/)
      expect(existsSync(badPath)).toBe(false)
    }

    // 3. Inject drift -> --fail-on-diff exits 1, --report-only exits 0 with TOC_SHADOW_DIFF_NONZERO
    writeFileSync(
      join(repoRoot, 'toc/en/guides/get-started.yaml'),
      'pages:\n  - { page: quick-start, label: Renamed Label }\n',
    )
    const driftReportPath = join(outRoot, 'drift-en.json')
    let errText = ''
    const reportOnlyCode = await runTocShadowCompare(
      {
        site: 'en',
        tocRoot: 'toc',
        devRoot,
        repositoryRoot: repoRoot,
        reportOut: driftReportPath,
        reportOnly: true,
      },
      () => {},
      text => { errText += text },
    )
    expect(reportOnlyCode).toBe(0)
    expect(errText).toContain(TOC_SHADOW_DIFF_CODE)
    expect(JSON.parse(readFileSync(driftReportPath, 'utf8'))).toMatchObject({
      ok: false,
      diagnostic_code: TOC_SHADOW_DIFF_CODE,
    })

    const failOnDiffCode = await runTocShadowCompare(
      {
        site: 'en',
        tocRoot: 'toc',
        devRoot,
        repositoryRoot: repoRoot,
        reportOnly: false,
      },
      () => {},
      () => {},
    )
    expect(failOnDiffCode).toBe(1)
  })
})
