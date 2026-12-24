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
description: "Manage Milvus collection snapshot operations across the `/v2/vectordb/snapshots/*` and `/v2/vectordb/jobs/snapshot/*` paths. | Cloud"
sidebar_position: 358
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# snapshots

Manage Milvus collection snapshot operations across the `/v2/vectordb/snapshots/*` and `/v2/vectordb/jobs/snapshot/*` paths.

`MilvusSnapshotsClient` provides collection snapshot operations for Milvus, covering the `/v2/vectordb/snapshots/*` and `/v2/vectordb/jobs/snapshot/*` paths.

The client is defined in `zilliz_sdk.data.milvus_rest` and groups the endpoints used to work with collection snapshots and snapshot jobs.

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
