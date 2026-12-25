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
description: "search、query、get、insert、upsert、deleteを含む、Milvusのエンティティおよびベクトルに対する操作。 | Cloud"
sidebar_position: 375
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# vectors

search、query、get、insert、upsert、deleteを含む、Milvusのエンティティおよびベクトルに対する操作。

このサービスは、検索、クエリ、取得、挿入、アップサート、削除など、エンティティとベクターに対する Milvus 操作を公開します。`zilliz_sdk.data.milvus_rest` で定義されている `MilvusVectorsClient` を通じてアクセスします。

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
