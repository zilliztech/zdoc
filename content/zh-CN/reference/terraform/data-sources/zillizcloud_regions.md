---
title: "zillizcloud_regions（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_regions
sidebar_label: "zillizcloud_regions"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于查询云地域的 Zilliz Cloud Terraform Provider 数据源。 | Cloud"
sidebar_position: 40
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_regions（数据源）

用于查询云地域的 Zilliz Cloud Terraform Provider 数据源。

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

- `cloud_id` (字符串)\
    云 ID
- `items` (属性 列表) **只读**\
    云地域列表
    - `api_base_url` (字符串) **只读**\
        云地域 API 基础 URL。已废弃：请改用 `domain`。
    - `cloud_id` (字符串) **只读**\
        云地域标识符
    - `domain` (字符串) **只读**\
        云地域控制 API 域名
    - `region_id` (字符串) **只读**\
        云地域 ID
    - `supported_cluster_types` (列表 of 字符串) **只读**\
        该地域支持的集群类型