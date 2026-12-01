# Rust SDK Reference 绿地接入(手册级,剧本 B)

2026-11-27 规划定稿。node 手册级迁移稳态后的第二条 SDK;用户拍板:①跳转链接**全量入口**;②争议模块**对齐 node 现状**(FileResources/CDC exclude,Snapshots 收录+ON REQUEST);③上游 0 命名块,**照发、标记递延 Phase 2**。

## 一、侦查结论(2026-11-27 实证)

### 绿地确认
- rust 在 zdoc 全仓零存在:registry(manuals/registry.ts 无 rust 条目)、redirect 契约(en/zh-CN-redirect-target-routes.json)、path-filters.json、localization inventory、content/en|zh-CN、i18n/ja-JP、site-config、apps/docs 全部 0 命中 → 无迁移对账、无 zdoc 内 301 需求。
- shared-docs/ 现只有 guides(pages 布局)+ node(manual 布局)两组;go 仍是飞书 drive。

### 上游(web-content,milvus-io,master)
- `API_Reference/milvus-sdk-rust/`:v2.6.x(148 md)+ **v3.0.x(182 md,接这轨)**;SDK crate 3.0.4(release 2026-11-17);目录近活跃(11-25 rerank 族、11-24 aggregation/iterator 类型)。
- v3.0.x 结构:Authentication 30 / Collections 38(含嵌套 `Collections/Function/` 6 页:Function, BoostRerank, DecayRerank, ModelRerank, RRFRerank, WeightedRerank)/ Management 35 / Vector 22 / Snapshots 11 / ResourceGroup 8 / Database 7 / Partitions 7 / DataImport 6 / CDC 4 / Client 4 / FileResources 3 / About.md 1。
- 形态:0 front matter、0 `div.alert`、0 doc:block 命名块(→ transforms 无挂载点,首版照发);65/182 文件有相对 .md 内链;21 文件散文含 "Milvus"(产品名 warn-only);7 文件含连接值(较 10-29 设计快照 +2)。
- 页面形状:H1 `# create_user()` + `**REQUEST FIELDS:**` 粗体伪标签;方法页 snake_case,类型/枚举页 PascalCase。
- **嵌套模块**:`expandManualPages`(`packages/docs-tooling/src/shared-docs/adapters/manual-page.ts:177-184`)取 `segments[0]` 为模块 → `Collections/Function/BoostRerank.md` → pageId `Collections-BoostRerank`,不炸;Function 族平铺进 Collections 分类(外观取舍,首版接受)。
- 连接值 7 文件:Client/ConnectConfig.md、Client/MilvusClientV2.md、Client/RetryConfig.md、Client/TelemetryConfig.md、DataImport/BulkImport.md、CDC/update_replicate_configuration.md(对端集群地址语义!)+ About.md(排除)。
- 上游自带云专属文案:`DataImport/BulkImport.md` 明写 object_urls/volume_name 是 "Zilliz Cloud only."(无需 cloud_pages 补)。

### 接线面(WP-R1 三硬编码现状)
- 已消:lock push-guard 按布局派生(`.github/workflows/shared-docs-lock.yml:158-190`);watchdog 双布局(`scripts/docs-workflow/shared-docs-pin-drift.js:235-254` manualScan);watchdog workflow 动态加载 groups.ts 自动枚举新组。
- 剩余:**组名单三副本**——`core/groups.ts:6` + `adapters/detect-groups.cjs:12` + `shared-docs-lock.yml:163`(workflows.test.ts:94-101 相等断言钉住);另 `group-context.ts:32` 错误文案、`workflows.test.ts` 各 fixture、`content-groups.test.js:14/58/63-81` 顺序 pin。
- checkpoint/manifest 全自动:`workflows/groups.ts:215-268` 派生 shared-pages/<group>、shared-manuals/<group>.json(hasSharedSources)、lark-revisions/<group>.json(无条件);prepare-shared-upstream.js 只认 source.yaml。cli-main 校验对无 sidebar 新手册跳过(首 fetch 前不红)。

### 站内入口(跳转链接落点)
- **自动派生**(registry → `pnpm generate:reference-presentation` 五文件):navbar「API & SDK」下拉(en.ts:57-63 / zh-CN.ts:40-46)、docs-ui referenceTargets/侧栏 rail/路由分类。唯一手工件:**icon**——`packages/docs-ui/src/en/navigation/navIcons.tsx:18-32` + `packages/docs-ui/src/shared/icons/brands.tsx` + `apps/docs/static/img/rust-icon.svg`(IconBar 硬依赖 @site/static/img/<kind>-icon.svg)。docs-ui 是 CI 构建盲区,须本地 typecheck+vitest。
- **飞书源侧**(content/en|zh-CN/guides 是 fetch 产物,master 手改必被覆盖):
  - guides home SDK 列表(en `home.md:924-932` / zh `home.md:899-909`);
  - install-sdks(en + zh×2,首段 :26 + 兼容表 :36-39);
  - agents-and-prompts ×4(en byoc+guides :134-142 / zh saas :169-177 + byoc :134-142);
  - guides Base「客户端参考」类目 Rust 链接行(en+zh 两表;generated/en/sidebars/guides.sidebar.js:2553-2595 是其投影)。
  - ja:guides 侧栏链接翻译随翻译管道;reference 树 ja 由翻译管道生成(回落英文)。
- /reference 根 = nginx 301 → /reference/restful(en.conf:288-290 / zh.conf:274-276),无 SDK 清单页。
- SDK 着陆页间无互链惯例(散页仅自链);guides 代码组已有 Rust tab(cloud-sdk-tabs.yaml:12-13)。

### 跳转/301 机制(本期不需要,备查)
- 规则=nginx `location = /X { return 301 /Y; }` 单行扁平块;lint=`deploy/contracts/container.test.mjs:326-429`(目标须落在 sitemap 快照/conf 链/allowlist);ja 双胞胎断言(:516-542,JA_MIRROR_EXEMPTIONS=[]);SPA map=nginxRedirectRules.ts:50-62。
- 反应式管道:ga4-404-remediation(每日 cron,conf-rules.js 是唯一写入器,ja 双胞胎派生)。

### node 先例(registry 模板)
- node 条目 registry.ts:439-473:shared('shared-docs/node') + chineseTranslation local(content/zh-CN/reference/api/nodejs/nodejs);en publication preservedFiles ['nodejs.md'];presentation referenceKind 'nodejs' / sidebar 'node' / sidebarKey 'nodeSidebar' / icon 'nodejs' / href '/reference/nodejs' / groupOrder 3 / navOrder 3 / documentIdPrefix 'api/nodejs/nodejs' / landingPage 'api/nodejs/nodejs/nodejs.md' / minima。
- 着陆页形状(go.md 模板):title `… | Cloud`、slug /<sdk>、sidebar_label Overview、displayed_sidebar <sdk>Sidebar、sidebar_position、beta FALSE、notebook FALSE、尾 `<DocCardList />`;masterAuthoritativePaths 逐字登记(preserved-files-gate.js:27-39 强制)。
- node现行 exclude(master):开工时以 live 文件为准,起始矩阵=node 10 条 ∩ rust 模块 ∪ 拍板四项。
- zh-CN 着陆页归翻译管道(node zh publication 无 preservedFiles)。

---

## 二、拍板记录(2026-11-27)

1. 跳转链接=全量入口(自动派生 + 飞书源侧散页 + guides Base 侧栏行)。
2. 争议模块对齐 node 现状。**W0 复核后的两处 live 证据修正(已向用户报告)**:
   - FileResources → **发布**(node live 已发布;#1450 merged 11-23 wire 实证 `file_resources` 3.0 轨 code 0 + REST v2 spec 发布 `file_resources/*`;我选项文案所引「REST 片段实证不支持」是 10-28 陈旧证据)。
   - Snapshots → 发布,**不打徽章**(node live Snapshot 全部 `beta: false`;我选项文案所写 ON REQUEST 以 node live 为准推翻)。
   - CDC → exclude 维持(REST v2 零 CDC CRUD,仅 replication-lag 指标;Go 云上虽发 4 页但 rust 零 wire 验证;#1450 式后续 challenge 可转正)。
   - ResourceGroup/ + About.md → exclude 维持。
3. load_collection/load_partitions 的 OSS 副本参数首版照发;命名块+transforms 递延 Phase 2。

## 二.5 W0 逐页裁决矩阵(2026-11-27,证据齐备)

锁种子 SHA = `34d584f8f9779ec2e1a5eebffe326fb492aa8cb6`(web-content master tip,与 11-26 克隆一致)。

**Exclude(23 条,34 页)**:
- ResourceGroup/(8 页)、About.md、CDC/(4 页)
- Authentication RLS/row-policy 族 10 页:create_row_policy / drop_row_policy / update_row_policy / list_row_policies / RowPolicyAction / RowPolicyType / set_rls_principal_tags / get_rls_principal_tags / delete_rls_principal_tags / list_rls_principals(REST 片段零命中,零 SDK 云上先例)
- Management 10 页:SegmentLevel / SegmentState / list_persistent_segments / list_query_segments(node 11-23 裁决同族)、list_running_requests / cancel_requests / RunningRequestInfo / RunningRequestNodeResult(REST 零命中,proxy 级 OSS 面)、optimize(内容自证 OSS 优化任务,无云面)、list_compaction_tasks(REST v2 仅 get-compaction-state;node 无先例)
- Vector/OrderByField(node wire 裁决:双轨静默忽略;REST spec 文本称 3.0 生效但 spec 滞后于 wire=#1254 教训)

**发布集 = 148 页** = 182 − 34(11-27 首稿误写 168,沙盒实证 148;模块求和 20+4+44+6+7+3+25+7+11+21=148)。模块分布:Authentication 20 / Client 4 / Collections 44(含 Function/ 6 嵌套) / DataImport 6 / Database 7 / FileResources 3 / Management 25 / Partitions 7 / Snapshots 11 / Vector 21。

**关键采纳证据**:
- grant_privilege/revoke_privilege 发布:主线 v2 RPC;legacy 对象面有云 REST v2 背书(grant-object-privilege-to-role-v2 在 restful 路由)
- AggregationBucketValue/HitFieldValue/MetricValue 发布:REST v2 spec 明写 searchAggregation 云 v3.0 兼容集群生效
- Collections/FunctionChain 发布:lifecycle evidence 实证 hybrid_search v3.0.0 起带 function-chain schema(node 上游反缺)
- CompactionMerge 发布(get_compaction_plans 的返回类型;node getCompactionStateWithPlans 先例);get_compaction_plans 发布
- Connection values 实际需映射 5 文件:Client/ConnectConfig、MilvusClientV2、RetryConfig、TelemetryConfig + DataImport/BulkImport(About/CDC 已排除,出映射域)
- milvus_values:CDC 对端地址变量问题随 exclude 消解

**metadata 策略**:仅 10 个发布模块的模块级键(title+sidebar_position);逐页免 position(adapter id 排序兜底);免逐页 beta(Snapshots 不打标);description/keywords 免(adaptPage H1 派生)。

## 三、执行

### W0 前置(沙盒零 PR)
1. 逐页裁决矩阵:node live exclude + 拍板四项为起点;Management 35 页、Snapshots 11 页、Collections/Function 6 页逐页过 REST 片段(packages/docs-tooling/src/reference/rest/meta/,milvus 域实证法)与云 restful 路由(en-redirect-target-routes.json /reference/restful 273 条)证据;产出 exclude+metadata 草案。
2. 连接值盘点:7 文件逐一映射 Variables.json;CDC 对端地址用独立变量(命名 PR 评审定);RetryConfig/TelemetryConfig 沿用 endpoint/token。
3. 锁种子:`git ls-remote` web-content master 取 tip,裁决后 `lock.yaml` current==next。
4. 引擎探针:沙盒 build 干跑(嵌套展开/产品名警告/milvus_values 仅围栏)。

### W1 master PR(一次合入)
- shared-docs/rust/{source.yaml, manual.yaml, lock.yaml, Variables.json, product-names.yaml, content/};source.yaml presentation.rust {title_suffix Rust, slug_prefix /rust/rust, displayed_sidebar rustSidebar}。
- 着陆页 content/en/reference/api/rust/rust/rust.md + 纳管三件套(registry landingPage/preservedFiles/masterAuthoritativePaths)。
- registry rust 条目(shared+local zh;en+zh publication;presentation 排 C++ 后 REST 前)。
- 组名单三副本 + group-context 文案 + workflows.test/content-groups.test pins。
- path-filters.json rust.sidebar.js 双列表;fetch-docs.yml group 描述+prepare case(**policy 引擎+钉子+mutation fixture 三处同步**);master-tooling-sync.json 着陆页登记。
- docs-ui icon 三件 + 本地 typecheck/vitest。
- 再生成:generate:lark-config / reconciliation-policy / reference-presentation + check 三件 + check:localization-input-inventory。
- 测试 fixture 组名单(runbook 第 5 步),selector 点名逐个补。

### W2 飞书源侧(无 PR,.zcode/scripts 脚本化;失败写数块对账)

### W3 dev 发布
- 合并→sync→dispatch fetch group=rust publish=false→publish=true;验收:/reference/rust+/rust 短链、rust.sidebar.js、shared-manuals/rust.json、lark-revisions/rust.json(records:[])、zh 机器翻译、ja 回落、navbar+icon。
- 稳态:watchdog 自动枚举;manual-update 05:23 UTC 起 rust re-pin draft PR。
- 发布后重采 sitemap 刷 redirect-target-routes 契约;GA4 盯 /reference/rust 404。

### W4 设计仓 PR(fork AnthonyTsu1984 → liyun95):design 10 状态 + research 漂移注记(182 页/连接值 7 页/嵌套 Function/三项拍板)。

## 四、验证清单
- `pnpm test:for-change -- <每改动路径>` 并集(预期:manuals vitest+prepare-shared-upstream.test、test:shared-docs、workflows.test、pin-drift test、content-groups、deploy 契约、workflow-policy、workflow-matrix、scoped actionlint、test:replay:all);未映射=矩阵缺口同改。
- pnpm typecheck + docs-ui 本地 typecheck/vitest + git diff --check。
- build:en(含 ja;新 ja 输入未 track 的 provenance 红=预期处理)+ build:zh-CN 分验(zh 本地先 test -e apps/docs/node_modules/jiti)。
- 沙盒实弹:lock --group rust → build --group rust;断言发布页数=182−16=166、`| Rust` 标题、slug /rust/rust/<Module>-<Page>、嵌套 pageId Collections-BoostRerank、milvus_values 仅围栏、产品名警告清单、记录+侧栏;watchdog 干跑。
- 沙盒独立 TMPDIR;gate 跑动期不 commit(Source identity 假红);负载 flake 由 CI 定谳。
- worktree 在 .claude/worktrees/;证据根保留;交接报 git status+命令+计数。

预估 ≈2.5-3 会话。

## 五、执行进度日志

**2026-11-27 W1 实现(会话内)**:
- worktree `.claude/worktrees/rust-shared-docs-w1`(分支 rust-shared-docs/w1-greenfield,基 c15e9d0e7)。
- 组五件+着陆页+组名单三副本+registry rust 条目(groupOrder 7/navOrder 6,rest 顺移 8/7)+两契约+fetch-docs.yml+docs-ui icon(发现 IconBar 无消费方=静态 svg 免;zh 侧栏 loader 硬解析→补 sidebar-overrides/zh-CN/rust.json=[])。
- 派生物四件再生成;下拉序 Python/Java/Node.js/Go/C++/Rust/REST ✓。
- **引擎三修(实弹逼出)**:①页面 ID 策略 CamelCase→允 snake_case 段(7 处正则:config/manual-page×2/links map×2/source-state SLUG/updates envelope+units/lock --page);②LINK_INTRA_DOC 新剥链规则(rustdoc autolink `::` 目的地→保括号转义文本,requirements.json 登记,references.ts autolink 补 full construct span);③product-names check 收窄 localhost→localhost:19530(TEI 端口豁免)+allow 两条(ConnectConfig 表格/散文 OSS 默认值)。
- 沙盒实弹:`prepare-shared-upstream`+`lock`(种子验证 skip 干净)+`build` exit 0,**148 页**(=182−34;计划首稿 168 系算术笔误已正),嵌套 Collections-BoostRerank pageId ✓,标题 `| Rust` ✓,slug `/rust/rust/<Module>-<Page>` ✓,token shared-* ✓,围栏替换+表格保留 ✓,rustdoc 剥链保括号 ✓。
- fixture 更新:referencePresentation 测侧栏序/manualReferenceNavigation 双语 targets/fetch-publication-results 组序/fetch-publication-selection 十→十一单元(produce_rust)/source-publication-barrier 组表/master-tooling-sync-workflow 着陆页 pin/zh reference.test 八侧栏+rust 翻译豁免。
- 新测试:build.test 下划线展开/rewrite.test [LINK_INTRA_DOC]/docs-ui navIcons.test(kind→icon 全量守卫);矩阵两处补录(docs-ui icons+config/reference-navigation.json)+spec 两行同步。
- 验证绿:docs-ui+manuals 59/59、node --test 中批 171/171、契约 66/66、profiles 135/135、matrix/policy/replay-contract、四 check、双站 revision-inventory、diff-check、actionlint(CI parity ignore queue:)。

**待办**:test:shared-docs 门禁(跑动中)→replay:all→build:en/zh→typecheck→watchdog 干跑→commit→PR。

**W1 闭环(2026-11-27)**:PR #1515 已开(70e79aff7+d63dbba57 合并 origin/master,解 spec 矩阵双行冲突;#1512 已把 node 重钉同一 commit 34d584f8f9=node/rust 共钉)。master 移入:#1500 超时加固/#1503 全局 UI 组件/ZH-WP0b/1。本地 grouped gate 因并行会话 load~20 未完成;CI 专用 runner 权威(shared-docs-validate 跑动中)。待 CI 绿→评审→合并;W2(飞书)/W3(dev 发布)/W4(设计仓)待续。
