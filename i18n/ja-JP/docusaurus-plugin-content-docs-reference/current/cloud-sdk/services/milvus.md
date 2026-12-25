---
title: "milvus | Cloud"
slug: /cloud-sdk/services/milvus
sidebar_label: "milvus"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "REST 操作とネイティブの pymilvus 接続をサポートする Milvus データプレーンのエントリポイント。 | Cloud"
sidebar_position: 305
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# milvus

REST 操作とネイティブの pymilvus 接続をサポートする Milvus データプレーンのエントリポイント。

このサービスは、REST 経由で Milvus データプレーン操作を扱い、ネイティブの pymilvus 接続を確立するためのエントリポイントです。

## Client\{#client}

```python
zilliz_sdk.data.milvus.MilvusDataClient
```

- Client: `MilvusDataClient` — `client.milvus`
- Data plane

## Methods\{#methods}
- [`connect()`](./milvus/connect.md)
- [`rest()`](./milvus/rest.md)
- [`restore_external_snapshot()`](./milvus/restore_external_snapshot.md)
- [`restore_snapshot()`](./milvus/restore_snapshot.md)

## Sub-clients\{#sub-clients}
- [`aliases`](./milvus/aliases.md)
- [`collections`](./milvus/collections.md)
- [`databases`](./milvus/databases.md)
- [`external_collections`](./milvus/external_collections.md)
- [`indexes`](./milvus/indexes.md)
- [`partitions`](./milvus/partitions.md)
- [`roles`](./milvus/roles.md)
- [`snapshots`](./milvus/snapshots.md)
- [`users`](./milvus/users.md)
- [`vectors`](./milvus/vectors.md)
