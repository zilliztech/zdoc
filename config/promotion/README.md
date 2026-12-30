# Cloud 文档的特性归属

在 `config/promotion/groups/<id>.yaml` 中记录英文 Cloud 指南和 REST 待发布项的归属。普通纠错无需登记。这里的版本指 Cloud 计划版本。实际可见范围由原有的正文、目录和接口开关决定。

## 复用已有特性

先查 `releases/features/`。如果原生特性已覆盖所需内容且无需补充计划或负责人，可以省略分组文件。需要补充时，用同名文件和 `extend`。例如以下配置可以把两位作者负责的页面和参数列在同一特性下。

```yaml
schema_version: 1
mode: extend
id: example-search
planned_version: "2027.01"
owners: [guide-writer]
bindings:
  - kind: feature
    key: body
  - kind: toc-page
    site: en
    page: example-console
    planned_version: null
  - kind: reference
    manual: rest
    page: "post /v2/example/search"
    segment: parameters/query/limit
    owners: [api-writer]
    key: limit
```

这是语法示例。将示例标识换成仓库内真实存在的特性、页面、接口和 GitHub 用户名。每个绑定可以填写 `source_pr` 记录来源 PR 编号。省略计划版本时继承特性计划，显式填写 `null` 表示未排期。

- `feature` 对应本特性的原生开关。省略它时，清单仍会列出原生开关控制的全部待发布页面。
- `toc-page` 对应英文目录中独立的页面通道。父目录统一控制多个页面时，应把这些页面放在同一个联动单元中。嵌套的预览开关仍需核对上层限制。涉及共享指南或其他手册的共用开关、退役标记和历史标记不能作为新页独立认领。
- `reference` 使用小写 HTTP 方法、一个空格和完整路径。省略 `segment` 时匹配该接口所有待发布开关。若接口和部分参数各有独立开关，用 `segment: "$operation"` 单独认领接口的外层开关。只认领一个参数时写 `parameters/<位置>/<名称>`。请求或响应字段按解析后的接口内路径填写，例如 `responses/200/content/application~1json/schema/properties/status`。路径段中的 `~` 写成 `~0`，`/` 写成 `~1`。同一共享字段影响多个接口时只认领一次。

## 登记没有原生声明的内容

例如两篇页面和一个接口各有独立的预览标记，可以建立一个 `standalone` 分组。文件名与 `id` 保持一致。首次新增同名原生声明时，在同一 PR 内将说明和特性依赖迁入原生声明，把分组改成 `extend` 并移除分组里的 `summary` 与 `depends_on`。

```yaml
schema_version: 1
mode: standalone
id: example-project
summary: 项目管理
depends_on: []
bindings:
  - {kind: toc-page, site: en, page: example-project-overview, key: intro}
  - {kind: toc-page, site: en, page: example-project-create, key: create}
  - {kind: reference, manual: rest, page: "post /v2/example/projects", key: endpoint}
units:
  - {id: introduction, bindings: [intro]}
  - {id: creation, bindings: [create, endpoint], depends_on: [introduction]}
```

一般可以省略 `units`，清单按实际开关划分发布单元。只有必须一起变更或需要声明依赖时才显式组合。组合中的绑定应有相同计划版本。每个绑定只能出现在一个单元里，共用开关不能拆分。无需给 Markdown 段落加编号。

例如接口和参数都只在预览版展示，接口先上线，参数留待下一版。为两者分别设置绑定，参数所在单元会自动依赖接口所在单元。只认领参数时，报告用 `unresolvedSwitches` 列出尚未归组的上层开关。仅在历史发布记录中出现的引用可供核对，不能认领。

## 试算英文指南的发布范围

从清单 JSON 的 `releaseUnits` 中复制单元的 `id`，使用与清单相同的源提交试算。下面以一个原生特性为例，实际运行时换成该提交中仍处于预览阶段的单元。

```bash
pnpm --silent docs-tooling promotion preview-guides \
  --master "$(git rev-parse HEAD)" \
  --unit external-collection-structarray-projection/switch/feature/external-collection-structarray-projection \
  --format markdown
```

- 重复传入 `--unit` 可一起试算多个单元。选择页面的一部分时，还可逐项传入 `--target en/cloud/<page>`，列出期望涉及的所有页面。共用开关如果还会带出其他页面，报告会标出超出选择的目标。
- 对照每个产品的目录挂载、源码位置、当前版预计新增或移除的内容，展开查看文本差异。链接行号对应试算后的文本。若目标仍在预览版，先核对是否要一起发布，再调整选择并重新试算。
- 目录变化可能同时显示快捷链接、影响共享指南，或让其他页面的链接失效。报告按 SaaS 和 BYOC 分开提示。移除页面时也核对仍然可见的指南是否指向它。长文本差异会标出省略的行数。
- 命令只读取指定的 Git 提交。结果含预览正文，请留在本地。缺失的依赖不会自动补选。包含 REST 的联动单元需要另行核对。本次试算不涉及实际部署，也不保存发布决定。

## 核对结果

将改动提交到本地分支后，指定包含待核对文件的源提交和一份可用的发布提交。命令只读取固定 Git 对象，工作区中的未提交修改不会生效。

```bash
pnpm --silent docs-tooling promotion inventory \
  --master "$(git rev-parse HEAD)" \
  --dev "$(git rev-parse origin/dev)" \
  --format markdown
```

先看待核实项、负责人和未归组范围，再核对各单元影响的指南和接口。删除格式参数可查看 JSON 的 `releaseUnits`、`unassigned` 和 `unassignedRest`。分组无效时，清单保留原生归属和各来源结果，并记录问题。修复后重新运行。报告含预览正文，请在本地核对，避免复制到公开 Issue 或评论。

如果使用部分克隆，清单不会自动从远端补取缺失的 Git 对象。比如 REST 提示无法核实某种语言的生成记录时，可以联网读取同一个发布提交中的记录，再用原来的两个提交重跑。若文件确实不存在或工具提交仍不可用，保留待核实状态。

```bash
dev=$(git rev-parse origin/dev)
for site in en zh-CN ja-JP; do
  git show "${dev}:generated/$site/manifests/rest-derivation.json" > /dev/null
done
```

## 提交写作 PR 前核对范围

手写和 AI 辅助使用同一条命令。先提交本地改动，再比较整个分支。以下命令假设本地的 `origin/master` 已更新。

```bash
target=$(git rev-parse origin/master)
pnpm --silent docs-tooling promotion review \
  --base "$(git merge-base "$target" HEAD)" \
  --target "$target" --head "$(git rev-parse HEAD)" \
  --format markdown
```

- 先看本次涉及的特性、发布单元和未归组项。再看各产品的指南变化、接口引用、适用语言和下载路径。未改动的存量项默认折叠。正式发布前仍需核对实际产物。
- 已登记的特性可以复用。发现同名声明、旧分支上的定义与目标分支不同，或存在未归组项时，先核对原文。作者确认后再提交关联。无需一次补齐历史归属。
- 提交到 `master` 的写作 PR 会在 **Cloud writing review** 运行摘要里补充同仓库其他开放 PR 的声明路径，包含草稿。路径只提供线索。另一位作者正在登记同一特性时，可以先保留独立预览标记，等声明合入再补绑定。若对方关闭 PR 或改名，重新运行检查。
- 本地命令默认不查询 GitHub。省略 `--target` 时以分支起点为准。缺少开放 PR 记录、查询不完整或记录过期时，报告会提示补查。去掉 `--format markdown` 可读取相同范围的 JSON，适合交给写作助手整理 PR 描述。

将核对后的本次范围放在 PR 描述里。追加提交后更新说明。摘要不会替作者确认，也不会自动写入 PR 或修改文档。

## 查询英文指南的生成和 UAT 进度

从特性或写作 PR 涉及的文档中找到要核对的指南。沿用清单中的目标标识，独立英文指南使用 `en/cloud/<页面 ID>`，共享指南使用 `en/shared/<页面 ID>`。未登记特性的日常修改也可以查询。

更新本地的 `origin/master` 和 `origin/dev` 后运行以下命令。将示例替换成要查询的页面。每个 `--target` 指定一篇指南。

```bash
pnpm --silent docs-tooling promotion guide-status \
  --master "$(git rev-parse origin/master)" \
  --dev "$(git rev-parse origin/dev)" \
  --target en/cloud/external-collection-limits \
  --target en/shared/use-array-fields \
  --check-uat --format markdown
```

- **Source at master** 表示所选源提交中能找到这篇指南和目录位置。核对具体 PR 时，另查合并记录和实际改动。已存在的页面也可能还有未合入的 PR。
- **Generated on dev** 分别核对 Cloud 和 BYOC 的生成文件和回执。`Waiting for sync` 表示已记录的输入与所选来源不同。遇到 `Unverified`，先检查本地是否缺少 Git 对象，再核对回执和产物。新文件在旧回执中缺失时，只有旧输入可核实才能判断为等待同步。
- **Next vs Current** 比较生成文件中两个通道的正文。同一篇指南在不同产品下可能只有一边有改动。
- **UAT Next** 比较站点构建记录所指提交中的 Next 正文和路由。`Matches dev` 表示正文与所选 dev 一致。`Inputs differ` 表示该构建的输入与所选源版本不同。单凭差异无法判断哪个版本更早。构建记录缺失、含有未提交改动、无法绑定提交、读取失败、核对期间变化或页面路由缺失时分别标明，保留能核对的 dev 进度。需要时打开链接检查实际显示效果。这里不要求 Writer 验收，也不判断生产可见性。

省略 `--format markdown` 可获取 JSON，按 `pages[].id` 和 `products[].manual` 区分各产品的进度。报告不包含正文。默认仅检查本地提交。指定 `--check-uat` 后，命令在核对前后各读取一次英文 UAT 的公开构建记录，首次读取失败时停止查询站点。它不发送页面清单，不自动拉取缺少的 Git 对象，也不写入工作台、GitHub 或发布记录。站点快照仅供排查，正式部署凭据仍按[发布手册](../../runbook/feature-release.md)核对。
