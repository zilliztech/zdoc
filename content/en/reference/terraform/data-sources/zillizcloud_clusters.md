---
title: "zillizcloud_clusters (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_clusters
sidebar_label: "zillizcloud_clusters"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Cluster data source | Cloud"
sidebar_position: 30
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_clusters (Data Source)

Cluster data source

## Example Usage\{#example-usage}

```terraform
terraform {
  required_providers {
    zillizcloud = {
      source = "zilliztech/zillizcloud"
    }
  }
}

provider "zillizcloud" {
}

data "zillizcloud_clusters" "example" {}

output "clusters" {
  value = data.zillizcloud_clusters.example.clusters
}
```

## Schema\{#schema}

- `clusters` (Attributes List) **Read-only**\
    List of Clusters
    - `cluster_name` (String) **Read-only**\
        The name of the cluster.
    - `cluster_type` (String) **Read-only**\
        The type of CU associated with the cluster. Possible values are Performance-optimized and Capacity-optimized.
    - `connect_address` (String) **Read-only**\
        The public endpoint of the cluster. You can connect to the cluster using this endpoint from the public network.
    - `create_time` (String) **Read-only**\
        The time at which the cluster has been created.
    - `cu_size` (Number) **Read-only**\
        The size of the CU associated with the cluster.
    - `description` (String) **Read-only**\
        An optional description about the cluster.
    - `id` (String) **Read-only**\
        The ID of the cluster.
    - `private_link_address` (String) **Read-only**\
        The private endpoint of the cluster. You can set up a private link to allow your VPS in the same cloud region to access your cluster.
    - `region_id` (String) **Read-only**\
        The ID of the region where the cluster exists.
    - `status` (String) **Read-only**\
        The current status of the cluster. Possible values are INITIALIZING, RUNNING, SUSPENDING, and RESUMING.
- `id` (String) **Read-only**\
    Clusters identifier