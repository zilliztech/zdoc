---
title: "zillizcloud_database（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_database
sidebar_label: "zillizcloud_database"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Zilliz Cloud クラスター内のデータベースを管理します。 このリソースを使用すると、接続アドレスを使用して特定のクラスターのデータベースを作成、読み取り、削除できます。 一般的なユースケース: マルチテナンシー、分離、データの整理のための論理データベースを管理します。 | Cloud"
sidebar_position: 13
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_database（リソース）

Zilliz Cloud クラスター内のデータベースを管理します。
このリソースを使用すると、接続アドレスを使用して特定のクラスターのデータベースを作成、読み取り、削除できます。
一般的なユースケース: マルチテナンシー、分離、データの整理のための論理データベースを管理します。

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

resource "zillizcloud_cluster" "cluster" {
  cluster_name = "Cluster-03"                        # The name of the cluster
  region_id    = "aws-us-east-2"                     # The region where the cluster will be deployed
  plan         = "Enterprise"                        # The service plan for the cluster
  cu_size      = "1"                                 # The size of the compute unit
  cu_type      = "Performance-optimized"             # The type of compute unit, optimized for performance
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}

resource "zillizcloud_database" "db" {
  connect_address = zillizcloud_cluster.cluster.connect_address
  db_name         = "db"
  properties = {
    "database.replica.number"     = "1"
    "database.max.collections"    = "10"
    "database.force.deny.writing" = "false"
    "database.force.deny.reading" = "false"
  }
}
```

## Schema\{#schema}

- `connect_address` (文字列) **必須**\
    対象の Zilliz Cloud クラスターの接続アドレス。
    この値は、`zillizcloud_cluster` リソースの出力から取得できます。例：
    `zillizcloud_cluster.example.connect_address`

    **例:**
    `https://in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534`

    > **注:** アドレスにはプロトコル（例：`https://`）を含める必要があります。
- `db_name` (文字列) **必須**\
    管理対象のデータベースの名前。クラスター内で一意である必要があります。
- `id` (文字列) **読み取り専用**\
    データベースリソースの一意の識別子で、サービスによって生成されます。

    **形式:**
    `/connections/{connect_address}/databases/{db_name}`
    **フィールド:**
    - `connect_address` — クラスターへの接続に使用されるアドレス。
    - `db_name` — データベースの名前。

    **例:**
    `/connections/in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534/databases/mydb`

    > **注:** この値は自動的に設定されるため、手動で指定しないでください。
- `properties` (マップ of 文字列)\
    データベースプロパティのマップ。

    **例:**

    ```text
    {
      "database.replica.number": "3",
      "database.max.collections": "1000",
      "database.force.deny.writing": "true"
    }
    ```

    > すべての値は文字列として指定する必要があり、内部的に適切な型に変換されます。サポートされているプロパティについては[こちら](https://docs.zilliz.com/reference/restful/create-database-v2)を参照してください。

    **参照:** https://github.com/milvus-io/milvus/blob/v2.5.12/pkg/common/common.go#L186
