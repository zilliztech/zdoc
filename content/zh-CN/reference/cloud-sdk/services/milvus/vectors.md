---
title: "vectors | Cloud"
slug: /cloud-sdk/services/milvus/vectors
sidebar_label: "vectors"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Milvus 实体与向量的操作，包括 search、query、get、insert、upsert 和 delete。 | Cloud"
sidebar_position: 375
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# vectors

Milvus 实体与向量的操作，包括 search、query、get、insert、upsert 和 delete。

此服务公开对实体和向量的 Milvus 操作，包括 search、query、get、insert、upsert 和 delete。可通过 `MilvusVectorsClient` 访问，该类定义在 `zilliz_sdk.data.milvus_rest` 中。

## 客户端\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusVectorsClient
```

- 客户端: `MilvusVectorsClient` — `client.milvus.vectors`
- 数据面

## 方法\{#methods}
- [`delete()`](./vectors/delete.md)
- [`get()`](./vectors/get.md)
- [`hybrid_search()`](./vectors/hybrid_search.md)
- [`insert()`](./vectors/insert.md)
- [`query()`](./vectors/query.md)
- [`search()`](./vectors/search.md)
- [`upsert()`](./vectors/upsert.md)
