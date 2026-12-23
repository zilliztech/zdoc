---
title: "zillizcloud_alias（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_alias
sidebar_label: "zillizcloud_alias"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Zilliz Cloud データベース内のコレクションエイリアスを管理します。 エイリアスの更新には削除と再作成が必要なため、いずれかのフィールドを変更するとリソースが強制的に再作成されます。 | Cloud"
sidebar_position: 1
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_alias（リソース）

Zilliz Cloud データベース内のコレクションエイリアスを管理します。
エイリアスの更新には削除と再作成が必要なため、いずれかのフィールドを変更するとリソースが強制的に再作成されます。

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

resource "zillizcloud_alias" "myalias" {
  connect_address = zillizcloud_cluster.mycluster.connect_address
  db_name         = zillizcloud_database.mydb.db_name
  alias_name      = "myalias"
  collection_name = zillizcloud_collection.mycollection.collection_name
}
```

## Schema\{#schema}

- `alias_name` (文字列) **必須**\
    エイリアスの名前。
- `collection_name` (文字列) **必須**\
    エイリアスが指すコレクションの名前。
- `connect_address` (文字列) **必須**\
    ターゲットの Zilliz Cloud クラスタの接続アドレス。
    この値は `zillizcloud_cluster` リソースの出力から取得できます。例:
    `zillizcloud_cluster.example.connect_address`

    **例:**
    `https://in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534`

    > **注意:** アドレスにはプロトコル（例: `https://`）を含める必要があります。
- `db_name` (文字列) **必須**\
    エイリアスを含むデータベースの名前。
- `id` (文字列) **読み取り専用**\
    エイリアスリソースの一意の識別子。

    **形式:**

    `/connections/{connect_address}/databases/{db_name}/aliases/{alias_name}`

    **例:**

    `/connections/in01-xxx/databases/testdb/aliases/myalias`

    :::note
    この値は自動的に設定されるため、手動で指定しないでください。
    :::