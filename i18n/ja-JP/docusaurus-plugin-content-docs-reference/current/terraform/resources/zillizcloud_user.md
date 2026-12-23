---
title: "zillizcloud_user（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_user
sidebar_label: "zillizcloud_user"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Zilliz Cloud クラスターのユーザーを管理します。 このリソースを使用すると、クラスターの接続アドレスを使用して、特定のクラスターのユーザーを作成、更新、削除できます。 一般的なユースケース: アクセス制御とテナント分離のためにデータベースユーザーを管理することです。 | Cloud"
sidebar_position: 23
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_user（リソース）

Zilliz Cloud クラスターのユーザーを管理します。
このリソースを使用すると、クラスターの接続アドレスを使用して、特定のクラスターのユーザーを作成、更新、削除できます。
一般的なユースケース: アクセス制御とテナント分離のためにデータベースユーザーを管理することです。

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

resource "random_password" "password" {
  length           = 16
  special          = true
  override_special = "!#$%&*()-_=+[]{}<>:?"
}

resource "zillizcloud_user" "myuser" {
  connect_address = zillizcloud_cluster.cluster.connect_address
  username        = "test111"
  password        = random_password.password.result
}
```

## Schema\{#schema}

- `connect_address` (文字列) **必須**\
    対象のZilliz Cloudクラスターの接続アドレス。
    この値は`zillizcloud_cluster`リソースの出力から取得できます。例：
    `zillizcloud_cluster.example.connect_address`

    **例：**
    `https://in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534`

    > **注記：** アドレスにはプロトコル（例：`https://`）を含める必要があります。
- `id` (文字列) **読み取り専用**\
    サービスによって生成される、ユーザーリソースの一意の識別子。

    **形式：**

    `/connections/{connect_address}/users/{username}`

    **フィールド：**
    - `connect_address` — クラスターへの接続に使用されるアドレス。
    - `username` — ユーザーの名前。

    **例：**

    `/connections/in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534/users/alias`

    > **注記：** この値は自動的に設定されるため、手動で指定しないでください。
- `password` (文字列) **必須**\
    ユーザーのパスワード。

    **ベストプラクティス：** 強力なパスワードを生成するには、`random_password`リソースを使用してください。

    > **機密：** この値はログやTerraform状態ファイルに表示されません。
- `username` (文字列) **必須**\
    データベースユーザーのユーザー名。

    **制約：**
    - クラスター内で一意である必要があります。
    - 組織の命名規則に従う必要があります。