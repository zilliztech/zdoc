---
title: "zillizcloud_customer_managed_encryption_key（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_customer_managed_encryption_key
sidebar_label: "zillizcloud_customer_managed_encryption_key"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "customerManagedEncryptionKeys REST API を使用して、カスタマー管理の暗号化キーを登録します。プロジェクト、リージョン、キー、またはアイデンティティを変更すると、登録が置換されます。このリソースは、クラウド KMS キー、IAM ロール、またはアプリケーションを作成または削除しません。登録を破棄する前に、クラスターの関連付けを削除してください。インポートには統合 ID を使用します。 | Cloud"
sidebar_position: 11
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_customer_managed_encryption_key（リソース）

customerManagedEncryptionKeys REST API を使用して、カスタマー管理の暗号化キーを登録します。プロジェクト、リージョン、キー、またはアイデンティティを変更すると、登録が置換されます。このリソースは、クラウド KMS キー、IAM ロール、またはアプリケーションを作成または削除しません。登録を破棄する前に、クラスターの関連付けを削除してください。インポートには統合 ID を使用します。

## 使用例\{#example-usage}

```terraform
# Choose the registration for your cloud. Configure cloud-side permissions first.
resource "zillizcloud_customer_managed_encryption_key" "aws" {
  project_id     = "proj-example"
  region_id      = "aws-us-west-2"
  key_identifier = "arn:aws:kms:us-west-2:123456789012:key/12345678-1234-1234-1234-123456789012"
  external_cred = {
    role_arn = "arn:aws:iam::123456789012:role/zilliz-cmek"
    # Omit external_id to use the project's External ID, or set an owned value.
  }
}

resource "zillizcloud_customer_managed_encryption_key" "gcp" {
  project_id     = "proj-example"
  region_id      = "gcp-us-west1"
  key_identifier = "projects/key-project/locations/us-west1/keyRings/example/cryptoKeys/example"
  external_cred = {
    # Use the identity returned by the authorization materials resource.
    gcp_project_id        = "identity-project"
    service_account_email = "cmek@identity-project.iam.gserviceaccount.com"
  }
}

resource "zillizcloud_customer_managed_encryption_key" "azure" {
  project_id     = "proj-example"
  region_id      = "az-eastus"
  key_identifier = "https://example.vault.azure.net/keys/example"
  external_cred = {
    client_id = "11111111-1111-1111-1111-111111111111"
    tenant_id = "22222222-2222-2222-2222-222222222222"
  }
}
```

## Schema\{#schema}

- `create_time` (文字列) **読み取り専用**\
    API から返される場合の、UTC ISO 8601 形式の作成時刻。
- `external_cred` (属性) **必須**\
    クラウド ID。AWS は role_arn と任意の external_id を使用します。GCP は gcp_project_id と service_account_email を使用します。Azure は client_id と tenant_id を使用します。1 つのクラウドのフィールドのみを設定してください。
    - `client_id` (文字列)\
        Azure アプリケーションのクライアント ID。
    - `external_id` (文字列)\
        AWS ロール信頼ポリシーの External ID。登録時に省略すると、API はプロジェクトの External ID を使用します。以前に設定した値を削除しても、リソースが置き換えられない限り、既存の状態値が保持されます。
    - `gcp_project_id` (文字列)\
        準備されたサービス アカウントを含む GCP プロジェクト。
    - `role_arn` (文字列)\
        AWS IAM ロール ARN。
    - `service_account_email` (文字列)\
        認可マテリアルで返される、準備済みの GCP サービス アカウントのメールアドレス。
    - `tenant_id` (文字列)\
        Azure テナント ID。
- `id` (文字列) **読み取り専用**\
    CMEK 統合 ID。
- `key_identifier` (文字列) **必須**\
    AWS KMS キー ARN、GCP CryptoKey リソース名、またはバージョンなしの Azure Key Vault キー URL (https://\<vault-name>.vault.azure.net/keys/\<key-name>)。
- `message` (文字列) **読み取り専用**\
    可用性の説明。利用可能な場合は空です。
- `project_id` (文字列) **必須**\
    所有する Zilliz Cloud プロジェクト ID。
- `region_id` (文字列) **必須**\
    Zilliz Cloud のリージョン ID: aws-...、gcp-...、または az-...。同じ API は、サーバー側の可用性と権限に応じて、SaaS プロジェクトと BYOC プロジェクトをサポートします。
- `related_clusters` (属性 リスト) **読み取り専用**\
    登録に関連付けられたクラスター。
    - `cluster_id` (文字列) **読み取り専用**\
        クラスター ID。
    - `cluster_name` (文字列) **読み取り専用**\
        クラスター名。
- `status` (文字列) **読み取り専用**\
    キーの可用性: AVAILABLE、UNAVAILABLE、または UNKNOWN。利用不可のキーも管理対象のままです。

## インポート\{#import}

次の構文を使用してインポートできます：

```shell
terraform import zillizcloud_customer_managed_encryption_key.example kms-example
```