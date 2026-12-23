---
title: "zillizcloud_index（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_index
sidebar_label: "zillizcloud_index"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "コレクション フィールドのインデックスを定義します。 このリソースは、コレクションに対して独立してアタッチまたはデタッチできます。 コレクション リソース自体に影響を与えずに、インデックスを更新または削除できます。 | Cloud"
sidebar_position: 15
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_index（リソース）

コレクション フィールドのインデックスを定義します。
このリソースは、コレクションに対して独立してアタッチまたはデタッチできます。
コレクション リソース自体に影響を与えずに、インデックスを更新または削除できます。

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
  properties = jsonencode({
    "database.replica.number"     = "1"
    "database.max.collections"    = "10"
    "database.force.deny.writing" = "false"
    "database.force.deny.reading" = "false"
  })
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
    "mmap_enabled"      = true
    "ttl_seconds"       = 86400
    "consistency_level" = "Bounded"
  }
}

resource "zillizcloud_index" "myindex" {
  connect_address = zillizcloud_cluster.mycluster.connect_address
  db_name         = zillizcloud_database.mydb.db_name
  collection_name = zillizcloud_collection.mycollection.collection_name
  field_name      = "vector"
  metric_type     = "IP"
  index_name      = "testindex"
  index_type      = "HNSW"
}
```

## Schema\{#schema}

- `collection_name` (文字列) **必須**\
    必須。インデックスが属するコレクションの名前。
- `connect_address` (文字列) **必須**\
    ターゲットの Zilliz Cloud クラスターの接続アドレス。
    この値は `zillizcloud_cluster` リソースの出力から取得できます。例：
    `zillizcloud_cluster.example.connect_address`

    **Example:**
    `https://in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534`

    :::note
    アドレスにはプロトコル（例：`https://`）を含める必要があります。
    :::
- `db_name` (文字列) **必須**\
    必須。コレクションを含むデータベースの名前。
- `field_name` (文字列) **必須**\
    必須。インデックスを作成するフィールドの名前。
- `id` (文字列) **読み取り専用**\
    インデックスリソースの一意の識別子。サービスによって生成されます。

    **Format:**`/connections/{db_name}/collections/{collection_name}/indexes/{index_name}`

    **Example:**`/connections/mydb/collections/mycollection/indexes/myindex`

    :::note
    この値は自動的に設定されるため、手動で指定しないでください。
    :::
- `index_name` (文字列) **必須**\
    必須。インデックスの名前。
- `index_type` (文字列) **必須**\
    必須。インデックスのタイプ（例："IVF_FLAT"、"HNSW" など）。
- `metric_type` (文字列)\
    任意。インデックスのメトリックタイプ（例："L2"、"IP" など）。