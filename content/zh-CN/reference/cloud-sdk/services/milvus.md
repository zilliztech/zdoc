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
description: "Milvus 数据平面入口，支持 REST 操作和原生 pymilvus 连接。 | Cloud"
sidebar_position: 305
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# milvus

Milvus 数据平面入口，支持 REST 操作和原生 pymilvus 连接。

此服务是通过 REST 处理 Milvus 数据平面操作并建立原生 pymilvus 连接的入口。

## 客户端\{#client}

```python
zilliz_sdk.data.milvus.MilvusDataClient
```

- 客户端: `MilvusDataClient` — `client.milvus`
- 数据面

## 方法\{#methods}
- [`connect()`](./milvus/connect.md)
- [`rest()`](./milvus/rest.md)
- [`restore_external_snapshot()`](./milvus/restore_external_snapshot.md)
- [`restore_snapshot()`](./milvus/restore_snapshot.md)

## 子客户端\{#sub-clients}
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
