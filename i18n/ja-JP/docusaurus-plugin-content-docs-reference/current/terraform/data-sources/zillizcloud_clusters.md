---
title: "zillizcloud_clusters（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_clusters
sidebar_label: "zillizcloud_clusters"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "クラスタのデータソース | Cloud"
sidebar_position: 32
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_clusters（データソース）

クラスタのデータソース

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

data "zillizcloud_clusters" "example" {}

output "clusters" {
  value = data.zillizcloud_clusters.example.clusters
}
```

## Schema\{#schema}

- `clusters` (属性 リスト) **読み取り専用**\
    クラスタのリスト
    - `cluster_name` (文字列) **読み取り専用**\
        クラスタの名前。
    - `cluster_type` (文字列) **読み取り専用**\
        クラスタに関連付けられた CU のタイプ。指定可能な値は Performance-optimized および Capacity-optimized です。
    - `connect_address` (文字列) **読み取り専用**\
        クラスタのパブリックエンドポイント。パブリックネットワークからこのエンドポイントを使用してクラスタに接続できます。
    - `create_time` (文字列) **読み取り専用**\
        クラスタが作成された時刻。
    - `cu_size` (数値) **読み取り専用**\
        クラスタに関連付けられた CU のサイズ。
    - `description` (文字列) **読み取り専用**\
        クラスタに関する任意の説明。
    - `id` (文字列) **読み取り専用**\
        クラスタの ID。
    - `private_link_address` (文字列) **読み取り専用**\
        クラスタのプライベートエンドポイント。プライベートリンクを設定して、同じクラウドリージョン内の VPS からクラスタにアクセスできるようにすることができます。
    - `region_id` (文字列) **読み取り専用**\
        クラスタが存在するリージョンの ID。
    - `status` (文字列) **読み取り専用**\
        クラスターの現在のステータス。使用可能な値は INITIALIZING、RUNNING、SUSPENDING、RESUMING です。
- `id` (文字列) **読み取り専用**\
    クラスター識別子