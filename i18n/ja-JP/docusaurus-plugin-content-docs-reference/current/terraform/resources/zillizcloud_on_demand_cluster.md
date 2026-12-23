---
title: "zillizcloud_on_demand_cluster（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_on_demand_cluster
sidebar_label: "zillizcloud_on_demand_cluster"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "オンデマンド クエリ クラスター リソース。パブリック API に更新エンドポイントが公開されていないため、構成可能なフィールドは置換のみです。 | Cloud"
sidebar_position: 16
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_on_demand_cluster（リソース）

オンデマンド クエリ クラスター リソース。パブリック API に更新エンドポイントが公開されていないため、構成可能なフィールドは置換のみです。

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

# The project must have the on-demand cluster feature enabled before creating an on-demand cluster.
data "zillizcloud_project" "default" {
  id = "proj-xxxxxxxxxxxxxxxxxxxxxxx"
}

resource "zillizcloud_on_demand_cluster" "example" {
  cluster_name = "query-cluster-dev"
  project_id   = data.zillizcloud_project.default.id
  region_id    = "aws-us-west-2"
  cu_size      = 8
  auto_suspend = 1800
}
```

## Schema\{#schema}

- `auto_suspend` (数値)\
    オンデマンド Query Cluster の自動一時停止時間（秒）。デフォルトは 1800 秒です。
- `cluster_name` (文字列) **必須**\
    オンデマンド Query Cluster の名前。
- `create_time` (数値) **読み取り専用**\
    エポックからの経過時間（ミリ秒）で表した作成時刻。
- `created_by` (文字列) **読み取り専用**\
    オンデマンド Query Cluster を作成した ID 情報。
- `cu_size` (数値) **必須**\
    初期 CU サイズ。値は 8 以上である必要があります。
- `endpoint` (文字列) **読み取り専用**\
    親 VectorLake から継承されたパブリックエンドポイント。
- `id` (文字列) **読み取り専用**\
    オンデマンド Query Cluster の識別子。
- `max_query_node_cu` (数値)\
    設定されている場合の最大クエリノード CU。
- `max_query_node_replicas` (数値)\
    設定されている場合の最大クエリノードレプリカ数。
- `private_link` (文字列) **読み取り専用**\
    利用可能な場合、親 VectorLake から継承されたプライベートリンクエンドポイント。
- `project_id` (文字列) **必須**\
    オンデマンド Query Cluster が作成されるプロジェクトの ID。
- `prompt` (文字列) **読み取り専用**\
    最新の作成または削除操作が成功したことを示すステートメント。
- `ready_replicas` (数値) **読み取り専用**\
    現在の準備完了レプリカ数。
- `region_id` (文字列) **必須**\
    オンデマンドクエリクラスタが作成されるクラウドリージョンの ID。
- `replicas` (数値) **読み取り専用**\
    現在のレプリカ数。
- `status` (文字列) **読み取り専用**\
    現在のオンデマンドクエリクラスタのステータス。
- `timeouts` (ブロック)
    - `create` (文字列)\
        タイムアウトのデフォルトは 45 分です。"30s"、"45m"、"1h" のように期間として解析可能な文字列を受け付けます。
    - `delete` (文字列)\
        タイムアウトは期間として解析可能な文字列を受け付けます。削除は API がリクエストを受け入れた後に返ります。
- `ttl_seconds` (数値) **読み取り専用**\
    API によって報告される秒単位のセッション TTL。