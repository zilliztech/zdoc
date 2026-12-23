---
title: "zillizcloud_customer_managed_encryption_keys（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_customer_managed_encryption_keys
sidebar_label: "zillizcloud_customer_managed_encryption_keys"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "アクセス可能なカスタマー管理暗号化キーの登録を一覧表示します。利用できないキーも含まれます。内部で全ページを取得します。削除された登録は除外されます。 | Cloud"
sidebar_position: 36
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_customer_managed_encryption_keys（データソース）

アクセス可能なカスタマー管理暗号化キーの登録を一覧表示します。利用できないキーも含まれます。内部で全ページを取得します。削除された登録は除外されます。

## 使用例\{#example-usage}

```terraform
data "zillizcloud_customer_managed_encryption_keys" "example" {
  project_id = "proj-example"
  # Omit region_id to list all accessible regions in this project.
  region_id = "aws-us-west-2"
}

output "registrations" {
  value = data.zillizcloud_customer_managed_encryption_keys.example.customer_managed_encryption_keys
}
output "total" {
  value = data.zillizcloud_customer_managed_encryption_keys.example.total
}
```

## Schema\{#schema}

- `customer_managed_encryption_keys` (属性 リスト) **読み取り専用**\
    すべてのページにわたる一致する登録。
    - `create_time` (文字列) **読み取り専用**\
        API から返される場合の、UTC ISO 8601 形式の作成時刻。
    - `external_cred` (属性) **読み取り専用**\
        クラウド ID。AWS は role_arn とオプションの external_id を使用します。GCP は gcp_project_id と service_account_email を使用します。Azure は client_id と tenant_id を使用します。
        - `client_id` (文字列) **読み取り専用**\
            Azure アプリケーションのクライアント ID。
        - `external_id` (文字列) **読み取り専用**\
            AWS ロール信頼の External ID。
        - `gcp_project_id` (文字列) **読み取り専用**\
            準備済みのサービスアカウントが含まれる GCP プロジェクト。
        - `role_arn` (文字列) **読み取り専用**\
            AWS IAM ロール ARN。
        - `service_account_email` (文字列) **読み取り専用**\
            準備済みの GCP サービスアカウントのメールアドレス。
        - `tenant_id` (文字列) **読み取り専用**\
            Azure テナント ID。
    - `integration_id` (文字列) **読み取り専用**\
        CMEK 統合 ID。
    - `key_identifier` (文字列) **読み取り専用**\
        Cloud KMS キー識別子。
    - `message` (文字列) **読み取り専用**\
        利用可否の説明。利用可能な場合は空です。
    - `region_id` (文字列) **読み取り専用**\
        Zilliz Cloud リージョン ID。
    - `status` (文字列) **読み取り専用**\
        キーの利用可否: AVAILABLE、UNAVAILABLE、または UNKNOWN。
- `project_id` (文字列) **必須**\
    Zilliz Cloud プロジェクト ID。
- `region_id` (文字列)\
    オプションの Zilliz Cloud リージョンフィルター。
- `total` (数値) **読み取り専用**\
    一致する登録の数 (REST カウント)。