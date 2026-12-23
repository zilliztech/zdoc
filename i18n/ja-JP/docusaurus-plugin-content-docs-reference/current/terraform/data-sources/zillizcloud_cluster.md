---
title: "zillizcloud_cluster（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_cluster
sidebar_label: "zillizcloud_cluster"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "クラスタのデータソース | Cloud"
sidebar_position: 30
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_cluster（データソース）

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
  region_id = "gcp-us-west1"
}


data "zillizcloud_cluster" "test" {
  id = "in03-bd4013ae76exxx"
}

output "output" {
  value = data.zillizcloud_cluster.test
}
```

## Schema\{#schema}

- `cluster_name` (文字列) **読み取り専用**\
    クラスターの名前。
- `cluster_type` (文字列) **読み取り専用**\
    クラスターに関連付けられた CU のタイプ。指定可能な値は Performance-optimized と Capacity-optimized です。
- `connect_address` (文字列) **読み取り専用**\
    クラスターへの接続に使用されるエンドポイント。Free、Serverless、Dedicated クラスターの場合、これはインターネットから到達可能なパブリックエンドポイントです。BYOC クラスターの場合、これは VPC 内の内部アドレスです。
- `create_time` (文字列) **読み取り専用**\
    クラスターが作成された時刻。
- `cu_size` (数値) **読み取り専用**\
    クラスターに関連付けられた CU のサイズ。
- `description` (文字列) **読み取り専用**\
    クラスターに関する任意の説明。
- `id` (文字列) **必須**\
    クラスターの ID。
- `milvus_version` (文字列) **読み取り専用**\
    クラスターによって現在報告されている Milvus バージョン系列。
- `private_link_address` (文字列) **読み取り専用**\
    クラスターのプライベートエンドポイント。同じクラウドリージョン内のお使いの VPS がクラスターにアクセスできるように、プライベートリンクを設定できます。
- `public_address_enabled` (ブール値) **読み取り専用**\
    クラスタのパブリックアドレスが有効かどうか。BYOC クラスタ（パブリックアドレスを持たない）には適用されず、その場合の値は null です。
- `region_id` (文字列) **読み取り専用**\
    クラスタが存在するリージョンの ID。
- `status` (文字列) **読み取り専用**\
    クラスタの現在のステータス。指定可能な値は INITIALIZING、RUNNING、SUSPENDING、RESUMING です。