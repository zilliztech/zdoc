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
description: "全局控制平面上的任务操作。 | Cloud"
sidebar_position: 121
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# jobs

全局控制平面上的任务操作。

`jobs` 服务对全局控制平面上的作业客户端操作进行分组。其客户端类为 `GeneratedJobsClient`。

## 客户端\{#client}

```python
zilliz_sdk.control._generated.global_plane.jobs.GeneratedJobsClient
```

- 客户端: `GeneratedJobsClient` — `client.jobs`
- 全局控制面

## 方法\{#methods}
- [`describe_job()`](./jobs/describe_job.md)
- [`list_jobs()`](./jobs/list_jobs.md)
