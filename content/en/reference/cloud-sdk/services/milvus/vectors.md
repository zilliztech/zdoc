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
description: "Operations for Milvus entities and vectors, including search, query, get, insert, upsert, and delete. | Cloud"
sidebar_position: 375
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# vectors

Operations for Milvus entities and vectors, including search, query, get, insert, upsert, and delete.

This service exposes Milvus operations on entities and vectors, including search, query, get, insert, upsert, and delete. It is accessed through `MilvusVectorsClient`, which is defined in `zilliz_sdk.data.milvus_rest`.

## Client\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusVectorsClient
```

- Client: `MilvusVectorsClient` — `client.milvus.vectors`
- Data plane

## Methods\{#methods}
- [`delete()`](./vectors/delete.md)
- [`get()`](./vectors/get.md)
- [`hybrid_search()`](./vectors/hybrid_search.md)
- [`insert()`](./vectors/insert.md)
- [`query()`](./vectors/query.md)
- [`search()`](./vectors/search.md)
- [`upsert()`](./vectors/upsert.md)
