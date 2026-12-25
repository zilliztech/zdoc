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
description: "`on_demand_compute` のグローバルプレーンにおけるコントロールプレーン操作です。 | Cloud"
sidebar_position: 91
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# on_demand

`on_demand_compute` のグローバルプレーンにおけるコントロールプレーン操作です。

このサービスは、グローバルプレーンにおける `on_demand_compute` のコントロールプレーン操作を公開します。操作は `GeneratedOnDemandComputeClient` を介して利用でき、これは `zilliz_sdk.control._generated.global_plane.on_demand_compute` モジュールで定義されています。

## Client\{#client}

```python
zilliz_sdk.control._generated.global_plane.on_demand_compute.GeneratedOnDemandComputeClient
```

- Client: `GeneratedOnDemandComputeClient` — `client.clusters.on_demand`
- Global control plane

## Methods\{#methods}
- [`describe()`](./on_demand/describe.md)
- [`enable()`](./on_demand/enable.md)
