---
title: "查看集群性能指标 | Cloud"
slug: /view-cluster-metric-charts
sidebar_label: "查看集群性能指标"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "通过指标图表，您可以查看 Serving 集群的请求量、延迟和资源使用情况，也可以查看单个 Collection 的指标。 | Cloud"
type: origin
token: zh-view-cluster-metric-charts
sidebar_position: 70
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/view-cluster-metric-charts/source.md"
displayed_sidebar: default

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 查看集群性能指标

通过指标图表，您可以查看 Serving 集群的请求量、延迟和资源使用情况，也可以查看单个 Collection 的指标。

## 查看集群指标图表\{#view-metric-charts}

以下演示以搜索延迟为例，展示如何从集群列表进入单个集群的指标页。

<Supademo id="cmx5ihve30d3tqmzixes00lto" title=""  />

<Procedures>

1. 登录[Zilliz Cloud 控制台](https://cloud.zilliz.com.cn/login)，进入目标项目，在左侧导航栏中选择**Serving 集群**。

1. 找到目标集群。如需先比较多个集群，可在列表上方选择 **QPS**、<strong>延迟（P99）</strong>或**错误率**，比较不同集群在 Search、Query 或 Hybrid Search 列中的值。单击目标集群名称，打开**指标**页签。

1. 选择时间范围。查看近期趋势时，可选择「过去 1 小时」等相对时间范围。排查某次故障时，可指定故障发生的起止时间。要比较同一时刻的多个指标，请打开**同时显示 Tooltip**，再将指针悬停在任一图表的数据点上。

1. 可用图表取决于集群类型。对于 Dedicated 集群，可以先查看**关键指标**，再按下表选择图表分组，或在**全部指标**中浏览所有可用图表。

    | 图表分组 | 指标示例及用途 |
    | --- | --- |
    | 性能 | 查看读请求 QPS、延迟和失败率，了解请求量、响应速度和失败情况随时间的变化。 |
    | 资源 | 查看「Query CU 计算资源」了解 CPU 使用率，查看「Query CU 加载容量」了解内存或存储的剩余容量。 |
    | 数据 | 查看「Entity 数量」可了解数据量的变化。查看「Collection 数量」可了解集群中 Collection 数量的变化。 |

    有关各指标的定义、单位和适用集群类型，请参阅《指标快速参考》中的[资源指标](./metrics-alerts-reference#resources)、[性能指标](./metrics-alerts-reference#performance)和[数据指标](./metrics-alerts-reference#data)。

</Procedures>

## 查看 Collection 指标图表\{#view-collection-metrics}

这些图表展示 Serving 集群中单个 Collection 的指标。

以下演示从 Collection 概览打开一个 Collection，并以读请求 QPS 为例查看指标趋势。

<Supademo id="cmx5jiyy40dvyqmziwdhv1y93" title=""  />

<Procedures>

1. 在项目的**Serving 集群**列表中，找到应用所使用的集群。

1. 根据是否已确定目标 Collection，选择一种方式打开指标图表。

    - 如果已知 Collection 名称，请打开集群，在左侧资源树中展开对应的 Database，选择 Collection 名称，然后打开**指标**页签。

    - 如需先比较多个 Collection，请单击集群名称右侧的**查看 Collection 概览**图标。在概览中选择目标 Database，再选择 **QPS**、<strong>延迟（P99）</strong>或**错误率**，比较各个 Collection 在 Search、Query 或 Hybrid Search 列中的值。单击目标 Collection 名称，打开其指标图表。

1. 选择时间范围，查看该 Collection 的指标趋势。可从**关键指标**开始，或按需选择图表分组。在**性能**中可查看读请求 QPS、延迟和失败率等指标，在**数据**中可查看 Entity 数量。有关指标定义，请参阅《指标快速参考》中的[性能指标](./metrics-alerts-reference#performance)和[数据指标](./metrics-alerts-reference#data)。

</Procedures>
