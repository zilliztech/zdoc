---
title: "zillizcloud_collection（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_collection
sidebar_label: "zillizcloud_collection"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Zilliz Cloud データベース内のコレクションを管理します。 schema ブロックはインラインで定義する必要があります。schema、db_name、または collection_name を変更すると、リソースが強制的に置換されます。 | Cloud"
sidebar_position: 10
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_collection（リソース）

Zilliz Cloud データベース内のコレクションを管理します。
schema ブロックはインラインで定義する必要があります。schema、db_name、または collection_name を変更すると、リソースが強制的に置換されます。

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
      },
      {
        field_name        = "tags"
        data_type         = "Array"
        element_data_type = "VarChar"
        element_type_params = {
          max_length   = "128"
          max_capacity = "100"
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
```

## Schema\{#schema}

- `collection_name` (文字列) **必須**\
    コレクションの名前。
- `connect_address` (文字列) **必須**\
    対象の Zilliz Cloud クラスターの接続アドレス。
    この値は `zillizcloud_cluster` リソースの出力から取得できます。例:
    `zillizcloud_cluster.example.connect_address`

    **例:**
    `https://in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534`

    > **注意:** アドレスにはプロトコル（例: `https://`）を含める必要があります。
- `db_name` (文字列) **必須**\
    コレクションを含むデータベースの名前。
- `id` (文字列) **読み取り専用**\
    コレクションリソースの一意の識別子。サービスによって生成されます。

    **形式:**
    `/connections/{db_name}/collections/{collection_name}`

    **例:**
    `/connections/mydb/collections/mycollection`

    > **注意:** この値は自動的に設定されるため、手動で指定しないでください。
- `params` (属性)\
    高度なパラメータの JSON 形式のマップ。

    **例:**

    ``
    ```text

    params = {
    	"mmap_enabled"      = true
    	"ttl_seconds"       = 86400
    	"consistency_level" = "Bounded"
    }

    `````

    > 文字列、整数、ブール値をサポートします。
    - `consistency_level` (文字列)\
        コレクションの一貫性レベル。指定可能な値は (Bounded|Strong|Session|Eventually) です。デフォルトは "Bounded" です。
        参照: https://github.com/milvus-io/milvus-proto/blob/2.5/go-api/commonpb/common.pb.go#L1001
    - `mmap_enabled` (ブール値)\
        コレクションでメモリマップトファイルを有効にするかどうか。
    - `ttl_seconds` (数値)\
        コレクションの Time-to-live（TTL）を秒単位で指定します。この期間が経過すると、コレクションは自動的に削除されます。
- `schema` (属性) **必須**\
    コレクションのスキーマを定義します。このブロックを変更すると、リソースが強制的に置き換えられます。
    - `auto_id` (ブール値)\
        コレクションの自動 ID 生成を有効にするかどうか。
    - `enabled_dynamic_field` (ブール値)\
        コレクションの動的フィールドを有効にするかどうか。
    - `fields` (属性 リスト) **必須**\
        コレクションスキーマのフィールド定義のリスト。各フィールドはコレクション内の列を表します。
        - `data_type` (文字列) **必須**\
            フィールドのデータ型（例: "INT64"、"FLOAT"、"STRING" など）。
        - `element_data_type` (文字列)\
            配列要素のデータ型（data_type が "Array" の場合に必須）。例: "VarChar"、"Int64"、"Float"。
        - `element_type_params` (マップ of 文字列)\
            要素型の追加パラメータ（該当する場合、たとえば配列フィールド向け）。
        - `field_name` (文字列) **必須**\
            フィールドの名前。
        - `is_primary` (ブール値)\
            このフィールドが主キーかどうか。