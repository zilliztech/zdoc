---
title: "zillizcloud_external_id（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_external_id
sidebar_label: "zillizcloud_external_id"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于查询当前 Zilliz Cloud 组织外部 ID 的 Zilliz Cloud Terraform Provider 数据源。 | Cloud"
sidebar_position: 38
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_external_id（数据源）

用于查询当前 Zilliz Cloud 组织外部 ID 的 Zilliz Cloud Terraform Provider 数据源。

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

data "zillizcloud_external_id" "current" {
}

output "external_id" {
  value = data.zillizcloud_external_id.current.external_id
}
```

## Schema\{#schema}

- `external_id` (字符串) **只读**\
    外部 ID。
- `id` (字符串) **只读**\
    外部 ID 的 ID。