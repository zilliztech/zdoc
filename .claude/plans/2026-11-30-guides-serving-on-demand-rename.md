# Serving Cluster → Vector Database / On-Demand → Vector Lakebase 更名替换计划

日期:2026-11-30 · 状态:待拍板执行 · 前置盘点见 `.zcode/scripts/guides-rename-scan/`(report/corpus-scan/nginx-301 三份 JSON)

## 0. 更名映射(默认值,词面可改;执行前需拍板)

产品更名:**Serving Cluster → Vector Database**;**On-Demand Compute/Cluster → Vector Lakebase**。

| 层 | en 现词 | en 新词(默认) | zh 现词 | zh 新词(默认) |
|---|---|---|---|---|
| 产品 | Serving Cluster(s) | Vector Database(s) | Serving 集群 | Vector Database |
| 产品 | On-Demand Compute | Vector Lakebase | 按需计算 | Vector Lakebase |
| 产品 | On-Demand Cluster(s) | Vector Lakebase | On-Demand 集群 | Vector Lakebase |
| 概念 | On-Demand Search | Vector Lakebase Search | 按需搜索 / On-Demand Search | Vector Lakebase 搜索 |
| 概念 | On-Demand Database | Vector Lakebase Database | 按需计算中的 Database | Vector Lakebase 中的 Database |

**zh 计费语义防线(不可触碰清单)**:中文站 Serving/Dedicated 集群分**包年包月**与**按量计费(按需付费)**两种计费模式,与本次更名的 On-Demand 产品**无关**。执行侧三道闸:
1. 任何 zh 替换目标若标题/Labels/slug 命中 `按量计费|按需付费|pay-as-you-go|包年包月` → **拒绝**,除非逐条进白名单;
2. zh 正文替换只允许产品词组模式:`按需计算|按需搜索|按需集群|按需数据库|按需 DQL|On-Demand 集群|On-Demand Search`;**裸 `按需` 一律 report-only**(计数列出,人工裁决,因计费散文常用"按需付费/按需购买");
3. 计费模式页(创建按量计费集群 create-pay-as-you-go-cluster、创建包年包月集群 create-annual-subscription-cluster 等)整体不在目标集。

## 1. 目标集(T1,en live 现状)

en 15 canonical(13 飞书 + 1 shared `database` + 3 页 NEXT)+ 1 section 帽 + 3 ref;zh 11 canonical + 1 section 帽 + 3 ref。逐页清单与当前位置见 `guides-rename-scan/report.json`;结构镜像后 zh 新增 索引/External Collection 两节(不涉更名词)。

### 1.1 页面标题逐页默认映射(可改)

| slug(现) | en 现标题 → 默认新标题 | slug 改? | zh 现标题 → 默认新标题 |
|---|---|---|---|
| quick-start | Quickstart to Serving Cluster → **Quickstart to Vector Database** | 否 | 快速开始:使用 Serving 集群 → **快速开始:Vector Database** |
| quick-start-to-on-demand-search | Quickstart to On-Demand Search → **Quickstart to Vector Lakebase** | 是→`quick-start-to-vector-lakebase` | 快速开始:按需搜索 → **快速开始:Vector Lakebase** |
| on-demand-search | On-Demand Search → **Vector Lakebase Search** | 是→`vector-lakebase-search` | 按需搜索 → **Vector Lakebase 搜索** |
| connect-to-serving-cluster | Connect to Serving Clusters → **Connect to Vector Databases** | 是→`connect-to-vector-database` | 连接到 Serving 集群 → **连接到 Vector Database** |
| connect-for-on-demand-search | Connect for On-Demand Search → **Connect for Vector Lakebase** | 是→`connect-for-vector-lakebase` | 连接按需搜索 → **连接 Vector Lakebase** |
| dql-sessions-external-collection | On-Demand DQL Operations → **Vector Lakebase DQL Operations** | 否 | 按需 DQL 操作 → **Vector Lakebase DQL 操作** |
| database(shared) | Database in Serving Clusters → **Databases in Vector Database**(措辞待拍) | 否 | Serving 集群中的 Database → **Vector Database 中的 Database** |
| on-demand-database | Database for On-Demand Search → **Databases in Vector Lakebase** | 是→`vector-lakebase-database` | 按需计算中的 Database → **Vector Lakebase 中的 Database** |
| on-demand-cluster | Create On-Demand Cluster → **Create a Vector Lakebase** | 是→`create-vector-lakebase` | 创建 On-Demand 集群 → **创建 Vector Lakebase** |
| manage-on-demand-clusters | Manage On-Demand Cluster → **Manage Vector Lakebase** | 是→`manage-vector-lakebase` | 管理 On-Demand 集群 → **管理 Vector Lakebase** |
| monitor-on-demand-cluster | Monitor On-Demand Clusters → **Monitor Vector Lakebase**(NEXT) | 是→`monitor-vector-lakebase` | 监控 On-Demand 集群 → **监控 Vector Lakebase** |
| on-demand-metrics-reference | On-Demand Metrics Reference → **Vector Lakebase Metrics Reference**(NEXT) | 是→`vector-lakebase-metrics-reference` | On-Demand 指标参考 → **Vector Lakebase 指标参考** |
| understand-on-demand-compute-usage | Understand On-Demand Compute Usage → **Understand Vector Lakebase Usage**(NEXT) | 是→`understand-vector-lakebase-usage` | 了解 On-Demand 计算用量 → **了解 Vector Lakebase 用量** |
| on-demand-compute-cost | On-Demand Compute Cost → **Vector Lakebase Cost** | 是→`vector-lakebase-cost` | 按需计算费用 → **Vector Lakebase 费用** |
| on-demand-compute(section 帽) | On-Demand Cluster → **Vector Lakebase** | 帽 slug 不产 URL,改 Labels/Docs.text 即可 | 按需计算 → **Vector Lakebase** |

slug 决策说明:改 slug 的 10 条全部需要 301;`quick-start`/`database`/`dql-sessions-external-collection` 本身无产品词,默认保留。**`/docs/vector-lakebase` 已被 301→/docs/home 占用(en L3229+ja L3803),新 slug 全部避开裸 `vector-lakebase`**;上表新 slug 已预检 nginx 与 contracts 无占用。

## 2. 执行分阶段

### P0 拍板(阻塞项)
①上表词面/复数/slug 三列确认;②zh 新词是否全用英文(默认是,与 zh 现状混用风格一致);③改 slug 的 10 条是否全改(可缩减)。

### P1 Base 行层 + 文档标题(脚本 `guides-rename-apply.js`)
- 飞书文档标题改名(docx 层,canonical 页显示标题来源)——单行试改 1 页→验证→批量;
- Base 行:section 帽 Docs.text(`On-Demand Cluster`→`Vector Lakebase`、`按需计算`→`Vector Lakebase`)、Labels 列(quick-start 两站、zh 各页 Labels)、Slug 列(拍板改的行);
- zh 计费防线三道闸内建;每项写后读回;dry-run 默认;
- ref 行(6 条)Labels 同步改;
- **窗口纪律**:紧随一班例行 fetch 完成后开工,en+zh 两 Base 同窗完成,结束后手动 dispatch 一次 fetch(en+zh)验证。

### P2 飞书正文词面 sweep(第二脚本,先 dry-run 清单)
- 范围=en guides ~91 文件词组命中 + zh ~86(产品词组模式)+ 计费排除清单;shared 页(`database`)=上游 milvus-docs PR,不在本 sweep;
- 正文替换用 docx block 级 text_run 改写,逐块备份(diff 落档),mention/链接元素不动;
- frontmatter 类(Labels/description)随 Base 行/文档元数据一并改。

### P3 跳转层(仓库 PR,master 常规)
- `deploy/en/nginx.conf` + `deploy/zh-CN/nginx.conf`:新增 10×2 条 301(旧 slug→新 slug,含 ja 变体);**翻新存量 44(en)/18(zh)行 destination**;
- `deploy/contracts/{en,zh-CN}-redirect-target-routes.json` 同 PR 增删 11 条路由;
- 提前注册 301 禁令解除条件=对应新页已过 fetch 且生产可见(nginx:3237 纪律);
- GA4-404 watchdog 作为兜底观测(改名上线后两周零新增 404 为验收线)。

### P4 Base 内入链
- mention 重指:en 24 页/zh 17 页(变更日志/版本说明书/FAQ 机械批量;脚本从 `report.json` 出清单逐条 docx 链接元素改 token 不变→**mention 指的是 token,token 不变则零改动**;需改的是链接文案词面,随 P2 sweep);
- 硬 `/docs/<slug>` 链接 16 处(en7/ja7/zh2)改新 slug;
- ref 行 6 条无 token 变化,零改动。

### P5 旁支
- **ja 站**:399 页由发布管线再生,en 改完触发再生;nginx ja 变体随 P3;
- **REST 参考**:en 70/zh 85/ja 72 文件词面=上游 OpenAPI fragment(`packages/docs-tooling/src/reference/rest/meta/openapi/`)改 description 后 regen,禁手改;titles.json 不涉;
- **shared-docs**:milvus-docs 上游 PR(5/22 文件),走设计仓提案通道;
- **byoc Base**(第二张 bitable):en 13 页同名副本+26/33 词组文件,zh 4 页,同样 P1/P2 流程,建议同窗第二批。

## 3. 验证门
1. P1 后:两站各一次手动 fetch,核对 15+11 页标题/侧栏帽/Labels;
2. P3 PR:`pnpm test:workflow-policy` + redirect contract 测试 + `git diff --check`;
3. 上线后:`release-notes-2611` 等变更日志页旧 slug 链接抽查;GA4 404 面板两周观察;
4. zh 计费防线:`创建按量计费集群`/`创建包年包月集群` 及正文"按量计费"字样 grep 零变化。

## 4. 本轮已完成(2026-11-30)
- **zh 结构镜像已实弹落 Base**(11 项:新建 External Collection 节 reczz28fgvCXmNzs + 索引节 reczz28fgvEfEOAn,7 个 reparent,删除 Rule-based Reranker 节),全部读回校验;
- 剩余手动步骤:**zh UI 拖两行**——`索引` 根节拖到 Schema 之后(对齐 en 位置 Schema 与 Insert & Delete 之间)、`External Collection` 节在 Collection 子项内对齐 en 相对序(新建行落在表尾);
- 下一班例行 fetch 会读到 en+zh 新结构(en 侧 3 个新节 Docs.text 假链接命名与既有 Organizations/Clusters 同约定,无破坏)。
