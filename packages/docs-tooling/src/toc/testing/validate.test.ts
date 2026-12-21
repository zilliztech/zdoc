// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { parseTocIndexYaml, parseTocSectionYaml } from '../core/schema.ts'
import type {
  TocPageInventory,
  TocPageMetadata,
  TocSectionDocument,
  TocSite,
  TocSiteAnchorIndex,
  TocTreeDocument,
} from '../core/types.ts'
import { hasInlineChannelDirectives, hasInlineChannelDirectivesLite, validateToc } from '../core/validate.ts'

function buildTree(
  site: TocSite,
  indexYaml: string,
  sectionYamls: Record<string, string>,
  extraYamls: Record<string, string> = {},
  extraStrayFiles: string[] = [],
): TocTreeDocument {
  const parsedIndex = parseTocIndexYaml(indexYaml, { site })
  if ('errors' in parsedIndex) throw new Error(`Invalid test index: ${parsedIndex.errors.map(e => e.message).join('; ')}`)
  const sections = new Map<string, TocSectionDocument>()
  for (const [file, text] of Object.entries(sectionYamls)) {
    const parsed = parseTocSectionYaml(file, text, { site })
    if ('errors' in parsed) throw new Error(`Invalid test section ${file}: ${parsed.errors.map(e => e.message).join('; ')}`)
    sections.set(file, parsed.section)
  }
  const extraSidebars = new Map<string, TocSectionDocument>()
  for (const [file, text] of Object.entries(extraYamls)) {
    const parsed = parseTocSectionYaml(file, text, { site })
    if ('errors' in parsed) throw new Error(`Invalid test extra ${file}: ${parsed.errors.map(e => e.message).join('; ')}`)
    extraSidebars.set(file, parsed.section)
  }
  return {
    site,
    index: parsedIndex.index,
    sections,
    extraSidebars,
    allYamlFiles: ['index.yaml', ...Object.keys(sectionYamls), ...Object.keys(extraYamls), ...extraStrayFiles],
  }
}

function makeInventory(site: TocSite, entries: TocPageMetadata[]): TocPageInventory {
  return {
    site,
    pages: new Map(entries.map(entry => [entry.pageId, entry])),
  }
}

function pageMeta(
  pageId: string,
  overrides: Partial<TocPageMetadata> = {},
): TocPageMetadata {
  return {
    pageId,
    owner: 'cloud-docs',
    publish: [
      { manual: 'guides', path: `tutorials/get-started/${pageId}` },
      { manual: 'guides-byoc', path: `tutorials/get-started/${pageId}` },
    ],
    title: pageId,
    defaultLabel: pageId,
    ...overrides,
  }
}

describe('toc static validator (all 8 error codes + non-blocking warnings)', () => {
  it('detects TOC_INDEX_FILE_MISMATCH for missing referenced files and unreferenced stray YAML files', () => {
    const tree = buildTree(
      'en',
      `
sections:
  - { group: Get Started, file: get-started.yaml }
  - { group: Missing, file: missing.yaml }
extra_sidebars:
  releasesSidebar:
    file: missing-releases.yaml
`,
      { 'get-started.yaml': 'pages:\n  - quick-start\n' },
      {},
      ['stray.yaml'],
    )
    const inv = makeInventory('en', [pageMeta('quick-start')])
    const result = validateToc({ tree, inventory: inv })
    expect(result.ok).toBe(false)
    const mismatchErrors = result.errors.filter(e => e.code === 'TOC_INDEX_FILE_MISMATCH')
    expect(mismatchErrors).toHaveLength(3)
    expect(mismatchErrors.map(e => e.message)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('missing.yaml'),
        expect.stringContaining('missing-releases.yaml'),
        expect.stringContaining('stray.yaml'),
      ]),
    )
  })

  it('detects TOC_PAGE_NOT_FOUND for leaf pages and group.index references', () => {
    const tree = buildTree(
      'en',
      'sections:\n  - { group: Get Started, file: get-started.yaml }\n',
      {
        'get-started.yaml': `
pages:
  - ghost-page
  - group: Sub
    index: ghost-index
    pages:
      - real-page
`,
      },
    )
    const inv = makeInventory('en', [pageMeta('real-page')])
    const result = validateToc({ tree, inventory: inv })
    expect(result.ok).toBe(false)
    const notFound = result.errors.filter(e => e.code === 'TOC_PAGE_NOT_FOUND')
    expect(notFound.map(e => e.page).sort()).toEqual(['ghost-index', 'ghost-page'])
  })

  it('detects TOC_PAGE_AMBIGUOUS_OWNER for both mounted and unmounted/unlisted EN pages in shared-docs and cloud-docs', () => {
    const tree = buildTree(
      'en',
      'sections:\n  - { group: Dev, file: dev.yaml }\n',
      { 'dev.yaml': 'pages:\n  - dual-owner\n' },
    )
    const inv = makeInventory('en', [
      pageMeta('dual-owner', {
        owner: 'shared-docs',
        ambiguousOwners: ['shared-docs', 'cloud-docs'],
      }),
      pageMeta('unlisted-dual-owner', {
        owner: 'shared-docs',
        unlisted: true,
        ambiguousOwners: ['shared-docs', 'cloud-docs'],
      }),
    ])
    const result = validateToc({ tree, inventory: inv })
    expect(result.ok).toBe(false)
    expect(result.errors.filter(e => e.code === 'TOC_PAGE_AMBIGUOUS_OWNER').map(e => e.page).sort()).toEqual([
      'dual-owner',
      'unlisted-dual-owner',
    ])
  })

  it('detects TOC_TARGET_EXCEEDS_PAGE for explicit and inherited narrowing while allowing unconstrained shorthand inheritance', () => {
    const tree = buildTree(
      'en',
      `
sections:
  - { group: Deployment, file: deployment.yaml, targets: [paas] }
  - { group: Get Started, file: get-started.yaml }
`,
      {
        'deployment.yaml': `
pages:
  - byoc-only
  - saas-only-in-byoc-section
`,
        'get-started.yaml': `
pages:
  - saas-only-shorthand
  - { page: saas-only-explicit-bad, targets: [paas] }
  - { page: both-targets-narrowed, targets: [saas] }
`,
      },
    )
    const inv = makeInventory('en', [
      pageMeta('byoc-only', { publish: [{ manual: 'guides-byoc', path: 'tutorials/deployment/byoc-only' }] }),
      pageMeta('saas-only-in-byoc-section', { publish: [{ manual: 'guides', path: 'tutorials/deployment/x' }] }),
      pageMeta('saas-only-shorthand', { publish: [{ manual: 'guides', path: 'tutorials/get-started/s' }] }),
      pageMeta('saas-only-explicit-bad', { publish: [{ manual: 'guides', path: 'tutorials/get-started/b' }] }),
      pageMeta('both-targets-narrowed'),
    ])
    const result = validateToc({ tree, inventory: inv })
    expect(result.ok).toBe(false)
    const targetErrors = result.errors.filter(e => e.code === 'TOC_TARGET_EXCEEDS_PAGE')
    expect(targetErrors.map(e => e.page).sort()).toEqual(['saas-only-explicit-bad', 'saas-only-in-byoc-section'])
  })

  it('detects TOC_TARGET_EXCEEDS_PAGE when nested group or link targets contradict enclosing targets', () => {
    const tree = buildTree(
      'en',
      'sections:\n  - { group: Solution, file: solution.yaml, targets: [saas] }\n',
      {
        'solution.yaml': `
pages:
  - group: Contradictory Group
    targets: [paas]
    pages:
      - shared-page
  - { label: Contradictory Link, link: shared-page, targets: [paas] }
`,
      },
    )
    const inv = makeInventory('en', [pageMeta('shared-page')])
    const res = validateToc({ tree, inventory: inv })
    expect(res.ok).toBe(false)
    const targetErrors = res.errors.filter(e => e.code === 'TOC_TARGET_EXCEEDS_PAGE')
    expect(targetErrors.map(e => e.message)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Group "Contradictory Group"'),
        expect.stringContaining('Link "Contradictory Link"'),
      ]),
    )
  })

  it('detects TOC_ORPHAN_PAGE while exempting unlisted: true, status: hidden, releases.yaml, and dev-fallback', () => {
    const tree = buildTree(
      'en',
      `
sections:
  - { group: Get Started, file: get-started.yaml }
extra_sidebars:
  releasesSidebar:
    file: releases.yaml
    targets: [saas]
`,
      {
        'get-started.yaml': `
pages:
  - mounted-page
  - { page: hidden-page, status: hidden }
`,
      },
      {
        'releases.yaml': 'pages:\n  - release-2612\n',
      },
    )
    const inv = makeInventory('en', [
      pageMeta('mounted-page'),
      pageMeta('hidden-page'),
      pageMeta('release-2612', { publish: [{ manual: 'guides', path: 'tutorials/get-started/release-notes/release-2612' }] }),
      pageMeta('unlisted-landing', { unlisted: true }),
      pageMeta('legacy-dev-only', { owner: 'dev-fallback' }),
      pageMeta('forgot-to-mount'),
    ])
    const result = validateToc({ tree, inventory: inv, checkOrphans: true })
    expect(result.ok).toBe(false)
    expect(result.errors.filter(e => e.code === 'TOC_ORPHAN_PAGE').map(e => e.page)).toEqual(['forgot-to-mount'])

    const skipped = validateToc({ tree, inventory: inv, checkOrphans: false })
    expect(skipped.ok).toBe(true)
  })

  it('enforces TOC_DUPLICATE_SLUG while allowing retire-in-next + next pairing and disjoint saas/paas target entries', () => {
    const validTree = buildTree(
      'en',
      'sections:\n  - { group: Management, file: management.yaml }\n',
      {
        'management.yaml': `
pages:
  - { page: api-keys, channel: retire-in-next }
  - { page: api-keys, channel: next }
  - { page: storage-order, targets: [saas] }
  - { page: storage-order, targets: [paas] }
`,
      },
    )
    const validInv = makeInventory('en', [pageMeta('api-keys'), pageMeta('storage-order')])
    expect(validateToc({ tree: validTree, inventory: validInv }).ok).toBe(true)

    const invalidTree = buildTree(
      'en',
      'sections:\n  - { group: Management, file: management.yaml }\n',
      {
        'management.yaml': `
pages:
  - dup-leaf
  - dup-leaf
  - group: Overview Group
    index: dup-index
    pages:
      - dup-index
  - overlap-channel
  - { page: overlap-channel, channel: next }
  - { page: hidden-conflict, status: hidden }
  - hidden-conflict
`,
      },
    )
    const invalidInv = makeInventory('en', [
      pageMeta('dup-leaf'),
      pageMeta('dup-index'),
      pageMeta('overlap-channel'),
      pageMeta('hidden-conflict'),
    ])
    const res = validateToc({ tree: invalidTree, inventory: invalidInv })
    expect(res.ok).toBe(false)
    const dupPages = new Set(res.errors.filter(e => e.code === 'TOC_DUPLICATE_SLUG').map(e => e.page))
    expect([...dupPages].sort()).toEqual(['dup-index', 'dup-leaf', 'hidden-conflict', 'overlap-channel'])

    // Blame exact conflicting prior entry (line 4 next, not line 3 retire-in-next)
    const preciseTree = buildTree(
      'en',
      'sections:\n  - { group: Management, file: management.yaml }\n',
      {
        'management.yaml': [
          'pages:',
          '  - { page: api-keys, channel: retire-in-next }',
          '  - { page: api-keys, channel: next }',
          '  - { page: api-keys, channel: next }',
        ].join('\n'),
      },
    )
    const preciseRes = validateToc({ tree: preciseTree, inventory: makeInventory('en', [pageMeta('api-keys')]) })
    expect(preciseRes.ok).toBe(false)
    const dupErr = preciseRes.errors.find(e => e.code === 'TOC_DUPLICATE_SLUG')
    expect(dupErr?.line).toBe(4)
    expect(dupErr?.message).toContain('management.yaml:3')
  })

  it('detects TOC_LINK_TARGET_UNRESOLVED for missing targets, wrong manuals, hidden pages, missing/empty/malformed anchors, and accepts percent-encoded anchors', () => {
    const tree = buildTree(
      'en',
      'sections:\n  - { group: Dev, file: dev.yaml }\n',
      {
        'dev.yaml': `
pages:
  - database
  - { page: hidden-target, status: hidden }
  - saas-only-doc
  - { label: Valid Shortcut, link: database#overview }
  - { label: Valid Encoded Anchor, link: "database#%E6%A6%82%E8%BF%B0" }
  - { label: Valid External, link: https://milvus.io/docs }
  - { label: Valid Cross-Manual, link: /reference/python }
  - { label: Empty Anchor, link: "database#" }
  - { label: Malformed Encoded Anchor, link: "database#%E0%A4%A" }
  - { label: Missing Page, link: does-not-exist }
  - { label: Missing Anchor, link: database#no-such-heading }
  - { label: Hidden Page Link, link: hidden-target }
  - { label: Wrong Target Manual, link: saas-only-doc, targets: [paas] }
`,
      },
    )
    const inv = makeInventory('en', [
      pageMeta('database', {
        anchorsByManual: new Map([
          ['guides', new Set(['overview', 'create-database', '概述'])],
          ['guides-byoc', new Set(['overview', '概述'])],
        ]),
      }),
      pageMeta('hidden-target'),
      pageMeta('saas-only-doc', { publish: [{ manual: 'guides', path: 'tutorials/dev/saas-only-doc' }] }),
    ])
    const siteAnchors: TocSiteAnchorIndex = {
      routes: new Map([
        ['/docs/database', { route: '/docs/database', anchors: new Set(['overview', 'create-database', '概述']) }],
        ['/docs/byoc/database', { route: '/docs/byoc/database', anchors: new Set(['overview', '概述']) }],
      ]),
    }

    const res = validateToc({ tree, inventory: inv, siteAnchors })
    expect(res.ok).toBe(false)
    const unresolved = res.errors.filter(e => e.code === 'TOC_LINK_TARGET_UNRESOLVED')
    expect(unresolved.map(e => e.message)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('empty anchor fragment'),
        expect.stringContaining('malformed percent-encoded anchor'),
        expect.stringContaining('does-not-exist'),
        expect.stringContaining('#no-such-heading'),
        expect.stringContaining('hidden page "hidden-target"'),
        expect.stringContaining('saas-only-doc'),
      ]),
    )
    expect(unresolved.some(e => e.message.includes('概述'))).toBe(false)
  })

  it('detects RETIRE_IN_NEXT_WITH_NEXT_CHANNEL for prose <NextChannel> and fenced code directives while ignoring inline backticks and handling CommonMark fences', () => {
    const samples: Array<[string, boolean]> = [
      ['    ~~~~md\n~~~py\n<Feature id="a">example</Feature>\n~~~\n~~~~\n\nProse', false],
      ['    ~~~~md\n~~~py\nexample\n~~~\n~~~~\n\n<Feature id="a">new</Feature>', true],
      ['- item\n\n    ~~~\n<NextChannel action="include">abc</NextChannel>\n\n~~~py\nx\n~~~', true],
      ['1. item\n\n   ~~~\nx\n\n<Feature id="a">new</Feature>', true],
      ['- item\n\n    ~~~\n<Feature id="a">new</Feature>\n\n~~~py\nx\n~~~', true],
      ['    ~~~\n\n<Feature id="a">new</Feature>\n\n~~~py\nx\n~~~', true],
      ['    <Feature id="f">\n    sample\n    </Feature>', false],
      ['Paragraph\n    ```\n\n<Feature id="f">\ntext\n</Feature>', true],
      ['    ```\n\n<Feature id="f">\ntext\n</Feature>', true],
      ['    ```\n<Feature id="f">\ntext\n</Feature>\n    ```', false],
      ['\t<Feature id="f">\n\tsample\n\t</Feature>', false],
      ['>     <Feature id="f">', false],
      ['Paragraph\n    <Feature id="f">', true],
      ['- item\n\n    ```\n<Feature id="f">\ntext\n</Feature>', true],
      ['- item\n\n    ```\n    <Feature id="f">\n    text\n    </Feature>', false],
      ['- item\n\n    <Feature id="f">', true],
      ['<Tabs>\n\n    <Feature id="f">\n\n</Tabs>', true],
      ['# Title\n\n<NextChannel action="include">\nNew\n</NextChannel>\n', true],
      ['# Title\n\n```python\n# next-channel-next-line\nx = 1\n```\n', true],
      ['# Title\n\n```js\n// current-channel-start\ny = 2\n// current-channel-end\n```\n', true],
      // CommonMark: a fence line with trailing non-whitespace text does NOT close the fence
      ['# Title\n\n```python\n``` not-a-closing-fence\n# next-channel-next-line\nx = 1\n```\n', true],
      // Blockquote fence with directive
      ['# Title\n\n> ```python\n> # next-channel-next-line\n> x = 1\n> ```\n', true],
      // Inline backticks, code fences mentioning <NextChannel>, and HTML/JSX comments must not trigger false positive
      ['# Title\n\nUse `<NextChannel action="include">` in docs.\n\n```mdx\n<NextChannel action="include" />\n```\n<!-- <NextChannel> -->\n{/* <NextChannel /> */}\n', false],
    ]
    for (const [markdown, expected] of samples) {
      expect(hasInlineChannelDirectives(markdown)).toBe(expected)
      expect(hasInlineChannelDirectivesLite(markdown)).toBe(expected)
    }

    const tree = buildTree(
      'en',
      'sections:\n  - { group: Mgmt, file: mgmt.yaml }\n',
      {
        'mgmt.yaml': `
pages:
  - { page: retiring-with-next-block, channel: retire-in-next }
  - { page: retiring-clean, channel: retire-in-next }
  - { page: next-with-block, channel: next }
`,
      },
    )
    const inv = makeInventory('en', [
      pageMeta('retiring-with-next-block', { hasNextChannel: true }),
      pageMeta('retiring-clean', { hasNextChannel: false }),
      pageMeta('next-with-block', { hasNextChannel: true }),
    ])
    const res = validateToc({ tree, inventory: inv })
    expect(res.ok).toBe(false)
    expect(res.errors.filter(e => e.code === 'RETIRE_IN_NEXT_WITH_NEXT_CHANNEL').map(e => e.page)).toEqual([
      'retiring-with-next-block',
    ])
  })

  it('emits non-blocking EN<->ZH cross-locale diff and ja-JP missing label warnings without failing validation', () => {
    const enTree = buildTree(
      'en',
      'sections:\n  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }\n',
      {
        'get-started.yaml': `
pages:
  - shared-page
  - en-only-page
  - group: New Untranslated Group
    key: category:tutorials/get-started/new-untranslated
    pages:
      - another-page
  - { label: Release notes, link: /docs/changelogs, targets: [saas] }
`,
      },
    )
    const zhTree = buildTree(
      'zh-CN',
      'sections:\n  - { group: 从这里开始, file: get-started.yaml, key: category:tutorials/get-started }\n',
      {
        'get-started.yaml': 'pages:\n  - shared-page\n  - zh-only-page\n',
      },
    )
    const inv = makeInventory('en', [pageMeta('shared-page'), pageMeta('en-only-page'), pageMeta('another-page')])
    const jaLabels = {
      'category:tutorials/get-started': 'はじめに',
      'Release notes': 'リリースノート',
      'link:tutorials/get-started/release-notes': 'リリースノート',
    }
    const res = validateToc({ tree: enTree, inventory: inv, peerTree: zhTree, jaLabels })
    expect(res.ok).toBe(true)
    expect(res.errors).toEqual([])
    expect(res.warnings.filter(w => w.code === 'TOC_CROSS_LOCALE_DIFF')).toHaveLength(2)
    expect(res.warnings.filter(w => w.code === 'TOC_JA_LABEL_MISSING').map(w => w.key)).toEqual([
      'category:tutorials/get-started/new-untranslated',
    ])
  })

  it('detects TOC_DUPLICATE_KEY for colliding derived or explicit category/link keys in the same target sidebar while allowing disjoint saas/paas links', () => {
    // Disjoint saas vs paas links with the same derived/explicit key (e.g., integrate-with-gcp) are valid
    const disjointTree = buildTree(
      'en',
      'sections:\n  - { group: Management, file: management.yaml, key: category:tutorials/management }\n',
      {
        'management.yaml': `
pages:
  - integrate-with-gcp
  - { label: Integrate with Google Cloud Storage, link: integrate-with-gcp, targets: [saas] }
  - { label: Integrate with Google Cloud Storage, link: integrate-with-gcp, targets: [paas] }
`,
      },
    )
    const disjointInv = makeInventory('en', [pageMeta('integrate-with-gcp')])
    const disjointRes = validateToc({ tree: disjointTree, inventory: disjointInv })
    expect(disjointRes.ok).toBe(true)
    expect(disjointRes.errors).toEqual([])

    // Colliding derived category keys AND colliding derived/explicit link keys within the same target sidebar fail validation
    const collidingTree = buildTree(
      'en',
      'sections:\n  - { group: Management, file: management.yaml, key: category:tutorials/management }\n',
      {
        'management.yaml': `
pages:
  - group: Access Control
    pages:
      - page-a
  - group: Access-Control
    pages:
      - page-b
  - { label: Python, link: /reference/python }
  - { label: Python, link: /reference/python-alt }
  - { label: Custom A, link: /docs/a, key: link:custom/shared }
  - { label: Custom B, link: /docs/b, key: link:custom/shared }
`,
      },
    )
    const collidingInv = makeInventory('en', [pageMeta('page-a'), pageMeta('page-b')])
    const collidingRes = validateToc({ tree: collidingTree, inventory: collidingInv })
    expect(collidingRes.ok).toBe(false)
    const dupKeyErrors = collidingRes.errors.filter(e => e.code === 'TOC_DUPLICATE_KEY')
    const dupKeys = new Set(dupKeyErrors.map(e => e.key))
    expect([...dupKeys].sort()).toEqual([
      'category:tutorials/management/access-control',
      'link:custom/shared',
      'link:tutorials/management/python',
    ])
  })
})
