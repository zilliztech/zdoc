---
title: "zillizcloud_service_accounts（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_service_accounts
sidebar_label: "zillizcloud_service_accounts"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ロールやプロジェクトの割り当てを含む、一致するすべてのサービスアカウントを一覧表示します。すべてのページを自動的に読み取ります。 | Cloud"
sidebar_position: 50
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_service_accounts（データソース）

ロールやプロジェクトの割り当てを含む、一致するすべてのサービスアカウントを一覧表示します。すべてのページを自動的に読み取ります。

## 使用例\{#example-usage}

```terraform
data "zillizcloud_service_accounts" "project" {
  project_id = "proj-a"
  status     = "active"
  name       = "ingestion"
}
```

## Schema\{#schema}

- `items` (属性 リスト) **読み取り専用**\
    一致するレコード。
    - `create_time` (文字列) **読み取り専用**\
        UTC の ISO 8601 形式での作成時刻。
    - `created_by` (文字列) **読み取り専用**\
        作成者の識別子。
    - `creator_name` (文字列) **読み取り専用**\
        作成者の表示名。
    - `description` (文字列) **読み取り専用**\
        説明。
    - `id` (文字列) **読み取り専用**\
        サービスアカウント ID。
    - `name` (文字列) **読み取り専用**\
        アカウント名。
    - `org_role_id` (文字列) **読み取り専用**\
        組織ロール ID。組織ロールが付与されていない場合は null。
    - `project_assignments` (マップ of セット of 文字列) **読み取り専用**\
        付与されたロール ID のセットにマッピングされたプロジェクト ID。値が null の場合、その API キーではそのプロジェクト内のロールを表示できません。
    - `project_role_ids` (セット of 文字列) **読み取り専用**\
        プロジェクトローカルアカウントの所有プロジェクト内のロール。API キーで表示できない場合は null。
    - `project_scope` (文字列) **読み取り専用**\
        所有プロジェクト ID。組織アカウントの場合は null です。
    - `status` (文字列) **読み取り専用**\
        アカウントのステータス。
- `name` (文字列)\
    名前に対する部分一致フィルター。
- `project_id` (文字列)\
    割り当てられたプロジェクト ID によるフィルター。
- `service_account_id` (文字列)\
    Service Account ID に対する部分一致フィルター。
- `status` (文字列)\
    active または disable のステータスでフィルターします。
- `total_count` (数値) **読み取り専用**\
    返された項目の数。