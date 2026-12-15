---
title: "了解湖检索型用量 | Cloud"
slug: /understand-lake-search-usage
sidebar_label: "Understand Lake-Search Usage"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "湖检索型用量明细可帮助你了解账单中包含的查询和索引计算用量。你可以将已有账单的用量明细下载为 CSV 文件，并结合账单查看。 | Cloud"
type: origin
token: zh-understand-lake-search-usage
sidebar_position: 29
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/understand-lake-search-usage/source.md"
displayed_sidebar: default

---

import Procedures from '@site/src/components/Procedures';

# 了解湖检索型用量

湖检索型用量明细可帮助你了解账单中包含的查询和索引计算用量。你可以将已有账单的用量明细下载为 CSV 文件，并结合账单查看。

## 湖检索型用量\{#lake-search-compute-usage}

湖检索型包含两类用量：

- **Query CU 用量**衡量湖检索型集群处于活动状态时消耗的计算资源。

- **Indexing CU 用量**衡量托管 Collection 和外部 Collection 的索引构建工作负载消耗的计算资源。

用量明细以 CU-minutes 为单位。费用取决于用量和适用的单价。有关费用计算和计费规则，请参阅 [湖检索型费用](/docs/on-demand-compute-cost)。

## 下载用量明细\{#download-usage-details}

<Procedures>

1. 在 Zilliz Cloud 控制台中，打开要查看用量的账单。

1. 在 Compute 费用部分，点击**下载用量明细**。

    ![GfCLb6UcNoTJ6ixd2YHcUAZdn5f](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/gfclb6ucnotj6ixd2yhcuazdn5f.png "GfCLb6UcNoTJ6ixd2YHcUAZdn5f")

1. 选择 **Query CU** 或 **Indexing CU**，然后下载 CSV 文件。

    ![BPLob6ZTtoRPhZxsz7qchwUgnig](https://zdoc-images.oss-cn-hangzhou.aliyuncs.com/bplob6zttorphzxsz7qchwugnig.png "BPLob6ZTtoRPhZxsz7qchwUgnig")

</Procedures>

文件包含所选账单中对应类型的用量。如果该类型没有用量，CSV 文件仅包含列标题。

## 了解 Query CU 用量\{#understand-query-cu-usage}

Query CU CSV 文件中的每一行对应一个计费区间。

| 字段 | 说明 |
| --- | --- |
| Invoice ID 和 invoice line item ID | 标识账单及其关联的账单项。 |
| Period Start 和 Period End | 账单周期的起止时间，使用 UTC。起始时间包含在周期内，结束时间不包含在周期内。 |
| Region ID、Project ID 和 Instance ID | 标识用量所属的区域、项目和湖检索型集群。 |
| Session ID | 标识计费区间。 |
| Start Time 和 End Time | 计费区间的起止时间，使用 UTC，精确到秒。 |
| CU | 计费区间使用的 Query CU 容量。 |
| Billable Minutes | 该区间的计费分钟数。 |
| CU-minutes | 该区间的 Query CU 用量，根据 CU 和计费分钟数计算。 |
| Calculation | 用量计算方式的说明。 |

每个计费区间均向上取整到整分钟。由于导出的起止时间精确到秒，根据这些时间戳计算的时长可能无法还原原始计费分钟数。核对计费用量时，请以导出文件中的 **Billable Minutes** 和 **CU-minutes** 为准。

计费 Session ID 标识一个计费区间，与集群监控视图中的 Run ID 不同；不要假定二者一一对应。Run 将与一次计算资源启动关联的请求归为一组，而 CSV 报告的是计费用量。有关 Run 的详情，请参阅[监控 On-Demand 集群](./monitor-lake-search-clusters)。

## 了解 Indexing CU 用量\{#understand-indexing-cu-usage}

Indexing CU CSV 文件中的每一行对应一个账单项内的一个 Collection。

| 字段 | 说明 |
| --- | --- |
| Invoice ID 和 invoice line item ID | 标识账单及其关联的账单项。 |
| Period Start 和 Period End | 账单周期的起止时间，使用 UTC。起始时间包含在周期内，结束时间不包含在周期内。 |
| Region ID、Project ID 和 Instance ID | 标识用量所属的区域、项目和计算实例。 |
| Database ID 和 Database Name | 标识 Collection 所属的数据库。 |
| Collection ID 和 Collection Name | 标识该行汇总计费用量所对应的 Collection。 |
| CU-minutes | 该 Collection 的索引计费用量汇总。 |
| Calculation | 用量计算方式的说明。 |

这些行汇总的是 Collection 的计费用量，并不代表单个索引构建任务。实际收费金额以账单为准。

## 排查下载问题\{#troubleshoot-downloads}

| 问题 | 处理方法 |
| --- | --- |
| 用量明细不完整或与账单不符。 | 在账单更新后重试，或联系支持团队。系统不会提供部分明细文件。 |
| 用量明细超过下载限制。 | 联系支持团队获取完整导出文件。 |
| 正在进行的导出请求过多。 | 稍后重试。 |
| 因网络、权限或会话问题导致下载失败。 | 检查网络连接和访问权限，然后重试。 |
