---
title: "湖检索指标参考 | Cloud"
slug: /lake-search-metrics-reference
sidebar_label: "Lake-Search Metrics Reference"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "本文介绍湖检索型 Database 和集群的指标。你可以使用这些指标监控 Collection 活动、计算资源就绪情况、请求性能和资源活动。 | Cloud"
type: origin
token: zh-lake-search-metrics-reference
sidebar_position: 28
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/lake-search-metrics-reference/source.md"
displayed_sidebar: default

---

# 湖检索指标参考

本文介绍湖检索型 Database 和集群的指标。你可以使用这些指标监控 Collection 活动、计算资源就绪情况、请求性能和资源活动。

## 湖检索型 Database 和 Collection 指标\{#lake-search-database-and-collection-metrics}

以下指标可在控制台中查看，适用于湖检索型 Database 中的托管 Collection 和外部 Collection。现有文档说明，在此版本中，这些 Database 指标不支持通过 Prometheus 导出。告警或其他集成的支持情况需另行确认。

### 性能\{#performance}

| 指标 | 说明 | 建议操作 |
| --- | --- | --- |
| QPS (Read) | 每秒读取请求数，包括搜索和查询请求。 | 监控读取流量，并与延迟进行比较。 |
| Search NQ per Second | 搜索请求每秒携带的查询向量数。 | 结合 QPS 跟踪搜索工作负载量。 |
| Latency (Read) (ms) | 从客户端发送读取请求到收到响应所经过的时间。包括平均延迟和 P99 延迟。 | 跟踪读取延迟，排查持续升高的情况。 |
| Request Failure Rate (Read) (%) | 每秒读取请求中失败请求的百分比。 | 监控读取请求失败情况。确认相应部署方式是否支持告警。 |

### 数据\{#data}

| 指标 | 说明 | 建议操作 |
| --- | --- | --- |
| Entity Count | 插入 Collection 的实体总数，包括单次插入和批量插入。 | 排查意外增长，并规划存储和索引。 |

## 湖检索型集群指标\{#lake-search-cluster-metrics}

这些指标描述单个湖检索型集群的计算资源启动、请求性能、请求结果和 CU 活动，与湖检索型 Database 的 Collection 级指标不同。有关如何查看请求和运行轮次的操作，请参阅[监控 On-Demand 集群](./monitor-lake-search-clusters)。

耗时分位数基于直方图估算。请结合对应样本数判断其代表的数据量。不要对不同分布的分位数进行加、减或求平均。缺失值表示测量结果不可用，并不一定为零。

### 就绪情况和请求性能\{#readiness-and-request-performance}

| 指标 | 说明 | 建议操作 |
| --- | --- | --- |
| Compute readiness count（计算资源就绪次数） | 观测到成功就绪的计算资源启动次数。即使多个请求等待同一次物理启动，该次启动也只贡献一个样本。 | 解读就绪耗时分位数前，先查看样本数。 |
| Compute readiness duration（计算资源就绪耗时，P50/P95，秒） | 从启动到计算资源就绪并加入资源组所经过的时间。 | 比较不同时间段内通常的计算启动耗时与较慢的启动耗时。 |
| Collection readiness count（Collection 就绪次数） | 启动期间观测到变为可查询状态的 Collection 数量。同一次启动可以贡献多个 Collection 样本。 | 查看 Collection 就绪耗时所包含的样本数。 |
| Collection readiness duration（Collection 就绪耗时，P50/P95，秒） | 从启动到观测到的某个 Collection 变为可查询状态所经过的时间。该耗时包含计算资源启动时间。 | 评估启动后数据变为可查询所需的时间。 |
| Request duration（请求耗时，P50/P95，秒） | 已完成的 Search、HybridSearch 和 Query 请求在 Coordinator 侧的总耗时，包括准备、等待和重试，不包括客户端网络和网关耗时。 | 比较不同时段的整体后端延迟。 |
| Execution duration（执行耗时，P50/P95，秒） | 已进入执行阶段且已完成的请求，其顶层执行尝试的累计耗时。包括调度和内部重试，不包括准备等待和外层重试之间的间隔。 | 将执行行为与计算资源及 Collection 准备过程分开排查。 |
| Execution sample count（执行样本数） | 已进入执行阶段且已完成的请求数。同一请求的多次顶层尝试合计为一个样本。 | 查看执行耗时分布所代表的数据量。 |
| Successful request duration by preparation state（按准备状态划分的成功请求耗时，P50/P95，秒） | 成功请求的总耗时，按是否观测到计算资源启动或 Collection 加载进行分组。 | 比较需要准备和不需要准备的请求。该指标是总耗时，不是等待耗时或缓存命中指标。 |
| Successful search duration by operation and topK（按操作和 topK 划分的成功搜索耗时，样本数、P50/P95） | 成功的 Search 和 HybridSearch 请求的请求耗时及执行耗时分布，按操作类型和互斥的 topK 区间分组。HybridSearch 使用最终排序的 limit。 | 比较相似的搜索工作负载，并查看每组的样本数。 |

### 请求结果和吞吐量\{#request-outcomes-and-throughput}

| 指标 | 说明 | 建议操作 |
| --- | --- | --- |
| Completed requests（已完成请求数） | 已完成的 Search、HybridSearch 和 Query 请求数，按成功、失败、超时和取消分组。不包括进行中的请求。 | 跟踪流量和请求结果的变化。 |
| Error rate（错误率，%） | 失败和超时的请求数除以所有已完成请求数。取消的请求计入分母。没有已完成请求时，该值不可用。 | 结合各请求结果的数量排查错误率上升的情况。 |
| QPS / QPM | 每秒或每分钟完成的请求数，包括所有已完成的结果类型。 | 将吞吐量与延迟及请求结果进行比较。 |

### 计算资源和生命周期\{#compute-resources-and-lifecycle}

| 指标 | 说明 | 建议操作 |
| --- | --- | --- |
| Configured CU（配置 CU） | 随时间变化的已配置 Query CU 容量。集群暂停时，配置值仍会保留。 | 将配置变化与工作负载及延迟进行比较。 |
| Active CU（活动 CU） | 根据活动和计费事件重建的活动 CU 历史。集群暂停时为零。该指标不是 CPU 利用率或已就绪 Pod 数量。 | 查看计算资源何时处于活动或暂停状态。 |
| Accepted starts（已接受的启动次数） | 从零个计算副本变为正数个计算副本的已接受转换次数。命令被接受并不代表计算资源已就绪。 | 查看启动频率。 |
| Compute readiness count（计算资源就绪次数） | 达到计算资源就绪状态的启动次数。 | 与启动历史进行比较，并考虑事件时间不同。 |
| Start timeout / cancellation（启动超时／取消） | 计算资源就绪前因超时或其他停止操作而终止的启动次数。 | 排查未达到就绪状态的启动。 |
| Accepted stop commands / completed stops（已接受的停止命令／已完成的停止） | 已接受的停止命令数和已确认的物理停止次数。命令可能重复执行。 | 查看资源停止行为；不要将命令数视为物理停止次数。 |
| Stop duration（停止耗时，P50/P95，秒） | 从接受停止命令到确认对应 Pod 已消失所经过的时间，包括观测延迟。 | 排查资源释放缓慢的情况。 |
| Start and stop command failures（启动和停止命令失败次数） | 失败、超时或取消的启动和停止命令调用次数。仅凭命令结果无法确定资源的最终状态。 | 结合观测到的生命周期结果排查控制操作。 |
