---
title: "版本说明书（2026/12）"
description: "(placeholder)"
---

# 版本说明书（2026/12）

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026 年 12 月 21 日**

    </div>

    <div>

        ## Milvus 3.0 面向 Dedicated 集群正式可用

        现在，在 Zilliz Cloud 上创建符合条件的 Dedicated 集群时，Milvus 3.0 是唯一可选版本。

        <Admonition type="info" title="说明">

        与 Milvus 3.0.x 兼容的集群尚不支持[客户管理的加密密钥（CMEK）](./cmek)。

        </Admonition>

        - **所有 Milvus 3.0 Public Preview 功能现均正式可用。** 有关详细信息，请参阅 [10 月 29 日](./release-notes-2610#milvus-v30x-public-preview) 和 [12 月 7 日](#nested-arrays-and-schema-changes-for-structarray-subfields-public-preview) 发布说明。

        - **Collection 快照。** 您可以手动创建快照或设置计划。您可以将快照恢复到同一集群中的新 Collection。有关详细信息，请参阅 [管理快照（控制台）](./manage-snapshots-console)。

        - **Global Cluster 限制。** 与 Milvus 3.0.x 兼容的集群无法转换为 Global Cluster，也无法在 Milvus 3.0.x 上创建 Global Cluster。有关详细信息，请参阅 [Global Cluster 说明](./global-cluster-explained)。

        ## Milvus 3.0 备份包含已构建的索引文件

        运行 Milvus 3.0 的集群的每次新备份都会包含您的数据、索引定义和已构建的索引文件。您无法排除这些索引文件。

        - **恢复可能更快。** 在恢复过程中，Zilliz Cloud 可以复用备份中兼容的索引文件，而无需重建这些索引。节省的时间取决于您的工作负载和索引类型。

        - **备份存储费用可能增加。** 您所在区域的每 GB/月价格保持不变。索引文件计入可计费的备份存储，因此即使数据量和保留期保持不变，费用也可能增加。有关详细信息，请参阅 [存储成本](./storage-cost)。

现有的 Milvus 2.6 备份保持不变，其中仅包含数据和索引定义。

</div>

</Grid>

<Grid columnSize="2" widthRatios="20,80">

<div>

**2026-12-07**

</div>

<div>

        ## 使用服务账号管理应用身份和 API 密钥\{#manage-application-identities-and-api-keys-with-service-accounts}

        您可以为应用和自动化脚本创建服务账号，为账号分配 Role，并独立于个人用户管理应用的 API 密钥。

        - <strong>继续使用现有密钥。</strong>Zilliz Cloud 会将现有的每把自定义 API 密钥关联到一个服务账号，并保留密钥值、有效期和访问权限。迁移期间，应用可继续使用原密钥。

        - <strong>轮换单把密钥。</strong>您可以为同一服务账号创建替代密钥，待应用切换后删除旧密钥。同一服务账号下的密钥共享该账号的 Role。

        - <strong>核对密钥管理权限。</strong>项目管理员可以管理分配到其项目的服务账号的密钥。

        现有个人 API 密钥仍归属原用户。变更生效后，有需要的新用户须申请个人 API 密钥。

        更多内容，可以查看[管理服务账号](./manage-service-accounts)和[API 密钥](./manage-api-keys)。

        ## 创建 Dedicated 集群时选择 Milvus 版本\{#choose-the-milvus-version-when-creating-a-dedicated-cluster}

        创建 Dedicated 集群时，可以选择 Milvus 2.6 正式版或已开放的 Milvus 3.0 公测版。默认选择正式版。

        - <strong>控制台。</strong>在创建集群页面的 **Milvus 版本**中选择版本。

        - <strong>RESTful API。</strong>先查询目标地域支持的版本，再在创建 Dedicated 集群的请求中通过 `version` 指定 `milvusVersion` 和 `channel`。

        更多内容，可以查看[创建按量计费集群](./create-pay-as-you-go-cluster)和[创建包年包月集群](./create-annual-subscription-cluster)。

        ## 下载和自动转发平台审计日志\{#download-and-forward-platform-audit-logs}

        您可以下载筛选后的组织平台审计日志，也可以将组织日志持续转发到日志系统。

        - <strong>下载筛选结果。</strong>单次查询的时间跨度最长为 90 天，单次可下载最多 100,000 条匹配记录，格式为 CSV 或 JSON Lines。

        - <strong>自动转发组织日志。</strong>组织管理员可以为每个组织选择一个目标，如阿里云 OSS 或 HTTPS Endpoint，并选择 JSON、ECS 或 OTel 格式。

        - <strong>补发历史日志。</strong>配置自动转发时，可以一并发送仍在保留期内且尚未送达的历史记录。

        更多内容，可以查看[平台审计日志](/docs/view-activities)。

        ## 监控湖检索型集群和查看用量\{#monitor-lake-search-activity-and-usage}

        您可以在控制台查看集群活动，分析单次请求，并下载账单中的计算用量明细。

        - <strong>查看集群活动。</strong>按时间范围查看请求量、请求结果、延迟、计算和数据就绪情况及 CU 活动。

        - <strong>排查请求。</strong>在请求历史中查看 Search、HybridSearch 或 Query 的各阶段耗时。

        - <strong>查看运行轮次。</strong>查看每次计算资源启动所对应的请求。

        - <strong>下载用量明细。</strong>按账单导出 Query CU 或 Indexing CU 用量的 CSV 文件。

        更多内容，可以查看[监控湖检索型集群](./monitor-lake-search-clusters)和[了解湖检索型用量](./understand-lake-search-usage)。

        ## StructArray 支持标量 Array 和可空子字段（公测版）\{#nested-arrays-and-schema-changes-for-structarray-subfields-public-preview}

        在兼容 Milvus v3.0.x 的 Dedicated 集群中，您可以为 StructArray 定义标量 Array 子字段，并允许单个 Struct 元素的可空子字段包含空值。也可以为现有 StructArray 新增可空子字段，或删除已有子字段。

        如需加入公测，可创建运行 Milvus 3.0 的 Dedicated 集群，或将符合条件的 Dedicated 集群升级至 Milvus 3.0。更多内容，可以查看[StructArray 限制](/docs/struct-array-limits)。

        ## 功能增强（Enhancements）\{#enhancements}

        - <strong>通过控制台向 Managed Volume 上传文件。</strong>打开目标 Managed Volume 的 **文件**页签，点击**上传文件**，选择本地文件或文件夹。更多内容，可以查看[Managed Volume](./managed-volume)。

        - <strong>离线迁移时可选择 Index 构建级别。</strong>在符合条件的 Zilliz Cloud 集群之间执行离线迁移时，可为已创建 Index 的 FloatVector、Float16Vector 和 BFloat16Vector 字段选择容量优先、平衡型或精度优先。更多内容，可以查看[离线迁移](/docs/offline-migration)。

        - <strong>在集群列表中对比运行指标。</strong>在 Serving 集群列表上方选择 QPS、延迟（P99）或错误率，即可对比各集群的 Search、Query 或 Hybrid Search 指标。需要进一步查看时，可打开集群或 Collection 的指标页。更多内容，可以参阅[查看集群性能指标](./view-cluster-metric-charts)。

        - <strong>按向量字段是否为空筛选。</strong>在支持此功能的 Milvus 3.0.x 集群中，您可以在查询和搜索的过滤表达式中，对普通向量字段使用 `IS NULL` 和 `IS NOT NULL`。例如，可以用 `embedding IS NULL` 查询尚未生成向量的 Entity。更多内容，可以查看[基本操作符](/docs/basic-filtering-operators)。

        - <strong>使用 Function Chain 进行多级重排（公测版）。</strong>在运行 Milvus 3.0 公测版的 Dedicated 集群中，您可以通过 Python SDK 在一次向量搜索请求中结合向量相似度、热度和时效性等信号为候选结果重新打分，再进行排序并限制返回数量。更多内容，可以查看[多级重排](./multi-stage-reranking)。

    </div>

</Grid>
