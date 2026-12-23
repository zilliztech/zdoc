---
title: "zillizcloud_service_account（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_service_account
sidebar_label: "zillizcloud_service_account"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ロールとプロジェクト割り当てを含む単一のサービスアカウントを読み取ります。 | Cloud"
sidebar_position: 47
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_service_account（データソース）

ロールとプロジェクト割り当てを含む単一のサービスアカウントを読み取ります。

## 使用例\{#example-usage}

```terraform
data "zillizcloud_service_account" "existing" {
  id = "sa-example"
}
```

## Schema\{#schema}

- `create_time` (文字列) **読み取り専用**\
    UTC の ISO 8601 形式での作成時刻。
- `created_by` (文字列) **読み取り専用**\
    作成者の識別子。
- `creator_name` (文字列) **読み取り専用**\
    作成者の表示名。
- `description` (文字列) **読み取り専用**\
    説明。
- `id` (文字列) **必須**\
    サービスアカウントID。
- `name` (文字列) **読み取り専用**\
    アカウント名。
- `org_role_id` (文字列) **読み取り専用**\
    組織ロールID。組織ロールが付与されていない場合は null です。
- `project_assignments` (マップ of セット of 文字列) **読み取り専用**\
    付与されたロールIDセットに対応するプロジェクトID。値が null の場合、APIキーはそのプロジェクトのロールを表示できません。
- `project_role_ids` (セット of 文字列) **読み取り専用**\
    プロジェクトローカルアカウントの所有プロジェクト内のロール。APIキーが表示できない場合は null です。
- `project_scope` (文字列) **読み取り専用**\
    所有プロジェクトID。組織アカウントの場合は null です。
- `status` (文字列) **読み取り専用**\
    アカウントステータス。