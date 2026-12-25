// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { computeThreeWayDiff } from '../core/diff.ts'
import { buildBaselineSections, parseStructuredDocument } from '../core/sections.ts'
import type { BaselineJson } from '../core/types.ts'
import { sha256Hex } from '../core/types.ts'

function parseEn(text: string) {
  const res = parseStructuredDocument({ kind: 'en', text, isAlreadyStripped: true })
  if (!('doc' in res)) throw new Error('EN parse failed')
  return res.doc
}

function parseZh(text: string) {
  const res = parseStructuredDocument({ kind: 'zh', text })
  if (!('doc' in res)) throw new Error('ZH parse failed')
  return res.doc
}

function makeBaseline(enText: string, zhText: string): BaselineJson {
  const enDoc = parseEn(enText)
  const zhDoc = parseZh(zhText)
  return {
    schema_version: 1,
    page_id: 'delete-entities',
    en_baseline: {
      manual: 'guides',
      shared_page: 'delete-entities',
      dev_commit: '1'.repeat(40),
      en_path: 'content/en/guides/delete-entities.md',
      manifest_path: 'generated/en/manifests/shared-pages/guides/delete-entities.json',
      file_sha256: sha256Hex(enText),
      channels: {
        current_sha256: sha256Hex(enText),
        next_sha256: sha256Hex(enText),
      },
    },
    zh_reviewed: {
      source_sha256: sha256Hex(zhText),
      reviewed_pr: 128,
      updated_at: '2026-11-25T08:45:00Z',
    },
    last_notified_en_sha: null,
    sections: buildBaselineSections(enDoc, zhDoc),
  }
}

describe('localized-docs core/diff (3-way diff, byte invariance, ambiguous & interstitial preservation)', () => {
  it('locks unchanged sections and human-edited untouched sections byte-for-byte', () => {
    const baseEn = `# Delete Entities

Overview paragraph.

## Section A\\{#section-a}

Sentence A1.

## Section B\\{#section-b}

Sentence B1.
`
    const newEn = `# Delete Entities

Overview paragraph.

## Section A\\{#section-a}

Sentence A1 (updated).

## Section B\\{#section-b}

Sentence B1.
`
    const curZh = `# 删除 Entity

概述段落。

## 小节 A\\{#section-a}

中文句子 A1。

## 小节 B（人工补充）\\{#section-b}

中文句子 B1，以及人工补充的说明文字   保留空格与格式。
`
    const baseline = makeBaseline(baseEn, `# 删除 Entity\n\n概述段落。\n\n## 小节 A\\{#section-a}\n\n中文句子 A1。\n\n## 小节 B\\{#section-b}\n\n中文句子 B1。\n`)
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline,
    })

    expect(diff.isInitialTranslation).toBe(false)
    expect(diff.hasSubstantiveChanges).toBe(true)
    expect(diff.manualZhDriftDetected).toBe(true)

    const secH1 = diff.sections.find(s => s.anchor === '__h1__')!
    const secA = diff.sections.find(s => s.anchor === 'section-a')!
    const secB = diff.sections.find(s => s.anchor === 'section-b')!

    expect(secH1.status).toBe('unchanged')
    expect(secH1.lockedRawSpan?.raw).toBe('# 删除 Entity\n\n概述段落。\n\n')

    expect(secA.status).toBe('modified')
    expect(secA.blocks.some(b => b.status === 'modified' && b.kind === 'paragraph')).toBe(true)

    expect(secB.status).toBe('unchanged')
    expect(secB.lockedRawSpan?.raw).toContain('中文句子 B1，以及人工补充的说明文字   保留空格与格式。')
  })

  it('preserves interstitial Chinese tips even when unmarked and unedited', () => {
    const baseEn = `# Delete Entities

## Delete Entities by Filtering Conditions\\{#delete-entities-by-filtering-conditions}

Use a filter expression to select the entities to delete.

Submit the delete request with that expression.

\`\`\`python
res = client.delete(collection_name="quick_setup")
\`\`\`
`
    const curZh = `# 删除 Entity

## 按过滤条件删除 Entity\\{#delete-entities-by-filtering-conditions}

使用过滤表达式选中要删除的 Entity。

**提示：** 下方示例中的颜色值仅作演示，请按目标 Collection 中的实际取值替换。

使用该表达式提交删除请求。

\`\`\`python
res = client.delete(collection_name="quick_setup")
\`\`\`
`
    const newEn = `# Delete Entities

## Delete Entities by Filtering Conditions\\{#delete-entities-by-filtering-conditions}

Use a filter expression to select the entities to delete. Check the filter expression before submitting the delete request. Submit the delete request with that expression.

\`\`\`python
res = client.delete(collection_name="quick_setup")
\`\`\`
`
    // 1. Clean (!zhEdited, no explicit <!-- zh-only -->): the extra Chinese tip still needs a decision
    const cleanDiff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })
    const cleanSec = cleanDiff.sections.find(s => s.anchor === 'delete-entities-by-filtering-conditions')!
    expect(cleanSec.lockedRawSpan?.raw).toContain('颜色值仅作演示')
    const cleanTodo = cleanDiff.todos.find(t => t.sectionAnchor === 'delete-entities-by-filtering-conditions')!
    expect(cleanTodo.autoApplied).toBeUndefined()
    expect(cleanTodo.review?.check?.rule).toBe('prose-loss')
    expect(cleanTodo.enBefore).toContain('Use a filter expression')
    expect(cleanTodo.enAfter).toContain('Check the filter expression')
    expect(cleanTodo.zhCurrent).toContain('颜色值仅作演示')

    // 2. Explicit <!-- zh-only --> marker preserves ZH verbatim and emits manual interstitial-zh todo
    const markedZh = curZh.replace(
      '**提示：**',
      '<!-- zh-only -->\n\n**提示：**',
    )
    const markedDiff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(markedZh),
      baseline: makeBaseline(baseEn, markedZh),
    })
    const markedSec = markedDiff.sections.find(s => s.anchor === 'delete-entities-by-filtering-conditions')!
    expect(markedSec.blocks.some(b => b.status === 'ambiguous')).toBe(true)
    const ambiguousBlocks = markedSec.blocks.filter(b => b.status === 'ambiguous')
    expect(ambiguousBlocks.map(b => b.curZh?.raw).join('\n')).toContain(
      '**提示：** 下方示例中的颜色值仅作演示，请按目标 Collection 中的实际取值替换。',
    )
    const markedTodo = markedDiff.todos.find(t => t.kind === 'interstitial-zh')!
    expect(markedTodo.autoApplied).toBeUndefined()
    expect(markedTodo.zhCurrent).toContain('颜色值仅作演示')
  })

  it('handles dual-channel delete-entities (<NextChannel action="exclude|include">): keeps Prod ZH + interstitial tip verbatim and drafts NEXT block + ReviewTodo', () => {
    const baseEn = `# Delete Entities

## Delete Entities by Filtering Conditions\\{#delete-entities-by-filtering-conditions}

Use a filter expression to select the entities to delete.

Submit the delete request with that expression.
`
    const curZh = `# 删除 Entity

## 按过滤条件删除 Entity\\{#delete-entities-by-filtering-conditions}

使用过滤表达式选中要删除的 Entity。

**提示：** 下方示例中的颜色值仅作演示，请按目标 Collection 中的实际取值替换。

使用该表达式提交删除请求。
`
    const newEn = `# Delete Entities

## Delete Entities by Filtering Conditions\\{#delete-entities-by-filtering-conditions}

<NextChannel action="exclude">

Use a filter expression to select the entities to delete.

Submit the delete request with that expression.

</NextChannel>

<NextChannel action="include">

Use a filter expression to select the entities to delete. Check the filter expression before submitting the delete request. Submit the delete request with that expression.

</NextChannel>
`
    const baseline = makeBaseline(baseEn, curZh)
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline,
    })

    const sec = diff.sections.find(s => s.anchor === 'delete-entities-by-filtering-conditions')!
    expect(sec.status).toBe('modified')
    // All 3 Prod ZH paragraphs remain unchanged (locked)
    const unchangedZh = sec.blocks.filter(b => b.status === 'unchanged' && b.curZh)
    expect(unchangedZh.map(b => b.curZh?.raw).join('\n')).toContain('颜色值仅作演示')
    // NEXT paragraph is added for bounded LLM drafting
    expect(sec.blocks.some(b => b.status === 'added' && b.channel === 'next' && b.kind === 'paragraph')).toBe(true)
    // Interstitial todo emitted for reviewer decision on NEXT placement
    expect(diff.todos.some(t => t.kind === 'interstitial-zh')).toBe(true)
  })

  it('preserves ZH section verbatim and emits heading-rename ReviewTodo when anchor changes', () => {
    const baseEn = `# Title

## Old Section\\{#old-section}

Shared sentence.
`
    const newEn = `# Title

## Renamed Section\\{#renamed-section}

Shared sentence.
`
    const curZh = `# 标题

## 旧小节标题\\{#old-section}

原有中文句子。
`
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })

    const ambSec = diff.sections.find(s => s.anchor === 'old-section')!
    expect(ambSec.status).toBe('ambiguous')
    expect(ambSec.lockedRawSpan?.raw).toContain('## 旧小节标题\\{#old-section}')
    expect(diff.todos.some(t => t.kind === 'heading-rename')).toBe(true)
  })

  it('preserves ZH-only sections verbatim without emitting removal', () => {
    const baseEn = `# Title

## First\\{#first}

First EN.
`
    const newEn = `# Title

## First\\{#first}

First EN updated.
`
    const curZh = `# 标题

## First\\{#first}

第一段中文。

## 中国站补充说明\\{#zh-only-note}

此处仅在中国站文档展示。
`
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })

    const zhOnly = diff.sections.find(s => s.anchor === 'zh-only-note')!
    expect(zhOnly.status).toBe('zh-only-preserved')
    expect(zhOnly.lockedRawSpan?.raw).toContain('此处仅在中国站文档展示。')
  })

  it('preserves ZH-only code block alongside an EN code block in the same section', () => {
    const baseEn = `# Title

## Connect\\{#connect}

Intro.

\`\`\`python
print("en")
\`\`\`
`
    const newEn = `# Title

## Connect\\{#connect}

Intro updated.

\`\`\`python
print("en-v2")
\`\`\`
`
    const curZh = `# 标题

## 连接\\{#connect}

简介。

\`\`\`bash
# 中国站独有前置命令
export ZILLIZ_REGION=cn-hangzhou
\`\`\`

\`\`\`python
print("en")
\`\`\`
`
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })

    const sec = diff.sections.find(s => s.anchor === 'connect')!
    expect(sec.status).toBe('modified')
    const zhOnlyCode = sec.blocks.find(b => b.kind === 'code' && b.status === 'zh-only-preserved')
    expect(zhOnlyCode).toBeDefined()
    expect(zhOnlyCode?.curZh?.raw).toContain('export ZILLIZ_REGION=cn-hangzhou')
    const syncedCode = sec.blocks.find(b => b.kind === 'code' && b.status === 'modified')
    expect(syncedCode?.newEn?.raw).toContain('print("en-v2")')
  })

  it('locks curZh section verbatim without emitting empty <NextChannel> when ambiguous merge wraps prose in <NextChannel action="include"> without exclude copy', () => {
    const baseEn = `# MergeNext

## Steps\\{#steps}

Step 1 original.

Step 2 original.
`
    const curZh = `# MergeNext

## 步骤\\{#steps}

第一步原文。

**提示：** 中文独有夹层提示。

第二步原文。
`
    const newEn = `# MergeNext

## Steps\\{#steps}

<NextChannel action="include">

Step 1 and Step 2 merged into one step.

</NextChannel>
`
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })

    const sec = diff.sections.find(s => s.anchor === 'steps')!
    expect(sec.status).toBe('ambiguous')
    expect(sec.lockedRawSpan?.raw).toContain('**提示：** 中文独有夹层提示。')
    expect(sec.blocks.some(b => b.status === 'added' && (b.kind === 'channel-open' || b.kind === 'channel-close'))).toBe(false)
    const todo = diff.todos.find(t => t.sectionAnchor === 'steps')
    expect(todo).toBeDefined()
    expect(todo?.enAfter).toContain('<NextChannel action="include">')
    expect(todo?.enAfter).toContain('Step 1 and Step 2 merged into one step.')
  })

  it('orders ZH-only section before a renamed EN section in diff.sections', () => {
    const baseEn = `# Title

## First\\{#first}

First.

## Old Name\\{#old-name}

Body.
`
    const newEn = `# Title

## First\\{#first}

First.

## New Name\\{#new-name}

Body.
`
    const curZh = `# 标题

## 第一节\\{#first}

第一段。

## 中国站独有前置小节\\{#zh-before-rename}

前置内容。

## 旧名\\{#old-name}

正文。
`
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })

    expect(diff.sections.map(s => s.anchor)).toEqual([
      '__h1__',
      'first',
      'zh-before-rename',
      'old-name',
    ])
  })

  it('aligns same-language code blocks by content when EN deletes block 1 of 2 (1D & 1E)', () => {
    const baseEn = `# Title

## Connect\\{#connect}

Intro.

\`\`\`python
print("block-1-en")
\`\`\`

\`\`\`python
# block 2 keep unchanged
client = 1
\`\`\`
`
    const newEn = `# Title

## Connect\\{#connect}

Intro.

\`\`\`python
# block 2 keep unchanged
client = 1
\`\`\`
`

    // 1D: B1 customized, B2 uncustomized, EN deletes B1 and keeps B2
    const curZh1D = `# 标题

## 连接\\{#connect}

简介。

\`\`\`python
# 中国站定制 block 1
uri = "https://in01-cn.zillizcloud.com.cn"
\`\`\`

\`\`\`python
# block 2 keep unchanged
client = 1
\`\`\`
`
    const baseline1D = makeBaseline(baseEn, curZh1D)
    baseline1D.sections[1].code_blocks[0].customized_for_zh = true

    const diff1D = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh1D),
      baseline: baseline1D,
    })
    const sec1D = diff1D.sections.find(s => s.anchor === 'connect')!
    const codeBlocks1D = sec1D.blocks.filter(b => b.kind === 'code')
    expect(codeBlocks1D).toHaveLength(2)
    expect(codeBlocks1D[0].status).toBe('removed')
    expect(codeBlocks1D[0].curZh?.raw).toContain('# 中国站定制 block 1')
    expect(codeBlocks1D[1].status).toBe('unchanged')
    expect(codeBlocks1D[1].curZh?.raw).toContain('client = 1')
    expect(diff1D.todos.some(t => t.kind === 'ambiguous-merge')).toBe(false)

    // 1E: B1 uncustomized deleted by EN, B2 customized kept by EN
    const curZh1E = `# 标题

## 连接\\{#connect}

简介。

\`\`\`python
print("block-1-en")
\`\`\`

\`\`\`python
# 中国站定制 block 2 (kept by EN)
uri = "https://in01-cn.zillizcloud.com.cn"
\`\`\`
`
    const baseline1E = makeBaseline(baseEn, curZh1E)
    baseline1E.sections[1].code_blocks[1].customized_for_zh = true

    const diff1E = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh1E),
      baseline: baseline1E,
    })
    const sec1E = diff1E.sections.find(s => s.anchor === 'connect')!
    const codeBlocks1E = sec1E.blocks.filter(b => b.kind === 'code')
    expect(codeBlocks1E).toHaveLength(2)
    expect(codeBlocks1E[0].status).toBe('removed')
    expect(codeBlocks1E[0].curZh?.raw).toContain('print("block-1-en")')
    expect(codeBlocks1E[1].status).toBe('unchanged')
    expect(codeBlocks1E[1].curZh?.raw).toContain('# 中国站定制 block 2 (kept by EN)')
  })

  it('preserves ZH-only code block placed BEFORE same-language EN code block when EN deletes or modifies (1F & 1H)', () => {
    const baseEn = `# Title

## Connect\\{#connect}

Intro.

\`\`\`python
val = 1
\`\`\`
`
    const curZh = `# 标题

## 连接\\{#connect}

简介。

\`\`\`python
zh_extra = "cn-only"
\`\`\`

\`\`\`python
val = 1
\`\`\`
`
    const baseline = makeBaseline(baseEn, curZh)

    // 1F: EN deletes val = 1
    const newEnDelete = `# Title

## Connect\\{#connect}

Intro.
`
    const diff1F = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEnDelete),
      curZh: parseZh(curZh),
      baseline,
    })
    const sec1F = diff1F.sections.find(s => s.anchor === 'connect')!
    const codes1F = sec1F.blocks.filter(b => b.kind === 'code')
    expect(codes1F).toHaveLength(2)
    expect(codes1F[0].status).toBe('zh-only-preserved')
    expect(codes1F[0].curZh?.raw).toContain('zh_extra = "cn-only"')
    expect(codes1F[1].status).toBe('removed')
    expect(codes1F[1].curZh?.raw).toContain('val = 1')

    // 1H: EN modifies val = 1 -> val = 2
    const newEnMod = `# Title

## Connect\\{#connect}

Intro.

\`\`\`python
val = 2
\`\`\`
`
    const diff1H = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEnMod),
      curZh: parseZh(curZh),
      baseline,
    })
    const sec1H = diff1H.sections.find(s => s.anchor === 'connect')!
    const codes1H = sec1H.blocks.filter(b => b.kind === 'code')
    expect(codes1H).toHaveLength(2)
    expect(codes1H[0].status).toBe('zh-only-preserved')
    expect(codes1H[0].curZh?.raw).toContain('zh_extra = "cn-only"')
    expect(codes1H[1].status).toBe('modified')
    expect(codes1H[1].newEn?.raw).toContain('val = 2')
    expect(codes1H[1].curZh?.raw).toContain('val = 1')
  })

  it('does not wrap human-edited curZh in added <NextChannel action="include"> on 1:1 manual-zh-conflict (2D)', () => {
    const baseEn = `# ZhEdited2D

## Steps\\{#steps}

Step 1 original.
`
    const reviewedZh = `# ZhEdited2D

## 步骤\\{#steps}

第一步原译文。
`
    const humanEditedZh = `# ZhEdited2D

## 步骤\\{#steps}

第一步人工精修（现网可见）。
`
    const newEn = `# ZhEdited2D

## Steps\\{#steps}

<NextChannel action="include">

Step 1 updated in NEXT.

</NextChannel>
`
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(humanEditedZh),
      baseline: makeBaseline(baseEn, reviewedZh),
    })

    const sec = diff.sections.find(s => s.anchor === 'steps')!
    expect(sec.status).toBe('manual-zh-conflict')
    expect(sec.lockedRawSpan?.raw).toContain('第一步人工精修（现网可见）。')
    expect(sec.lockedRawSpan?.raw).not.toContain('<NextChannel')
    expect(sec.blocks.some(b => b.kind === 'channel-open' || b.kind === 'channel-close')).toBe(false)
    const todo = diff.todos.find(t => t.kind === 'manual-zh-conflict')
    expect(todo).toBeDefined()
    expect(todo?.enAfter).toContain('<NextChannel action="include">')
    expect(todo?.enAfter).toContain('Step 1 updated in NEXT.')
    expect(todo?.zhCurrent).toBe('第一步人工精修（现网可见）。')
  })

  it('aligns equivalent code-fence language aliases (c++ vs cpp) without duplicating code blocks', () => {
    const baseEn = `# String Field

## Set index params\\{#set-index-params}

Refer to [Index Explained](./indexes).

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"C++","value":"c++"}]}>
<TabItem value='python'>

\`\`\`python
index_params.add_index(field_name="varchar_field1", index_type="AUTOINDEX")
\`\`\`

</TabItem>
<TabItem value='c++'>

\`\`\`cpp
std::vector<milvus::IndexDesc> indexes = {
    milvus::IndexDesc("varchar_field1", "varchar_index", milvus::IndexType::AUTOINDEX)
};
\`\`\`

</TabItem>
</Tabs>
`
    const newEnProseOnly = baseEn.replace('./indexes', './autoindex-explained')
    const curZh = `# 字符串字段

## 设置索引参数\\{#set-index-params}

请参考 [索引说明](./indexes)。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"C++","value":"c++"}]}>
<TabItem value='python'>

\`\`\`python
index_params.add_index(field_name="varchar_field1", index_type="AUTOINDEX")
\`\`\`

</TabItem>
<TabItem value='c++'>

\`\`\`c++
std::vector<milvus::IndexDesc> indexes = {
    milvus::IndexDesc("varchar_field1", "varchar_index", milvus::IndexType::AUTOINDEX)
};
\`\`\`

</TabItem>
</Tabs>
`
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEnProseOnly),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })

    const sec = diff.sections.find(s => s.anchor === 'set-index-params')!
    const cppBlocks = sec.blocks.filter(
      b => b.kind === 'code' && (b.newEn?.tabValue ?? b.curZh?.tabValue) === 'c++',
    )
    expect(cppBlocks).toHaveLength(1)
    expect(cppBlocks[0].status).toBe('unchanged')
    expect(cppBlocks[0].curZh?.code?.lang).toBe('c++')
    expect(cppBlocks[0].newEn?.code?.lang).toBe('cpp')

    // When EN cpp code actually changes, the paired ZH c++ block is marked modified (in-place), not added+preserved.
    const newEnCodeChanged = baseEn.replace('milvus::IndexType::AUTOINDEX', 'milvus::IndexType::INVERTED')
    const diffCodeChanged = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEnCodeChanged),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })
    const secChanged = diffCodeChanged.sections.find(s => s.anchor === 'set-index-params')!
    const cppBlocksChanged = secChanged.blocks.filter(
      b => b.kind === 'code' && (b.newEn?.tabValue ?? b.curZh?.tabValue) === 'c++',
    )
    expect(cppBlocksChanged).toHaveLength(1)
    expect(cppBlocksChanged[0].status).toBe('modified')
    expect(cppBlocksChanged[0].curZh?.code?.lang).toBe('c++')
    expect(cppBlocksChanged[0].newEn?.code?.body).toContain('INVERTED')
  })

  it('keeps distinct Zilliz tab languages bash (cURL) and shell (Zilliz CLI) separate during alignment', () => {
    const baseEn = `# Query

## Example\\{#example}

<Tabs groupId="code" defaultValue='bash' values={[{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='bash'>

\`\`\`bash
curl -X POST https://example.com
\`\`\`

</TabItem>
<TabItem value='shell'>

\`\`\`shell
zilliz collection query --collection-name demo
\`\`\`

</TabItem>
</Tabs>
`
    const newEn = baseEn.replace('demo', 'demo_v2')
    const curZh = `# 查询

## 示例\\{#example}

<Tabs groupId="code" defaultValue='bash' values={[{"label":"cURL","value":"bash"},{"label":"Zilliz CLI","value":"shell"}]}>
<TabItem value='bash'>

\`\`\`bash
curl -X POST https://example.com
\`\`\`

</TabItem>
<TabItem value='shell'>

\`\`\`shell
zilliz collection query --collection-name demo
\`\`\`

</TabItem>
</Tabs>
`
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })

    const sec = diff.sections.find(s => s.anchor === 'example')!
    const codeBlocks = sec.blocks.filter(b => b.kind === 'code')
    expect(codeBlocks).toHaveLength(2)
    expect(codeBlocks.find(b => (b.newEn?.tabValue ?? b.curZh?.tabValue) === 'bash')?.status).toBe('unchanged')
    expect(codeBlocks.find(b => (b.newEn?.tabValue ?? b.curZh?.tabValue) === 'shell')?.status).toBe('modified')
  })

  it('ignores blank lines between unchanged blocks of an unmapped EN section', () => {
    const baseEn = '# Cluster\n\n## Prerequisites\\{#prerequisites}\n\nEnsure:\n\n\n- Register.\n\n- Get access.\n\n'
    const curZh = '# 集群\n\n## 注意事项\\{#considerations}\n\n保留中文人工补充。\n'
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(baseEn.replace('Ensure:\n\n\n', 'Ensure:\n\n').trimEnd() + '\n'),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })

    expect(diff.todos).toEqual([])
    expect(diff.sections.map(s => s.anchor)).toEqual(['__h1__', 'considerations'])
    expect(diff.sections[1].lockedRawSpan?.raw).toContain('保留中文人工补充。')
  })

  it.each([
    ['NEXT text', '<NextChannel action="include">\n\nOld limit.\n\n</NextChannel>', 'Old', 'New'],
    ['code whitespace', '```text\nfirst\nsecond\n```', 'first\n', 'first\n\n'],
  ])('still flags %s changes in an unmapped EN section', (_, body, before, after) => {
    const baseEn = '# Cluster\n\n## Setup\\{#setup}\n\n' + body + '\n'
    const curZh = '# 集群\n\n## 使用说明\\{#instructions}\n\n中文手工维护。\n'
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(baseEn.replace(before, after)),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })

    expect(diff.todos.map(t => t.id)).toEqual(['legacy-anchor-mismatch:setup'])
    expect(diff.sections.some(s => s.anchor === 'setup')).toBe(false)
  })

  it('does not duplicate sections when legacy ZH uses a different anchor for an existing EN section', () => {
    const baseEn = `# Create Collection

## Overview\\{#overview}

Original overview.

## Create a Collection\\{#create-a-collection}

Create collection body v1.
`
    const curZh = `# 创建 Collection

## 概述\\{#overview}

原始概述。

## 创建 Collection\\{#create-collection}

创建 Collection 旧中文正文。
`
    // 1) EN edits only #overview; untouched #create-a-collection must NOT be duplicated.
    const newEnOtherSec = baseEn.replace('Original overview.', 'Updated overview.')
    const diffOther = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEnOtherSec),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })
    expect(diffOther.sections.some(s => s.anchor === 'create-a-collection')).toBe(false)
    expect(diffOther.sections.some(s => s.anchor === 'create-collection' && s.status === 'zh-only-preserved')).toBe(true)
    expect(diffOther.todos).toHaveLength(0)

    // 2) EN edits #create-a-collection while legacy ZH has #create-collection:
    // must NOT silently insert a duplicate 'added' chapter; must emit blocking heading-rename ReviewTodo.
    const newEnMismatchedSec = baseEn.replace('Create collection body v1.', 'Create collection body v2.')
    const diffMismatched = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEnMismatchedSec),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })
    expect(diffMismatched.sections.some(s => s.anchor === 'create-a-collection' && s.status === 'added')).toBe(false)
    expect(diffMismatched.sections.some(s => s.anchor === 'create-collection' && s.status === 'zh-only-preserved')).toBe(true)
    expect(diffMismatched.hasSubstantiveChanges).toBe(true)
    expect(diffMismatched.todos.some(t => t.kind === 'heading-rename' && t.sectionAnchor === 'create-a-collection')).toBe(true)
  })

  it('preserves moved ZH sections verbatim with ReviewTodo during NextChannel promotion instead of deleting or duplicating', () => {
    const baseEn = `# Index StructArray

## Before you begin\\{#before-you-begin}

Intro.

## Create vector indexes\\{#create-vector-indexes}

Vector index prod.

## Create scalar indexes\\{#create-scalar-indexes}

Scalar index prod.

## Index metric compatibility\\{#index-metric-compatibility}

Compatibility table.

### EmbeddingList search\\{#embeddinglist-search}

EmbeddingList details.

### Element-level search\\{#element-level-search}

Element-level details.

## Create vector indexes\\{#create-vector-indexes-next}

Vector index next.

## Create scalar indexes\\{#create-scalar-indexes-next}

Scalar index next.

## Verify indexes\\{#verify-indexes}

Verify steps.
`
    const newEn = `# Index StructArray

## Before you begin\\{#before-you-begin}

Intro.

## Index metric compatibility\\{#index-metric-compatibility}

Compatibility table.

### EmbeddingList search\\{#embeddinglist-search}

EmbeddingList details.

### Element-level search\\{#element-level-search}

Element-level details.

## Create vector indexes\\{#create-vector-indexes}

Vector index promoted.

## Create scalar indexes\\{#create-scalar-indexes}

Scalar index promoted.

## Verify indexes\\{#verify-indexes}

Verify steps.
`
    const curZh = `# 为 StructArray 创建索引

## 开始之前\\{#before-you-begin}

简介。

## 创建向量索引\\{#create-vector-indexes}

向量索引正文。

## 创建标量索引\\{#create-scalar-indexes}

标量索引正文。

## 索引度量兼容性\\{#index-metric-compatibility}

兼容性表。

### EmbeddingList Search\\{#embeddinglist-search}

EmbeddingList 说明。

### Element-level Search\\{#element-level-search}

Element-level 说明。

## 验证索引\\{#verify-indexes}

验证步骤。
`
    const baseline = makeBaseline(baseEn, curZh)

    // 1. Clean (!zhEdited): retires old position and re-drafts promoted section at new position with 1 confirmation todo
    const cleanDiff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline,
    })
    const activeVec = cleanDiff.sections.filter(s => s.anchor === 'create-vector-indexes' && s.status !== 'removed')
    const activeScalar = cleanDiff.sections.filter(s => s.anchor === 'create-scalar-indexes' && s.status !== 'removed')
    expect(activeVec).toHaveLength(1)
    expect(activeScalar).toHaveLength(1)
    expect(activeVec[0].status).toBe('added')
    expect(activeScalar[0].status).toBe('added')
    expect(cleanDiff.todos.find(t => t.sectionAnchor === 'create-vector-indexes')?.autoApplied).toBe('drafted')
    expect(cleanDiff.todos.find(t => t.sectionAnchor === 'create-scalar-indexes')?.autoApplied).toBe('drafted')

    // A move is safe only when the replacement still has room for the existing text.
    const extra = curZh.replace('向量索引正文。', '向量索引正文。\n\n中国站独有的限制。')
    const protectedMove = computeThreeWayDiff({
      baseEn: parseEn(baseEn), newEn: parseEn(newEn), curZh: parseZh(extra), baseline: makeBaseline(baseEn, extra),
    })
    const kept = protectedMove.sections.filter(s => s.anchor === 'create-vector-indexes')
    expect(kept).toHaveLength(1)
    expect(kept[0].lockedRawSpan?.raw).toContain('中国站独有的限制。')
    expect(protectedMove.todos.filter(t => t.review?.check?.rule === 'prose-loss')).toHaveLength(1)

    // 2. Human-edited (zhEdited): preserves moved ZH sections verbatim without deleting or duplicating
    const editedZh = curZh
      .replace('向量索引正文。', '向量索引中国站人工修订正文。')
      .replace('标量索引正文。', '标量索引中国站人工修订正文。')
    const editedDiff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(editedZh),
      baseline,
    })
    const vecPlans = editedDiff.sections.filter(s => s.anchor === 'create-vector-indexes')
    const scalarPlans = editedDiff.sections.filter(s => s.anchor === 'create-scalar-indexes')
    expect(vecPlans).toHaveLength(1)
    expect(scalarPlans).toHaveLength(1)
    expect(vecPlans[0].status).toBe('ambiguous')
    expect(scalarPlans[0].status).toBe('ambiguous')
    expect(vecPlans[0].lockedRawSpan?.raw).toContain('向量索引中国站人工修订正文。')
    expect(scalarPlans[0].lockedRawSpan?.raw).toContain('标量索引中国站人工修订正文。')
    expect(editedDiff.sections.some(s => s.status === 'removed' && (s.anchor === 'create-vector-indexes' || s.anchor === 'create-scalar-indexes'))).toBe(false)
    expect(editedDiff.todos.find(t => t.sectionAnchor === 'create-vector-indexes')?.autoApplied).toBeUndefined()
    expect(editedDiff.todos.find(t => t.sectionAnchor === 'create-scalar-indexes')?.autoApplied).toBeUndefined()
  })

  it('does not emit empty <Admonition> shells when an unchanged EN <Admonition> gap was absent from legacy curZh', () => {
    const baseEn = `# Manage Collections

## Create Schema\\{#create-schema}

Intro sentence.

\`\`\`python
schema_v1()
\`\`\`

<Admonition type="info" icon="📘" title="Notes">

Use a colon-separated username and password.

</Admonition>
`
    const newEn = `# Manage Collections

## Create Schema\\{#create-schema}

Intro sentence.

\`\`\`python
schema_v2()
\`\`\`

<Admonition type="info" icon="📘" title="Notes">

Use a colon-separated username and password.

</Admonition>
`
    const curZh = `# 管理 Collection

## 创建 Schema\\{#create-schema}

简介句子。

\`\`\`python
schema_v1()
\`\`\`
`
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })

    const sec = diff.sections.find(s => s.anchor === 'create-schema')!
    expect(sec.status).toBe('modified')
    const addedAdmonitions = sec.blocks.filter(
      b => b.status === 'added' && b.kind === 'jsx-tag' && b.newEn?.raw.includes('Admonition'),
    )
    expect(addedAdmonitions).toHaveLength(0)
  })

  it('emits both <Admonition> tags and inner prose when EN promotes a <NextChannel action="include"> Admonition absent from curZh', () => {
    const baseEn = `# Filtering

## Logical operators\\{#logical-operators}

Logical operators combine multiple conditions.

<NextChannel action="include">

<Admonition type="info" icon="📘" title="Notes">

Each condition can use its own eligible index or scan path.

</Admonition>

</NextChannel>
`
    const newEn = `# Filtering

## Logical operators\\{#logical-operators}

Logical operators combine multiple conditions.

<Admonition type="info" icon="📘" title="Notes">

Each condition can use its own eligible index or scan path.

</Admonition>
`
    const curZh = `# 过滤

## 逻辑操作符\\{#logical-operators}

逻辑操作符用于组合多个条件。
`
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })

    const sec = diff.sections.find(s => s.anchor === 'logical-operators')!
    expect(sec.status).toBe('modified')
    const added = sec.blocks.filter(b => b.status === 'added')
    expect(added.map(b => b.kind)).toEqual(['jsx-tag', 'paragraph', 'jsx-tag'])
    expect(added[0].newEn?.raw).toContain('<Admonition')
    expect(added[1].newEn?.raw).toContain('Each condition can use its own eligible index')
    expect(added[2].newEn?.raw).toBe('</Admonition>')
  })

  it('interleaves added <Admonition> wrapper around an existing second paragraph in place without emitting an empty shell', () => {
    const baseEn = `# Doc

## Details\\{#details}

First paragraph.

Second paragraph.
`
    const newEn = `# Doc

## Details\\{#details}

First paragraph.

<Admonition type="info" icon="📘" title="Notes">

Second paragraph.

</Admonition>
`
    const curZh = `# 文档

## 详情\\{#details}

第一段。

第二段。
`
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })

    const sec = diff.sections.find(s => s.anchor === 'details')!
    const bodyKinds = sec.blocks.slice(1).map(b => `${b.status}:${b.kind}`)
    expect(bodyKinds).toEqual([
      'unchanged:paragraph',
      'added:jsx-tag',
      'unchanged:paragraph',
      'added:jsx-tag',
    ])
  })

  it('trims unchanged prefix/table and protects both trailing paragraphs during a 2->1 merge', () => {
    const baseEn = `# Filtering

## Vector NULL\\{#vector-null}

Lead-in paragraph.

| Expr | Hits |
| --- | --- |
| a | 1 |

First trailing paragraph.

Second trailing paragraph.
`
    const newEn = `# Filtering

## Vector NULL\\{#vector-null}

Lead-in paragraph.

| Expr | Hits |
| --- | --- |
| a | 1 |

Merged single trailing paragraph.
`
    const curZh = `# 过滤

## 向量 NULL\\{#vector-null}

导语段落。

| 表达式 | 命中 |
| --- | --- |
| a | 1 |

第一段结尾说明。

第二段结尾说明。
`
    const baseline = makeBaseline(baseEn, curZh)

    // 1. Clean (!zhEdited): prefix (lead-in + table) stays unchanged; both trailing paragraphs are preserved
    const cleanDiff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline,
    })
    const cleanSec = cleanDiff.sections.find(s => s.anchor === 'vector-null')!
    expect(cleanSec.status).toBe('ambiguous')
    expect(cleanSec.blocks.slice(1).map(b => b.status)).toEqual(['unchanged', 'unchanged', 'ambiguous', 'ambiguous'])
    const cleanTodo = cleanDiff.todos.find(t => t.sectionAnchor === 'vector-null')!
    expect(cleanTodo.kind).toBe('ambiguous-merge')
    expect(cleanTodo.review?.check?.rule).toBe('prose-loss')
    expect(cleanTodo.zhCurrent).toBe('第一段结尾说明。\n\n第二段结尾说明。')
    expect(cleanTodo.enBefore).toContain('First trailing paragraph.')
    expect(cleanTodo.enBefore).toContain('Second trailing paragraph.')
    expect(cleanTodo.enBefore).not.toContain('Lead-in paragraph.')
    expect(cleanTodo.enBefore).not.toContain('| Expr |')
    expect(cleanTodo.enAfter).toBe('Merged single trailing paragraph.')

    // 2. Human-edited (zhEdited): must NOT auto-draft; locks curZh verbatim while still trimming prefix noise from todo
    const editedZh = curZh.replace('第一段结尾说明。', '第一段人工精修说明。')
    const editedDiff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(editedZh),
      baseline,
    })
    const editedSec = editedDiff.sections.find(s => s.anchor === 'vector-null')!
    expect(editedSec.status).toBe('ambiguous')
    expect(editedSec.blocks.some(b => b.status === 'modified')).toBe(false)
    const editedTodo = editedDiff.todos.find(t => t.sectionAnchor === 'vector-null')!
    expect(editedTodo.kind).toBe('ambiguous-merge')
    expect(editedTodo.restructuredBlockIds).toBeUndefined()
    expect(editedTodo.enBefore).not.toContain('| Expr |')
    expect(editedTodo.zhCurrent).toContain('第一段人工精修说明。')
  })

  it('requires a decision on 1->0 paragraph deletion even when Chinese was never edited', () => {
    const baseEn = `# Filtering

## Range\\{#range}

Use range operators.

This is useful when you want to check for membership in a list of values.
`
    const newEn = `# Filtering

## Range\\{#range}

Use range operators.
`
    const curZh = `# 过滤

## 范围\\{#range}

使用范围操作符。

需要检查某个值是否属于值列表时，这种方法非常有用。
`
    const baseline = makeBaseline(baseEn, curZh)

    // 1. Clean (!zhEdited): preserve the paragraph while confirming deletion
    const cleanDiff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline,
    })
    const cleanSec = cleanDiff.sections.find(s => s.anchor === 'range')!
    expect(cleanSec.status).toBe('ambiguous')
    expect(cleanSec.blocks.slice(1).map(b => `${b.status}:${b.kind}`)).toEqual([
      'unchanged:paragraph',
      'ambiguous:paragraph',
    ])
    const cleanTodo = cleanDiff.todos.find(t => t.sectionAnchor === 'range')!
    expect(cleanTodo.kind).toBe('en-deleted')
    expect(cleanTodo.review?.check?.rule).toBe('prose-loss')
    expect(cleanTodo.enBefore).toBe('This is useful when you want to check for membership in a list of values.')
    expect(cleanTodo.enAfter).toBe('')
    expect(cleanTodo.zhCurrent).toBe('需要检查某个值是否属于值列表时，这种方法非常有用。')

    // 2. Human-edited (zhEdited): preserves curZh verbatim and asks reviewer to confirm deletion
    const editedZh = curZh.replace('这种方法非常有用。', '这种方法在中国站场景下非常有用。')
    const editedDiff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(editedZh),
      baseline,
    })
    const editedSec = editedDiff.sections.find(s => s.anchor === 'range')!
    expect(editedSec.status).toBe('ambiguous')
    expect(editedSec.blocks.some(b => b.status === 'removed')).toBe(false)
    const editedTodo = editedDiff.todos.find(t => t.sectionAnchor === 'range')!
    expect(editedTodo.kind).toBe('en-deleted')
    expect(editedTodo.title).toContain('请确认中文是否同步删除')
    expect(editedTodo.zhCurrent).toContain('中国站场景下非常有用')
  })

  it('adds byte-identical sections promoted from <NextChannel action="include"> to shared even when curZh has unrelated legacy sections', () => {
    const baseEn = `# BITMAP

## Overview\\{#overview}

<NextChannel action="exclude">

Old overview prose.

</NextChannel>

<NextChannel action="include">

{/* Preserve published links */}

<a id="limits"></a>

### Index targets and filters\\{#index-targets-and-filters}

Supported targets table.

### Memory considerations\\{#memory-considerations}

Memory formula.

### How BITMAP works\\{#how-bitmap-works}

Short example.

</NextChannel>

## Drop an index\\{#drop-an-index}

Drop it.
`
    const newEn = `# BITMAP

## Overview\\{#overview}

{/* Preserve published links */}

<a id="limits"></a>

### Index targets and filters\\{#index-targets-and-filters}

Supported targets table.

### Memory considerations\\{#memory-considerations}

Memory formula.

### How BITMAP works\\{#how-bitmap-works}

Short example.

## Drop an index\\{#drop-an-index}

Drop it.
`
    const curZh = `# BITMAP

## 概述\\{#overview}

旧版概览说明第一段。

旧版概览说明第二段。

## 删除索引\\{#drop-an-index}

删除索引。

## 历史遗留锚点\\{#legacy-extra}

中文历史保留章节。
`
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })

    const addedAnchors = diff.sections.filter(s => s.status === 'added').map(s => s.anchor)
    expect(addedAnchors).toEqual([
      'index-targets-and-filters',
      'memory-considerations',
      'how-bitmap-works',
    ])
    expect(diff.todos.some(t => t.id.startsWith('legacy-anchor-mismatch:'))).toBe(false)

    // Promoting new sections must not hide a loss in the old overview.
    const overviewSec = diff.sections.find(s => s.anchor === 'overview')!
    expect(overviewSec.status).toBe('modified')
    expect(overviewSec.blocks.filter(b => b.status === 'ambiguous').map(b => b.curZh?.raw)).toEqual([
      '旧版概览说明第一段。', '旧版概览说明第二段。',
    ])
    expect(overviewSec.blocks.filter(b => b.status === 'added' && b.kind === 'html-comment')).toHaveLength(2)
    const overviewTodo = diff.todos.find(t => t.sectionAnchor === 'overview')!
    expect(overviewTodo.kind).toBe('en-deleted')
    expect(overviewTodo.review?.check?.rule).toBe('prose-loss')
    expect(overviewTodo.enAfter).toBe('')
  })

  it('preserves ZH-only <Admonition> wrappers during fallback and excludes <Tabs>/code and old UAT prose from prose ReviewTodos', () => {
    const baseEn = `# BITMAP

## Create a bitmap index\\{#create-a-bitmap-index}

Use create_index().

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"}]}>
<TabItem value='python'>

\`\`\`python
client.create_index("bitmap")
\`\`\`

</TabItem>
<TabItem value='java'>

\`\`\`java
client.createIndex("bitmap");
\`\`\`

</TabItem>
</Tabs>

<NextChannel action="exclude">

Old prod paragraph 1.

Old prod paragraph 2.

</NextChannel>

<NextChannel action="include">

New concise UAT paragraph.

</NextChannel>
`
    const newEn = `# BITMAP

## Create a bitmap index\\{#create-a-bitmap-index}

Use create_index().

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"}]}>
<TabItem value='python'>

\`\`\`python
client.create_index("bitmap")
\`\`\`

</TabItem>
<TabItem value='java'>

\`\`\`java
client.createIndex("bitmap");
\`\`\`

</TabItem>
</Tabs>

New concise UAT paragraph.
`
    const curZh = `# BITMAP

## 创建 Bitmap 索引\\{#create-a-bitmap-index}

使用 create_index()。

\`\`\`python
client.create_index("bitmap")
\`\`\`

旧版中文说明第一段。

旧版中文说明第二段。

<Admonition type="info" title="说明">

中文独有说明：不加速二元算术运算。

</Admonition>
`
    const baseline = makeBaseline(baseEn, curZh)

    // 1. Clean (!zhEdited, no explicit <!-- zh-only -->): keeps Python and additional Chinese prose without emitting <Tabs>
    const cleanDiff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline,
    })
    const cleanSec = cleanDiff.sections.find(s => s.anchor === 'create-a-bitmap-index')!
    expect(cleanSec.blocks.some(b => b.curZh?.raw.includes('中文独有说明') && b.status === 'ambiguous')).toBe(true)
    expect(cleanSec.blocks.some(b => (b.newEn?.raw ?? '').includes('<Tabs'))).toBe(false)
    const cleanTodo = cleanDiff.todos.find(t => t.sectionAnchor === 'create-a-bitmap-index')!
    expect(cleanTodo.autoApplied).toBeUndefined()
    expect(cleanTodo.review?.check?.rule).toBe('prose-loss')
    expect(cleanTodo.enBefore).toContain('Old prod paragraph 1.')
    expect(cleanTodo.enBefore).not.toContain('New concise UAT paragraph.')
    expect(cleanTodo.enAfter).toContain('New concise UAT paragraph.')
    expect(cleanTodo.enAfter).not.toContain('<Tabs')
    expect(cleanTodo.enAfter).not.toContain('client.createIndex')

    // 2. Human-edited (zhEdited): preserves ZH-only <Admonition> wrappers verbatim and excludes <Tabs>/code and old UAT prose from Todo
    const editedZh = curZh.replace('不加速二元算术运算。', '不加速二元算术运算（人工修订）。')
    const editedDiff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(editedZh),
      baseline,
    })
    const editedSec = editedDiff.sections.find(s => s.anchor === 'create-a-bitmap-index')!
    const emittedRaws = editedSec.blocks.map(b => b.curZh?.raw ?? b.newEn?.raw ?? '')
    expect(emittedRaws).toContain('<Admonition type="info" title="说明">')
    expect(emittedRaws).toContain('</Admonition>')

    const editedTodo = editedDiff.todos.find(t => t.sectionAnchor === 'create-a-bitmap-index')!
    expect(editedTodo.autoApplied).toBeUndefined()
    expect(editedTodo.enBefore).toContain('Old prod paragraph 1.')
    expect(editedTodo.enBefore).not.toContain('New concise UAT paragraph.')
    expect(editedTodo.enAfter).toContain('New concise UAT paragraph.')
    expect(editedTodo.enAfter).not.toContain('<Tabs')
    expect(editedTodo.enAfter).not.toContain('client.createIndex')
  })

  it('auto-drafts clean restructures larger than 6 blocks (up to 24 blocks) when !zhEdited', () => {
    const baseParas = Array.from({ length: 8 }, (_, i) => `Old paragraph ${i + 1}.`).join('\n\n')
    const zhParas = Array.from({ length: 9 }, (_, i) => `旧中文段落 ${i + 1}。`).join('\n\n')
    const newParas = Array.from({ length: 10 }, (_, i) => `New paragraph ${i + 1}.`).join('\n\n')
    const baseEn = `# Large\n\n## Guide\\{#guide}\n\n${baseParas}\n`
    const curZh = `# 大段\n\n## 指南\\{#guide}\n\n${zhParas}\n`
    const newEn = `# Large\n\n## Guide\\{#guide}\n\n${newParas}\n`
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })
    const sec = diff.sections.find(s => s.anchor === 'guide')!
    expect(sec.blocks.filter(b => b.status === 'modified')).toHaveLength(10)
    const todo = diff.todos.find(t => t.sectionAnchor === 'guide')!
    expect(todo.autoApplied).toBe('drafted')
  })

  it('deduplicates -next suffix channel promotion todos, clips code blocks, and protects unrelated deleted Chinese sections in the same hunk', () => {
    const baseEn = `# STL_SORT

## Supported data types\\{#supported-data-types}

Old supported types.

<NextChannel action="include">

## Overview\\{#overview}

Promoted overview.

## Supported data types\\{#supported-data-types-next}

New supported types.

\`\`\`python
huge_code = "${'x'.repeat(2000)}"
\`\`\`

</NextChannel>

## How it works\\{#how-it-works}

Old how it works to be deleted.

## Drop\\{#drop}

Drop it.
`
    const newEn = `# STL_SORT

## Overview\\{#overview}

Promoted overview.

## Supported data types\\{#supported-data-types}

New supported types.

\`\`\`python
huge_code = "${'x'.repeat(2000)}"
\`\`\`

## Drop\\{#drop}

Drop it.
`
    const curZh = `# STL_SORT

## 支持的数据类型\\{#supported-data-types}

旧版支持的数据类型。

## 工作原理\\{#how-it-works}

旧版工作原理。

## 删除\\{#drop}

删除。
`
    const diff = computeThreeWayDiff({
      baseEn: parseEn(baseEn),
      newEn: parseEn(newEn),
      curZh: parseZh(curZh),
      baseline: makeBaseline(baseEn, curZh),
    })

    // Only ONE todo for supported-data-types, clipped without leaking 2000-char code fence
    const movedTodos = diff.todos.filter(t => t.sectionAnchor === 'supported-data-types')
    expect(movedTodos).toHaveLength(1)
    expect(movedTodos[0].enAfter).not.toContain('```python')
    expect(movedTodos[0].enAfter).toContain('代码块，已省略')
    expect((movedTodos[0].enAfter ?? '').length).toBeLessThan(800)

    expect(diff.sections.find(s => s.anchor === 'how-it-works')?.lockedRawSpan?.raw).toContain('旧版工作原理。')
    expect(diff.todos.find(t => t.sectionAnchor === 'how-it-works')?.review?.check?.rule).toBe('prose-loss')
    // Promoted #overview is added
    expect(diff.sections.find(s => s.anchor === 'overview')?.status).toBe('added')
  })
})
