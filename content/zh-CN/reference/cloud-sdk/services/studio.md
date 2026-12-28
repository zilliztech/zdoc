---
title: "studio | Cloud"
slug: /cloud-sdk/services/studio
sidebar_label: "studio"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "检查 Studio 访问权限，并明确申请组织范围的 Spark 和 Ray 访问权限。 | Cloud"
sidebar_position: 506
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# studio

检查 Studio 访问权限，并明确申请组织范围的 Spark 和 Ray 访问权限。

StudioClient 检查 Zilliz Studio 访问权限，并提交组织范围的 Spark 和 Ray 访问请求。

## 客户端\{#client}

```python
zilliz_sdk.control.studio.StudioClient
```

- 客户端: `StudioClient` — `client.studio`
- 全局控制面

## 方法\{#methods}
- [`access()`](./studio/access.md)
- [`request_access()`](./studio/request_access.md)
