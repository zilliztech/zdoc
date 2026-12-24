---
title: "databases | Cloud"
slug: /cloud-sdk/services/milvus/databases
sidebar_label: "databases"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Service covering logical database operations in Milvus under `/v2/vectordb/databases/*`. | Cloud"
sidebar_position: 329
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# databases

Service covering logical database operations in Milvus under `/v2/vectordb/databases/*`.

Use `MilvusDatabasesClient` to work with logical databases in Milvus. Routes are grouped under `/v2/vectordb/databases/*`.

The client implementation is provided by `zilliz_sdk.data.milvus_rest`.

## Client\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusDatabasesClient
```

- Client: `MilvusDatabasesClient` — `client.milvus.databases`
- Data plane

## Methods\{#methods}
- [`create()`](./databases/create.md)
- [`describe()`](./databases/describe.md)
- [`drop()`](./databases/drop.md)
- [`list()`](./databases/list.md)
