---
title: "zillizcloud_databases（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_databases
sidebar_label: "zillizcloud_databases"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "connect_address を指定して、指定したクラスタのデータベースを一覧表示します | Cloud"
sidebar_position: 37
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_databases（データソース）

connect_address を指定して、指定したクラスタのデータベースを一覧表示します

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

data "zillizcloud_databases" "example" {
  connect_address = zillizcloud_cluster.example.connect_address
}

output "databases" {
  value = data.zillizcloud_databases.example.items
}
```

## Schema\{#schema}

- `connect_address` (文字列) **必須**\
    対象の Zilliz Cloud クラスタの接続アドレス。
    この値は、`zillizcloud_cluster` リソースの出力から取得できます。例:
    `zillizcloud_cluster.example.connect_address`

    **例:**
    `https://in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534`

    > **注:** アドレスにはプロトコル（例: `https://`）を含める必要があります。
- `items` (属性 リスト) **読み取り専用**\
    データベースのリスト
    - `db_name` (文字列) **読み取り専用**\
        データベース名