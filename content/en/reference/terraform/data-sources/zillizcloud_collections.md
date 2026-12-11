---
title: "zillizcloud_collections (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_collections
sidebar_label: "zillizcloud_collections"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List collections of a given database by connect_address and db_name | Cloud"
sidebar_position: 31
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_collections (Data Source)

List collections of a given database by connect_address and db_name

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

resource "zillizcloud_database" "example" {
  connect_address = zillizcloud_cluster.example.connect_address
  db_name         = "mydb"
  properties = {
    "database.replica.number"     = "1"
    "database.max.collections"    = "10"
    "database.force.deny.writing" = "false"
    "database.force.deny.reading" = "false"
  }
}

data "zillizcloud_collections" "example" {
  connect_address = zillizcloud_cluster.example.connect_address
  db_name         = zillizcloud_database.example.db_name
}

output "collections" {
  value = data.zillizcloud_collections.example.items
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
- `db_name` (String) **Required**\
    Database name
- `items` (Attributes List) **Read-only**\
    List of collections
    - `collection_name` (String) **Read-only**\
        Collection name