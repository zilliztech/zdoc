---
title: "metrics | Cloud"
slug: /cloud-sdk/services/metrics
sidebar_label: "metrics"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "指标相关的全局控制平面操作，通过 `GeneratedMetricsClient` 暴露。 | Cloud"
sidebar_position: 124
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# metrics

指标相关的全局控制平面操作，通过 `GeneratedMetricsClient` 暴露。

`GeneratedMetricsClient` 是全局控制平面中指标服务的客户端入口点。其生成的实现位于 `zilliz_sdk.control._generated.global_plane.metrics` 模块中。

## 客户端\{#client}

```python
zilliz_sdk.control._generated.global_plane.metrics.GeneratedMetricsClient
```

- 客户端: `GeneratedMetricsClient` — `client.metrics`
- 全局控制面

## 方法\{#methods}
- [`query_metric()`](./metrics/query_metric.md)
