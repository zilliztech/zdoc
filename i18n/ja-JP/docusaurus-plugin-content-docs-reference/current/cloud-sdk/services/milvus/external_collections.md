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
description: "`/v2/vectordb/jobs/external_collection/*` 配下の Milvus 外部コレクション向けジョブ操作です。 | Cloud"
sidebar_position: 334
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# external_collections

`/v2/vectordb/jobs/external_collection/*` 配下の Milvus 外部コレクション向けジョブ操作です。

`MilvusExternalCollectionsClient` を使用して、Milvus の外部コレクションのジョブを管理します。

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
