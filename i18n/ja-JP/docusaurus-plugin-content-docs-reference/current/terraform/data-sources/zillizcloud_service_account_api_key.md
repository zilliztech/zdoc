---
title: "zillizcloud_service_account_api_key（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_service_account_api_key
sidebar_label: "zillizcloud_service_account_api_key"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "単一のサービスアカウント API キーのメタデータを読み取ります。シークレットは返されません。 | Cloud"
sidebar_position: 48
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_service_account_api_key（データソース）

単一のサービスアカウント API キーのメタデータを読み取ります。シークレットは返されません。

## 使用例\{#example-usage}

```terraform
data "zillizcloud_service_account_api_key" "existing" {
  service_account_id = "sa-example"
  id                 = "key-example"
}
```

## Schema\{#schema}

- `create_time` (文字列) **読み取り専用**\
    UTCのISO 8601形式での作成時刻。
- `created_by` (文字列) **読み取り専用**\
    作成者の識別子。
- `creator_name` (文字列) **読み取り専用**\
    作成者の表示名。
- `description` (文字列) **読み取り専用**\
    説明。
- `expire_time` (文字列) **読み取り専用**\
    UTC ISO 8601 形式の有効期限、または null。
- `id` (文字列) **必須**\
    API キー ID。
- `name` (文字列) **読み取り専用**\
    キー名。
- `service_account_id` (文字列) **必須**\
    所有するサービスアカウント ID。