---
title: "zillizcloud_global_cluster (Resource) | Cloud"
slug: /terraform/resources/zillizcloud_global_cluster
sidebar_label: "zillizcloud_global_cluster"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Manages a Zilliz Cloud Global Cluster. The first cluster entry is created as the primary cluster, and every subsequent entry is created as a secondary cluster. | Cloud"
sidebar_position: 12
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_global_cluster (Resource)

Manages a Zilliz Cloud Global Cluster. The first cluster entry is created as the primary cluster, and every subsequent entry is created as a secondary cluster.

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

resource "zillizcloud_global_cluster" "example" {
  global_cluster_name = "example-global-cluster"
  project_id          = "proj-ebc5ac7f430702aec8c57b"
  cu_type             = "Performance-optimized"
  cu_size             = 1

  cluster = [
    {
      cluster_name = "example-primary"
      region_id    = "aws-us-west-2"
    },
    {
      cluster_name = "example-secondary-eu"
      region_id    = "aws-eu-west-1"
    }
  ]
}
```

## Schema\{#schema}

- `cluster` (Attributes List) **Required**\
    Ordered member cluster parameters. The first item is the primary cluster; all remaining items are secondary clusters. Updates may add or remove secondary clusters, but existing members cannot be modified in place.
    - `cluster_id` (String) **Read-only**\
        Member cluster identifier assigned by the Global Cluster API.
    - `cluster_name` (String) **Required**\
        Member cluster name.
    - `region_id` (String) **Required**\
        Member cluster region ID.
    - `role` (String) **Read-only**\
        Member role. Values are PRIMARY and SECONDARY.
    - `status` (String) **Read-only**\
        Current member cluster status.
- `connect_address` (String) **Read-only**\
    Global endpoint address.
- `create_job_id` (String) **Read-only**\
    Create operation job identifier returned by the Global Cluster API.
- `create_time` (String) **Read-only**\
    Creation time.
- `cu_size` (Number) **Required**\
    CU size shared by primary and secondary clusters.
- `cu_type` (String)\
    CU type shared by primary and secondary clusters.
- `global_cluster_name` (String) **Required**\
    Global cluster display name.
- `id` (String) **Read-only**\
    Global cluster identifier.
- `password` (String) **Read-only**\
    Initial database password returned by create.
- `project_id` (String) **Required**\
    Project ID where the global cluster is created.
- `region_ids` (List of String) **Read-only**\
    Region IDs of member clusters in API member order.
- `username` (String) **Read-only**\
    Initial database username returned by create.