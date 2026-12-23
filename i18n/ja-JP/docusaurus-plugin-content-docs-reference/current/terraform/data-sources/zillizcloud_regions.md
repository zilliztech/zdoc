---
title: "zillizcloud_regions（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_regions
sidebar_label: "zillizcloud_regions"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "クラウドリージョンのデータソース | Cloud"
sidebar_position: 45
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_regions（データソース）

クラウドリージョンのデータソース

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

data "zillizcloud_regions" "all_regions" {
}

data "zillizcloud_regions" "aws_region" {
  cloud_id = "aws"
}

data "zillizcloud_regions" "gcp_region" {
  cloud_id = "gcp"
}

data "zillizcloud_regions" "azure_region" {
  cloud_id = "azure"
}

output "all_output" {
  value = data.zillizcloud_regions.all_regions.items
}

output "aws_output" {
  value = data.zillizcloud_regions.aws_region.items
}

output "gcp_output" {
  value = data.zillizcloud_regions.gcp_region.items
}

output "azure_output" {
  value = data.zillizcloud_regions.azure_region.items
}
```

## Schema\{#schema}

- `cloud_id` (文字列)\
    クラウド ID
- `items` (属性 リスト) **読み取り専用**\
    クラウドリージョンのリスト
    - `api_base_url` (文字列) **読み取り専用**\
        Cloud Region の API ベース URL。非推奨: 代わりに `domain` を使用してください。
    - `cloud_id` (文字列) **読み取り専用**\
        Cloud Region 識別子
    - `domain` (文字列) **読み取り専用**\
        Cloud Region のコントロール API ドメイン
    - `region_id` (文字列) **読み取り専用**\
        Cloud Region ID
    - `supported_cluster_types` (リスト of 文字列) **読み取り専用**\
        このリージョンでサポートされているクラスタータイプ