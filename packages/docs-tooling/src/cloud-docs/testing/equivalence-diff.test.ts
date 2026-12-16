// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createCloudCompileAdapters } from '../adapters/code-variant-filter.ts'
import { DEFAULT_CLOUD_BETA_VALUES } from '../adapters/fs-reader.ts'
import { compileCloudPage } from '../core/compile.ts'
import { compareMigrationEquivalence } from '../core/equivalence-diff.ts'
import { buildFeishuLinkIndex } from '../core/feishu-link-rewriter.ts'
import { importSingleFeishuPage } from '../core/import-feishu.ts'
import type { CloudPreprocessAdapter } from '../core/types.ts'

const passthroughPreprocess: CloudPreprocessAdapter = {
  preprocess: ({ content }) => ({
    ok: true,
    content,
    errors: [],
    dependencies: { fragments: [], variables: [] },
    engine: { name: 'test', version: '1.0.0' },
  }),
}

describe('equivalence-diff', () => {
  const adapters = createCloudCompileAdapters(passthroughPreprocess)

  const devNextChannelMdx = `---
title: "Channel Transition Guide | Cloud"
slug: /channel-transition-guide
sidebar_label: "Channel Transition Guide"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Explains how NextChannel duplicate headings compile cleanly. | Cloud"
type: origin
token: doxcnChannelToken123
sidebar_position: 3
displayed_sidebar: default

---

# Channel Transition Guide

Explains how NextChannel duplicate headings compile cleanly.

<NextChannel action="exclude">

## Prerequisites\\{#prerequisites}

Legacy prerequisites text.

## Setup\\{#setup}

Legacy setup text.

</NextChannel>

<NextChannel action="include">

## Setup\\{#setup}

Updated setup text before prerequisites.

## Prerequisites\\{#prerequisites}

Updated prerequisites text.

</NextChannel>

![Diagram](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef.png)
`

  it('verifies <NextChannel> duplicate headings page with 0 unexpected drift and transparent normalization disclosure', async () => {
    const imported = importSingleFeishuPage({
      pageId: 'channel-transition-guide',
      docToken: 'doxcnChannelToken123',
      migratedFromDevSha: 'b'.repeat(40),
      manuals: [
        {
          manual: 'guides',
          path: 'tutorials/get-started/channel-transition-guide',
          rawMdx: devNextChannelMdx,
        },
      ],
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
    })

    expect('errors' in imported).toBe(false)
    if ('errors' in imported) return

    expect(imported.sourceMdText).toContain('<NextChannel action="exclude">')
    expect(imported.sourceMdText).toContain('<NextChannel action="include">')

    const compiled = await compileCloudPage({
      pageId: 'channel-transition-guide',
      pageYamlText: imported.pageYamlText,
      sourceMdText: imported.sourceMdText,
      variablesJsonText: '{}',
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })
    expect('errors' in compiled).toBe(false)
    if ('errors' in compiled) return

    const report = compareMigrationEquivalence({
      pageId: 'channel-transition-guide',
      expectedManuals: ['guides'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/get-started/channel-transition-guide',
          devMdx: devNextChannelMdx,
          cloudMdx: compiled.outputs[0].mdx,
        },
      ],
    })

    expect(report.ok, JSON.stringify(report.failures, null, 2)).toBe(true)
    expect(report.disclosedNormalizations.some(r => r.id === 'channel-heading-aliasing')).toBe(true)
  })

  it('detects tampered prose, dropped anchors, missing BYOC coverage, corrupted table columns, code indentation drift, image drift, and double suffixes', async () => {
    const cleanDev = `---
title: "Platform Privileges | Cloud"
slug: /platform-privileges
sidebar_label: "Platform Privileges"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Lists platform privileges. | Cloud"
type: origin
token: doxcnPriv123
sidebar_position: 1
displayed_sidebar: default

---

# Platform Privileges

Lists platform privileges.

## Role Matrix\\{#role-matrix}

| Role | Create | Read |
| --- | --- | --- |
| Admin | Yes | Yes |

\`\`\`python
def connect():
    return True
\`\`\`

![Roles](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.png)
`

    const cleanCloud = `---
title: "Platform Privileges | Cloud"
slug: /platform-privileges
sidebar_label: "Platform Privileges"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Lists platform privileges. | Cloud"
type: origin
token: cloud-platform-privileges
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/platform-privileges/source.md"
displayed_sidebar: default

---

# Platform Privileges

Lists platform privileges.

## Role Matrix\\{#role-matrix}

| Role | Create | Read |
| --- | --- | --- |
| Admin | Yes | Yes |

\`\`\`python
def connect():
    return True
\`\`\`

![Roles](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.png)
`

    // Baseline passes
    const okReport = compareMigrationEquivalence({
      pageId: 'platform-privileges',
      expectedManuals: ['guides'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/management/platform-privileges',
          devMdx: cleanDev,
          cloudMdx: cleanCloud,
        },
      ],
    })
    expect(okReport.ok).toBe(true)

    // 1. Tampered prose line -> fails with unified diff
    const tamperedProse = compareMigrationEquivalence({
      pageId: 'platform-privileges',
      expectedManuals: ['guides'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/management/platform-privileges',
          devMdx: cleanDev,
          cloudMdx: cleanCloud.replace('Lists platform privileges.\n\n##', 'Altered prose line.\n\n##'),
        },
      ],
    })
    expect(tamperedProse.ok).toBe(false)
    expect(tamperedProse.failures.some(f => f.axis === 'body-prose' && f.unifiedDiff?.includes('-Lists platform privileges.'))).toBe(true)

    // 2. Dropped/altered heading anchor -> fails headings-and-anchors
    const droppedAnchor = compareMigrationEquivalence({
      pageId: 'platform-privileges',
      expectedManuals: ['guides'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/management/platform-privileges',
          devMdx: cleanDev,
          cloudMdx: cleanCloud.replace('## Role Matrix\\{#role-matrix}', '## Role Matrix\\{#role-matrix-1}'),
        },
      ],
    })
    expect(droppedAnchor.ok).toBe(false)
    expect(droppedAnchor.failures.some(f => f.axis === 'headings-and-anchors')).toBe(true)

    // 3. Missing BYOC coverage -> fails manual-coverage
    const missingByoc = compareMigrationEquivalence({
      pageId: 'platform-privileges',
      expectedManuals: ['guides', 'guides-byoc'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/management/platform-privileges',
          devMdx: cleanDev,
          cloudMdx: cleanCloud,
        },
      ],
    })
    expect(missingByoc.ok).toBe(false)
    expect(missingByoc.failures.some(f => f.axis === 'manual-coverage' && f.manual === 'guides-byoc')).toBe(true)

    // 4. Corrupted table column count -> fails table-structure (not masked!)
    const badTable = compareMigrationEquivalence({
      pageId: 'platform-privileges',
      expectedManuals: ['guides'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/management/platform-privileges',
          devMdx: cleanDev,
          cloudMdx: cleanCloud.replace('| Admin | Yes | Yes |', '| Admin | Yes |'),
        },
      ],
    })
    expect(badTable.ok).toBe(false)
    expect(badTable.failures.some(f => f.axis === 'table-structure')).toBe(true)

    // 5. Corrupted code indentation -> fails code-blocks (not masked!)
    const badCodeIndent = compareMigrationEquivalence({
      pageId: 'platform-privileges',
      expectedManuals: ['guides'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/management/platform-privileges',
          devMdx: cleanDev,
          cloudMdx: cleanCloud.replace('    return True', '  return True'),
        },
      ],
    })
    expect(badCodeIndent.ok).toBe(false)
    expect(badCodeIndent.failures.some(f => f.axis === 'code-blocks')).toBe(true)

    // 6. Missing image URL -> fails image-urls
    const badImages = compareMigrationEquivalence({
      pageId: 'platform-privileges',
      expectedManuals: ['guides'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/management/platform-privileges',
          devMdx: cleanDev,
          cloudMdx: cleanCloud.replace(
            'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
            'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
          ),
        },
      ],
    })
    expect(badImages.ok).toBe(false)
    expect(badImages.failures.some(f => f.axis === 'image-urls')).toBe(true)

    // 7. Double site suffix -> fails front-matter
    const doubleSuffix = compareMigrationEquivalence({
      pageId: 'platform-privileges',
      expectedManuals: ['guides'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/management/platform-privileges',
          devMdx: cleanDev,
          cloudMdx: cleanCloud.replace('title: "Platform Privileges | Cloud"', 'title: "Platform Privileges | Cloud | Cloud"'),
        },
      ],
    })
    expect(doubleSuffix.ok).toBe(false)
    expect(doubleSuffix.failures.some(f => f.axis === 'front-matter')).toBe(true)
  })

  it('rewrites dual-manual dev Feishu links using full page manuals when linking to a guides-byoc-only target', async () => {
    const linkIndex = buildFeishuLinkIndex({
      snapshot: {
        schema_version: 3,
        manual: 'guides',
        records: [
          {
            record_id: 'recSource',
            slug: 'shared-guide',
            title: 'Shared Guide',
            doc_token: 'SharedDocToken1234567890',
            publish_targets: ['Zilliz.SaaS', 'Zilliz.PaaS'],
          },
          {
            record_id: 'recByocTarget',
            slug: 'byoc-only-target',
            title: 'BYOC Only Target',
            doc_token: 'ByocTargetToken1234567890',
            publish_targets: ['Zilliz.PaaS'],
          },
        ],
      },
      activePages: [],
    })

    const makeDevMdx = (suffix: 'Cloud' | 'BYOC') => `---
title: "Shared Guide | ${suffix}"
slug: /shared-guide
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
description: "Shared guide description. | ${suffix}"
type: origin
token: SharedDocToken1234567890
displayed_sidebar: default
---

# Shared Guide

Shared guide description.

See [BYOC Target](https://zilliverse.feishu.cn/wiki/ByocTargetToken1234567890).
`

    const imported = importSingleFeishuPage({
      pageId: 'shared-guide',
      docToken: 'SharedDocToken1234567890',
      migratedFromDevSha: 'deadbeef02',
      manuals: [
        {
          manual: 'guides',
          path: 'tutorials/shared-guide',
          rawMdx: makeDevMdx('Cloud'),
        },
        {
          manual: 'guides-byoc',
          path: 'tutorials/shared-guide',
          rawMdx: makeDevMdx('BYOC'),
        },
      ],
      variables: {},
      linkIndex,
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
    })
    expect('errors' in imported).toBe(false)
    if ('errors' in imported) return

    const compiled = await compileCloudPage({
      pageId: 'shared-guide',
      pageYamlText: imported.pageYamlText,
      sourceMdText: imported.sourceMdText,
      variablesJsonText: '{}',
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })
    expect('errors' in compiled).toBe(false)
    if ('errors' in compiled) return
    expect(compiled.outputs).toHaveLength(2)

    const diffReport = compareMigrationEquivalence({
      pageId: 'shared-guide',
      expectedManuals: ['guides', 'guides-byoc'],
      feishuLinkIndex: linkIndex,
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/shared-guide',
          devMdx: makeDevMdx('Cloud'),
          cloudMdx: compiled.outputs.find(o => o.manual === 'guides')!.mdx,
        },
        {
          manual: 'guides-byoc',
          publishPath: 'tutorials/shared-guide',
          devMdx: makeDevMdx('BYOC'),
          cloudMdx: compiled.outputs.find(o => o.manual === 'guides-byoc')!.mdx,
        },
      ],
    })

    expect(diffReport.ok, JSON.stringify(diffReport.failures, null, 2)).toBe(true)
    expect(diffReport.failures).toEqual([])
  })

  it('verifies release-notes displayed_sidebar and 8-space indented <Grid><div> headings (including duplicate Enhancements and indented fences) and catches displayed_sidebar drift', async () => {
    const devReleaseNoteMdx = `---
title: "June 2026 Release Notes | Cloud"
slug: /release-notes-2606
sidebar_label: "Jun, 2026"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "June 2026 highlights. | Cloud"
type: origin
token: ReleaseNotesToken2606
sidebar_position: 8
displayed_sidebar: releasesSidebar

---

import Grid from '@site/src/components/Grid';

# June 2026 Release Notes

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-06-24**

    </div>

    <div>

        ## Enhancements\\{#enhancements}

        First enhancements block.

        ## Custom Feature\\{#custom-feature-id}

        Custom anchor block.

        \`\`\`markdown
        ## Ignored Inside Indented Fence\\{#ignored-fence-id}
        \`\`\`

        ~~~markdown
        ## Ignored Inside Tilde Fence\\{#ignored-tilde-id}
        ~~~

    </div>

</Grid>

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-06-17**

    </div>

    <div>

        ## Enhancements\\{#enhancements}

        Second enhancements block.

    </div>

</Grid>
`

    const imported = importSingleFeishuPage({
      pageId: 'release-notes-2606',
      docToken: 'ReleaseNotesToken2606',
      migratedFromDevSha: 'e'.repeat(40),
      manuals: [
        {
          manual: 'guides',
          path: 'tutorials/get-started/release-notes/release-notes-2606',
          rawMdx: devReleaseNoteMdx,
        },
      ],
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
    })
    expect('errors' in imported).toBe(false)
    if ('errors' in imported) return

    const compiled = await compileCloudPage({
      pageId: 'release-notes-2606',
      pageYamlText: imported.pageYamlText,
      sourceMdText: imported.sourceMdText,
      variablesJsonText: '{}',
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })
    expect('errors' in compiled).toBe(false)
    if ('errors' in compiled) return

    const compiledMdx = compiled.outputs[0].mdx
    expect(compiledMdx).toContain('displayed_sidebar: releasesSidebar')

    // Positive match: both displayed_sidebar and all 8-space indented headings/anchors pass
    const okReport = compareMigrationEquivalence({
      pageId: 'release-notes-2606',
      expectedManuals: ['guides'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/get-started/release-notes/release-notes-2606',
          devMdx: devReleaseNoteMdx,
          cloudMdx: compiledMdx,
        },
      ],
    })
    expect(okReport.ok, JSON.stringify(okReport.failures, null, 2)).toBe(true)
    expect(okReport.manuals[0].channelSummaries[0].devHeadingCount).toBe(4)
    expect(okReport.manuals[0].channelSummaries[0].cloudHeadingCount).toBe(4)

    // Negative check: displayed_sidebar drift (releasesSidebar vs default) MUST fail front-matter axis
    const sidebarDrift = compareMigrationEquivalence({
      pageId: 'release-notes-2606',
      expectedManuals: ['guides'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/get-started/release-notes/release-notes-2606',
          devMdx: devReleaseNoteMdx,
          cloudMdx: compiledMdx.replace('displayed_sidebar: releasesSidebar', 'displayed_sidebar: default'),
        },
      ],
    })
    expect(sidebarDrift.ok).toBe(false)
    expect(
      sidebarDrift.failures.some(
        f => f.axis === 'front-matter' && f.message.includes('displayed_sidebar mismatch'),
      ),
    ).toBe(true)

    // Negative check: omitted displayed_sidebar on dev matches explicit default on cloud
    const omittedDefaultDev = devReleaseNoteMdx.replace('displayed_sidebar: releasesSidebar\n', '')
    const defaultCloud = compiledMdx.replace('displayed_sidebar: releasesSidebar', 'displayed_sidebar: default')
    const defaultParity = compareMigrationEquivalence({
      pageId: 'release-notes-2606',
      expectedManuals: ['guides'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/get-started/release-notes/release-notes-2606',
          devMdx: omittedDefaultDev,
          cloudMdx: defaultCloud,
        },
      ],
    })
    expect(defaultParity.ok, JSON.stringify(defaultParity.failures, null, 2)).toBe(true)

    // Negative check: tampered 8-space indented heading anchor MUST fail headings-and-anchors axis
    const indentedAnchorDrift = compareMigrationEquivalence({
      pageId: 'release-notes-2606',
      expectedManuals: ['guides'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/get-started/release-notes/release-notes-2606',
          devMdx: devReleaseNoteMdx,
          cloudMdx: compiledMdx.replace('custom-feature-id', 'wrong-feature-id'),
        },
      ],
    })
    expect(indentedAnchorDrift.ok).toBe(false)
    expect(indentedAnchorDrift.failures.some(f => f.axis === 'headings-and-anchors')).toBe(true)
  })

  it('flags missing required JSX component imports (including indented <Admonition> inside <Grid><div>) on component-imports axis', async () => {
    const devWithIndentedAdmonition = `---
title: "May 2026 Release Notes | Cloud"
slug: /release-notes-2605
sidebar_label: "May, 2026"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "May 2026 highlights. | Cloud"
type: origin
token: ReleaseNotesToken2605
sidebar_position: 9
displayed_sidebar: releasesSidebar

---

import Admonition from '@theme/Admonition';
import Grid from '@site/src/components/Grid';

# May 2026 Release Notes

<Grid columnSize="2" widthRatios="14,85">

    <div>

        **2026-05-09**

    </div>

    <div>

        ## Milvus 3.0 Public Preview\\{#milvus-3-0-public-preview}

        <Admonition type="info" title="Notes">

        Milvus 3.0 capabilities are supported on Lake-Search only.

        </Admonition>

    </div>

</Grid>
`
    const imported = importSingleFeishuPage({
      pageId: 'release-notes-2605',
      docToken: 'ReleaseNotesToken2605',
      migratedFromDevSha: 'f'.repeat(40),
      manuals: [
        {
          manual: 'guides',
          path: 'tutorials/get-started/release-notes/release-notes-2605',
          rawMdx: devWithIndentedAdmonition,
        },
      ],
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
    })
    expect('errors' in imported).toBe(false)
    if ('errors' in imported) return

    const compiled = await compileCloudPage({
      pageId: 'release-notes-2605',
      pageYamlText: imported.pageYamlText,
      sourceMdText: imported.sourceMdText,
      variablesJsonText: '{}',
      betaValues: DEFAULT_CLOUD_BETA_VALUES,
      adapters,
    })
    expect('errors' in compiled).toBe(false)
    if ('errors' in compiled) return

    const compiledMdx = compiled.outputs[0].mdx
    expect(compiledMdx).toContain("import Admonition from '@theme/Admonition';")
    expect(compiledMdx).toContain("import Grid from '@site/src/components/Grid';")

    const okReport = compareMigrationEquivalence({
      pageId: 'release-notes-2605',
      expectedManuals: ['guides'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/get-started/release-notes/release-notes-2605',
          devMdx: devWithIndentedAdmonition,
          cloudMdx: compiledMdx,
        },
      ],
    })
    expect(okReport.ok, JSON.stringify(okReport.failures, null, 2)).toBe(true)

    const missingImportReport = compareMigrationEquivalence({
      pageId: 'release-notes-2605',
      expectedManuals: ['guides'],
      manuals: [
        {
          manual: 'guides',
          publishPath: 'tutorials/get-started/release-notes/release-notes-2605',
          devMdx: devWithIndentedAdmonition,
          cloudMdx: compiledMdx.replace("import Admonition from '@theme/Admonition';\n", ''),
        },
      ],
    })
    expect(missingImportReport.ok).toBe(false)
    expect(
      missingImportReport.failures.some(
        f => f.axis === 'component-imports' && f.message.includes('Admonition (@theme/Admonition)'),
      ),
    ).toBe(true)
  })

  it('ignores fake imports in nested fences, comments, and indented code blocks; rejects named/mismatched-quote imports; accepts valid ESM import variants', () => {
    const makeMdx = (importBlock: string, bodySnippet: string, token = 'cloud-import-hardening') => `---
title: "Import Hardening | Cloud"
slug: /import-hardening
sidebar_label: "Import Hardening"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Tests ESM import parsing hardening. | Cloud"
type: origin
token: ${token}
${token.startsWith('cloud-') ? 'custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/import-hardening/source.md"\n' : ''}displayed_sidebar: default

---
${importBlock ? `\n${importBlock}\n` : ''}
# Import Hardening

<Admonition type="info" title="Notes">

Real admonition requiring a valid default import.

</Admonition>

${bodySnippet}
`

    // 1. Fake `import Admonition` inside nested 4-backtick fence, tilde fence, HTML comment,
    // MDX comment, or 4-space indented code block MUST STILL fail component-imports AND MUST NOT
    // strip or corrupt bodyWithoutImports (only component-imports fails, never body-prose/code-blocks).
    const fakeImportSnippets = [
      {
        name: 'nested 4-backtick code fence',
        snippet: '````markdown\n```mdx\nimport Admonition from \'@theme/Admonition\';\n```\n````',
      },
      {
        name: 'tilde code fence',
        snippet: "~~~mdx\nimport Admonition from '@theme/Admonition';\n~~~",
      },
      {
        name: 'HTML comment',
        snippet: "<!-- import Admonition from '@theme/Admonition'; -->",
      },
      {
        name: 'MDX comment',
        snippet: "{/* import Admonition from '@theme/Admonition'; */}",
      },
      {
        name: '4-space indented code block',
        snippet: "Indented code example:\n\n    import Admonition from '@theme/Admonition';",
      },
    ]

    for (const { name, snippet } of fakeImportSnippets) {
      const devMdx = makeMdx("import Admonition from '@theme/Admonition';", snippet, 'doxcnImportHardening1')
      const cloudMissingRealImport = makeMdx('', snippet, 'cloud-import-hardening')
      const report = compareMigrationEquivalence({
        pageId: 'import-hardening',
        expectedManuals: ['guides'],
        manuals: [
          {
            manual: 'guides',
            publishPath: 'tutorials/get-started/import-hardening',
            devMdx,
            cloudMdx: cloudMissingRealImport,
          },
        ],
      })
      expect(report.ok, `${name} should fail component-imports`).toBe(false)
      expect(
        report.failures.map(f => f.axis),
        `${name} must fail ONLY on component-imports without corrupting body/code blocks`,
      ).toEqual(['component-imports'])
    }

    // 2. Wrong binding (named import, type-only import) or mismatched quotes MUST fail component-imports.
    const invalidImports = [
      { name: 'named import', line: "import { Admonition } from '@theme/Admonition';" },
      { name: 'type-only import', line: "import type Admonition from '@theme/Admonition';" },
      { name: 'mismatched quotes', line: `import Admonition from '@theme/Admonition";` },
    ]
    const baseDevMdx = makeMdx("import Admonition from '@theme/Admonition';", 'Trailing paragraph.', 'doxcnImportHardening2')
    for (const { name, line } of invalidImports) {
      const report = compareMigrationEquivalence({
        pageId: 'import-hardening',
        expectedManuals: ['guides'],
        manuals: [
          {
            manual: 'guides',
            publishPath: 'tutorials/get-started/import-hardening',
            devMdx: baseDevMdx,
            cloudMdx: makeMdx(line, 'Trailing paragraph.', 'cloud-import-hardening'),
          },
        ],
      })
      expect(report.ok, `${name} must fail`).toBe(false)
      expect(
        report.failures.some(f => f.axis === 'component-imports'),
        `${name} must trigger component-imports failure`,
      ).toBe(true)
    }

    // 3. Valid double-quoted, no-semicolon, trailing-comment, and multi-line ESM imports MUST pass.
    const validImportVariants = [
      { name: 'double-quoted no semicolon', line: 'import Admonition from "@theme/Admonition"' },
      { name: 'trailing line comment without semicolon', line: "import Admonition from '@theme/Admonition' // theme import" },
      { name: 'semicolon + trailing block comment', line: "import Admonition from '@theme/Admonition'; /* theme import */" },
      { name: 'multi-line import', line: "import Admonition\n  from '@theme/Admonition'" },
    ]
    for (const { name, line } of validImportVariants) {
      const report = compareMigrationEquivalence({
        pageId: 'import-hardening',
        expectedManuals: ['guides'],
        manuals: [
          {
            manual: 'guides',
            publishPath: 'tutorials/get-started/import-hardening',
            devMdx: baseDevMdx,
            cloudMdx: makeMdx(line, 'Trailing paragraph.', 'cloud-import-hardening'),
          },
        ],
      })
      expect(report.ok, `${name} failed: ${JSON.stringify(report.failures, null, 2)}`).toBe(true)
    }
  })
})
