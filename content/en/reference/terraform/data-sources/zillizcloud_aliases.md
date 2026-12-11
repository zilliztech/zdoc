---
title: "zillizcloud_aliases (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_aliases
sidebar_label: "zillizcloud_aliases"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List aliases of a database. If collection_name is specified, only aliases for that collection are returned. If collection_name is omitted, all aliases in the database are returned. | Cloud"
sidebar_position: 24
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_aliases (Data Source)

List aliases of a database. If collection_name is specified, only aliases for that collection are returned. If collection_name is omitted, all aliases in the database are returned.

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

resource "zillizcloud_collection" "example" {
  connect_address = zillizcloud_cluster.example.connect_address
  db_name         = zillizcloud_database.example.db_name
  collection_name = "mycollection"
  schema = {
    auto_id               = true
    enabled_dynamic_field = false
    fields = [
      {
        field_name = "id"
        data_type  = "Int64"
        is_primary = true
      },
      {
        field_name = "vector"
        data_type  = "FloatVector"
        element_type_params = {
          dim = "128"
        }
      }
    ]
  }
  params = {
    consistency_level = "Bounded"
  }
}

# List all aliases in the database
data "zillizcloud_aliases" "all_aliases" {
  connect_address = zillizcloud_cluster.example.connect_address
  db_name         = zillizcloud_database.example.db_name
  # collection_name is omitted to get all aliases in the database
}

# List aliases for a specific collection
data "zillizcloud_aliases" "collection_aliases" {
  connect_address = zillizcloud_cluster.example.connect_address
  db_name         = zillizcloud_database.example.db_name
  collection_name = zillizcloud_collection.example.collection_name
}

output "all_aliases" {
  description = "All aliases in the database"
  value       = data.zillizcloud_aliases.all_aliases.items
}

output "collection_aliases" {
  description = "Aliases for the specific collection"
  value       = data.zillizcloud_aliases.collection_aliases.items
}
```

## Schema\{#schema}

- `collection_name` (String)\
    Collection name. If specified, only aliases for this collection are returned. If omitted, all aliases in the database are returned.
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
    List of aliases
    - `alias_name` (String) **Read-only**\
        Alias name