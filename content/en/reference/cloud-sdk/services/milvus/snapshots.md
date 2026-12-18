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
description: "Milvus collection snapshot operations (/v2/vectordb/snapshots/* and /v2/vectordb/jobs/snapshot/*). | Cloud"
sidebar_position: 358
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# snapshots

Milvus collection snapshot operations (/v2/vectordb/snapshots/* and /v2/vectordb/jobs/snapshot/*).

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
