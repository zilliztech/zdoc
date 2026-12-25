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
description: "`/v2/vectordb/indexes/*` REST 操作を通じて Milvus のインデックスを管理します。 | Cloud"
sidebar_position: 338
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# indexes

`/v2/vectordb/indexes/*` REST 操作を通じて Milvus のインデックスを管理します。

`MilvusIndexesClient` は、Milvus インデックスを管理するためのクライアント操作を提供します。そのルートは `/v2/vectordb/indexes/*` の下にグループ化され、クライアントは `zilliz_sdk.data.milvus_rest` モジュールで定義されています。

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
