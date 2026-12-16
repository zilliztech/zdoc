---
title: "选择合适的集群类型 | Cloud"
slug: /cu-types-explained
sidebar_label: "选择合适的集群类型"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "在 Zilliz Cloud 中，为集群选择合适的类型是一个关键步骤。Query CU 提供了并行数据处理的基础计算资源，不同类型的集群结合了各异的 CPU、内存和存储配置。 | Cloud"
type: origin
token: zh-cu-types-explained
sidebar_position: 6
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/cu-types-explained/source.md"
displayed_sidebar: default

---

# 选择合适的集群类型

在 Zilliz Cloud 中，为集群选择合适的类型是一个关键步骤。Query CU 提供了并行数据处理的基础计算资源，不同类型的集群结合了各异的 CPU、内存和存储配置。

## 了解集群类型\{#understand-cluster-types}

Zilliz Cloud 提供以下集群类型：性能型、容量型、分层存储型。

下表从多个方面快速对比三种类型之间的差异。如需查看不同集群类型的具体容量和性能对比，请参考[选择最优的集群类型](./cu-types-explained#select-an-optimal-cluster-type)。

| 集群类型 | 搜索 QPS | 搜索延时 | 每 Query CU 容量 | 每百万向量费用 |
| --- | --- | --- | --- | --- |
| 性能型 | 500-1500 | 10 毫秒 | 200 万 768 维向量 | 每月￥378 起 |
| 容量型 | 100-300 | 50-100 毫秒 | 800 万 768 维向量 | 每月￥95 起 |
| 分层存储型 | 10-50 | 100-1000 毫秒 | 4000 万 768 维向量 | 每月 ￥28 起 |

*&ast;以上容量为基于 768 维向量和默认平衡型（Balanced）`build_level` 的估算值。额外的标量字段可能减少每个 CU 可容纳的向量数量。请使用实际数据结构和工作负载进行测试，以确定所需容量。有关 `build_level` 如何影响容量的详细信息，请参见[Index Build Level：存储容量 vs 召回率](/docs/cost-optimization#index-build-level-capacity-vs-recall)。*

### 性能型集群\{#performance-optimized-cluster}

- 专门为需要低时延和高吞吐的场景设计。

- 特别适用于实时应用场景，如生成型 AI、推荐系统、对话机器人等。

### 容量型集群\{#capacity-optimized-cluster}

- 适用于处理大量数据集，数据容量是性能型集群 的 **5** 倍，但搜索效率相对较低。

- 特别适合大规模的非结构化数据检索、版权识别和身份验证。

### 分层存储型集群\{#tiered-storage-cluster}

- 适用于超大规模、追求性价比的工作负载。

- 对于需要以极低的价格存储海量数据的应用而言是最佳选择。1 个分层存储型集群的数据容量是容量型集群的 5 倍。

## 选择最优的集群类型\{#select-an-optimal-cluster-type}

在选定集群类型时，应综合考虑数据体量、性能要求和预算因素。向量数据的大小，包括向量数量和维度，是决定集群资源配置的关键。

### 容量评估\{#assess-capacity}

集群可容纳的实体数量取决于其 Query CU 容量。

如需估算您的数据量所需的 Query CU 数量，请使用[价格计算器](https://zilliz.com.cn/pricing#calculator)。

### 性能评估\{#evaluate-performance}

性能指标，尤其是时延和每秒查询数（QPS），非常关键。性能型集群在时延和吞吐量方面显著超越其他类型，特别是在标准的 top-k 值（10 至 250）范围内。

下表显示了每种集群类型在 QPS 方面的测试结果。

| top_k 值 | 性能型集群的 QPS（768 维度，150万向量） | 容量型集群的 QPS（768 维度，500 万向量） |
| --- | --- | --- |
| 10 | 520 | 100 |
| 100 | 440 | 80 |
| 250 | 270 | 60 |
| 1000 | 150 | 40 |

下表显示了每种集群类型在时延方面的测试结果。

| top_k | 性能型集群的时延（768 维度，150万向量） | 容量型集群的时延（768 维度，500 万向量） |
| --- | --- | --- |
| 10 | < 10 ms | < 50 ms |
| 100 | < 10 ms | < 50 ms |
| 250 | < 10 ms | < 50 ms |
| 1000 | 10 - 20 ms | 50 - 100 ms |

## 场景分析\{#scenario-breakdown}

设想您正在开发一个含有 800 万张图片的图像推荐应用程序。图库中的每张图像均由一个 768 维 Embedding 向量代表。您的目标是能迅速处理每秒 1000 次的推荐请求，并在 30 毫秒内返回前 100 张推荐图片。

为了选出符合此需求的适宜的集群类型和 Query CU 数量，请按以下步骤操作：

1. **时延评估**：性能型集群是唯一能满足 30 毫秒时延需求的类型。

1. **容量考量**：单个性能型集群 Query CU 能处理 200 万个 768 维向量。为容纳全部 800 万向量，您需配置至少 4 个此类 Query CU。

1. **吞吐量检验**：在 top-k 设置为100的情况下，性能型集群的每秒查询量（QPS）为 440。为维持 1000 QPS 的持续性能，需要将副本数量增加 3 倍。

总体而言，对于这种情况，性能型的集群是您的最佳选择。配置 3 个副本，每个副本包含 4 个 Query CU，应该能完全满足您的需求。
