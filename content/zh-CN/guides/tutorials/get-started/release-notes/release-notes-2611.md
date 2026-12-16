---
title: "版本说明书（2026/11） | Cloud"
slug: /release-notes-2611
sidebar_label: "2026/11"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "(placeholder) | Cloud"
type: origin
token: zh-release-notes-2611
sidebar_position: 30
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/release-notes-2611/source.md"
displayed_sidebar: releasesSidebar

---

import Grid from '@site/src/components/Grid';

# 版本说明书（2026/11）

<Grid columnSize="2" widthRatios="25,75">

    <div>

        **2026 年 11 月 30 日**

    </div>

    <div>

        ## 湖检索型正式开放\{#lake-search-ga}

        湖检索型现已在 Zilliz Cloud 支持区域正式开放，适用于企业版及以上套餐的项目。湖检索型最初作为 Vector Lakebase 的一部分用于公测。你可以使用按需计算资源直接在对象存储中搜索数据。

        - **External Collection**。可直接对 Parquet、Lance 与 Iceberg 数据集构建索引并执行搜索。刷新 External Collection 即可同步源数据的变更。更多内容，可以参考 [创建 External Collection](./create-external-collection)。

        - <strong>湖检索型集群。</strong>通过向量搜索和查询来探索数据集。集群会在收到请求时自动启动，并在可配置的空闲时段后自动缩容至零。详情请参阅[创建湖检索型集群](./create-lake-search-cluster)。

        开始使用湖检索，请参阅[快速开始：湖检索（Managed Collection）](./quick-start-to-lake-search)和[快速开始：湖检索（External Collection）](./quick-start-to-external-data-lake-search)。

        关于开放云地域，可以参考自 [云服务提供商和地域](./cloud-providers-and-regions)。

    </div>

</Grid>
