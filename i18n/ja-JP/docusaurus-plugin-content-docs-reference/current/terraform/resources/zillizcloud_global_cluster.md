---
title: "zillizcloud_global_cluster（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_global_cluster
sidebar_label: "zillizcloud_global_cluster"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Zilliz Cloud グローバル クラスターを管理します。最初のクラスター エントリはプライマリ クラスターとして作成され、その後のすべてのエントリはセカンダリ クラスターとして作成されます。 | Cloud"
sidebar_position: 14
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_global_cluster（リソース）

Zilliz Cloud グローバル クラスターを管理します。最初のクラスター エントリはプライマリ クラスターとして作成され、その後のすべてのエントリはセカンダリ クラスターとして作成されます。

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

resource "zillizcloud_global_cluster" "example" {
  global_cluster_name = "example-global-cluster"
  project_id          = "proj-ebc5ac7f430702aec8c57b"
  cu_type             = "Performance-optimized"
  cu_size             = 1

  cluster = [
    {
      cluster_name = "example-primary"
      region_id    = "aws-us-west-2"
    },
    {
      cluster_name = "example-secondary-eu"
      region_id    = "aws-eu-west-1"
    }
  ]
}
```

## Schema\{#schema}

- `cluster` (属性 リスト) **必須**\
    順序付けられたメンバークラスターのパラメーター。最初の項目がプライマリクラスターで、残りのすべての項目がセカンダリクラスターです。更新でセカンダリクラスターの追加や削除はできますが、既存のメンバーをインプレースで変更することはできません。
    - `cluster_id` (文字列) **読み取り専用**\
        Global Cluster API によって割り当てられるメンバークラスターの識別子。
    - `cluster_name` (文字列) **必須**\
        メンバークラスター名。
    - `region_id` (文字列) **必須**\
        メンバークラスターのリージョン ID。
    - `role` (文字列) **読み取り専用**\
        メンバーのロール。値は PRIMARY および SECONDARY です。
    - `status` (文字列) **読み取り専用**\
        現在のメンバークラスターのステータス。
- `connect_address` (文字列) **読み取り専用**\
    グローバルエンドポイントのアドレス。
- `create_job_id` (文字列) **読み取り専用**\
    Global Cluster API によって返される作成操作ジョブの識別子。
- `create_time` (文字列) **読み取り専用**\
    作成時刻。
- `cu_size` (数値) **必須**\
    プライマリクラスターとセカンダリクラスターで共有される CU サイズ。
- `cu_type` (文字列)\
    プライマリクラスターとセカンダリクラスターで共有される CU タイプ。
- `global_cluster_name` (文字列) **必須**\
    グローバルクラスターの表示名。
- `id` (文字列) **読み取り専用**\
    グローバルクラスターの識別子。
- `password` (文字列) **読み取り専用**\
    作成時に返されるデータベースの初期パスワード。
- `project_id` (文字列) **必須**\
    グローバルクラスターが作成されるプロジェクト ID。
- `region_ids` (リスト of 文字列) **読み取り専用**\
    API のメンバー順に並んだメンバークラスターのリージョン ID。
- `username` (文字列) **読み取り専用**\
    create によって返される初期データベースユーザー名。