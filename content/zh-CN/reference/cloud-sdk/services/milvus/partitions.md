---
title: "partitions | Cloud"
slug: /cloud-sdk/services/milvus/partitions
sidebar_label: "partitions"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "针对 Milvus 集合分区的操作，通过 /v2/vectordb/partitions/* 提供。 | Cloud"
sidebar_position: 343
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# partitions

针对 Milvus 集合分区的操作，通过 /v2/vectordb/partitions/* 提供。

使用 `MilvusPartitionsClient` 管理 Milvus collection 中的分区。

## 客户端\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusPartitionsClient
```

- 客户端: `MilvusPartitionsClient` — `client.milvus.partitions`
- 数据面

## 方法\{#methods}
- [`create()`](./partitions/create.md)
- [`drop()`](./partitions/drop.md)
- [`get_stats()`](./partitions/get_stats.md)
- [`has()`](./partitions/has.md)
- [`list()`](./partitions/list.md)
- [`load()`](./partitions/load.md)
- [`release()`](./partitions/release.md)
