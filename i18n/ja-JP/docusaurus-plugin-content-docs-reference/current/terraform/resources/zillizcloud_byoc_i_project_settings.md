---
title: "zillizcloud_byoc_i_project_settings（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_byoc_i_project_settings
sidebar_label: "zillizcloud_byoc_i_project_settings"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "プロジェクト設定を管理するための BYOC-I プロジェクト設定リソースです。 | Cloud"
sidebar_position: 5
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_i_project_settings（リソース）

プロジェクト設定を管理するための BYOC-I プロジェクト設定リソースです。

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

  private_link_enabled = true

}
```

## Schema\{#schema}

- `agent_bootstrap_required` (ブール値) **読み取り専用**\
    BYOC-I エージェントのブートストラップ VM を作成するかどうか。
- `cloud_provider` (文字列) **必須**\
    クラウドプロバイダー
- `data_plane_id` (文字列) **読み取り専用**\
    データプレーンのID
- `id` (文字列) **読み取り専用**\
    設定の識別子
- `instances` (属性) **必須**\
    インスタンスタイプの設定
    - `arch` (文字列)\
        アーキテクチャタイプ（X86またはARM）
    - `auto_scaling` (ブール値)\
        インスタンスの自動スケーリングを有効にする
    - `core` (属性) **必須**\
        コアVMの設定
        - `count` (数値) **必須**\
            コアVMインスタンス数
        - `vm` (文字列) **必須**\
            コア仮想マシンのインスタンスタイプ
    - `fundamental` (属性) **必須**\
        基本VMの設定
        - `max_count` (数値) **必須**\
            基本VMの最大インスタンス数
        - `min_count` (数値) **必須**\
            fundamental VM の最小インスタンス数
        - `vm` (文字列) **必須**\
            fundamental 仮想マシンのインスタンスタイプ
    - `index` (属性) **必須**\
        index VM の設定
        - `max_count` (数値) **必須**\
            index VM の最大インスタンス数
        - `min_count` (数値) **必須**\
            index VM の最小インスタンス数
        - `vm` (文字列) **必須**\
            index 仮想マシンのインスタンスタイプ
    - `search` (属性) **必須**\
        search VM の設定
        - `max_count` (数値) **必須**\
            search VM の最大インスタンス数
        - `min_count` (数値) **必須**\
            search VM の最小インスタンス数
        - `vm` (文字列) **必須**\
            search 仮想マシンのインスタンスタイプ
- `node_quotas` (属性) **読み取り専用**
    - `core` (属性) **読み取り専用**\
        VM 構成
        - `capacity_type` (文字列) **読み取り専用**\
            キャパシティタイプ（ON_DEMAND または SPOT）
        - `desired_size` (数値) **読み取り専用**\
            希望するインスタンス数
        - `disk_size` (数値) **読み取り専用**\
            ディスクサイズ（GB）
        - `instance_types` (文字列) **読み取り専用**\
            インスタンスタイプ
        - `max_size` (数値) **読み取り専用**\
            最大インスタンス数
        - `min_size` (数値) **読み取り専用**\
            最小インスタンス数
    - `fundamental` (属性) **読み取り専用**\
        VM 構成
        - `capacity_type` (文字列) **読み取り専用**\
            キャパシティタイプ（ON_DEMAND または SPOT）
        - `desired_size` (数値) **読み取り専用**\
            希望するインスタンス数
        - `disk_size` (数値) **読み取り専用**\
            ディスクサイズ（GB）
        - `instance_types` (文字列) **読み取り専用**\
            インスタンスタイプ
        - `max_size` (数値) **読み取り専用**\
            インスタンスの最大数
        - `min_size` (数値) **読み取り専用**\
            インスタンスの最小数
    - `index` (属性) **読み取り専用**\
        VM 構成
        - `capacity_type` (文字列) **読み取り専用**\
            キャパシティタイプ（ON_DEMAND または SPOT）
        - `desired_size` (数値) **読み取り専用**\
            希望インスタンス数
        - `disk_size` (数値) **読み取り専用**\
            ディスクサイズ（GB）
        - `instance_types` (文字列) **読み取り専用**\
            インスタンスタイプ
        - `max_size` (数値) **読み取り専用**\
            インスタンスの最大数
        - `min_size` (数値) **読み取り専用**\
            インスタンスの最小数
    - `search` (属性) **読み取り専用**\
        VM 設定
        - `capacity_type` (文字列) **読み取り専用**\
            キャパシティタイプ（ON_DEMAND または SPOT）
        - `desired_size` (数値) **読み取り専用**\
            希望するインスタンス数
        - `disk_size` (数値) **読み取り専用**\
            ディスクサイズ（GB）
        - `instance_types` (文字列) **読み取り専用**\
            インスタンスタイプ
        - `max_size` (数値) **読み取り専用**\
            インスタンスの最大数
        - `min_size` (数値) **読み取り専用**\
            インスタンスの最小数
- `op_config` (属性) **読み取り専用**\
    操作設定
    - `agent_image_url` (文字列) **読み取り専用**\
        エージェントイメージの URL
    - `token` (文字列) **読み取り専用**\
        操作トークン
    - `tunnel_client_image_url` (文字列) **読み取り専用**\
        トンネルクライアントのイメージ URL。データプレーンがレガシーの統合エージェントイメージを使用している場合は空です。
- `private_link_enabled` (ブール値)\
    プライベートリンクが有効
- `project_id` (文字列) **読み取り専用**\
    プロジェクトの ID
- `project_name` (文字列) **必須**\
    プロジェクトの名前
- `region` (文字列) **必須**\
    AWS リージョン
- `tiered_node_quota` (属性) **読み取り専用**\
    階層型ストレージのノードグループクォータ。階層型ストレージが有効になっていない場合は null です。
    - `capacity_type` (文字列) **読み取り専用**\
        キャパシティタイプ（ON_DEMAND または SPOT）
    - `desired_size` (数値) **読み取り専用**\
        希望するインスタンス数
    - `disk_size` (数値) **読み取り専用**\
        ディスクサイズ（GB）
    - `instance_types` (文字列) **読み取り専用**\
        インスタンスタイプ
    - `max_size` (数値) **読み取り専用**\
        インスタンスの最大数
    - `min_size` (数値) **読み取り専用**\
        インスタンスの最小数