---
title: "zillizcloud_partitions（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_partitions
sidebar_label: "zillizcloud_partitions"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "connect_address、db_name、collection_name で指定したコレクションのパーティションを一覧表示します | Cloud"
sidebar_position: 41
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_partitions（データソース）

connect_address、db_name、collection_name で指定したコレクションのパーティションを一覧表示します

## 使用例\{#example-usage}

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

data "zillizcloud_partitions" "example" {
  connect_address = zillizcloud_cluster.example.connect_address
  db_name         = zillizcloud_database.example.db_name
  collection_name = zillizcloud_collection.example.collection_name
}

output "partitions" {
  value = data.zillizcloud_partitions.example.items
}
```

## Schema\{#schema}

- `collection_name` (文字列) **必須**\
    コレクション名
- `connect_address` (文字列) **必須**\
    対象の Zilliz Cloud クラスターの接続アドレス。
    この値は `zillizcloud_cluster` リソースの出力から取得できます。例:
    `zillizcloud_cluster.example.connect_address`

    **例:**
    `https://in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534`

    > **注意:** アドレスにはプロトコル（例: `https://`）を含める必要があります。
- `db_name` (文字列) **必須**\
    データベース名
- `items` (属性 リスト) **読み取り専用**\
    パーティションのリスト
    - `partition_name` (文字列) **読み取り専用**\
        パーティション名