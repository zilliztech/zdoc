# Channel 提升工作流规划（讨论稿）

- 日期：2026-12-28
- 基线：`origin/master` @ `1b181b5d4b`，`origin/dev` @ `0eb4aa8aae`
- 状态：待讨论。本文只做规划，未修改代码或工作流。

## 1. 目标与已确认的决定

目标流程：

1. 写作时默认把新内容放进 next，并归属到一个特性。
2. 每日 watchdog 按特性汇总所有待提升内容，分配 `promotion_id`，附上命令说明。
3. 白名单用户回复 `/promote <id>`，系统生成或更新提升 PR。
4. 白名单用户 Approve 后，人工合入。

已确认：

- 命令在 GitHub issue 或 PR 的评论里回复。
- 执行结果是新建 PR 或更新当前 PR。
- 需要白名单用户 Approve，然后手动合入，沿用现有 `awaiting-adjudication` 的方式。

不做的事：

- 不自动合入，不触发 Jenkins 部署。
- 不改 `content/`、`generated/`、`i18n/` 等 dev 所有的产物。
- 不改变运行时的 current / next 双视图机制。

## 2. 现状

### 2.1 待提升内容

| 来源 | master 上的标记 | 当前数量 |
|---|---|---|
| Feature | `releases/features/<id>.yaml` 的 `stage: next`，英文 Cloud 正文 `<Feature>`，TOC `feature` / `retired_by` | 1 个 feature，2 个正文块，0 个 TOC 绑定 |
| TOC 整页 | `toc/{en,zh-CN}/guides/*.yaml` 的 `channel: next` | en 10 页，zh-CN 1 页 |
| 共享 Guides | `lock.yaml` 的 `current` ≠ `next`，`page.yaml` 中带 `channel` 的 transform，内容文件里手写的 `<NextChannel>` | 40 页版本不同（其中 6 页发布结果无差异），4 页仅有 `channel: current` transform，1 处手写 `<NextChannel>` |
| 中文 Guides | `localized-docs/zh-CN/guides/pages/*/source.md` 的 `<NextChannel>` | 5 页 |
| SDK 手册 | `shared-docs/<sdk>/lock.yaml` 的 `current` ≠ `next` | 6 本，实际差异都在 `AlterCollectionProperties` |
| SDK 云端页面 | `shared-docs/<sdk>/manual.yaml` 的 `cloud_pages.*.channel: next` | C++ 4 页 |
| REST | `x-next-channel` | 2 个接口，1 个响应字段 |
| CLI | `examples` 中的 `# next-channel-start` | 1 处 |
| Cloud SDK / Terraform | 片段上的 `nextChannel: include` | 512 页 / 52 页 |

### 2.2 可复用的实现

| 能力 | 位置 | 限制 |
|---|---|---|
| Feature 声明与投影 | `packages/docs-tooling/src/features/{schema,parser,project}.ts` | schema 是严格对象；正文块只支持英文 Cloud Guides |
| Feature 影响报告 | `features/report.ts`、`features/impact.ts` | 只覆盖英文 Cloud 正文和 TOC |
| Feature 提升补丁 | `features/adapters/release.ts` 的 `planRelease` | 受试点限制：仅 `sites: [en]`、每页一个新增块、无 TOC 绑定 |
| 共享 Guides 提升 | `shared-docs/adapters/promotion.ts`、`scripts/docs-workflow/shared-guides-promote/` | 需要英文 UAT 证据；`GUIDES_UAT_BOT_ID` 未配置 |
| SDK 手册提升 | `shared-docs/commands/promote.ts` 的 `manualPromote` | 整本提升，并会一并提升该手册里 `channel: next` 的云端页面 |
| 中文解包 | `localized-docs/core/handoff/promote.ts` 的 `promoteLocalizedSource` | 按整页处理；目前只在构建预览和回放中使用，不会写回源文件 |
| 评论命令执行器 | `shared-docs-proposals-adjudicate.yml`、`cloud-only-upstream-adjudicate.yml` | 只接受 PR 评论 |
| 审批门禁 | `write-review-approval.yml` | 已是 master 必需检查；目前接受任意有写权限的审批人 |
| 校验派发 | `scripts/docs-workflow/dispatch-pr-validation.js` | 只派发 `site-validation`、`shared-docs-validate`、`write-review-approval` |

### 2.3 影响设计的约束

- `releases/` 下任何改动都会让中英文 Guides 全量重建（`toc/core/incremental-plan.ts`）。修改 `features/`、`toc/`、`shared-docs/`、`cloud-docs/`、`localized-docs/` 等编译器目录也会触发全量重建。
- TOC 页面条目只能使用 `channel`、`feature`、`retired_by` 之一。分组和链接条目只支持 `channel`。
- 中文源文件禁止 `<Feature>`；共享 Guides 没有 feature 语法。
- 修改中文 `source.md` 必须同步更新 `.baseline.json` 的 `zh_reviewed.source_sha256`，否则 `localized-docs-validate` 失败。`sync_policy: bilingual_sync` 目前没有被任何流程消费。
- 5 个带标记的中文页面中，`manage-external-collections-console`、`quick-start-to-external-data-lake-search`、`single-vector-search` 的 baseline 里英文 current 和 next 摘要相同，说明这些中文标记没有对应的英文通道差异。
- 共享 Guides 提升把版本号相同的页面判为 `unnecessary`，并拒绝手写 `<NextChannel>`、代码通道指令、整页 channel 和 variant。
- Cloud SDK 的片段 schema 把 `nextChannel` 列为必填。
- 机器人用 `GITHUB_TOKEN` 创建的 PR 不会自动触发 `pull_request` 工作流，需要显式派发校验。

## 3. 总体设计

```text
写作 ──► 绑定特性（默认 next）
            │
每日 watchdog ──► 扫描 master 全部来源 ──► 对照 dev 发布结果
            │
            ▼
固定 GitHub issue：按特性分类的清单 + promotion_id + 命令说明
            │  /promote <id>
            ▼
执行器：鉴权 → 校验快照 → 生成补丁 → 验证 → 新建或更新提升 PR
            │
            ▼
白名单用户 Approve 当前 head ──► 人工合入 master ──► 现有 master→dev 同步
```

核心取舍：**保留各来源现有的标记方式，在上面加一层提升分组。** 这样第一阶段不用改编译器，也不会因为整理分组触发全量重建。

## 4. 提升分组与 promotion_id

### 4.1 分组文件

新增 `config/promotion/groups/<id>.yaml`。放在 `config/` 下，避免落入 `releases/` 的全量重建范围。

```yaml
schema_version: 1
id: zilliz-studio
summary: Zilliz Studio 与 Notebook
depends_on: []
bindings:
  - kind: toc-page
    site: en
    page: what-is-zilliz-studio
  - kind: reference
    manual: rest
    page: get /v2/projects/{projectId}/studio/access
```

规则：

- `id` 使用与 feature ID 相同的格式 `^[a-z0-9]+(?:-[a-z0-9]+)*$`，并与文件名一致。
- 如果存在同名的 `releases/features/<id>.yaml`，该 feature 的正文块和 TOC 绑定自动并入这个分组，分组文件只补充其他来源。
- 只有原生 feature 的特性不需要分组文件，`promotion_id` 就是 feature ID。
- 一个绑定目标只能属于一个分组。同一页面上的不同段落可以分属不同分组。
- 分组状态由内容推导：仍有待提升绑定即为待提升。提升 PR 同时删除已完成的绑定，分组清空后删除该文件。

### 4.2 绑定类型

| kind | 定位字段 | 提升动作 |
|---|---|---|
| `feature` | 同名 feature 声明 | `stage: next` → `stage: current` |
| `toc-page` | `site`、`page` | 删除该页所有挂载点的 `channel: next` |
| `shared-guide` | `page` | 推进 `lock.current`，删除 `current` 专用 transform，去掉 `next` transform 的 `channel` |
| `shared-guide-block` | `page`、`file`、块指纹 | 解包手写的 `<NextChannel>` |
| `zh-guide-block` | `page`、块指纹 | 解包 `include`、删除 `exclude`，更新 baseline |
| `reference` | `manual`，可选 `page`、`segment` | 按手册、页面或段落提升，见 4.4 |

块指纹取块内容的 SHA-256 前 12 位。块内容被修改后指纹失效，该分组在清单中显示为需要重新绑定。

### 4.3 未分组内容

没有归属的标记自动生成临时 ID，例如 `unassigned/shared-guide/upsert-entities`。建议允许直接提升，一次只能提升一项，并在 PR 标题和正文中注明“未分组”。

### 4.4 Reference 的分页和分段

所有 reference 手册都纳入分组提升：REST、CLI、Terraform、Cloud SDK，以及 Python、Java、Go、Node.js、C++、Rust 六本 SDK 手册。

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

- 只写 `manual`：整本手册。
- 写到 `page`：该页面上所有待提升内容。
- 写到 `segment`：页面内的一个段落。

| 手册 | `page` | 可用的 `segment` |
|---|---|---|
| REST | 方法和路径，例如 `get /v2/whoami` | 参数、请求体字段、响应字段、描述片段 |
| CLI | `baseName` | 描述、语法、选项、示例 |
| Terraform | 资源或数据源名称 | 描述、属性、示例 |
| Cloud SDK | `mount#method` | 描述、签名、参数、返回值、示例 |
| SDK 手册 | 相对 `source.dir` 的页面路径 | 合并结果中的差异段 |

结构化字段用字段路径定位。无法用路径表达的段落，例如 SDK 手册的差异段和代码指令块，用内容指纹定位，并在清单里给出可读名称。

规则：

- 段落所在的页面仍在 next 时，必须先提升页面或一起提升。
- 中文和日文版本跟随同一个单元一起提升。
- 部分提升后，未选中的单元留在原分组。整页绑定被部分提升时，改写为剩余段落的绑定。

## 5. 写作默认值

### 5.1 英文 Cloud Guides

- 新页面：TOC 条目写 `feature: <id>`。
- 已有页面的新增或替换段落：用 `<Feature id="<id>">`。
- 更新 `.agents/skills/zdoc-guides-writer/SKILL.md` 和 `scripts/docs-workflow/writer-skill.test.js`，让写作助手在开始写新内容时先确定特性 ID。

### 5.2 PR 检查

新增一个独立的检查脚本，挂在 `toc-validate.yml` 和 `cloud-docs-validate.yml` 中：

- 新增的英文 TOC 页面应绑定一个 `stage: next` 的 feature，或者处于 `channel: next` 并登记到分组。先只提醒，观察一两周后再改为强制。
- 需要直接发布时，在 `config/promotion/direct-releases.yaml` 中登记页面和理由，随同一个 PR 审阅。
- 正文改动无法可靠判断是否属于新特性，只做提示，不阻断。
- 中文新页面继续沿用 `status: hidden` 的注册流程。解除隐藏时，要求绑定允许 `zh-CN` 的 feature、以 `channel: next` 登记到分组，或登记直接发布。
- 页面改名、移动挂载点不算新增页面。

### 5.3 其他来源

| 来源 | 默认行为 |
|---|---|
| 共享 Guides | 上游更新本来就只推进 `next`。新出现的待提升页面进入未分组清单 |
| SDK 云端新页 | 已有 `DEFAULT_NEW_PAGE_CHANNEL = 'next'`，保持不变 |
| REST | 新增接口和参数默认进入 next；已有参数的修改保存为 next 版本。详见 5.4 |
| CLI / Cloud SDK / Terraform | 支持整页和分段暂存，见 5.5。是否默认暂存新增内容，等 REST 跑通后再定 |

### 5.4 REST 通道暂存

已确认：新增的 REST 接口和参数默认进入 next。已有参数被修改时，原内容留在 current，修改后的内容进入 next。这里的参数包括请求参数、请求体字段和响应字段。

#### 表示方式

统一使用 `x-next-channel`，保留现有的 `include` 和 `exclude`，新增替换写法。

| 变化 | 标记 |
|---|---|
| 新增接口 | 接口上加 `x-next-channel: include` |
| 新增参数 | 参数上加 `x-next-channel: include` |
| 修改已有参数 | 节点保留原内容，`x-next-channel` 写成 `replace` 对象 |
| 删除已有参数 | 参数上加 `x-next-channel: exclude` |
| 只改描述文字 | 在描述中使用 `<NextChannel action="exclude">` 和 `<NextChannel action="include">` |

```json
"timeout": {
  "type": "integer",
  "maximum": 60,
  "x-next-channel": {
    "action": "replace",
    "next": {"type": "integer", "maximum": 120},
    "required": true
  }
}
```

原内容留在节点本身，修改后的完整节点放在 `next` 里，包括它自己的 `x-i18n`。`required` 只在请求体或响应字段的必填状态变化时出现，因为它存放在父对象的 `required` 数组里。`next` 内部不能再嵌套 `x-next-channel`。

同一个字段名在 `properties` 里只能出现一次，所以同名参数的修改用替换写法。现有的 `exclude` 加 `include` 配对继续用于字段改名。

#### 渲染

在 `RestSpecs` 入口处按运行时通道投影整份 specs：

- current：去掉 `include` 节点和替换标记。
- next：去掉 `exclude` 节点，用 `next` 替换原节点，并更新父对象的 `required`。
- 描述中的 `<NextChannel>` 标签在投影时一并解析，覆盖英文和 `x-i18n` 中的各语言描述。

请求和响应示例也按投影后的 schema 过滤，避免 current 示例里出现 next 字段。`refGen.js` 生成页面摘要等静态文本时取 current 视图。

#### 写入

- 上游刷新：`applier.js` 在应用完变更后，比较每个片段应用前后的内容，把差异转换成上面的标记。模型不直接写这些标记。
- 新接口采纳：`/adjudicate accept` 默认加 `x-next-channel: include`。
- 手工修改：提供 `pnpm docs-tooling promotion rest-stage`，把相对基线的改动转换成暂存标记。PR 检查发现未暂存的新增或修改时提示。
- 改名、补录和纠错可以通过 `channel=current` 或登记直接发布跳过暂存。
- 已经处于 `include` 的节点内部的改动直接写入，不再嵌套暂存。
- 对象字段里只新增了子字段时，只给子字段加 `include`，不把整个父对象做成替换。

#### 后续刷新

`diff.js` 需要拿 next 视图和上游比较，否则同一处修改会在每次刷新时重复出现。再次修改时更新 `next`，current 内容保持不变。

#### 其他输出

- 可下载的 OpenAPI 文件由 `specBundle.js` 生成，目前会剥掉 `x-*` 并保留 next 内容。改为输出 current 视图。
- 数据面片段同时供 Milvus 使用。现在字段级暂存要求 `x-include-target: ["zilliz"]`。Milvus 投影改为在剥离 `x-*` 之前先取 current 视图，这样数据面也能暂存。
- 共享的 `components` 上的暂存会影响所有引用它的接口，清单里列出这些接口。
- 同步更新 `CUSTOM_ATTRIBUTES.md` 和 `milvusTargetHygiene.test.js`。

#### 提升

`/promote` 删除 `include` 标记，删除 `exclude` 节点，用 `next` 替换原节点，并解包描述中的 `<NextChannel>`。每次刷新产生的暂存默认归入一个以刷新来源和提交命名的分组，审阅人可以拆分。

### 5.5 CLI、Terraform 和 Cloud SDK 的分段暂存

这三类手册都由 JSON 片段生成 Markdown。片段里沿用 `nextChannel` 标记，由生成器转换成页面上的通道标签。

- 整页：页面级 `nextChannel: include`。CLI 目前没有这个字段，需要补上，并在模板和侧边栏输出 `channel: next`。
- 分段：在片段上新增 `channelSegments`，按段落路径记录 `include`、`exclude` 或 `replace`。

```json
"channelSegments": {
  "options/--external-source": {"action": "include"},
  "description": {"action": "replace", "next": "..."}
}
```

分段标记集中放在页面级字段里，不改动选项、属性、参数对象本身，方便和上游比对。`replace` 的 `next` 同时携带各语言的翻译。

生成规则：

- 正文段落输出 `<NextChannel action="include|exclude">`。
- 语法、签名和示例等代码块输出 `next-channel-*` 和 `current-channel-*` 指令。
- 新增一个选项或参数时，对应的语法或签名行一起进入 next。
- 列表项被单独包裹时，保持前后列表结构正确。

需要同步调整的地方：

- 三个片段 schema 都禁止额外字段，需要加入 `channelSegments`。
- Terraform 的 `scripts/verify-terraform-schema-parity.mjs`、Cloud SDK 的 `cloudSdkParity.js` 和 CLI 的漂移检查改为基于 next 视图比对。
- 各刷新流程在更新片段时保留 `channelSegments`，并把新的结构变化写入 next 版本。
- 翻译覆盖层（`meta/i18n/` 和 CLI 的 `x-i18n`）要能提供 next 版本的译文。缺少译文时阻止提升。
- Cloud SDK 的 `meta/i18n/en.json` 会覆盖渲染文本，替换描述时要一并处理。
- 现有 CLI 示例里的 `next-channel-start/end` 继续支持。

## 6. 每日 watchdog

### 6.1 工作流

新增 `.github/workflows/channel-promotion-watchdog.yml`：

- 定时：工作日北京时间 09:30（`30 1 * * 1-5`），在早上的共享 Guides 更新和中文翻译之后。
- 支持 `workflow_dispatch` 手动刷新。
- 权限：`contents: read`、`issues: write`。不写代码，不进入 `docs-production-dev` 队列。
- 登记到 `scripts/docs-workflow/watchdog-known-issues.json` 的 `watchdogs` 列表，纳入每日运维摘要。

### 6.2 扫描

新增 `packages/docs-tooling/src/promotion/`，并在 `cli-main.ts` 注册 `pnpm docs-tooling promotion inventory --master <sha> --dev <sha>`。这个目录不属于编译器输入，编译器也不应反向引用它。

1. 从固定的 master 提交读取各类来源，复用现有解析器（feature catalog、TOC、shared-docs lock 和 page config、localized-docs 通道标签校验）。
2. 从固定的 dev 提交读取发布结果：front matter `channel`、`<NextChannel>`、代码通道指令、REST 页面内嵌的 `x-next-channel`，以及 `generated/en/manifests/cloud-pages` 和 `shared-pages` 回执。
3. 按分组聚合，生成每个分组的状态和指纹。

如果分组涉及的源文件在 master 和 dev 上不一致，标记为等待同步，该分组暂不可提升。

### 6.3 分组状态

| 状态 | 含义 |
|---|---|
| `ready` | 可以提升 |
| `blocked` | 有阻塞原因，例如依赖未发布、绑定失效、UAT 证据缺失 |
| `pending-sync` | master 上的内容尚未发布到 dev |
| `in-pr` | 已在打开的提升 PR 中 |
| `unassigned` | 未归入任何分组 |

### 6.4 issue 内容

维护一个固定标题的 issue：`[channel-promotion] 待提升特性清单`，标签 `channel-promotion`。

- 顶部：master 和 dev 提交、各状态数量、与上次相比的新增和消失项。
- 主体：每个分组一行，列出 `promotion_id`、特性说明、涉及页面数、语言、状态。
- 折叠详情：每个分组的页面和段落清单，以及阻塞原因。reference 内容按手册归类。
- 命令说明和可复制的命令。
- 异常提醒：中英文通道不一致、无差异的共享 Guides 版本、失效绑定。

每天原地更新 issue 正文。只有清单发生变化时才追加一条简短评论，避免每天打扰。

### 6.5 快照

每次运行上传 `promotion-inventory.json` 作为 artifact，记录 master 提交、dev 提交和每个分组的指纹。指纹由分组文件和所有绑定目标的内容计算：TOC 只取目标页面的条目，REST 只取目标节点，避免无关改动让指纹失效。issue 正文里用隐藏注释记录这次运行的 ID。artifact 过期后，执行器要求先刷新清单。

## 7. 命令执行器

### 7.1 命令

```text
/promote <id>[,<id>...]                 生成或追加提升
/promote <id> page=<页面>               只提升组内的一个页面
/promote <id> page=<页面> segment=<段落> 只提升组内的一个段落
/promote <id>[,<id>...] dry-run=true    只预览，不写入
/promote undo <id>                      从当前提升 PR 中移除该分组
/promote refresh                        立即刷新清单
```

`page` 和 `segment` 只能配合单个分组使用。同名页面出现在多本手册时，用 `<manual>:<页面>` 区分。含空格的值加引号。原生 feature 只有一个 `stage`，不支持部分提升。

兼容 `/promot` 作为别名。`undo` 和 `refresh` 保留为命令字，不能作为分组 ID。不提供 `all`，避免一次误发全部内容。

### 7.2 入口鉴权

新增 `.github/workflows/channel-promotion-command.yml`，监听 `issue_comment` 的 `created` 事件。工作流层先用 `contains(github.event.comment.body, '/promot')` 过滤，减少无关运行。

鉴权逻辑放在 `scripts/docs-workflow/channel-promotion/gate.js`，沿用 `shared-docs-adjudicate-proposals.js` 中 `gateComment` 的规则：

- 白名单读取 `CHANNEL_PROMOTION_ALLOWLIST`，未设置时回退到 `SHARED_DOCS_ADJUDICATION_ALLOWLIST`；两者都为空则禁用。
- 拒绝机器人身份。
- 只接受固定清单 issue（由机器人创建且带 `channel-promotion` 标签）或同仓库的提升 PR。
- 执行器自己的回复以固定前缀开头，不会被再次解析。

### 7.3 执行步骤

1. 解析命令。未知 ID、重复 ID、未知参数都会拒绝整条命令。
2. 读取快照 artifact，确认它来自 master 上的 watchdog 运行。
3. 在当前 master 上重新计算所选分组的指纹。指纹变化则拒绝，并提示 `/promote refresh`。
4. 检查依赖：依赖的分组必须已发布，或在同一条命令、同一个提升 PR 中。多个原生 feature 一起提升时，按依赖顺序校验整份 catalog。
5. 对每个绑定调用对应的提升适配器，生成补丁。
6. 在隔离目录应用补丁并验证。
7. 写入提升 PR。

### 7.4 提升 PR

- 分支：`channel-promotion/<hash>`。
- 标签：`channel-promotion`、`awaiting-adjudication`。
- 以草稿 PR 创建，作者为 `github-actions[bot]`，这样白名单里的发起人也能 Approve。
- 全局只有一个打开的提升 PR。写入阶段使用固定并发组 `channel-promotion`，并像现有发布工作流一样设置 `queue: max`，避免连续命令被丢弃。
- PR 正文列出已包含的分组、改动文件、验证结果和后续命令。

每个执行器提交都在提交说明里记录完整的选择列表（分组及其中选中的页面、段落）和评论 ID。更新已有 PR 时，执行器读取这份列表，加上新的选择，在 PR 原来的 master 基线上重新生成完整结果，再追加一个快进提交。如果 PR 上有人工提交，或者已选分组涉及的文件在 master 上已经变化，就停止并说明原因。

### 7.5 写入方式

参照 `shared-guides-promote/open-pr.mjs`：

- 准备阶段只读，产出补丁和摘要 artifact。
- 写入阶段使用 `contents: write`、`pull-requests: write`、`issues: write` 和 `actions: write`，校验 artifact 摘要、补丁路径白名单和发起人的写权限，再通过 Git Data API 提交。
- 写入后运行 `dispatch-pr-validation.js --execute`，并以 PR 分支为 ref 补派 `cloud-docs-validate`、`localized-docs-validate`、`toc-validate`。
- 同一条评论重复投递时不重复执行。

## 8. 各来源的提升适配器

每个适配器实现三个接口：`scan`（发现待提升项）、`plan`（生成补丁）、`verify`（验证结果）。

### 8.1 Feature

- 复用 `features/adapters/release.ts` 中只改 `stage` 一行的 `prepare` 逻辑，导出一个不经过 `pilotPages` 试点限制的入口。原有 `planRelease` 保持不变。
- 用 `reportSources` 生成影响说明。
- 验证：提升后的 current 视图等于提升前的 next 视图，其他待发布 feature 不变。

### 8.2 TOC

- 删除目标页面所有挂载点上的 `channel: next`，同时支持行内写法和多行写法，保留其余 YAML 字节。
- 如果父分组仍是 `next`，或者页面是分组的 `index`，阻塞并提示。
- 运行 `toc validate`，并比较提升前后的编译结果，确认只有目标页面的通道变化。
- `retire-in-next` 暂不自动处理。

### 8.3 共享 Guides

- 复用 `shared-docs promote-guides` 的预览和准备命令，以及 `shared-guides-promote/publication.mjs` 的证据校验。这些脚本目前绑定在 `shared-docs-promote-guides.yml` 上，需要抽出可被新执行器调用的入口。UAT 证据要求保持不变。
- 扩展 `classifyPromotion`：版本号相同但仍有带 `channel` 的 transform 时，也视为可提升。
- 手写 `<NextChannel>` 通过 `shared-guide-block` 处理。同页还有版本提升时，先解包手写块，再在解包后的树上运行版本提升，两者进入同一个 PR。
- 存在打开的 `shared-docs-promote/guides-*` PR 时阻塞。
- 一页只能属于一个分组。页面内含多个特性时，在清单中注明。

### 8.4 SDK 手册

- 调用 `manualPromote` 生成新的 `lock.yaml` 和 `manual.yaml`，执行器需要检出对应的上游仓库。
- 给 `manualPromote` 增加保留云端页面通道的选项，使 C++ 的 4 个导入请求页面可以独立发布。
- 分页和分段提升：在 `manual.yaml` 中新增 `promoted` 记录，写明已提前发布的页面或差异段，以及当时的 `current` 和 `next` 版本号。
- `shared-docs/core/merge` 合并时，把已记录的差异段直接输出为 next 内容，不再包裹 `<NextChannel>`。整页提前发布时，该页使用 next 版本的正文和 front matter。
- 差异段用 current 和 next 两侧内容的指纹标识。上游 `next` 再次前进后，指纹对不上的记录需要重新确认，不能静默丢弃或扩大范围。
- 所有差异都已提前发布后，推进整本的 `current` 并清空 `promoted`。
- 云端页面 `content/` 中手写的 `<NextChannel>` 按段落解包。
- 存在 `blockedReferences`，或该手册有打开的 `shared-docs-update|promote/<group>-*` PR 时阻塞。

### 8.5 中文 Guides

- 在 `promotion/` 中实现按块解包，复用 `validateChannelTags` 和 `validateUiTags` 校验结果。带 `localized-docs:authored-channel` 标记的块只有被显式绑定时才处理。
- 同一提交中更新 `.baseline.json` 的 `zh_reviewed.source_sha256`。
- 分节指纹需要谨慎处理：提升前没有人工修改的小节，把 `zh_sha256` 更新为提升后的值；原本就有人工修改的小节保留旧值。否则后续翻译会把提升结果当成人工修改。
- 如果对应英文内容在同一个分组里，要求 `en_baseline.channels.next_sha256` 与 dev 上当前英文 next 视图一致，否则阻塞。
- 有打开的 `translate/zh-guides-<page>` PR 或未决审校项时阻塞。
- 中文是否跟随英文由分组显式决定，不自动推断。只提升英文时，PR 中提示对应中文页面仍有标记。

### 8.6 REST

- 按 5.4 处理 `include`、`exclude`、`replace` 和描述中的 `<NextChannel>`，保持 JSON 原有格式。
- 接口级的 `exclude` 涉及页面下线，暂不自动处理。
- 验证：运行 REST 生成和 `pnpm test:rest-publication-contract`。

### 8.7 CLI、Terraform 与 Cloud SDK

- 整页提升：删除页面级 `nextChannel`。
- 分段提升：按 `channelSegments` 的动作处理。`include` 删除标记，`exclude` 删除对应内容，`replace` 用 `next` 覆盖原内容和各语言译文。
- 代码指令：删除 `next-channel-*` 指令行，删除 `current-channel-*` 包裹的内容。
- Cloud SDK 在接入前先从 schema 的 `required` 中移除 `nextChannel`。
- 首页通道变化时运行 `node scripts/generate-reference-presentation.js`，把生成的导航文件一并提交。
- 只提升部分页面时，要求首页也已发布，否则阻塞。Cloud SDK 的方法页还要求所属的 client 页面已发布。
- 验证：运行对应的生成器和一致性检查。

### 8.8 通用验证

- 补丁只能修改适配器声明的路径。
- 对受影响的页面比较提升前后的视图：提升后的 next 视图应与提升前相同，提升后的 current 视图只增加所选分组的内容。
- 重新扫描补丁后的树，确认所选单元已清空，其余单元的指纹不变。

## 9. 审批与合入

扩展 `scripts/docs-workflow/write-review-approval.js`：

- 把 `channel-promotion/<hash>` 分支和 `channel-promotion` 标签纳入门禁。
- 对提升 PR，只有白名单内且有写权限的用户的 Approve 才算数。
- 工作流把 `CHANNEL_PROMOTION_ALLOWLIST` 和回退值传给脚本；白名单为空时检查失败。
- 任何有写权限的用户提出 Request changes 都阻断，不受先后顺序影响。现有实现遇到 Approve 会提前返回，这里对提升 PR 收紧。
- 新提交使旧审批失效。

合入由人工完成。合入后走现有的 master→dev 同步，下一次 watchdog 会把这些分组从清单中移除。

分组配置的校验放在 `site-validation.yml` 中，覆盖 `config/promotion/` 和各来源路径的改动。

## 10. 实施阶段

| 阶段 | 内容 | 交付 |
|---|---|---|
| P0 前置处理 | 处理中文 `use-collection-from-a-dedicated-cluster-as-data-source` 未加标记的段落；确认 `current-promotion` 工作树中的改动如何处理 | 独立内容 PR |
| P1 只读清单 | 全部来源的扫描器、`promotion inventory` 命令、每日 watchdog 和清单 issue | 1–2 个 PR |
| P2 分组 | 分组文件 schema 与校验；把存量内容归入分组 | 1 个工具 PR + 1 个配置 PR |
| P3 命令与 PR | 执行器、写入、审批门禁和部分提升；先接入 Feature、TOC、现有 REST 标记和 CLI 代码指令 | 2 个 PR |
| P4 写作默认值 | 写作助手更新和新页面检查 | 1 个 PR |
| P5 REST 暂存 | `x-next-channel` 替换写法、描述标签、运行时投影、刷新写入和下载输出 | 3 个 PR |
| P6 CLI、Terraform、Cloud SDK | `channelSegments`、生成器输出、一致性检查和刷新流程 | 3 个 PR |
| P7 共享 Guides 与中文 | 接入 UAT 证据，扩展共享 Guides 提升，中文按块提升 | 2 个 PR |
| P8 SDK 手册 | 整本提升，再做分页和分段提升 | 2 个 PR |

每个阶段都更新 `scripts/docs-workflow/test-matrix.json` 和对应说明，新工作流加入 `scripts/validate-workflow-policy.js`，并在 `runbook/channel-promotion.md` 中记录操作方法。

P3 上线时用仓库变量 `CHANNEL_PROMOTION_WRITE_ENABLED` 控制写入。先只开放预览，确认结果后再打开写入。尚未接入的绑定类型在清单中显示为 `blocked`。

## 11. 决定与建议

已确认：

- REST 新增接口和参数默认进入 next，已有参数的修改分 current 和 next 两个版本，统一使用 `x-next-channel`，见 5.4。
- 所有 reference 手册纳入分组提升，支持按页面和按段落提升，见 4.4。

以下是建议方案，尚未最终确认：

1. **分组文件的位置。** 独立放在 `config/promotion/groups/`。
2. **未分组内容。** 允许直接提升，一次一项，并在 PR 中注明。
3. **UAT 证据。** 共享 Guides 保持现有要求，其他来源用 dev 上的发布结果核对。在 P7 之前配置好 `GUIDES_UAT_BOT_ID`。
4. **发起人审批。** 允许发起人自己 Approve。
5. **撤回。** 第一版不提供撤回命令，需要时回退对应 PR。
6. **写作默认值。** PR 检查先只提醒，观察一两周后再对新页面强制。正文改动一直只提醒。
7. **清单更新频率。** 工作日每天一次。
8. **CLI、Terraform、Cloud SDK 的默认暂存。** 先提供能力，是否默认开启等 REST 跑通后再定。
9. **中文跟随。** 英文提升时，是否默认把对应中文块一起提升？建议由分组显式绑定。
