---
title: "zillizcloud_customer_managed_encryption_key（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_customer_managed_encryption_key
sidebar_label: "zillizcloud_customer_managed_encryption_key"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "統合 ID でカスタマー管理暗号化キーの登録を読み取ります。利用できないキーも含まれます。 | Cloud"
sidebar_position: 34
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_customer_managed_encryption_key（データソース）

統合 ID でカスタマー管理暗号化キーの登録を読み取ります。利用できないキーも含まれます。

## 使用例\{#example-usage}

```terraform
data "zillizcloud_customer_managed_encryption_key" "example" {
  id = "kms-example"
}

output "key_status" {
  value = data.zillizcloud_customer_managed_encryption_key.example.status
}
output "associated_clusters" {
  value = data.zillizcloud_customer_managed_encryption_key.example.related_clusters
}
```

## Schema\{#schema}

- `create_time` (文字列) **読み取り専用**\
    API から返される作成日時（UTC、ISO 8601 形式）。
- `external_cred` (属性) **読み取り専用**\
    クラウド ID。AWS では role_arn とオプションの external_id を使用し、GCP では gcp_project_id と service_account_email を使用し、Azure では client_id と tenant_id を使用します。
    - `client_id` (文字列) **読み取り専用**\
        Azure アプリケーションのクライアント ID。
    - `external_id` (文字列) **読み取り専用**\
        AWS ロール信頼の External ID。
    - `gcp_project_id` (文字列) **読み取り専用**\
        準備済みのサービスアカウントを含む GCP プロジェクト。
    - `role_arn` (文字列) **読み取り専用**\
        AWS IAM ロール ARN。
    - `service_account_email` (文字列) **読み取り専用**\
        準備済みの GCP サービスアカウントのメールアドレス。
    - `tenant_id` (文字列) **読み取り専用**\
        Azure テナント ID。
- `id` (文字列) **必須**\
    CMEK 統合 ID。
- `key_identifier` (文字列) **読み取り専用**\
    Cloud KMS キー識別子。
- `message` (文字列) **読み取り専用**\
    利用可能性の説明。利用可能な場合は空です。
- `project_id` (文字列) **読み取り専用**\
    所有する Zilliz Cloud プロジェクト ID。
- `region_id` (文字列) **読み取り専用**\
    Zilliz Cloud リージョン ID。
- `related_clusters` (属性 リスト) **読み取り専用**\
    関連するクラスター。
    - `cluster_id` (文字列) **読み取り専用**\
        クラスタ ID。
    - `cluster_name` (文字列) **読み取り専用**\
        クラスタ名。
- `status` (文字列) **読み取り専用**\
    キーの可用性: AVAILABLE、UNAVAILABLE、または UNKNOWN。