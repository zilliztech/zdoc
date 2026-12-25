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
description: "Milvus コレクションのパーティションに対する操作です。/v2/vectordb/partitions/* の下で提供されます。 | Cloud"
sidebar_position: 343
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# partitions

Milvus コレクションのパーティションに対する操作です。/v2/vectordb/partitions/* の下で提供されます。

`MilvusPartitionsClient` を使用して、Milvus コレクションのパーティションを管理します。

## Client\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusPartitionsClient
```

- Client: `MilvusPartitionsClient` — `client.milvus.partitions`
- Data plane

## Methods\{#methods}
- [`create()`](./partitions/create.md)
- [`drop()`](./partitions/drop.md)
- [`get_stats()`](./partitions/get_stats.md)
- [`has()`](./partitions/has.md)
- [`list()`](./partitions/list.md)
- [`load()`](./partitions/load.md)
- [`release()`](./partitions/release.md)
