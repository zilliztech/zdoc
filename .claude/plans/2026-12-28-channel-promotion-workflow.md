# 按 Cloud 版本分批提升文档的工作流规划

**2026-12-28 · 规划评审中**　[需求](https://github.com/liyun95/milvus-zilliz-docs-design/blob/7aa1091561970e0657cb250eff046e2c303e6ae7/docs/prd/feature-based-release.md#按-cloud-版本分批发布) · [技术设计 14D](https://github.com/liyun95/milvus-zilliz-docs-design/blob/7aa1091561970e0657cb250eff046e2c303e6ae7/docs/design/14d-cloud-release-batches.md) · [验收用例](https://github.com/liyun95/milvus-zilliz-docs-design/blob/7aa1091561970e0657cb250eff046e2c303e6ae7/docs/implementation/cloud-release-batches.md) · [开发任务](https://github.com/liyun95/milvus-zilliz-docs-design/blob/7aa1091561970e0657cb250eff046e2c303e6ae7/docs/implementation/tasks/cloud-release-batches.md)

本文是 zdoc 的实施计划。第 2 节记录原始盘点基线，其余章节描述拟议行为。第 10 节列出首期开放顺序，文中的新配置、命令和机器人操作均须实现并验收后才能使用。

## 1. 目标与范围

**平时按特性管理，发布时按 Cloud 版本选定范围。** 一个特性可跨多个作者和写作 PR，也可分批交付。发布负责人按 Zilliz Cloud 的节奏建批次。Milvus 的版本或文档已发布，不能单独证明云端功能已上线。

1. 作者在写作 PR 中核对归属和预览限制。普通纠错、补步骤和已上线功能的补写沿用日常流程。存量文档可以逐步认领。
2. 长期总览列出所有手册的当前版（`current`）与预览版（`next`）差异。负责人按计划版本带入候选，各作者向产品经理核实、补漏、试算并确认自己的部分。
3. 负责人汇总已确认的内容，决定本批实际发布范围。允许按特性全选或排除部分内容。未确认项可明确暂缓，其他独立项继续。
4. 首次试用沿用人工发布。后续由系统生成草稿 PR，提供逐页预览。审批后若作者撤回确认，系统阻止原 PR 合入，等待负责人处理。
5. 合入 `master` 后沿用既有流水线，按项核验 `dev` 输出。自动跟踪到此为止，生产上线另行核实。

首期全来源只读盘点，自动写入仅逐步开放给可独立验证的 Cloud 指南和 REST 操作、参数与字段。保持现有双视图机制，禁止直接改写由 `dev` 管理的产物。不触发 Jenkins 部署，不自动回退已合入的改动。

## 2. 现状

以下数据来自原稿的 `master`（`1b181b5d4b`）和 `dev`（`0eb4aa8aae`）快照。数量用于核对扫描覆盖，实际发版应重新固定两个提交。后续变更见第 5.4 节。

### 2.1 待提升内容

| 来源 | master 上的标记 | 快照数量 |
|---|---|---|
| Feature | `releases/features/<id>.yaml` 的 `stage: next`，英文 Cloud 正文 `<Feature>`，TOC `feature` / `retired_by` | 1 个特性，2 个正文块，0 个 TOC 绑定 |
| TOC 整页 | `toc/{en,zh-CN}/guides/*.yaml` 的 `channel: next` | en 10 页，zh-CN 1 页 |
| 共享指南 | `lock.yaml` 的 `current` ≠ `next`，`page.yaml` 中带 `channel` 的转换规则，内容文件里手写的 `<NextChannel>` | 40 页版本不同（其中 6 页发布结果无差异），4 页仅有 `channel: current` 转换规则，1 处手写 `<NextChannel>` |
| 中文指南 | `localized-docs/zh-CN/guides/pages/*/source.md` 的 `<NextChannel>` | 5 页 |
| SDK 手册 | `shared-docs/<sdk>/lock.yaml` 的 `current` ≠ `next` | 6 本，实际差异都在 `AlterCollectionProperties` |
| SDK 云端页面 | `shared-docs/<sdk>/manual.yaml` 的 `cloud_pages.*.channel: next` | C++ 4 页 |
| REST | `x-next-channel` | 2 个接口，1 个响应字段 |
| CLI | `examples` 中的 `# next-channel-start` | 1 处 |
| Cloud SDK / Terraform | 片段上的 `nextChannel: include` | 512 个片段 / 52 个片段 |

### 2.2 可复用的实现

| 能力 | 位置 | 限制 |
|---|---|---|
| Feature 声明与投影 | `packages/docs-tooling/src/features/{schema,parser,project}.ts` | 声明格式严格限制可用字段。正文块只支持英文 Cloud 指南 |
| Feature 影响报告 | `features/report.ts`、`features/impact.ts` | 只覆盖英文 Cloud 正文和 TOC |
| Feature 提升补丁 | `features/adapters/release.ts` 的 `planRelease` | 试点仅支持 `sites: [en]`、每页一个新增块、无 TOC 绑定 |
| 共享指南 提升 | `shared-docs/adapters/promotion.ts`、`scripts/docs-workflow/shared-guides-promote/` | 需要英文 UAT 证据。接入前核实 `GUIDES_UAT_BOT_ID` |
| SDK 手册提升 | `shared-docs/commands/promote.ts` 的 `manualPromote` | 整本提升，并会一并提升该手册里 `channel: next` 的云端页面 |
| 中文解包 | `localized-docs/core/handoff/promote.ts` 的 `promoteLocalizedSource` | 按整页处理。目前只在构建预览和回放中使用，不会写回源文件 |
| 评论命令执行器 | `shared-docs-proposals-adjudicate.yml`、`cloud-only-upstream-adjudicate.yml` | 只接受 PR 评论 |
| 审批门禁 | `write-review-approval.yml` | 已是 master 必需检查。现有分类未覆盖拟议的提升 PR，见第 9 节 |
| 通道视图拆分 | `cloud-docs/core/project-channel.ts` 的 `projectCurrentNext` | 只处理 Markdown 中的 `<NextChannel>` 和代码通道指令 |
| 差异展示 | `localized-docs/core/pr-body.ts` 的 `extractChannelDiffSections`、`buildSingleFileEnglishDiff` | 为单页中文翻译 PR 编写，渲染文案固定在 `renderPrBody` 中 |
| Feature 与旧标记清单 | `features/adapters/audit.ts` 的 `auditRelease` | 只覆盖英文 Guides |
| 同步候选预演 | `scripts/docs-workflow/rehearse-sync-candidate.js` | 目前只在 `pull_request` 事件触发的 `site-validation` 中运行 |
| Guides 发布状态 | dev 上的 `generated/guides-publish-state.json` | 只覆盖 Guides |
| 校验派发 | `scripts/docs-workflow/dispatch-pr-validation.js` | 只派发 `site-validation`、`shared-docs-validate`、`write-review-approval` |

### 2.3 影响设计的约束

- `releases/` 下任何改动都会让中英文指南 全量重建（`toc/core/incremental-plan.ts`）。修改 `features/`、`toc/`、`shared-docs/`、`cloud-docs/`、`localized-docs/` 等编译器目录也会触发全量重建。
- TOC 页面条目只能使用 `channel`、`feature`、`retired_by` 之一。分组和链接条目只支持 `channel`。
- 中文源文件禁止 `<Feature>`。共享指南不支持这一标记。
- 同一英文页面不能混用 `<Feature>` 和 `<NextChannel>`。`<NextChannel>` 只能带 `action` 属性，且不能嵌套。
- 修改中文 `source.md` 必须同步更新 `.baseline.json` 的 `zh_reviewed.source_sha256`，否则 `localized-docs-validate` 失败。`sync_policy: bilingual_sync` 目前没有被任何流程消费。
- 5 个带标记的中文页面中，`manage-external-collections-console`、`quick-start-to-external-data-lake-search`、`single-vector-search` 的 baseline 里英文 current 和 next 摘要相同，说明这些中文标记没有对应的英文通道差异。
- 共享指南 提升把版本号相同的页面判为 `unnecessary`，并拒绝手写 `<NextChannel>`、代码通道指令、整页 channel 和 variant。
- Cloud SDK 的片段 schema 把 `nextChannel` 列为必填。
- 机器人用 `GITHUB_TOKEN` 创建的 PR 不会自动触发 `pull_request` 工作流，需要显式派发校验。

## 3. 总体设计

```text
写作 PR ──► 归属、计划和可见范围
                    │
固定 master 和 dev ──► 全来源总览 ──► 两版实际差异
                    │
                    ▼
按 Cloud 版本建批次 ──► 作者逐项试算和确认 ──► 负责人选定范围并再次试算
                    │
                    ├─ M3  交给现有人工流程，留存回放依据
                    └─ M4  生成提升草稿、预览和撤回检查
                                │
                                ▼
                 审批并复核最新范围 ──► 人工合入，M5.2 可明确请 AI 发起
                                │
                                ▼
                 master ──► 既有同步或发布流程 ──► 逐项核实 dev
```

三次比较使用不同输入。清单比较同一份产物的两版内容。作者试算比较同一基线下按所选范围提升前后的当前版文本。草稿评审再检查同一范围的实际页面、导航、示例和下载文件。确认和调整范围不需要先提 PR。

## 4. 特性、归属与发布单元

| 信息 | 权威来源 | 何时变化 |
|---|---|---|
| 特性标识、说明、特性级依赖 | 原生声明或独立分组，二选一 | 创建或修改特性 |
| 归属、作者、计划版本 | 原生引用及分组补充信息。绑定继承计划，可单独改期或未排期 | 写作、认领存量或调整计划 |
| 可见性 | 正文、目录、版本锁和接口定义的已有开关 | 写作或实际提升 |
| 发布单元 | 按开关推导，必要时显式组合 | 开关或联动约束变化 |
| 本批范围和历史 | 独立的批次记录，关联作者决定、提升 PR 和验证依据 | 确认、汇总、刷新、合入和验证 |

### 4.1 分组文件

优先读取 `releases/features/<id>.yaml`。现有声明是严格结构，新增信息放在 `config/promotion/groups/<id>.yaml`。只使用原生引用且无需补充信息时，可省略分组文件。

- `extend` 引用同名原生特性，只补充计划、责任人、其他来源的绑定和单元约束。不可再次定义说明或特性级依赖。
- `standalone` 用于没有原生声明的内容，可独立登记。首次引入同名原生声明时，在同一 PR 迁移定义并将分组转为 `extend`。冲突、重复认领、缺失引用和依赖环均需报告具体位置。
- `promotion_id` 复用特性标识，与文件名一致，满足 `^[a-z0-9]+(?:-[a-z0-9]+)*$`。命令字保留。计划版本、作者和来源 PR 均不得充当特性标识。

以 Studio 为例，八个目录页面和两个操作各有独立开关。以下为拟议的归属配置，省略计划与作者，便于对照[原始目录](https://github.com/zilliztech/zdoc/blob/7e2958c6ef5c560b01e2cf9287d79ad55ce08a99/toc/en/guides/data-processing.yaml#L1-L12)。M1 只读取已存在的归属，不自动创建此文件。

```yaml
schema_version: 1
mode: standalone
id: zilliz-studio
summary: Zilliz Studio 与 Notebook
depends_on: []
bindings:
  - {kind: toc-page, site: en, page: what-is-zilliz-studio}
  - {kind: toc-page, site: en, page: quick-start-to-zilliz-studio}
  - {kind: toc-page, site: en, page: zilliz-studio-key-concepts}
  - {kind: toc-page, site: en, page: zilliz-studio-gallery}
  - {kind: toc-page, site: en, page: create-and-manage-notebooks}
  - {kind: toc-page, site: en, page: write-and-run-code}
  - {kind: toc-page, site: en, page: configure-notebook-compute}
  - {kind: toc-page, site: en, page: manage-notebook-versions}
  - {kind: reference, manual: rest, page: "get /v2/projects/{projectId}/studio/access"}
  - {kind: reference, manual: rest, page: "post /v2/projects/{projectId}/studio/compute-access-requests"}
```

**发布单元由实际开关决定。** 目录整页各自可选。一个原生特性若只有一个 `stage`，其控制的正文和目录须一起切换。REST 按已有独立标记选择，适用语言共用一次决定。显式 `units` 可组合跨来源内容，例如 #2369 中需要一起发布的接口和指南。单元依赖可引用其他单元。修改分组不能拆开共用开关。

作者无需给 Markdown 段落逐一编号。系统根据绑定定位，受影响的全部作者确认后才能选择整个单元。只选其中一部分时列出联动内容，保持开关原状。仅为暂缓的正文引入持久编号的方案留待[后续评估](https://github.com/liyun95/milvus-zilliz-docs-design/blob/7aa1091561970e0657cb250eff046e2c303e6ae7/docs/design/14d-cloud-release-batches.md#正文拆分的后续备选方案)。

### 4.2 绑定类型

| kind | 定位字段 | 提升动作 |
|---|---|---|
| `feature` | 同名 feature 声明 | `stage: next` → `stage: current` |
| `toc-page` | `site`、`page` | 删除该页所有挂载点的 `channel: next` |
| `shared-guide` | `page` | 推进 `lock.current`，删除 `current` 专用 transform，去掉 `next` transform 的 `channel` |
| `shared-guide-block` | `page`、`file`、结构位置、指纹 | 解包手写的 `<NextChannel>` |
| `zh-guide-block` | `page`、结构位置、指纹 | 解包 `include`、删除 `exclude`，更新 baseline |
| `reference` | `manual`，可选 `page`、`segment` | 按手册、页面或段落提升，见 4.4 |

用站点、手册、页面、结构位置及适用范围定位目标，内容指纹只校验修订。定位不唯一时要求重新核对。上表描述可能的提升动作，写入边界见第 8 节。

### 4.3 未归组和未排期

仅带通道标记、没有明确特性关联的内容保留在“未归组”，可用 `unassigned/shared-guide/upsert-entities` 等临时标识定位。展示来源、原文、可查到的提交和 PR，不能直接选入提升 PR。有特性但缺少版本的内容列为“未排期”。归组不改变两版输出，也不表示已确认发布。

### 4.4 参考手册的定位范围

所有参考手册都进入清单。首期只对 REST 的可验证目标开放提升。以下为其他手册将来按页、按段定位的示例，整页标记不能据此自动拆成多个可发布单元。

```yaml
bindings:
  - kind: reference
    manual: cli
    page: ExternalCollectionRefresh-trigger
    segment: options/--external-source
  - kind: reference
    manual: python
    page: MilvusClient/Collections/alter_collection_properties.md
    segment: examples
```

- 只指定 `manual` 时定位整本手册。
- 指定 `page` 时定位该页的所有待提升内容。
- 指定 `segment` 时定位页面内的一个段落。

| 手册 | `page` | 拟支持的 `segment` |
|---|---|---|
| REST | 方法和路径，例如 `get /v2/whoami` | 参数、请求体字段、响应字段 |
| CLI | `baseName` | 描述、语法、选项、示例 |
| Terraform | 资源或数据源名称 | 描述、属性、示例 |
| Cloud SDK | `mount#method` | 描述、签名、参数、返回值、示例 |
| SDK 手册 | 相对 `source.dir` 的页面路径 | 合并结果中的差异段 |

参数必须先满足所属操作的依赖，段落必须先满足所属页面的依赖。用字段路径定位结构化内容。生成多种语言页面的同一份定义必须一起核验。

### 4.5 批次记录与历史

拟在独立受保护分支 `promotion-state` 保存批次记录，由机器人写入。常规批次按 Cloud 版本组织，同版多批拥有不同编号。旧记录按当时的归属和决定查询，变更分组不改写历史。

| 位置 | 记录 |
|---|---|
| `batches/<批次编号>/batch.json` | 计划、负责人、作者、来源快照、关联 Issue 或补发 PR |
| `batches/<批次编号>/selections.json` | 各作者决定、负责人实际选择和明确排除项，分别记录 |
| `batches/<批次编号>/confirmations/` | 追加确认、暂缓、撤回、恢复记录及原决定引用 |
| `history/<批次编号>/` | 改期、候选修订、关联的 PR 提交和预览摘要 |
| `publications/<批次编号>/` | 合入时的范围、实际合入提交、逐项验证依据及人工上线确认 |

每次请求记录操作者、入口、操作标识、时间、目标及所见修订、处理结果和原因。只保留必要摘要和证据链接。凭据、对话原文及受限预览正文不得入库。日常决定不写入 `master` 或 `dev`。

## 5. 写作与发布范围检查

### 5.1 在写作 PR 中整理归属

建议一份写作 PR 集中处理一个特性，允许一个特性跨多份 PR。混合维护和新内容时分别列出。作者可以手动编辑，也可在提交前统一请 AI 整理分支、提交和说明。

- 先检索 `master` 和未关闭的 PR（含草稿）。已有特性直接复用。若另一份 PR 正在新增，列出链接、标识和依据，交作者判断。原定义合入后再提交依赖它的绑定。
- 新特性随首份写作 PR 登记，也可在多人协作前单独登记。无法确定归属时，只要预览限制已生效且其他检查通过，可以先合入并保留未归组状态。
- 新的独立整页默认用目录 `channel: next`，需要共用开关时复用原生声明。正文沿用该页支持的标记。写作助手在 PR 描述中列出完整范围、两版影响、适用产品与语言、计划和待核实项。追加提交后更新。
- 优先整理下一次 Cloud 发版涉及的存量。AI 只提供有原文依据的归属建议。作者认可的部分进入配置评审，其余继续保留。首次扫描不批量改写 Markdown。

### 5.2 写作 PR 检查

先找出相对目标分支新增的内容，再检查两版实际可见性。只比较通道会漏掉两版同时可见的新内容。手写、AI 生成和上游同步使用相同规则。拟接入现有目录、指南和 REST 校验，补充写作助手的范围摘要及测试。

| 变更 | 处理 |
|---|---|
| 新页面、接口、参数、请求体或响应字段 | 须有实际生效的预览限制，或由作者逐项确认是已上线功能的补录。追加内容不继承旧补录决定 |
| 既有页面的正文、步骤、示例 | 列出可能提前公开的部分，始终只提示。普通维护不需要额外特性声明 |
| 改名、移动或纠错 | 核对原目标与可见范围，避免误判为新功能。中文新页保留原有隐藏登记和解锁检查 |

指南和 REST 先独立提示，在真实 PR 记录误报、漏报和修正结果。每类通过验收后再分别启用强制检查。混合 PR 中，已启用的检查只拦截不符合条件的新增项，不隐藏其他提示。某一来源未经验证时，保留只读盘点。

### 5.3 其他来源

共享指南和 SDK 云端新页沿用既有通道规则。CLI、Cloud SDK、Terraform 及其他 SDK 手册首期只盘点，后续按来源确定默认暂存方式。独立中英文指南分开确认，英文可以先发，中文仍列待办。

### 5.4 REST 通道暂存

权威输入是 OpenAPI 片段。沿用 `x-next-channel` 的 `include` 和 `exclude`，仅在现有校验允许的位置和目标范围写入。字段级暂存保留 Zilliz 专用限制。不得手改生成页或扩大共享 Milvus 片段的行为。

| 变化 | 首期规则 |
|---|---|
| 新增接口 | 默认只在预览版展示。已有整项限制时，内部随接口一起发布的内容无需重复标记 |
| 已上线接口新增参数或字段 | 在对应参数或属性上标记 `include`。按方法、路径、位置、请求或响应分支、字段路径定位 |
| 新接口的两个字段延期 | 仅在已有独立限制且依赖满足时解除接口的外层限制，保留两个字段的限制。不得自动增加嵌套标记 |
| 修正已上线行为的文档错误 | 更新两版共用定义，保留其他待发标记 |
| 已有参数的行为、默认值或必填规则将变更 | 保留当前定义，待发布变化列入待办。首期不引入同名参数的 `replace` 对象或描述内的通道语法 |
| 退役 | 当前版仍展示 `exclude` 指定的内容。接口下线和不具备独立验证条件的删除交人工处理 |

共享定义须列出全部引用方。逐项核对父对象的 `required`、引用、请求与响应示例及所有适用语言。上游刷新须保留作者对示例的修订。冲突、删字段后示例含义不明或无法确定影响范围时，提示作者核实，只阻止受影响内容。

[独立修复 #2914](https://github.com/zilliztech/zdoc/pull/2914) 已合入 `master`。修复后，两个通道的入口均标明下载的是当前发布版。实际部署另行核实。M2 起检查三种语言的入口和四个下载路径，M4 还要核对所选范围内的实际页面和下载。验证下载时解析最终 JSON，验证页面时分别检查两版可见结果。页面保留运行时通道信息。仅搜索生成源码不能证明待发字段是否可见。

### 5.5 后续评估的分段暂存

CLI、Terraform 和 Cloud SDK 如需支持独立分段，可评估在片段中引入 `channelSegments`。以下是待验证方案，未纳入首期写入范围。

- 整页暂存沿用页面级标记 `nextChannel: include`。CLI 目前没有这个字段，需要补上，并在模板和侧边栏输出 `channel: next`。
- 分段暂存拟在片段上新增 `channelSegments`，按段落路径记录 `include`、`exclude` 或 `replace`。

```json
{
  "channelSegments": {
    "options/--external-source": {"action": "include"},
    "description": {"action": "replace", "next": "..."}
  }
}
```

分段标记集中放在页面级字段里，不改动选项、属性、参数对象本身，方便和上游比对。`replace` 的 `next` 同时携带各语言的翻译。

拟议的生成规则如下。

- 正文段落输出 `<NextChannel action="include|exclude">`。
- 语法、签名和示例等代码块输出 `next-channel-*` 和 `current-channel-*` 指令。
- 新增一个选项或参数时，对应的语法或签名行一起进入 next。
- 列表项被单独包裹时，保持前后列表结构正确。

后续接入时同步评估以下变更。

- 三个片段 schema 都禁止额外字段，需要加入 `channelSegments`。
- Terraform 的 `scripts/verify-terraform-schema-parity.mjs`、Cloud SDK 的 `cloudSdkParity.js` 和 CLI 的漂移检查改为基于 next 视图比对。
- 各刷新流程在更新片段时保留 `channelSegments`，并把新的结构变化写入 next 版本。
- 翻译覆盖层（`meta/i18n/` 和 CLI 的 `x-i18n`）要能提供 next 版本的译文。缺少译文时阻止提升。
- Cloud SDK 的 `meta/i18n/en.json` 会覆盖渲染文本，替换描述时要一并处理。
- 现有 CLI 示例里的 `next-channel-start/end` 继续支持。

## 6. 全来源清单和版本批次

### 6.1 工作流

拟新增 `.github/workflows/channel-promotion-watchdog.yml`。

- 定时建议采用工作日北京时间 09:30（`30 1 * * 1-5`），在早上的共享指南 更新和中文翻译之后。
- 支持 `workflow_dispatch` 手动刷新。
- 默认权限为 `contents: read`、`issues: write`、`actions: read`。只有在需要写报告分支时，才由单独的写入步骤使用 `contents: write`，且只允许写 `channel-promotion-reports`。不进入 `docs-production-dev` 队列。
- 登记到 `scripts/docs-workflow/watchdog-known-issues.json` 的 `watchdogs` 列表，纳入每日运维摘要。

### 6.2 扫描

拟新增 `packages/docs-tooling/src/promotion/`，并在 `cli-main.ts` 注册 `pnpm docs-tooling promotion inventory --master <sha> --dev <sha>`。这个目录不属于编译器输入，编译器也不应反向引用它。

1. 从固定的 `master` 提交读取各类来源，复用现有解析器（feature catalog、TOC、shared-docs lock 和 page config、localized-docs 通道标签校验）。
2. 从固定的 `dev` 提交读取发布结果，包括页面元数据中的 `channel`、`<NextChannel>`、代码通道指令、REST 页面内嵌的 `x-next-channel`，以及 `generated/en/manifests/cloud-pages` 和 `shared-pages` 回执。
3. 对每个待提升单元计算 current 与 next 的内容差异。Markdown 用 `projectCurrentNext` 拆分，整页 `channel: next` 视为新增页面，REST 按 5.4 核对可见定义和示例。
4. 按已知特性和实际开关聚合，生成状态、差异和指纹。保留未归组、未排期和暂未支持提升的内容。

同一份报告列出全部来源及覆盖缺口，保留固定输入下可重复核对的排序和标识。某一来源扫描失败不得覆盖上一次有效结果。来源尚未同步的目标单列，能证明独立的其他项仍可继续。没有可见变化、证据不足和扫描结果为零是三种不同的结果。

### 6.3 逐项状态

| 维度 | 展示 |
|---|---|
| 来源 | 有实际差异、无可见变化、等待同步、待核实及原因 |
| 归属 | 已关联的特性与计划版本、未归组、未排期 |
| 决定 | 待确认、已确认、暂缓、已撤回。另列负责人选定或排除的内容 |
| 能否提升 | 可独立提升、须联动、依赖未满足、首期只读 |
| 发布进度 | 评审中、已合入等待同步、验证失败、待核实、已在 `dev` 验证 |

区分本批进度与整个特性的剩余工作。分母按实际页面、接口或明确选择的字段计，不能用配置文件或开关数量代替。多个语言共享一个接口时，只计一个目标。接口已在当前版可见且有两个参数暂缓时，该接口仍显示部分完成。

### 6.4 GitHub Issue 如何组织

**M1 长期总览。** 维护一条固定的 `[channel-promotion] 待提升特性清单` Issue，按 Cloud 版本、特性和文档逐层展开，显示基线、数量、产品、语言、异常及差异链接。支持查看未归组和未排期内容。更新原文，折叠详细差异。只读扫描不生成提升 PR 或改变确认。

**M3 一批一条 Issue。** 负责人建批次，系统按计划版本带入候选，作者核对并补漏。飞书进度表只作参考，作者分别与产品经理核实。作者可调整自己负责的内容，整体延期由负责人核实后通知相关作者。保留原计划、调整记录和实际版本。其他手册的关联项显示在总览，不计入本批应确认数，跨手册依赖仍须核实。

每人一条可更新的个人评论，默认折叠。勾选只改变待提交选择。五项中取消一项再确认，得到四项已确认、一项待确认。暂缓须另行明确，原因选填。未确认且不影响其他内容时，负责人可明确暂缓该项，无需全员等到统一截稿时间。

重要变化（已确认特性延期、候选内容撤回、已确认依赖失效）单独评论并点名负责人，说明具体影响。普通确认和润色只更新总览与原评论。负责人手动催办。通知送达与否不影响决定生效或合入检查。

### 6.5 差异报告

获准展示的报告都要能直接在浏览器中打开，无需下载构建产物。

- 默认写入 GitHub Actions 的运行摘要页。每个特性一个摘要步骤，issue 中的链接打开该运行的摘要页。
- 单个特性超过摘要页容量（每步 1 MiB）时，把报告写成 Markdown 文件，存入专用分支 `channel-promotion-reports`。链接指向固定提交。
- 总览和评论只放适合仓库可见范围的摘要。受限预览单独鉴权，不把受限正文写入公开报告或日志。

展示方式参照中文翻译审校 PR（例如 #2867），这类 PR 的正文由 `localized-docs/core/pr-body.ts` 生成。建议按以下顺序组织报告。

1. **结论和入口**　涉及的单元数量和需要确认的事项数量，附上受影响页面的源文件链接。
2. **需要确认的事项**　阻塞原因、指向隐藏页面的链接、未归组项等。每项链接到源文件对应行，展开后可以查看依据。
3. **来源和自动检查**　折叠显示 master 和 dev 提交，PR 报告还要写明 PR head，以及依赖检查和验证结果。
4. **变更摘要**　表格列出页面、小节、所属单元、变化类型（新增、修改、删除）和适用范围。
5. **逐行差异**　每页一个折叠的 `diff` 代码块，标题标出增删行数。30 行以内默认展开，超过 200 行时截断。
6. **小节对照**　按页面分组，只列出有差异的小节。每节折叠，展开后上下显示两个版本的渲染内容。

- 某一侧没有这个小节时，显示“（此小节无内容）”。小节超过 60 行时截断，并链接到完整内容。
- 整页新增或整页删除时，用一个折叠区块展示整页内容。
- 同页有多个特性时，全量盘点展示全部差异，试算和提升 PR 只展示所选内容引起的变化。
- REST 生成页面的正文只有 `<RestSpecs>` 组件，参数等结构化变化用表格列出前后的值，接口和参数描述按两个版本对照。
- `<Tabs>`、`<Admonition>` 等 MDX 组件在 GitHub 上会显示成原始标签，展示时把标签名转成普通文字。相对链接和图片改成指向固定提交的完整地址。

实现上复用 `pr-body.ts` 导出的 `extractChannelDiffSections` 和 `buildSingleFileEnglishDiff`。前者比较任意两份 Markdown，清单和 PR 报告都能使用。通道视图取自生成后的页面正文（去掉 front matter），用 `projectCurrentNext` 拆分。需要直接读取带 `<Feature>` 的源文件时用 `projectFeatures`。渲染代码放在 `packages/docs-tooling/src/promotion/`，不修改 `localized-docs/`，避免触发全量重建。

### 6.6 快照

每次扫描生成 `promotion-inventory.json`，保存来源提交、运行标识、绑定和逐项指纹，供执行器复核。仅使用可信运行的结果，过期或无法验证时先刷新。批次决定和历史单独持久化，不能依赖暂存的报告或 Issue 文本恢复。

指纹变化触发影响分析。结合范围、语义、依赖、共用开关和两版实际输出决定是否需要重新确认或审批。无关的文件变更、清单刷新或独立新增项不使原有决定失效。

## 7. 确认、试算与生成草稿

### 7.1 操作入口

作者可以在 GitHub 直接确认，也可以让 AI 先整理、试算，核实后明确提交。负责人可用相同入口汇总和调整。两者读取同一份批次记录。总览只支持查阅和刷新，批次操作必须能唯一定位批次、操作者和修订。

保留原稿的命令思路，以下是拟议接口。`<id>` 为特性标识，单元标识从清单复制。批次内默认为全部符合条件的单元，列出所有排除项及原因。

```text
/promote refresh                       刷新清单，不改变草稿
/promote <id> dry-run=true             只试算所选单元
/promote <id>[,<id>...]                负责人创建或刷新本批提升草稿
/promote <id> only=<单元>[,<单元>...]   只选指定单元
/promote <id> exclude=<单元>[,<单元>...] 排除指定单元
/promote undo <id>                     负责人从本批候选移除特性
```

`only` 和 `exclude` 只能用于单个特性且互斥。`undo`、`refresh` 为保留字，不提供跨全部特性的 `all`。未知或重复标识、语法错误、过期选择均返回具体原因。`undo` 仅调整未合入的候选，不代替作者撤回，也不回退已合入的内容。M3 只开放试算和批次协作，生成或刷新草稿须等到 M4。

### 7.2 身份、权限和回执

- 拟新增 `channel-promotion-command.yml`，仅处理已登记的同仓库总览、批次 Issue 或提升 PR 上的操作。核验实际发起者和目标，拒绝机器人回复及转述指令。作者仅确认自己负责的项。发布负责人可以排除、暂缓或汇总，不能替作者确认。
- GitHub 指令处理新建评论，勾选另行处理已登记评论的编辑。核对实际编辑者、编辑前后差异和作者最后核实的修订。防止他人代改选项后由本人误提交。若不能可靠核验，退回只读清单和本人新建评论。机器人刷新不覆盖未提交的勾选。
- AI 必须以已验证的本人身份提交明确决定。询问进度、查看差异、整理范围均不产生确认。身份无法核实时保留只读结果和 GitHub 提交入口。
- 保存时核对状态分支原提交。如果已经前进，重读后逐项核实。旧请求不能覆盖较新的撤回。事件标识用于处理重投，作者、批次、目标、动作和所见修订用于识别同一决定。同一评论可多次有效编辑。
- 确认写入成功后再更新展示。回执不明时按操作标识查证，无法确认则显示待核实。评论删除或更新失败时从已保存的决定重建。

### 7.3 作者确认和负责人汇总

1. 固定本次查看的清单、批次修订及源码基线。按特性或个人展开目标。“全部确认”只包括作者刚看到的项，后来新增项保持待确认。
2. 勾选后只读试算。按同一基线对照本次选择前后的当前版文本。列出联动范围、依赖、额外出现的内容和证据缺口。试算不改源码、决定或 PR。
3. 作者明确提交。若五项中一项的产品含义变化，其余四项独立有效，允许先确认这四项。共用开关可分别记录作者意愿，全部相关作者确认后才能整体纳入。
4. 后续写作 PR 在描述里更新受影响范围。原范围内润色沿用确认，新增字段、适用范围或产品含义变化由相关作者再确认。核对实际合入差异后生效。尚未合入的 PR 只提醒。
5. 负责人汇总时按最新记录再次试算。已确认、实际选定、暂缓和待核实分别展示。M3 输出人工执行清单，关联实际 PR，保留回放材料。M4 起才允许生成补丁和草稿。

### 7.4 创建和刷新提升 PR

拟由机器人在 `channel-promotion/<hash>` 分支创建草稿，标签为 `channel-promotion` 和 `awaiting-adjudication`。允许多个批次准备，全局只开放一份待合入的提升 PR。写入阶段串行排队，写前重查候选和远端结果，不能只靠队列判断状态。

候选绑定批次、状态分支修订、已选和排除的目标、作者回执、依赖、基线、补丁、PR 提交及输出摘要。记录原请求和更新原因。只接受负责人明确要求的刷新。刷新在同一 PR 追加提交，遇到人工提交、合并冲突或无法判断的变更时停止，保留现场。

| 后续变化 | 处理方式 |
|---|---|
| 独立新增项已确认，原结果不变 | 原 PR 只提示，保留原预览和审批。负责人主动刷新时，符合条件的新项默认选中，可以取消。明确排除和暂缓的项不会自动选回 |
| 页面、导航、示例、下载或发布范围改变 | 原预览过期。负责人调整并刷新，核对新预览后重新审批。仍有效的作者确认保留 |
| 确认撤回、依赖失效或影响无法核实 | 按第 9 节阻止合入，说明具体原因。系统保留原补丁，等待负责人决定 |

例如已评审四篇指南，后来两篇独立指南就绪。按原范围仍只发四篇。只有刷新、保留新增选择并重新审批后才发六篇。同页新增预览段落时，重新试算证明它仍留在预览版、原范围和结果不变，才可沿用原评审。

### 7.5 写入方式

参照 `shared-guides-promote/open-pr.mjs` 分离准备和写入步骤。

- 准备阶段只读，产出补丁和摘要。
- 写入步骤核验补丁来源、摘要、路径白名单和发起人权限，通过 Git Data API 提交。按步骤限定 `contents`、`pull-requests`、`issues` 和 `actions` 的写权限。
- 写入后运行 `dispatch-pr-validation.js --execute`，并以 PR 分支为 ref 补派 `cloud-docs-validate`、`localized-docs-validate`、`toc-validate`。
- 同一条评论重复投递时不重复执行。

仅在受信任的工作流中执行写入，不能运行来自评论、补丁或待审分支的任意命令。生成补丁、写入批次记录、派发校验和执行合入分开授权。对新提交逐项检查必需校验是否实际完成。

### 7.6 依赖检查

- 对显式依赖，所需单元必须已发布，或在本次选择中。多个原生特性一起提升时，按依赖顺序校验全部声明。
- 对结构依赖，若段落所在页面仍在预览版，页面必须一起提升。REST 参数所在接口同理。
- 检查失败时列出具体依赖关系和阻塞原因，并给出追加依赖单元的命令。执行器不会自动扩大发布范围。

依赖必须核对到具体页面、段落、接口或字段。同一特性中的其他内容已上线，也要查证实际依赖的目标。外部手册尚未接入时保留核实依据，缺口只影响相关选择。

### 7.7 指向未发布页面的链接

只发 Studio 概览时，快速入门若仍隐藏，应检查指向它的句子、列表、表格行、导航、锚点和实际产品依赖。先判断隐藏链接后操作是否仍完整，不能仅删除链接或自动加入快速入门。

- 只有能证明当前版语义完整、预览版保持一致且现有语法允许时，才可提出随同一 PR 审阅的临时限制。列出具体变更，登记目标与恢复条件。
- 不得嵌套或混用现有解析器拒绝的标记，不得直接改生成页面。不能证明安全时列出原文和依赖，阻止按原范围合入，交作者处理。
- 后续提升目标页时重新核查链接及临时限制。无关的既有问题出现在清单中，不影响可独立验证的内容。

### 7.8 草稿报告和页面预览

报告列出已选、暂缓、联动和待核实内容，包含变更文件、语言、产品、依赖、文本差异和提交标识。正文过长时保留结论及可直接打开的完整报告。

**每页提供“提升前”和“提升后”两个受限链接。** 两侧使用同一源码基线、语言和产品，均展示当前版。新增页和退役页明确哪一侧应不可见。区分预期不可见、无权限、过期和生成失败。预览需绑定候选修订及 PR 提交，不能用截图或已过期的预览代替。完整站点浏览能力后置。

## 8. 各来源的提升适配器

每个来源分别声明能否扫描、计算差异、生成补丁和验证。复用 `scan`、`plan`、`verify` 的职责划分。只支持扫描时保留原因，不能因配置了绑定就允许写入。首期写入限于第 8.1、8.2、8.6 节满足验证条件的目标。

### 8.1 Feature

- 复用 `features/adapters/release.ts` 中只改 `stage` 一行的 `prepare` 逻辑，新增独立入口，按已验证的目标类型和影响范围限制写入。原有 `planRelease` 保持不变。
- 用 `reportSources` 生成影响说明。
- 按 8.8 的规则检查，同一页面上其他待发布特性仍在预览版。

### 8.2 TOC

- 先列出目标页面所有挂载点，只有均已选定且通过核对时才删除 `channel: next`，同时支持行内写法和多行写法，保留其余 YAML 字节。
- 如果父分组仍是 `next`，或者页面是分组的 `index`，阻塞并提示。
- 运行 `toc validate`，并比较提升前后的编译结果，确认只有目标页面的通道变化。
- `retire-in-next` 暂不自动处理。

### 8.3 共享指南（后续）

- 复用 `shared-docs promote-guides` 的预览和准备命令，以及 `shared-guides-promote/publication.mjs` 的证据校验。这些脚本目前绑定在 `shared-docs-promote-guides.yml` 上，需要抽出可被新执行器调用的入口。UAT 证据要求保持不变。
- 扩展 `classifyPromotion`，识别版本相同但仍有通道转换的页面，单独核实能否提升。
- 手写 `<NextChannel>` 通过 `shared-guide-block` 处理。同页还有版本提升时，先解包手写块，再在解包后的树上运行版本提升，两者进入同一个 PR。
- 存在打开的 `shared-docs-promote/guides-*` PR 时阻塞。
- 没有独立开关的共享页按整页处理。页面内含多个特性时，在清单中注明。

### 8.4 SDK 手册（后续）

- 调用 `manualPromote` 生成新的 `lock.yaml` 和 `manual.yaml`，执行器需要检出对应的上游仓库。
- 给 `manualPromote` 增加保留云端页面通道的选项，使 C++ 的 4 个导入请求页面可以独立发布。
- 按页或按段提升时，在 `manual.yaml` 中新增 `promoted` 记录，写明已提前发布的页面或差异段，以及当时的 `current` 和 `next` 版本号。
- `shared-docs/core/merge` 合并时，把已记录的差异段直接输出为 next 内容，不再包裹 `<NextChannel>`。整页提前发布时，该页使用 next 版本的正文和 front matter。
- 差异段用 current 和 next 两侧内容的指纹标识。上游 `next` 再次前进后，指纹对不上的记录需要重新确认，不能静默丢弃或扩大范围。
- 所有差异都已提前发布后，推进整本的 `current` 并清空 `promoted`。
- 云端页面 `content/` 中手写的 `<NextChannel>` 按段落解包。
- 存在 `blockedReferences`，或该手册有打开的 `shared-docs-update|promote/<group>-*` PR 时阻塞。

### 8.5 中文指南按块提升（后续）

- 在 `promotion/` 中实现按块解包，复用 `validateChannelTags` 和 `validateUiTags` 校验结果。带 `localized-docs:authored-channel` 标记的块只有被显式绑定时才处理。
- 同一提交中更新 `.baseline.json` 的 `zh_reviewed.source_sha256`。
- 更新分节指纹时，仅对没有人工修改的小节更新 `zh_sha256`，其余保留旧值。否则后续翻译会把提升结果当成人工修改。
- 如果对应英文内容在同一个分组里，要求 `en_baseline.channels.next_sha256` 与 dev 上当前英文 next 视图一致，否则阻塞。
- 有打开的 `translate/zh-guides-<page>` PR 或未决审校项时阻塞。
- 中文是否跟随英文由分组显式决定，不自动推断。只提升英文时，PR 中提示对应中文页面仍有标记。

### 8.6 REST

- 从权威片段解除已选的 `include`，保留未选项的独立限制。不得按整个接口递归清除标记。操作级退役、同名替换和描述分段不自动处理。
- 复用正式生成路径，检查引用方、必填列表、关联示例、各语言页面及下载。运行 `pnpm test:rest-publication-contract`，验证英文站点（含日文）和中文站点。
- 只选未开放接口的参数、共享定义会改变其他未选接口、示例含义不明时指出具体位置，先排除或解决相关依赖。

### 8.7 CLI、Terraform 与 Cloud SDK（后续）

- 整页提升时删除页面级 `nextChannel`。
- 分段提升时按 `channelSegments` 的动作处理。`include` 删除标记，`exclude` 删除对应内容，`replace` 用 `next` 覆盖原内容和各语言译文。
- 处理代码指令时删除 `next-channel-*` 指令行，删除 `current-channel-*` 包裹的内容。
- Cloud SDK 在接入前先从 schema 的 `required` 中移除 `nextChannel`。
- 首页通道变化时运行 `node scripts/generate-reference-presentation.js`，按届时的路径归属合同验证导航，派生文件由同步候选生成。
- 只提升部分页面时，要求首页也已发布，否则阻塞。Cloud SDK 的方法页还要求所属的 client 页面已发布。
- 运行对应的生成器和一致性检查。

### 8.8 通用验证

- 补丁只能修改适配器声明且由 `master` 管理的路径。拟新增的归属配置也须加入相应校验。
- 在同一基线上比较提升前后，`next` 保持一致，`current` 只出现本批已评审的变化。逐项验证未选内容和可见性保持原样。
- 按最新基线重算原候选。比较实际受影响输出和依赖，不能把整个分组文件的指纹变化直接当成审批失效，也不能因 PR 提交未变就省略检查。

## 9. 审批、撤回与合入

**既有审批和发布要求继续生效。** 提升权限拟通过 `CHANNEL_PROMOTION_ALLOWLIST` 配置，缺少授权时禁止创建、刷新或合入提升 PR。拟扩展 `scripts/docs-workflow/write-review-approval.js`，按登记的提升 PR 身份、分支和标签核验。不能只信任可编辑标签。具备资格和写权限的负责人可以审批自己发起、由机器人创建的 PR。仍须满足仓库对独立审核、最新提交、必需检查和分支保护的要求。仍有效的“要求修改”意见阻止合入。新提交使旧审批失效。普通写作 PR 及原单特性试点沿用原流程。

### 9.1 合入前的最后一次检查

- **M3 人工执行。** 发布负责人在合入前按最新批次记录核对实际 PR 差异，发现撤回或改期先调整。机器人只管理清单和回执。
- **M4 和 M5.1 人工合入系统生成的 PR。** 只有在所有允许的合入入口都能拦截失效候选时才开放。撤回记录一旦生效，立即阻止受影响的 PR 合入，保留原补丁和其他有效确认。即使提交未变、此前检查通过或通知失败，旧审批也不能放行。
- **M5.2 可通过 AI 发起合入。** 仅在规定审批已完成且获授权的负责人明确请求后，机器人复核并执行。请求绑定批次、PR、已评审提交及范围。批准 PR、确认文档和查看进度都不会触发合入。执行结果须能查到实际合入提交。

合入前按最新批次决定、依赖、源码基线和 PR 提交再次核对候选。最终检查后任一相关输入变化须重查。只检查 PR 提交无法发现单独写入状态分支的撤回。须在隔离仓库实测旧检查仍通过、状态记录已前进且通知延迟的情况。若能绕过检查，M4 自动草稿仅供隔离对照。若仅机器人合入未通过验收，继续 M5.1 已验证的人工流程。

| 撤回和合入的顺序 | 处理 |
|---|---|
| 先保存撤回 | 自动阻止合入，列出受影响的选项、依赖和共用开关。负责人可等作者重新确认，或排除受影响的整个单元。经负责人明确要求才刷新原 PR，查看新预览并重新审批。系统不得自行删减范围或在恢复确认后自动放行 |
| 先完成合入 | 告知作者实际合入记录，转入更正流程，不报告撤回成功 |
| 结果不明 | 先保存请求，按操作标识及远端记录查证，不重复合入。查明没有合入后，先处理已收到的撤回 |

### 9.2 跟踪到 dev

合入时固定最终采用的 PR、实际提交和目标快照。关闭且未合入的草稿释放占用，保留决定，不计发布。若改用人工 PR，跟踪实际合入的那一份。

- 指南核对 `generated/guides-publish-state.json` 中的 `last_published_master_sha` 与目标提交的关系，结合页面发布回执和真实可见内容。
- REST 核对各适用语言的派生清单、`toolingSha`、实际页面、示例及下载。若下载文件仅在构建时生成，使用对应 `dev` 提交的构建产物。同一绑定的输出全部通过才计一次完成。
- 其他参考手册接入时，按来源补齐派生清单或共享手册回执和实际输出校验。耗时记录仅用于诊断。

若 `dev` 已包含后续提交，逐项核对后续改动对目标及依赖的影响。能证明结果符合预期时可以确认。缺少证据、无法解释差异时保留待核实。明确失败时附原因及运行链接，在原批次恢复并重验，不重复提升。

### 9.3 补发和清理

同一 Cloud 版本补发，可逐项引用责任人、产品含义、范围和依赖均未变化的有效确认，须检查原回执之后的撤回。跨版本重新确认。无法确定版本时允许独立补发，确认只对本批生效。

展开依赖后仍是单人负责，可直接用提升 PR。涉及多人则转为补发 Issue。两种路径都有独立批次编号，重新选择、预览和审批。同一目标不能同时占用两个候选。此前明确暂缓或排除的内容不自动选回。

负责人核实实际上线范围后，按 Cloud 版本汇总各批，单独提交清理 PR。保留暂缓项、依赖及历史。确认不再引用且具备恢复条件后才归档。清理前后 `current` 和 `next` 分别等价。仅凭 `dev` 验证结果不能清理。

## 10. 实施阶段

[25 项候选 PR](https://github.com/liyun95/milvus-zilliz-docs-design/blob/7aa1091561970e0657cb250eff046e2c303e6ae7/docs/implementation/tasks/cloud-release-batches.md)逐项列出前置依赖、可演示结果和验收条件。下表对应开发任务编号，真实发版验证单独留证。建议先从 01 开始，02、03、04 可以并行。

| 阶段 | 任务 | 开放条件 |
|---|---|---|
| M1 只读清单 | 01 英文指南，02 REST，03 共享和中文指南，04 其他手册，05 总览及报告 | 全来源可查。空结果与缺证可区分，重复扫描结果稳定，只写总览和报告 |
| M2 归属和写作 | 06 定义与绑定，07 写作与存量认领，08 指南检查，09 REST 检查，10 分别启用 | 每类先在真实写作 PR 提示，经人工核对后独立启用强制检查 |
| M3 版本协作 | 11 建批，12 指南试算，13 REST 试算，14 个人确认，15 AI 与回执，16 汇总 | 一个真实 Cloud 版本覆盖全部指南和 REST 候选。用新清单协作，人工执行，保存实际依据 |
| M4 草稿与预览 | 17 补丁回放，18 逐页预览，19 隔离建草稿，20 撤回拦截 | 先还原 M3，再对照下一次发版。未验证拦截前只在隔离环境生成草稿 |
| M5.1 人工合入后跟踪 | 21 同步跟踪，22 逐项验证和恢复 | 能定位漏发、误发和证据缺失，失败可在原批次恢复 |
| M5.2 通过 AI 发起合入 | 23 负责人显式请求与最终复核 | 跟踪已验收，且权限、并发、重投、绕过路径均已验证 |
| M5.3 补发和清理 | 24 补发，25 按版本清理 | 同版沿用有效决定，跨版重签，核实实际上线范围后验证清理等价 |

**与原稿工作包的关系。** P1 对应 M1。P2、P4 和 P5 的首期内容进入 M2。P3 分为 M3 试算和协作、M4 草稿与撤回保护、M5 合入与验证。P9 的逐页预览提前到 M4。P6–P8 先扫描，写入另行验收。P0 中中文存量段落和本地工作树单独核查，不把未知改动并入本批。

开发 PR 先用 `pnpm test:for-change` 核对归属和测试覆盖。新增路径补齐测试矩阵和说明，工作流接入策略检查，操作入口在验收后记录到运行手册。拟用 `CHANNEL_PROMOTION_WRITE_ENABLED` 控制提升写入，默认关闭。启用后仍按来源和批次核验。合入能力单独授权。

### 10.1 验收场景

| 场景 | 可复核的结果 | 阶段 |
|---|---|---|
| 共享指南版本不同但发布内容相同 | 标为无可见变化，缺证时保留原因 | M1 |
| 同页多个特性 | 清单展示全部差异，试算和草稿只改变所选特性 | M1、M3、M4 |
| StructArray 跨两篇英文指南 | 识别共用 `stage` 及 SaaS / BYOC 差异，不能误拆 | M1、M3 |
| Studio 暂缓四篇 Notebook | 八篇指南和两个操作均可查。依赖满足时只选另四篇指南和两个操作。核验完成后本批 6/6，特性 6/10 | M1、M3–M5 |
| 只选概览，不选快速入门 | 当前版链接有效，保留可用内容，预览版不变。无法安全处理则阻止原选择 | M3、M4 |
| 已有接口新增两个参数 | 只发 `pageSize` 时，`sortBy` 不得进入参数表、示例、必填列表或当前版下载。预览仍含两项 | M2–M4 |
| 两位作者同时确认 | 只保存本人所见范围，旧请求不能覆盖较新的撤回。取消勾选仍待确认 | M3 |
| 草稿范围变化 | 文本、逐页预览与审批对应同一候选。仅增加独立待办时原选择不变 | M4 |
| 审批后撤回且通知失败 | 提交未变，旧 PR 仍无法通过合入按钮或 API 合入。负责人处理前原补丁不变，其他有效确认保留 | M4、M5 |
| 同一特性分两次发布 | 保留原批结果，补发只处理剩余项。同版与跨版确认分别验证 | M5 |
| 合入后同步失败或存在后续修改 | 失败、待核实和已验证分别显示。恢复后只计一次，未选项仍在清单 | M5 |

## 11. 首期边界和待验证事项

1. **定义与分组。** 特性只定义一次。未归组可以先写，正式提升前补齐关联。暂缓一部分时按现有开关处理。
2. **语言与来源。** 独立中英文指南可分批发布，同一接口的多语言输出一起核验。共享指南保留既有 UAT 要求。新增手册的默认暂存策略、描述分段和同名参数替换后续再定。
3. **协作与权限。** 先实测普通作者能否安全编辑个人清单、AI 如何核实本人身份，以及状态分支如何恢复。保留个人指令入口。定时扫描不能代替合入前复核。
4. **评审与合入。** 首次允许合入系统生成的 PR 前，实测受限预览、审批、撤回及所有可能的合入路径。范围调整由负责人决定。正式上线另行确认。

[原稿对照与评审依据](https://github.com/liyun95/milvus-zilliz-docs-design/blob/7aa1091561970e0657cb250eff046e2c303e6ae7/docs/implementation/cloud-release-plan-comparison-2892.md)保留工作包和原决定的对应关系。后续在实际开发 PR 中记录验证结果，再据此更新维护手册。
