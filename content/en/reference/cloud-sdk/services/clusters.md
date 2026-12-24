---
title: "clusters | Cloud"
slug: /cloud-sdk/services/clusters
sidebar_label: "clusters"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Global cluster control-plane client that consolidates On-Demand Compute operations. | Cloud"
sidebar_position: 68
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# clusters

Global cluster control-plane client that consolidates On-Demand Compute operations.

`ClustersClient` provides global control-plane operations for clusters and consolidates On-Demand Compute operations. The client is defined in `zilliz_sdk.control.clusters`.

## Client\{#client}

```python
zilliz_sdk.control.clusters.ClustersClient
```

- Client: `ClustersClient` — `client.clusters`
- Global control plane

## Methods\{#methods}
- [`create_dedicated()`](./clusters/create_dedicated.md)
- [`create_free()`](./clusters/create_free.md)
- [`create_query_cluster()`](./clusters/create_query_cluster.md)
- [`create_serverless()`](./clusters/create_serverless.md)
- [`describe_cluster()`](./clusters/describe_cluster.md)
- [`describe_query_cluster()`](./clusters/describe_query_cluster.md)
- [`drop()`](./clusters/drop.md)
- [`drop_query_cluster()`](./clusters/drop_query_cluster.md)
- [`get_cluster_labels()`](./clusters/get_cluster_labels.md)
- [`iter_clusters()`](./clusters/iter_clusters.md)
- [`list_cluster_version_options()`](./clusters/list_cluster_version_options.md)
- [`list_clusters()`](./clusters/list_clusters.md)
- [`list_query_clusters()`](./clusters/list_query_clusters.md)
- [`modify()`](./clusters/modify.md)
- [`modify_cluster_properties()`](./clusters/modify_cluster_properties.md)
- [`modify_query_cluster_properties()`](./clusters/modify_query_cluster_properties.md)
- [`modify_replica()`](./clusters/modify_replica.md)
- [`patch_properties()`](./clusters/patch_properties.md)
- [`patch_query_cluster()`](./clusters/patch_query_cluster.md)
- [`replace_cluster_labels()`](./clusters/replace_cluster_labels.md)
- [`resume()`](./clusters/resume.md)
- [`suspend_cluster()`](./clusters/suspend_cluster.md)

## Sub-clients\{#sub-clients}
- [`on_demand`](./clusters/on_demand.md)
