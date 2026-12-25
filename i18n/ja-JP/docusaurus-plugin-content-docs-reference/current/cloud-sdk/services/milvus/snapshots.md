---
title: "snapshots | Cloud"
slug: /cloud-sdk/services/milvus/snapshots
sidebar_label: "snapshots"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`/v2/vectordb/snapshots/*` および `/v2/vectordb/jobs/snapshot/*` パスにわたる Milvus コレクションスナップショット操作を管理します。 | Cloud"
sidebar_position: 358
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# snapshots

`/v2/vectordb/snapshots/*` および `/v2/vectordb/jobs/snapshot/*` パスにわたる Milvus コレクションスナップショット操作を管理します。

`MilvusSnapshotsClient` は、Milvus のコレクションスナップショット操作を提供し、`/v2/vectordb/snapshots/*` および `/v2/vectordb/jobs/snapshot/*` パスをカバーします。

クライアントは `zilliz_sdk.data.milvus_rest` で定義されており、コレクションスナップショットとスナップショットジョブを扱うために使用されるエンドポイントをグループ化しています。

## Client\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusSnapshotsClient
```

- Client: `MilvusSnapshotsClient` — `client.milvus.snapshots`
- Data plane

## Methods\{#methods}
- [`create()`](./snapshots/create.md)
- [`describe()`](./snapshots/describe.md)
- [`drop()`](./snapshots/drop.md)
- [`get_restore_job()`](./snapshots/get_restore_job.md)
- [`list()`](./snapshots/list.md)
- [`list_restore_jobs()`](./snapshots/list_restore_jobs.md)
- [`restore()`](./snapshots/restore.md)
- [`restore_external()`](./snapshots/restore_external.md)
