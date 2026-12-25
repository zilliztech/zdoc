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
description: "`/v2/vectordb/databases/*` 配下で Milvus の論理データベース操作を扱うサービスです。 | Cloud"
sidebar_position: 329
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# databases

`/v2/vectordb/databases/*` 配下で Milvus の論理データベース操作を扱うサービスです。

`MilvusDatabasesClient` を使用して、Milvus の論理データベースを操作します。ルートは `/v2/vectordb/databases/*` の下にグループ化されています。

クライアントの実装は `zilliz_sdk.data.milvus_rest` によって提供されます。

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
