---
title: "zillizcloud_gcp_service_account（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_gcp_service_account
sidebar_label: "zillizcloud_gcp_service_account"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于查询与当前 Zilliz Cloud 组织关联的 GCP 服务账号的 Zilliz Cloud Terraform Provider 数据源。 | Cloud"
sidebar_position: 39
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_gcp_service_account（数据源）

用于查询与当前 Zilliz Cloud 组织关联的 GCP 服务账号的 Zilliz Cloud Terraform Provider 数据源。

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

data "zillizcloud_gcp_service_account" "current" {
}

output "service_account" {
  value = data.zillizcloud_gcp_service_account.current.service_account
}
```

## Schema\{#schema}

- `id` (字符串) **只读**\
    GCP 服务账号的 ID。
- `service_account` (字符串) **只读**\
    GCP 服务账号。