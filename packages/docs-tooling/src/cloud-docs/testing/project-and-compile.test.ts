// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createCloudCompileAdapters } from '../adapters/code-variant-filter.ts'
import { DEFAULT_CLOUD_BETA_VALUES, readCloudGroup } from '../adapters/fs-reader.ts'
import { createCloudPreprocessAdapter } from '../adapters/md2md.ts'
import { buildZdocSiteIndex } from '../adapters/zdoc-site-index.ts'
import { compileCloudPage } from '../core/compile.ts'
import { projectCurrentNext } from '../core/project-channel.ts'
import { validateCloudPageReceipt } from '../core/receipt.ts'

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
})
