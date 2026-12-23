---
title: "zillizcloud_service_account_api_keys（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_service_account_api_keys
sidebar_label: "zillizcloud_service_account_api_keys"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "一致するすべてのサービスアカウント API キーのメタデータを一覧表示します。シークレットは返されません。すべてのページを自動的に読み取ります。 | Cloud"
sidebar_position: 49
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_service_account_api_keys（データソース）

一致するすべてのサービスアカウント API キーのメタデータを一覧表示します。シークレットは返されません。すべてのページを自動的に読み取ります。

## 使用例\{#example-usage}

```terraform
data "zillizcloud_service_account_api_keys" "existing" {
  service_account_id = "sa-example"
  name               = "ingestion"
}
```

## Schema\{#schema}

- `api_key_id` (文字列)\
    API キー ID の部分文字列フィルター。
- `items` (属性 リスト) **読み取り専用**\
    一致するレコード。
    - `create_time` (文字列) **読み取り専用**\
        UTC ISO 8601 形式の作成日時。
    - `created_by` (文字列) **読み取り専用**\
        作成者の識別子。
    - `creator_name` (文字列) **読み取り専用**\
        作成者の表示名。
    - `description` (文字列) **読み取り専用**\
        説明。
    - `expire_time` (文字列) **読み取り専用**\
        UTC ISO 8601形式の有効期限、またはnull。
    - `id` (文字列) **読み取り専用**\
        APIキーID。
    - `name` (文字列) **読み取り専用**\
        キー名。
    - `service_account_id` (文字列) **読み取り専用**\
        所有するサービスアカウントID。
- `name` (文字列)\
    名前の部分文字列フィルター。
- `service_account_id` (文字列) **必須**\
    所有するサービスアカウントID。
- `total_count` (数値) **読み取り専用**\
    返された項目の数。