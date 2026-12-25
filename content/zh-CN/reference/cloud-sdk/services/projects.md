---
title: "projects | Cloud"
slug: /cloud-sdk/services/projects
sidebar_label: "projects"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过 `GeneratedProjectsClient` 执行项目的全局控制平面操作。 | Cloud"
sidebar_position: 134
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# projects

通过 `GeneratedProjectsClient` 执行项目的全局控制平面操作。

此服务通过位于 `zilliz_sdk.control._generated.global_plane.projects` 模块中的 `GeneratedProjectsClient` 提供为项目生成的全局控制面操作。

## 客户端\{#client}

```python
zilliz_sdk.control._generated.global_plane.projects.GeneratedProjectsClient
```

- 客户端: `GeneratedProjectsClient` — `client.projects`
- 全局控制面

## 方法\{#methods}
- [`add_project_regions()`](./projects/add_project_regions.md)
- [`create_project()`](./projects/create_project.md)
- [`delete_project()`](./projects/delete_project.md)
- [`get_project()`](./projects/get_project.md)
- [`list_projects()`](./projects/list_projects.md)
- [`modify_project()`](./projects/modify_project.md)
- [`remove_project_region()`](./projects/remove_project_region.md)
- [`update_project_plan()`](./projects/update_project_plan.md)
