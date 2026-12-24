---
title: "external_collections | Cloud"
slug: /cloud-sdk/services/milvus/external_collections
sidebar_label: "external_collections"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Job operations for Milvus external collections under `/v2/vectordb/jobs/external_collection/*`. | Cloud"
sidebar_position: 334
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# external_collections

Job operations for Milvus external collections under `/v2/vectordb/jobs/external_collection/*`.

Use `MilvusExternalCollectionsClient` to manage jobs for external collections in Milvus.

## Client\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusExternalCollectionsClient
```

- Client: `MilvusExternalCollectionsClient` — `client.milvus.external_collections`
- Data plane

## Methods\{#methods}
- [`describe()`](./external_collections/describe.md)
- [`list()`](./external_collections/list.md)
- [`refresh()`](./external_collections/refresh.md)
