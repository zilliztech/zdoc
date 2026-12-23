---
title: "zillizcloud_user_role（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_user_role
sidebar_label: "zillizcloud_user_role"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Zilliz Cloud クラスターでユーザーに割り当てられたロールを管理します。 このリソースを使用すると、クラスターの接続アドレスを使用して、クラスター内の特定のユーザーに 1 つ以上のロールを付与または取り消すことができます。 一般的なユースケース: データベースのセキュリティとマルチテナント環境のために、ユーザー権限とアクセス制御を管理することです。 | Cloud"
sidebar_position: 24
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_user_role（リソース）

Zilliz Cloud クラスターでユーザーに割り当てられたロールを管理します。
このリソースを使用すると、クラスターの接続アドレスを使用して、クラスター内の特定のユーザーに 1 つ以上のロールを付与または取り消すことができます。
一般的なユースケース: データベースのセキュリティとマルチテナント環境のために、ユーザー権限とアクセス制御を管理することです。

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

resource "zillizcloud_user_role" "myuser_role" {
  connect_address = zillizcloud_cluster.standard_plan_cluster.connect_address
  username        = zillizcloud_user.myuser.username
  roles           = ["db_rw"]
}
```

## Schema\{#schema}

- `connect_address` (文字列) **必須**\
    ターゲットの Zilliz Cloud クラスターの接続アドレスです。
    この値は `zillizcloud_cluster` リソースの出力から取得できます。例:
    `zillizcloud_cluster.example.connect_address`

    **例:**
    `https://in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534`

    > **注:** アドレスにはプロトコル（例: `https://`）を含める必要があります。
- `id` (文字列) **読み取り専用**\
    ユーザーとロールの割り当ての一意の識別子で、サービスによって生成されます。

    **形式:**  
    `/connections/{connect_address}/users/{username}/roles`

    - `connect_address`: クラスターへの接続に使用されるアドレス  
    - `username`: ユーザーの名前

    **例:**  
    `/connections/in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534/users/alias/roles`

    > **注:** この値は自動的に設定されるため、手動で指定しないでください。
- `roles` (リスト of 文字列) **必須**\
    ユーザーに割り当てるロールのリストです。

    **例:**  
    `["db_admin", "read_only"]`

    > **注:** クラスターでサポートされている有効なロールのみを割り当てることができます。
- `username` (文字列) **必須**\
    ロールを割り当てるデータベースユーザーのユーザー名です。

    **制約:**
    - クラスター内に既存のユーザーである必要があります。
    - 組織の命名規則に従う必要があります。