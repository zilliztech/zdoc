---
title: "zillizcloud_customer_managed_encryption_key_validation（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_customer_managed_encryption_key_validation
sidebar_label: "zillizcloud_customer_managed_encryption_key_validation"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "既存のクラウドキーと ID を登録せずに検証します。検証が完了して不合格の場合、success=false とメッセージを返します。API リクエストの失敗は Terraform の診断を生成します。成功を必須にするには、ライフサイクルの postcondition を使用してください。 | Cloud"
sidebar_position: 35
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_customer_managed_encryption_key_validation（データソース）

既存のクラウドキーと ID を登録せずに検証します。検証が完了して不合格の場合、success=false とメッセージを返します。API リクエストの失敗は Terraform の診断を生成します。成功を必須にするには、ライフサイクルの postcondition を使用してください。

## 使用例\{#example-usage}

```terraform
data "zillizcloud_customer_managed_encryption_key_validation" "example" {
  project_id     = "proj-example"
  region_id      = "aws-us-west-2"
  key_identifier = "arn:aws:kms:us-west-2:123456789012:key/12345678-1234-1234-1234-123456789012"
  external_cred = {
    role_arn = "arn:aws:iam::123456789012:role/zilliz-cmek"
  }

  lifecycle {
    postcondition {
      condition     = self.success
      error_message = self.message
    }
  }
}
```

## Schema\{#schema}

- `external_cred` (属性) **必須**\
    クラウド ID。AWS では role_arn とオプションの external_id を使用し、GCP では gcp_project_id と service_account_email を使用し、Azure では client_id と tenant_id を使用します。
    - `client_id` (文字列)\
        Azure アプリケーションのクライアント ID。
    - `external_id` (文字列)\
        AWS ロール信頼ポリシーの External ID。検証では任意です。
    - `gcp_project_id` (文字列)\
        準備済みのサービスアカウントを含む GCP プロジェクト。
    - `role_arn` (文字列)\
        AWS IAM ロール ARN。
    - `service_account_email` (文字列)\
        準備済みの GCP サービスアカウントのメールアドレス。
    - `tenant_id` (文字列)\
        Azure テナント ID。
- `key_identifier` (文字列) **必須**\
    AWS KMS キー ARN、GCP CryptoKey リソース名、またはバージョンレスの Azure Key Vault キー URL (https://\<vault-name>.vault.azure.net/keys/\<key-name>)。
- `message` (文字列) **読み取り専用**\
    検証の説明。成功時は空です。
- `project_id` (文字列) **必須**\
    Zilliz Cloud プロジェクト ID。
- `region_id` (文字列) **必須**\
    Zilliz Cloud リージョン ID: aws-...、gcp-...、または az-....
- `success` (ブール値) **読み取り専用**\
    検証が成功したかどうか。