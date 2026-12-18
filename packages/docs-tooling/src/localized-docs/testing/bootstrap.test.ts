// @vitest-environment node
import { spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 })
import { loadLocalizedContractSupport } from '../adapters/contract.ts'
import { FakeDraftLlmProvider } from '../adapters/llm.ts'
import { parseBootstrapArgs, runBootstrap } from '../commands/bootstrap.ts'
import { runCheck } from '../commands/check.ts'
import {
  bootstrapPageCore,
  renderPageYaml,
  scanResidualFeishuAssetsAndLinks,
  stripLegacyZhShell,
} from '../core/bootstrap.ts'
import { parseBaselineJson, validateBaselineConsistency } from '../core/baseline.ts'
import { parseLocalizedPageConfig } from '../core/config.ts'
import { executeDraftEngine, type DraftLlmProvider, type VerifiedEnSnapshot } from '../core/draft.ts'
import { REVIEW_TODOS_END_MARKER, REVIEW_TODOS_START_MARKER } from '../core/pr-body.ts'
import { evaluateReviewTodos } from '../core/review-gate.ts'
import { computeChannelDigests } from '../core/sections.ts'
import { stripEnShell } from '../core/strip-en.ts'
import { sha256Hex, type BaselineJson } from '../core/types.ts'
import { VALID_GROUP_VARIABLES_JSON } from './fixtures/en-samples.ts'

const repositoryRoot = path.resolve(import.meta.dirname, '../../../../..')
const cliLauncher = path.join(repositoryRoot, 'scripts/docs-tooling.js')

function tempDir(prefix = 'localized-docs-bootstrap-'): string {
  return realpathSync(mkdtempSync(path.join(tmpdir(), prefix)))
}

function runDocsToolingCli(args: string[]) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !/^(NODE_PATH$|NODE_OPTIONS$|npm_|pnpm_|GIT_|LD_|DYLD_|JITI_)/i.test(key),
    ),
  )
  return spawnSync(process.execPath, [cliLauncher, 'localized-docs', ...args], {
    cwd: repositoryRoot,
    encoding: 'utf8',
    env,
    timeout: 30_000,
  })
}

function makeEnSnapshot(pageId: string, rawMdx: string, devCommit = 'a'.repeat(40)): VerifiedEnSnapshot {
  const stripped = stripEnShell(rawMdx)
  if ('errors' in stripped) {
    throw new Error(`Failed to strip EN fixture: ${stripped.errors.map(e => e.message).join('; ')}`)
  }
  return {
    rawMdx,
    stripped,
    provenance: {
      manual: 'guides',
      sharedPage: pageId,
      devCommit,
      enPath: `content/en/guides/${pageId}.md`,
      manifestPath: `generated/en/manifests/shared-pages/guides/${pageId}.json`,
      fileSha256: sha256Hex(rawMdx),
      channels: computeChannelDigests(stripped.body),
      receiptChannel: null,
      provenanceMode: 'shared-receipt',
      verified: true,
      verificationErrors: [],
    },
  }
}

function makeSharedReceipt(pageId: string, enPath: string, enText: string, commit: string) {
  return {
    schema_version: 1,
    page: pageId,
    token: `shared-${pageId}`,
    inputs: {
      milvus_docs: { repository: 'milvus-io/milvus-docs', current: commit, next: commit, files: [] },
      zdoc: { repository: 'zilliztech/zdoc', commit, files: [] },
      dev: { commit, files: [] },
      fetch: {
        navigation: sha256Hex('nav'),
        image_base_url: 'https://images.example.com',
      },
      tools: { zdoc: commit, md2md: '1.3.0' },
      images: [],
    },
    outputs: [{ manual: 'guides', path: enPath, sha256: sha256Hex(enText) }],
    channel: null,
    notes: [],
  }
}

const SAMPLE_EN_MDX = `---
title: "Delete Entities | Cloud"
slug: /delete-entities
sidebar_label: "Delete"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Delete entities by filtering conditions or primary keys. | Cloud"
type: origin
token: RhKcwNACpi3WihkTzo8cr4BCnee
sidebar_position: 4
displayed_sidebar: default
custom_edit_url: null
---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Delete Entities

You can delete entities by filtering conditions or primary keys.

## Prerequisites\\{#prerequisites}

Make sure you have connected to your cluster.

## Delete Entities by Filtering Conditions\\{#delete-entities-by-filtering-conditions}

Click <UI>Delete</UI> in the console to remove entities.

<NextChannel action="include">

Verify the filter expression before submitting the delete request.

</NextChannel>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Curl","value":"curl"}]}>
<TabItem value='python'>

\`\`\`python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="https://in01-demo.api.gcp-us-west1.zillizcloud.com",
    token="YOUR_CLUSTER_TOKEN"
)
client.delete(collection_name="quick_setup", filter="id > 0")
\`\`\`

</TabItem>
<TabItem value='java'>

\`\`\`java
import io.milvus.v2.client.MilvusClientV2;

client.delete(DeleteReq.builder()
    .collectionName("quick_setup")
    .filter("id > 0")
    .build());
\`\`\`

</TabItem>
<TabItem value='curl'>

\`\`\`bash
curl --request POST "https://cloud.zilliz.com/v2/vectordb/entities/delete"
\`\`\`

</TabItem>
</Tabs>
`

const REALISTIC_DEV_ZH_MDX = `---
title: "删除 Entity | Cloud"
slug: /delete-entities
sidebar_label: "删除"
beta: FALSE
added_since: 2.4.x
last_modified: 2.5.x
deprecate_since: FALSE
notebook: FALSE
description: "您可以按过滤条件或主键删除不再需要的 Entity。 | Cloud"
type: origin
token: FgDZw6JJuiICETkqrqHckN4pneb
sidebar_position: 4
displayed_sidebar: default
custom_edit_url: null
channel: next
sidebar_custom_props:
  channel: next
owner: "@legacy-person"
feishu_record_id: "recLegacy12345"
---

import Admonition from '@theme/Admonition';


import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Procedures from '@site/src/components/Procedures';

# 删除 Entity

您可以按过滤条件或主键删除不再需要的 Entity。

## 前提条件\\{#prerequisites}

请确保已连接到您的集群。

## 按过滤条件删除 Entity\\{#delete-entities-by-filtering-conditions}

在控制台中点击 <UI>删除</UI> 以删除 Entity。

<NextChannel action="include">

提交删除请求前请核对过滤表达式。

</NextChannel>

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"Curl","value":"curl"}]}>
<TabItem value='python'>

\`\`\`python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="https://in01-demo.ali-cn-hangzhou.vectordb.zilliz.com.cn",
    token="YOUR_CLUSTER_TOKEN"
)
client.delete(collection_name="quick_setup", filter="id > 0")
\`\`\`

</TabItem>
<TabItem value='java'>

\`\`\`java
import io.milvus.v2.client.MilvusClientV2;

// 中国站专属自定义 endpoint 与额外租户参数
client.delete(DeleteReq.builder()
    .collectionName("cn_custom_collection")
    .region("ali-cn-hangzhou")
    .filter("id > 0")
    .build());
\`\`\`

</TabItem>
<TabItem value='curl'>

\`\`\`bash
curl --request POST "https://cloud.zilliz.com/v2/vectordb/entities/delete"
\`\`\`

</TabItem>
</Tabs>
`

describe('localized-docs core/bootstrap', () => {
  it('strips published dev ZH MDX shell while preserving title, description, JSX, <NextChannel>, <UI>, and code imports', () => {
    const stripped = stripLegacyZhShell(REALISTIC_DEV_ZH_MDX)
    expect('errors' in stripped).toBe(false)
    if ('errors' in stripped) return

    expect(stripped.title).toBe('删除 Entity')
    expect(stripped.description).toBe('您可以按过滤条件或主键删除不再需要的 Entity。')
    expect(stripped.strippedFrontMatterKeys).toEqual(
      expect.arrayContaining([
        'slug',
        'sidebar_label',
        'sidebar_position',
        'token',
        'custom_edit_url',
        'type',
        'displayed_sidebar',
        'beta',
        'added_since',
        'last_modified',
        'deprecate_since',
        'notebook',
        'channel',
        'sidebar_custom_props',
        'owner',
        'feishu_record_id',
      ]),
    )
    expect(stripped.strippedImports).toHaveLength(4)

    expect(stripped.sourceMd).toContain('title: "删除 Entity"')
    expect(stripped.sourceMd).toContain('description: "您可以按过滤条件或主键删除不再需要的 Entity。"')
    expect(stripped.sourceMd).not.toContain('slug:')
    expect(stripped.sourceMd).not.toContain('sidebar_label:')
    expect(stripped.sourceMd).not.toContain('owner:')
    expect(stripped.sourceMd).not.toContain('feishu_record_id:')
    expect(stripped.sourceMd).not.toContain("import Admonition from '@theme/Admonition'")
    expect(stripped.sourceMd).not.toContain("import Procedures from '@site/src/components/Procedures'")

    // Preserves <NextChannel>, <UI>, and imports inside fenced code blocks
    expect(stripped.sourceMd).toContain('<NextChannel action="include">')
    expect(stripped.sourceMd).toContain('<UI>删除</UI>')
    expect(stripped.sourceMd).toContain('import io.milvus.v2.client.MilvusClientV2;')
  })

  it('detects customized_for_zh vs Tier-2 domain mapping vs exact match, and protects customized code in subsequent incremental draft', async () => {
    const enSnapshot = makeEnSnapshot('delete-entities', SAMPLE_EN_MDX)
    const throwingLlm: DraftLlmProvider = {
      name: 'should-not-be-called',
      async draft() {
        throw new Error('Default bootstrap without --align-gap must NEVER call LLM')
      },
    }

    const res = await bootstrapPageCore({
      pageId: 'delete-entities',
      enSnapshot,
      zhLegacyRaw: REALISTIC_DEV_ZH_MDX,
      llmProvider: throwingLlm,
      nowIso: '2026-11-27T08:00:00Z',
    })
    expect('errors' in res).toBe(false)
    if ('errors' in res) return

    const { output } = res
    // Never emits owner or feishu_record_id in page.yaml
    expect(output.pageYamlText).not.toContain('owner')
    expect(output.pageYamlText).not.toContain('feishu_record_id')
    expect('errors' in parseLocalizedPageConfig('delete-entities', output.pageYamlText)).toBe(false)

    // Code block classification:
    // 0: python (zillizcloud.com -> zillizcloud.com.cn) => Tier-2 mapped => customized_for_zh: false
    // 1: java (China custom collection & region) => customized => customized_for_zh: true
    // 2: curl (exact match with EN) => exact => customized_for_zh: false
    expect(output.codeBlockAnalyses).toHaveLength(3)
    expect(output.codeBlockAnalyses[0]).toMatchObject({
      lang: 'python',
      matchKind: 'tier2-mapped',
      customizedForZh: false,
      appliedRuleIds: ['zh-cn-endpoint-hosts', 'zh-cn-endpoint-region'],
    })
    expect(output.codeBlockAnalyses[1]).toMatchObject({
      lang: 'java',
      matchKind: 'customized',
      customizedForZh: true,
    })
    expect(output.codeBlockAnalyses[2]).toMatchObject({
      lang: 'bash',
      matchKind: 'exact',
      customizedForZh: false,
    })
    expect(output.customizedCodeBlockCount).toBe(1)

    const filterSection = output.baseline.sections.find(
      s => s.anchor === 'delete-entities-by-filtering-conditions',
    )
    expect(filterSection).toBeDefined()
    expect(filterSection!.code_blocks.map(b => b.customized_for_zh)).toEqual([false, true, false])

    // Verify subsequent incremental ZH-WP2 draft does NOT clobber the customized Java code block!
    const updatedEnMdx = SAMPLE_EN_MDX.replace(
      '.filter("id > 0")',
      '.filter("id > 100")',
    )
    const updatedEnSnapshot = makeEnSnapshot('delete-entities', updatedEnMdx, 'b'.repeat(40))
    const draftRes = await executeDraftEngine({
      pageId: 'delete-entities',
      pageConfig: output.pageConfig,
      curZh: {
        hasSourceMd: true,
        sourceMdText: output.sourceMd,
        hasBaselineJson: true,
        baselineJsonText: output.baselineJsonText,
        baseline: output.baseline,
        lifecycleState: 'ready',
      },
      newEn: updatedEnSnapshot,
      baseEn: enSnapshot,
      llmProvider: new FakeDraftLlmProvider(),
      contractSupport: loadLocalizedContractSupport({ repositoryRoot }),
      nowIso: '2026-11-27T09:00:00Z',
    })
    expect(draftRes.status).toBe('drafted')
    if (draftRes.status !== 'drafted') return

    // Customized Java block preserved verbatim and flagged as tier3-conflict!
    expect(draftRes.candidateSourceMd).toContain('cn_custom_collection')
    expect(draftRes.candidateSourceMd).toContain('.region("ali-cn-hangzhou")')
    expect(draftRes.candidateSourceMd).not.toContain('.filter("id > 100")')
    expect(draftRes.codeSyncResults.some(r => r.lang === 'java' && r.action === 'tier3-conflict')).toBe(true)
    expect(draftRes.todos.some(t => t.kind === 'code-conflict')).toBe(true)
  })

  it('reports legacy ZH anchor mismatches without silently rewriting legacy anchors', async () => {
    const enMdx = `---
title: "Recycle Bin | Cloud"
slug: /use-recycle-bin
---

# Recycle Bin

Overview text.

## Prerequisites\\{#prerequisites}

Add a payment method first.

## Restore Cluster\\{#restore-cluster}

Follow the steps.
`
    const legacyZhMdx = `---
title: "回收站 | Cloud"
slug: /use-recycle-bin
token: FgDZw6JJuiICETkqrqHckN4pneb
---

# 回收站

概览说明。

## 前提条件\\{#qian-ti-tiao-jian}

请先添加支付方式。

## 恢复集群

按步骤操作。
`
    const res = await bootstrapPageCore({
      pageId: 'use-recycle-bin',
      enSnapshot: makeEnSnapshot('use-recycle-bin', enMdx),
      zhLegacyRaw: legacyZhMdx,
      nowIso: '2026-11-27T08:00:00Z',
    })
    expect('errors' in res).toBe(false)
    if ('errors' in res) return

    const { output } = res
    // Legacy ZH anchors MUST NOT be rewritten
    expect(output.sourceMd).toContain('## 前提条件\\{#qian-ti-tiao-jian}')
    expect(output.sourceMd).toContain('## 恢复集群\n')
    expect(output.sourceMd).not.toContain('{#prerequisites}')
    expect(output.sourceMd).not.toContain('{#restore-cluster}')

    // Report must list both mismatches clearly
    const mismatches = output.anchorComparisons.filter(c => c.status === 'anchor-mismatch')
    expect(mismatches).toHaveLength(2)
    expect(output.reportMd).toContain('#qian-ti-tiao-jian')
    expect(output.reportMd).toContain('#prerequisites')
    expect(output.reportMd).toContain('#恢复集群')
    expect(output.reportMd).toContain('#restore-cluster')
    expect(output.reportMd).toContain('未静默重写')
  })

  it('scans residual Feishu images and legacy site links while ignoring URLs inside fenced code blocks', () => {
    const markdown = `# 回收站

请先添加[支付方式](https://docs.zilliz.com.cn/docs/payment-billing)，或查看[飞书旧文档](https://zilliz.feishu.cn/docx/AbCdEf12345)。

也请参考[海外文档](https://docs.zilliz.com/docs/connect)与[相对文档](./other-doc.md)。

![feishu-shot](https://internal-api-drive-stream.feishu.cn/space/api/box/stream/download/all/boxcn123)
![oss-shot](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/recycle-bin-cn.png "recycle-bin-cn")
<img src="https://assets.zilliz.com/global-img.png" alt="global" />

\`\`\`markdown
![ignored](https://internal-api-drive-stream.feishu.cn/ignored)
[ignored](https://docs.zilliz.com.cn/docs/ignored)
\`\`\`
`
    const { residualImages, legacyLinks } = scanResidualFeishuAssetsAndLinks(markdown)

    expect(residualImages.map(i => i.category)).toEqual([
      'feishu-image',
      'oss-image',
      'global-image-bed',
    ])
    expect(residualImages.some(i => i.url.includes('ignored'))).toBe(false)

    expect(legacyLinks.map(l => l.category)).toEqual([
      'legacy-site-link',
      'feishu-link',
      'global-site-link',
      'legacy-relative-link',
    ])
    expect(legacyLinks.some(l => l.url.includes('ignored'))).toBe(false)
  })

  it('supports --align-gap with fake LLM to draft missing sections, flag stale sections, and emit ZH-WP4 compatible review-todos', async () => {
    const enWithGap = `${SAMPLE_EN_MDX}
## Advanced Filtering\\{#advanced-filtering}

Open <UI>Query Explorer</UI> to inspect advanced filter expressions in Zilliz Cloud.

\`\`\`python
client = MilvusClient(uri="https://in01-new.api.gcp-us-west1.zillizcloud.com")
\`\`\`
`
    // Legacy ZH is missing ## Advanced Filtering and has fewer prose blocks in ## Prerequisites
    const enWithExtraPrereq = enWithGap.replace(
      'Make sure you have connected to your cluster.',
      'Make sure you have connected to your cluster.\n\nEnsure you have cluster write permissions.',
    )

    const enSnapshot = makeEnSnapshot('delete-entities', enWithExtraPrereq)
    const fakeLlm = new FakeDraftLlmProvider()
    const contractSupport = loadLocalizedContractSupport({ repositoryRoot })

    const res = await bootstrapPageCore({
      pageId: 'delete-entities',
      enSnapshot,
      zhLegacyRaw: REALISTIC_DEV_ZH_MDX,
      alignGap: true,
      llmProvider: fakeLlm,
      contractSupport,
      nowIso: '2026-11-27T08:00:00Z',
    })
    expect('errors' in res).toBe(false)
    if ('errors' in res) return

    const { output } = res
    expect(output.gapAnalysis.missingEnSections.map(s => s.anchor)).toEqual(['advanced-filtering'])
    expect(output.gapAnalysis.draftApplied).toBe(true)
    expect(output.gapAnalysis.draftedSectionAnchors).toEqual(['advanced-filtering'])
    expect(output.gapAnalysis.suspectedStaleSections.some(s => s.enAnchor === 'prerequisites')).toBe(true)

    // Existing legacy Chinese content + customized Java block remain intact
    expect(output.sourceMd).toContain('在控制台中点击 <UI>删除</UI> 以删除 Entity。')
    expect(output.sourceMd).toContain('cn_custom_collection')

    // Drafted missing section is appended with preserved <UI> tag and Tier-2 domain mapped code block
    expect(output.sourceMd).toContain('#advanced-filtering')
    expect(output.sourceMd).toContain('<UI>Query Explorer</UI>')
    expect(output.sourceMd).toContain('ali-cn-hangzhou.vectordb.zilliz.com.cn')

    // Newly drafted code block is marked customized_for_zh: false, while legacy Java remains true
    const advancedSec = output.baseline.sections.find(s => s.anchor === 'advanced-filtering')
    expect(advancedSec?.code_blocks).toHaveLength(1)
    expect(advancedSec?.code_blocks[0].customized_for_zh).toBe(false)
    const filterSec = output.baseline.sections.find(s => s.anchor === 'delete-entities-by-filtering-conditions')
    expect(filterSec?.code_blocks.map(b => b.customized_for_zh)).toEqual([false, true, false])

    // Verify bootstrap-report.md works with ZH-WP4 evaluateReviewTodos gate!
    expect(output.reportMd).toContain(REVIEW_TODOS_START_MARKER)
    expect(output.reportMd).toContain(REVIEW_TODOS_END_MARKER)
    expect(output.reportMd).toContain('已核对历史欠译与最近一次飞书修订')

    const unresolvedGate = evaluateReviewTodos(output.reportMd, { requireBlock: true })
    expect(unresolvedGate.hasBlock).toBe(true)
    expect(unresolvedGate.ok).toBe(false)
    expect(unresolvedGate.errors[0]?.code).toBe('REVIEW_TODOS_UNRESOLVED')
    expect(unresolvedGate.unresolvedItems.length).toBeGreaterThanOrEqual(3)

    // Checking all items clears the ZH-WP4 gate
    const checkedReport = output.reportMd.replace(/- \[ \]/g, '- [x]')
    const resolvedGate = evaluateReviewTodos(checkedReport, { requireBlock: true })
    expect(resolvedGate.hasBlock).toBe(true)
    expect(resolvedGate.ok).toBe(true)
    expect(resolvedGate.unresolvedItems).toHaveLength(0)
    expect(resolvedGate.errors).toEqual([])
  })
})

describe('localized-docs bootstrap CLI & command safety', () => {
  it('bootstraps realistic dev ZH MDX end-to-end via scripts/docs-tooling.js and passes localized-docs check', async () => {
    const dir = tempDir()
    try {
      const inputsDir = path.join(dir, 'inputs')
      const fragsDir = path.join(inputsDir, 'fragments')
      mkdirSync(fragsDir, { recursive: true })

      const commit = '5a62906a45a4e3250c619a5efcfa4de3f83a8eb6'
      const enPathRel = 'content/en/guides/tutorials/development/insert-and-delete/delete-entities.md'
      const enFile = path.join(inputsDir, 'en-delete-entities.md')
      const enManifest = path.join(inputsDir, 'delete-entities.receipt.json')
      const zhLegacyFile = path.join(inputsDir, 'zh-legacy-delete-entities.md')
      const varsFile = path.join(inputsDir, 'Variables.json')
      const outDir = path.join(dir, 'bootstrap-out')

      writeFileSync(enFile, SAMPLE_EN_MDX)
      writeFileSync(
        enManifest,
        `${JSON.stringify(makeSharedReceipt('delete-entities', enPathRel, SAMPLE_EN_MDX, '1'.repeat(40)), null, 2)}\n`,
      )
      writeFileSync(zhLegacyFile, REALISTIC_DEV_ZH_MDX)
      writeFileSync(varsFile, VALID_GROUP_VARIABLES_JSON)
      writeFileSync(path.join(fragsDir, 'note.md'), '片段提示：{{var.product_name}}。\n')

      const cliRes = runDocsToolingCli([
        'bootstrap',
        '--page', 'delete-entities',
        '--en-file', enFile,
        '--en-manifest', enManifest,
        '--en-dev-commit', commit,
        '--zh-legacy-file', zhLegacyFile,
        '--variables-file', varsFile,
        '--fragments-dir', fragsDir,
        '--updated-at', '2026-11-27T08:00:00Z',
        '--out', outDir,
      ])
      expect(cliRes.status, cliRes.stderr + cliRes.stdout).toBe(0)
      expect(cliRes.stdout).toContain('[delete-entities] bootstrapped')
      expect(cliRes.stdout).toContain('customizedCodeBlocks=1')

      const pageYamlPath = path.join(outDir, 'pages/delete-entities/page.yaml')
      const sourceMdPath = path.join(outDir, 'pages/delete-entities/source.md')
      const baselinePath = path.join(outDir, 'pages/delete-entities/.baseline.json')
      const reportPath = path.join(outDir, 'bootstrap-report.md')

      expect(existsSync(pageYamlPath)).toBe(true)
      expect(existsSync(sourceMdPath)).toBe(true)
      expect(existsSync(baselinePath)).toBe(true)
      expect(existsSync(reportPath)).toBe(true)

      const pageYaml = readFileSync(pageYamlPath, 'utf8')
      const sourceMd = readFileSync(sourceMdPath, 'utf8')
      const baselineRaw = readFileSync(baselinePath, 'utf8')
      const reportMd = readFileSync(reportPath, 'utf8')

      expect(pageYaml).toBe('schema_version: 1\nmode: incremental\nen_source:\n  shared_page: delete-entities\n')
      expect(sourceMd).not.toContain('slug:')
      expect(sourceMd).not.toContain("import Tabs from '@theme/Tabs'")

      const parsedBaseline = parseBaselineJson(baselineRaw)
      expect('errors' in parsedBaseline).toBe(false)
      if ('baseline' in parsedBaseline) {
        const baseline: BaselineJson = parsedBaseline.baseline
        expect(baseline.en_baseline.dev_commit).toBe(commit)
        expect(baseline.en_baseline.en_path).toBe(enPathRel)
        const parsedCfg = parseLocalizedPageConfig('delete-entities', pageYaml)
        expect('config' in parsedCfg).toBe(true)
        if ('config' in parsedCfg) {
          expect(
            validateBaselineConsistency({
              baseline,
              dirPageId: 'delete-entities',
              pageConfig: parsedCfg.config,
              sourceMdText: sourceMd,
            }),
          ).toEqual([])
        }
      }

      // Report passes ZH-WP4 parser structure (blocks until checked, passes when checked)
      expect(evaluateReviewTodos(reportMd, { requireBlock: true }).errors[0]?.code).toBe(
        'REVIEW_TODOS_UNRESOLVED',
      )

      // Copy group Variables.json + fragments into outDir and verify `localized-docs check` passes!
      writeFileSync(path.join(outDir, 'Variables.json'), VALID_GROUP_VARIABLES_JSON)
      cpSync(fragsDir, path.join(outDir, 'fragments'), { recursive: true })

      const checkCli = runDocsToolingCli(['check', '--root', outDir])
      expect(checkCli.status, checkCli.stderr + checkCli.stdout).toBe(0)
      expect(checkCli.stdout).toContain('[delete-entities] status: ready')
      expect(checkCli.stdout).toContain('Localized docs check passed for 1 page(s).')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('runs --align-gap end-to-end through scripts/docs-tooling.js with --provider fake', async () => {
    const dir = tempDir()
    try {
      const enFile = path.join(dir, 'en.md')
      const zhFile = path.join(dir, 'zh.md')
      const varsFile = path.join(dir, 'Variables.json')
      const outDir = path.join(dir, 'out-align')

      const enWithMissing = `${SAMPLE_EN_MDX}
## Next Steps\\{#next-steps}

Explore <UI>Cluster Overview</UI> after deleting entities.
`
      writeFileSync(enFile, enWithMissing)
      writeFileSync(zhFile, REALISTIC_DEV_ZH_MDX)
      writeFileSync(varsFile, VALID_GROUP_VARIABLES_JSON)

      const res = runDocsToolingCli([
        'bootstrap',
        '--page', 'delete-entities',
        '--en-file', enFile,
        '--en-dev-commit', '1'.repeat(40),
        '--zh-legacy-file', zhFile,
        '--align-gap',
        '--provider', 'fake',
        '--variables-file', varsFile,
        '--out', outDir,
      ])
      expect(res.status, res.stderr + res.stdout).toBe(0)
      expect(res.stdout).toContain('alignGap=on')

      const sourceMd = readFileSync(path.join(outDir, 'pages/delete-entities/source.md'), 'utf8')
      const reportMd = readFileSync(path.join(outDir, 'bootstrap-report.md'), 'utf8')
      expect(sourceMd).toContain('#next-steps')
      expect(sourceMd).toContain('<UI>Cluster Overview</UI>')
      expect(reportMd).toContain(REVIEW_TODOS_START_MARKER)
      expect(reportMd).toContain('Cluster Overview')

      // Passes localized-docs check directly
      writeFileSync(path.join(outDir, 'Variables.json'), VALID_GROUP_VARIABLES_JSON)
      let checkOut = ''
      let checkErr = ''
      const code = await runCheck(
        { root: outDir },
        t => {
          checkOut += t
        },
        t => {
          checkErr += t
        },
      )
      expect(code, checkErr + checkOut).toBe(0)
      expect(checkOut).toContain('[delete-entities] status: ready')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('rejects non-empty --out, symlinked inputs/outputs, overlapping paths, and forbidden legacy options', async () => {
    const dir = tempDir()
    try {
      const enFile = path.join(dir, 'en.md')
      const zhFile = path.join(dir, 'zh.md')
      writeFileSync(enFile, SAMPLE_EN_MDX)
      writeFileSync(zhFile, REALISTIC_DEV_ZH_MDX)

      // 1. Forbidden legacy flags --owner and --feishu-record-id
      expect(() =>
        parseBootstrapArgs([
          '--page', 'delete-entities',
          '--en-file', enFile,
          '--en-dev-commit', '1'.repeat(40),
          '--zh-legacy-file', zhFile,
          '--owner', '@alice',
          '--out', path.join(dir, 'out-owner'),
        ]),
      ).toThrow(/Forbidden legacy option --owner/)

      expect(() =>
        parseBootstrapArgs([
          '--page', 'delete-entities',
          '--en-file', enFile,
          '--en-dev-commit', '1'.repeat(40),
          '--zh-legacy-file', zhFile,
          '--feishu-record-id', 'rec123',
          '--out', path.join(dir, 'out-rec'),
        ]),
      ).toThrow(/Forbidden legacy option --feishu-record-id/)

      const ownerCli = runDocsToolingCli([
        'bootstrap',
        '--page', 'delete-entities',
        '--en-file', enFile,
        '--en-dev-commit', '1'.repeat(40),
        '--zh-legacy-file', zhFile,
        '--owner', '@alice',
        '--out', path.join(dir, 'out-owner-cli'),
      ])
      expect(ownerCli.status).toBe(2)

      // 2. Non-empty --out rejected without touching existing files
      const nonEmpty = path.join(dir, 'non-empty')
      mkdirSync(nonEmpty)
      writeFileSync(path.join(nonEmpty, 'keep.txt'), 'preserve-me')
      let errNonEmpty = ''
      expect(
        await runBootstrap(
          {
            page: 'delete-entities',
            enFile,
            enDevCommit: '1'.repeat(40),
            zhLegacyFile: zhFile,
            out: nonEmpty,
          },
          () => {},
          t => {
            errNonEmpty += t
          },
        ),
      ).toBe(1)
      expect(errNonEmpty).toContain('empty or absent')
      expect(readFileSync(path.join(nonEmpty, 'keep.txt'), 'utf8')).toBe('preserve-me')

      // 3. Symlinked --out rejected
      const realTarget = path.join(dir, 'real-target')
      mkdirSync(realTarget)
      const symlinkOut = path.join(dir, 'symlink-out')
      symlinkSync(realTarget, symlinkOut)
      let errSymOut = ''
      expect(
        await runBootstrap(
          {
            page: 'delete-entities',
            enFile,
            enDevCommit: '1'.repeat(40),
            zhLegacyFile: zhFile,
            out: symlinkOut,
          },
          () => {},
          t => {
            errSymOut += t
          },
        ),
      ).toBe(1)
      expect(errSymOut).toContain('symlinks')

      // 4. Symlinked --zh-legacy-file rejected
      const symZh = path.join(dir, 'sym-zh.md')
      symlinkSync(zhFile, symZh)
      let errSymZh = ''
      expect(
        await runBootstrap(
          {
            page: 'delete-entities',
            enFile,
            enDevCommit: '1'.repeat(40),
            zhLegacyFile: symZh,
            out: path.join(dir, 'out-sym-zh'),
          },
          () => {},
          t => {
            errSymZh += t
          },
        ),
      ).toBe(1)
      expect(errSymZh).toContain('symbolic links')
      expect(existsSync(path.join(dir, 'out-sym-zh'))).toBe(false)

      // 5. Symlinked --en-file rejected
      const symEn = path.join(dir, 'sym-en.md')
      symlinkSync(enFile, symEn)
      let errSymEn = ''
      expect(
        await runBootstrap(
          {
            page: 'delete-entities',
            enFile: symEn,
            enDevCommit: '1'.repeat(40),
            zhLegacyFile: zhFile,
            out: path.join(dir, 'out-sym-en'),
          },
          () => {},
          t => {
            errSymEn += t
          },
        ),
      ).toBe(1)
      expect(errSymEn).toContain('symbolic links')
      expect(existsSync(path.join(dir, 'out-sym-en'))).toBe(false)

      // 6. Invalid / reserved page ID rejected with exit 2
      let errReserved = ''
      expect(
        await runBootstrap(
          {
            page: 'active',
            enFile,
            enDevCommit: '1'.repeat(40),
            zhLegacyFile: zhFile,
            out: path.join(dir, 'out-active'),
          },
          () => {},
          t => {
            errReserved += t
          },
        ),
      ).toBe(2)
      expect(errReserved).toContain('reserved')

      // 7. Missing provenance (--en-manifest / --en-dev-commit) rejected with exit 2
      expect(() =>
        parseBootstrapArgs([
          '--page', 'delete-entities',
          '--en-file', enFile,
          '--zh-legacy-file', zhFile,
          '--out', path.join(dir, 'out-no-prov'),
        ]),
      ).toThrow(/--en-manifest or --en-dev-commit/)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('fails without writing partial output when --variables-file precheck detects an undefined variable', async () => {
    const dir = tempDir()
    try {
      const enFile = path.join(dir, 'en.md')
      const zhFile = path.join(dir, 'zh.md')
      const varsFile = path.join(dir, 'Variables.json')
      const outDir = path.join(dir, 'out-var-fail')

      writeFileSync(enFile, SAMPLE_EN_MDX)
      writeFileSync(zhFile, `${REALISTIC_DEV_ZH_MDX}\n未定义变量：{{var.does_not_exist}}。\n`)
      writeFileSync(varsFile, VALID_GROUP_VARIABLES_JSON)

      let errText = ''
      const code = await runBootstrap(
        {
          page: 'delete-entities',
          enFile,
          enDevCommit: '1'.repeat(40),
          zhLegacyFile: zhFile,
          variablesFile: varsFile,
          out: outDir,
        },
        () => {},
        t => {
          errText += t
        },
      )
      expect(code).toBe(1)
      expect(errText).toContain('does_not_exist')
      expect(existsSync(outDir)).toBe(false)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('bootstraps cloud_page via --cloud-page, --dev-root, and repeatable --publish targets and passes localized-docs check', async () => {
    const dir = tempDir('localized-docs-bootstrap-cloud-')
    try {
      const devRoot = path.join(dir, 'dev-root')
      const devCommit = 'a'.repeat(40)
      const saasPath = 'content/en/guides/tutorials/management/metrics-alerts/observability-integrations/integrate-with-https-endpoint.md'
      const byocPath = 'content/en/byoc/tutorials/management/metrics-alerts/observability-integrations/integrate-with-https-endpoint.md'
      const enSaasMdx = [
        '---',
        'title: "Integrate with an HTTPS Endpoint | Cloud"',
        'slug: /integrate-with-https-endpoint',
        '---',
        '',
        '# Integrate with an HTTPS Endpoint',
        '',
        'Configure webhook alerts for Zilliz Cloud.',
        '',
        '## Prerequisites{#prerequisites}',
        '',
        'Create an endpoint.',
        '',
      ].join('\n')
      const enByocMdx = enSaasMdx.replace('| Cloud"', '| BYOC"').replace('Zilliz Cloud.', 'Zilliz Cloud BYOC.')
      const saasStripped = stripEnShell(enSaasMdx)
      const byocStripped = stripEnShell(enByocMdx)
      if ('errors' in saasStripped || 'errors' in byocStripped) throw new Error('strip failed')
      const saasDigests = computeChannelDigests(saasStripped.body)
      const byocDigests = computeChannelDigests(byocStripped.body)

      mkdirSync(path.dirname(path.join(devRoot, saasPath)), { recursive: true })
      mkdirSync(path.dirname(path.join(devRoot, byocPath)), { recursive: true })
      mkdirSync(path.join(devRoot, 'generated/en/manifests/cloud-pages/guides'), { recursive: true })
      writeFileSync(path.join(devRoot, saasPath), enSaasMdx)
      writeFileSync(path.join(devRoot, byocPath), enByocMdx)
      writeFileSync(
        path.join(devRoot, 'generated/en/manifests/cloud-pages/guides/integrate-with-https-endpoint.json'),
        JSON.stringify({
          schema_version: 1,
          page_id: 'integrate-with-https-endpoint',
          master_sha: 'b'.repeat(40),
          dev_commit: '2'.repeat(40),
          channel: null,
          source_sha256: 'c'.repeat(64),
          shared_config_sha256: 'd'.repeat(64),
          outputs: [
            {
              manual: 'guides',
              path: saasPath,
              sha256: sha256Hex(enSaasMdx),
              channels: { current_sha256: saasDigests.currentSha256, next_sha256: saasDigests.nextSha256 },
            },
            {
              manual: 'guides-byoc',
              path: byocPath,
              sha256: sha256Hex(enByocMdx),
              channels: { current_sha256: byocDigests.currentSha256, next_sha256: byocDigests.nextSha256 },
            },
          ],
        }),
      )

      const zhLegacyFile = path.join(dir, 'zh-https.md')
      writeFileSync(
        zhLegacyFile,
        [
          '---',
          'title: "集成 HTTPS Endpoint | Cloud"',
          'slug: /integrate-with-https-endpoint',
          '---',
          '',
          'import Admonition from \'@theme/Admonition\';',
          '',
          '# 集成 HTTPS Endpoint',
          '',
          '<include target="saas">',
          '配置 Zilliz Cloud 告警回调。',
          '</include>',
          '<include target="paas">',
          '配置 Zilliz Cloud BYOC 告警回调。',
          '</include>',
          '',
          '## 开始前{#prerequisites}',
          '',
          '<Admonition type="info" title="说明">',
          '先准备 HTTPS 接收地址。',
          '</Admonition>',
          '',
        ].join('\n'),
      )

      const varsFile = path.join(dir, 'Variables.json')
      writeFileSync(varsFile, VALID_GROUP_VARIABLES_JSON)
      const outDir = path.join(dir, 'out-cloud')

      const parsed = parseBootstrapArgs([
        '--page', 'integrate-with-https-endpoint',
        '--cloud-page', 'integrate-with-https-endpoint',
        '--dev-root', devRoot,
        '--en-dev-commit', devCommit,
        '--zh-legacy-file', zhLegacyFile,
        '--variables-file', varsFile,
        '--publish', 'guides:tutorials/management/metrics-alerts/integrate-with-https-endpoint',
        '--publish', 'guides-byoc:tutorials/management/metrics-alerts/integrate-with-https-endpoint',
        '--reviewed-pr', '2096',
        '--updated-at', '2026-12-10T03:00:00.000Z',
        '--out', outDir,
      ])
      expect(parsed.cloudPage).toBe('integrate-with-https-endpoint')
      expect(parsed.sharedPage).toBeUndefined()
      expect(parsed.publish).toEqual([
        { manual: 'guides', path: 'tutorials/management/metrics-alerts/integrate-with-https-endpoint' },
        { manual: 'guides-byoc', path: 'tutorials/management/metrics-alerts/integrate-with-https-endpoint' },
      ])

      let outText = ''
      let errText = ''
      const exitCode = await runBootstrap(
        parsed,
        t => {
          outText += t
        },
        t => {
          errText += t
        },
      )
      expect(errText).toBe('')
      expect(exitCode).toBe(0)
      expect(outText).toContain('[integrate-with-https-endpoint] bootstrapped')

      const pageDir = path.join(outDir, 'pages/integrate-with-https-endpoint')
      const pageYaml = readFileSync(path.join(pageDir, 'page.yaml'), 'utf8')
      expect(pageYaml).toContain('en_source:\n  cloud_page: integrate-with-https-endpoint\n')
      expect(pageYaml).not.toContain('sync_policy:')
      expect(pageYaml).not.toContain('shared_page:')
      expect(pageYaml).toContain('publish:\n  - manual: guides\n    path: tutorials/management/metrics-alerts/integrate-with-https-endpoint\n  - manual: guides-byoc\n    path: tutorials/management/metrics-alerts/integrate-with-https-endpoint\n')

      const baseline = JSON.parse(readFileSync(path.join(pageDir, '.baseline.json'), 'utf8')) as BaselineJson
      expect(baseline.en_baseline.cloud_page).toBe('integrate-with-https-endpoint')
      expect(baseline.en_baseline.shared_page).toBeUndefined()
      expect(baseline.en_baseline.manifest_path).toBe('generated/en/manifests/cloud-pages/guides/integrate-with-https-endpoint.json')
      expect(baseline.en_baseline.dev_commit).toBe(devCommit)
      expect(baseline.zh_reviewed.reviewed_pr).toBe(2096)

      const report = readFileSync(path.join(outDir, 'bootstrap-report.md'), 'utf8')
      expect(report).toContain('`guides/integrate-with-https-endpoint` (`cloud_page`)')

      // Verify full offline localized-docs check passes on the bootstrapped directory
      writeFileSync(path.join(outDir, 'Variables.json'), VALID_GROUP_VARIABLES_JSON)
      let checkOut = ''
      let checkErr = ''
      const checkCode = await runCheck(
        { root: outDir },
        t => {
          checkOut += t
        },
        t => {
          checkErr += t
        },
      )
      expect(checkErr).toBe('')
      expect(checkCode).toBe(0)
      expect(checkOut).toContain('manual=guides')
      expect(checkOut).toContain('manual=guides-byoc')

      // Also verify --manual guides-byoc resolves the guides-byoc output in CloudPageReceipt
      const byocOutDir = path.join(dir, 'out-cloud-byoc')
      const byocCode = await runBootstrap(
        parseBootstrapArgs([
          '--page', 'integrate-with-https-endpoint',
          '--cloud-page', 'integrate-with-https-endpoint',
          '--manual', 'guides-byoc',
          '--sync-policy', 'bilingual_sync',
          '--dev-root', devRoot,
          '--en-dev-commit', devCommit,
          '--zh-legacy-file', zhLegacyFile,
          '--publish', 'guides-byoc:tutorials/management/metrics-alerts/integrate-with-https-endpoint',
          '--out', byocOutDir,
        ]),
        () => {},
        () => {},
      )
      expect(byocCode).toBe(0)
      const byocYaml = readFileSync(path.join(byocOutDir, 'pages/integrate-with-https-endpoint/page.yaml'), 'utf8')
      expect(byocYaml).toContain('en_source:\n  manual: guides-byoc\n  cloud_page: integrate-with-https-endpoint\n')
      expect(byocYaml).toContain('sync_policy: bilingual_sync\n')
      const byocBaseline = JSON.parse(
        readFileSync(path.join(byocOutDir, 'pages/integrate-with-https-endpoint/.baseline.json'), 'utf8'),
      ) as BaselineJson
      expect(byocBaseline.en_baseline.manual).toBe('guides-byoc')
      expect(byocBaseline.en_baseline.en_path).toBe(byocPath)
      expect(byocBaseline.en_baseline.cloud_page).toBe('integrate-with-https-endpoint')

      // Reject mutually exclusive --shared-page + --cloud-page and malformed/duplicate --publish
      expect(() =>
        parseBootstrapArgs([
          '--page', 'integrate-with-https-endpoint',
          '--shared-page', 'integrate-with-https-endpoint',
          '--cloud-page', 'integrate-with-https-endpoint',
          '--dev-root', devRoot,
          '--zh-legacy-file', zhLegacyFile,
          '--out', path.join(dir, 'out-conflict'),
        ]),
      ).toThrow(/mutually exclusive/)

      expect(() =>
        parseBootstrapArgs([
          '--page', 'integrate-with-https-endpoint',
          '--cloud-page', 'integrate-with-https-endpoint',
          '--dev-root', devRoot,
          '--zh-legacy-file', zhLegacyFile,
          '--publish', 'invalid-no-colon',
          '--out', path.join(dir, 'out-bad-pub'),
        ]),
      ).toThrow(/<manual>:<path>/)

      let dupErr = ''
      const dupCode = await runBootstrap(
        {
          page: 'integrate-with-https-endpoint',
          cloudPage: 'integrate-with-https-endpoint',
          devRoot,
          zhLegacyFile,
          publish: [
            { manual: 'guides', path: 'tutorials/a' },
            { manual: 'guides', path: 'tutorials/b' },
          ],
          out: path.join(dir, 'out-dup-pub'),
        },
        () => {},
        t => {
          dupErr += t
        },
      )
      expect(dupCode).toBe(2)
      expect(dupErr).toContain('Duplicate --publish manual')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('preserves displayed_sidebar: releasesSidebar in page.yaml and aligns 8-space indented <Grid><div> headings during bootstrap', async () => {
    const enReleaseMdx = `---
title: "December 2026 Release Notes | Cloud"
slug: /release-notes-2612
displayed_sidebar: releasesSidebar
---

import Grid from '@site/src/components/Grid';

# December 2026 Release Notes

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-12-07**

    </div>

    <div>

        ## Manage Service Accounts\\{#manage-service-accounts}

        Manage service accounts.

        ## Audit Log Export\\{#audit-log-export}

        Export audit logs.

    </div>

</Grid>
`
    const zhLegacyReleaseMdx = `---
title: "Release Notes 2026/12 | Cloud"
slug: /release-notes-2612
displayed_sidebar: releasesSidebar
---

import Grid from '@site/src/components/Grid';

# Release Notes 2026/12

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-12-07**

    </div>

    <div>

        ## Service Accounts Guide\\{#manage-service-accounts}

        Localized service accounts summary.

        ## Audit Log Export Guide\\{#audit-log-export}

        Localized audit log summary.

    </div>

</Grid>
`

    const enSnapshot = makeEnSnapshot('release-notes-2612', enReleaseMdx)
    const res = await bootstrapPageCore({
      pageId: 'release-notes-2612',
      cloudPage: 'release-notes-2612',
      enSnapshot,
      zhLegacyRaw: zhLegacyReleaseMdx,
      publish: [{ manual: 'guides', path: 'tutorials/get-started/release-notes/release-notes-2612' }],
      reviewedPr: 42,
      nowIso: '2026-12-15T00:00:00Z',
    })
    expect('output' in res).toBe(true)
    if (!('output' in res)) return

    expect(res.output.pageConfig.metadata?.displayed_sidebar).toBe('releasesSidebar')
    expect(res.output.pageYamlText).toContain('metadata:\n  displayed_sidebar: releasesSidebar\n')
    expect(res.output.sourceMd).not.toContain('displayed_sidebar:')

    // Both 8-space indented headings are detected with explicit anchors and aligned cleanly
    const matchedAnchors = res.output.anchorComparisons
      .filter(c => c.status === 'matched' && c.en && c.en.level === 2)
      .map(c => ({ anchor: c.en!.anchor, zhExplicit: c.zh?.hasExplicitAnchor }))
    expect(matchedAnchors).toEqual([
      { anchor: 'manage-service-accounts', zhExplicit: true },
      { anchor: 'audit-log-export', zhExplicit: true },
    ])

    // Default displayed_sidebar is omitted from page.yaml
    const defaultRes = await bootstrapPageCore({
      pageId: 'regular-note',
      cloudPage: 'regular-note',
      enSnapshot: makeEnSnapshot('regular-note', enReleaseMdx.replace('releasesSidebar', 'default')),
      zhLegacyRaw: zhLegacyReleaseMdx.replace('releasesSidebar', 'default'),
      reviewedPr: 42,
      nowIso: '2026-12-15T00:00:00Z',
    })
    expect('output' in defaultRes).toBe(true)
    if (!('output' in defaultRes)) return
    expect(defaultRes.output.pageConfig.metadata).toBeUndefined()
    expect(defaultRes.output.pageYamlText).not.toContain('displayed_sidebar')
  })

  it('rejects malformed or unknown displayed_sidebar values in legacy ZH front matter and prevents YAML injection', async () => {
    const enMdx = `---
title: "Release Notes | Cloud"
slug: /release-notes-sec
displayed_sidebar: releasesSidebar
---

# Release Notes

Summary.
`
    const enSnapshot = makeEnSnapshot('release-notes-sec', enMdx)

    const injectedZh = `---
title: "Release Notes | Cloud"
slug: /release-notes-sec
displayed_sidebar: "releasesSidebar\\nbilingual_sync: true"
---

# Release Notes

Summary.
`
    const injectedRes = await bootstrapPageCore({
      pageId: 'release-notes-sec',
      cloudPage: 'release-notes-sec',
      enSnapshot,
      zhLegacyRaw: injectedZh,
      reviewedPr: 42,
      nowIso: '2026-12-15T00:00:00Z',
    })
    expect('errors' in injectedRes).toBe(true)
    if ('errors' in injectedRes) {
      expect(injectedRes.errors.some(e => e.code === 'CONFIG_FIELD_INVALID')).toBe(true)
    }

    const unknownZh = `---
title: "Release Notes | Cloud"
slug: /release-notes-sec
displayed_sidebar: "unknownSidebar"
---

# Release Notes

Summary.
`
    const unknownRes = await bootstrapPageCore({
      pageId: 'release-notes-sec',
      cloudPage: 'release-notes-sec',
      enSnapshot,
      zhLegacyRaw: unknownZh,
      reviewedPr: 42,
      nowIso: '2026-12-15T00:00:00Z',
    })
    expect('errors' in unknownRes).toBe(true)
    if ('errors' in unknownRes) {
      expect(unknownRes.errors.some(e => e.code === 'CONFIG_FIELD_INVALID')).toBe(true)
    }

    // Defense in depth: renderPageYaml itself safely quotes multiline values so no YAML key can be injected
    const rendered = renderPageYaml({
      schema_version: 1,
      mode: 'incremental',
      en_source: { manual: 'guides', cloud_page: 'release-notes-sec' },
      sync_policy: 'independent',
      metadata: {
        displayed_sidebar: 'releasesSidebar\nbilingual_sync: true' as unknown as 'releasesSidebar',
      },
    })
    expect(rendered).toContain('  displayed_sidebar: "releasesSidebar\\nbilingual_sync: true"\n')
    expect(rendered).not.toMatch(/^bilingual_sync:/m)
  })
})
