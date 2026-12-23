---
title: "zillizcloud_backup_policy（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_backup_policy
sidebar_label: "zillizcloud_backup_policy"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "バックアップ頻度、保持期間、オプションのリージョン間バックアップコピーを含む、Zilliz Cloud クラスターの自動バックアップを管理します。 | Cloud"
sidebar_position: 2
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_backup_policy（リソース）

バックアップ頻度、保持期間、オプションのリージョン間バックアップコピーを含む、Zilliz Cloud クラスターの自動バックアップを管理します。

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


# Basic backup policy - backup on weekdays
resource "zillizcloud_backup_policy" "basic" {
  cluster_id     = "in01-your-cluster-id"
  region_id      = "aws-us-east-2"
  frequency      = "1,2,3,4,5" # Monday through Friday
  start_time     = "02:00-04:00"
  retention_days = 7
  enabled        = true
}

# Advanced backup policy with cross-region copies
resource "zillizcloud_backup_policy" "with_cross_region" {
  cluster_id     = "in01-your-cluster-id"
  region_id      = "aws-us-east-2"
  frequency      = "1,3,5,7" # Monday, Wednesday, Friday, Sunday
  start_time     = "03:00-05:00"
  retention_days = 14
  enabled        = true
  cross_region_copies = [
    {
      region_id      = "aws-us-west-2"
      retention_days = 7
    },
    {
      region_id      = "aws-eu-west-1"
      retention_days = 5
    }
  ]
}
```

## Schema\{#schema}

- `cluster_id` (文字列) **必須**\
    バックアップポリシーを設定するクラスタの ID。

    この値は `zillizcloud_cluster` リソースの出力から取得できます。
- `cross_region_copies` (属性 リスト)\
    リージョン間バックアップコピーの設定。

    これにより、災害復旧を目的としてバックアップを他のリージョンに複製できます。
    - `region_id` (文字列) **必須**\
        リージョン間バックアップコピーの対象リージョン ID。

        例: `aws-us-west-2`
    - `retention_days` (数値) **必須**\
        リージョン間バックアップコピーを保持する日数。

        **有効範囲:** 1～30 日
- `enabled` (ブール値)\
    バックアップポリシーが有効かどうか。

    デフォルトは `true` です。
- `frequency` (文字列) **必須**\
    曜日として指定されるバックアップ頻度。

    1=月曜日から 7=日曜日までの数値をカンマ区切りでリストにしてください。

    **例:**
    - `"1,2,3,4,5"` - 平日にバックアップ
    - `"1,3,5"` - 月曜日、水曜日、金曜日にバックアップ
    - `"7"` - 日曜日のみバックアップ
- `id` (文字列) **読み取り専用**\
    バックアップポリシーリソースの一意の識別子。

    **形式:** `/clusters/{cluster_id}/backups/policy`
- `region_id` (文字列) **必須**\
    クラスタが配置されているリージョン ID。

    例: `aws-us-east-1`、`gcp-us-west1`
- `retention_days` (数値) **必須**\
    バックアップを保持する日数。

    **有効範囲:** 1～30 日
- `start_time` (文字列) **必須**\
    バックアップを開始できる時間枠。

    **形式:** `HH:MM-HH:MM`（24 時間形式、UTC）

    **例:** `"02:00-04:00"` - バックアップは UTC の午前 2:00 から午前 4:00 の間に開始できます