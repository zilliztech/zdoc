---
title: "zillizcloud_collections（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_collections
sidebar_label: "zillizcloud_collections"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于通过 connect_address 和 db_name 查询指定数据库中 Collection 的 Zilliz Cloud Terraform Provider 数据源。 | Cloud"
sidebar_position: 31
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_collections（数据源）

用于通过 connect_address 和 db_name 查询指定数据库中 Collection 的 Zilliz Cloud Terraform Provider 数据源。

## 示例\{#example-usage}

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

- `connect_address` (字符串) **必填**\
    目标 Zilliz Cloud 集群的连接地址。
    您可以从 `zillizcloud_cluster` 资源的输出中获取该值，例如：
    `zillizcloud_cluster.example.connect_address`

    **示例：**
    `https://in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534`

    > **注意：** 地址必须包含协议（例如 `https://`）。
- `db_name` (字符串) **必填**\
    数据库名称
- `items` (属性 列表) **只读**\
    Collection 列表
    - `collection_name` (字符串) **只读**\
        Collection 名称