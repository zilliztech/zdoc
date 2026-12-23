---
title: "zillizcloud_service_account_api_key（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_service_account_api_key
sidebar_label: "zillizcloud_service_account_api_key"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "サービスアカウントに属する API キーを管理します。キーはアカウントのすべての権限を継承します。シークレットは作成時のみ返され、Terraform の状態に保存されます。状態バックエンドを保護してください。インポートではシークレットを復元できません。キーを作成または編集するときは、所有アカウントがアクティブである必要があります。expire_days を変更するとキーが置き換えられます。認証情報をローテーションする場合は create_before_destroy を使用してください。 | Cloud"
sidebar_position: 22
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_service_account_api_key（リソース）

サービスアカウントに属する API キーを管理します。キーはアカウントのすべての権限を継承します。シークレットは作成時のみ返され、Terraform の状態に保存されます。状態バックエンドを保護してください。インポートではシークレットを復元できません。キーを作成または編集するときは、所有アカウントがアクティブである必要があります。expire_days を変更するとキーが置き換えられます。認証情報をローテーションする場合は create_before_destroy を使用してください。

## 使用例\{#example-usage}

```terraform
resource "zillizcloud_service_account" "ingestion" {
  name = "ingestion-service"
  project_assignments = {
    "proj-a" = ["r-project-writer"]
  }
}

resource "zillizcloud_service_account_api_key" "ingestion" {
  service_account_id = zillizcloud_service_account.ingestion.id
  name               = "ingestion-key"
  description        = "Primary credential"
  expire_days        = 90

  lifecycle {
    create_before_destroy = true
  }
}

output "ingestion_secret" {
  value     = zillizcloud_service_account_api_key.ingestion.secret
  sensitive = true
}
```

## Schema\{#schema}

- `create_time` (文字列) **読み取り専用**\
    UTC ISO 8601 形式の作成時刻。
- `created_by` (文字列) **読み取り専用**\
    作成者のメールアドレスまたは API キー ID。
- `creator_name` (文字列) **読み取り専用**\
    作成者の表示名。
- `description` (文字列)\
    説明。最大 255 文字。空文字列にするとクリアされます。
- `expire_days` (数値) **必須**\
    作成時点から24時間単位の日数で表した有効期間。1～730。変更するとキーが置き換えられます。整数日でない有効期間または無期限の有効期間を持つインポート済みキーは置き換えが必要です。
- `expire_time` (文字列) **読み取り専用**\
    UTCのISO 8601形式の有効期限。有効期限のないレガシーキーの場合はnullです。
- `id` (文字列) **読み取り専用**\
    APIキーID。
- `name` (文字列) **必須**\
    キー名。1～128文字で、先頭または末尾に空白を含めないこと。
- `secret` (文字列) **読み取り専用**\
    キーの作成時にのみ返されるシークレット。インポート済みキーでは利用できません。
- `service_account_id` (文字列) **必須**\
    所有するサービスアカウントID。変更するとキーが置き換えられます。

## インポート\{#import}

次の構文を使用してインポートできます：

```shell
terraform import zillizcloud_service_account_api_key.ingestion sa-example/key-example
```