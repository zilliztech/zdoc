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
description: "Milvus data-plane entrypoint supporting REST operations and native pymilvus connections. | Cloud"
sidebar_position: 305
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# milvus

Milvus data-plane entrypoint supporting REST operations and native pymilvus connections.

This service is the entrypoint for working with Milvus data-plane operations over REST and establishing native pymilvus connections.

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
