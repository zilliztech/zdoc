---
title: "zillizcloud_cloud_providers（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_cloud_providers
sidebar_label: "zillizcloud_cloud_providers"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于查询云服务商的 Zilliz Cloud Terraform Provider 数据源。 | Cloud"
sidebar_position: 29
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_cloud_providers（数据源）

用于查询云服务商的 Zilliz Cloud Terraform Provider 数据源。

## 示例\{#example-usage}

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

- `cloud_providers` (属性 列表) **只读**\
    云服务商列表
    - `cloud_id` (字符串) **只读**\
        云服务商标识符
    - `description` (字符串) **只读**\
        云服务商描述