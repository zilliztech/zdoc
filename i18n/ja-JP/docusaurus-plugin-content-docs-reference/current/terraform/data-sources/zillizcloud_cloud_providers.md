---
title: "zillizcloud_cloud_providers（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_cloud_providers
sidebar_label: "zillizcloud_cloud_providers"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "クラウドプロバイダーのデータソース | Cloud"
sidebar_position: 29
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_cloud_providers（データソース）

クラウドプロバイダーのデータソース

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

data "zillizcloud_cloud_providers" "example" {}

output "ouput" {
  value = data.zillizcloud_cloud_providers.example.cloud_providers
}
```

## Schema\{#schema}

- `cloud_providers` (属性 リスト) **読み取り専用**\
    クラウドプロバイダーのリスト
    - `cloud_id` (文字列) **読み取り専用**\
        クラウドプロバイダー識別子
    - `description` (文字列) **読み取り専用**\
        クラウドプロバイダーの説明