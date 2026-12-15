---
title: "监控湖检索型集群 | Cloud"
slug: /monitor-lake-search-clusters
sidebar_label: "监控湖检索型集群"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "使用 Zilliz Cloud 控制台监控湖检索型集群的活动、排查单个请求，并查看与某次计算运行关联的请求。这些视图可以帮助你区分资源准备耗时和请求处理耗时。 | Cloud"
type: origin
token: zh-monitor-lake-search-clusters
sidebar_position: 27
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/monitor-lake-search-clusters/source.md"
displayed_sidebar: default

---

import Procedures from '@site/src/components/Procedures';

# 监控湖检索型集群

使用 Zilliz Cloud 控制台监控湖检索型集群的活动、排查单个请求，并查看与某次计算运行关联的请求。这些视图可以帮助你区分资源准备耗时和请求处理耗时。

## 查看集群活动\{#view-cluster-activity}

![Hfouw4DfHheEQkbGiDgcIiJonpe](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/Hfouw4DfHheEQkbGiDgcIiJonpe.png)

<Procedures>

1. 在 Zilliz Cloud 控制台中，打开包含目标湖检索型集群的项目。

1. 进入**湖检索型 > 集群**，选择要查看的集群。

1. 切换至**活动**页签。

1. 选择时间范围，查看集群活动图表和汇总信息。

</Procedures>

活动视图展示请求量和请求结果、请求延迟、计算和 Collection 就绪情况，以及 CU 活动。你可以比较这些指标随时间的变化，识别工作负载或就绪情况的变化。有关定义和计算方法，请参阅 [On-Demand 指标参考](./lake-search-metrics-reference)。

百分位数用于概括观测耗时的分布。例如，约 50% 的观测值小于或等于 P50，约 95% 的观测值小于或等于 P95。解读百分位数时应同时查看样本数，对于启动不频繁的集群尤其如此。百分位数基于直方图估算，不能通过相加、相减或取平均值得出另一个百分位数。

## 排查请求\{#inspect-a-request}

请求历史展示已记录的 Search、HybridSearch 和 Query 请求。你可以通过请求历史找到目标请求，并查看各阶段的耗时。

![Cp6ywP1VIhtSONbAatnc2ovynR1](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/Cp6ywP1VIhtSONbAatnc2ovynR1.png)

<Procedures>

1. 在 Zilliz Cloud 控制台中，打开包含目标湖检索型集群的项目。

1. 进入**湖检索型 > 集群**，选择要查看的集群。

1. 切换至**活动**页签。

1. 打开**请求数**列表。

1. 在集群的请求历史中选择时间范围。时间筛选条件适用于请求的开始时间。

1. 根据需要按操作类型、结果或最短耗时筛选列表。

1. 选择一个请求，查看其结果、总耗时、各阶段耗时，以及关联的运行轮次（如有）。

</Procedures>

请求状态包括进行中、成功、失败、超时、取消和未知。未知表示无法确认最终结果。对于未成功的请求，可能会显示错误码。

请求耗时从 Coordinator 收到请求时开始计算，不包括客户端网络或网关耗时。因此，应用中测得的耗时可能与控制台显示的耗时不同。

### 了解请求阶段\{#understand-request-phases}

| 阶段 | 衡量内容 |
| --- | --- |
| Prepare | 准备请求所需的其他工作。 |
| Compute | 该请求等待计算资源就绪的时间。 |
| Load | 该请求等待目标 Collection 可查询的时间。 |
| Queue | 等待调度及出队的时间。 |
| Execute | 请求出队后的处理时间，包括预处理和后处理。 |

如果所需资源已经就绪，请求可能跳过某个阶段。重试可能导致请求多次进入同一阶段；显示的阶段耗时会累计该阶段的耗时。阶段值缺失与实测耗时为零不同。根据执行路径不同，各阶段可能重叠，因此不要假定所有阶段耗时之和等于总耗时。

**Compute** 阶段表示所选请求的等待时间。如果请求到达时计算资源的唤醒已经开始，该请求的等待时间会短于完整的唤醒耗时。多个请求可能等待同一次唤醒。

请求级 **Execute** 阶段从出队后开始。它的边界不同于聚合执行耗时指标：后者累计顶层执行尝试的耗时，并包括调度和内部重试。两者均不应被理解为纯计算耗时。

## 查看运行轮次\{#inspect-a-run}

一个运行轮次（Run）将与同一次计算资源唤醒关联的请求归为一组。运行轮次从计算资源被唤醒时开始，到计算资源停止时结束。运行视图展示计算状态、观测到的开始和停止时间，以及按结果分类的关联已记录请求数。

![NpEdwh6aOhvoImbjIEFcbGPSnMf](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/NpEdwh6aOhvoImbjIEFcbGPSnMf.png)

<Procedures>

1. 在 Zilliz Cloud 控制台中，打开包含目标湖检索型集群的项目。

1. 进入**湖检索型 > 集群**，选择要查看的集群。

1. 切换至**活动**页签。

1. 打开**运行轮次**列表。

1. 选择一个运行轮次，查看其详情和关联请求。也可以从请求跳转到其关联的运行轮次（如有）。

1. 将运行轮次的就绪耗时和请求结果与请求详情进行比较。

</Procedures>

请求关联到它实际进入或等待的第一个运行轮次。如果内部重试到达另一个运行轮次，该重试会标记为跨运行轮次重试，且不会在原请求的运行轮次统计中重复计数。无法可靠关联到运行轮次的请求不会计入运行轮次的请求数。由预热创建的运行轮次可能没有关联请求。

运行轮次的计数反映的是已记录且已关联的请求，不是计费数据。账单 Session ID 标识一个计费区间，与 Run ID 不同。有关计费详情，请参阅[了解 On-Demand 计算用量](./understand-lake-search-usage)。

## 理解就绪时间和缺失数据\{#interpret-readiness-and-missing-data}

**计算就绪时间**从唤醒开始计算，直到计算资源就绪并加入资源组。**Collection 就绪时间**从唤醒开始计算，直到指定 Collection 可查询，其中包含计算资源启动时间。一次唤醒可能产生多个 Collection 就绪样本。Collection 可查询并不一定意味着缓存已经预热。

请求记录以异步方式写入，可能延迟或不完整。如果记录不可用或标记为不完整，不要将空列表或零计数视为没有发生请求的证据。查看列表时，进行中的请求可能改变状态。记录开始前即被拒绝的请求不在请求历史范围内。
