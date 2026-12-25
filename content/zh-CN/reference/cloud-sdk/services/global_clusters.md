---
title: "global_clusters | Cloud"
slug: /cloud-sdk/services/global_clusters
sidebar_label: "global_clusters"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "global_clusters 服务的全局控制平面操作，由 GeneratedGlobalClustersClient 提供。 | Cloud"
sidebar_position: 102
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# global_clusters

global_clusters 服务的全局控制平面操作，由 GeneratedGlobalClustersClient 提供。

封装 global_clusters 的控制平面操作。针对此服务发出请求时，请使用 GeneratedGlobalClustersClient。

## 客户端\{#client}

```python
zilliz_sdk.control._generated.global_plane.global_clusters.GeneratedGlobalClustersClient
```

- 客户端: `GeneratedGlobalClustersClient` — `client.global_clusters`
- 全局控制面

## 方法\{#methods}
- [`add_secondary_cluster()`](./global_clusters/add_secondary_cluster.md)
- [`convert_global_cluster()`](./global_clusters/convert_global_cluster.md)
- [`create_global_cluster()`](./global_clusters/create_global_cluster.md)
- [`delete_cluster()`](./global_clusters/delete_cluster.md)
- [`describe_global_cluster()`](./global_clusters/describe_global_cluster.md)
- [`failover_global_cluster()`](./global_clusters/failover_global_cluster.md)
- [`get_replication_lag()`](./global_clusters/get_replication_lag.md)
- [`iter_global_clusters()`](./global_clusters/iter_global_clusters.md)
- [`list_available_regions()`](./global_clusters/list_available_regions.md)
- [`list_global_clusters()`](./global_clusters/list_global_clusters.md)
- [`modify_global_cluster_cu()`](./global_clusters/modify_global_cluster_cu.md)
- [`remove_global_endpoint()`](./global_clusters/remove_global_endpoint.md)
- [`switchover_global_cluster()`](./global_clusters/switchover_global_cluster.md)
