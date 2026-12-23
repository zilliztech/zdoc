---
title: "zillizcloud_private_endpoints（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_private_endpoints
sidebar_label: "zillizcloud_private_endpoints"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "プロジェクト配下のプライベートリンクエンドポイントを一覧表示します。 | Cloud"
sidebar_position: 43
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_private_endpoints（データソース）

プロジェクト配下のプライベートリンクエンドポイントを一覧表示します。

## 使用例\{#example-usage}

```terraform
data "zillizcloud_private_endpoints" "mine" {
  project_id = "proj-xxxxxxxxxxxxxxxxxxxxxxxx"
}

output "endpoints" {
  value = data.zillizcloud_private_endpoints.mine.endpoints
}
```

## Schema\{#schema}

- `current_page` (数値)\
    ページ番号（デフォルトは 1）。
- `endpoints` (属性 リスト) **読み取り専用**\
    エンドポイントのリスト。
    - `cloud_id` (文字列) **読み取り専用**
    - `endpoint_id` (文字列) **読み取り専用**
    - `endpoint_service` (文字列) **読み取り専用**
    - `endpoint_service_status` (文字列) **読み取り専用**
    - `endpoint_status` (文字列) **読み取り専用**
    - `gcp_project_id` (文字列) **読み取り専用**
    - `region_id` (文字列) **読み取り専用**
- `page_size` (数値)\
    ページサイズ（1～100、デフォルトは 10）。
- `project_id` (文字列) **必須**\
    プロジェクト ID。
- `total_count` (数値) **読み取り専用**\
    エンドポイントの合計数。