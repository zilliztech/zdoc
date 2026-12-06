# REST 裁决持久化（adjudication decision ledger）— 设计稿，待拍板

2026-11-23，#1414 milvus-data-plane 裁决链的复盘产出之一。状态：**已实现，PR #1477 待 CI/评审**（条件已全部采纳，见文末 2026-11-25 评审节）；四个工作流改进项（#1430 工具+SOP、CI 覆盖、extractor 证据）之外的最后一项。

## 问题

- 每轮 refresh 重复问同样的裁决问题。#1404 裁决过 writeCondition（"gt/gte、insert 不评估"），#1414 的决策阶段不知道，起草了错误词表（REPLACE/ARRAY_APPEND），人工再裁一遍。
- 裁决只存在于 PR 评论里。评论是决策锚点（本 lane 无机器 triage 回复协议），但下游阶段（决策/描述/组装）读不到它。
- flush/entities-delete 的教训：裁决"勿拖第三轮"——但没有机制阻止第三轮再问一次。

## 提案（两层）

### 1. 裁决记录文件

新文件 `packages/docs-tooling/src/reference/rest/meta/upstream/adjudications.json`（**不**扩展 ledger.json）：

- ledger 条目是 `(source, opKey)` 级的**操作分类**（adopted/rejected/deferred/external），schemaVersion 1.0，T4 闸消费它；语义裁决是**字段/指针级**的事实认定（"op ∈ {gt,gte} 大小写不敏感""insert 接受但不评估"）。混进 ledger 要升级其 schemaVersion，牵动 T4 闸与 accounting receipt —— 不值得。
- 形状（草案）：
  ```json
  {
    "schemaVersion": 1,
    "adjudications": [
      {
        "source": "milvus-data-plane",
        "opKey": "insert /v2/vectordb/entities/upsert",
        "fieldPointer": "/writeCondition/op",       // 可选；缺省=整字段
        "decision": "upstream-truth",               // closed set
        "facts": ["op ∈ {gt, gte}, case-insensitive", "insert 接受字段但不评估"],
        "evidence": {pr: 1414, commentUrl: "…", goSymbols: ["WriteConditionReq.toProto"], validatedBy: "extractor-literals"},
        "decidedAt": "2026-11-23", "decidedBy": "human-review"
      }
    ]
  }
  ```
- 纪律与 ledger 相同：append-only、(source, opKey, fieldPointer) 唯一、reviewed PR 修改、duplicate fail-closed。

### 2. 消费点（不改变人工闸门）

- **决策阶段（decide-batches）**：diff entry 若命中既往裁决 → prompt 注入"既往裁决 + 事实 + 证据"，stance 默认对齐；模型偏离须显式 override 理由（与 lifecycle override 同模式）。**PR 仍开 draft，人审不跳过** —— 持久化改变的是"问什么"，不是"谁拍板"。
- **描述阶段（describe-additions）**：`upstreamValidation` 字面量（PR C 已落地）+ 既往 facts 一起进 grounding。
- **PR body**：新小节 "Prior adjudications applied ( stance aligned, deviations listed)"，与 "Decisions required" 分组呼应。
- **沉淀路径**：#1414 合并后做一次 bootstrap（手工整理其裁决评论 → 首版文件，随 reviewed PR 落盘）。之后每轮裁决由人写回（或在 PR 合并时由操作者补一条）。

## 需要拍板的问题

1. 文件位置：独立 `adjudications.json`（推荐）vs 扩展 ledger？
2. 自动执行边界：推荐"默认 stance + 证据注入，draft PR 照开"；是否接受"连续两轮同裁决 → 下一轮直接落盘不开 draft"这种更强形态？（不建议，先不做）
3. 事实口径：`facts` 用受控短语（每条一个可验证断言，带 extractor 字面量或 Go 符号佐证）还是自由文本？（推荐受控：机器才能比对"本轮 stance 是否与既往事实矛盾"）
4. bootstrap 范围：只沉淀 #1414 的 writeCondition 八节点，还是连 flush/delete 退役一起？（建议一起，一次清账）

## 不做什么

- 不做机器 triage 回复协议（GA4 404 那套）——REST lane 的裁决粒度和证据形态不同，评论锚点够用。
- 不把裁决绑进 T4 accounting 闸——accounting 管"每个上游 op 有没有分类"，语义事实是另一层。

## 评审结论（2026-11-25，code-reviewer：PASS WITH CONDITIONS）

事实核对全部属实（ledger schemaVersion 1.0 + `additionalProperties: false`、T4 闸在 accounting.js、override 纪律在 changeSet.js、upstreamValidation 已落地、`meta/upstream` 不在 devOwned/candidateDerived = master-tooling 归属）。以下条件全部采纳：

1. **fieldPointer 匹配语义（P1-1）**：放弃自由 JSON pointer，改用 diff entry id 的结构段做键。adjudication 键 = `(source, opKey, scope, branch, fieldPath)`；`fieldPath` **必填**（同时解决 P2-7 的 op 级歧义——本文件不收 op 级裁决，op 级归属仍归 ledger），词表 = diff entry 子树内相对路径（与 describe-additions 节点路径同词表）。loader 提供 canonicalKey 归一化函数，decide/describe 消费点共用，不各自实现。
2. **偏离强制落点（P1-2）**：扩 decide-batches 的 stance 契约——decision 对象新增 `adjudication`（命中的 canonicalKey，可选）与 `deviationReason`（stance 与既往 facts 矛盾时必填）；`stanceError` 校验缺 deviationReason 即 fail-closed。PR body "deviations listed" 的数据来源 = 决策 JSON 的该字段；assembler 侧闸：diff 结果与既往 facts 直接矛盾而决策未标 deviation → 红。
3. **decision 闭集与 facts 语法（P1-3）**：`decision ∈ {upstream-truth, spec-divergence}`（upstream-truth=已实证的上游真实行为；spec-divergence=spec 与 wire 分歧、以 wire 为准）。facts 每条一个可验证断言，loader 正则 lint：5–240 字符、必含字面量集合 `{…}` 或 Go 符号名（大写开头驼峰）之一。新增 `contracts/rest-upstream-adjudications.schema.json` + loader（镜像 ledger.js assertLedgerShape 模式）+ 焦点测试；append-only、`(source, opKey, scope, branch, fieldPath)` 唯一、duplicate fail-closed 由 loader 强制。
4. **时效/失效（P1-4）**：PR body 渲染每条 adjudication 的 decidedAt + 证据 pin；decide-batches 注入前做 facts 字面量的便宜校验（对 diff entry 所属 fragment 做 substring 检查），字面量不再存在 → 该条标 stale，**不自动对齐、降级回 "Decisions required" 重问**，不 fail 整轮。
5. **接线与矩阵（P2-5/6）**：adjudications.json 进 staging 布局（镜像 ledger 路径，由 rest-upstream-prepare 拷贝），脚本从 staging 读，保持隔离语义。`contracts/rest-upstream-adjudications.schema.json` 当前是矩阵 gap（实测 exit 1），同改动补 `test-matrix.json`。`rest-upstream-format` 只覆盖 fragments 目录，adjudications.json 不注册 formatter。
6. **runbook 隔离（P2-8）**：工作区 `runbook/rest-reference-pipeline.md` 现存未提交修改是 availability derivation floor 议题，与本设计无关，独立处置，不混入本 PR。本 PR 只带一小节 adjudications 沉淀纪律（从干净基线新增，不含那处未提交修改）。

原"需要拍板的问题"四问随评审收口：Q1=独立文件（评审证实不牵动 devOwned/candidateDerived）；Q2=不做强形态自动落盘（维持推荐）；Q3=facts 受控短语（条件 3 定稿语法）；Q4=bootstrap 含 flush/delete，但首版文件必须与 #1424 已落 ledger 的 deferrals 去重、口径一致（评审提醒）。
