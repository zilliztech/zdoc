---
title: "指标快速参考"
description: "本文介绍 Zilliz Cloud 的组织级指标、Serving 集群的资源、性能和数据指标，以及可按单个 Collection 查看的性能和数据指标。"
---

# 指标快速参考

本文介绍 Zilliz Cloud 的组织级指标、Serving 集群的资源、性能和数据指标，以及可按单个 Collection 查看的性能和数据指标。

## 组织级指标\{#organization-level-metrics}

<include target="saas">
组织级指标覆盖组织下的所有项目。以下指标反映组织的费用、余额和有效期，金额以人民币计。

| 指标名称 | 定义 |
| --- | --- |
| 过去一天内用量金额 | 组织下所有项目在过去一天产生的用量费用，单位为元。 |
| 优惠券 | 组织尚未使用的免费额度余额，单位为元。 |
| 优惠券有效期 | 组织的免费额度距离到期的天数。 |
| 现金余额 | 组织预付款账户的剩余金额，单位为元。 |
| 信用卡有效期 | 组织已保存的信用卡距离到期的天数。 |
</include>
<include target="paas">
组织级指标覆盖组织下的所有项目。以下指标反映组织的 License 有效期和 CPU 授权使用情况。

| 指标名称 | 定义 |
| --- | --- |
| License 有效期 | 组织 License 距离到期的天数。剩余时间少于 60 天时可开始续期。License 过期可能影响集群创建和扩容。 |
| 已使用 CPU 核心数 | 已使用的 CPU 核心数占 License 授权核心数的百分比。超过 70% 表示接近授权上限，达到 100% 表示已用尽授权核心。 |
</include>

## Serving 集群指标\{#cluster-and-collection-metrics}

集群级指标汇总整个 Serving 集群的数据。资源指标按集群统计，部分性能和数据指标也可按单个 Collection 查看。可用图表取决于集群类型。

<Admonition type="info" title="湖检索型 Database">

Managed Collection 和 External Collection 在控制台均可查看以下五项指标：读请求 QPS、每秒 Search NQ、读请求延时（Latency）、读请求失败率和 Entity 数量。

</Admonition>

<include target="paas">
### Pod 和容器资源\{#pod-container-resources}

以下指标衡量 BYOC 集群中 Pod 及其容器的 CPU、内存和网络使用情况。

| 指标名称 | 定义 |
| --- | --- |
| CPU 用量 | Pod 使用的 CPU 核心数。 |
| CPU 使用率 | Pod 已使用的 CPU 占其 CPU 限额的百分比。 |
| 内存用量 | Pod 内各容器使用的内存量，单位为 MB，计算时排除缓存。 |
| 内存使用率 | Pod 已使用的内存占其内存限额的百分比。 |
| 入站流量 | 进入 Pod 的网络流量，单位为 Mbps。 |
| 出站流量 | 从 Pod 发出的网络流量，单位为 Mbps。 |

</include>
### 资源\{#resources}

<include target="saas">
以下指标按整个集群统计。Free 和 Serverless 集群提供 Read vCUs 和 Write vCUs。Dedicated 企业版集群提供 Query CU 和 Replica 指标。各类 Serving 集群均提供存储用量。

| 指标名称 | 定义 |
| --- | --- |
| Read vCUs | Search 和 Query 操作消耗的 vCU 数量。 |
| Write vCUs | Insert、Delete 和 Upsert 操作消耗的 vCU 数量。 |
| Query CU 计算资源 | 查询节点使用的 CPU 占其 CPU 限额的百分比。持续高位表示查询执行接近 CPU 上限。 |
| Query CU 加载容量 | 已加载数据的内存使用率和集群存储配额使用率两者中的较高值。持续高位表示至少一项资源接近上限。Free 集群也适用。 |
| Query CU 总数 | 集群中所有副本的 Query CU 总数，等于每个副本的 Query CU 数量乘以副本数。例如，每个副本有 2 个 Query CU，2 个副本共有 4 个 Query CU。 |
| Replica | 集群中的副本数量。 |
| 存储用量 | 数据和索引占用的持久存储空间，单位为 GB。 |
</include>
<include target="paas">
以下指标按整个集群统计。BYOC 集群提供 Query CU 和 Replica 指标。各类 Serving 集群均提供存储用量。

| 指标名称 | 定义 |
| --- | --- |
| Query CU 计算资源 | 查询节点使用的 CPU 占其 CPU 限额的百分比。持续高位表示查询执行接近 CPU 上限。 |
| Query CU 加载容量 | 已加载数据的内存使用率和集群存储配额使用率两者中的较高值。持续高位表示至少一项资源接近上限。 |
| Query CU 总数 | 集群中所有副本的 Query CU 总数，等于每个副本的 Query CU 数量乘以副本数。例如，每个副本有 2 个 Query CU，2 个副本共有 4 个 Query CU。 |
| Replica | 集群中的副本数量。 |
| 存储用量 | 数据和索引占用的持久存储空间，单位为 GB。 |
</include>

### 性能\{#performance}

<include target="saas">
读写请求量、延时和失败率可按集群或单个 Collection 查看。每秒 Search NQ 和每秒写请求 Entity 数量也适用于这两个层级。Serverless 集群提供上述八项性能图表。
</include>
<include target="paas">
读写请求量、延时和失败率可按集群或单个 Collection 查看。每秒 Search NQ 和每秒写请求 Entity 数量也适用于这两个层级。
</include>

| 指标名称 | 定义 |
| --- | --- |
| 读请求 QPS | 每秒收到的读请求数，按 Search、Hybrid Search 和 Query 等操作分别统计。一次请求即使携带多个查询向量，也只计一次。 |
| 写请求 QPS | 每秒收到的写请求数，包括 Insert、Bulk Insert、Upsert 和 Delete。 |
| 每秒 Search NQ | 每秒搜索请求携带的查询向量总数。一次搜索请求可以携带多个向量。 |
| 每秒写请求 Entity 数量 | 每秒写操作涉及的 Entity 数量。一次写请求可以涉及多个 Entity。 |
| 读请求延时（Latency） | 从客户端发出读请求到收到响应所用的时间，单位为毫秒。图表显示平均值或第 99 百分位数（P99）。 |
| 写请求延时（Latency） | 从客户端发出写请求到收到响应所用的时间，单位为毫秒。图表显示平均值或第 99 百分位数（P99）。 |
| 读请求失败率 | 读请求的失败比例，以百分比表示，包括搜索和查询请求。 |
| 写请求失败率 | 写请求的失败比例，以百分比表示。 |
<include target="saas">
| 慢查询数量 | 每分钟的慢查询次数，包括 Search 和 Query。默认情况下，延时超过 5 秒的请求计为慢查询。适用于 Dedicated 企业版集群。 |
| 集群写入性能使用率 | 当前写入速率占集群写入速率上限的百分比。超过 80% 时，建议降低写入速率。仅适用于集群级别。适用于 Dedicated 企业版集群。 |
| Flush 次数 | 集群每分钟执行 Flush 的次数。过于频繁的 Flush 会影响集群性能。仅适用于集群级别。适用于 Dedicated 企业版集群。有关 Flush 的速率限制，请参阅[使用限制](./limits#flush)。 |
</include>
<include target="paas">
| 慢查询数量 | 每分钟的慢查询次数，包括 Search 和 Query。默认情况下，延时超过 5 秒的请求计为慢查询。适用于 BYOC 集群。 |
| 集群写入性能使用率 | 当前写入速率占集群写入速率上限的百分比。超过 80% 时，建议降低写入速率。仅适用于集群级别。适用于 BYOC 集群。 |
| Flush 次数 | 集群每分钟执行 Flush 的次数。过于频繁的 Flush 会影响集群性能。仅适用于集群级别。适用于 BYOC 集群。有关 Flush 的速率限制，请参阅[使用限制](./limits#flush)。 |
</include>
| 缓存命中率 | 集群中各查询缓存命中率的平均值。单次查询的缓存命中率为（总扫描数据量 − 冷数据扫描量）÷ 总扫描数据量，以百分比表示。此指标按集群统计，适用于运行 Milvus 2.6.x 的 Dedicated 分层存储型集群。 |

### 数据\{#data}

<include target="saas">
Collection 数量按集群统计。Entity 指标可按集群或单个 Collection 统计。Serverless 集群的数据图表包括 Collection 数量和 Entity 数量。
</include>
<include target="paas">
Collection 数量按集群统计。Entity 指标可按集群或单个 Collection 统计。
</include>

| 指标名称 | 定义 |
| --- | --- |
| Collection 数量 | 集群中的 Collection 总数。 |
| Entity 数量 | 通过 Insert 或 Bulk Insert 写入的 Entity 总数。可按集群或单个 Collection 查看。 |
<include target="saas">
| 已加载 Entity 数量近似值 | 集群或单个 Collection 中已加载的 Entity 数量估算值。适用于 Dedicated 企业版集群。 |
| 未加载的 Collection 数量 | 集群中当前未加载的 Collection 数量。适用于 Dedicated 企业版集群。 |
</include>
<include target="paas">
| 已加载 Entity 数量近似值 | 集群或单个 Collection 中已加载的 Entity 数量估算值。适用于 BYOC 集群。 |
| 未加载的 Collection 数量 | 集群中当前未加载的 Collection 数量。适用于 BYOC 集群。 |
</include>

## 文档推荐\{#related-topics}

- [查看集群性能指标](./view-cluster-metric-charts)
