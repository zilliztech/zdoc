---
title: "zillizcloud_private_endpoint_services（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_private_endpoint_services
sidebar_label: "zillizcloud_private_endpoint_services"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "リージョンで利用可能なプライベートリンクエンドポイントサービスを一覧表示します。 | Cloud"
sidebar_position: 42
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_private_endpoint_services（データソース）

リージョンで利用可能なプライベートリンクエンドポイントサービスを一覧表示します。

## 使用例\{#example-usage}

```terraform
data "zillizcloud_private_endpoint_services" "this" {
  region_id = "aws-us-west-2"
}

output "available_services" {
  value = data.zillizcloud_private_endpoint_services.this.endpoint_services[0].endpoint_service
}
```

## Schema\{#schema}

- `current_page` (数値)\
    ページ番号（デフォルトは 1）。
- `endpoint_services` (属性 リスト) **読み取り専用**\
    エンドポイントサービスのリスト。
    - `cloud_id` (文字列) **読み取り専用**
    - `endpoint_service` (文字列) **読み取り専用**
    - `region_id` (文字列) **読み取り専用**
    - `whitelist_required` (ブール値) **読み取り専用**
- `page_size` (数値)\
    ページサイズ（1～100、デフォルトは 10）。
- `region_id` (文字列) **必須**\
    クラウドリージョン ID。
- `total_count` (数値) **読み取り専用**\
    エンドポイントサービスの合計数。