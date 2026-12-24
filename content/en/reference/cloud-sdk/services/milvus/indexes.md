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
description: "Manage Milvus indexes through the `/v2/vectordb/indexes/*` REST operations. | Cloud"
sidebar_position: 338
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# indexes

Manage Milvus indexes through the `/v2/vectordb/indexes/*` REST operations.

The `MilvusIndexesClient` provides client operations for managing Milvus indexes. Its routes are grouped under `/v2/vectordb/indexes/*`, and the client is defined in the `zilliz_sdk.data.milvus_rest` module.

## Client\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusIndexesClient
```

- Client: `MilvusIndexesClient` — `client.milvus.indexes`
- Data plane

## Methods\{#methods}
- [`create()`](./indexes/create.md)
- [`describe()`](./indexes/describe.md)
- [`drop()`](./indexes/drop.md)
- [`list()`](./indexes/list.md)
