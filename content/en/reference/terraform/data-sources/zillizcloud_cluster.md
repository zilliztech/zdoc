---
title: "zillizcloud_cluster (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_cluster
sidebar_label: "zillizcloud_cluster"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Cluster data source | Cloud"
sidebar_position: 28
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_cluster (Data Source)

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
  region_id = "gcp-us-west1"
}


data "zillizcloud_cluster" "test" {
  id = "in03-bd4013ae76exxx"
}

output "output" {
  value = data.zillizcloud_cluster.test
}
```

## Schema\{#schema}

- `cluster_name` (String) **Read-only**\
    The name of the cluster.
- `cluster_type` (String) **Read-only**\
    The type of CU associated with the cluster. Possible values are Performance-optimized and Capacity-optimized.
- `connect_address` (String) **Read-only**\
    The endpoint used to connect to the cluster. For Free, Serverless and Dedicated clusters this is the public endpoint reachable from the internet; for BYOC clusters this is the internal address within your VPC.
- `create_time` (String) **Read-only**\
    The time at which the cluster has been created.
- `cu_size` (Number) **Read-only**\
    The size of the CU associated with the cluster.
- `description` (String) **Read-only**\
    An optional description about the cluster.
- `id` (String) **Required**\
    The ID of the cluster.
- `milvus_version` (String) **Read-only**\
    The Milvus version series currently reported by the cluster.
- `private_link_address` (String) **Read-only**\
    The private endpoint of the cluster. You can set up a private link to allow your VPS in the same cloud region to access your cluster.
- `public_address_enabled` (Boolean) **Read-only**\
    Whether the cluster's public address is enabled. Not applicable to BYOC clusters (they have no public address), for which the value is null.
- `region_id` (String) **Read-only**\
    The ID of the region where the cluster exists.
- `status` (String) **Read-only**\
    The current status of the cluster. Possible values are INITIALIZING, RUNNING, SUSPENDING, and RESUMING.