---
title: "zillizcloud_service_account（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_service_account
sidebar_label: "zillizcloud_service_account"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "組織またはプロジェクトローカルのサービスアカウントを、そのすべてのロールとプロジェクト割り当てを含めて管理します。組織アカウントを作成するには、org_role_id または project_assignments のうちちょうど一方を指定する必要があります。既存のアカウントでアクセスを保持するには、両方を省略します。プロジェクトローカルアカウントでは project_scope と任意の project_role_ids を使用します。アカウントを削除する前に、関連するすべての API キーを削除してください。無効なアカウントは、メタデータまたは権限を編集する前に有効化する必要があります。キーを作成または更新する前に、別の apply で有効化してください。 | Cloud"
sidebar_position: 21
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_service_account（リソース）

組織またはプロジェクトローカルのサービスアカウントを、そのすべてのロールとプロジェクト割り当てを含めて管理します。組織アカウントを作成するには、org_role_id または project_assignments のうちちょうど一方を指定する必要があります。既存のアカウントでアクセスを保持するには、両方を省略します。プロジェクトローカルアカウントでは project_scope と任意の project_role_ids を使用します。アカウントを削除する前に、関連するすべての API キーを削除してください。無効なアカウントは、メタデータまたは権限を編集する前に有効化する必要があります。キーを作成または更新する前に、別の apply で有効化してください。

## 使用例\{#example-usage}

```terraform
# Organization account with project access.
resource "zillizcloud_service_account" "ingestion" {
  name        = "ingestion-service"
  description = "Production ingestion"
  project_assignments = {
    "proj-a" = ["r-project-writer"]
    "proj-b" = []
  }
}

# Organization account with one predefined organization role.
resource "zillizcloud_service_account" "organization" {
  name        = "billing-automation"
  org_role_id = "r-billing-admin"
}

# Project-local account. Its owning project cannot be changed in place.
resource "zillizcloud_service_account" "project" {
  name             = "project-automation"
  project_scope    = "proj-a"
  project_role_ids = ["r-project-writer"]
}
```

## Schema\{#schema}

- `create_time` (文字列) **読み取り専用**\
    UTC の ISO 8601 形式の作成時刻。
- `created_by` (文字列) **読み取り専用**\
    作成者のメールアドレスまたは API キー ID。
- `creator_name` (文字列) **読み取り専用**\
    作成者の表示名。
- `description` (文字列)\
    説明。空文字列を指定するとクリアされます。
- `id` (文字列) **読み取り専用**\
    サービスアカウント ID。
- `name` (文字列) **必須**\
    一意のアカウント名。1～128 文字で、先頭および末尾に空白を含めないでください。
- `org_role_id` (文字列)\
    事前定義された Billing Admin または Org Owner ロール ID。project_assignments および project_scope と相互排他です。すべてのアクセスをクリアするには、このフィールドを省略し、project_assignments = \{\} に設定します。
- `project_assignments` (マップ of セット of 文字列)\
    組織アカウントのプロジェクト ID からプロジェクトロール ID のセットへの完全なマップ。ロールのないプロジェクトを割り当てるには空のセットを使用するか、割り当てなしには \{\} を使用します。マップエントリを削除すると、そのプロジェクトの割り当てが解除されます。org_role_id および project_scope と相互排他です。
- `project_role_ids` (セット of 文字列)\
    プロジェクトローカルアカウントの project_scope 内の完全なロール ID セット。このフィールドを省略すると、既存のロールが保持されるか、作成時にロールが付与されません。ロールをクリアするには [] を使用します。
- `project_scope` (文字列)\
    プロジェクトローカルアカウントの所有プロジェクト ID。組織アカウントの場合は省略します。変更するとアカウントが置き換えられます。
- `status` (文字列)\
    アカウントステータス: active または disable。新しいアカウントは active である必要があります。既存のアカウントを無効にするには、後続の apply で disable にします。無効にすると、関連するすべてのキーが使用できなくなります。
- `sync_pending` (ブール値) **読み取り専用**\
    失敗したステータスまたは権限の書き込みがまだ同期を必要とするかどうか。後続の apply で保留中の操作を再試行します。

## インポート\{#import}

次の構文を使用してインポートできます：

```shell
terraform import zillizcloud_service_account.ingestion sa-example
```