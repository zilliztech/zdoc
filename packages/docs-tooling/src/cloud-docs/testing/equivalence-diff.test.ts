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
})
