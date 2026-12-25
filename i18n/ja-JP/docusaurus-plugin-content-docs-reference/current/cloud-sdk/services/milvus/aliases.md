---
title: "aliases | Cloud"
slug: /cloud-sdk/services/milvus/aliases
sidebar_label: "aliases"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Milvus のコレクションエイリアス操作。/v2/vectordb/aliases/* エンドポイントを対象とします。 | Cloud"
sidebar_position: 310
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# aliases

Milvus のコレクションエイリアス操作。/v2/vectordb/aliases/* エンドポイントを対象とします。

このサービスは、`/v2/vectordb/aliases/*` エンドポイントを通じて Milvus のコレクションエイリアスを管理します。これは `zilliz_sdk.data.milvus_rest` モジュールに実装されています。

## Client\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusAliasesClient
```

- Client: `MilvusAliasesClient` — `client.milvus.aliases`
- Data plane

## Methods\{#methods}
- [`alter()`](./aliases/alter.md)
- [`create()`](./aliases/create.md)
- [`describe()`](./aliases/describe.md)
- [`drop()`](./aliases/drop.md)
- [`list()`](./aliases/list.md)
