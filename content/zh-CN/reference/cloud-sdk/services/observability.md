---
title: "observability | Cloud"
slug: /cloud-sdk/services/observability
sidebar_label: "observability"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "为可观测性生成的区域控制平面操作，通过 `GeneratedObservabilityClient` 暴露。 | Cloud"
sidebar_position: 267
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# observability

为可观测性生成的区域控制平面操作，通过 `GeneratedObservabilityClient` 暴露。

此服务汇总了可用于可观测性的区域控制面操作。使用 `zilliz_sdk.control._generated.region_plane.observability` 模块中的 `GeneratedObservabilityClient` 即可访问这些操作。

## 客户端\{#client}

```python
zilliz_sdk.control._generated.region_plane.observability.GeneratedObservabilityClient
```

- 客户端: `GeneratedObservabilityClient` — `client.observability`
- 区域控制面

## 方法\{#methods}
- [`export_observability_metrics()`](./observability/export_observability_metrics.md)
- [`get_observability_usage()`](./observability/get_observability_usage.md)
