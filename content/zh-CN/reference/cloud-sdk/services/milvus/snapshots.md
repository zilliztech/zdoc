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
description: "Milvus 集合快照操作（/v2/vectordb/snapshots/* 和 /v2/vectordb/jobs/snapshot/*）。 | Cloud"
sidebar_position: 358
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# snapshots

Milvus 集合快照操作（/v2/vectordb/snapshots/* 和 /v2/vectordb/jobs/snapshot/*）。

## 客户端\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusSnapshotsClient
```

- 客户端: `MilvusSnapshotsClient` — `client.milvus.snapshots`
- 数据面

## 方法\{#methods}
- [`create()`](./snapshots/create.md)
- [`describe()`](./snapshots/describe.md)
- [`drop()`](./snapshots/drop.md)
- [`get_restore_job()`](./snapshots/get_restore_job.md)
- [`list()`](./snapshots/list.md)
- [`list_restore_jobs()`](./snapshots/list_restore_jobs.md)
- [`restore()`](./snapshots/restore.md)
- [`restore_external()`](./snapshots/restore_external.md)
