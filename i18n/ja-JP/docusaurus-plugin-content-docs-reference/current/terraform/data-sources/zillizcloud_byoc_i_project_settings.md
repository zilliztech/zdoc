---
title: "zillizcloud_byoc_i_project_settings（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_byoc_i_project_settings
sidebar_label: "zillizcloud_byoc_i_project_settings"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "プロジェクト構成を管理するための BYOC-I プロジェクト設定リソース。 | Cloud"
sidebar_position: 27
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_i_project_settings（データソース）

プロジェクト構成を管理するための BYOC-I プロジェクト設定リソース。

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


data "zillizcloud_byoc_i_project_settings" "test" {
  project_id    = "<project_id from zillizcloud console>"
  data_plane_id = "<data_plane_id from zillizcloud console>"
}

output "agent_config" {
  value = data.zillizcloud_byoc_i_project_settings.this.op_config
}

output "node_groups" {
  value = data.zillizcloud_byoc_i_project_settings.this.node_quotas
}
```

## Schema\{#schema}

- `agent_bootstrap_required` (ブール値) **読み取り専用**\
    BYOC-I エージェントのブートストラップ VM を作成するかどうか。
- `cloud_provider` (文字列) **読み取り専用**\
    クラウドプロバイダー
- `data_plane_id` (文字列) **必須**\
    データプレーンの ID
- `id` (文字列) **読み取り専用**\
    設定の識別子
- `node_quotas` (属性) **読み取り専用**
    - `core` (属性) **読み取り専用**\
        基本 VM 構成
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
    - `fundamental` (属性) **読み取り専用**\
        基本 VM 構成
        - `capacity_type` (文字列) **読み取り専用**\
            キャパシティタイプ（ON_DEMAND または SPOT）
        - `desired_size` (数値) **読み取り専用**\
            望ましいインスタンス数
        - `disk_size` (数値) **読み取り専用**\
            ディスクサイズ（GB）
        - `instance_types` (文字列) **読み取り専用**\
            インスタンスタイプ
        - `max_size` (数値) **読み取り専用**\
            インスタンスの最大数
        - `min_size` (数値) **読み取り専用**\
            インスタンスの最小数
    - `index` (属性) **読み取り専用**\
        基本 VM 構成
        - `capacity_type` (文字列) **読み取り専用**\
            キャパシティタイプ（ON_DEMAND または SPOT）
        - `desired_size` (数値) **読み取り専用**\
            望ましいインスタンス数
        - `disk_size` (数値) **読み取り専用**\
            ディスクサイズ（GB）
        - `instance_types` (文字列) **読み取り専用**\
            インスタンスタイプ
        - `max_size` (数値) **読み取り専用**\
            インスタンスの最大数
        - `min_size` (数値) **読み取り専用**\
            インスタンスの最小数
    - `search` (属性) **読み取り専用**\
        基本的なVM構成
        - `capacity_type` (文字列) **読み取り専用**\
            キャパシティタイプ（ON_DEMAND または SPOT）
        - `desired_size` (数値) **読み取り専用**\
            インスタンスの希望数
        - `disk_size` (数値) **読み取り専用**\
            ディスクサイズ（GB）
        - `instance_types` (文字列) **読み取り専用**\
            インスタンスタイプ
        - `max_size` (数値) **読み取り専用**\
            インスタンスの最大数
        - `min_size` (数値) **読み取り専用**\
            インスタンスの最小数
- `op_config` (属性) **読み取り専用**\
    オペレーション設定
    - `agent_image_url` (文字列) **読み取り専用**\
        エージェントイメージのURL
    - `token` (文字列) **読み取り専用**\
        オペレーショントークン
    - `tunnel_client_image_url` (文字列) **読み取り専用**\
        トンネルクライアントイメージのURL。データプレーンが従来の統合エージェントイメージを使用している場合は空です。
- `private_link_enabled` (ブール値) **読み取り専用**\
    プライベートリンクが有効
- `project_id` (文字列) **必須**\
    プロジェクトのID
- `project_name` (文字列) **読み取り専用**\
    プロジェクトの名前
- `region` (文字列) **読み取り専用**\
    AWSリージョン
- `tiered_node_quota` (属性) **読み取り専用**\
    階層型ストレージノードグループのクォータ。階層型ストレージが有効になっていない場合はnullです。
    - `capacity_type` (文字列) **読み取り専用**\
        キャパシティタイプ（ON_DEMANDまたはSPOT）
    - `desired_size` (数値) **読み取り専用**\
        インスタンスの希望数
    - `disk_size` (数値) **読み取り専用**\
        ディスクサイズ（GB）
    - `instance_types` (文字列) **読み取り専用**\
        インスタンスタイプ
    - `max_size` (数値) **読み取り専用**\
        インスタンスの最大数
    - `min_size` (数値) **読み取り専用**\
        インスタンスの最小数