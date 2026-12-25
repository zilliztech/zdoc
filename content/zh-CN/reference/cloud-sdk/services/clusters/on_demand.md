---
title: "on_demand | Cloud"
slug: /cloud-sdk/services/clusters/on_demand
sidebar_label: "on_demand"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "全局控制平面中针对 `on_demand_compute` 的控制平面操作。 | Cloud"
sidebar_position: 91
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# on_demand

全局控制平面中针对 `on_demand_compute` 的控制平面操作。

此服务公开全局平面中 `on_demand_compute` 的控制平面操作。这些操作可通过 `GeneratedOnDemandComputeClient` 使用，该类定义在 `zilliz_sdk.control._generated.global_plane.on_demand_compute` 模块中。

## 客户端\{#client}

```python
zilliz_sdk.control._generated.global_plane.on_demand_compute.GeneratedOnDemandComputeClient
```

- 客户端: `GeneratedOnDemandComputeClient` — `client.clusters.on_demand`
- 全局控制面

## 方法\{#methods}
- [`describe()`](./on_demand/describe.md)
- [`enable()`](./on_demand/enable.md)
