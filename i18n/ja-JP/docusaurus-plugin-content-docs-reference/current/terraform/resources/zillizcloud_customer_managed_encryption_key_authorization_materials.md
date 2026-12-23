---
title: "zillizcloud_customer_managed_encryption_key_authorization_materials（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_customer_managed_encryption_key_authorization_materials
sidebar_label: "zillizcloud_customer_managed_encryption_key_authorization_materials"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Apply 時に CMEK 認可マテリアルを準備します。GCP は共有サービス アカウントを作成または再利用する場合があります。Plan とリフレッシュでは、準備 API を呼び出さずに保存済みのマテリアルを保持します。キーを登録する前に、返された信頼ポリシー、GCP の推奨ロール、または Azure フェデレーションをクラウドで構成してください。Destroy は Terraform 状態のみを削除し、クラウドの権限を失効させたり、共有サービス アカウントを削除したりしません。プラットフォームのアイデンティティ変更後にマテリアルを再生成するには、terraform apply -replace を使用します。API にマテリアルの参照エンドポイントがないため、インポートは使用できません。 | Cloud"
sidebar_position: 12
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_customer_managed_encryption_key_authorization_materials（リソース）

Apply 時に CMEK 認可マテリアルを準備します。GCP は共有サービス アカウントを作成または再利用する場合があります。Plan とリフレッシュでは、準備 API を呼び出さずに保存済みのマテリアルを保持します。キーを登録する前に、返された信頼ポリシー、GCP の推奨ロール、または Azure フェデレーションをクラウドで構成してください。Destroy は Terraform 状態のみを削除し、クラウドの権限を失効させたり、共有サービス アカウントを削除したりしません。プラットフォームのアイデンティティ変更後にマテリアルを再生成するには、terraform apply -replace を使用します。API にマテリアルの参照エンドポイントがないため、インポートは使用できません。

## 使用例\{#example-usage}

```terraform
# Choose the preparation resource for your cloud. Materials are generated at apply.
resource "zillizcloud_customer_managed_encryption_key_authorization_materials" "aws" {
  project_id     = "proj-example"
  region_id      = "aws-us-west-2"
  key_identifier = "arn:aws:kms:us-west-2:123456789012:key/12345678-1234-1234-1234-123456789012"
}

output "aws_trust_policy" {
  value = zillizcloud_customer_managed_encryption_key_authorization_materials.aws.trust_policy
}
output "aws_iam_policy" {
  value = zillizcloud_customer_managed_encryption_key_authorization_materials.aws.iam_policy
}
output "aws_external_id" {
  value = zillizcloud_customer_managed_encryption_key_authorization_materials.aws.external_id
}

resource "zillizcloud_customer_managed_encryption_key_authorization_materials" "gcp" {
  project_id = "proj-example"
  region_id  = "gcp-us-west1"
}

output "gcp_service_account" {
  value = zillizcloud_customer_managed_encryption_key_authorization_materials.gcp.google_cloud_service_account
}
output "gcp_identity_project" {
  value = zillizcloud_customer_managed_encryption_key_authorization_materials.gcp.gcp_project_id
}
# Grant the backend-recommended roles to this service account on the CryptoKey.
# Older snapshots have null recommended_roles; create or explicitly replace the
# materials resource to retrieve current guidance. Plan/refresh never prepare it.
output "gcp_recommended_roles" {
  value = zillizcloud_customer_managed_encryption_key_authorization_materials.gcp.recommended_roles
}

resource "zillizcloud_customer_managed_encryption_key_authorization_materials" "azure" {
  project_id = "proj-example"
  region_id  = "az-eastus"
}

output "azure_federation" {
  value = zillizcloud_customer_managed_encryption_key_authorization_materials.azure.credential
}
```

## Schema\{#schema}

- `credential` (属性) **読み取り専用**\
    Azure ワークロード ID フェデレーション設定。
    - `cluster_issuer_url` (文字列) **読み取り専用**\
        OIDC 発行元 URL。
    - `namespace` (文字列) **読み取り専用**\
        Kubernetes 名前空間。
    - `service_account_name` (文字列) **読み取り専用**\
        Kubernetes サービスアカウント名。
- `external_cred` (属性)\
    クラウド ID。AWS は role_arn と任意の external_id を使用します。GCP は gcp_project_id と service_account_email を使用します。Azure は client_id と tenant_id を使用します。1 つのクラウドのフィールドのみを設定してください。
    - `client_id` (文字列)\
        Azure アプリケーションのクライアント ID。
    - `external_id` (文字列)\
        生成された信頼ポリシーに埋め込む、任意の AWS ロール信頼 External ID。
    - `gcp_project_id` (文字列)\
        準備済みのサービスアカウントを含む GCP プロジェクト。
    - `role_arn` (文字列)\
        AWS IAM ロール ARN。
    - `service_account_email` (文字列)\
        認可マテリアルによって返された、準備済みの GCP サービスアカウントのメールアドレス。
    - `tenant_id` (文字列)\
        Azure テナント ID。
- `external_id` (文字列) **読み取り専用**\
    AWS ロール信頼 External ID。
- `gcp_project_id` (文字列) **読み取り専用**\
    準備済みのサービスアカウントを含む GCP プロジェクト。
- `google_cloud_service_account` (文字列) **読み取り専用**\
    準備済みの GCP サービス アカウントのメールアドレス。
- `iam_policy` (文字列) **読み取り専用**\
    key_identifier が指定された場合に返される AWS IAM ポリシーの JSON。
- `id` (文字列) **読み取り専用**\
    ローカルマテリアルのスコープ: プロジェクト ID / リージョン ID。
- `key_identifier` (文字列)\
    オプションのクラウド キー識別子（Azure の場合はバージョンなし URL）。AWS で指定すると、キー スコープの IAM ポリシーが返されます。
- `permission` (リスト of 文字列) **読み取り専用**\
    互換性のために保持されている非推奨の GCP 権限スナップショット。新しく準備されたマテリアルでは null です。代わりに recommended_roles を使用してください。
- `project_id` (文字列) **必須**\
    Zilliz Cloud プロジェクト ID。
- `recommended_roles` (リスト of 文字列) **読み取り専用**\
    API から返される推奨 GCP IAM ロール。対象の CryptoKey で google_cloud_service_account に付与します。AWS/Azure および以前に保存されたマテリアルでは null です。最新のガイダンスを取得するには、materials リソースを置き換えてください。
- `region_id` (文字列) **必須**\
    Zilliz Cloud リージョン ID: aws-...、gcp-...、または az-...。
- `trust_policy` (文字列) **読み取り専用**\
    AWS ロールの信頼ポリシー JSON。
- `zilliz_account` (文字列) **読み取り専用**\
    AWS Zilliz アカウント ID または IAM プリンシパル ARN。