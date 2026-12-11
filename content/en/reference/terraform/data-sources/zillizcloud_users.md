---
title: "zillizcloud_users (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_users
sidebar_label: "zillizcloud_users"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List users of a given cluster by connect_address | Cloud"
sidebar_position: 46
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_users (Data Source)

List users of a given cluster by connect_address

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

data "zillizcloud_project" "default" {
  # Fetching the default project information to be used in cluster provisioning
}

resource "zillizcloud_cluster" "example" {
  cluster_name = "Cluster-03"                        # The name of the cluster
  region_id    = "aws-us-east-2"                     # The region where the cluster will be deployed
  plan         = "Enterprise"                        # The service plan for the cluster
  cu_size      = "1"                                 # The size of the compute unit
  cu_type      = "Performance-optimized"             # The type of compute unit, optimized for performance
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}

data "zillizcloud_users" "example" {
  connect_address = zillizcloud_cluster.example.connect_address
}

output "users" {
  value = data.zillizcloud_users.example.items
}
```

## Schema\{#schema}

- `connect_address` (String) **Required**\
    The connection address of the target Zilliz Cloud cluster.
    You can obtain this value from the output of the `zillizcloud_cluster` resource, for example:
    `zillizcloud_cluster.example.connect_address`

    **Example:**
    `https://in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534`

    :::note
    The address must include the protocol (e.g., `https://`).
    :::
- `items` (Attributes List) **Read-only**\
    List of users
    - `user_id` (String) **Read-only**\
        User ID