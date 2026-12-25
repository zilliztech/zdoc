---
title: "indexes | Cloud"
slug: /cloud-sdk/services/milvus/indexes
sidebar_label: "indexes"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过 `/v2/vectordb/indexes/*` REST 操作管理 Milvus 索引。 | Cloud"
sidebar_position: 338
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# indexes

通过 `/v2/vectordb/indexes/*` REST 操作管理 Milvus 索引。

`MilvusIndexesClient` 提供用于管理 Milvus 索引的客户端操作。其路由分组在 `/v2/vectordb/indexes/*` 下，客户端定义在 `zilliz_sdk.data.milvus_rest` 模块中。

## 客户端\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusIndexesClient
```

- 客户端: `MilvusIndexesClient` — `client.milvus.indexes`
- 数据面

## 方法\{#methods}
- [`create()`](./indexes/create.md)
- [`describe()`](./indexes/describe.md)
- [`drop()`](./indexes/drop.md)
- [`list()`](./indexes/list.md)
