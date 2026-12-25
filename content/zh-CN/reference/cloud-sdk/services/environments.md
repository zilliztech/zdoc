---
title: "environments | Cloud"
slug: /cloud-sdk/services/environments
sidebar_label: "environments"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "公开计算规格和 Ray 运行时信息的区域元数据。 | Cloud"
sidebar_position: 171
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# environments

公开计算规格和 Ray 运行时信息的区域元数据。

`EnvironmentsClient` 类提供区域元数据，包括计算规格和 Ray 运行时信息。它定义在 `zilliz_sdk.control.environments` 模块中。

## 客户端\{#client}

```python
zilliz_sdk.control.environments.EnvironmentsClient
```

- 客户端: `EnvironmentsClient` — `client.environments`
- 区域控制面

## 方法\{#methods}
- [`get_ray_runtime_info()`](./environments/get_ray_runtime_info.md)
- [`list_compute_specs()`](./environments/list_compute_specs.md)
