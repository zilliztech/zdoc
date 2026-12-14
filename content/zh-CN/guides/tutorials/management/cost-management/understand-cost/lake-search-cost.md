---
title: "湖检索型费用 | Cloud"
slug: /lake-search-cost
sidebar_label: "湖检索型费用"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "湖检索型在 Zilliz Cloud 中采用基于用量的计费模式。系统会根据您的工作负载所消耗的查询计算资源和索引构建计算资源进行计费。 | Cloud"
type: origin
token: zh-lake-search-cost
sidebar_position: 135
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/lake-search-cost/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';

# 湖检索型费用

湖检索型在 Zilliz Cloud 中采用基于用量的计费模式。系统会根据您的工作负载所消耗的查询计算资源和索引构建计算资源进行计费。

湖检索型的总费用由以下部分组成：

- Query CU 费用

- Indexing CU 费用

## Query CU 费用\{#query-cu-cost}

Query CU 费用用于衡量湖检索型所消耗的计算资源。

### 计算公式\{#cost-calculation}

```plaintext
Query CU 费用 = Query CU 单价 × Query CU 数量 × 运行时长
```

- **Query CU 单价**: ：由您的云地域和项目版本决定。详见 [Zilliz Cloud 列表价](https://zilliz.com.cn/pricing/pricing-guide)。

- **Query CU 数量**: 为湖检索型配置的 Query CU 数量。

- **运行时长**: 湖检索型的计算资源处于使用状态时的计费时长。

    - 当湖检索型处于**运行中**状态时，开始计费。

    - 当湖检索型自动挂起，并进入**挂起中**或**已挂起**状态时，停止计费。

    - 最小计费单位为 **1 分钟**。不足 1 分钟按 1 分钟计费。

## Indexing CU 费用\{#indexing-cu-cost}

Indexing CU 费用用于衡量在湖检索型中为 [Managed Collection](./manage-collections-sdks) 和 [External Collection](./create-external-collection) 构建索引时所消耗的计算资源。

### Indexing CU 费用来源\{#sources-of-indexing-cu-cost}

在以下场景中，您会产生 Indexing CU 费用：

- 为 Managed Collection 和 External Collection 执行初始 `CreateIndex` 构建

- 由 `Refresh` 触发的增量索引构建

### 计算公式\{#cost-calculation-1}

```plaintext
Indexing CU 费用 = Indexing CU 单价 × Indexing CU 数量 x 时长
```

- **Indexing CU 单价**: 由您的云地域和项目版本决定。详见 [Zilliz Cloud 列表价](https://zilliz.com.cn/pricing/pricing-guide)。

- **Indexing CU 数量**: 系统会自动分配最合适的 Indexing CU 数量。您无法自行指定使用的Indexing CU 数量。

- **时长**: 完成索引构建任务所需的时间。仅任务实际执行时间计费；排队等待时间和失败任务均不计费。最小计费单位为 1 分钟。不足 1 分钟按 1 分钟计费。

<Admonition type="info" title="说明">

在[用量](./analyze-cost)和[账单](./view-invoice)页面中，Indexing CU cost 按 Database 汇总显示，而不是按单个任务显示。

</Admonition>

## 计算示例\{#example}

假设您的湖检索型用量如下：

- 地域：阿里云华北2（北京）

- 项目版本：企业版

- Query CU 数量：8 CU

- 湖检索型运行时间：30 分钟

- 索引用量：120 CU-分钟

按照上述信息，查询官网[列表价](https://zilliz.com.cn/pricing/pricing-guide?provider=ali&region=ali-cn-beijing)页面，获取单价如下：

- Query CU 单价 = ¥1.88 / CU / 小时

- Indexing CU 单价 = ¥1.88 / CU / 小时

则：

`Query CU 费用 = 8 × (30 ÷ 60) × ¥1.88 = ¥7.52`

`Indexing CU 费用 = (120 ÷ 60) × ¥1.88 = ¥3.76`

`湖检索型总费用 = ¥7.52 + ¥3.76 = ¥11.28`
