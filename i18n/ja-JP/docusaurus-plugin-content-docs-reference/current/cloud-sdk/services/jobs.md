---
title: "jobs | Cloud"
slug: /cloud-sdk/services/jobs
sidebar_label: "jobs"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "グローバルコントロールプレーン上のジョブに対する操作。 | Cloud"
sidebar_position: 121
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# jobs

グローバルコントロールプレーン上のジョブに対する操作。

`jobs` サービスは、グローバルコントロールプレーンにおけるジョブのクライアント操作をグループ化します。そのクライアントクラスは `GeneratedJobsClient` です。

## Client\{#client}

```python
zilliz_sdk.control._generated.global_plane.jobs.GeneratedJobsClient
```

- Client: `GeneratedJobsClient` — `client.jobs`
- Global control plane

## Methods\{#methods}
- [`describe_job()`](./jobs/describe_job.md)
- [`list_jobs()`](./jobs/list_jobs.md)
