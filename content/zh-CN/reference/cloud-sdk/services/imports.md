---
title: "imports | Cloud"
slug: /cloud-sdk/services/imports
sidebar_label: "imports"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "全局控制平面上与导入相关的操作。 | Cloud"
sidebar_position: 116
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# imports

全局控制平面上与导入相关的操作。

`imports` 挂载点公开 `GeneratedImportsClient` 类（定义在 `zilliz_sdk.control._generated.global_plane.imports` 中），用于管理全局控制平面上的导入操作。

## 客户端\{#client}

```python
zilliz_sdk.control._generated.global_plane.imports.GeneratedImportsClient
```

- 客户端: `GeneratedImportsClient` — `client.imports`
- 全局控制面

## 方法\{#methods}
- [`create_import_job()`](./imports/create_import_job.md)
- [`get_import_job_progress()`](./imports/get_import_job_progress.md)
- [`iter_imports()`](./imports/iter_imports.md)
- [`list_imports()`](./imports/list_imports.md)
