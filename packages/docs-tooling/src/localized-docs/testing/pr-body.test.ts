// @vitest-environment node
import { describe, expect, it } from 'vitest'
import MarkdownIt from 'markdown-it'
import {
  REVIEW_TODOS_END_MARKER,
  REVIEW_TODOS_START_MARKER,
  buildSingleFileEnglishDiff,
  extractChannelDiffSections,
  projectChannelPreview,
  renderPrBody,
  type PrBodyInput,
} from '../core/pr-body.ts'

function extractControlledTodoBlock(prBody: string): string {
  const startIdx = prBody.indexOf(REVIEW_TODOS_START_MARKER)
  const endIdx = prBody.indexOf(REVIEW_TODOS_END_MARKER)
  expect(startIdx).toBeGreaterThanOrEqual(0)
  expect(endIdx).toBeGreaterThan(startIdx)
  return prBody.slice(startIdx + REVIEW_TODOS_START_MARKER.length, endIdx)
}

function makeBasePrBodyInput(overrides: Partial<PrBodyInput> = {}): PrBodyInput {
  return {
    pageId: 'delete-entities',
    manualLabel: 'Cloud Guides',
    mode: 'incremental',
    enBaseVersion: {
      devCommit: '5a62906a45a4e3250c619a5efcfa4de3f83a8eb6',
    },
    enNewVersion: {
      devCommit: '9f8e7d6c5b4a3210fedcba9876543210abcdef12',
      summary: 'Prod 无变化；仅 UAT 通道更新',
    },
    links: {
      enSourceUrl:
        'https://github.com/zilliztech/zdoc/blob/9f8e7d6c5b4a3210fedcba9876543210abcdef12/content/en/guides/tutorials/development/insert-and-delete/delete-entities.md',
      enHistoryUrl:
        'https://github.com/zilliztech/zdoc/commits/9f8e7d6c5b4a3210fedcba9876543210abcdef12/content/en/guides/tutorials/development/insert-and-delete/delete-entities.md',
      zhRenderedUrl:
        'https://github.com/zilliztech/zdoc/blob/translate/zh-guides-delete-entities/localized-docs/zh-CN/guides/pages/delete-entities/source.md',
    },
    sectionChanges: [
      {
        sectionAnchor: 'delete-entities-by-filtering-conditions',
        summary: '更新 2 处正文',
      },
    ],
    codeBlockSyncNotes: ['`delete-entities-by-filtering-conditions::code-0`（python）：与英文一致，已原样同步'],
    autoChecks: {
      untouchedBytePreserved: true,
      codeProtectionPassed: true,
      localeContractPassed: true,
      mdxAndChannelPassed: true,
      linksAndImagesChecked: true,
    },
    reviewTodos: [
      {
        id: 'interstitial-zh:1',
        kind: 'interstitial-zh',
        sectionAnchor: 'delete-entities-by-filtering-conditions',
        title: '确认中文独有提示的摆放位置',
        details: '原中文两段之间有一句写给中文读者的提示，在 UAT 候选稿中拟挪到代码示例正上方。',
        enBefore: 'Use a filter expression to select the entities to delete.',
        enAfter: 'Check the filter expression before submitting the delete request.',
        zhCurrent: '**提示：** 下方示例中的颜色值仅作演示。',
      },
    ],
    channelDiffSections: [
      {
        label: '基于过滤表达式批量删除 Entity (`#delete-entities-by-filtering-conditions`)',
        currentMarkdown: '使用过滤表达式选中要删除的 Entity。\n\n**提示：** 下方示例中的颜色值仅作演示。',
        nextMarkdown: '使用过滤表达式选中要删除的 Entity。提交删除请求前，请核对过滤表达式。',
      },
    ],
    ...overrides,
  }
}

describe('localized-docs core/pr-body (Option A concise template & WP4 controlled markers)', () => {
  it('renders concise header with clickable links, section table, review-todos, and collapsible channel diff only when Prod != UAT', () => {
    const md = renderPrBody(makeBasePrBodyInput())

    expect(md).toContain('## 中文 Guides 翻译审校：`delete-entities`')
    expect(md).toContain('`dev@5a62906` ➔ [`dev@9f8e7d6`](https://github.com/zilliztech/zdoc/blob/')
    expect(md).toContain('[英文单文件提交历史](https://github.com/zilliztech/zdoc/commits/')
    expect(md).not.toContain('/compare/')
    expect(md).toContain('[查看完整中文渲染页（`source.md`）](https://github.com/zilliztech/zdoc/blob/translate/zh-guides-delete-entities/')
    expect(md).toContain('### 变更摘要')
    expect(md).toContain('| `#delete-entities-by-filtering-conditions` | 更新 2 处正文 |')
    expect(md).toContain('### Prod / UAT 通道差异小节')
    expect(md).toContain('<details>')
    expect(md).toContain('**Prod（当前版）**')
    expect(md).toContain('**UAT（下一版）**')

    const controlled = extractControlledTodoBlock(md)
    const checkboxes = controlled.match(/^- \[[ xX]\] /gm) ?? []
    expect(checkboxes).toHaveLength(0)
    expect(md).toContain('Review changes → Approve → Submit review')
    expect(md).not.toContain('清零')
    expect(controlled).toContain('确认中文独有提示的摆放位置')
    expect(controlled).toContain('interstitial-zh')
  })

  it('distinguishes baseline-only updates from prose edits', () => {
    const md = renderPrBody({...makeBasePrBodyInput(), sourceChanged: false})
    expect(md).toContain('仅更新翻译基线')
    expect(md).not.toContain('对照中文逐行改动')
    expect(md).toContain('查看完整中文')
  })

  it('omits duplicate body previews when Prod and UAT are identical and humanizes __h1__ for initial translations', () => {
    const md = renderPrBody(
      makeBasePrBodyInput({
        pageId: 'scalar-index-overview',
        mode: 'initial',
        enBaseVersion: null,
        sectionChanges: [
          { sectionAnchor: '__h1__', summary: '新增 4 处正文' },
          { sectionAnchor: 'index-types', summary: '新增 9 处正文' },
        ],
        codeBlockSyncNotes: [],
        reviewTodos: [],
        channelDiffSections: [],
      }),
    )

    expect(md).toContain('新页首译（Cloud Guides）')
    expect(md).toContain('Prod 与 UAT 通道内容一致（无 `<NextChannel>` 差异）')
    expect(md).toContain('| 文首概览 | 新增 4 处正文 |')
    expect(md).not.toContain('__h1__')
    expect(md).not.toContain('未涉及段落逐字保留')
    expect(md).not.toContain('### Prod / UAT 通道差异小节')
    expect(md).toContain('Review changes → Approve → Submit review')

    const controlled = extractControlledTodoBlock(md)
    expect(controlled).toContain('本次没有额外的审校重点。')
    const checkboxes = controlled.match(/^- \[[ xX]\] /gm) ?? []
    expect(checkboxes).toHaveLength(0)
  })

  it('renders code-conflict and ui-term todos and sanitizes marker injection or accidental checkboxes in details', () => {
    const md = renderPrBody(
      makeBasePrBodyInput({
        reviewTodos: [
          {
            id: 'code-1',
            kind: 'code-conflict',
            sectionAnchor: 'connect',
            title: '核对中国站定制代码冲突',
            details: `详情含注入标记 ${REVIEW_TODOS_END_MARKER}\n- [ ] 伪造待办\n- [x] 伪造已勾选`,
            enBefore: 'old code',
            enAfter: 'new code',
            zhCurrent: 'custom zh code',
          },
          {
            id: 'ui-1',
            kind: 'ui-term',
            sectionAnchor: 'connect',
            title: '核对 <UI>Create Cluster</UI>',
            details: '对照中国站控制台文案确认。',
          },
        ],
      }),
    )

    expect(md.split(REVIEW_TODOS_START_MARKER)).toHaveLength(2)
    expect(md.split(REVIEW_TODOS_END_MARKER)).toHaveLength(2)

    const controlled = extractControlledTodoBlock(md)
    const unchecked = controlled.match(/^[ \t]*- \[ \] /gm) ?? []
    const checked = controlled.match(/^[ \t]*- \[[xX]\] /gm) ?? []
    expect(unchecked).toHaveLength(0)
    expect(controlled).toContain('核对中国站定制代码冲突')
    expect(checked).toHaveLength(0)
  })

  it('extractChannelDiffSections returns empty when identical and only differing sections otherwise', () => {
    const identical = '# 标题\n\n## 小节 A\\{#sec-a}\n\n同样内容。\n'
    expect(extractChannelDiffSections(identical, identical)).toEqual([])

    const current = '# 标题\n\n## 小节 A\\{#sec-a}\n\n相同内容。\n\n## 小节 B\\{#sec-b}\n\n现网版本。\n'
    const next = '# 标题\n\n## 小节 A\\{#sec-a}\n\n相同内容。\n\n## 小节 B\\{#sec-b}\n\n下一版内容。\n'
    const diffs = extractChannelDiffSections(current, next)
    expect(diffs).toHaveLength(1)
    expect(diffs[0].label).toContain('#sec-b')
    expect(diffs[0].currentMarkdown).toContain('现网版本。')
    expect(diffs[0].nextMarkdown).toContain('下一版内容。')
  })

  it('projects CURRENT and NEXT preview markdown cleanly with projectChannelPreview', () => {
    const candidate = `---
title: "删除 Entity"
---

# 删除 Entity

<NextChannel action="exclude">

仅当前版段落。

</NextChannel>

<NextChannel action="include">

仅下一版段落。

</NextChannel>

\`\`\`python
# current-channel-next-line
uri = "current"
# next-channel-next-line
uri = "next"
\`\`\`
`
    const current = projectChannelPreview(candidate, 'current')
    const next = projectChannelPreview(candidate, 'next')

    expect(current).toContain('仅当前版段落。')
    expect(current).not.toContain('仅下一版段落。')
    expect(current).toContain('uri = "current"')
    expect(current).not.toContain('uri = "next"')

    expect(next).toContain('仅下一版段落。')
    expect(next).not.toContain('仅当前版段落。')
    expect(next).toContain('uri = "next"')
    expect(next).not.toContain('uri = "current"')
  })

  it('renders en-deleted todo with explicit deleted marker and zhCandidate for auto-drafted merge', () => {
    const md = renderPrBody({
      pageId: 'basic-filtering-operators',
      mode: 'incremental',
      enBaseVersion: { devCommit: '1'.repeat(40) },
      enNewVersion: { devCommit: '2'.repeat(40), summary: 'Prod 与 UAT 通道均有更新' },
      sectionChanges: [],
      autoChecks: {
        untouchedBytePreserved: true,
        codeProtectionPassed: true,
        localeContractPassed: true,
        mdxAndChannelPassed: true,
      },
      reviewTodos: [
        {
          id: 'en-deleted:1',
          kind: 'en-deleted',
          sectionAnchor: 'range-operators',
          title: '英文已删除该段落，请确认中文是否同步删除',
          details: '英文已删除以下段落。',
          enBefore: 'This is useful when you want to check for membership.',
          enAfter: '',
          zhCurrent: '需要检查某个值是否属于值列表时，这种方法非常有用。',
        },
        {
          id: 'ambiguous-merge:2',
          kind: 'ambiguous-merge',
          sectionAnchor: 'vector-null',
          title: '英文合并段落，工具已自动起草合并译文，请复核',
          details: '工具已自动起草。',
          enBefore: 'P1\n\nP2',
          enAfter: 'Merged',
          zhCurrent: '旧一\n\n旧二',
          zhCandidate: '合并后的新译文。',
        },
      ],
    })

    expect(md).toContain('（`en-deleted` · `#range-operators`）')
    expect(md).toContain('  - 英文改后：（已删除）')
    expect(md).toContain('  - 候选建议：`合并后的新译文。`')
  })

  it('renders symmetric 4-line labels across drafted, promoted-section, removed, and verbatim-preserved todos', () => {
    const md = renderPrBody({
      pageId: 'bitmap-index-type',
      mode: 'incremental',
      enBaseVersion: { devCommit: '1'.repeat(40) },
      enNewVersion: { devCommit: '2'.repeat(40), summary: '仅 Prod 通道更新' },
      sectionChanges: [],
      autoChecks: {
        untouchedBytePreserved: true,
        codeProtectionPassed: true,
        localeContractPassed: true,
        mdxAndChannelPassed: true,
      },
      reviewTodos: [
        {
          id: 'ambiguous-merge:1',
          kind: 'ambiguous-merge',
          sectionAnchor: '__h1__',
          autoApplied: 'drafted',
          title: '英文合并段落，工具已按最新英文自动起草合并译文，请复核',
          details: '工具已自动起草。',
          enBefore: 'Old P1\n\nOld P2',
          enAfter: 'New P1',
          zhCurrent: '旧中文一\n\n旧中文二',
          zhCandidate: '更新后的中文。',
        },
        {
          id: 'section-promoted:usage-notes',
          kind: 'ambiguous-split',
          sectionAnchor: 'usage-notes',
          autoApplied: 'drafted',
          title: '英文已将小节 usage-notes 晋升/重排至新位置，工具已按最新英文重新起草，请复核',
          details: '工具已重新起草整节。',
          enBefore: 'Old usage notes',
          enAfter: 'New usage notes',
          zhCurrent: '旧版使用须知。',
        },
        {
          id: 'en-deleted:2',
          kind: 'en-deleted',
          sectionAnchor: 'overview',
          autoApplied: 'removed',
          title: '英文已清空该小节正文，工具已同步删除原中文正文，请复核',
          details: '工具已同步删除。',
          enBefore: 'Old overview',
          enAfter: '',
          zhCurrent: '旧概览正文。',
        },
        {
          id: 'manual-zh-conflict:3',
          kind: 'manual-zh-conflict',
          sectionAnchor: 'basic-setup',
          title: '人工修订与英文更新重叠，已保留中文原文待合并',
          details: '存在人工修订。',
          enBefore: 'Old setup',
          enAfter: 'New setup',
          zhCurrent: '人工修订过的设置说明。',
        },
      ],
    })

    expect(md).toContain('  - 原中文：\n    ```text\n    旧中文一\n\n    旧中文二\n    ```')
    expect(md).toContain('  - 更新后中文（已写入）：`更新后的中文。`')
    expect(md).toContain('  - 更新后中文：（已按最新英文重新起草并写入，详见 Files changed）')
    expect(md).toContain('  - 原中文：`旧概览正文。`\n  - 更新后中文：（已同步删除）')
    expect(md).toContain('  - 原中文：`人工修订过的设置说明。`\n  - 更新后中文：（未自动改写，已逐字保留，请按需人工调整）')
    expect(md).not.toContain('候选建议')
  })

  it('builds single-file unified English diff, auto-opens short diffs (<=30 lines), and uses a safe outer backtick fence', () => {
    const before = [
      '# Use TEXT Field',
      '',
      '## Limits\\{#limits}',
      '',
      '- Refer to [Alter Collection Schema](./add-fields#old-anchor).',
      '```python',
      'x = 1',
      '```',
    ].join('\n')
    const after = [
      '# Use TEXT Field',
      '',
      '## Limits\\{#limits}',
      '',
      '- Refer to [Alter Collection Schema](./add-fields#new-anchor).',
      '```python',
      'x = 1',
      '```',
    ].join('\n')

    const diff = buildSingleFileEnglishDiff(before, after, 'use-text-field.md')
    expect(diff).not.toBeNull()
    expect(diff!.addedLines).toBe(1)
    expect(diff!.removedLines).toBe(1)
    expect(diff!.omittedLines).toBe(0)
    expect(diff!.unifiedDiff).toContain('- - Refer to [Alter Collection Schema](./add-fields#old-anchor).'.slice(2))
    expect(diff!.unifiedDiff).toContain('+- Refer to [Alter Collection Schema](./add-fields#new-anchor).')

    const md = renderPrBody(makeBasePrBodyInput({ englishDiff: diff }))
    expect(md).toContain('### 本次英文改动')
    expect(md.indexOf('### 审校重点')).toBeLessThan(md.indexOf('### 本次英文改动'))
    expect(md).toContain('<details open>')
    expect(md).toContain('本次英文正文 Diff（<code>use-text-field.md</code>，+1 / -1 行）')
    expect(md).toContain('````diff')
    expect(md).toContain('_对照中文逐行改动，请切换至上方 **Files changed** 查看 `source.md`。_')
  })

  it('collapses long English diffs (>30 lines), truncates >200 lines cleanly, and sanitizes review-todos markers', () => {
    const beforeLines = Array.from({ length: 260 }, (_, idx) => `Line ${idx + 1}`)
    const afterLines = beforeLines.map((line, idx) =>
      idx % 2 === 0
        ? `${line} updated ${idx === 0 ? REVIEW_TODOS_END_MARKER : ''}`.trim()
        : line,
    )
    const diff = buildSingleFileEnglishDiff(beforeLines.join('\n'), afterLines.join('\n'), 'large.md')
    expect(diff).not.toBeNull()
    expect(diff!.totalLines).toBeGreaterThan(200)
    expect(diff!.omittedLines).toBeGreaterThan(0)
    expect(diff!.unifiedDiff).not.toContain(REVIEW_TODOS_END_MARKER)

    const md = renderPrBody(makeBasePrBodyInput({ englishDiff: diff }))
    expect(md).toContain('<details>\n<summary>展开查看本次英文正文 Diff（<code>large.md</code>')
    expect(md).toContain(`_……已省略后续 ${diff!.omittedLines} 行，完整历史请点上方「英文单文件提交历史」。_`)
    expect(md.split(REVIEW_TODOS_END_MARKER)).toHaveLength(2)
  })
})

describe('writer-facing review priorities', () => {
  it('renders quoted headings, links, and code as literal evidence inside the review details', () => {
    const sample = makeBasePrBodyInput().reviewTodos[0]
    const body = renderPrBody(makeBasePrBodyInput({
      reviewTodos: [{ ...sample, enAfter: '## Preview\n\n![x](https://example.org/a.png)\n\n```py\nrun()\n```',
        zhCurrent: '单击`开始`。' }],
    }))
    const rendered = new MarkdownIt({ html: true }).render(extractControlledTodoBlock(body))
    expect(rendered).not.toContain('<h2>Preview')
    expect(rendered).not.toContain('<img')
    expect(rendered).toContain('## Preview')
    expect(rendered).toContain('```py')
    expect(rendered).toContain('<code>单击`开始`。</code>')
  })

  it('summarizes the English delta without claiming a change to an unchanged preview label', () => {
    const body = (before: string, after: string) => renderPrBody(makeBasePrBodyInput({
      englishDiff: buildSingleFileEnglishDiff(before, after, 'example.md'), reviewTodos: [],
    })).split('<details>')[0]
    expect(body('API (Public Preview) v1', 'API (Public Preview) v2')).not.toContain('预览标记')
    expect(body('API (Public Preview)', 'API')).toContain('英文移除了预览标记')
    expect(body('API', 'API (Private Preview)')).toContain('英文新增了预览标记')
    expect(body('API (Private Preview)', 'API (Public Preview)')).toContain('英文调整了预览标记')
  })

  it('puts action, evidence, scope and a suggested sentence before technical details and approval', () => {
    const sample = makeBasePrBodyInput().reviewTodos[0]
    const md = renderPrBody(makeBasePrBodyInput({
      sourceChanged: false, draftedUnits: 0,
      reviewTodos: [
        { ...sample, id: 'one', review: { origin: 'model', verdict: 'aligned', reason: '中文已删去公测字样。' } },
        { ...sample, id: 'two', reviewId: 'abc012345678', kind: 'manual-zh-conflict',
          review: { origin: 'rule', check: { rule: 'button-effect', scope: 'related' }, verdict: 'partial', reason: '查看说明被写成升级集群。', suggestion: '单击按钮即可了解功能。' } },
      ],
    }))
    const first = md.split('<details>')[0]
    expect(first).toContain('中文正文未改动')
    expect(first).toContain('🔴 **暂不能合并 · 1 项必须修正**')
    expect(first).toContain('1 处初判已同步')
    expect(first).not.toContain('送译 0')
    expect(first).not.toContain('已同步 2')
    expect(first).not.toContain('abc012345678')
    expect(first).toContain('查看说明被写成升级集群')
    expect(first).toContain('单击按钮即可了解功能。')
    expect(first).not.toMatch(/interstitial-zh|manual-zh-conflict|Approve/)
    expect(md).not.toContain('中文已删去')
    expect(md).toContain('建议修改（未写入）')
    expect(md).not.toContain('--action defer')
    expect(md).not.toContain('--action verified')
    expect(md).toContain('resolve-review --page delete-entities --id abc012345678')
    expect(md).toContain('英文改前')
    expect(md).toContain('英文改后')
    expect(md).toContain('原中文')
    expect(md).toContain('Approve')
  })

  it('summarizes aligned and local examples without individual tasks, guidance or a misleading approval', () => {
    const sample = makeBasePrBodyInput().reviewTodos[0]
    const md = renderPrBody(makeBasePrBodyInput({
      pageTitle: '构建索引', sourceChanged: false, draftedUnits: 0, channelDiffSections: [],
      reviewTodos: [1, 2, 3].map(i => ({ ...sample, id: String(i),
        review: { origin: 'model', verdict: 'aligned', reason: '不应逐条出现。' } })),
    }))
    expect(md).toContain('## 中文翻译审校 · 构建索引')
    expect(md).toContain('**未发现阻塞项 · 请人工审校**')
    expect(md).toContain('3 处初判已同步')
    expect(md).not.toMatch(/不应逐条出现|resolve-review|已批准|可直接合并|interstitial-zh|送译 0/)
    expect(md).toContain('Review changes → Approve → Submit review')
  })

  it('keeps an uncorroborated model conflict advisory and carries a prior blocker before it', () => {
    const sample = makeBasePrBodyInput().reviewTodos[0]
    const input = makeBasePrBodyInput({
      reviewTodos: [{ ...sample, reviewId: '622334445566',
        review: { origin: 'model', verdict: 'source-conflict', reason: '模型推测精度有冲突。' } }],
    })
    const body = renderPrBody(input)
    expect(body).toContain('仅提醒')
    expect(body).not.toContain('暂不能合并')
    const previous = renderPrBody({ ...input, previousFindings: [{
      id: '555666777888', section: 'billing', reason: '请确认精度。', verdict: 'source-conflict',
      origin: 'rule', check: { rule: 'precision', scope: 'changed' },
      observed_en: { sha256: 'a'.repeat(64), commit: 'b'.repeat(40) }, zh_section_sha256: null,
    }] })
    expect(previous).toContain('1 项必须确认')
    expect(previous.indexOf('请确认精度')).toBeLessThan(previous.indexOf('模型推测精度'))
    expect(previous).toContain('--id 555666777888 --action verified')
    expect(previous).not.toContain('--action fixed')
  })

  it('separates rewritten paragraphs from protected prose and identifies missing Chinese headings', () => {
    const sample = makeBasePrBodyInput().reviewTodos[0]
    const md = renderPrBody(makeBasePrBodyInput({
      draftedUnits: 4, reviewTodos: [
        { ...sample, autoApplied: 'drafted', zhCandidate: '新译文' },
        { ...sample, id: 'two', kind: 'heading-rename', zhCurrent: undefined },
        { ...sample, id: 'three', kind: 'code-conflict' },
      ],
    }))
    expect(md).toContain('已起草 4 个翻译单元')
    expect(md).toContain('复核已写入的中文')
    expect(md).toContain('找不到对应的中文小节')
    expect(md).toContain('核对中国站定制代码')
    expect(md).toContain('中英文分段不同')
  })

  it('shows English contradictions with both excerpts and treats provider text as plain text', () => {
    const sample = makeBasePrBodyInput().reviewTodos[0]
    const md = renderPrBody(makeBasePrBodyInput({
      reviewTodos: [{
        ...sample, review: { origin: 'rule', verdict: 'source-conflict',
          reason: '需核实 @team <details> [点击](https://invalid) ' + REVIEW_TODOS_END_MARKER,
          evidence: ['8 decimal places', '10 decimal places'] },
      }],
    }))
    expect(md).toContain('🟠 **暂不能合并 · 1 项必须确认**')
    expect(md).toContain('8 decimal places')
    expect(md).toContain('10 decimal places')
    expect(md).not.toContain('@team')
    expect(md).not.toContain('](https://invalid)')
    expect(md.split(REVIEW_TODOS_END_MARKER)).toHaveLength(2)
  })
})
