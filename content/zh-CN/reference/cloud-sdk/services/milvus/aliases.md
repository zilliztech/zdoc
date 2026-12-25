---
title: "aliases | Cloud"
slug: /cloud-sdk/services/milvus/aliases
sidebar_label: "aliases"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Milvus 的集合别名操作，涵盖 /v2/vectordb/aliases/* 端点。 | Cloud"
sidebar_position: 310
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# aliases

Milvus 的集合别名操作，涵盖 /v2/vectordb/aliases/* 端点。

此服务通过 `/v2/vectordb/aliases/*` 端点管理 Milvus 中的 collection 别名。它实现在 `zilliz_sdk.data.milvus_rest` 模块中。

## 客户端\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusAliasesClient
```

- 客户端: `MilvusAliasesClient` — `client.milvus.aliases`
- 数据面

## 方法\{#methods}
- [`alter()`](./aliases/alter.md)
- [`create()`](./aliases/create.md)
- [`describe()`](./aliases/describe.md)
- [`drop()`](./aliases/drop.md)
- [`list()`](./aliases/list.md)
