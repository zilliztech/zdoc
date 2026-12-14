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
description: "Zilliz Cloud Provider 通过 Terraform 管理 Zilliz Cloud 项目、集群、数据库、Collection、索引、用户和访问控制。 | Cloud"
sidebar_position: 0
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud Provider

Zilliz Cloud Provider 通过 Terraform 管理 Zilliz Cloud 项目、集群、数据库、Collection、索引、用户和访问控制。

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
```

## Schema\{#schema}

- `api_key` (字符串)\
    Zilliz Cloud API 密钥
- `burst` (数字)\
    限流的最大突发量。默认为 10。
- `host_address` (字符串)\
    Zilliz Cloud 主机地址
- `qps` (数字)\
    每个资源向 Zilliz Cloud API 发起请求的最大每秒查询数（QPS）。默认为 10.0。
- `region_id` (字符串)\
    Zilliz Cloud 地域 ID