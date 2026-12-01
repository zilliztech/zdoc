# guides 产品线 IA 拆分规划(VDB / VL 分拆 + Chapter 分组 + 共享 ref 镜像)

> **⛔ v3 方向转向(2026-11-27 下午,本文主体除 §R 规则与测量数据外已被取代)**:
> 用户终局拍板——**dev/mgmt 两表保留为永久生产表,VDB/VL 迁移轨道整体取消**。
> 1. **大纲三调整就地改在 dev/mgmt 生产表**(短窗口间隙执行,每批读回校验+手动 fetch 验证):
>    - Development:function/analyzer→Schema 下;新 Index 节(autoindex+vector+scalar);External Collection 小节升为 Collection 平级根节并收 3 散页(console/alter-schema/dql-sessions);
>    - Management:Clusters 二分——**Serving Cluster 帽**(dedicated+global+free-and-serverless+connect-to-serving-cluster ref)+**On-Demand Cluster 帽**(原 on-demand-compute 子树拉出)。
>    - 唯一跨表项:`connect-to-serving-cluster`(dev canonical 根页)→ Management Serving 帽下挂 **ref**(现网 Database-in-Serving-Clusters 同模式,两处可见为既有生产形态)。
> 2. **Lake Search 改名同步在生产完成**(帽 Labels 编辑+文章内容修改),无 NEXT 暂存、无翻转日;row-level NEXT/RETIRE 仅留作未来新内容暂存手段,本轮不用。
> 3. **表处置**:VDB 保留空置(零可见,未来产品线再用);VL 弃用;Agentbase 缓上。
> 4. **PR #1511 终态**:Development/Management/开发指南/运维指南**表级节点渲染为 html heading+子项拍平**(doc id 保持表 slug 路径段=URL 零变化);Chapter 字段章帽机制已从 PR 移除(该世界不成立);其余表维持可折叠 category。
> 5. **工具链**:P0v2 dump/深度闸/演练配方存活;分配表 v3=小结构操作清单(建节+同表 reparent+建 ref);copy-as-canonical 因 doc_token 唯一闸 fail-closed 永久禁止(#1106 ref 排除机制是唯一跨行引用通道);执行器需简化重写(建节/改挂/落标三操作);同表 reparent 需一次单行演练实证。
> 6. 深度复核:Serving 帽下 dedicated→scale→pages = L4/L5 顶格同旧;Schema→function→reranking→decay→pages = L5 顶格同旧,深度闸 v3 复跑。

> 状态:**~~草案 v1(2026-11-27)~~ 已被 v3 转向取代,保留作测量数据与规则演化记录**。
> 输入:用户 11-27 指令——①analyzer/function 收入 schema;②autoindex 从 vector index 拿出,与 vector index、scalar index 同置新 "Index" 节;③两个 connect 页 serving→VDB / on-demand→VL;④cluster 相关章节按 on-demand/serving 拆入两表;⑤其余章节按内容归 database 独有 / lakebase 独有 / 共享;⑥独有页=canonical,共享页 canonical 在 database 表、从 lakebase 表 ref;⑦Chapter 字段已建好。
> 数据基线:`.zcode/scripts/guides-devmgmt-assignment/rows-{en,zh}.json`(2026-11-25 dump,canonical 行)+ `generated/{en,zh-CN}/sidebars/guides.sidebar.js`(含 section 结构与跨表 ref 实况)。

## 0. 结论摘要

1. **分组机制不变**:上一轮定稿的"Chapter 字段 + scraper 虚拟帽子 + writer 恒展开发射"照用,**两张新表都用**(VDB 和 VL 的根级行都标 Chapter)。飞书层级零增量(行树已用满 5 层,帽子行方案维持否决)。
2. **IA 重排零额外机制**:analyzer/function 收编、Index 重组、connect/cluster 拆分、逐节归属——全部折进 copy+swap 分配台账的四个列(**目标表 / 新 Parent / Chapter / Sidebar Order**),旧表在退役前不做任何 IA 改动。
3. **共享镜像 = 逐页 ref 行**(VL 表内新建 section 骨架 + 每共享页一条 ref)。ref 按 doc_token 跨表解析——现网 management→development ref 已在运行,机制零新增;shared 投影页(milvus-docs 94 行)的 ref target 取 active.json feishu_token(C26a 配方)。
4. **一个硬阻塞**:Function 的 Decay Rankers 链已用满 5 层,收进 Schema **必须压平 1 层**(推荐:Decay Rankers 5 页上提到 Rule-based Rerankers 之下),en/zh 对称。
5. **规模**:VL 镜像 ≈ en 254 条 ref + ~28 条骨架节(zh ≈ 220 + ~28,按 zh 覆盖收敛)。这是一次性脚本量 + 长期维护税(新共享页须人工补 VL ref 行)。
6. **代码项不变**:仅两件——Chapter 虚拟帽子 PR(上轮定稿)+ §4.5 page 重绑 PR(94 shared 行前置)。ref/#1486/删表配方全部沿用。
7. **直发模式(11-27 用户拍板,推翻 v2.2 staging 机制)**:VDB/VL **不标 NEXT、无 staging 期、无 P3 清标窗口**——代码先行上生产 train 后,数据落 Base、fetch 一轮、下一班 train 即生产上线。生产呈**渐变**:旧表随批缩小、新表随批长大、VL 全量镜像自首轮 fetch 即在生产可见(token 指向旧表页,全部有效)。UAT 与生产同态,无"UAT 先行预览"窗。

## 1. 目标 IA 规则集

- **R1 表=产品线**:VDB 表 = VDB 独有 canonical + 全部共享 canonical;VL 表 = VL 独有 canonical + 共享镜像 ref。Agentbase 本轮不承接内容(表去留待拍板 A2)。
- **R2 章节级分类**:归属判定以**根级节**为单位;页面级例外只出现在用户点名的混合节(Database、Clusters)与显式白名单(§4-B3)。
- **R3 canonical 唯一**:每个页面全文只有一行 canonical(独有→本产品表;共享→VDB 表);VL 侧一律 ref 行。token 不变 ⇒ VL ref **永不需要重指**(canonical 搬家后 token 仍活)。
- **R4 Chapter 分组**:两新表全部根级行(canonical 根页、section 行、ref 行)标 Chapter = Development / Management;子行不标(位置继承父链)。scraper 按 Chapter 合成虚拟 heading(恒展开、无 landing)。
- **R5 退役不变量**:token / slug / URL / mention / 翻译 / channel 全不变;94 shared 行前置 = §4.5 重绑 PR 落 dev + 零漂空跑绿。
- **R6 IA 重排折进台账**:对旧行的唯一写动作仍是 copy+swap;新表建行时直接写目标 Parent(含 schema 收编、Index 重组、Decay 压平后的挂点)。
- **R7 隐藏行保持隐形**:Batch Jobs 子树(en6/zh6)、Identity Management 子树(en16/zh5)现不渲染于任何侧栏;照抄全部字段(Progress/Targets)即保持隐形。P0 查明成因(Progress 非可发布值 vs Targets 不匹配)并记账。
- **R8 深度闸**:整树搬家(copy+swap Parent 1:1)深度不变;只有被 re-parent 的链受影响。新表建行前脚本校验 parent 链 ≤ 5(fail-closed,R-IA2)。
- **R9 直发模式(11-27 拍板)**:VDB/VL 不标 NEXT、无 staging 期、无清标窗口;前置=Chapter 帽子 PR 先上生产 train(B-shared 另需 §4.5 PR);生产渐变接受;每批批后立即生产对账(变化集合==台账)。

## 2. 现状实测(2026-11-27,基线=origin/dev generated(11-23 发布)+ 11-25 dump)

> **基线纪律(11-27 更正)**:本地 master `generated/` 是 07-27 的陈旧快照(master 侧 guides generated 不随 dev 每轮刷新,仅定期 snapshot 同步),**不得作为结构基线**;一切结构与可见性结论以 origin/dev generated + 新鲜 API dump 双源为准。本档曾据陈旧工件误判 Batch Jobs / Identity Management 为"隐形行",已更正:**两者在 dev/生产均渲染中**。

| 表 | canonical 行(dump) | 渲染构成(dev 侧栏) | 行树最深 |
|---|---|---|---|
| en development | 176 | 2 connect doc + 14 section(Search & Query / Database / Collection / Volume / Schema / Vector Index / Scalar Index / Insert & Delete / Data Import / Data Export / **Batch Jobs** / Function / Analyzer / Snapshots) | 5(Function decay 链,顶格) |
| en management | 130 | 20 section(Organizations / Projects / Clusters / Volume(ref 节) / Backup & Restore / Migrations / Metrics & Alerts / **Identity Management** / Access Control / Authentication / IP Allowlists / Private Endpoint / CMEK / Audit Logs / Access Logs / Slow Logs / Billing Management / Cost Management / Zilliz Cloud Limits) | 4(Billing marketplace 链) |
| zh 开发指南 | 165 | 结构对称(zh 缺口=未翻译页,现状行为零处理) | 5 |
| zh 运维指南 | 102 | 结构对称 | 5(扩缩容>Cron 链) |

- **深度顶格链**:en `Function > Reranking Functions > Rule-based Rerankers > Decay Rankers > (5 页)`;zh 同链,另有 `集群 > Dedicated > 集群扩缩容 > 定时扩缩容 > Cron 表达式`(en 侧 Scheduled Scaling/Cron 已被上游压平为 Scale Cluster 直属,zh 仍在)——本迁移不触碰这两条链的内部结构(整树搬家深度不变)。
- **shared 投影分布(94,en)**:Search & Query 22 / Analyzer 21 / Schema 22 / Collection 9 / Function 8 / Scalar Index 7 / Insert & Delete 3 / Database 1 / Data Export 1 / ROOT(Snapshots landing)1。
- **跨表 ref 实况(dev 侧栏 [link] 条目)**:Clusters > Dedicated > Database in Serving Clusters、On-Demand > Connect for On-Demand Search、Management > Volume 全节等 ⇒ 跨表 ref 生产在跑,本方案机制零新增。

## 3. 深度预算与结构让步

| 动作 | 现 max 链深(行) | 目标链深 | 判定 |
|---|---|---|---|
| Analyzer → Schema 之下 | 3(Analyzer>Built-in>页) | 4 | ✓ |
| **Function → Schema 之下** | **5(Decay 链)** | 6 | **✗ 超限 → 必须压平 1 层(A1)** |
| ├ **A1 已拍板(备选案)**:消 "Rule-based Rerankers" 层——Boost Ranker 与 Decay Rankers 节直挂 Reranking Functions;Decay 5 页分组保留 | 4 | 5 | ✓ 顶格 |
| Vector Index → 新 Index 节之下 | 2 | 3 | ✓ |
| Scalar Index → 新 Index 节之下 | 2 | 3 | ✓ |
| 新 Index 节根级 | — | 1 | ✓(新建行) |
| Database / Connect / Collection / Volume / Clusters 拆分搬家 | 各子树相对深度不变 | — | ✓(整树搬) |

zh 与 en 完全对称(decay 链同为 5 层)。压平后全库最深 = 5,不再有任何超限链。

## 4. 逐节分配表(en 行数;zh 按行对称映射,zh 缺失页=未翻译零处理)

### 4.1 Development 章

| 节 | en行 | 归属 | canonical 落表 | VL 动作 | 备注/待拍板 |
|---|---|---|---|---|---|
| Search & Query | 36 | 共享 | VDB | 镜像 ref ×36 | DQL sessions(external-collection) 页面级→VL(B3) |
| Database | 3 | 拆分 | Explained→VDB(共享)/ in Serving→VDB(独有) / for On-Demand→VL(独有) | for On-Demand 落 VL;镜像 ref ×2 | 用户指令 |
| Collection | 16 | 拆分 | 主体共享→VDB | 镜像 ref | External Collection 节、External Collection Limits、Manage external collections(console)页→VL 独有(B3) |
| Volume | 8 | **共享(11-27 调查更正)** | VDB | 镜像 ref ×8 | 原荐 VL 独有有误。证据:①页面定义=Managed Volume 是"Zilliz Cloud 托管的、供导入与迁移使用的数据文件对象存储"(项目级,绑 region);②计划矩阵 Volume 三档全 ✅(Standard/Enterprise/BusinessCritical+BYOC),其中 Standard 档 on-demand compute=❌ ⇒ Volume 不依赖 on-demand;③计费页把 Volume 存储与 Dedicated & Serverless 存储、备份存储并列计费;④消费方=三通道导入页(Web/REST/SDK)+迁移(backup-files)+batch-jobs+external-collection(仅后者偏 VL)。External Volume/Storage Integration 三页偏 BYOS 数据湖场景,页面级→VL 候补,缺省整节共享 |
| Schema | 28 | 共享 | VDB | 镜像 ref ×28 | 收入 Analyzer+Function;Alter Schema(External Collection) 页面级→VL(B3) |
| **Index(新节)** | — | 共享 | VDB | 镜像 ref | 新建 section 行;子= AUTOINDEX(自 Vector Index 提出)+ Vector Index(MINHASH_LSH、Tune Build Level)+ Scalar Index(BITMAP/INVERTED/NGRAM/RTREE/STL_SORT) |
| Insert & Delete | 4 | 共享 | VDB | 镜像 ref ×4 | |
| Data Import | 12 | 共享 | VDB | 镜像 ref ×12 | |
| Data Export | 1 | 共享 | VDB | 镜像 ref ×1 | |
| Function | 18 | 共享 | VDB | 镜像 ref ×18 | 收入 Schema;**A1 备选案压平前置**(消 "Rule-based Rerankers" 层:Boost 与 Decay Rankers 直挂 Reranking Functions) |
| Analyzer | 28 | 共享 | VDB | 镜像 ref ×28 | 收入 Schema |
| Snapshots | 3 | VDB 独有(荐) | VDB | 不镜像 | B2(荐:collection snapshot 为集群特性;landing=shared 投影页,注意 §4.5 前置) |
| Connect to Serving Clusters | 1 | VDB 独有 | VDB 根级 | — | 用户指令 |
| Connect for On-Demand Search | 1 | VL 独有 | VL 根级 | — | 用户指令 |
| Batch Jobs | 7 | VL(荐) | VL | — | **渲染中**(lakebase 批处理特性,en7/zh7);搬 VL = 可见 IA 变化,随发版说明;B4 |

### 4.2 Management 章

| 节 | en行 | 归属 | canonical 落表 | VL 动作 | 备注/待拍板 |
|---|---|---|---|---|---|
| Organizations | 2 | 共享 | VDB | 镜像 ref | |
| Projects | 2 | 共享 | VDB | 镜像 ref | |
| **Clusters** | 22 | 拆分 | Dedicated 9→VDB / Global 7→VDB(B5) / **On-Demand 5→VL** / Free & Serverless 1→共享→VDB(B6) | On-Demand 落 VL;其余镜像 ref | 用户指令;节内既有指入 development 的 ref 随子树搬家照抄 |
| Volume(management 侧 ref 节) | — | 随 Volume→共享 | — | 不复制 | 新 IA 中 Volume 节唯一存在于 VDB Development 章 + VL 镜像,旧 mgmt ref 节不重建 |
| Backup & Restore | 6 | 共享 | VDB | 镜像 ref | B7(荐共享;若 on-demand 无备份再收 VDB) |
| Migrations | 16 | 共享 | VDB | 镜像 ref | |
| Metrics & Alerts | 8 | 共享 | VDB | 镜像 ref | |
| Access Control | 6 | 共享 | VDB | 镜像 ref | |
| Authentication | 4 | 共享 | VDB | 镜像 ref | |
| IP Allowlists | 2 | 共享 | VDB | 镜像 ref | |
| Private Endpoint | 3 | 共享 | VDB | 镜像 ref | B8(荐共享保守) |
| CMEK(=Customer-Managed Encryption Keys 根页+子页) | 3 | VDB 独有(荐) | VDB | 不镜像 | B9(荐:专有集群加密特性) |
| Audit Logs | 3 | 共享 | VDB | 镜像 ref | |
| Access Logs | 3 | 共享 | VDB | 镜像 ref | |
| Slow Logs | 2 | VDB 独有(荐) | VDB | 不镜像 | B10(沿用 11-26④ 判断:集群级查询诊断) |
| Billing Management | 20 | 共享 | VDB | 镜像 ref ×20 | |
| Cost Management | 9 | 共享节+页面例外 | VDB | 镜像 ref | On-Demand Compute 页→VL(B11);Serverless Cluster 页→随 B6 |
| Zilliz Cloud Limits | 1 | 共享 | VDB | 镜像 ref | |
| Identity Management | 16 | 共享 | VDB | 镜像 ref ×16 | **渲染中**(en16/zh5:平台用户/集群用户/SSO/SCIM);与 Authentication(4)/Access Control(6) 的现行分工 1:1 平移,不做二次重组 |

### 4.3 归属汇总(待 P0 冻结后精算)

| 桶 | en 行数(估) | zh 行数(估) |
|---|---|---|
| VDB 独有 canonical | ~26 | ~18 |
| VL 独有 canonical | ~18(Volume 8 行已改判共享) | ~14 |
| 共享(VDB canonical + VL 镜像 ref) | ~262 | ~226 |

## 5. VL 镜像台账规模与维护税

- **一次性脚本量**:en ≈ 254 条 ref 行 + ~28 条骨架 section 行(zh ≈ 220 + ~28);全部在 S2 一次落 Base,统一标 NEXT(staging)→ P3 清标转正。
- **ref target 规则**:普通页=该页 doc_token;shared 投影页=active.json 该条目 feishu_token(C26a 配方,S2 脚本分叉处理)。token 不变 ⇒ canonical 搬家后 ref **零重指**。
- **维护税(接受后生效)**:今后每一篇新共享文档须人工(或后续自动化)在 VL 补一条 ref 行,否则 VL 侧导航缺页。本次不含自动化对账;建议列入 P4 复盘的后续项(watchdog 式"共享页↔VL ref"对账)。
- **镜像节差异与 landing 可选增强(C2 澄清,2026-11-27)**:本系统 landing=节行自带 Docs(手写文档),判定=`__category_has_landing_page`(writer:142,placement=section 且该行有可渲染页),category link 指向同 slug 页面;dev 现役 12 节带 landing(如 CMEK/Snapshots/Batch Jobs/Migrations 两子节/SSO/Marketplace/Limits/Data Import 三子节/Best Practices/External Collection)。VL 镜像节骨架行无 Docs ⇒ 纯标题。**staging 期必须无 landing**(C23:带 landing 的节被过滤后以"仅 landing"条目在生产存活;landing 页自身若标 NEXT 则被 nginx 路由门 404,C24)。**终态可零代码落地**:P3 发布窗口后,想要 landing 的共享节在 VL 表把节行 Docs 填一篇手写飞书文档(VL 独有 canonical,slug=节 slug,新 URL,en/zh 各一份),完全复用现役形态;ref 行当 landing 不可行(Docusaurus category link 只认 doc 引用,绕过需动主题层,不值)。landing 不进共享镜像台账(它是 VL 独有页),完整性审计口径不受影响。VL 独有节(External Collection/Batch Jobs/On-Demand Cluster)的 landing 随搬家自然保留,与本条无关。

## 6. 机制依赖清单(确认零新增代码项)

| 依赖 | 状态 |
|---|---|
| ref 跨表解析(按 token,表无关) | **现网运行中**(management→development ref) |
| shared 投影 ref 锚定(feishu_token+aliases) | C26a 已核验,S2 配方沿用 |
| Chapter 虚拟帽子(scraper 合成+writer 恒展开 ≈3 行) | 上轮定稿不变,本方案照用(两表生效) |
| §4.5 page 主键重绑 PR | 不变;94 shared 行(Snapshots landing 在内)搬移前置 |
| #1486 nav-only link 豁免 | 已合并落 dev |
| 空表折叠(C8)/渐变呈现 | **直发模式(11-27)**:不标 NEXT、无 staging/清标窗口;不落 Chapter 字段的表行为不变=回归安全线 |
| REST/manifest/301/mention | 零触碰 |

## 7. 执行序列(直发 + 8 小时单窗口表格施工,11-27 终版)

**通道纪律(11-27 用户拍板)**:
- 全部迁移 = **纯表操作**,在 **8 小时施工窗口**内完成,**窗口内零 fetch**;窗口结束后**手动 dispatch 一次 fetch(en+zh 两 lane)** 作整体验证——该次 fetch 读到的是终态,C28 瞬态双行问题自然消掉,生成物一次翻转成完整新 IA,下一班 train 生产上线。
- **fetch 对齐纪律(唯一真泄漏路径)**:例行 fetch(en 8h 排程)若在窗口中途读到**一致但部分**的中间态(某批完成、下批未开始),会把半成品 IA 写进生成物、随 train 泄漏;瞬态双行则 fail-closed 自愈无害。⇒ 窗口起点 = 紧随一班例行 fetch 完成;窗口终点(手动 fetch)早于下一班例行排程;zh lane 同步核对。
- **前置硬门**:①Chapter 帽子 PR 先上生产 train(软门性质:数据先行仅节头不渲染,无 404,但按硬门执行);②§4.5 重绑 PR = B-shared 批前置,**不在本窗口**。
- **channel 处置(11-27 拍板)**:现有 NEXT 行(en 7/zh 1)照抄 channel=NEXT 随批搬家;其余全部 current,**不新增任何标**。

**窗口前准备(窗口外完成)**:P0v2 全套——新鲜 dump+dev generated 双源对账(基线纪律 §2)、分配表 v2 冻结、三本台账(①落表+Parent 重指②Chapter+Order③VL 镜像 ref,普通页=doc_token/共享页=active.json feishu_token)、深度闸脚本(>5 fail-closed)、批次脚本+单行 dry-run 配方。

**窗口内(纯表操作,零 fetch;每批后表层校验=API 读回)**:
1. **结构批**:VDB/VL 节行落位(新 Index 节、Schema 吸收 Analyzer/Function 后形态、landing 行如做);
2. **非 shared copy+swap 批**(en ~212 / zh ~267,按 目标表×章×origin 分批):每批读回校验=新行字段==台账(仅 record_id/时间戳/创建人允许差)、旧行已删、Chapter/Order 正确、token/slug 不变、parent 链深度≤5、批内无 doc_token 重复;
3. **VL 镜像 ref 批**(en ~262 / zh ~226):读回解析校验(target token 可解析);
4. **Chapter+Order 赋值批**(根级行,~33 行/表)。

**窗口结束**:手动 fetch(两 lane)→ 验证门一次性跑:生成 sidebars diff==台账全集;404 扫描零新增;页面集合恒定(只挪位不消失);chapter 帽子渲染(两表×两章恒展开无 caret);镜像完整性(每共享页在 VL 恰一 ref);Prev/Next 无异常摘除;深度闸全绿。

**B-shared 后置批(§4.5 落地后,同一窗口纪律)**:94 行 copy+swap(表操作+一次手动 fetch),批前零漂空跑绿。**窗口批与本批之间的已知暂态**(导航层,无 404,提前知会):①94 共享页短暂"双入口"(旧表旧结构 canonical + VL 镜像 ref);②VDB 共享节短暂留空(如 Schema 先只显示 6 个非共享页);③如不可接受,可把指 shared 页的 VL ref 一并推迟到 B-shared 批落(相应 VL 节后填)。

**P0v2 执行回执(2026-11-27)**:新鲜 dump(en 379=310C含4WIP+58节+11ref / zh 336=270C含2WIP+57节+9ref,源=origin/dev last-success 快照双源)、Chapter 选项已改写为两大章并复验(六表)、分配表 v2 产出(en 369 项/zh 328 项,PASS-5 全量对账零告警)、VL 镜像台账(en 272/zh 243 ref)+mirror_gaps=2(scalar-index-overview/trie-index-type born-shared 无 feishu_token,VL 侧已知缺页)、深度闸 PASS(两站 max=5 顶格)、执行器 --plan 就绪(en 704 项 7 批/zh 630 项,readiness OK)。脚本=.zcode/scripts/guides-p0v2-{dump,chapter-verify,fix-chapter-options,assign,depth-gate,execute}.js,产物=guides-p0v2/{rows,assignment,active-shared,schema-verify}.json。窗口前待办:单行实弹演练、执行器 ref/mirror apply 实现复核、分配表冻结评审。

**收尾(原 P4)**:`force_full_fetch` 清惰性残留(C27)→ 旧表全状态空表闸 → 观察 1-2 版 → 删四张旧表(en dev/mgmt + zh 开发/运维);AB 保留(A2);复盘更新 runbook。

## 8. 待拍板清单

**A 组(结构)——A1/A2/A3 已拍板(2026-11-27)**
- A1 ✅ **备选案**:消 "Rule-based Rerankers" 层——Boost Ranker 与 Decay Rankers 节直挂 Reranking Functions 之下,Decay 5 页分组保留("Decay Rankers" 标题不消失);en/zh 对称;压平后全库最深恰 5 顶格。目标结构见 §3 与本档附注。
- A2 ✅ **Agentbase 表保留**,待后续填充:不进 S1 骨架、不进 P4 删表清单,本轮零操作(空表零可见,成本照付)。
- A3 ✅ **zh Chapter 值 = 开发指南 / 运维指南**(zh VDB/VL 两表同值;en 值假定为 Development / Management,P0 fields API 核验拼写)。注意:与待退役旧表同名,P4 前的过渡期 zh 侧栏会出现"旧表 category + 新表内 chapter"同名双层标签,属已接受的临时观感,随 P4 删表自然消失。
- ~~A4 隐形行~~ **撤销(2026-11-27 更正)**:不存在隐形行——Batch Jobs(en7/zh7)与 Identity Management(en16/zh5)在 dev/生产均渲染中;前判源于本地 master generated 陈旧工件(07-27),基线纪律见 §2。IM / Authentication / Access Control 现行分工照搬平移。

**B 组(归属裁定)——已全部落定(2026-11-27)**
- B1 ✅ **Volume→共享(调查更正,原荐 VL 独有有误)**:Managed Volume=导入/迁移数据文件中转存储(项目级、绑 region);计划矩阵三档全 ✅ 且 Standard 档无 on-demand compute ⇒ 非 lakebase 专属;计费与 Dedicated & Serverless 存储并列;消费方=三通道导入+迁移+batch-jobs+external-collection。External Volume/Storage Integration 页面级→VL 候补,缺省整节共享。证据见 §4.1 Volume 行。
- B2-B10 ✅ **按推荐落定**:Snapshots→VDB 独有;页面级例外(DQL sessions external / Alter Schema External / External Collection Limits / Manage external collections console)→VL;Global Cluster→VDB;Free & Serverless(+Serverless Cost 页)→共享;Slow Logs→VDB;Backup & Restore→共享;Private Endpoint→共享;CMEK→VDB 独有;On-Demand Compute Cost 页→VL。

**C 组——已全部落定(2026-11-27,"按缺省")**
- C1 ✅ Chapter 只标根级行(~33 行/表)。
- ~~C2~~ 消解(直发模式):landing=手写文档以 canonical 行挂上(行=标题=页面,子项挂其下),随表直发上线,无时序约束;是否写/写哪些节=内容层分批决策,不阻塞迁移。
- C3 ✅ 维护税接受(新共享页人工补 VL ref;自动化对账列后续项)。
- C4 ✅ **分批 + 每批表层校验 + 8 小时窗口内零 fetch + 结束后一次手动 fetch 验证**(强化版单窗口;时间轴与纪律见 §7)。
- **channel 处置 ✅**:现有 NEXT 行(en 7/zh 1)照抄保持 NEXT;其余全部 current,不新增任何标。

## 9. 风险增补(叠在 v2.2.1 R1-R18 上)

| # | 风险 | 缓解 |
|---|---|---|
| R-IA1 | VL 镜像 ref 漏建/多建/重 target | 台账驱动 + "每共享页恰一 ref"完整性审计(S3/P3 门) |
| R-IA2 | re-parent 后飞书深度 >5 | 台账模拟深度闸 fail-closed;A1 备选案压平是 Function 收编的硬前置 |
| R-IA3 | ~~隐形行意外显形~~ 撤销;替代纪律=**结构基线一律取 origin/dev generated + 新鲜 dump,禁用本地 master generated**(07-27 陈旧快照教训,§2) | 台账生成前重跑 dump 与 dev 侧栏双源对账 |
| R-IA4 | 维护税漂移(新共享页缺 VL ref) | P4 复盘立项 watchdog 对账(本次范围外) |
| R-IA5 | zh 覆盖缺口被误判为漏搬 | 分配表按 zh 实有行映射;en 有 zh 无=未翻译零处理 |
| R-IA6 | 直发无预览窗:首批落 Base 后错误直接生产可见 | dry-run+单行配方先行;每批批后立即生产对账(diff==台账);批次回滚(反向 create+delete);Chapter 帽子 PR 先上 train(软门) |
| R-IA7 | 渐变期双结构并存观感(旧表未空+新表已现,VL 镜像首轮全量出现) | 直发模式已接受;发版说明+批次节奏控制可见周期 |
