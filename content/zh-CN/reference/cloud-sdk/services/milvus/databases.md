---
title: "databases | Cloud"
slug: /cloud-sdk/services/milvus/databases
sidebar_label: "databases"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于处理 `/v2/vectordb/databases/*` 下 Milvus 逻辑数据库操作的服务。 | Cloud"
sidebar_position: 329
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# databases

用于处理 `/v2/vectordb/databases/*` 下 Milvus 逻辑数据库操作的服务。

使用 `MilvusDatabasesClient` 处理 Milvus 中的逻辑数据库。路由分组在 `/v2/vectordb/databases/*` 下。

客户端实现由 `zilliz_sdk.data.milvus_rest` 提供。

## 客户端\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusDatabasesClient
```

- 客户端: `MilvusDatabasesClient` — `client.milvus.databases`
- 数据面

## 方法\{#methods}
- [`create()`](./databases/create.md)
- [`describe()`](./databases/describe.md)
- [`drop()`](./databases/drop.md)
- [`list()`](./databases/list.md)
