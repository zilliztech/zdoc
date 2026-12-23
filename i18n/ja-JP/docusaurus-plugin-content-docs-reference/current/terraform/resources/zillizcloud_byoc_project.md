---
title: "zillizcloud_byoc_project（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_byoc_project
sidebar_label: "zillizcloud_byoc_project"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Bring-Your-Own-Cloud プロジェクトを管理するための BYOC プロジェクトリソースです。 | Cloud"
sidebar_position: 6
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_project（リソース）

Bring-Your-Own-Cloud プロジェクトを管理するための BYOC プロジェクトリソースです。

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

resource "zillizcloud_byoc_project" "this" {
  name   = "MyProject"
  status = "RUNNING"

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
```

## Schema\{#schema}

- `aws` (属性)\
    BYOCプロジェクトのAWS設定
    - `network` (属性) **必須**\
        ネットワーク設定
        - `security_group_ids` (セット of 文字列) **必須**\
            セキュリティグループIDのリスト
        - `subnet_ids` (セット of 文字列) **必須**\
            サブネットIDのリスト
        - `vpc_endpoint_id` (文字列)\
            VPCエンドポイントID
        - `vpc_id` (文字列) **必須**\
            VPC ID
    - `region` (文字列) **必須**\
        AWSリージョン
    - `role_arn` (属性) **必須**\
        ロールARN設定
        - `cross_account` (文字列) **必須**\
            クロスアカウントロールARN
        - `eks` (文字列) **必須**\
            EKSロールARN
        - `storage` (文字列) **必須**\
            ストレージロールARN
    - `storage` (属性) **必須**\
        ストレージ設定
        - `bucket_id` (文字列) **必須**\
            ストレージバケットID
- `data_plane_id` (文字列) **読み取り専用**\
    データプレーンのID
- `id` (文字列) **読み取り専用**\
    プロジェクト識別子
- `instances` (属性) **必須**\
    インスタンスタイプ設定
    - `arch` (文字列)\
        アーキテクチャタイプ（X86またはARM）
    - `auto_scaling` (ブール値)\
        インスタンスのオートスケーリングを有効にする
    - `core` (属性) **必須**\
        コア VM 構成
        - `count` (数値) **必須**\
            コア VM インスタンス数
        - `vm` (文字列) **必須**\
            コア仮想マシンのインスタンスタイプ
    - `fundamental` (属性) **必須**\
        ファンダメンタル VM 構成
        - `max_count` (数値) **必須**\
            ファンダメンタル VM の最大インスタンス数
        - `min_count` (数値) **必須**\
            ファンダメンタル VM の最小インスタンス数
        - `vm` (文字列) **必須**\
            ファンダメンタル仮想マシンのインスタンスタイプ
    - `index` (属性) **必須**\
        インデックス VM 構成
        - `max_count` (数値) **必須**\
            インデックス VM の最大インスタンス数
        - `min_count` (数値) **必須**\
            インデックスVMの最小インスタンス数
        - `vm` (文字列) **必須**\
            インデックス仮想マシンのインスタンスタイプ
    - `search` (属性) **必須**\
        検索VMの設定
        - `max_count` (数値) **必須**\
            検索VMの最大インスタンス数
        - `min_count` (数値) **必須**\
            検索VMの最小インスタンス数
        - `vm` (文字列) **必須**\
            検索仮想マシンのインスタンスタイプ
- `name` (文字列) **必須**\
    BYOCプロジェクトの名前
- `status` (文字列) **必須**\
    BYOCプロジェクトのステータス。使用可能な値はRUNNING、STOPPEDです
- `timeouts` (ブロック)
    - `create` (文字列)\
        タイムアウトのデフォルト値は120分です。数字と単位の接尾辞からなる、[期間として解析可能](https://pkg.go.dev/time#ParseDuration)な文字列を受け付けます(例: "30s"、"2h45m")。有効な時間単位は"s"(秒)、"m"(分)、"h"(時間)です。
    - `delete` (文字列)\
        タイムアウトのデフォルト値は120分です。数字と単位の接尾辞からなる、[期間として解析可能](https://pkg.go.dev/time#ParseDuration)な文字列を受け付けます(例: "30s"、"2h45m")。有効な時間単位は"s"(秒)、"m"(分)、"h"(時間)です。
    - `update` (文字列)\
        タイムアウトのデフォルトは 60 分です。数値と単位サフィックスからなり、[duration として解析可能](https://pkg.go.dev/time#ParseDuration)な文字列を受け付けます（例: "30s"、"2h45m"）。有効な時間単位は "s"（秒）、"m"（分）、"h"（時間）です。