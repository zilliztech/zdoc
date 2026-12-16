// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createCloudCompileAdapters } from '../adapters/code-variant-filter.ts'
import { DEFAULT_CLOUD_BETA_VALUES, readCloudGroup } from '../adapters/fs-reader.ts'
import { createCloudPreprocessAdapter } from '../adapters/md2md.ts'
import { buildZdocSiteIndex } from '../adapters/zdoc-site-index.ts'
import { compileCloudPage, DEFAULT_GUIDES_TABS_RULES_YAML, reconcileMissingComponentImports } from '../core/compile.ts'
import { compareMigrationEquivalence } from '../core/equivalence-diff.ts'
import { projectCurrentNext } from '../core/project-channel.ts'
import { validateCloudPageReceipt } from '../core/receipt.ts'
import { cloudAnchor, headingText } from '../../shared-docs/core/links/anchors.ts'
import { adaptPage, parseTabsRules } from '../../shared-docs/core/site/index.ts'

const fixturesRoot = fileURLToPath(new URL('./fixtures', import.meta.url))

describe('projectCurrentNext and two-pass cloud-docs compilation', () => {
  it('projects <NextChannel> blocks and # current-channel / # next-channel code fences purely', () => {
    const source = `Intro

<NextChannel action="include">
New feature text.
</NextChannel>

<NextChannel action="exclude">
Legacy feature text.
</NextChannel>

\`\`\`python
# current-channel-start
v1()
# current-channel-end
# next-channel-start
v2()
# next-channel-end
\`\`\`
`
    const projected = projectCurrentNext(source)
    expect(projected.hasChannelDiff).toBe(true)
    expect(projected.currentMarkdown).toContain('Legacy feature text.')
    expect(projected.currentMarkdown).not.toContain('New feature text.')
    expect(projected.currentMarkdown).toContain('v1()')
    expect(projected.currentMarkdown).not.toContain('v2()')

    expect(projected.nextMarkdown).toContain('New feature text.')
    expect(projected.nextMarkdown).not.toContain('Legacy feature text.')
    expect(projected.nextMarkdown).toContain('v2()')
    expect(projected.nextMarkdown).not.toContain('v1()')
  })

  it('cleanly projects <NextChannel action="include|exclude"> at EOF without a trailing newline', () => {
    const includeAtEof = `Intro\n\n<NextChannel action="include">\nNext-only EOF\n</NextChannel>`
    const projectedInc = projectCurrentNext(includeAtEof)
    expect(projectedInc.hasChannelDiff).toBe(true)
    expect(projectedInc.currentMarkdown).toBe('Intro\n')
    expect(projectedInc.currentMarkdown).not.toContain('</NextChannel>')
    expect(projectedInc.nextMarkdown).toBe('Intro\n\nNext-only EOF')
    expect(projectedInc.nextMarkdown).not.toContain('</NextChannel>')

    const excludeAtEof = `Intro\n\n<NextChannel action="exclude">\nCurrent-only EOF\n</NextChannel>`
    const projectedExc = projectCurrentNext(excludeAtEof)
    expect(projectedExc.hasChannelDiff).toBe(true)
    expect(projectedExc.currentMarkdown).toBe('Intro\n\nCurrent-only EOF')
    expect(projectedExc.currentMarkdown).not.toContain('</NextChannel>')
    expect(projectedExc.nextMarkdown).toBe('Intro\n')
    expect(projectedExc.nextMarkdown).not.toContain('</NextChannel>')

    const wholeFileInclude = `<NextChannel action="include">\nNext-only\n</NextChannel>`
    const projectedWhole = projectCurrentNext(wholeFileInclude)
    expect(projectedWhole.currentMarkdown).toBe('')
    expect(projectedWhole.nextMarkdown).toBe('Next-only')
  })

  it('compiles dual-channel fixture pages into guides and guides-byoc MDX with token: cloud-<id>, custom_edit_url, explicit anchors, and channel heading aliases', async () => {
    const group = await readCloudGroup({ root: fixturesRoot })
    expect(group.errors).toEqual([])

    const preprocessAdapter = createCloudPreprocessAdapter({
      sharedConfigRoot: group.sharedConfigRoot,
      hasFragmentsDir: group.hasFragmentsDir,
    })
    const adapters = createCloudCompileAdapters(preprocessAdapter)
    const siteIndex = await buildZdocSiteIndex({
      includeSharedDocs: false,
      cloudPages: group.pages.map(p => ({
        pageId: p.pageId,
        config: p.config!,
        sourceMdText: p.sourceMdText,
      })),
    })

    const sample = group.pages.find(p => p.pageId === 'sample-guide')!
    const compiled = await compileCloudPage({
      pageId: sample.pageId,
      pageYamlText: sample.pageYamlText,
      sourceMdText: sample.sourceMdText!,
      variablesJsonText: group.variablesJsonText,
      productNamesYamlText: group.productNamesYamlText,
      productNamesRules: group.productNames,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      siteIndex,
      masterSha: 'a'.repeat(40),
      devCommit: 'b'.repeat(40),
      channel: 'next',
      adapters,
    })

    expect('errors' in compiled).toBe(false)
    if ('errors' in compiled) return

    expect(compiled.hasChannelDiff).toBe(true)
    expect(compiled.uiTags.map(t => t.text)).toContain('Access Control')
    expect(compiled.outputs).toHaveLength(2)

    const guidesOut = compiled.outputs.find(o => o.manual === 'guides')!
    const byocOut = compiled.outputs.find(o => o.manual === 'guides-byoc')!

    // Token, custom_edit_url, extracted H1/paragraph metadata, beta tag
    expect(guidesOut.mdx).toContain('token: cloud-sample-guide')
    expect(guidesOut.mdx).not.toContain('token: shared-sample-guide')
    expect(guidesOut.mdx).toContain(
      'custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/sample-guide/source.md"',
    )
    expect(guidesOut.mdx).toContain('title: "Sample Cloud Guide | Cloud"')
    expect(guidesOut.mdx).toContain(
      'description: "Configure cluster roles on Zilliz Cloud 2.6 via Access Control. | Cloud"',
    )
    expect(guidesOut.mdx).toContain('beta: PUBLIC')

    // BYOC suffix + code variant filtering
    expect(byocOut.mdx).toContain('title: "Sample Cloud Guide | BYOC"')
    expect(byocOut.mdx).not.toContain('This line is included only in Serverless guides.')
    expect(byocOut.mdx).toContain('client.create_role(role_name="byoc_readonly")')
    expect(byocOut.mdx).not.toContain('client.create_role(role_name="cloud_readonly")')
    expect(guidesOut.mdx).toContain('This line is included only in Serverless guides.')
    expect(guidesOut.mdx).toContain('client.create_role(role_name="cloud_readonly")')
    expect(guidesOut.mdx).not.toContain('client.create_role(role_name="byoc_readonly")')

    // Preserved explicit {#custom-overview} anchor and NextChannel merge with expanded fragment
    expect(guidesOut.mdx).toMatch(/## Overview\s*\\?\{#custom-overview\\?\}/)
    expect(guidesOut.mdx).toContain('<NextChannel')
    expect(guidesOut.mdx).toMatch(/## Prerequisites\s*\\?\{#prerequisites\\?\}/)
    expect(guidesOut.mdx).toContain('Ensure your organization has an active project on Zilliz Cloud 2.6.')

    // Validated receipt schema
    const receipt = validateCloudPageReceipt(compiled.receipt, 'sample-guide')
    expect(receipt.legacy_feishu_doc_token).toBe('doxcnSampleLegacyToken123')
    expect(receipt.outputs).toHaveLength(2)
  })

  it('rejects forbidden source front matter / imports, invalid channel tags, transform markup errors, and forbidden product names', async () => {
    const group = await readCloudGroup({ root: fixturesRoot })
    expect(group.errors).toEqual([])
    const preprocessAdapter = createCloudPreprocessAdapter({
      sharedConfigRoot: group.sharedConfigRoot,
      hasFragmentsDir: group.hasFragmentsDir,
    })
    const adapters = createCloudCompileAdapters(preprocessAdapter)

    const validYaml = `schema_version: 1
publish:
  - manual: guides
    path: get-started/bad-page
metadata:
  title: Bad Page
  description: Testing errors.
`

    // SOURCE_SHELL_FORBIDDEN: front matter & import
    const badShell = await compileCloudPage({
      pageId: 'bad-page',
      pageYamlText: validYaml,
      sourceMdText: `---\ntitle: Forbidden\n---\n\nimport Foo from './Foo';\n\n# Bad Page\n`,
      variablesJsonText: group.variablesJsonText,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })
    expect('errors' in badShell).toBe(true)
    if ('errors' in badShell) {
      expect(badShell.errors.some(e => e.code === 'SOURCE_SHELL_FORBIDDEN')).toBe(true)
    }

    // CHANNEL_TAG_INVALID & CHANNEL_TAG_UNBALANCED: self-closing and unclosed NextChannel
    const badChannel = await compileCloudPage({
      pageId: 'bad-page',
      pageYamlText: validYaml,
      sourceMdText: `# Bad Page\n\n<NextChannel />\n\n<NextChannel action="include">\nUnclosed\n`,
      variablesJsonText: group.variablesJsonText,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })
    expect('errors' in badChannel).toBe(true)
    if ('errors' in badChannel) {
      expect(badChannel.errors.some(e => e.code === 'CHANNEL_TAG_INVALID')).toBe(true)
      expect(badChannel.errors.some(e => e.code === 'CHANNEL_TAG_UNBALANCED')).toBe(true)
    }

    // TRANSFORM_CONTENT_MARKUP: unclosed <include>
    const badTransform = await compileCloudPage({
      pageId: 'bad-page',
      pageYamlText: validYaml,
      sourceMdText: `# Bad Page\n\n<include target="saas">\nUnclosed\n`,
      variablesJsonText: group.variablesJsonText,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })
    expect('errors' in badTransform).toBe(true)
    if ('errors' in badTransform) {
      expect(badTransform.errors.some(e => e.code === 'TRANSFORM_CONTENT_MARKUP')).toBe(true)
    }

    // PRODUCT_NAME_FOUND: error severity term + warning notice term
    const badProduct = await compileCloudPage({
      pageId: 'bad-page',
      pageYamlText: validYaml,
      sourceMdText: `# Bad Page\n\nDo not mention ForbiddenLegacyProduct here.\n`,
      variablesJsonText: group.variablesJsonText,
      productNamesYamlText: group.productNamesYamlText,
      productNamesRules: group.productNames,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })
    expect('errors' in badProduct).toBe(true)
    if ('errors' in badProduct) {
      expect(badProduct.errors.some(e => e.code === 'PRODUCT_NAME_FOUND')).toBe(true)
    }
  })

  it('produces identical current/next channel hashes when source has no channel differences', async () => {
    const group = await readCloudGroup({ root: fixturesRoot })
    expect(group.errors).toEqual([])
    const preprocessAdapter = createCloudPreprocessAdapter({
      sharedConfigRoot: group.sharedConfigRoot,
      hasFragmentsDir: group.hasFragmentsDir,
    })
    const adapters = createCloudCompileAdapters(preprocessAdapter)
    const sibling = group.pages.find(p => p.pageId === 'sibling-page')!

    const compiled = await compileCloudPage({
      pageId: sibling.pageId,
      pageYamlText: sibling.pageYamlText,
      sourceMdText: sibling.sourceMdText!,
      variablesJsonText: group.variablesJsonText,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })
    expect('errors' in compiled).toBe(false)
    if ('errors' in compiled) return
    expect(compiled.hasChannelDiff).toBe(false)
    expect(compiled.receipt.outputs[0].channels.current_sha256).toBe(
      compiled.receipt.outputs[0].channels.next_sha256,
    )
    expect(compiled.outputs[0].mdx).not.toContain('<NextChannel')
  })

  it('aliases colliding headings across channels via aliasChannelHeadings during merge', async () => {
    const group = await readCloudGroup({ root: fixturesRoot })
    expect(group.errors).toEqual([])
    const preprocessAdapter = createCloudPreprocessAdapter({
      sharedConfigRoot: group.sharedConfigRoot,
      hasFragmentsDir: group.hasFragmentsDir,
    })
    const adapters = createCloudCompileAdapters(preprocessAdapter)

    const compiled = await compileCloudPage({
      pageId: 'alias-heading-test',
      pageYamlText: `schema_version: 1
publish:
  - manual: guides
    path: get-started/alias-heading-test
metadata:
  title: Alias Heading Test
  description: Verifies same-channel duplicate heading aliasing.
`,
      sourceMdText: `# Alias Heading Test

<NextChannel action="exclude">

## Prerequisites

Legacy prerequisites.

## Setup

Legacy setup.

</NextChannel>

<NextChannel action="include">

## Setup

Updated setup before prerequisites.

## Prerequisites

Updated prerequisites.

</NextChannel>
`,
      variablesJsonText: group.variablesJsonText,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })

    expect('errors' in compiled).toBe(false)
    if ('errors' in compiled) return
    const mdx = compiled.outputs[0].mdx
    expect(mdx).toContain('<NextChannel')
    expect(mdx).toMatch(/<a id="prerequisites"(?:\s*\/>|><\/a>)/)
    expect(mdx).toMatch(/## Prerequisites\s*\\?\{#prerequisites-next\\?\}/)
  })

  it('compiles displayed_sidebar: releasesSidebar and 8-space indented <Grid><div> headings while validating cross-page release-notes anchor links', async () => {
    const group = await readCloudGroup({ root: fixturesRoot })
    expect(group.errors).toEqual([])
    const preprocessAdapter = createCloudPreprocessAdapter({
      sharedConfigRoot: group.sharedConfigRoot,
      hasFragmentsDir: group.hasFragmentsDir,
    })
    const adapters = createCloudCompileAdapters(preprocessAdapter)

    const releasePageYaml = `schema_version: 1
publish:
  - manual: guides
    path: tutorials/get-started/release-notes/release-notes-2612
metadata:
  displayed_sidebar: releasesSidebar
`
    const releaseSourceMd = `---
title: "December 2026 Release Notes"
description: "Highlights from December 2026."
---

# December 2026 Release Notes

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-12-07**

    </div>

    <div>

        ## Custom Explicit Heading{#explicit-grid-id}

        Link to [Plain Indented Heading](#heading-without-explicit-id).

        ## Heading Without Explicit Id

        \`\`\`markdown
        ## Ignored Inside Indented Backticks{#fake-backtick}
        \`\`\`

        ~~~markdown
        ## Ignored Inside Indented Tildes{#fake-tilde}
        ~~~

    </div>

</Grid>
`
    const releaseCompiled = await compileCloudPage({
      pageId: 'release-notes-2612',
      pageYamlText: releasePageYaml,
      sourceMdText: releaseSourceMd,
      variablesJsonText: group.variablesJsonText,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })

    expect('errors' in releaseCompiled, 'errors' in releaseCompiled ? JSON.stringify(releaseCompiled.errors) : '').toBe(
      false,
    )
    if ('errors' in releaseCompiled) return

    const releaseMdx = releaseCompiled.outputs[0].mdx
    expect(releaseMdx).toContain('displayed_sidebar: releasesSidebar')
    expect(releaseMdx).not.toContain('displayed_sidebar: default')
    expect(releaseMdx).toContain("import Grid from '@site/src/components/Grid';")
    expect(releaseMdx).toMatch(/        ## Custom Explicit Heading\\\{#explicit-grid-id\}/)
    expect(releaseMdx).toContain('        ## Heading Without Explicit Id')

    // Now compile a changelogs page linking to both indented headings on release-notes-2612
    const siteIndex = await buildZdocSiteIndex({
      includeSharedDocs: false,
      cloudPages: [
        {
          pageId: 'release-notes-2612',
          config: releaseCompiled.config,
          sourceMdText: releaseSourceMd,
        },
      ],
    })
    const changelogsCompiled = await compileCloudPage({
      pageId: 'changelogs',
      pageYamlText: `schema_version: 1
publish:
  - manual: guides
    path: tutorials/get-started/release-notes/changelogs
metadata:
  displayed_sidebar: releasesSidebar
`,
      sourceMdText: `---
title: "Changelogs"
description: "Release history."
---

# Changelogs

- [Explicit](./release-notes-2612#explicit-grid-id)
- [Auto](./release-notes-2612#heading-without-explicit-id)
`,
      variablesJsonText: group.variablesJsonText,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      siteIndex,
      adapters,
    })
    expect(
      'errors' in changelogsCompiled,
      'errors' in changelogsCompiled ? JSON.stringify(changelogsCompiled.errors) : '',
    ).toBe(false)
    if (!('errors' in changelogsCompiled)) {
      expect(changelogsCompiled.outputs[0].mdx).toContain('displayed_sidebar: releasesSidebar')
    }

    // Confirm linking to a fake heading inside an indented fenced code block still fails with CLOUD_BROKEN_LINK
    const brokenToFenced = await compileCloudPage({
      pageId: 'changelogs',
      pageYamlText: `schema_version: 1
publish:
  - manual: guides
    path: tutorials/get-started/release-notes/changelogs
metadata:
  displayed_sidebar: releasesSidebar
`,
      sourceMdText: `# Changelogs\n\n- [Fake](./release-notes-2612#fake-backtick)\n- [Fake Tilde](./release-notes-2612#fake-tilde)\n`,
      variablesJsonText: group.variablesJsonText,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      siteIndex,
      adapters,
    })
    expect('errors' in brokenToFenced).toBe(true)
    if ('errors' in brokenToFenced) {
      expect(brokenToFenced.errors).toHaveLength(2)
      expect(brokenToFenced.errors.every(e => e.code === 'CLOUD_BROKEN_LINK')).toBe(true)
    }
  })

  it('deduplicates unindented heading anchors when preceded by an indented heading without explicit IDs', async () => {
    const group = await readCloudGroup({ root: fixturesRoot })
    expect(group.errors).toEqual([])
    const preprocessAdapter = createCloudPreprocessAdapter({
      sharedConfigRoot: group.sharedConfigRoot,
      hasFragmentsDir: group.hasFragmentsDir,
    })
    const adapters = createCloudCompileAdapters(preprocessAdapter)

    const pageYaml = `schema_version: 1
publish:
  - manual: guides
    path: tutorials/get-started/release-notes/release-notes-dup-implicit
metadata:
  displayed_sidebar: releasesSidebar
`
    const sourceMd = `---
title: "Release Notes Duplicate Implicit"
description: "Indented implicit heading followed by unindented duplicate."
---

# Release Notes Duplicate Implicit

<Grid columnSize="2" widthRatios="20,80">

    <div>

        ## Enhancements

        First indented enhancements block.

    </div>

</Grid>

## Enhancements

Unindented enhancements block without explicit ID.

## Enhancements

Third enhancements block.
`
    const compiled = await compileCloudPage({
      pageId: 'release-notes-dup-implicit',
      pageYamlText: pageYaml,
      sourceMdText: sourceMd,
      variablesJsonText: group.variablesJsonText,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })

    expect('errors' in compiled, 'errors' in compiled ? JSON.stringify(compiled.errors) : '').toBe(false)
    if ('errors' in compiled) return

    const mdx = compiled.outputs[0].mdx
    expect(mdx).toContain('        ## Enhancements\n')
    expect(mdx).toMatch(/## Enhancements\\?\{#enhancements-1\}\n/)
    expect(mdx).toMatch(/## Enhancements\\?\{#enhancements-2\}\n/)
    expect(mdx).not.toMatch(/## Enhancements\\?\{#enhancements\}\n/)
    expect(mdx).not.toMatch(/## Enhancements\\?\{#enhancements-1-1\}\n/)
  })

  it('reconciles 8-space indented <Admonition> inside <Grid><div> with canonical componentOrder, exact blank lines, and exact provenance', async () => {
    const tabsParsed = parseTabsRules(DEFAULT_GUIDES_TABS_RULES_YAML, { file: 'cloud-sdk-tabs.yaml' })
    expect('errors' in tabsParsed).toBe(false)
    if ('errors' in tabsParsed) return

    const bodyMd = `# May 2026 Release Notes

<Grid columnSize="2" widthRatios="14,85">

    <div>

        **2026-05-09**

    </div>

    <div>

        ## Milvus 3.0 Public Preview

        <Admonition type="info" title="Notes">

        In this release, Milvus 3.0 capabilities are supported on Lake-Search only.

        </Admonition>

    </div>

</Grid>
`
    const adaptedRaw = adaptPage({
      markdown: bodyMd,
      pageId: 'release-notes-2605',
      manual: 'guides',
      presentation: { titleSuffix: 'Cloud', slugPrefix: '', displayedSidebar: 'releasesSidebar' },
      metadata: { title: 'May 2026 Release Notes', description: 'Highlights', token: 'cloud-release-notes-2605' },
      tabsRules: tabsParsed.rules,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      headingAnchor: text => cloudAnchor(headingText(text)),
      context: { file: 'release-notes-2605/source.md', page: 'release-notes-2605' },
    })
    expect('errors' in adaptedRaw).toBe(false)
    if ('errors' in adaptedRaw) return

    // Confirm the root cause: shared-docs adaptPage only sees top-level <Grid> and misses indented <Admonition>.
    expect(adaptedRaw.components).toEqual(['Grid'])

    const reconciled = reconcileMissingComponentImports(adaptedRaw)
    expect(reconciled.components).toEqual(['Admonition', 'Grid'])

    const reconciledLines = reconciled.markdown.split('\n')
    expect(reconciled.provenance.outputLines).toHaveLength(reconciledLines.length)
    expect(reconciled.provenance.inputLines).toEqual(adaptedRaw.provenance.inputLines)

    const fmEnd = reconciledLines.indexOf('---', 1)
    expect(reconciledLines.slice(fmEnd, fmEnd + 6)).toEqual([
      '---',
      '',
      "import Admonition from '@theme/Admonition';",
      "import Grid from '@site/src/components/Grid';",
      '',
      '# May 2026 Release Notes',
    ])
    expect(reconciled.provenance.outputLines.slice(fmEnd, fmEnd + 6)).toEqual([
      null,
      null,
      null,
      null,
      null,
      1,
    ])

    // Every body line retains its exact original provenance mapping.
    const rawBodyStart = adaptedRaw.markdown.split('\n').indexOf('# May 2026 Release Notes')
    const recBodyStart = reconciledLines.indexOf('# May 2026 Release Notes')
    expect(reconciledLines.slice(recBodyStart)).toEqual(adaptedRaw.markdown.split('\n').slice(rawBodyStart))
    expect(reconciled.provenance.outputLines.slice(recBodyStart)).toEqual(
      adaptedRaw.provenance.outputLines.slice(rawBodyStart),
    )

    // Calling reconcileMissingComponentImports again (or when adaptPage already has all components) is a no-op.
    expect(reconcileMissingComponentImports(reconciled)).toBe(reconciled)

    // End-to-end compileCloudPage emits both imports in canonical order and passes MDX validation.
    const group = await readCloudGroup({ root: fixturesRoot })
    expect(group.errors).toEqual([])
    const preprocessAdapter = createCloudPreprocessAdapter({
      sharedConfigRoot: group.sharedConfigRoot,
      hasFragmentsDir: group.hasFragmentsDir,
    })
    const adapters = createCloudCompileAdapters(preprocessAdapter)

    const compiled = await compileCloudPage({
      pageId: 'release-notes-2605',
      pageYamlText: `schema_version: 1
publish:
  - manual: guides
    path: tutorials/get-started/release-notes/release-notes-2605
metadata:
  displayed_sidebar: releasesSidebar
`,
      sourceMdText: `---\ntitle: "May 2026 Release Notes"\ndescription: "Highlights"\n---\n\n${bodyMd}`,
      variablesJsonText: group.variablesJsonText,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })
    expect('errors' in compiled, 'errors' in compiled ? JSON.stringify(compiled.errors) : '').toBe(false)
    if ('errors' in compiled) return

    const mdxLines = compiled.outputs[0].mdx.split('\n')
    const mdxFmEnd = mdxLines.indexOf('---', 1)
    expect(mdxLines.slice(mdxFmEnd, mdxFmEnd + 6)).toEqual([
      '---',
      '',
      "import Admonition from '@theme/Admonition';",
      "import Grid from '@site/src/components/Grid';",
      '',
      '# May 2026 Release Notes',
    ])
  })

  it('reconciles indented components cleanly when adaptPage initially detected 0 components', async () => {
    const tabsParsed = parseTabsRules(DEFAULT_GUIDES_TABS_RULES_YAML, { file: 'cloud-sdk-tabs.yaml' })
    expect('errors' in tabsParsed).toBe(false)
    if ('errors' in tabsParsed) return

    const bodyMd = `# Details With Indented Admonition

<details>
<summary>More details</summary>

    <Admonition type="info" title="Notes">

    Indented inside a lowercase HTML flow container.

    </Admonition>

</details>
`
    const adaptedRaw = adaptPage({
      markdown: bodyMd,
      pageId: 'indented-zero-initial',
      manual: 'guides',
      presentation: { titleSuffix: 'Cloud', slugPrefix: '', displayedSidebar: 'default' },
      metadata: { title: 'Details With Indented Admonition', description: 'Test', token: 'cloud-indented-zero-initial' },
      tabsRules: tabsParsed.rules,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      headingAnchor: text => cloudAnchor(headingText(text)),
      context: { file: 'indented-zero-initial/source.md', page: 'indented-zero-initial' },
    })
    expect('errors' in adaptedRaw).toBe(false)
    if ('errors' in adaptedRaw) return

    // adaptPage detected 0 components because <details> is lowercase HTML and <Admonition> is 4-space indented.
    expect(adaptedRaw.components).toEqual([])

    const reconciled = reconcileMissingComponentImports(adaptedRaw)
    expect(reconciled.components).toEqual(['Admonition'])

    const lines = reconciled.markdown.split('\n')
    expect(reconciled.provenance.outputLines).toHaveLength(lines.length)

    const fmEnd = lines.indexOf('---', 1)
    expect(lines.slice(fmEnd, fmEnd + 5)).toEqual([
      '---',
      '',
      "import Admonition from '@theme/Admonition';",
      '',
      '# Details With Indented Admonition',
    ])
    expect(reconciled.provenance.outputLines.slice(fmEnd, fmEnd + 5)).toEqual([
      null,
      null,
      null,
      null,
      1,
    ])

    // Every body line matches original provenance exactly.
    const rawBodyStart = adaptedRaw.markdown.split('\n').indexOf('# Details With Indented Admonition')
    const recBodyStart = lines.indexOf('# Details With Indented Admonition')
    expect(lines.slice(recBodyStart)).toEqual(adaptedRaw.markdown.split('\n').slice(rawBodyStart))
    expect(reconciled.provenance.outputLines.slice(recBodyStart)).toEqual(
      adaptedRaw.provenance.outputLines.slice(rawBodyStart),
    )
  })

  it('does not emit spurious imports for component tags inside fences, inline backticks, comments, or top-level indented code blocks', async () => {
    const tabsParsed = parseTabsRules(DEFAULT_GUIDES_TABS_RULES_YAML, { file: 'cloud-sdk-tabs.yaml' })
    expect('errors' in tabsParsed).toBe(false)
    if ('errors' in tabsParsed) return

    // Direct unit check on adaptPage + reconcileMissingComponentImports including HTML comments
    const htmlCommentBody = `# HTML Comment Check

<!-- <Admonition type="info">commented out</Admonition> <Procedures>1. step</Procedures> -->

    <Admonition type="warning">Genuine top-level 4-space indented code block outside JSX</Admonition>
`
    const adaptedHtmlComment = adaptPage({
      markdown: htmlCommentBody,
      pageId: 'html-comment-check',
      manual: 'guides',
      presentation: { titleSuffix: 'Cloud', slugPrefix: '', displayedSidebar: 'default' },
      metadata: { title: 'HTML Comment Check', description: 'Test', token: 'cloud-html-comment-check' },
      tabsRules: tabsParsed.rules,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      headingAnchor: text => cloudAnchor(headingText(text)),
      context: { file: 'html-comment-check/source.md', page: 'html-comment-check' },
    })
    expect('errors' in adaptedHtmlComment).toBe(false)
    if ('errors' in adaptedHtmlComment) return
    expect(adaptedHtmlComment.components).toEqual([])
    const reconciledHtmlComment = reconcileMissingComponentImports(adaptedHtmlComment)
    expect(reconciledHtmlComment).toBe(adaptedHtmlComment)
    expect(reconciledHtmlComment.components).toEqual([])

    const group = await readCloudGroup({ root: fixturesRoot })
    expect(group.errors).toEqual([])
    const preprocessAdapter = createCloudPreprocessAdapter({
      sharedConfigRoot: group.sharedConfigRoot,
      hasFragmentsDir: group.hasFragmentsDir,
    })
    const adapters = createCloudCompileAdapters(preprocessAdapter)

    const sourceMd = `---
title: "No Spurious Component Imports"
description: "Component tag mentions in code and comments stay unimported."
---

# No Spurious Component Imports

Inline mentions like \`<Admonition type="info">Hi</Admonition>\` and \`<Supademo />\` must not be imported.

\`\`\`mdx
<Admonition type="info">Top-level fenced code</Admonition>
<Tabs><TabItem value="a">A</TabItem></Tabs>
\`\`\`

    <Admonition type="warning">Genuine top-level 4-space indented code block outside JSX</Admonition>

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-12-01**

    </div>

    <div>

        Mention \`<Admonition>\` inline inside grid.

        {/* <DocCardList /> <Admonition type="info">Indented MDX comment</Admonition> */}

        \`\`\`mdx
        <Admonition type="info">Indented fenced code inside Grid</Admonition>
        <Supademo id="demo" />
        \`\`\`

        ~~~mdx
        <DocCardList />
        <Tabs><TabItem value="b">B</TabItem></Tabs>
        ~~~

    </div>

</Grid>
`
    const compiled = await compileCloudPage({
      pageId: 'no-spurious-imports',
      pageYamlText: `schema_version: 1
publish:
  - manual: guides
    path: tutorials/get-started/no-spurious-imports
`,
      sourceMdText: sourceMd,
      variablesJsonText: group.variablesJsonText,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })

    expect('errors' in compiled, 'errors' in compiled ? JSON.stringify(compiled.errors) : '').toBe(false)
    if ('errors' in compiled) return

    const mdx = compiled.outputs[0].mdx
    expect(mdx).toContain("import Grid from '@site/src/components/Grid';")
    expect(mdx).not.toContain("import Admonition from '@theme/Admonition';")
    expect(mdx).not.toContain("import Tabs from '@theme/Tabs';")
    expect(mdx).not.toContain("import TabItem from '@theme/TabItem';")
    expect(mdx).not.toContain("import Supademo from '@site/src/components/Supademo';")
    expect(mdx).not.toContain("import Procedures from '@site/src/components/Procedures';")
    expect(mdx).not.toContain("import DocCardList from '@theme/DocCardList';")
  })

  it('preserves reconciled indented component imports across dual-channel <NextChannel> merge', async () => {
    const group = await readCloudGroup({ root: fixturesRoot })
    expect(group.errors).toEqual([])
    const preprocessAdapter = createCloudPreprocessAdapter({
      sharedConfigRoot: group.sharedConfigRoot,
      hasFragmentsDir: group.hasFragmentsDir,
    })
    const adapters = createCloudCompileAdapters(preprocessAdapter)

    const compiled = await compileCloudPage({
      pageId: 'dual-channel-indented-admonition',
      pageYamlText: `schema_version: 1
publish:
  - manual: guides
    path: tutorials/get-started/dual-channel-indented-admonition
`,
      sourceMdText: `---
title: "Dual Channel Indented Admonition"
description: "Indented Admonition in next channel only."
---

# Dual Channel Indented Admonition

<NextChannel action="exclude">

Legacy release overview without grid or admonition.

</NextChannel>

<NextChannel action="include">

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-12-15**

    </div>

    <div>

        ## Preview Highlights

        <Admonition type="info" title="Notes">

        Next-channel indented note inside Grid.

        </Admonition>

    </div>

</Grid>

</NextChannel>
`,
      variablesJsonText: group.variablesJsonText,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })

    expect('errors' in compiled, 'errors' in compiled ? JSON.stringify(compiled.errors) : '').toBe(false)
    if ('errors' in compiled) return

    const mdx = compiled.outputs[0].mdx
    expect(compiled.hasChannelDiff).toBe(true)
    expect(mdx).toContain("import Admonition from '@theme/Admonition';\nimport Grid from '@site/src/components/Grid';\n")
  })

  it('reconciles 4-space indented <Admonition> wrapped directly inside <NextChannel action="include"> without a column-0 JSX parent and passes equivalence-diff', async () => {
    const group = await readCloudGroup({ root: fixturesRoot })
    expect(group.errors).toEqual([])
    const preprocessAdapter = createCloudPreprocessAdapter({
      sharedConfigRoot: group.sharedConfigRoot,
      hasFragmentsDir: group.hasFragmentsDir,
    })
    const adapters = createCloudCompileAdapters(preprocessAdapter)

    const compiled = await compileCloudPage({
      pageId: 'next-channel-direct-indented-admonition',
      pageYamlText: `schema_version: 1
publish:
  - manual: guides
    path: tutorials/get-started/next-channel-direct-indented-admonition
`,
      sourceMdText: `---
title: "Direct NextChannel Indented Admonition"
description: "Indented Admonition wrapped directly inside NextChannel."
---

# Direct NextChannel Indented Admonition

Overview text.

<NextChannel action="include">

    <Admonition type="info" title="Notes">

    Indented directly inside NextChannel without an outer Grid.

    </Admonition>

</NextChannel>
`,
      variablesJsonText: group.variablesJsonText,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })

    expect('errors' in compiled, 'errors' in compiled ? JSON.stringify(compiled.errors) : '').toBe(false)
    if ('errors' in compiled) return

    const mdx = compiled.outputs[0].mdx
    expect(compiled.hasChannelDiff).toBe(true)
    const mdxLines = mdx.split('\n')
    const fmEnd = mdxLines.indexOf('---', 1)
    expect(mdxLines.slice(fmEnd, fmEnd + 5)).toEqual([
      '---',
      '',
      "import Admonition from '@theme/Admonition';",
      '',
      '# Direct NextChannel Indented Admonition',
    ])

    const devMdx = `---
title: "Direct NextChannel Indented Admonition | Cloud"
slug: /next-channel-direct-indented-admonition
sidebar_label: "Direct NextChannel Indented Admonition"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Indented Admonition wrapped directly inside NextChannel. | Cloud"
type: origin
token: doxcnDirectNextChannel123
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';

# Direct NextChannel Indented Admonition

Overview text.

<NextChannel action="include">

    <Admonition type="info" title="Notes">

    Indented directly inside NextChannel without an outer Grid.

    </Admonition>

</NextChannel>
`
    const eq = compareMigrationEquivalence({
      pageId: 'next-channel-direct-indented-admonition',
      expectedManuals: ['guides'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/get-started/next-channel-direct-indented-admonition',
          devMdx,
          cloudMdx: mdx,
        },
      ],
    })
    expect(eq.ok, JSON.stringify(eq.failures, null, 2)).toBe(true)
  })

  it('does not misparse a leading thematic break --- as front matter in a frontmatter-less AdaptedPage', () => {
    const bodyLines = [
      '---',
      '',
      '<details>',
      '<summary>Note</summary>',
      '',
      '    <Admonition type="info" title="Notes">',
      '    Inside details after a leading thematic break.',
      '    </Admonition>',
      '',
      '</details>',
      '',
      '---',
    ]
    const adaptedWithoutFrontMatter = {
      markdown: bodyLines.join('\n'),
      components: [],
      provenance: {
        inputLines: bodyLines,
        outputLines: bodyLines.map((_, idx) => idx + 1),
      },
    }

    const reconciled = reconcileMissingComponentImports(adaptedWithoutFrontMatter)
    expect(reconciled.components).toEqual(['Admonition'])
    const outLines = reconciled.markdown.split('\n')
    expect(outLines.slice(0, 3)).toEqual([
      "import Admonition from '@theme/Admonition';",
      '',
      '---',
    ])
    expect(outLines.slice(2)).toEqual(bodyLines)
    expect(reconciled.provenance.outputLines).toEqual([
      null,
      null,
      ...bodyLines.map((_, idx) => idx + 1),
    ])
  })
})
