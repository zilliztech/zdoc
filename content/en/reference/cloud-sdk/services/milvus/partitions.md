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
description: "Operations on Milvus collection partitions, served under /v2/vectordb/partitions/*. | Cloud"
sidebar_position: 343
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# partitions

Operations on Milvus collection partitions, served under /v2/vectordb/partitions/*.

Use `MilvusPartitionsClient` to manage partitions in a Milvus collection.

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
