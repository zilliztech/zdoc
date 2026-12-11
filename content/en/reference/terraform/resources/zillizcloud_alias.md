---
title: "zillizcloud_alias (Resource) | Cloud"
slug: /terraform/resources/zillizcloud_alias
sidebar_label: "zillizcloud_alias"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Manages a collection alias in a Zilliz Cloud database. Changing any field will force resource replacement as alias updates require drop and recreate operations. | Cloud"
sidebar_position: 1
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_alias (Resource)

Manages a collection alias in a Zilliz Cloud database.
Changing any field will force resource replacement as alias updates require drop and recreate operations.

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

resource "zillizcloud_cluster" "mycluster" {
  cluster_name = "Cluster-03"                        # The name of the cluster
  region_id    = "aws-us-east-2"                     # The region where the cluster will be deployed
  plan         = "Enterprise"                        # The service plan for the cluster
  cu_size      = "1"                                 # The size of the compute unit
  cu_type      = "Performance-optimized"             # The type of compute unit, optimized for performance
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}

resource "zillizcloud_database" "mydb" {
  connect_address = zillizcloud_cluster.mycluster.connect_address
  db_name         = "mydb"
  properties = {
    "database.replica.number"     = "1"
    "database.max.collections"    = "10"
    "database.force.deny.writing" = "false"
    "database.force.deny.reading" = "false"
  }
}

resource "zillizcloud_collection" "mycollection" {
  connect_address = zillizcloud_cluster.mycluster.connect_address
  db_name         = zillizcloud_database.mydb.db_name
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

resource "zillizcloud_alias" "myalias" {
  connect_address = zillizcloud_cluster.mycluster.connect_address
  db_name         = zillizcloud_database.mydb.db_name
  alias_name      = "myalias"
  collection_name = zillizcloud_collection.mycollection.collection_name
}
```

## Schema\{#schema}

- `alias_name` (String) **Required**\
    The name of the alias.
- `collection_name` (String) **Required**\
    The name of the collection to which the alias points.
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
    The name of the database containing the alias.
- `id` (String) **Read-only**\
    The unique identifier for the alias resource.

    **Format:**

    `/connections/{connect_address}/databases/{db_name}/aliases/{alias_name}`

    **Example:**

    `/connections/in01-xxx/databases/testdb/aliases/myalias`

    :::note
    This value is automatically set and should not be manually specified.
    :::