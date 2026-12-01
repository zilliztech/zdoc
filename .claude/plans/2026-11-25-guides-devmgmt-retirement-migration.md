# development / management 退役与产品线迁移总纲(en / zh 双站)

> 状态:**v2.2.1 修订版(2026-11-25)**。在 v2.2 之上并入两项平台层实证修正:①**"跨表改 Parent"不成立**(Parent=单向关联字段绑死本表,Bitable 无跨表移动行 API)→ P2 搬移动作重定义为 **copy+swap 原子批**(新表建行+同批删旧行);②**shared 激活绑定按 record_id 锚定,换 id 即炸**(OWNERSHIP_REVERTED 三层硬闸+receipt 导航指纹)→ 新增第二个代码 PR:**shared 激活 page 主键重绑**(§4.5,WP14 前置核心)。两项均经第二轮 code-reviewer 全量评审(GO,8/8 事实成立,改动面 A-G 已定稿)。staging 机制(§3.0)、清标窗口(§3.2)、第一代码 PR(#1486 已合并)不变。
> 范围:en Base `Ac7xbs2k1ad7bjsCXr0ccHe9nMh` + zh Base `I6YUb1M0JajHrqsJGcLcZNh7neP`
> 执行通道:全程脚本化(Feishu OpenAPI,dry-run 优先);本地脚本归 `.zcode/scripts/`
> 前版:v1.0/v1.1(合并路径、变体A/B 论证)见同节点评审报告(wiki/SbS8wxmLRiyzJEkAAW2cm36qnDb);v2.0 原文 = 本文档去掉 §3.0/§3.2/§4 与阶段计划 P0.5/S 批后的形态

## 0. 结论摘要

**目标**:退役 en/zh guides Base 中的 development / management(zh:开发指南 / 运维指南),全部内容按产品线并入 Vector Database / Vector Lakebase / Agentbase 三张新表。全程满足:

1. 线上 slug / URL 不变;
2. 迁移期间发版列车不停;
3. **staging 期生产比特级不变 + UAT 先行完整预览新 IA**;搬移期生产随 train 渐变(v2.0 已接受的优雅过渡),新 IA 在 UAT 完整验收通过后才开始落生产。

**处置 = 唯一实质动作:整行搬移**(§3.1,两路线共享核心)。en 306 行 + zh 267 行(含 en 94 篇 shared 激活行)全部逐行改 Parent,Placement / Progress / Channel / Slug / token 不动。

**共享强性质**(纯搬移核心):

- 迁移核心**没有任何行改变可发布状态** → 流水线所有 fail-closed 闸(doc_token 唯一、增量清理拒绝、`<NextChannel>` 审计、歧义闸)零触碰;
- **零 301、零 mention 重指、零 ref 重指**——token 全程活着且可发布;
- **slug 不变约束零代价满足**;
- 回滚基配方:Parent 改回 + fetch。

**v2.2 增量**:staging ref 行 + 一次代码 PR + 一个发布窗口(§3.0/§3.2/§4),换来"生产在完整新 IA 经 UAT 验收前保持现状"与"跨线 ref 条目随末批一次到位"。

**生产 / UAT 时序承诺**:

| 阶段 | 生产(CURRENT) | UAT(NEXT) |
|---|---|---|
| 代码 PR 落地 | 零变化(改动对现存数据行为全等,§4) | 零变化 |
| staging(ref 全标 NEXT) | **零变化**:ref 全部被侧栏过滤 + 无 landing 表壳折叠 + 豁免保证不触发 404 壳/摘链 | **新 IA 完整预览**(ref 指向页处处在线) |
| 搬移批 1..n | 随 train 渐变(行落新表 section,占位 ref 同批删除)——与 v2.0 相同 | 同步演进 |
| 发布窗口(永久 ref 清标,与末批同窗口) | 下一 train 呈现**完整新 IA**(canonical + 跨线 ref) | 一致 |
| 收尾 | 旧表空 → 导航消失 → 观察 1-2 版后删表 | — |

**旧表终态**:全部行迁走后成为空表 → 导航自动消失 → 观察 1-2 个版本后从 Base 删除(en/zh 共四张)。

## 1. 现状盘点(2026-11-25 重跑,origin/dev 快照 schema 3)

| 站点 | 旧表(table_id) | 行数 | 构成 | 引用边(纯搬移下全部无感) |
|---|---|---|---|---|
| en | development `tblWv7PjNDsexddH`;management `tblZMzoITXNsyKmQ` | 306(canonical;299 current + 7 next) | shared-page 94 全部激活(active.json,上游 milvus-io/milvus-docs 投影) | 外部入边 312(50 源文档);内部边 571;外部导航 ref 7(AI Models 指入) |
| zh | 开发指南 `tblYpqCgevikMomb`;运维指南 `tblMuHkoG4qMugeX` | 267(canonical;266 current + 1 next) | 零 shared | 外部入边 317(44 源文档);内部边 828;外部导航 ref 2 |

新表(11-20 已建,schema 与参照表逐字段一致):en VDB `tblEd7BPvvFnC9zz` / Lakebase `tbl75xiAX0RhLc1E` / Agentbase `tblnC8UISWrwD5uN`;zh 同名三张 `tblnYJPLZexrOi7e` / `tblGVm5rgFB6l25g` / `tblqfAvLwLQLIbjO`。表 slug 两侧一致:`vector-database` / `vector-lakebase` / `agentbase`(ASCII 同名,免 ZH_CN_TABLE_SLUGS)。

现存 ref 行(IA 定案的跨线 ref 形态已在生产运行):en 7 条(AI Models 指入)、zh 2 条——均为"未标 channel"形态,是 §4 改动"现存行为全等"的实测锚点。

## 2. 机制事实(评审核验过的代码依据,C 编号沿用)

| # | 事实 | 依据 | 相关性 |
|---|---|---|---|
| C1 | doc_token 全局唯一硬闸 | `sourceSnapshot.js:73-75`;`guidesBasePreflight.js:96-121` | 不触(ref 行不占 token;搬移不改 token) |
| C2 | 路由扁平 /docs/<slug>,slug 由行上 Slug 决定;表归属不影响 URL | `larkDocWriter.js:1637,961-963` | **本方案的根基**:改表不改 URL |
| C4 | channel 文档级语义 | `guidesBaseRecordSemantics.js:62-75` | staging 标记的字段载体 |
| C5/C6 | NEXT/RETIRE 语义与运行时 channel 注入(fail-closed 到 current) | runbook + `40-zdoc-env.sh` | NEXT=生产隐藏/UAT 显示;RETIRE-IN-NEXT=镜像 |
| **C7(v2.2.1 修正)** | **shared 激活绑定以 record_id 锚定,换 id 即炸**——OWNERSHIP_REVERTED 入口闸(`sharedPageFetch.js:172-178`)+ bundle 闸(`sharedPageBundle.js:125-134`:已有条目禁 firstActivation/新条目 token 溯源)+ 发布闸(`sharedPagePublication.js:235/:243-250` authority 全等+verifyEnrichment record 不可变)+ receipt 导航指纹(`sharedPageBundle.js:102-103`,树变→无法 reuse→撞 bundle 闸);`page` 95/95 唯一非空且 validateActiveState 结构性强制 → **page 重绑 PR(§4.5)是 94 行搬移的前置** | `sharedPageFetch/Bundle/Publication/Aliases` | 94 行 shared 搬移的解锁条件;zh 零 shared 不受影响 |
| **C25** | **跨表改 Parent 平台不成立**:Parent=type 18 单向关联绑死本表(六表探针实证),Bitable 无跨表移动行 API;仓库对 guides Base 仅读路径 | fields API 探针 + `larkDocScraper.js:614` | copy+swap 的动因 |
| **C26** | **shared 行无飞书文档**:94/94 doc_token=null,Docs=GitHub URL,路由按 URL 匹配 pinned 上游页;`validateSharedSnapshotRecord` 强制 doc_token/source_file=null | rows-en.json;`source-state.ts` | F2;shared ref 锚定走激活 token 命名空间(C26a) |
| **C26a** | **shared ref 锚定=激活条目 feishu_token+aliases**:`__fetch_doc_source_by_any_token` active 分支(matches=token+aliases→按 entry.record 找投影)→ sourceIndex 按 base_record_id;锚点走 active.anchors;scraper 侧 aliasesByToken(由 active 条目构建)亦按此解析 ref 目标 | `larkDocWriter.js:443-470,520-529`;`larkDocScraper.js:1305-1316` | **S2 配方:指向 shared 行的 ref,target token 必须填 active 条目 feishu_token**;重绑保留 token/aliases→搬移后 ref 零重指 |
| **C27** | **增量身份=record_id**:copy+swap 后旧行进 removed_records→cleanup 先删后写(`index.js:1384` 清理在 render/emit 之前,顺序已核安全);shared 旧行 source_file=null→旧源文件成惰性残留(末批 force_full_fetch 清);批量换行超阈值自动转全量(无害) | `incrementalFetchPlanner.js:309-331`;`incrementalReconciliation.js:63-99` | copy+swap 增量安全性依据 |
| **C28** | **批内瞬态双行兜底**:fetch 若在批窗口触发→preflight sharedOwners(同 page 双 canonical throw)/doc_token 多 owner fail-closed,批后重跑自愈 | `guidesBasePreflight.js:91-121` | 批在 fetch 静默窗口执行的依据 |
| C8 | 行不可发布才不进导航;表壳空 → 折叠 | `larkDocWriter.js`;`releaseChannel.ts:88-120` | 旧表清空后的消失机制 |
| C9 | mention 按 token 解析 | `larkDocWriter.js:3107-3183` | token 全程不变 → 零重指 |
| C11 | zh ASCII 表名走英文 fallback slug | `guidesTableSlugs.js:16-25` | 三新表 zh 侧免映射 |
| C12 | `/docs/vector-lakebase` 已被 301 占用(页面 slug 避开) | `deploy/en/nginx.conf:3229,3803` | staging ref 不产生页面,不涉 |
| C14 | 生产走 vX.X.X release branch;UAT 从 dev 构建 | `README.md:391` 附近 | staging(UAT 先行)与搬移(生产随 train)的结构性依据 |
| C15 | preflight 对搬移后的行全通过(字段值一个都没改) | `guidesBasePreflight.js` | 每批必绿 |
| C16 | 增量清理拒绝闸 + `force_full_fetch` 逃生阀 | `incrementalReconciliation.js:63-65`;`cli.ts:1369` | 纯搬移下永不触发;备用机制纪律 |
| **C17** | ref 行返回值自带 channel(缺省 current);侧栏推送写死 target channel("target wins"),:321 是全文唯一 target 写死点(channel_sidebar_props 共四处调用 :167/:321/:346/:370,其余三处本就用 meta.channel) | `larkDocWriter.js:1229` / `:321` | v2.2 writer 覆盖的落点 |
| **C18** | ref 行可发布性判定不含 channel——标 NEXT 不移出构建,只影响侧栏标记 | `larkDocWriter.js:414-417 → 404-412/378-396` | staging 可行根基 |
| **C19** | ref 条目产出 `type:'link'`,href 无锚时 = 目标页路径;docs-ui 客户端路径闸(404 壳 + 分页摘链)按 href 路径匹配**含 link 条目在内的所有条目** | `larkDocWriter.js:514-519`;`releaseChannel.ts:145-161,183-196`;`Layout/index.tsx:651-664` | **评审 P0 反例**:无豁免则 staging ref 把生产在线页打成 404 壳 |
| **C20** | 生产侧栏真 NEXT 文档页运行时形状 = link 条目**带 docId**(Docusaurus 解析 doc 叶子为 link);writer ref/link 行 = link 条目**无 docId** | `releaseChannel.test.ts:138-159` | docs-ui 豁免的判别依据(docId 缺席),**不能用 `type!=='link'` 一刀切** |
| **C21** | `guidesRecordChannel` 归一化小写 `{current,next,retire-in-next}`、缺省 current;`channel_sidebar_props` 白名单 `['next','retire-in-next']` 与覆盖条件同构 | `guidesBaseRecordSemantics.js:62-75`;`larkDocWriter.js:44-49` | 覆盖条件写法依据(Base 单选大小写无虞) |
| **C22** | ref 标不扰动 shared snapshot / canonical audit / manifest / inventory(navigation_records 无 channel 字段;ref 行无 output 不进 manifest/inventory);ref 行标仅进生成 sidebars 的 customProps,运行时过滤是视觉等效(**产物字节会变,"不变"指可见行为**) | `sourceSnapshot.js:218-246,276-278`;`canonicalLinkAuditor.js:238-258` | "staging 生产零变化"的精确含义 |
| **C23** | 空表壳折叠前提:section 无 landing;带 landing 的 section 被过滤后以"仅 landing"条目在生产存活 | `releaseChannel.ts:99-111`;`larkDocWriter.js:348-354` | staging section **无 landing 硬性前置** |
| **C24** | nginx 路由门读页面 frontmatter channel,不受侧栏 ref 标影响;canonical 行标 NEXT 会让页面本身在生产被 404 | `apps/docs/plugins/release-channel-routes/index.js:41-56` | 搬移期渐变不可隐藏的机制原因;canonical 行禁标 NEXT |

> v1.1 的三纪律(D1 全量 fetch / D2 禁改 Placement / D3 两批有序)只服务于备用合并机制,当前不启用。

## 3. 执行机制

### 3.0 staging 期(v2.2 专有,搬移之前)

- 三新表只落 **section 骨架(无 landing,C23 硬前置)+ ref 行**(Ref Target Doc 指旧表现有 token),ref 行 Release Channel = **NEXT**;
- **ref 行两本台账**(P0 分配表产出时定格,执行与核验都按台账走):
  - **占位 ref**(同表:目标行将来 canonical 落入同表 section):staging 预览用;**随目标行搬移批同批删除**(不删则清标后与 canonical 行重复出条目);
  - **永久 ref**(跨产品线,IA 定案终态组成部分):staging 标 NEXT;搬移期保持;发布窗口清标后成为新 IA 的常驻条目。
- 生产:ref 全滤(next 标)+ 表壳折叠 + §4.2 豁免保证不触发 404 壳/分页摘链 → **可见行为零变化**;
- UAT:三新表完整呈现新 IA(指向页处处在线,ref 永不需要重指——token 不变)。
- 可选增强(待拍板,默认不做):旧表行加标 RETIRE-IN-NEXT → UAT 呈现**纯**新 IA(旧 IA 条目在 UAT 隐藏,页面在 CURRENT 全活零影响,C5/C6 镜像语义);代价 = 573 行加标 + 各搬移批自行清标。

### 3.1 整行搬移(两路线共享核心)

- **动作(v2.2.1 修正:copy+swap 原子批)**:平台不支持跨表改 Parent(C25)→ 每批 = **新表建行**(Parent=新表内 section record_id;Docs/Slug/Channel/Progress/Targets 逐字段复制,排除自动字段)+ 逐行读回校验 + **同批删旧行** + **同批删除该批占位 ref**;en 7 行 / zh 1 行 NEXT 行只搬家不改 channel;token/slug/URL/mention/翻译全不变(Docs 照抄=同一篇文档);批窗口内 fetch 触发→preflight 瞬态双行 fail-closed(R14,批后重跑自愈);
- **不变量**:token 不变(C1)、Slug 不变(C2)、URL 不变、shared 激活绑定不变(C7);行搬移经 source JSON parent 变更 → hash 变化 → 增量 fetch 按"source content changed"重渲染(评审核验);
- **生产呈现**:页面零变化;该页侧栏分组随 train 从旧表换到新表——已接受的过渡态(无 404、无丢页,页面集合恒定;渐变机制上不可隐藏,C24);
- **UAT 呈现**:每批落 dev 后即时可见。

**备用机制存档(当前不启用)**:若未来出现真合并/吸收需求,启用 v1.x 已定案的**变体A 复制接管**(完整机制与评审裁决见《迁移方案可行性评审报告》,同节点)。本版总纲不展开。

### 3.2 发布窗口(v2.2 专有,末批同窗口)

- **动作 = 永久 ref 清标批**:与最后一个搬移批落同一窗口 → 下一 train 生产一次呈现完整新 IA(canonical + 跨线 ref);
- **原子核验**:剩余 NEXT 标 ref 集合 == 永久台账(**不多不少**——多清 = 占位 ref 残留出重复条目,少清 = 跨线条目缺席);按表分批清、窗口内标值一致核对;"只清一半"失败模式 = 混排态(目标页在线不会 404,但非终态,**混排态不验收**)——配方写进 runbook;
- 之后旧空表删除(同 v2.0 收尾)。

## 4. v2.2 代码介入规格(一个 master PR,普通 tooling 路径)

### 4.1 改动 1:writer ref 行显式覆盖

`packages/docs-tooling/src/lark/larkDocWriter.js:321`(ref 分支 :294-324;C17::321 是唯一 target 写死点):

```js
- ...channel_sidebar_props(targetMeta.channel),
+ ...channel_sidebar_props(!fallback && ['next', 'retire-in-next'].includes(meta.channel)
+     ? meta.channel
+     : targetMeta.channel),
```

语义 = **显式覆盖**:ref 行自标 NEXT/RETIRE-IN-NEXT 以它为准;缺省(current)沿用 target channel;shared fallback 路径(:302-303,channel 来自激活闸 `fallbackChannel`,sharedPagePublication.js:296-301)**不允许覆盖**——shared 的 channel 语义归激活闸,不归 Base 字段。

不做无条件 ref 优先的理由:缺省值是 current(C21),无条件优先会把将来"ref 未标 + target NEXT"的条目从生产隐藏翻成生产可见。注:现存生成侧栏 customProps 计数为 0,"现存条目"未实测发现——**护栏为防御性设计,PR 文案按防御性假设表述,不写成实测事实**。

现存行为全等论证:现存生产 ref 行(en 7 + zh 2)均未标 channel → `meta.channel='current'` 不入白名单 → 取 target channel,与改动前逐比特一致;现存 7+1 行 NEXT canonical 行不涉 ref 分支。

### 4.2 改动 2:docs-ui nav-only link 路径豁免

`packages/docs-ui/src/shared/utils/releaseChannel.ts` 的 `sidebarPathIsChannelBlocked`(:145-161;404 壳 `Layout/index.tsx:651-664` 与分页门 :183-196 共用此路径闸):

```ts
/** Writer-produced nav rows (base_nav_ref / base_nav_link) arrive as link
 * items without docId: their channel marks the navigation entry only, never
 * the target route — a NEXT-marked ref may point at a CURRENT-live page.
 * Resolved doc leaves also arrive as link items but always carry docId, so
 * they keep gating routes exactly as before. */
function isNavigationOnlyLinkItem(item: PropSidebarItem): boolean {
    return item.type === 'link' && !('docId' in (item as {docId?: unknown}));
}
```

循环内:

```ts
- if (isBlocked(item)) {
+ if (!isNavigationOnlyLinkItem(item) && isBlocked(item)) {
```

**边界(评审意见的修正)**:不能一刀切 `type !== 'link'`——生产侧栏真 NEXT 文档页运行时就是 link 条目(**带 docId**,C20),一刀切会拆掉整个 NEXT 客户端闸(404 壳 + 分页摘链),等于回退 channel gating 特性。docId 缺席判别保住:真 NEXT 文档页(docId 有)与 type 'doc' 条目继续闸;writer ref/link 行(docId 无)豁免。

**只改路径闸**:侧栏可见性过滤 `filterChannelBlockedItems` **不改**——ref 行 NEXT 标仍须把条目从 CURRENT 侧栏滤掉,这正是 staging 机制本体;nginx 路由门读 frontmatter,不受影响(C24)。

现存行为全等论证:现存生成侧栏零 customProps → 不存在任何被豁免的 blocked 条目;改动仅在未来出现"blocked nav-only link"时生效。

### 4.3 测试

**writer 侧** `larkDocWriter.next-channel.test.js`(现 11 用例;夹具范式:`testSidebarMarksRetireInNextDocsViaCustomProps` :174-235 + `larkDocWriter.beta.test.js:269-295` 的 base_nav_ref + target source)新增 6:

1. ref 未标 + target NEXT → 仍取 target NEXT(不变基线);
2. ref NEXT + target CURRENT → 取 ref NEXT(新能力);
3. ref RETIRE-IN-NEXT + target CURRENT → 取 ref(新能力);
4. shared fallback 路径 → target channel 胜,ref 标被忽略(覆盖排除);
5. ref 显式标 CURRENT + target NEXT → 仍取 target(fail-closed:显式 current 不覆盖,锁死白名单不被将来扩成全量);
6. ref NEXT 断言**完整 link 条目形状**(type:'link'、无锚 href、**无 docId**、customProps.channel='next')——把与 §4.2 豁免的耦合写进测试叙事。

**docs-ui 侧** `releaseChannel.test.ts`:

- 既有分页夹具(link 条目无 docId,:292-301 / :410-419)按生产真实形状**补 docId**,原断言(摘 prev/next)保持——同时把夹具形状修正为 C20 记载的真实运行时形状;
- 新增:nav-only link(标 next / retire-in-next,href = 在线页路径)→ `sidebarPathIsNextChannel`/`sidebarPathIsRetiredChannel` 均 **false** + 分页保留 prev/next;
- 回归钉:docId'd link 标 next → 路径闸仍 true、分页仍摘(防豁免被将来放宽);
- 回归钉:next 标 nav-only link 在 `filterNextChannelSidebarItems` 中**仍被移除**(钉住豁免只作用于路径闸,不作用于可见性过滤)。

### 4.4 验证与合规

- `pnpm test:for-change` **两路并集**(评审 P1 教训):
  - `-- packages/docs-tooling/src/lark/larkDocWriter.js` → 矩阵 `guides-source-render-and-cache`(含 `pnpm test:replay:fetch`、`pnpm test:workflow-policy` 等);
  - `-- packages/docs-tooling/src/lark/larkDocWriter.next-channel.test.js` → 矩阵 `release-channel-gating`(docs-ui vitest、`release-channel-routes/index.test.js`、`pnpm test:containers` 等);
  - PR 内跑并集,不跑单路;
- **docs-ui 是 CI build 盲区**(PR 双语 build skipping,typecheck/vitest 全漏,既往教训):本地 `pnpm typecheck` + docs-ui vitest 必跑兜底;不新增 util 文件(改 releaseChannel.ts),无新矩阵 entry 负担;
- 合规:两文件均不在 `deploy/contracts/master-tooling-sync.json` 的 devOwnedPaths / masterAuthoritativePaths / candidateDerivedPaths 任何一档,普通 master PR;
- PR 描述注记:`base_nav_link` 分支(:285-291)今日不挂 channel props,与 ref 分支语义分叉,留待后续(不在本 PR 范围)。

### 4.5 第二个 master PR:shared 激活 page 主键重绑(v2.2.1 新增;WP14 前置核心)

**设计原则**:`page` 升级为激活身份主键(95/95 唯一非空,validateActiveState 强制);`record` 降级为"当前承载行"派生属性,仅允许在**同 page、token 集全等、承载行可发布**时随 run 更新;每处改动保留 fail-closed 守卫。**对 record 未变的现存数据行为逐比特全等**(所有配对点 page 命中同一条目)。

逐函数改动(A-G,评审定稿):

- **A** `shared-docs/adapters/handoff/routing.ts` createRoutingContext:activeByRecord→activeByPage;新增守卫:同 page 多个可发布承载行→named error `OWNERSHIP_CARRIER_AMBIGUOUS`;
- **B** `sharedPageFetch.js` prepareSharedSources:读入 pinned active 后新增 **rebindActiveState(active, records)** 归一化(record 在且可发布→不动;否则找 page 匹配承载行恰一行→换 record;零行→保持原样交入口闸报真退役;多行→歧义错);输出双份(active=pinned 原样供 bundle 字节绑定 / routingActive=重绑态);collect/recover 增加 **recordRemap(old→new)** 参数(否则历史 owners 冲突炸 `conflicting alias owner`);:172-178 入口闸与 :220 renderIdentity 配对改用 routingActive;
- **C** activationDraft(:317-354):existing 按 page 查找;返回 `{...existing, record: 当前id}`(firstActivation:false 不变→不重跑仪式不丢锚);**堵 F8 静默路径**:firstActivation 分支若发现 previous_snapshot 存在同 page shared 记录(换 record 而非新页)→ named error,禁止产出 null-token 条目;
- **D** `guides-shared-sources.js`::267/:347(receiptDraft active 进 identity)/:371-374(effectiveActive 替换)三处 record 配对改 page(否则 identity 不等 / 双条目炸 page 唯一性);remap 存 `preparation.record_remap`,active 保持 pinned(不破坏 `prep.active===bundle.baseline_active` 等式);
- **E** `sharedPageBundle.js`::123 old 查找、:140-141(reused)、:170-171(fallback)配对改 page;firstActivation 分支保留原语义;**:49 的 recover 不需 remap**(改动面更小);
- **F** `sharedPageAliases.js` verifyEnrichment:不可变键改 `['page','feishu_token','anchors','activated_in']`+第四参 `allowRecordRebind`(默认 false,仅 page-配对路径传 true);**token 集检查原样保留**(防所有权劫持的最后闸);
- **G** `sharedPagePublication.js` publishedEvidence(:243-250):配对改 page + allowRecordRebind;"新条目"判定改 page;validateContinuation/authenticateContinuation **不改**(requested 轨维持 fail-closed=R-A);
- **不改**(防误伤):source-state.ts 形状校验、renderIdentity(active 进 digest→重绑轮自动一轮重渲染,下轮恢复 reuse)、planReuse(降级全量)、增量 planner/reconciliation、updates 轨三文件(follow 发布态,checkpoint 原子自洽)、watchdog。

测试:同步既有钉(`sharedPageRouting.test.js`、`guides-shared-sources.test.js:1511/:1712`、`replay-shared-pages.test.js` 14 用例、requested/incremental/preflight 系列);新增 8 类用例(重绑归一化/仪式跳过+字段保留/**F8 堵断言**/verifyEnrichment 双向/bundle 端到端/publishedEvidence/**replay 新 fixture:record 换 id 场景(现 14 用例无此形态,必须补)**/updates 轨回归);第 95 条(multi-tenancy,Architecture 表)字节不动=回归锚点。选择器并集含 `test:shared-docs`+`test:replay:shared-pages`+`test:replay:fetch`+`test:workflow-policy` 等;全 master 分支,无新矩阵 entry。

**外部提案合入(2026-11-25,独立推导收敛验证)**:他人独立提出"受控 record_id 迁移(relocation)通道"——与 §4.5 逐要素同构(判定条件/保留字段/拦截条件/文件范围全重合,交叉验证+1)。吸收两条增量:①**迁移清单工件**:old→new 映射(§4.5-B 的 recordRemap)从内存提升为可审计持久工件(copy+swap 脚本读回校验自然产出);lane 侧清单条目**优先**命中,未命中走隐式 page 匹配,清单与 URL 分类矛盾→fail-closed;②**PR 命名口径**改为"受控 record_id 迁移(relocation)通道"(非完整 WP14 语义,relocation 子集——对外沟通更精确)。提案缺失的七个函数级落地陷阱(remap 贯穿/生成侧三配对点/:243-250 溯源分支/F8 静默路径/requested 三重炸点/updates 回归/批窗口纪律)由本节 A-G 规格补齐。

## 5. shared-docs(en 94 行,zh 零)

staging 期 shared 行不动(仍在旧表,生产/UAT 行为全不变)。**v2.2.1:搬移前置 = §4.5 page 重绑 PR 落生产**——94 行激活绑定按 record_id 锚定,直接 copy+swap 会 OWNERSHIP_REVERTED(C7);重绑后与普通行走完全相同的 copy+swap 机制,单独成批、单独验收:

1. 重绑保留 page/feishu_token/aliases/anchors/activated_in,仅 record 换新承载行 → C26a 的 ref 解析链(含锚点深链)**零重指**;
2. 内容是上游仓库投影,Docs(GitHub URL)照抄 → 分类路由零影响;
3. 批后首轮 fetch:94 页全部 success 重渲染一轮(active.record+render_targets 进 identity,~66MB bundle,限额内),之后恢复 reuse。

时序:P2 末批(en),前置=重绑 PR 上 dev 且一轮零漂空跑绿;搬完单独验一轮 UAT(94 条 record 全换新+token/anchors 逐字段不变+第 95 条字节不动)+ 生产回归。

## 6. 阶段计划

**P0 前置**:
- [ ] **分配表产出(唯一实质前置)**:en 306 + zh 267 行逐行裁定 → 目标产品线表 + 新表内 section 层级;**新增两本台账:占位 ref 清单(随批删除)与永久 ref 清单(发布窗口清标)**;评审冻结后作为唯一执行依据
- [ ] records 批量更新脚本 dry-run(改 Parent / 写 ref 行,先在单测试行验证读回与 snapshot diff)
- [x] ~~复制保真抽查~~ / ~~flip 全量 dry-run~~(无 copy / flip,删除)

**P0.5 代码 PR #1(✅ 已完成)**:writer 覆盖 + docs-ui 豁免 = PR #1486 已合并(1259adca3),master→dev sync SUCCESS;**生产门:实测含改动的 train 已上生产后,才允许 S1/S2 落 Base**(未完成,挂起中)。

**P0.6 代码 PR #2(v2.2.1 新增:§4.5 page 重绑;94 行 shared 搬移的前置)**:
- [ ] 按 §4.5 规格 master PR(六文件 A-G + 8 类新用例 + replay 新 fixture);CI 并集全绿 + 一轮零漂 replay 空跑绿
- [ ] 合并 → sync → 确认落 dev;94 行搬移批(D)的启动条件=本项完成 + fetch 日志无 OWNERSHIP/alias 告警
- 对 record 未变的现存数据行为全等 → 可与非 shared 搬移批并行推进

**P1 staging(v2.2)**:
- S1:三新表 section 骨架落 Base(**无 landing**,C23 硬前置,S1 脚本校验兜底)
- S2:ref 行落 Base(占位 + 永久两台账),统一标 NEXT;dry-run → 实弹
- S3:验收——UAT 新 IA 完整;生产对账(生成 sidebars diff **仅新增被过滤条目**;404 扫描零新增;Prev/Next 零摘除;页面集合不变;noindex/llms.txt 面不变)

**P2 分批搬移(en/zh 对称,批次 = 产品线 × 表,每批独立可回滚)**:
- 批内动作 = **copy+swap 原子批**(§3.1 v2.2.1:新表建行逐字段复制→读回校验→删旧行→删该批占位 ref→重扫对账);单行 dry-run 配方:建新行→读回 diff(仅 record_id/时间戳/创建人允许差)→`--incrementalPlanOnly` 验证瞬态闸(预期 fail-closed)→删旧行→增量 fetch→snapshot diff 恰={旧行 removed,新行 added(同 slug/token)}
- B1..Bn:**非 shared 行**(en 212 / zh 267)——不依赖 §4.5 PR,可与 PR 并行;每批 fetch + UAT 验收;生产随 train 渐变
- B-shared:en 94 行 shared 批(**前置 = P0.6 落 dev + 零漂空跑绿**);批后首轮 fetch = 重绑轮(94 页重渲染);验收=active.json 94 条 record 全换新、feishu_token/aliases/anchors 逐字段不变、第 95 条字节不动
- 批窗口纪律:fetch 静默窗口执行(瞬态双行 R14);requested 轨窗口内 fail-closed 可接受(R13)
- 收尾:全部批次后 `force_full_fetch` 清惰性源文件残留(C27)
- 可选(待拍板,默认不采用):**压缩单窗口**——全部批次一个 train 周期内落完;代价=中途失败即部分新 IA 泄出

**P3 发布窗口(v2.2)**:
- 永久 ref 清标批(与末批同窗口)→ 下一 train 完整新 IA
- 核验:剩余 NEXT 标 ref 集合 == 永久台账(不多不少);按表标值一致;混排态不验收

**P4 观察与收尾**:UAT 三新表全量验收;生产回归(404 扫描零新增 / 页面集合不变);旧表行数 = 0(inventory 对账)→ 侧栏旧分组消失确认 → 观察 1-2 个版本后删四张空旧表;zh 搜索索引已知限制确认;复盘更新 runbook(含清标批配方)。

**删表配方(P4 实操,2026-11-25 代码核实)**:
1. **空表闸(全状态)**:按 table_id 数 Base 记录数,必须 = 0——按**全部 publish_status** 数,不只可发布集(Deprecated/遗留值行不搬、留在旧表,会挡空表;2026-11-25 实测 en 306 / zh 267 全 Draft,现状干净);
2. **备份(删除不可逆)**:删表前逐表导出全量记录(fields+行值 JSON)归档到 `.zcode/scripts/guides-devmgmt-assignment/backup/`;源内容已有仓库快照+source JSON 双保险;
3. **删除动作**:Feishu Bitable API `DELETE /apps/{app_token}/tables/{table_id}`(脚本化,一次一表,先 dry-run 打印表名/行数确认,实弹需用户确认);四张旧表 en dev/mgmt + zh 开发/运维;
4. **删除后的管线行为(已核实,无需操作)**:表枚举 = scraper 活表 API 列表(`base:*`),删除即不再列出,无 404 风险;`affected_tables` 仅是 plan 报告字段,执行侧零消费;snapshot `table_digests` 下轮按现存记录重建、旧键自然消失;generated 侧栏失去已折叠的空表类目(视觉零变化);`guidesTableSlugs.js` 的 zh 死映射(`开发指南`/`运维指南`)对活表无影响,可顺手清理;
5. **时序**:删表窗口放在一个 fetch 周期刚结束后,下一轮 fetch 处理枚举变化 → UAT 验证 → 生产随 train;与 release train 无协调需求(空表本来零可见)。

**v2.0 回退路线** = 跳过 P0.5 / P1 / P3(不开 PR、不建 staging ref、无发布窗口),P0 分配表去掉 ref 两台账列,直接 P0 → P2 → P4;生产从首批起随 train 渐变,UAT 无完整先行预览。

## 7. 回滚设计

| 动作 | 回滚配方 |
|---|---|
| staging 数据(ref 标 NEXT) | 标清空或删 ref 行 + fetch——生产从未见过它们,零残留 |
| staging 可选路径(旧表标 RETIRE) | 标清空 + fetch |
| 任意搬移批(copy+swap) | **反向 create+delete**(新表删新行,旧表按备份重建旧行)+ fetch;批前后 inventory 快照 diff 即审计与回滚依据 |
| 占位 ref 误删/漏删 | 按占位台账补建/补删(纯 ref 行增删零 token 影响) |
| 发布窗口清标批 | 永久 ref 标加回(NEXT)+ fetch → 跨线条目消失;canonical 行不动 |
| 代码 PR 事故(含 §4.5 重绑 PR) | 普通 revert;重绑 PR 对 record 未变数据行为全等,revert 零涟漪 |
| 整批事故 | 生产仍在上一 version 构建;dev 侧按 diff 反向批回滚 |

## 8. 验证门

- **fetch 三闸**:requireComplete / outgoing_tokens / doc_token 唯一——每批必绿(C15/C16);
- **snapshot diff 审计**:变化集合 == 批次清单(仅 parent/table_id 变化 + 台账内 ref 增删,其余字段零 diff);
- **staging 门(S3)**:UAT 新 IA 完整;生产 sidebars diff 仅新增被过滤条目;404 扫描零新增;Prev/Next 零摘除;页面集合不变;
- **窗口门(P3)**:永久台账"不多不少"核验;三表标值一致;
- **UAT**:三新表侧栏 + 页面 + 直达 URL;旧表剩余行数符合批次预期;
- **生产**:404 扫描零新增、页面集合不变、noindex/llms.txt 面不变。

## 9. 风险登记册

| # | 风险 | 缓解 |
|---|---|---|
| R1 | **分配表质量**(归错产品线/层级混乱)= 唯一实质风险源 | P0 评审冻结 + 每批 diff 对账;归错行回滚成本极低 |
| R2 | 生产导航渐变观感(搬移期) | 已接受的过渡态(与 v2.0 相同);按产品线分批 + 发版说明 |
| R3 | shared 搬家触激活闸 | C7 已核验不触;仍单独成批验收 |
| R4 | zh 搜索索引不随 channel | runbook 已知限制,验收不含该项 |
| R5 | ja 站 | ja 随 en 快照自动跟随,零独立操作 |
| R6 | zh Progress 遗留选项(FALSE / Zilliz.PaaS) | 不使用即可 |
| **R7** | **NEXT 标 ref 反向触发客户端 404 壳 / Prev-Next 摘链(评审 P0 反例)** | §4.2 nav-only link 豁免;测试用例 6 + docs-ui 回归钉双向锁住 |
| **R8** | 清标批不完整 → 新旧混排态 | 永久台账"不多不少"原子核验;混排态不验收;回滚 = 标加回 |
| **R9** | staging section 误挂 landing → 生产"仅 landing"条目存活 | C23 硬性前置 + S1 脚本校验 |
| **R10** | docs-ui 变更 CI 盲区(PR build skipping) | 本地 typecheck + docs-ui vitest 兜底;S3 生产对账复检 |
| **R11** | staging 数据早于代码上生产 → ref 条目直接露出(导航脏,无 404) | P0.5 顺序硬约束:确认 train 已带改动才落 Base |
| **R12** | 占位 ref 未随批删除 → 清标后重复条目 | 搬移批脚本绑定"删 ref + 搬行"原子操作;P3 台账核验兜底 |
| **R13** | copy+swap 批后、下次全量 shared 发布前 requested 轨触发 | requested fail-closed(REQUESTED_STATE_MERGE_INVALID / continuation changed retained record),无数据损坏;批贴例行 fetch 窗执行+接受重试+监控告警 |
| **R14** | fetch 在批执行中途触发(瞬态双行) | preflight sharedOwners/doc_token 多 owner throw,该次 fetch 失败自愈;fetch 静默窗口执行 |
| **R15** | F8 静默路径:同 page 换 record 走 firstActivation 产出 null-token 条目 → shared ref 命名空间**静默**孤儿化(scraper warn+降级,无硬错) | §4.5-C 断言堵死+测试用例 3;B-shared 验收含"94 条 feishu_token/aliases 逐字段不变" |
| **R16** | 重绑歧义(同 page 双承载行)静默择一 → 所有权漂移 | §4.5-A `OWNERSHIP_CARRIER_AMBIGUOUS` named error+测试;第 95 条(multi-tenancy)字节不动=回归锚点 |
| **R17** | verifyEnrichment 放宽过度(record 变+token 漂移同时发生)→ 真实所有权劫持漏检 | token 集检查不动;allowRecordRebind 仅 page-配对路径;测试双向钉 |
| **R18** | 重绑归一化未贯穿 recover/collect → `conflicting alias owner` 硬炸 | recordRemap 设计(§4.5-B)+ 单元钉 old→new 归一 |
| — | ~~copy 保真~~ / ~~flip 窗口~~ / ~~mention 断链~~ / ~~301~~ / ~~ref 重指~~ | 随合并路径移除而消失 |

## 10. 待拍板清单

1. **分配表**(逐行归属 + section 层级 + 占位/永久 ref 两本台账)——P0 产出后评审冻结;
2. **staging 旧表是否加标 RETIRE-IN-NEXT**(UAT 纯新 IA vs 最小动作;默认不加,UAT 双 IA 并显可接受);
3. **搬移期是否压缩单窗口**(生产一次切换 vs 渐变批;默认渐变);
4. 代码 PR 开工时机(推荐:与 P0 分配表评审并行,立即开——不落 staging 数据即无顺序风险);
5. 旧空表的删除时机(推荐观察 1-2 版后删)。

## 11. 附录

**表 ID 速查**:en 新 VDB tblEd7BPvvFnC9zz / VL tbl75xiAX0RhLc1E / AB tblnC8UISWrwD5uN;zh 新 tblnYJPLZexrOi7e / tblGVm5rgFB6l25g / tblqfAvLwLQLIbjO;en 旧 dev tblWv7PjNDsexddH / mgmt tblZMzoITXNsyKmQ;zh 旧 tblYpqCgevikMomb / tblMuHkoG4qMugeX。

**执行脚本(全部 .zcode/scripts/,先 dry-run 后实弹)**:guides-devmgmt-inventory.js(盘点+批后对账)、guides-devmgmt-row-dump.js(逐行 dump+父链)、guides-devmgmt-classify.js(分配分类器)、guides-base-create-tables.js(建表,已完成)、分配表冻结器(P0,含 ref 两台账)、staging ref 写入器(S2,shared 行 target token 取 active 条目 feishu_token——C26a)、copy+swap 批执行器(P2,绑定删占位 ref+读回校验+静默窗口)、永久 ref 清标批(P3)、旧表备份导出+删除器(P4,删表配方见 §6)。

**代码 PR 规格**:PR #1 = §4(writer+docs-ui,**已合并 #1486**);PR #2 = §4.5(page 重绑,规格经第二轮 code-reviewer 全量评审定稿 GO)。评审记录:2026-11-25 两轮——第一轮(v2.2 代码,结论"采纳需修改",P0 docs-ui 豁免/P1 测试矩阵并集/P2 前置条件/P3 用例);第二轮(v2.2.1 平台实证+方案定稿,GO,8/8 事实成立,F4 第四重与 F8 机制表述修正,补 10 项漏项:remap 贯穿/生成侧三处配对点/requested 轨三重炸点/瞬态双行兜底/增量先删后写顺序/updates 轨自洽/第 95 条回归锚/born-shared null-token 先例/renderIdentity 含 active 与 render_targets/source 文件名随 record 变)。

**历史版本**:v1.0/v1.1 由《迁移方案可行性评审报告》(同节点 wiki/SbS8wxmLRiyzJEkAAW2cm36qnDb)完整存档;v2.0 原文与本次评审 diff 见 git 历史与本节点修订记录。
