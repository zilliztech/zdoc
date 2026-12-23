---
title: "zillizcloud Provider | Cloud"
slug: /terraform
sidebar_label: "zillizcloud"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Zilliz Cloud プロバイダーは、Terraform を通じて Zilliz Cloud のプロジェクト、クラスター、データベース、コレクション、インデックス、ユーザー、アクセス制御を管理します。 | Cloud"
sidebar_position: 0
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud Provider

Zilliz Cloud プロバイダーは、Terraform を通じて Zilliz Cloud のプロジェクト、クラスター、データベース、コレクション、インデックス、ユーザー、アクセス制御を管理します。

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
```

## Schema\{#schema}

- `api_key` (文字列)\
    Zilliz Cloud API キー
- `burst` (数値)\
    スロットリングの最大バースト。デフォルトは 10 です。
- `host_address` (文字列)\
    Zilliz Cloud ホストアドレス
- `qps` (数値)\
    各リソースについて Zilliz Cloud API への最大クエリ数/秒 (QPS)。デフォルトは 10.0 です。
- `region_id` (文字列)\
    Zilliz Cloud リージョン ID