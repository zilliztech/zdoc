---
title: "zillizcloud_partitions（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_partitions
sidebar_label: "zillizcloud_partitions"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Zilliz Cloud データベースのコレクション パーティションを管理します。 db_name、connect_address、または collection_name を変更すると、リソースが強制的に置換されます。partition_name のみをインプレースで更新できます。 | Cloud"
sidebar_position: 17
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_partitions（リソース）

Zilliz Cloud データベースのコレクション パーティションを管理します。
db_name、connect_address、または collection_name を変更すると、リソースが強制的に置換されます。partition_name のみをインプレースで更新できます。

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

resource "zillizcloud_partitions" "mypartition" {
  connect_address = zillizcloud_cluster.mycluster.connect_address
  db_name         = zillizcloud_database.mydb.db_name
  collection_name = zillizcloud_collection.mycollection.collection_name
  partition_name  = "mypartition"
}
```

## Schema\{#schema}

- `collection_name` (文字列) **必須**\
    パーティションを含むコレクションの名前。
- `connect_address` (文字列) **必須**\
    対象の Zilliz Cloud クラスタの接続アドレス。
    この値は、`zillizcloud_cluster` リソースの出力から取得できます。例えば：
    `zillizcloud_cluster.example.connect_address`

    **例:**
    `https://in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534`

    > **注:** アドレスにはプロトコル（例：`https://`）を含める必要があります。
- `db_name` (文字列) **必須**\
    パーティションを含むデータベースの名前。
- `id` (文字列) **読み取り専用**\
    パーティションリソースの一意の識別子。

    **形式:**
    `/connections/{connect_address}/databases/{db_name}/collections/{collection_name}/partitions/{partition_name}`

    **例:**
    `/connections/in01-xxx/databases/testdb/collections/testcollection/partitions/mypartition`

    > **注意:** この値は自動的に設定されるため、手動で指定しないでください。
- `partition_name` (文字列) **必須**\
    パーティションの名前。(インプレースで更新可能)