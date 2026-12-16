// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  diffTocMountedPages,
  diffTocSites,
  escapeWorkflowCommandMessage,
  escapeWorkflowCommandProperty,
  formatPrDiffAnnotations,
  formatPrDiffSummaryMarkdown,
} from './pr-diff.ts'
import { parseTocIndexYaml, parseTocSectionYaml } from './schema.ts'
import type { TocSectionDocument, TocSite, TocTreeDocument } from './types.ts'

function buildTree(
  site: TocSite,
  indexYaml: string,
  sectionYamls: Record<string, string>,
  extraYamls: Record<string, string> = {},
): TocTreeDocument {
  const parsedIndex = parseTocIndexYaml(indexYaml, { site })
  if ('errors' in parsedIndex) {
    throw new Error(parsedIndex.errors.map(err => err.message).join('; '))
  }
  const sections = new Map<string, TocSectionDocument>()
  for (const [file, text] of Object.entries(sectionYamls)) {
    const parsed = parseTocSectionYaml(file, text, { site })
    if ('errors' in parsed) {
      throw new Error(`${file}: ${parsed.errors.map(err => err.message).join('; ')}`)
    }
    sections.set(file, parsed.section)
  }
  const extraSidebars = new Map<string, TocSectionDocument>()
  for (const [file, text] of Object.entries(extraYamls)) {
    const parsed = parseTocSectionYaml(file, text, { site })
    if ('errors' in parsed) {
      throw new Error(`${file}: ${parsed.errors.map(err => err.message).join('; ')}`)
    }
    extraSidebars.set(file, parsed.section)
  }
  return {
    site,
    index: parsedIndex.index,
    sections,
    extraSidebars,
    allYamlFiles: ['index.yaml', ...Object.keys(sectionYamls), ...Object.keys(extraYamls)].sort(),
  }
}

describe('toc pr-diff production accidental-publish guardrail', () => {
  it('flags brand-new current pages, releasesSidebar pages, and section/group index pages with exact line numbers', () => {
    const baseTree = buildTree(
      'en',
      `sections:
  - { group: Get Started, file: get-started.yaml }
extra_sidebars:
  releasesSidebar: releases.yaml
`,
      {
        'get-started.yaml': `pages:
  - quick-start
`,
      },
      {
        'releases.yaml': `pages:
  - release-notes-2611
`,
      },
    )

    const headTree = buildTree(
      'en',
      `sections:
  - { group: Get Started, file: get-started.yaml, index: get-started-overview }
extra_sidebars:
  releasesSidebar: releases.yaml
`,
      {
        'get-started.yaml': `pages:
  - quick-start
  - accidental-prod-page
  - { page: retiring-new-page, channel: retire-in-next }
  - group: New Group
    index: new-group-index
    pages:
      - nested-prod-page
  - group: Next Preview Group
    channel: next
    index: next-group-index
    pages:
      - nested-next-page
`,
      },
      {
        'releases.yaml': `pages:
  - release-notes-2612
  - release-notes-2611
`,
      },
    )

    const findings = diffTocMountedPages(baseTree, headTree)
    expect(findings).toEqual([
      {
        site: 'en',
        pageId: 'get-started-overview',
        file: 'index.yaml',
        line: 2,
        effectiveChannel: 'current',
        classification: 'NEW_CURRENT_PAGE',
        isIndex: true,
      },
      {
        site: 'en',
        pageId: 'accidental-prod-page',
        file: 'get-started.yaml',
        line: 3,
        effectiveChannel: 'current',
        classification: 'NEW_CURRENT_PAGE',
        isIndex: false,
      },
      {
        site: 'en',
        pageId: 'retiring-new-page',
        file: 'get-started.yaml',
        line: 4,
        effectiveChannel: 'retire-in-next',
        classification: 'NEW_CURRENT_PAGE',
        isIndex: false,
      },
      {
        site: 'en',
        pageId: 'new-group-index',
        file: 'get-started.yaml',
        line: 5,
        effectiveChannel: 'current',
        classification: 'NEW_CURRENT_PAGE',
        isIndex: true,
      },
      {
        site: 'en',
        pageId: 'nested-prod-page',
        file: 'get-started.yaml',
        line: 8,
        effectiveChannel: 'current',
        classification: 'NEW_CURRENT_PAGE',
        isIndex: false,
      },
      {
        site: 'en',
        pageId: 'release-notes-2612',
        file: 'releases.yaml',
        line: 2,
        effectiveChannel: 'current',
        classification: 'NEW_CURRENT_PAGE',
        isIndex: false,
      },
    ])
  })

  it('classifies existing next or hidden pages entering current view as PROMOTED_TO_CURRENT', () => {
    const baseTree = buildTree(
      'en',
      'sections:\n  - { group: Get Started, file: get-started.yaml }\n',
      {
        'get-started.yaml': `pages:
  - { page: next-feature, channel: next }
  - { page: hidden-draft, status: hidden }
  - group: Preview Group
    channel: next
    pages:
      - grouped-next-page
`,
      },
    )

    const headTree = buildTree(
      'en',
      'sections:\n  - { group: Get Started, file: get-started.yaml }\n',
      {
        'get-started.yaml': `pages:
  - next-feature
  - hidden-draft
  - group: Preview Group
    pages:
      - grouped-next-page
`,
      },
    )

    const findings = diffTocMountedPages(baseTree, headTree)
    expect(findings).toEqual([
      {
        site: 'en',
        pageId: 'next-feature',
        file: 'get-started.yaml',
        line: 2,
        effectiveChannel: 'current',
        classification: 'PROMOTED_TO_CURRENT',
        isIndex: false,
      },
      {
        site: 'en',
        pageId: 'hidden-draft',
        file: 'get-started.yaml',
        line: 3,
        effectiveChannel: 'current',
        classification: 'PROMOTED_TO_CURRENT',
        isIndex: false,
      },
      {
        site: 'en',
        pageId: 'grouped-next-page',
        file: 'get-started.yaml',
        line: 6,
        effectiveChannel: 'current',
        classification: 'PROMOTED_TO_CURRENT',
        isIndex: false,
      },
    ])
  })

  it('produces 0 findings for moves, shorthand expansion, retire-in-next transitions, next groups, hidden pages, and links', () => {
    const baseTree = buildTree(
      'en',
      `sections:
  - { group: Get Started, file: get-started.yaml }
  - { group: Management, file: management.yaml }
`,
      {
        'get-started.yaml': `pages:
  - quick-start
  - movable-page
  - retiring-existing
`,
        'management.yaml': `pages:
  - cluster-ops
`,
      },
    )

    const headTree = buildTree(
      'en',
      `sections:
  - { group: Get Started, file: get-started.yaml }
  - { group: Management, file: management.yaml }
`,
      {
        'get-started.yaml': `pages:
  - { page: quick-start, label: Quickstart Expanded, targets: [saas, paas] }
  - { page: retiring-existing, channel: retire-in-next }
  - { page: brand-new-next, channel: next }
  - { page: brand-new-hidden, status: hidden }
  - { label: New Shortcut, link: quick-start#overview }
  - { label: External Link, link: https://milvus.io/docs }
`,
        'management.yaml': `pages:
  - group: Reorganized
    pages:
      - movable-page
      - cluster-ops
  - group: Next Feature Area
    channel: next
    pages:
      - group: Nested Next Subgroup
        pages:
          - deeply-nested-next-page
`,
      },
    )

    expect(diffTocMountedPages(baseTree, headTree)).toEqual([])
  })

  it('deduplicates multi-target mounts for the same new page and does not let an earlier next mount shadow a current mount', () => {
    const baseTree = buildTree(
      'en',
      'sections:\n  - { group: Get Started, file: get-started.yaml }\n',
      { 'get-started.yaml': 'pages:\n  - quick-start\n' },
    )
    const headTree = buildTree(
      'en',
      'sections:\n  - { group: Get Started, file: get-started.yaml }\n',
      {
        'get-started.yaml': `pages:
  - quick-start
  - { page: dual-target-page, targets: [saas] }
  - { page: dual-target-page, targets: [paas] }
  - { page: next-then-current, channel: next, targets: [saas] }
  - { page: next-then-current, targets: [paas] }
`,
      },
    )

    const findings = diffTocMountedPages(baseTree, headTree)
    expect(findings.map(item => [item.pageId, item.line, item.classification])).toEqual([
      ['dual-target-page', 3, 'NEW_CURRENT_PAGE'],
      ['next-then-current', 6, 'NEW_CURRENT_PAGE'],
    ])
  })

  it('aggregates multiple sites via diffTocSites and tracks skipped sites cleanly', () => {
    const enBase = buildTree('en', 'sections:\n  - { group: Get Started, file: get-started.yaml }\n', {
      'get-started.yaml': 'pages:\n  - quick-start\n  - { page: promoted-doc, channel: next }\n',
    })
    const enHead = buildTree('en', 'sections:\n  - { group: Get Started, file: get-started.yaml }\n', {
      'get-started.yaml': 'pages:\n  - quick-start\n  - promoted-doc\n  - brand-new-doc\n',
    })
    const zhHead = buildTree('zh-CN', 'sections:\n  - { group: 从这里开始, file: get-started.yaml }\n', {
      'get-started.yaml': 'pages:\n  - zh-page\n',
    })

    const report = diffTocSites(
      [
        { site: 'en', baseTree: enBase, headTree: enHead },
        { site: 'zh-CN', baseTree: undefined, headTree: zhHead },
      ],
      { baseRef: '0123456789abcdef0123456789abcdef01234567' },
    )

    expect(report.newCurrentCount).toBe(1)
    expect(report.promotedToCurrentCount).toBe(1)
    expect(report.skippedSites).toEqual(['zh-CN'])
    expect(report.sites).toHaveLength(1)

    // Annotations emit ONLY for NEW_CURRENT_PAGE (not PROMOTED_TO_CURRENT)
    const annotations = formatPrDiffAnnotations(report.findings)
    expect(annotations).toHaveLength(1)
    expect(annotations[0]).toMatch(
      /^::warning file=toc\/en\/guides\/get-started\.yaml,line=4,title=New page publishes directly to Production \(current\)::Page "brand-new-doc" enters Production \(current\) immediately/,
    )

    // Markdown summary groups New Production Pages and Promoted to Production separately
    const md = formatPrDiffSummaryMarkdown(report)
    expect(md).toContain('#### New Production Pages (1)')
    expect(md).toContain('`brand-new-doc`')
    expect(md).toContain('`toc/en/guides/get-started.yaml:4`')
    expect(md).toContain('#### Promoted to Production (1)')
    expect(md).toContain('`promoted-doc`')
    expect(md).toContain('Skipped sites without a base TOC: `zh-CN`.')
  })

  it('escapes GitHub workflow-command special characters and renders concise zero-findings Markdown', () => {
    expect(escapeWorkflowCommandProperty('100%:a,b\r\nc')).toBe('100%25%3Aa%2Cb%0D%0Ac')
    expect(escapeWorkflowCommandMessage('50% done\r\nnext line: ok, yes')).toBe(
      '50%25 done%0D%0Anext line: ok, yes',
    )

    const emptyReport = diffTocSites([], { baseRef: 'abcdef0123456789abcdef0123456789abcdef01' })
    const emptyMd = formatPrDiffSummaryMarkdown(emptyReport)
    expect(emptyMd).toContain('No new production (`current`) pages detected compared to base (`abcdef012345`).')
    expect(emptyMd).not.toContain('#### New Production Pages')
    expect(emptyMd).not.toContain('#### Promoted to Production')
  })
})
