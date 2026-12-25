---
title: "collections | Cloud"
slug: /cloud-sdk/services/milvus/collections
sidebar_label: "collections"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理 /v2/vectordb/collections/* 下 Milvus 集合的操作。 | Cloud"
sidebar_position: 316
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# collections

用于管理 /v2/vectordb/collections/* 下 Milvus 集合的操作。

提供管理 Milvus collection 的操作，暴露在 /v2/vectordb/collections/* 路径下。

`zilliz_sdk.data.milvus_rest` 中的 `MilvusCollectionsClient` 提供对这些操作的访问。

## 客户端\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusCollectionsClient
```

- 客户端: `MilvusCollectionsClient` — `client.milvus.collections`
- 数据面

## 方法\{#methods}
- [`compact()`](./collections/compact.md)
- [`create()`](./collections/create.md)
- [`describe()`](./collections/describe.md)
- [`drop()`](./collections/drop.md)
- [`flush()`](./collections/flush.md)
- [`get_load_state()`](./collections/get_load_state.md)
- [`get_stats()`](./collections/get_stats.md)
- [`has()`](./collections/has.md)
- [`list()`](./collections/list.md)
- [`load()`](./collections/load.md)
- [`release()`](./collections/release.md)
- [`rename()`](./collections/rename.md)
