// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { parseFeatureCatalog } from '../../features/schema.ts'
import { classifyTocLink, parseTocIndexYaml, parseTocSectionYaml } from '../core/schema.ts'

describe('toc schema parsing', () => {
  it('parses a valid index.yaml with sections and extra_sidebars.releasesSidebar', () => {
    const yaml = `
schema_version: 1
sections:
  - { group: Deployment, file: deployment.yaml, key: category:tutorials/deployment, targets: [paas], icon: cloud, collapsed: false }
  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started, index: get-started-overview }
  - { group: Solution, file: solution.yaml, targets: [saas] }
extra_sidebars:
  releasesSidebar:
    file: releases.yaml
    key: category:tutorials/get-started/release-notes
    label: Release notes
    targets: [saas]
`
    const parsed = parseTocIndexYaml(yaml, { site: 'en' })
    expect('index' in parsed).toBe(true)
    if (!('index' in parsed)) return
    expect(parsed.index.schema_version).toBe(1)
    expect(parsed.index.sections).toHaveLength(3)
    expect(parsed.index.sections[0]).toMatchObject({
      group: 'Deployment',
      file: 'deployment.yaml',
      key: 'category:tutorials/deployment',
      targets: ['paas'],
      icon: 'cloud',
      collapsed: false,
    })
    expect(parsed.index.sections[1].index).toBe('get-started-overview')
    expect(parsed.index.extra_sidebars?.releasesSidebar).toMatchObject({
      file: 'releases.yaml',
      key: 'category:tutorials/get-started/release-notes',
      label: 'Release notes',
      targets: ['saas'],
    })
  })

  it('normalizes extra_sidebars.releasesSidebar string shorthand identically to { file } and rejects invalid shorthand', () => {
    const shorthand = parseTocIndexYaml(
      `sections:
  - { group: Get Started, file: get-started.yaml }
extra_sidebars:
  releasesSidebar: releases.yaml
`,
      { site: 'en' },
    )
    expect('index' in shorthand).toBe(true)
    if (!('index' in shorthand)) return
    expect(shorthand.index.extra_sidebars?.releasesSidebar).toEqual({
      file: 'releases.yaml',
      line: 4,
    })

    const quoted = parseTocIndexYaml(
      `sections:
  - { group: Get Started, file: get-started.yaml }
extra_sidebars:
  releasesSidebar: 'releases.yaml' # trailing comment
`,
      { site: 'en' },
    )
    expect('index' in quoted).toBe(true)
    if ('index' in quoted) {
      expect(quoted.index.extra_sidebars?.releasesSidebar).toEqual({
        file: 'releases.yaml',
        line: 4,
      })
    }

    const flowMappingForm = parseTocIndexYaml(
      `sections:
  - { group: Get Started, file: get-started.yaml }
extra_sidebars:
  releasesSidebar: { file: releases.yaml }
`,
      { site: 'en' },
    )
    expect('index' in flowMappingForm).toBe(true)
    if ('index' in flowMappingForm) {
      expect(flowMappingForm.index.extra_sidebars?.releasesSidebar).toEqual(
        shorthand.index.extra_sidebars?.releasesSidebar,
      )
    }

    const blockMappingForm = parseTocIndexYaml(
      `sections:
  - { group: Get Started, file: get-started.yaml }
extra_sidebars:
  releasesSidebar:
    file: releases.yaml
`,
      { site: 'en' },
    )
    expect('index' in blockMappingForm).toBe(true)
    if ('index' in blockMappingForm) {
      expect(blockMappingForm.index.extra_sidebars?.releasesSidebar).toEqual({
        file: 'releases.yaml',
        line: 5,
      })
    }

    // Invalid shorthand filenames and non-string/non-mapping values fail with TOC_SCHEMA_INVALID + line
    for (const [label, rawValue, expectedPattern] of [
      ['empty string', '""', /must be a nonempty string/],
      ['self-reference', 'index.yaml', /must not reference "index\.yaml"/],
      ['path traversal', '../releases.yaml', /Invalid section file/],
      ['nested path', 'sub/releases.yaml', /Invalid section file/],
      ['non-yaml extension', 'releases.txt', /Invalid section file/],
      ['duplicate section file', 'get-started.yaml', /Duplicate file "get-started\.yaml"/],
      ['number value', '123', /must be a filename string or a YAML mapping/],
      ['null value', 'null', /must be a filename string or a YAML mapping/],
      ['array value', '[releases.yaml]', /must be a filename string or a YAML mapping/],
      ['boolean value', 'true', /must be a filename string or a YAML mapping/],
    ] as const) {
      const bad = parseTocIndexYaml(
        `sections:\n  - { group: Get Started, file: get-started.yaml }\nextra_sidebars:\n  releasesSidebar: ${rawValue}\n`,
        { site: 'en' },
      )
      expect('errors' in bad, `expected failure for ${label}`).toBe(true)
      if ('errors' in bad) {
        expect(bad.errors[0].code, label).toBe('TOC_SCHEMA_INVALID')
        expect(bad.errors[0].line, label).toBe(4)
        expect(bad.errors[0].message, label).toMatch(expectedPattern)
      }
    }

    // Only releasesSidebar is allowed inside extra_sidebars
    const unknownExtra = parseTocIndexYaml(
      `sections:\n  - { group: Get Started, file: get-started.yaml }\nextra_sidebars:\n  otherSidebar: releases.yaml\n`,
      { site: 'en' },
    )
    expect('errors' in unknownExtra).toBe(true)
    if ('errors' in unknownExtra) {
      expect(unknownExtra.errors[0].code).toBe('TOC_SCHEMA_INVALID')
      expect(unknownExtra.errors[0].line).toBe(4)
      expect(unknownExtra.errors[0].message).toContain('extra_sidebars.otherSidebar')
    }
  })

  it('defaults schema_version to 1 when omitted and rejects unsupported versions', () => {
    const ok = parseTocIndexYaml('sections:\n  - { group: Get Started, file: get-started.yaml }\n')
    expect('index' in ok && ok.index.schema_version).toBe(1)

    const bad = parseTocIndexYaml('schema_version: 2\nsections:\n  - { group: A, file: a.yaml }\n')
    expect('errors' in bad).toBe(true)
    if ('errors' in bad) {
      expect(bad.errors[0].message).toContain('Unsupported schema_version')
    }
  })

  it('rejects unsafe section filenames, index.yaml self-reference, and duplicate files', () => {
    const traversal = parseTocIndexYaml(`
sections:
  - { group: Bad, file: ../escape.yaml }
  - { group: Nested, file: sub/file.yaml }
  - { group: Self, file: index.yaml }
`)
    expect('errors' in traversal).toBe(true)
    if ('errors' in traversal) {
      expect(traversal.errors).toHaveLength(3)
    }

    const dup = parseTocIndexYaml(`
sections:
  - { group: One, file: same.yaml }
  - { group: Two, file: same.yaml }
extra_sidebars:
  releasesSidebar:
    file: same.yaml
`)
    expect('errors' in dup).toBe(true)
    if ('errors' in dup) {
      expect(dup.errors.filter(e => e.message.includes('Duplicate'))).toHaveLength(2)
    }
  })

  it('parses all 3 section node shapes cleanly without boilerplate type fields', () => {
    const yaml = `
pages:
  - quick-start
  - { page: manage-api-keys, label: API Keys, targets: [saas], channel: next, key: doc:custom/manage-api-keys, nav_only: false }
  - { page: draft-replacement, status: hidden }
  - group: Access Control
    key: category:tutorials/management/access-control
    index: access-control-overview
    icon: shield
    collapsed: true
    targets: [saas, paas]
    channel: current
    pages:
      - platform-privileges
      - { page: legacy-keys, channel: retire-in-next }
  - { label: Database in Serving Clusters, link: database, key: ref:tutorials/management/database }
  - { label: Iterative Filtering, link: filtered-search#iterative-filtering, targets: [saas], channel: next }
  - { label: Python, link: /reference/python, key: link:tutorials/client-libraries/python }
  - { label: Release notes, link: /docs/changelogs, targets: [saas] }
`
    const parsed = parseTocSectionYaml('management.yaml', yaml, { site: 'en' })
    expect('section' in parsed).toBe(true)
    if (!('section' in parsed)) return
    expect(parsed.section.pages).toHaveLength(8)
    expect(parsed.section.pages[0]).toMatchObject({ kind: 'page', page: 'quick-start' })
    expect(parsed.section.pages[1]).toMatchObject({
      kind: 'page',
      page: 'manage-api-keys',
      label: 'API Keys',
      targets: ['saas'],
      channel: 'next',
      key: 'doc:custom/manage-api-keys',
      nav_only: false,
    })
    expect(parsed.section.pages[2]).toMatchObject({ kind: 'page', page: 'draft-replacement', status: 'hidden' })
    expect(parsed.section.pages[3]).toMatchObject({
      kind: 'group',
      group: 'Access Control',
      key: 'category:tutorials/management/access-control',
      index: 'access-control-overview',
      icon: 'shield',
      collapsed: true,
    })
    expect(parsed.section.pages[4]).toMatchObject({
      kind: 'link',
      label: 'Database in Serving Clusters',
      link: 'database',
      key: 'ref:tutorials/management/database',
    })
    expect(parsed.section.pages[7]).toMatchObject({
      kind: 'link',
      label: 'Release notes',
      link: '/docs/changelogs',
      targets: ['saas'],
    })
    expect('key' in parsed.section.pages[7]).toBe(false)
  })

  it('rejects type boilerplate, status: draft, and beta', () => {
    const withType = parseTocSectionYaml('a.yaml', 'pages:\n  - { type: canonical, page: foo }\n')
    expect('errors' in withType).toBe(true)
    if ('errors' in withType) {
      expect(withType.errors.some(e => e.message.includes('field "type" is forbidden'))).toBe(true)
    }

    const withDraft = parseTocSectionYaml('a.yaml', 'pages:\n  - { page: foo, status: draft }\n')
    expect('errors' in withDraft).toBe(true)
    if ('errors' in withDraft) {
      expect(withDraft.errors.some(e => e.message.includes('must not be "draft"') && e.message.includes('"hidden"'))).toBe(true)
    }

    const withBeta = parseTocSectionYaml('a.yaml', 'pages:\n  - { page: foo, beta: PUBLIC }\n')
    expect('errors' in withBeta).toBe(true)
    if ('errors' in withBeta) {
      expect(withBeta.errors.some(e => e.message.includes('Field "beta" is forbidden'))).toBe(true)
    }
  })

  it('resolves nested page bindings for the selected site and validates exclusivity and IDs', () => {
    const catalog = parseFeatureCatalog(new Map([
      ['releases/features/launch.yaml', 'id: launch\nstage: next\nsummary: Launch\nsites: [zh-CN]'],
    ]))
    const yaml = 'pages: [{ group: Start, pages: [{ page: new, feature: launch }, { page: old, retired_by: launch }] }]'
    expect(parseTocSectionYaml('a.yaml', yaml, { site: 'zh-CN' }, catalog)).toMatchObject({
      section: { pages: [{ pages: [{ channel: 'next' }, { channel: 'retire-in-next' }] }] },
    })
    for (const [fields, code] of [
      ['feature: launch, channel: current', 'TOC_CHANNEL_AMBIGUOUS'],
      ['retired_by: launch, channel: next', 'TOC_CHANNEL_AMBIGUOUS'],
      ['feature: launch, retired_by: launch', 'TOC_CHANNEL_AMBIGUOUS'],
      ['feature: launch, nav_only: true', 'TOC_CHANNEL_AMBIGUOUS'],
      ['retired_by: ../bad', 'TOC_SCHEMA_INVALID'],
      ['feature: [launch]', 'TOC_SCHEMA_INVALID'],
      ['feature: absent', 'FEATURE_UNKNOWN_ID'],
    ]) {
      const result = parseTocSectionYaml('a.yaml', `pages:\n  - { page: foo, ${fields} }`, { site: 'zh-CN' }, catalog)
      expect(result, fields).toMatchObject({ errors: [{ code, file: 'a.yaml', line: 2 }] })
    }
    for (const features of [undefined, catalog]) {
      expect(parseTocSectionYaml('a.yaml', yaml, { site: 'en' }, features)).toMatchObject({
        errors: [{ code: 'FEATURE_UNKNOWN_ID' }, { code: 'FEATURE_UNKNOWN_ID' }],
      })
    }
  })

  it('rejects ambiguous mixed node shapes, invalid page IDs, and invalid targets/channels', () => {
    const mixed = parseTocSectionYaml('a.yaml', 'pages:\n  - { page: foo, group: Bar, pages: [] }\n')
    expect('errors' in mixed).toBe(true)
    if ('errors' in mixed) {
      expect(mixed.errors[0].message).toContain('cannot combine multiple node shapes')
    }

    const badIds = parseTocSectionYaml('a.yaml', 'pages:\n  - Invalid_Page_ID\n  - { page: ../bad }\n')
    expect('errors' in badIds).toBe(true)
    if ('errors' in badIds) {
      expect(badIds.errors).toHaveLength(2)
    }

    const badTargetChannel = parseTocSectionYaml(
      'a.yaml',
      'pages:\n  - { page: foo, targets: [saas, saas, invalid], channel: staging }\n',
    )
    expect('errors' in badTargetChannel).toBe(true)
    if ('errors' in badTargetChannel) {
      expect(badTargetChannel.errors.some(e => e.message.includes('Duplicate target'))).toBe(true)
      expect(badTargetChannel.errors.some(e => e.message.includes('Invalid target'))).toBe(true)
      expect(badTargetChannel.errors.some(e => e.message.includes('Invalid channel'))).toBe(true)
    }
  })

  it('classifies shortcut, trailing-hash, absolute, and external links accurately', () => {
    expect(classifyTocLink('database')).toEqual({ kind: 'shortcut', raw: 'database', pageId: 'database' })
    expect(classifyTocLink('database#')).toEqual({
      kind: 'shortcut',
      raw: 'database#',
      pageId: 'database',
      anchor: '',
    })
    expect(classifyTocLink('filtered-search#iterative-filtering')).toEqual({
      kind: 'shortcut',
      raw: 'filtered-search#iterative-filtering',
      pageId: 'filtered-search',
      anchor: 'iterative-filtering',
    })
    expect(classifyTocLink('/reference/python')).toEqual({ kind: 'absolute', raw: '/reference/python' })
    expect(classifyTocLink('https://milvus.io/docs')).toEqual({ kind: 'external', raw: 'https://milvus.io/docs' })
  })
})
