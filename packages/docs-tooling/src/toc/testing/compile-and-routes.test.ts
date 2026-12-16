// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { deriveExpectedChannelRoutes, formatChannelRoutesFile } from '../core/channel-routes.ts'
import { compileToc, deriveGroupKey, deriveLinkKey } from '../core/compile.ts'
import { checkJaSidebarLabelCoverage } from '../core/ja-labels.ts'
import { classifyTocLink, parseTocIndexYaml, parseTocSectionYaml } from '../core/schema.ts'
import type {
  SidebarCategoryItem,
  SidebarLinkItem,
  TocPageInventory,
  TocPageMetadata,
  TocSectionDocument,
  TocTreeDocument,
} from '../core/types.ts'

function buildTree(
  indexYaml: string,
  sectionYamls: Record<string, string>,
  extraYamls: Record<string, string> = {},
): TocTreeDocument {
  const parsedIndex = parseTocIndexYaml(indexYaml, { site: 'en' })
  if ('errors' in parsedIndex) throw new Error(parsedIndex.errors.map(e => e.message).join('; '))
  const sections = new Map<string, TocSectionDocument>()
  for (const [file, text] of Object.entries(sectionYamls)) {
    const parsed = parseTocSectionYaml(file, text, { site: 'en' })
    if ('errors' in parsed) throw new Error(parsed.errors.map(e => e.message).join('; '))
    sections.set(file, parsed.section)
  }
  const extraSidebars = new Map<string, TocSectionDocument>()
  for (const [file, text] of Object.entries(extraYamls)) {
    const parsed = parseTocSectionYaml(file, text, { site: 'en' })
    if ('errors' in parsed) throw new Error(parsed.errors.map(e => e.message).join('; '))
    extraSidebars.set(file, parsed.section)
  }
  return {
    site: 'en',
    index: parsedIndex.index,
    sections,
    extraSidebars,
    allYamlFiles: ['index.yaml', ...Object.keys(sectionYamls), ...Object.keys(extraYamls)],
  }
}

function page(
  pageId: string,
  publish: Array<{ manual: 'guides' | 'guides-byoc'; path: string }>,
  title = pageId,
): TocPageMetadata {
  return {
    pageId,
    owner: 'cloud-docs',
    publish,
    title,
    defaultLabel: title,
  }
}

describe('toc compiler, channel routes, and ja-JP label coverage', () => {
  it('compiles single EN index.yaml with Deployment first (paas) and Solution last (saas), prunes empty categories, and outputs independent releasesSidebar', () => {
    const tree = buildTree(
      `
sections:
  - { group: Deployment, file: deployment.yaml, key: category:tutorials/deployment, targets: [paas] }
  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }
  - { group: Management, file: management.yaml, key: category:tutorials/management }
  - { group: Solution, file: solution.yaml, key: category:tutorials/solution, targets: [saas] }
extra_sidebars:
  releasesSidebar:
    file: releases.yaml
    key: category:tutorials/get-started/release-notes
    label: Release notes
    targets: [saas]
`,
      {
        'deployment.yaml': 'pages:\n  - byoc-intro\n',
        'get-started.yaml': `
pages:
  - quick-start
  - { page: hidden-draft, status: hidden }
  - group: SaaS Only Sub
    key: category:tutorials/get-started/saas-only
    pages:
      - plan-comparison
  - { label: Release notes, link: /docs/changelogs, targets: [saas] }
`,
        'management.yaml': `
pages:
  - group: Access Control
    key: category:tutorials/management/access-control
    index: access-control-overview
    pages:
      - { label: Database, link: database#overview, key: ref:tutorials/management/database }
      - { label: Python, link: /reference/python, key: link:tutorials/client-libraries/python }
`,
        'solution.yaml': 'pages:\n  - schema-evolution\n',
      },
      {
        'releases.yaml': `
pages:
  - { page: release-notes-2612, label: "Dec, 2026" }
`,
      },
    )

    const inventory: TocPageInventory = {
      site: 'en',
      pages: new Map([
        ['byoc-intro', page('byoc-intro', [{ manual: 'guides-byoc', path: 'tutorials/deployment/byoc-intro' }], 'BYOC Overview')],
        ['quick-start', page('quick-start', [
          { manual: 'guides', path: 'tutorials/get-started/quick-start' },
          { manual: 'guides-byoc', path: 'tutorials/get-started/quick-start' },
        ], 'Quickstart')],
        ['hidden-draft', page('hidden-draft', [{ manual: 'guides', path: 'tutorials/get-started/hidden-draft' }], 'Hidden')],
        ['plan-comparison', page('plan-comparison', [{ manual: 'guides', path: 'tutorials/get-started/plan-comparison' }], 'Plan Comparison')],
        ['access-control-overview', page('access-control-overview', [
          { manual: 'guides', path: 'tutorials/management/access-control/access-control-overview' },
          { manual: 'guides-byoc', path: 'tutorials/management/access-control/access-control-overview' },
        ], 'Access Control Overview')],
        ['database', page('database', [
          { manual: 'guides', path: 'tutorials/development/database' },
          { manual: 'guides-byoc', path: 'tutorials/development/database' },
        ], 'Database')],
        ['schema-evolution', page('schema-evolution', [{ manual: 'guides', path: 'tutorials/solution/schema-evolution' }], 'Schema Evolution')],
        ['release-notes-2612', page('release-notes-2612', [{ manual: 'guides', path: 'tutorials/get-started/release-notes/release-notes-2612' }], 'December 2026 Release Notes')],
      ]),
    }

    const compiled = compileToc({ tree, inventory })

    // Top-level order: SaaS excludes Deployment and includes Solution; BYOC starts with Deployment and excludes Solution
    expect(compiled.guidesSidebar.map(item => ('label' in item ? item.label : item.value))).toEqual([
      'Get Started',
      'Management',
      'Solution',
    ])
    expect(compiled.guidesByocSidebar.map(item => ('label' in item ? item.label : item.value))).toEqual([
      'Deployment',
      'Get Started',
      'Management',
    ])

    // Empty category auto-pruning: SaaS Only Sub is present in SaaS and pruned from BYOC
    const saasGetStarted = compiled.guidesSidebar[0] as SidebarCategoryItem
    const byocGetStarted = compiled.guidesByocSidebar[1] as SidebarCategoryItem
    expect(saasGetStarted.items.map(i => ('label' in i ? i.label : i.value))).toEqual([
      'Quickstart',
      'SaaS Only Sub',
      'Release notes',
    ])
    expect(byocGetStarted.items.map(i => ('label' in i ? i.label : i.value))).toEqual(['Quickstart'])

    // Release notes link derives a deterministic link: key when explicit key is omitted
    const releaseLink = saasGetStarted.items[2] as SidebarLinkItem
    expect(releaseLink).toEqual({
      type: 'link',
      label: 'Release notes',
      href: '/docs/changelogs',
      key: 'link:tutorials/get-started/release-notes',
    })

    // Shortcut links expand to /docs/ vs /docs/byoc/ and preserve ref:/link: keys
    const saasAccess = (compiled.guidesSidebar[1] as SidebarCategoryItem).items[0] as SidebarCategoryItem
    const byocAccess = (compiled.guidesByocSidebar[2] as SidebarCategoryItem).items[0] as SidebarCategoryItem
    expect(saasAccess.link).toEqual({ type: 'doc', id: 'tutorials/management/access-control/access-control-overview' })
    expect((saasAccess.items[0] as SidebarLinkItem)).toEqual({
      type: 'link',
      href: '/docs/database#overview',
      label: 'Database',
      key: 'ref:tutorials/management/database',
    })
    expect((byocAccess.items[0] as SidebarLinkItem)).toEqual({
      type: 'link',
      href: '/docs/byoc/database#overview',
      label: 'Database',
      key: 'ref:tutorials/management/database',
    })
    expect((byocAccess.items[1] as SidebarLinkItem)).toEqual({
      type: 'link',
      href: '/reference/python',
      label: 'Python',
      key: 'link:tutorials/client-libraries/python',
    })

    // Releases sidebar compiled independently
    expect(compiled.releasesSidebar).toEqual([
      {
        type: 'doc',
        id: 'tutorials/get-started/release-notes/release-notes-2612',
        label: 'Dec, 2026',
        key: 'doc:tutorials/get-started/release-notes/release-notes-2612',
      },
    ])

    // ja-JP dictionary coverage checks category:, ref:, and derived/explicit link: keys
    const jaDict = {
      'Release notes': 'リリースノート',
      'link:tutorials/get-started/release-notes': 'リリースノート',
      'category:tutorials/deployment': 'デプロイ',
      'category:tutorials/get-started': 'はじめに',
      'category:tutorials/get-started/saas-only': 'SaaS 専用',
      'category:tutorials/management': '管理',
      'category:tutorials/management/access-control': 'アクセス制御',
      'category:tutorials/solution': 'ソリューション',
      'ref:tutorials/management/database': 'データベース',
      'link:tutorials/client-libraries/python': 'Python',
    }
    const coverage = checkJaSidebarLabelCoverage(compiled, jaDict)
    expect(coverage.missing).toEqual([])
    expect(coverage.coveredUniqueKeys).toBe(coverage.totalUniqueKeys)
    expect(coverage.entriesByPlugin.guides['sidebar.default.link.link:tutorials/get-started/release-notes']?.message).toBe('リリースノート')
    expect(coverage.entriesByPlugin['guides-byoc']['sidebar.default.link.ref:tutorials/management/database']?.message).toBe('データベース')
  })

  it('derives channel routes and navOnly pairing semantics for next, retire-in-next, and same-slug rewrites', () => {
    const tree = buildTree(
      'sections:\n  - { group: Management, file: management.yaml, key: category:tutorials/management }\n',
      {
        'management.yaml': `
pages:
  - { page: new-feature, channel: next }
  - { page: old-feature, channel: retire-in-next }
  - { page: kept-by-next-ref, channel: retire-in-next }
  - { page: rewritten-slug, channel: retire-in-next }
  - { page: rewritten-slug, channel: next, label: Rewritten Next }
  - { page: hidden-next, status: hidden, channel: next }
  - { label: Next Shortcut To Kept, link: kept-by-next-ref, channel: next }
  - { label: Unmarked Shortcut To New, link: new-feature }
`,
      },
    )

    const inventory: TocPageInventory = {
      site: 'en',
      pages: new Map([
        ['new-feature', page('new-feature', [
          { manual: 'guides', path: 'tutorials/management/new-feature' },
          { manual: 'guides-byoc', path: 'tutorials/management/new-feature' },
        ])],
        ['old-feature', page('old-feature', [{ manual: 'guides', path: 'tutorials/management/old-feature' }])],
        ['kept-by-next-ref', page('kept-by-next-ref', [{ manual: 'guides', path: 'tutorials/management/kept-by-next-ref' }])],
        ['rewritten-slug', page('rewritten-slug', [{ manual: 'guides', path: 'tutorials/management/rewritten-slug' }])],
        ['hidden-next', page('hidden-next', [{ manual: 'guides', path: 'tutorials/management/hidden-next' }])],
      ]),
    }

    const compiled = compileToc({ tree, inventory })
    const items = (compiled.guidesSidebar[0] as SidebarCategoryItem).items

    // `kept-by-next-ref` gets navOnly: true because a NEXT shortcut references it
    expect(items.find(i => i.type === 'doc' && i.id.endsWith('kept-by-next-ref'))).toMatchObject({
      customProps: { channel: 'retire-in-next', navOnly: true },
    })

    // Same-slug pairing: retired entry gets navOnly: true, next entry compiles as link
    expect(items.find(i => i.type === 'doc' && i.id.endsWith('rewritten-slug'))).toMatchObject({
      customProps: { channel: 'retire-in-next', navOnly: true },
    })
    expect(items.find(i => i.type === 'link' && i.label === 'Rewritten Next')).toMatchObject({
      type: 'link',
      href: '/docs/rewritten-slug',
      customProps: { channel: 'next' },
    })

    // Unmarked shortcut inherits `next` channel from target page
    expect(items.find(i => i.type === 'link' && i.label === 'Unmarked Shortcut To New')).toMatchObject({
      customProps: { channel: 'next' },
    })

    // Channel route gating:
    // - new-feature is NEXT-only -> in nextRoutes (both SaaS & BYOC)
    // - old-feature is unpaired RETIRE-IN-NEXT -> in retiredRoutes
    // - kept-by-next-ref is navOnly -> NOT in retiredRoutes
    // - rewritten-slug is paired -> in NEITHER
    // - hidden-next is hidden -> in NEITHER
    expect(compiled.expectedChannelRoutes).toEqual({
      nextRoutes: ['/docs/byoc/new-feature', '/docs/new-feature'],
      retiredRoutes: ['/docs/old-feature'],
    })

    const withJa = deriveExpectedChannelRoutes(compiled.pageBindings, { includeLocales: ['ja-JP'] })
    expect(withJa.nextRoutes).toEqual([
      '/docs/byoc/new-feature',
      '/docs/new-feature',
      '/ja-JP/docs/byoc/new-feature',
      '/ja-JP/docs/new-feature',
    ])
    expect(formatChannelRoutesFile(withJa.retiredRoutes)).toBe('/docs/old-feature\n/ja-JP/docs/old-feature\n')
  })

  it('derives Unicode-safe group keys without CJK collisions and deterministic link keys across shortcuts, C++, and CJK labels', () => {
    // Explicit key always wins
    expect(deriveGroupKey('tutorials/get-started', '快速开始', 'category:custom/explicit')).toBe(
      'category:custom/explicit',
    )
    // ASCII labels keep strict ASCII slugification (100% unchanged for English & JA labels)
    expect(deriveGroupKey('tutorials/development', 'Access Control & Roles')).toBe(
      'category:tutorials/development/access-control-and-roles',
    )
    expect(deriveGroupKey('tutorials/management', 'Metrics & Alerts')).toBe(
      'category:tutorials/management/metrics-and-alerts',
    )
    expect(deriveGroupKey('tutorials/management', 'Single Sign-on (SSO)')).toBe(
      'category:tutorials/management/single-sign-on-sso',
    )
    // Pure CJK, mixed ASCII+CJK, and slugify charMap traps (元 -> yuan, & -> and) preserve Unicode with 0 collisions
    const cjkLabels = [
      '快速开始',
      '集群管理',
      '访问控制',
      '数据导入 / 导出',
      '版本说明书',
      'FAQ：集群',
      'FAQ：安全',
      'AI 模型',
      'AI 提示词',
      '元数据管理',
      '单元配置',
      '权限 & 角色',
      '用户 & 组',
    ]
    const derivedGroupKeys = cjkLabels.map(label => deriveGroupKey('tutorials/zh', label))
    expect(derivedGroupKeys).toEqual([
      'category:tutorials/zh/快速开始',
      'category:tutorials/zh/集群管理',
      'category:tutorials/zh/访问控制',
      'category:tutorials/zh/数据导入-导出',
      'category:tutorials/zh/版本说明书',
      'category:tutorials/zh/faq-集群',
      'category:tutorials/zh/faq-安全',
      'category:tutorials/zh/ai-模型',
      'category:tutorials/zh/ai-提示词',
      'category:tutorials/zh/元数据管理',
      'category:tutorials/zh/单元配置',
      'category:tutorials/zh/权限-角色',
      'category:tutorials/zh/用户-组',
    ])
    expect(new Set(derivedGroupKeys).size).toBe(cjkLabels.length)
    // Punctuation-only label falls back to 'group'
    expect(deriveGroupKey('tutorials/zh', '---!!!---')).toBe('category:tutorials/zh/group')

    // Link keys: C++ -> cpp, Node.js -> nodejs, RESTful API -> restful-api, mixed C++ + CJK -> cpp-参考
    expect(
      deriveLinkKey('tutorials/client-libraries', { label: 'C++' }, classifyTocLink('/reference/cpp')),
    ).toBe('link:tutorials/client-libraries/cpp')
    expect(
      deriveLinkKey('tutorials/client-libraries', { label: 'C++ 参考' }, classifyTocLink('/reference/cpp')),
    ).toBe('link:tutorials/client-libraries/cpp-参考')
    expect(
      deriveLinkKey('tutorials/client-libraries', { label: 'Node.js' }, classifyTocLink('/reference/nodejs')),
    ).toBe('link:tutorials/client-libraries/nodejs')
    expect(
      deriveLinkKey('tutorials/client-libraries', { label: 'RESTful API' }, classifyTocLink('/reference/restful')),
    ).toBe('link:tutorials/client-libraries/restful-api')
    // CJK external / absolute link keys preserve Unicode characters
    expect(
      deriveLinkKey('tutorials/get-started', { label: '版本说明书' }, classifyTocLink('/docs/changelogs')),
    ).toBe('link:tutorials/get-started/版本说明书')
    expect(
      deriveLinkKey('tutorials/tools', { label: '开发者社区' }, classifyTocLink('https://milvus.io/community')),
    ).toBe('link:tutorials/tools/开发者社区')
    // Punctuation-only external link label falls back to 'link'
    expect(
      deriveLinkKey('tutorials/tools', { label: '***' }, classifyTocLink('https://example.com')),
    ).toBe('link:tutorials/tools/link')
    // Shortcut ref: with and without #anchor (and empty trailing #)
    expect(
      deriveLinkKey('tutorials/management', { label: 'Database' }, classifyTocLink('database')),
    ).toBe('ref:tutorials/management/database')
    expect(
      deriveLinkKey(
        'tutorials/development/search',
        { label: 'Iterative Filtering' },
        classifyTocLink('filtered-search#iterative-filtering'),
      ),
    ).toBe('ref:tutorials/development/search/filtered-search#iterative-filtering')
    expect(
      deriveLinkKey('tutorials/management', { label: 'Database' }, classifyTocLink('database#')),
    ).toBe('ref:tutorials/management/database')
    // Explicit key override always wins for both shortcut and external links
    expect(
      deriveLinkKey(
        'tutorials/management',
        { label: 'Database', key: 'ref:custom/db-key' },
        classifyTocLink('database#overview'),
      ),
    ).toBe('ref:custom/db-key')
    expect(
      deriveLinkKey(
        'tutorials/client-libraries',
        { label: 'C++', key: 'link:custom/cpp-sdk' },
        classifyTocLink('/reference/cpp'),
      ),
    ).toBe('link:custom/cpp-sdk')
  })
})
