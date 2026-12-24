// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { checkPythonSyntax } from '../adapters/python-syntax.ts'
import { reviewContent } from '../core/content-review.ts'
import { allowedActions, reviewPriority, type ContentCheck } from '../core/review-policy.ts'
import { parseStructuredDocument } from '../core/sections.ts'

function parse(text: string, kind: 'en' | 'zh') {
  const result = parseStructuredDocument({ kind, text, isAlreadyStripped: kind === 'en' })
  if ('errors' in result) throw new Error(JSON.stringify(result.errors))
  return result.doc
}

function review(en: string, zh: string, base = en, before = zh) {
  return reviewContent({
    en: parse(en, 'en'), baseEn: parse(base, 'en'),
    zh: parse(zh, 'zh'), beforeZh: parse(before, 'zh'), checkPythonSyntax,
  })
}

it('limits blocking actions to supported evidence and escalates facts by scope', () => {
  const assess = (rule: ContentCheck['rule'], scope: ContentCheck['scope']) => ({
    origin: 'rule', verdict: 'partial', check: { rule, scope },
  } as const)
  for (const rule of ['role-scope', 'privilege-example', 'index-target'] as const) {
    const critical = assess(rule, 'historical')
    expect(allowedActions(critical)).toEqual(['fixed'])
    expect(reviewPriority({ ...critical, origin: 'model' })).toBe('notice')
  }
  for (const rule of ['discount', 'cluster-options', 'placeholder', 'python-syntax', 'backup-scope', 'product-scope', 'button-effect'] as const) {
    expect(reviewPriority(assess(rule, 'historical'))).toBe('notice')
    expect(allowedActions(assess(rule, 'related'))).toEqual(['fixed'])
  }
  for (const rule of ['capacity', 'limit'] as const) {
    expect(reviewPriority(assess(rule, 'changed'))).toBe('confirm')
    expect(allowedActions(assess(rule, 'changed'))).not.toContain('defer')
  }
  for (const rule of ['precision', 'release-status'] as const) {
    const conflict = { ...assess(rule, 'changed'), verdict: 'source-conflict' } as const
    expect(allowedActions(conflict)).toEqual(['verified'])
    expect(reviewPriority({ ...conflict, origin: 'model' })).toBe('notice')
  }
  for (const rule of ['python-fragment', 'console-button'] as const) {
    expect(allowedActions(assess(rule, 'related'))).toContain('defer')
  }
})

describe('deterministic review of the actual Chinese candidate', () => {
  const en = '# Pricing\n\nLatest.\n\n## Fees\\{#fees}\n\nStorage drops from $0.30 to $0.04.\n'
  const zh = '# 价格\n\n更新。\n\n## 费用\\{#fees}\n\n计算成本降低了25%，存储成本从每GB每月 ¥1.2 降至 ¥0.5，下降幅度达到87%。\n'
  it('recomputes local discounts, setting priority by affected passage, not by currency differences', () => {
    const [old] = review(en, zh, en.replace('Latest.', 'Old.'))
    expect(old.review?.reason).toMatch(/1\.2.*0\.5.*58\.3%.*87%/)
    expect(old.review?.check?.scope).toBe('historical')
    expect(reviewPriority(old.review)).toBe('notice')
    expect(old.zhLocation?.line).toBe(7)
    const nested = zh.replace('## 费用', '<div>\n\n        ## 费用').replace('计算成本', '        计算成本') + '\n</div>\n'
    expect(review(en, nested)[0]?.zhLocation?.line).toBe(9)
    for (const item of [
      review(en, zh, en.replace('0.04', '0.08'))[0],
      review(en, zh, en, zh.replace('87%', '58.3%'))[0],
    ]) expect(reviewPriority(item.review)).toBe('fix')
    expect(review(en, zh.replace('87%', '58.3%'))).toEqual([])
    expect(review(en, zh.replace('¥1.2', '0.30 元').replace('¥0.5', '0.04 元'))).toEqual([])
    expect(review(en, zh.replace('¥0.5', '$0.5'))).toEqual([])
    expect(review(en, zh.replace('¥1.2', '¥0'))).toEqual([])
    expect(review(en, zh.replace('存储成本', '`存储成本').replace('87%', '87%`'))).toEqual([])
  })
})


it('groups escaped and literal replacement residue, excluding valid code, comments and monetary amounts', () => {
  const en = '# Rates\n\n## Cost\\{#cost}\n\nLake Search.\n'
  const sample = '# 计费\n\n## 费用\\{#cost}\n\n费用为 $12，使用 `$1$2`。\n\n<!-- $1$2 -->\n\n```js\ns.replace(re, "$1$2")\n```\n'
  expect(review(en, sample)).toEqual([])
  const zh = sample + '\n按&#36;1&#36;2时计费，$1$2每小时 1 元。\n\n&#x24;1&#x24;2示例。\n'
  const findings = review(en, zh, en.replace('Lake Search', 'Preview'))
  expect(findings).toHaveLength(1)
  expect(findings[0].review?.reason).toContain('3 处')
  expect(reviewPriority(findings[0].review)).toBe('fix')
  expect(reviewPriority(review(en, zh)[0].review)).toBe('notice')
})


it('blocks a reversed permission claim even outside the changed section, with paired evidence', () => {
  const en = '# Roles\n\n## Permissions\\{#roles}\n\nThe Cluster Admin role grants access to specific clusters without full project-level admin privileges.\n'
  const zh = '# 角色\n\n## 权限\\{#roles}\n\n将 Cluster Admin 授予成员后，成员能够以项目管理员的所有权限访问指定集群。\n'
  const [item] = review(en, zh)
  expect(item.review?.check?.scope).toBe('historical')
  expect(reviewPriority(item.review)).toBe('fix')
  expect(item.enAfter).toContain('without full')
  expect(item.zhCandidate).toContain('所有权限')
  expect(review(en, zh.replace('以项目管理员的所有权限访问', '访问').replace('指定集群。', '指定集群，无需授予项目管理员的所有权限。'))).toEqual([])
  expect(review(en.replace('without full', 'with full'), zh)).toEqual([])
  expect(review(en.replace('Cluster Admin', 'Project Admin'), zh)).toEqual([])
  expect(review(en.replace('#roles', '#different'), zh)).toEqual([])
})


it('checks the complete eligibility list next to an edited prerequisite without treating a regional qualifier as an omission', () => {
  const en = '# Indexes\n\nOnly if:\n\n- The clusters are **Performance-optimized**, **Capacity-optimized**, and **Tiered-storage** type, and\n- A second condition\n'
  const zh = '# 索引\n\n仅适用于：\n\n- 集群类型为 **性能型** 或 **容量型**，并且\n- 另一条件\n'
  const [item] = review(en, zh, en.replace('Only', 'Preview only'))
  expect(item.review?.reason).toContain('分层存储型')
  expect(reviewPriority(item.review)).toBe('fix')
  expect(item.zhLocation?.line).toBe(5)
  expect(review(en, zh.replace('容量型', '容量型、分层存储型'))).toEqual([])
  expect(review(en, zh.replace('集群类型为', '中国站的集群类型为'))).toEqual([])
  expect(review(en.replace('Tiered-storage', 'Other'), zh)).toEqual([])
})

it('compares the affected object for a single restriction and a single version, without matching unrelated versions', () => {
  const en = '# Notes\n\nThis setting only applies to newly created backups.\n\nMilvus 3.1 capabilities are supported on Lake-Search only.\n'
  const zh = '# 发布说明\n\n该设置仅对本次发布后创建的集群有效。\n\nMilvus 3.1 能力仅支持 On-demand Clusters，尚不支持 Serving Clusters。\n'
  const checks = review(en, zh, en.replace('Notes', 'Notes Preview'))
  expect(checks.map(t => t.review?.check?.rule)).toEqual(['backup-scope', 'product-scope'])
  expect(checks.map(t => reviewPriority(t.review))).toEqual(['fix', 'fix'])
  expect(review(en.replace('3.1', '3.2').replace('backups', 'clusters'), zh)).toEqual([])
  expect(review(en, zh.replace('的集群', '的备份').replace('On-demand Clusters', '湖检索型（Lake-Search）'))).toEqual([])
})

it('requires correction when a rebuild procedure directs users to a different resource', () => {
  const en = '# Procedure\n\nYou can drop the index and create another with different settings.\n'
  const zh = '# 步骤\n\n设置 `level` 后，您可以删除该索引并使用所需设置创建另一个集合。\n'
  const [item] = review(en, zh)
  expect(reviewPriority(item.review)).toBe('fix')
  expect(item.review?.suggestion).toContain('重新创建索引')
  expect(item.zhLocation?.line).toBe(3)
  expect(review(en, zh.replace('集合', '索引'))).toEqual([])
  expect(review(en.replace('drop the index', 'drop the collection'), zh)).toEqual([])
})


it('parses a Python example under a changed group without running it, including old singular anchors', () => {
  const en = '# Roles\n\n## Groups\\{#groups}\n\n### Create\\{#create}\n\n```python\nclient.create()\n```\n'
  const zh = '# 权限\n\n## 权限组\\{#group}\n\n### 创建\\{#create-group}\n\n```python\nraise Exception("）") # ）\nclient.create("中文"）\n```\n'
  const base = en.replace('## Groups', '## Groups Preview')
  const [item] = review(en, zh, base)
  expect(item.review?.check).toEqual({ rule: 'python-syntax', scope: 'related' })
  expect(item.zhLocation?.line).toBe(9)
  expect(item.review?.reason).toContain('）')
  expect(item.review?.suggestion).toContain('将全角「）」改为半角「)」')
  expect(reviewPriority(item.review)).toBe('fix')
  expect(review(en, zh.replace('中文"）', '中文")'), base)).toEqual([])
  expect(review(en, zh.replace('python', 'plaintext'), base)).toEqual([])
  expect(reviewPriority(review(en, zh)[0].review)).toBe('notice')
  expect(reviewPriority(review(en, zh.replace('中文"）', '中文"'), base)[0].review)).toBe('fix')
  const fragment = zh.replace('client.create("中文"）', '... incomplete fragment')
  expect(reviewPriority(review(en, fragment, base)[0].review)).toBe('notice')
  expect(review(en, fragment)).toEqual([])
})


it('compares named permissions with the matching literal SDK operation, not arbitrary tokens', () => {
  const en = '# Groups\n'
  const zh = "# 权限组\n\n以下示例将权限 `Backup` 和 `Restore` 添加到权限组 `reader` 中。\n\n```python\nclient.add_privileges_to_group(group_name='reader', privileges=['Query', 'Search'])\n```\n"
  const [mismatch] = review(en, zh)
  expect(mismatch.review?.reason).toMatch(/Backup.*Restore.*Query.*Search/)
  expect(reviewPriority(mismatch.review)).toBe('fix')
  expect(review(en, zh.replace('Backup', 'Search').replace('Restore', 'Query'))).toEqual([])
  expect(review(en, zh.replace("group_name='reader'", "group_name='writer'"))).toEqual([])
  expect(review(en, zh.replace('client.add', '# client.add'))).toEqual([])
  expect(review(en, zh.replace("['Query', 'Search']", 'requested'))).toEqual([])
})


it('matches benchmark rows by build level and dimensions and normalizes million to 万', () => {
  const en = '# Capacity\n\n| Build Level Option | Capacity (Per CU) | QPS | Recall |\n| --- | --- | --- | --- |\n| Balanced (1) | 2.5 million 768-dim vectors | &#126; 2,800 | 91% - 97% |\n'
  const zh = '# 容量\n\n| 构建级别选项 | 容量 | QPS | 召回率 |\n| --- | --- | --- | --- |\n| 平衡型(1) | **120万个768维向量** | 2,800 | 91% - 97% |\n'
  const [item] = review(en, zh)
  expect(item.review?.reason).toMatch(/250 万.*120 万/)
  expect(reviewPriority(item.review)).toBe('notice')
  expect(item.zhLocation?.line).toBe(5)
  expect(review(en, zh.replace('120万', '250万'))).toEqual([])
  expect(review(en, zh.replace('768维', '512维'))).toEqual([])
  expect(review(en, zh.replace('(1)', '(2)'))).toEqual([])
  expect(review(en, zh.replace('容量 |', '每 CU 容量（768 维向量） |').replace('120万个768维向量', '250 万'))).toEqual([])
})


it('avoids matching opposite release channels, temporary prompts and multiple conflicting backup scopes', () => {
  const en = '# Title\n\n<NextChannel action="include">\n\nThis setting only applies to newly created backups.\n\n</NextChannel>\n'
  const zh = '# 标题\n\n<NextChannel action="exclude">\n\n该设置仅对新建的集群有效。\n\n</NextChannel>\n'
  expect(review(en, zh, en.replace('Title', 'Old'))).toEqual([])
  expect(review(en, zh.replace('exclude', 'include'), en.replace('Title', 'Old'))).toHaveLength(1)
  const two = '# Title\n\nThis setting only applies to newly created backups.\n\nThis setting only applies to newly created clusters.\n'
  expect(review(two, '# 标题\n\n该设置仅对新建的集群有效。\n', en)).toEqual([])
})


it('checks automatic translations and first drafts for wrong actions and conflicting English', () => {
  const en = '# Console\n\nClick **Features** to learn more about available features.\n'
  const zh = '# 控制台\n\n单击**功能**升级集群。\n'
  const [newIssue] = review(en, zh, en, zh.replace('升级集群', '了解功能'))
  expect(newIssue.review?.check).toEqual({ rule: 'button-effect', scope: 'changed' })
  expect(reviewPriority(newIssue.review)).toBe('fix')
  expect(review(en, zh.replace('升级集群', '了解功能'), '# Console\n')).toEqual([])
  const multi = en + '\nClick **Upgrade** to upgrade your cluster.\n'
  expect(review(multi, zh, en)).toEqual([])
  const api = '# Usage\n\nUsage details from this RESTful API are precise to 6 decimal places.\n' +
    '\n## Example\\{#example}\n\n**RESTful API**: All amounts are returned with exactly 9 decimal places.\n'
  const translated = '# 用量\n\n接口精度为六位小数。\n\n## 示例\\{#example}\n\n返回九位小数。\n'
  const first = reviewContent({ en: parse(api, 'en'), zh: parse(translated, 'zh'), baseEn: null, beforeZh: null })
  expect(first).toHaveLength(1)
  expect(reviewPriority(first[0].review)).toBe('confirm')
  expect(first[0].review?.evidence).toHaveLength(2)
  expect(review(api, translated)).toEqual([])
  expect(review(api.replace('9 decimal', '6 decimal'), translated, api)).toEqual([])
})
