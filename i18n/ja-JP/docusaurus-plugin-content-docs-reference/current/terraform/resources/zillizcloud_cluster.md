---
title: "zillizcloud_cluster（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_cluster
sidebar_label: "zillizcloud_cluster"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "クラスターリソースです。'plan'、'cu_size'、'cu_type' が指定されていない場合は無料クラスターが作成されます。 | Cloud"
sidebar_position: 7
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_cluster（リソース）

クラスターリソースです。'plan'、'cu_size'、'cu_type' が指定されていない場合は無料クラスターが作成されます。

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

data "zillizcloud_project" "default" {
  # Fetching the default project information to be used in cluster provisioning
}

resource "zillizcloud_cluster" "free_plan_cluster" {
  cluster_name = "Cluster-01"                        # The name of the cluster
  plan         = "Free"                              # The service plan for the cluster The name of the cluster
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}

resource "zillizcloud_cluster" "serverless_plan_cluster" {
  cluster_name = "Cluster-02"                        # The name of the cluster
  plan         = "Serverless"                        # The service plan for the cluster# The name of the cluster
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}


resource "zillizcloud_cluster" "standard_plan_cluster" {
  cluster_name = "Cluster-03"                        # The name of the cluster
  region_id    = "aws-us-east-2"                     # The region where the cluster will be deployed
  plan         = "Standard"                          # The service plan for the cluster
  cu_size      = 1                                   # The size of the compute unit
  cu_type      = "Performance-optimized"             # The type of compute unit, optimized for performance
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}


resource "zillizcloud_cluster" "enterprise_plan_cluster" {
  cluster_name = "Cluster-04"                        # The name of the cluster
  region_id    = "aws-us-east-2"                     # The region where the cluster will be deployed
  plan         = "Enterprise"                        # The service plan for the cluster
  cu_size      = 1                                   # The size of the compute unit
  cu_type      = "Performance-optimized"             # The type of compute unit, optimized for performance
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}

# Choose a version offered in the target region at creation.
resource "zillizcloud_cluster" "versioned_cluster" {
  cluster_name = "Cluster-versioned"
  region_id    = "aws-us-east-2"
  plan         = "Enterprise"
  cu_type      = "Performance-optimized"
  cu_size      = 1
  project_id   = data.zillizcloud_project.default.id
  version = {
    milvus_version = "3.0.x"
    channel        = "PUBLIC_PREVIEW"
  }
}

# Create a cluster with CU autoscaling enabled from the start
resource "zillizcloud_cluster" "autoscaling_cluster" {
  cluster_name = "Cluster-05"
  region_id    = "aws-us-east-2"
  plan         = "Enterprise"
  cu_type      = "Performance-optimized"
  project_id   = data.zillizcloud_project.default.id
  cu_settings = {
    dynamic_scaling = {
      min = 2
      max = 8
    }
  }
}

# Create a cluster with both CU and replica autoscaling
resource "zillizcloud_cluster" "full_autoscaling_cluster" {
  cluster_name = "Cluster-06"
  region_id    = "aws-us-east-2"
  plan         = "Enterprise"
  cu_type      = "Performance-optimized"
  project_id   = data.zillizcloud_project.default.id
  cu_settings = {
    dynamic_scaling = {
      min = 2
      max = 8
    }
  }
  replica_settings = {
    dynamic_scaling = {
      min = 1
      max = 3
    }
  }
}

# Create a dedicated cluster and disable its public address.
# NOTE: disabling the public address requires a private link (Enterprise plan or
# higher). Private link setup is asynchronous: after registering a
# zillizcloud_private_endpoint, wait until the cluster's private_link_address is
# populated before setting public_address_enabled = false, otherwise the apply
# will fail with a clear error and you can simply re-apply a few minutes later.
resource "zillizcloud_cluster" "private_only_cluster" {
  cluster_name           = "Cluster-06"
  region_id              = "aws-us-east-2"
  plan                   = "Enterprise"
  cu_size                = 1
  cu_type                = "Performance-optimized"
  project_id             = data.zillizcloud_project.default.id
  public_address_enabled = false
}

# Use an AVAILABLE Azure CMEK integration registered in the target project and region.
# Its key_identifier must be a versionless URL: https://<vault>.vault.azure.net/keys/<key>.
variable "azure_cmek_integration_id" {
  type        = string
  description = "ID of an existing Azure CMEK integration."
}

variable "azure_cmek_cluster_version" {
  type = object({
    milvus_version = string
    channel        = string
  })
  description = "A Milvus version and channel supporting CMEK in the integration's region."
}

data "zillizcloud_customer_managed_encryption_key" "azure" {
  id = var.azure_cmek_integration_id

  lifecycle {
    postcondition {
      condition     = self.status == "AVAILABLE"
      error_message = "The Azure CMEK integration must be AVAILABLE before creating the cluster."
    }
  }
}

resource "zillizcloud_cluster" "azure_cmek_cluster" {
  cluster_name   = "Azure-CMEK-cluster"
  project_id     = data.zillizcloud_customer_managed_encryption_key.azure.project_id
  region_id      = data.zillizcloud_customer_managed_encryption_key.azure.region_id
  key_identifier = data.zillizcloud_customer_managed_encryption_key.azure.key_identifier
  plan           = "Enterprise"
  cu_size        = 1
  cu_type        = "Performance-optimized"
  version        = var.azure_cmek_cluster_version
}
```

## Schema\{#schema}

- `aws_cse_key_arn` (文字列)\
    key_identifier のレガシーエイリアスです。既存の構成と状態はすべてのクラウドで引き続きサポートされます。新しい構成では key_identifier を推奨します。両方のフィールドが設定されている場合は一致している必要があります。同じキーに対してフィールド名を切り替えてもクラスタは変更されません。有効なキーは作成後に変更できません。
- `bucket_info` (属性)\
    クラスタのバケット情報。BYOC クラスタでのみ使用されます。
    - `bucket_name` (文字列) **必須**\
        クラスタに使用するバケットの名前。
    - `prefix` (文字列)\
        クラスタに使用するバケット内のプレフィックス。指定しない場合、クラスタはバケットのルートディレクトリを使用します。
- `cluster_name` (文字列) **必須**\
    作成するクラスタの名前。32 文字以内の文字列です。
- `connect_address` (文字列) **読み取り専用**\
    クラスタへの接続に使用するエンドポイント。Free、Serverless、Dedicated クラスタの場合、これはインターネットから到達可能なパブリックエンドポイントです。BYOC クラスタの場合は、VPC 内の内部アドレスです。
- `create_time` (文字列) **読み取り専用**\
    クラスタが作成された時刻。
- `cu_settings` (属性)\
    クラスタのクエリ CU（コンピューティングユニット）のスケーリング設定。cu_settings と cu_size を同時に設定することはできません。
    - `dynamic_scaling` (属性)\
        クエリ CU（コンピューティングユニット）の動的スケーリング設定。
        - `max` (数値)\
            オートスケーリングのためのクエリ CU（コンピューティングユニット）の最大数。min 以上である必要があります。
        - `min` (数値)\
            オートスケーリングのためのクエリ CU（コンピューティングユニット）の最小数。1 以上である必要があります。
    - `schedule_scaling` (属性 リスト)\
        クエリ CU（コンピューティングユニット）のスケジュールスケーリング設定。cron 式を使用して、特定の時刻に CU スケーリングをスケジュールできます。
        - `cron` (文字列) **必須**\
            スケジュールスケーリングを実行するタイミングを定義する cron 式。
        - `target` (数値) **必須**\
            スケジュールスケーリングの対象となるクエリ CU（コンピューティングユニット）の数。1 以上である必要があります。
        - `timezone` (文字列)\
            cron 式のタイムゾーン。デフォルトは Etc/UTC です。
- `cu_size` (数値)\
    作成するクラスターに使用する CU のサイズ。1 から 256 までの整数です。
- `cu_type` (文字列)\
    作成する Zilliz Cloud クラスターに使用する CU のタイプ。使用可能なオプションは Performance-optimized、Capacity-optimized、Tiered-storage です。
- `description` (文字列) **読み取り専用**\
    クラスターに関するオプションの説明。
- `desired_status` (文字列)\
    クラスターの希望するステータス。指定可能な値は RUNNING と SUSPENDED です。デフォルトは RUNNING です。
- `id` (文字列) **読み取り専用**\
    クラスター識別子
- `key_identifier` (文字列)\
    専用クラスターの暗号化キー識別子: AWS KMS キー ARN、GCP CryptoKey リソース名、またはバージョンなしの Azure AES Key Vault キー URL。キーは、同じプロジェクトおよびリージョン内で AVAILABLE CMEK 統合として登録されている必要があります。SaaS および BYOC でサポートされます（バックエンドの適格性に応じる）。作成後は不変です。既存のクラスターのインプレース更新中にキーを保持するには、両方のキーフィールドを省略します。暗号化されたクラスターを置き換える場合（バージョンやプロジェクトの変更など）は、key_identifier を明示的に設定します（または暗号化されていない置換を作成する場合は ""）。レガシーの aws_cse_key_arn エイリアスは同じ値で state に保持されます。インポート時、クラスター API がキーを返す場合にのみキーを復元できます。
- `labels` (マップ of 文字列)\
    クラスターに割り当てるラベルのマップ。ラベルは、クラスターを整理および分類するために使用できるキーと値のペアです。
- `load_balancer_security_groups` (セット of 文字列)\
    クラスターのロードバランサーに関連付けるセキュリティグループ ID のセット。
- `milvus_version` (文字列) **読み取り専用**\
    クラスターによって現在報告されている Milvus バージョン系列。
- `password` (文字列) **読み取り専用**\
    デフォルトで生成されるクラスター ユーザーのパスワード。このパスワードは再度表示されないため、書き留めて安全に保管してください。
- `plan` (文字列)\
    Zilliz Cloud サービスのプラン階層。利用可能なオプションは Serverless、Standard、Enterprise です。
- `private_link_address` (文字列) **読み取り専用**\
    クラスターのプライベート エンドポイント。同じクラウド リージョン内の VPS がクラスターにアクセスできるように、プライベート リンクを設定できます。
- `project_id` (文字列) **必須**\
    クラスターを作成するプロジェクトの ID。
- `prompt` (文字列) **読み取り専用**\
    この操作が成功したことを示すステートメント。
- `public_address_enabled` (ブール値)\
    クラスタのパブリックアドレスを有効にするかどうか。省略した場合、プロバイダーは現在の値を管理せずに追跡します。新しいクラスタは API 側でデフォルトで有効になり、コンソールなどからの帯域外の変更は保持されます。値を宣言的に管理するには、明示的に設定してください。パブリックアドレスを持つのは専用（BYOC 以外）クラスタのみです。無効にすると、クラスタにはプライベートリンクアドレス経由でのみ到達できます。無効化には有効なプライベートリンク（Enterprise プラン以上）が必要です。プライベートリンクの設定は非同期であるため、新しく登録された `zillizcloud_private_endpoint` は、パブリックアドレスを無効にできるようになるまで数分かかる場合があります。この属性は BYOC クラスタには適用されません（BYOC クラスタにはパブリックアドレスがありません）。BYOC クラスタで設定するとエラーになります。
- `region_id` (文字列)\
    クラスタを作成するリージョンの ID。プロバイダーで region_id が設定されていない限り必須です。省略した場合、プロバイダーの region_id が使用されます。
- `replica` (数値)\
    クラスタのレプリカ数。省略した場合、API のデフォルト値/現在の値が使用されます。
- `replica_settings` (属性)\
    クラスタのクエリ CU レプリカスケーリング設定。replica_settings と replica を同時に設定することはできません。
    - `dynamic_scaling` (属性)\
        クエリ CU レプリカの動的スケーリング設定。
        - `max` (数値)\
            自動スケーリングのクエリ CU レプリカの最大数。min 以上である必要があります。
        - `min` (数値)\
            自動スケーリングのクエリ CU レプリカの最小数。1 以上である必要があります。
    - `schedule_scaling` (属性 リスト)\
        クエリ CU レプリカのスケジュールスケーリング設定。cron 式を使用して、特定の時刻にレプリカのスケーリングをスケジュールできます。
        - `cron` (文字列) **必須**\
            スケジュールスケーリングを実行するタイミングを定義する cron 式。
        - `target` (数値) **必須**\
            スケジュールスケーリングのクエリ CU レプリカの目標数。1 以上である必要があります。
        - `timezone` (文字列)\
            cron 式のタイムゾーン。デフォルトは Etc/UTC です。
- `status` (文字列)\
    クラスターの現在のステータス。指定可能な値は RUNNING、SUSPENDING、SUSPENDED、および RESUMING です。
- `timeouts` (ブロック)
    - `create` (文字列)\
        タイムアウトのデフォルトは 45 分です。数値と単位接尾辞からなる、[parsed as a duration](https://pkg.go.dev/time#ParseDuration) として解析可能な文字列を受け付けます（例: "30s" や "2h45m"）。有効な時間単位は "s"（秒）、"m"（分）、"h"（時間）です。
    - `update` (文字列)\
        タイムアウトのデフォルトは 30 分です。数値と単位接尾辞からなる、[parsed as a duration](https://pkg.go.dev/time#ParseDuration) として解析可能な文字列を受け付けます（例: "30s" や "2h45m"）。有効な時間単位は "s"（秒）、"m"（分）、"h"（時間）です。
- `username` (文字列) **読み取り専用**\
    デフォルトで生成されるクラスターユーザーの名前。
- `version` (属性)\
    Dedicated クラスターの作成時に選択する Milvus バージョン。既存のクラスターでこの選択を追加、削除、または変更すると、クラスターデータを削除する可能性がある置換が計画されます。保持すべき既存クラスターまたはインポート済みクラスターでは未設定のままにしてください。実行中のバージョンを変更するには、クラスターのアップグレードワークフローを使用してください。
    - `channel` (文字列) **必須**\
        選択した Milvus バージョンのチャネル。
    - `milvus_version` (文字列) **必須**\
        Milvus バージョン系列（例: `2.6.x`）。