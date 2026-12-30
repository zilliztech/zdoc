---
title: "变更日志 | Cloud"
slug: /changelogs
sidebar_label: "变更日志"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "最近更新：2026 年 12 月 21 日 | Cloud"
type: origin
token: zh-changelogs
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/changelogs/source.md"
displayed_sidebar: releasesSidebar

---

import Grid from '@site/src/components/Grid';

# 变更日志

**最近更新**：2026 年 12 月 21 日

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **下次发布**

    </div>

    <div>

        - 更多湖检索型特性正在开发中。

    </div>

</Grid>

## 2026\{#2026}

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2026 年 12 月 21 日](./release-notes-2612#milvus-30-is-generally-available-for-dedicated-clusters)**

    </div>

    <div>

        - 🚀 **[Dedicated 集群现已支持 Milvus 3.0 正式版](./release-notes-2612#milvus-30-is-generally-available-for-dedicated-clusters)**：在 Zilliz Cloud 上自助创建符合条件的 Dedicated 集群时，现在只能选择 Milvus 3.0。Milvus 3.0 公测版中的所有功能现已正式发布，包括 Collection Snapshot。您可以手动创建 Snapshot，也可以[设置定时策略](./manage-snapshots-console)。

        - 💾 **[Milvus 3.0 备份包含已构建的 Index 文件](./release-notes-2612#milvus-30-backups-include-built-index-files)**：Milvus 3.0 的每份新备份都包含已构建的 Index 文件，可缩短恢复时间，也可能增加备份存储费用。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2026 年 12 月 7 日](./release-notes-2612#manage-application-identities-and-api-keys-with-service-accounts)**

    </div>

    <div>

        - 🔑 **[使用服务账号管理应用身份和 API 密钥](./release-notes-2612#manage-application-identities-and-api-keys-with-service-accounts)**：为应用和自动化脚本创建服务账号并分配 Role，独立于个人用户管理 API 密钥；现有自定义 API 密钥会关联到服务账号，并保留密钥值、有效期和访问权限。

        - 🚀 **[创建 Dedicated 集群时选择 Milvus 版本](./release-notes-2612#choose-the-milvus-version-when-creating-a-dedicated-cluster)**：创建集群时可选择 Milvus 2.6 或已开放的 Milvus 3.0，默认版本会自动选中。

        - 📤 **[下载和自动转发平台审计日志](./release-notes-2612#download-and-forward-platform-audit-logs)**：单次可下载最多 100,000 条匹配记录（单次查询最长 90 天），也可将组织日志持续转发到阿里云 OSS 或 HTTPS Endpoint 等目标。

        - 🪆 **[StructArray 支持标量 Array 和可空子字段](./release-notes-2612#nested-arrays-and-schema-changes-for-structarray-subfields-public-preview)**：在兼容 Milvus v3.0.x 的 Dedicated 集群中，您可以为 StructArray 定义标量 Array 子字段，允许各个 Struct 元素的可空子字段取空值，也可以在现有 StructArray 上新增或删除可空子字段。

        - 📊 **[监控湖检索型集群和查看用量](./release-notes-2612#monitor-lake-search-activity-and-usage)**：查看集群活动、排查单次请求的各阶段耗时、查看计算运行轮次，并按账单导出 Query CU 或 Indexing CU 用量。

        - 🛠️ **[功能增强](./release-notes-2612#enhancements)**：

            - 📂 通过控制台向 Managed Volume 上传本地文件或文件夹。

            - ⚙️ 离线迁移时可为已创建 Index 的 FloatVector、Float16Vector 和 BFloat16Vector 字段选择容量优先、平衡型或精度优先。

            - 📈 在 Serving 集群列表中对比各集群的 QPS、延迟（P99）或错误率。

            - 🔍 在 Milvus 3.0.x 集群的查询和搜索过滤表达式中，使用 `IS NULL` 和 `IS NOT NULL` 按向量字段是否为空筛选。

            - 🧩 在兼容 Milvus v3.0.x 及以上版本的 Dedicated 集群中，使用 Function Chain 在同一次搜索请求中结合向量相似度、热度和时效性等信号进行多级重排。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2026 年 11 月 30 日](./release-notes-2611#lake-search-ga)**

    </div>

    <div>

        - 🚀 湖检索型现已在 Zilliz Cloud 支持区域正式开放，适用于企业版及以上套餐的项目。湖检索型最初作为 Vector Lakebase 的一部分推出。你可以使用按需计算资源直接在对象存储中搜索数据。

            - 🗄️ **External Collection**。可直接对 Parquet、Lance 与 Iceberg 数据集构建索引并执行搜索。刷新 External Collection 即可同步源数据的变更。更多内容，可以参考 [创建 External Collection](./create-external-collection)。

            - 🌊 <strong>湖检索型集群。</strong>通过向量搜索和查询来探索数据集。集群会在收到请求时自动启动，并在可配置的空闲时段后自动缩容至零。详情请参阅[创建湖检索型集群](./create-lake-search-cluster)。

            开始使用湖检索，请参阅[快速开始：湖检索（Managed Collection）](./quick-start-to-lake-search)和[快速开始：湖检索（External Collection）](./quick-start-to-external-data-lake-search)。

            关于开放云地域，可以参考自 [云服务提供商和地域](./cloud-providers-and-regions)。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2026 年 10 月 29 日](./release-notes-2610#milvus-v30x-public-preview)**

    </div>

    <div>

        - 🐦 [<strong>Milvus v3.0.x 公测版（Public Preview）</strong>](./release-notes-2610#milvus-v30x-public-preview)现已在 Dedicated 集群开放，可在控制台自助升级，升级不停机、无需重建 Index：

            - ↕️ **查询与搜索支持 ORDER BY**：使用 `order_by` 和 `order_by_fields` 按一个或多个标量字段对结果排序，详见[查询](./get-and-scalar-query)与[基本 Vector Search](./single-vector-search)。

            - 🧮 **查询聚合**：按 `group_by_fields` 分组，并在服务端计算每组的 `count`、`min`、`max`、`sum` 和 `avg`，详见[查询](./get-and-scalar-query)。

            - 🗂️ **[搜索聚合](./search-aggregation)**：按标量字段将候选结果分桶并返回代表性结果，单次请求最多支持四级聚合。

            - 🔤 **[正则表达式过滤](./pattern-match)**：使用 `=~` 和 `!~` 操作符（RE2 语法）过滤 `VARCHAR` 字段、JSON 字符串路径和数组元素。

            - 🎯 **[Membership Match](./membership-match) 过滤**：以紧凑二进制 blob 按集合过滤 Entity，`roaring` 精确匹配有符号整型（也可用于 `delete`），`bloom` 近似匹配。

            - #️⃣ **MinHash Function**：服务端生成 MinHash 签名，配合 `MINHASH_LSH` 索引完成近似重复检测和大规模去重，无需外部模型，详见[MinHash Function](./minhash-function)。

            - 📜 **TEXT 数据类型**：存储超过 `VARCHAR` 65,535 字节上限的长文本，并可作为 BM25 Function 输入做全文检索，详见[Text 类型](./use-text-field)。

            - 🧩 **[灵活 Schema 变更](./add-fields-to-an-existing-collection)**：可在已有 Collection 上添加或删除字段和 Function，无需重建 Collection。

            - 🪆 **StructArray 增强**：[元素级搜索](./use-array-of-structs)支持更多向量类型，新增 [Match 系列操作符](./struct-array-filtering)（如 `MATCH_ANY`、`MATCH_ALL`）。

            - ⏳ **[Entity 级 TTL](./set-collection-ttl)**：通过 `TIMESTAMPTZ` 类型的 `ttl_field` 让单个 Entity 按各自时间过期，`NULL` 表示永不过期。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2026 年 10 月 19 日](./release-notes-2610)**

    </div>

    <div>

        - 📥 [数据回填](./data-backfill)功能会基于主键，从 Parquet 文件中对现有实体的选定字段进行批量更新，支持 `coalesce`、`overwrite` 和 `replace` 模式，还附带无变更预检查功能。

        - ⏱️ [湖检索型的 Keep-warm 策略](./manage-lake-search-clusters)采用每周运行窗口机制，可在控制台中管理，也可通过 `keepWarm` API 对象进行管理。

        - 📦 从 Milvus 迁移数据时，现在可以[跳过为每个集合创建索引的步骤](./via-endpoint)，后续再统一构建索引。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2026 年 9 月 3 日](./release-notes-2609#enhanced-access-control-with-custom-project-roles)**

    </div>

    <div>

        - 🔐 **权限体系升级** — 组织角色与项目角色正式分离，并支持自定义项目角色和通过 API 管理角色，让组织级与项目级权限可以独立配置。现有角色会自动映射到新的权限模型。更多详情，可参考[访问控制概览](./access-control-overview)。

        - 🐢 **Dedicated 集群支持慢查询日志** — Enterprise 项目的 Dedicated 集群现在可以记录慢 Search、Hybrid Search 和 Query 请求，并将日志投递到用户自己的对象存储，方便性能分析和问题排查。更多详情，可参考[配置慢日志](./configure-slow-logs)。

        - 📈 **创建集群时即可配置 Replica 和自动扩缩容** — 创建 Dedicated 集群或 Global Cluster 时，可以直接设置 Replica 数量和 Query CU 自动扩缩容范围，无需在集群启动后再调整。更多内容，可参考[创建按量计费集群](./create-pay-as-you-go-cluster)及[创建全球集群](./create-global-cluster)。

        - 🌎 **项目资源支持按地域管理** — 控制台现在按 Region 组织项目资源，并新增项目级 Region 选择器、更集中的 Region 管理，以及更顺畅的多 Region 集群创建流程。更多内容，可参考[项目管理](./manage-projects)。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2026 年 7 月 21 日](./release-notes-2607#byoc-supports-storage-integrations-and-external-volumes)**

    </div>

    <div>

        - 💾 [存储集成](./integrate-with-alibaba-cloud-oss)及[外部 Volume](./external-volume) 在 BYOC 项目中可用。

        - 📈 湖检索型支持 [Collection 级监控指标](./metrics-alerts-reference)。

        - 💳 湖检索型和外部 Volume 开始计费。关于费用相关说明，可以参考[按需计算费用](./lake-search-cost)及[存储费用](./storage-cost)。

        - 💻 [可编程第三方存储集成](/reference/restful/storage-integration-operations-v2)支持通过 RESTful 接口进行创建。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2026 年 6 月 24 日](./release-notes-2606#enhancements)**

    </div>

    <div>

        - 💾 您现在可以启用高级定时备份设置更加灵活地调整您的备份计划。具体内容可以参考[设置定时自动备份](./schedule-automatic-backups)。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2026 年 6 月 17 日](./release-notes-2606#enhancements)**

    </div>

    <div>

        - 💾 您现在可以在恢复集群备份时指定新集群兼容的 Milvus 版本。具体内容可以参考[恢复备份](./restore-from-backup-files)及[回收站](./use-recycle-bin)。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2026 年 6 月 3 日](./release-notes-2606#nullable-vector)**

    </div>

    <div>

        - 🔐 向量字段现已支持 `nullable` 属性，这意味着您可以为已有 Collection 新增向量字段。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2026 年 5 月 20 日](./release-notes-2605#public-preview)**

    </div>

    <div>

        - 🏠 Zilliz Cloud 从向量数据库产品演进为湖检索型平台，重点功能包括：

            - [湖检索](./connect-for-lake-search)

            - [外部数据湖搜索](./create-external-collection)

        - 🐦 Milvus v3.0.x 在 Zilliz Cloud 湖检索型上线，主要功能包括：

            - [外部集合](./create-external-collection)与回填

            - [可空向量](./nullable-fields)

            - Embedding 列表检索与过滤（Embedding list searches and filtering）

            - [MinHash Function](./minhash-function)

            - [搜索](./single-vector-search)与[查询](./get-and-scalar-query)的 Order by

            - [快照](./snapshots)（Snapshots）

            - [Entity](./set-collection-ttl)[ TTL](./set-collection-ttl)

            - Force merge

            - 自定义词典与分词器

            - Spark 语义去重与异常检测

        - 💾 用于导入、迁移和外部集合流程的只读 [External Volumes](./external-volume) 已上线。

        - 🔍︎ Collection 级[大 Top-K](./use-large-topk) 功能可用，已将启用集合的最大返回实体数从 16,384 扩展到 1,000,000。

        - 🗺️ 项目中已支持[地](./manage-projects)[域约束](./manage-projects)，帮助企业管理数据驻留，并让区域数据平面访问边界更清晰。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2026 年 4 月 11 日](./release-notes-2604)**

    </div>

    <div>

        - 🌎 [全球集群](./global-cluster-explained)现已支持云地域间的灾备能力及相关的平台能力提升。

        - 📈 提供 [Collection 级别的指标监控](./metrics-alerts-reference)

        - 📋 [访问日志进入公测](./access-log-overview)。

        - ⚙️[ 运维窗口](./organization-settings)功能经过重新设计，为您提供更多地升级计划及主动通知。

        - 👥 全新的 [Cluster Admin 角色](./cluster-roles)为您的团队成员提供部分或所有集群的项目管理员权限。

        - 💾 BYOC 现已支持创建分层存储类型的集群。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2026 年 2 月 9 日](./release-notes-2602#cluster-level-access-control)**

    </div>

    <div>

        - 🔐 集群级别权限控制，为您在[组织](./organization-settings)和[项目设置](./manage-projects)中提供更细粒度的访问控制通力。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2026 年 1 月 29 日](./release-notes-2601#another-milvus-v2.6.x-new-feature)**

    </div>

    <div>

        - 🚀   Milvus v2.6.x 新功能特性在 Zilliz Cloud 上线：

            - [Primary Key Search](./primary-key-search)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2026 年 1 月 15 日](./release-notes-2601)**

    </div>

    <div>

        - 🚀   Milvus v2.6.x 新功能特性在 Zilliz Cloud 上线：

            - [TIMESTAMPTZ 类型](./use-timestamptz-field)

            - [Lexical Highlighter](./text-highlighter)

        - 🤖 基于[模型的 Embedding](./integrate-with-model-providers) 和[重排序 Function](./integrate-with-model-providers) 上线。

        - 🤖 [Zilliz 托管模型](./release-notes-2601#function-and-model-inference)上线。

        - 🛠️ [智能动态扩缩容](./auto-scaling)上线。

        - 📅 基于 Cron 表达式的高级[定时扩缩容](./scheduled-scaling)上线。

        - ☁️ BYOC 上线如下功能增强，进一步提升易用性：

            - 全面的集群自动扩缩容能力

            - 技术支持访问控制能力

    </div>

</Grid>

## 2025\{#2025}

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2025 年 12 月 26 日](./release-notes-2512#milvus-v26-ga)**

    </div>

    <div>

        - 🚀   Milvus v2.6.x 功能特性全面可用（GA）

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2025 年 12 月 1 日](./release-notes-2512#volume-ga-formerly-stage)**

    </div>

    <div>

        - 📦  Stage 功能正式更名为 [Volume](./managed-volume)，并全面可用（GA）

        - 🔐  [组织级别的 IP 白名单](./setup-console-ip-allowlist)能力，丰富您的访问控制方式

        - 🔐  提升 [MFA](./multi-factor-auth) 安全能力，支持基于 TOTP 的 MFA 鉴权

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **2025 年 11 月 26 日**

    </div>

    <div>

        **新区域**：🇸🇬 阿里云新加坡

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2025 年 11 月 6 日](./release-notes-2511#milvus-v26x-new-features)**

    </div>

    <div>

        -  🚀  **Milvus v2.6.x** 更多新功能加入 Zilliz Cloud

            - [Geometry 类型](./use-geometry-field)和

            - [StructArray 概述](./use-array-of-structs)

        - 🔍   在[迁移时](./via-endpoint)可以同步开启 Full-text search 能力。

        - ⏰   为您的集群[设置定时告警间隔时间](./manage-project-alerts)，减少冗余告警信息。

        - 🔧   无须重新创建 Collection 即可[启用 Dynamic Field](./modify-collections)。

        - 💳   订阅计划现为项目级设置，而集群则保留原有的部署方案。更多详情，可阅读[Zilliz Cloud 版本对比](./select-zilliz-cloud-service-plans)。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2025 年 10 月 9 日](./release-notes-2510#milvus-v26x-public-preview)**

    </div>

    <div>

        - **🚀   Milvus v2.6.x** 新功能特性在 Zilliz Cloud 上线

            - 不停机[新增字段](./add-fields-to-an-existing-collection)

            - [多语言 Analyzer](./multi-language-analyzers) 和 [Phrase Match](./phrase-match) 增强全文检索能力

            - [JSON 索引](./json-indexing)和 [JSON Shredding](./json-shredding) 加速 JSON 字段内搜索

            - [Boost Ranker](./boost-ranker) 和 [Decay Ranker 概述](./decay-ranker-oveview) 优化相似性搜索结果

            - 支持 [INT8_VECTOR 数据类型](./use-dense-vector)

        - 💾   分层存储升级，容量型集群再扩容

        - 🔄  [跨地域备份](./backup-to-other-regions)，业务连续性更添保障

        - ⚙️  [调整索引构建级别](./tune-index-build-level)，为您的场景定制索引构建策略

        - 🚧 Pipeline 功能全面下线

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2025 年 8 月 20 日](./release-notes-2508#autoscaling-upgrade)**

    </div>

    <div>

        - 📈  简单配置，尽享[集群自动扩缩容](./auto-scaling)

        - 📋  [审计日志](./audit-logs-ref)功能全面可用（GA）

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2025 年 7 月 15 日](./release-notes-2180)**

    </div>

    <div>

        - 📦  [Stage](./managed-volume) 为数据迁移和导入提供数据层基础能力

        - 📅  [定时扩缩容](./scheduled-scaling)

        - 🔄  从集群备份中跨数据库[恢复部分数据](./restore-from-backup-files)

        - ⚙️  在 Zilliz Cloud 控制台上[创建 JSON Path 索引](./json-indexing)

        - 💳  包年集群支持阿里云市场、亚马逊云市场支付

        - 🔐  集群恢复时可选恢复集群 RBAC 设置

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2025 年 6 月 9 日](./release-notes-2170)**

    </div>

    <div>

        - 📚  重新设计的数据迁移界面

        - 🚨  [基于策略的告警规则](./manage-project-alerts)

        - ⚙️  控制台支持 [mmap 设置](./use-mmap)

        - 🤖  重新设计的 AI 助手

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2025 年 4 月 24 日](./release-notes-2150)**

    </div>

    <div>

        - 🔄  不停机数据迁移

        - [⚙️  修改集群副本数量](/reference/restful/modify-cluster-replica-v2)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2025 年 3 月 27 日](./release-notes-2140)**

    </div>

    <div>

        - 📋  [审计日志](./audit-logs)功能上线

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2025 年 2 月 7 日](./release-notes-2130)**

    </div>

    <div>

        - **🚀  Milvus v2.5.x** 新功能特性在 Zilliz Cloud 上线

            - [Full Text Search](./full-text-search)

        - 💳  全新的预付费包年订阅计划

        - 🗂️  增加 [Database](./database) 层级支持

        - 💾  增加 [mmap](./use-mmap) 支持，扩展 Collection 容量

        - 🔐  增加 [Collection 层级 RBAC](./cluster-privileges)

        - [🎯  高精度向量搜索调优](./tune-recall-rate)

    </div>

</Grid>

## 2024\{#2024}

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2024 年 11 月 20 日](./release-notes-2110)**

    </div>

    <div>

        - 🎨  全新的用户界面

        - 🔄  扩大数据迁移来源，包括

            - [Qdrant](./migrate-from-qdrant)

            - [腾讯云 VectorDB](./migrate-from-tencent-cloud)

        - 💳  全新账单和支付流程升级

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2024 年 9 月 12 日](./release-notes-2100)**

    </div>

    <div>

        - ☁️  Serverless 集群 GA

        - **🚀  Milvus v2.4.x** 功能上新

            - [稀疏向量](./use-sparse-vector)

            - [多向量混合搜索](./hybrid-search)

            - [增强的元数据过滤和子串匹配](./basic-filtering-operators)

            - [Grouping Search](./grouping-search)

            - Float16 和 BFloat 向量字段支持

        - 🔄  多 Replica 支持

        - 📦  数据迁移服务上线，支持如下来源：

            - [Milvus](./migrate-from-milvus)

            - [Elasticsearch](./migrate-from-elasticsearch)

            - [PostgreSQL](./migrate-from-pgvector)

        - 📋  任务管理功能上线

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2024 年 7 月 30 日](./release-notes-291)**

    </div>

    <div>

        - 🛠️  RESTful API v2 上线

        - 🤖  文档聊天机器人上线

        - 📋  任务中心上线

        - 📈  Dedicated 集群自动扩容

        - 🖼️  Pipelines 功能支持图像数据

        - 📊  Pipelines 功能支持估算用量

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2024 年 7 月 5 日](./release-notes-290)**

    </div>

    <div>

        - **🚀  Milvus v2.4.x** 功能上新

            - [稀疏向量](./use-sparse-vector)

            - [多向量混合搜索](./hybrid-search)

            - 倒排索引和模糊查询

            - [Grouping Search](./grouping-search)

            - Float16 和 BFloat 向量字段支持

        - 📊  Pipelines 支持返回资源用量

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2024 年 5 月 30 日](./release-notes-280)**

    </div>

    <div>

        - ☁️  Serverless 集群 Beta

        - 📊  Pipelines 支持多种检索对象，支持利用既有 Collection。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2024 年 4 月 18 日](./release-notes-270)**

    </div>

    <div>

        - 🔌  Pipelines 支持 Connector 和 Rerankers

        - 📊  指标监控支持通过 API 查询

        - 🌐  支持跨云数据导入和数据迁移

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2024 年 2 月 27 日](./release-notes-260)**

    </div>

    <div>

        - **🚀**  Pipelines 功能上线

        - 📥  [数据导入](./data-import-zero-to-hero)支持 Parquet 格式

        - 🔐  [API 密钥](./manage-api-keys)分层控制，支持 RBAC

        - 📊  [指标和告警](./metrics-alerts-reference)上新

    </div>

</Grid>

## 2023\{#2023}

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2023 年 12 月 20 日](./release-notes-240)**

    </div>

    <div>

        - [🛠️  Partition SDK](./manage-partitions) 上线

        - [🛠️  集群管理 API 接口](/reference/restful/create-cluster)上线

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2023 年 11 月 23 日](./release-notes-230)**

    </div>

    <div>

        - **🚀  Milvus v2.3.x** 新功能在 Zilliz Cloud 上线

            - [Range Search](./range-search)

            - [Upsert Entity](./upsert-entities)

            - [Cosine 相似度类型](./search-metrics-explained)

            - [访问控制](./access-control-overview)

            - [查询结果返回原始向量](./single-vector-search)

            - [JSON_CONTAINS 运算符](./json-filtering-operators)

            - [Entity 计数](./count-entities)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2023 年 10 月 17 日](./release-notes-221)**

    </div>

    <div>

        - ⚙️  集群增强：引入新 CU，提升灵活性

        - [💳  现金充值](./cash-recharge)功能上线

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2023 年 9 月 19 日](./release-notes-220)**

    </div>

    <div>

        - [🔄  ](./offline-migration)[Zilliz Cloud 集群间数据迁移](./offline-migration)

        - [🔄  ](./migrate-from-elasticsearch)[从 Elasticsearch 迁移](./migrate-from-elasticsearch)

        - 📥  数据导入能力增强，支持导入目录和任务监控

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2023 年 8 月 21 日](./release-notes-210)**

    </div>

    <div>

        - [🛠️  ](./manage-partitions)[RESTful API 接口](/reference/restful)开放

        - 🛒  Zilliz Cloud 在[阿里云云市场上线](./aliyun-marketplace)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **[2023 年 6 月 14 日](./release-notes-200)**

    </div>

    <div>

        - 💳  提供企业版和专有部署订阅方案

        - ⚙️  提供性能型、容量型和经济型三种 CU 类型

        - 👥  组织管理、项目协作和[访问控制](./access-control-overview)

        - 🏷️  支持 [Partition Key](./use-partition-key)

        - 📝  支持 [Dynamic Field](./enable-dynamic-field)

    </div>

</Grid>
