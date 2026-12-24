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
description: "Operations for managing Milvus collections under /v2/vectordb/collections/*. | Cloud"
sidebar_position: 316
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# collections

Operations for managing Milvus collections under /v2/vectordb/collections/*.

Provides operations for managing Milvus collections, exposed under the /v2/vectordb/collections/* path.

The `MilvusCollectionsClient` in `zilliz_sdk.data.milvus_rest` provides access to these operations.

## Client\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusCollectionsClient
```

- Client: `MilvusCollectionsClient` — `client.milvus.collections`
- Data plane

## Methods\{#methods}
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
