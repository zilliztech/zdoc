---
title: "zillizcloud_byoc_i_project（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_byoc_i_project
sidebar_label: "zillizcloud_byoc_i_project"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Bring-Your-Own-Cloud オペレータープロジェクトを管理するための BYOC-I プロジェクトリソースです。 | Cloud"
sidebar_position: 3
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_i_project（リソース）

Bring-Your-Own-Cloud オペレータープロジェクトを管理するための BYOC-I プロジェクトリソースです。

## 使用例\{#example-usage}

```terraform
terraform {
  required_providers {
    zillizcloud = {
      source = "zilliztech/zillizcloud"
    }
  }
}

provider "zillizcloud" {
}




resource "zillizcloud_byoc_i_project_settings" "this" {

  cloud_provider = "aws"
  region         = "aws-us-west-2"
  project_name   = "byoc-zilliz-test"

  instances = {
    core = {
      vm    = "m6i.2xlarge"
      count = 3
    }

    fundamental = {
      vm        = "m6i.2xlarge"
      min_count = 1
      max_count = 1
    }

    search = {
      vm        = "m6id.4xlarge"
      min_count = 1
      max_count = 1
    }

    index = {
      vm        = "m6i.2xlarge"
      min_count = 2
      max_count = 2
    }

    auto_scaling = true
    arch         = "X86"
  }

}


resource "zillizcloud_byoc_i_project_agent" "this" {
  project_id    = zillizcloud_byoc_i_project_settings.this.project_id
  data_plane_id = zillizcloud_byoc_i_project_settings.this.data_plane_id
}

resource "zillizcloud_byoc_i_project" "this" {

  lifecycle {
    ignore_changes = [data_plane_id, project_id, aws, ext_config]
  }

  data_plane_id = zillizcloud_byoc_i_project_settings.this.data_plane_id
  project_id    = zillizcloud_byoc_i_project_settings.this.project_id

  aws = {

    region = "aws-us-west-2"

    network = {
      vpc_id = "vpc-0a9a08f81e27c2b69"

      subnet_ids         = ["subnet-0d352e35a68f2f7c7", "subnet-03d0d894d05e0b87b", "subnet-08cf896411a229c8e"]
      security_group_ids = ["sg-02f41431f91303644"]
      vpc_endpoint_id    = "vpce-12345678"
    }

    role_arn = {
      storage       = "arn:aws:iam::999999999999:role/zilliz-stack-17d586-ZillizStorageRole-1jSYHHFWhGkz"
      eks           = "arn:aws:iam::999999999999:role/zilliz-stack-17d586-ZillizEKSRole-D27XZP0XK5do"
      cross_account = "arn:aws:iam::999999999999:role/zilliz-stack-17d586-ZillizBootstrapRole-DAyuQSLZEN9g"
    }

    storage = {
      bucket_id = "zilliz-s3-0af21b"
    }

  }

  depends_on = [zillizcloud_byoc_i_project_settings.this, zillizcloud_byoc_i_project_agent.this]
}
```

## Schema\{#schema}

- `ali` (属性)\
    BYOC-I 用の顧客所有の Aliyun ACK リソース。Aliyun 登録バックエンドが必要です。
    - `account_id` (文字列) **必須**\
        アカウント ID
    - `ack_cluster_id` (文字列) **必須**\
        ack クラスター ID
    - `bucket_id` (文字列) **必須**\
        バケット ID
    - `endpoint_id` (文字列)\
        エンドポイント ID
    - `maintenance_role_arn` (文字列) **必須**\
        メンテナンスロール ARN
    - `node_role_arn` (文字列) **必須**\
        ノードロール ARN
    - `oidc_provider_arn` (文字列) **必須**\
        OIDC プロバイダー ARN
    - `region` (文字列) **必須**\
        リージョン
    - `security_group_ids` (セット of 文字列) **必須**\
        セキュリティグループ ID
    - `storage_role_arn` (文字列) **必須**\
        ストレージロール ARN
    - `vpc_id` (文字列) **必須**\
        VPC ID
    - `vswitch_ids` (セット of 文字列) **必須**\
        vSwitch ID
    - `zones` (セット of 文字列) **必須**\
        ゾーン
- `aws` (属性)\
    BYOC プロジェクトの AWS 設定
    - `cse` (属性)\
        AWS KMS 暗号化のための CSE（クライアント側暗号化）設定
        - `aws_cse_role_arn` (文字列)\
            クライアント側暗号化操作の AWS IAM ロール ARN
        - `default_aws_cse_key_arn` (文字列)\
            クライアント側暗号化のデフォルト AWS KMS キー ARN
        - `external_id` (文字列)\
            クロスアカウント KMS キーアクセス用の外部 ID
    - `network` (属性) **必須**\
        ネットワーク設定
        - `security_group_ids` (セット of 文字列) **必須**\
            セキュリティグループ ID のリスト
        - `subnet_ids` (セット of 文字列) **必須**\
            サブネット ID のリスト
        - `vpc_endpoint_id` (文字列)\
            VPC エンドポイント ID
        - `vpc_id` (文字列) **必須**\
            VPC ID
    - `region` (文字列) **必須**\
        AWS リージョン
    - `role_arn` (属性) **必須**\
        ロール ARN 設定
        - `cross_account` (文字列) **必須**\
            クロスアカウントロール ARN
        - `eks` (文字列) **必須**\
            EKS ロール ARN
        - `storage` (文字列) **必須**\
            ストレージロールの ARN
    - `storage` (属性) **必須**\
        ストレージ設定
        - `bucket_id` (文字列) **必須**\
            ストレージバケット ID
- `azure` (属性)\
    BYOC プロジェクトの Azure 設定
    - `cse` (属性)\
        既存の Azure AES Key Vault キーと専用のユーザー割り当てマネージド ID を使用する、オプションの Milvus クライアント側暗号化。ID はキーへのアクセス権限が付与され、DataPlane ワークロードから信頼されている必要があります。
        - `default_key_identifier` (文字列) **必須**\
            バージョン指定なしの既存 Azure AES Key Vault キー URL。たとえば https://customer-kms.vault.azure.net/keys/cmek-key を指定します。encrypt、decrypt、get の権限が必要です。RSA および Managed HSM はサポートされていません。
        - `identity` (属性) **必須**\
            CMEK 用の専用ユーザー割り当てマネージド ID。ストレージ用 ID とは別です。
            - `client_id` (文字列) **必須**\
                CMEK ID のアプリケーション（クライアント）ID。
            - `principal_id` (文字列) **必須**\
                CMEK ID のプリンシパル（オブジェクト）ID。
            - `resource_id` (文字列) **必須**\
                CMEK ユーザー割り当てマネージド ID の Azure リソース ID。
        - `tenant_id` (文字列) **必須**\
            専用 CMEK ID の Microsoft Entra テナント ID。
    - `identity` (属性) **必須**\
        ID 設定
        - `kubelet` (属性) **必須**\
            Kubelet ID 設定
            - `client_id` (文字列) **必須**\
                クライアント ID
            - `principal_id` (文字列) **必須**\
                プリンシパル ID
            - `resource_id` (文字列) **必須**\
                リソース ID
        - `maintenance` (属性) **必須**\
            メンテナンス ID 設定
            - `client_id` (文字列) **必須**\
                クライアント ID
            - `principal_id` (文字列) **必須**\
                プリンシパル ID
            - `resource_id` (文字列) **必須**\
                リソース ID
        - `storages` (属性 セット) **必須**\
            ストレージ ID 設定（ちょうど 10 項目が必要）
            - `client_id` (文字列) **必須**\
                マネージド ID のクライアント ID
            - `principal_id` (文字列) **必須**\
                マネージド ID のプリンシパル ID
            - `resource_id` (文字列) **必須**\
                マネージド ID のリソース ID
    - `network` (属性) **必須**\
        ネットワーク設定
        - `nsg_ids` (セット of 文字列) **必須**\
            ネットワークセキュリティグループ ID のリスト
        - `private_endpoint_id` (文字列)\
            プライベートエンドポイント ID
        - `subnet_ids` (セット of 文字列) **必須**\
            サブネット ID のリスト
        - `vnet_id` (文字列) **必須**\
            仮想ネットワーク ID
    - `region` (文字列) **必須**\
        Azure リージョン
    - `storage` (属性) **必須**\
        ストレージ設定
        - `container_name` (文字列) **必須**\
            ストレージコンテナ名
        - `storage_account_name` (文字列) **必須**\
            ストレージアカウント名
- `data_plane_id` (文字列) **必須**\
    データプレーンのID
- `ext_config` (文字列)\
    外部設定
- `gcp` (属性)\
    BYOC プロジェクトの GCP 設定
    - `cse` (属性)\
        オプションの Milvus CMEK 設定。専用の GCP サービスアカウントを使用します。DataPlane のワークロード ID に、そのサービスアカウントのなりすましを許可する必要があります。
        - `default_key_name` (文字列) **必須**\
            ブートストラップ中に検証および登録するリージョン別の CryptoKey リソース名。個々のクラスターは引き続き CMEK にオプトインする必要があります。
        - `service_account_email` (文字列) **必須**\
            BYOC プロジェクト内の専用 GCP CSE サービスアカウントのメールアドレス。
    - `gke` (属性) **必須**\
        GKE クラスター設定
        - `cluster_name` (文字列) **必須**\
            GKE クラスター名
        - `zones` (セット of 文字列) **必須**\
            GKE ノードロケーション
    - `identity` (属性) **必須**\
        GCP サービスアカウント設定
        - `gke_node_sa` (文字列) **必須**\
            GKE ノードサービスアカウントのメールアドレス
        - `management_sa` (文字列) **必須**\
            メンテナンスサービスアカウントのメールアドレス
        - `storage_sa` (文字列) **必須**\
            ストレージサービスアカウントのメールアドレス
    - `network` (属性) **必須**\
        GCP ネットワーク設定
        - `lb_subnet_name` (文字列) **必須**\
            リージョン管理プロキシロードバランサのサブネット名
        - `pod_subnet_name` (文字列) **必須**\
            Pod セカンダリ範囲名
        - `primary_subnet_name` (文字列) **必須**\
            プライマリサブネット名
        - `psc_endpoint_ip` (文字列)\
            Private Service Connect エンドポイント IP
        - `service_subnet_name` (文字列) **必須**\
            サービスのセカンダリレンジ名
        - `vpc_name` (文字列) **必須**\
            VPCネットワーク名
    - `project_id` (文字列) **必須**\
        顧客のGCPプロジェクトID
    - `region` (文字列) **必須**\
        GCPリージョン
    - `storage` (属性) **必須**\
        GCPストレージ設定
        - `bucket_id` (文字列) **必須**\
            GCSバケットID
- `id` (文字列) **読み取り専用**\
    プロジェクト識別子
- `project_id` (文字列) **必須**\
    プロジェクトのID
- `status` (数値) **読み取り専用**\
    BYOCプロジェクトのステータス
- `timeouts` (ブロック)
    - `create` (文字列)\
        数値と単位サフィックスで構成され、"30s"や"2h45m"のように[durationとして解析](https://pkg.go.dev/time#ParseDuration)できる文字列です。有効な時間単位は"s"（秒）、"m"（分）、"h"（時間）です。
    - `delete` (文字列)\
        数字と単位の接尾辞からなる、[期間として解析可能](https://pkg.go.dev/time#ParseDuration)な文字列です（例: "30s" や "2h45m"）。有効な時間単位は "s"（秒）、"m"（分）、"h"（時間）です。Delete 操作のタイムアウトを設定できるのは、破棄操作の前に変更が state に保存されている場合に限ります。
    - `update` (文字列)\
        数字と単位の接尾辞からなる、[期間として解析可能](https://pkg.go.dev/time#ParseDuration)な文字列です（例: "30s" や "2h45m"）。有効な時間単位は "s"（秒）、"m"（分）、"h"（時間）です。