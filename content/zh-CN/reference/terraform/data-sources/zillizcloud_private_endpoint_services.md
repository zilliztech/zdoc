---
title: "zillizcloud_private_endpoint_services（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_private_endpoint_services
sidebar_label: "zillizcloud_private_endpoint_services"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于查询某个地域可用的私有端点服务的 Zilliz Cloud Terraform Provider 数据源。 | Cloud"
sidebar_position: 37
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_private_endpoint_services（数据源）

用于查询某个地域可用的私有端点服务的 Zilliz Cloud Terraform Provider 数据源。

## 示例\{#example-usage}

```terraform
data "zillizcloud_private_endpoint_services" "this" {
  region_id = "aws-us-west-2"
}

output "available_services" {
  value = data.zillizcloud_private_endpoint_services.this.endpoint_services[0].endpoint_service
}
```

## Schema\{#schema}

- `current_page` (数字)\
    页码（默认为 1）。
- `endpoint_services` (属性 列表) **只读**\
    端点服务列表。
    - `cloud_id` (字符串) **只读**
    - `endpoint_service` (字符串) **只读**
    - `region_id` (字符串) **只读**
    - `whitelist_required` (布尔值) **只读**
- `page_size` (数字)\
    每页大小（1-100，默认为 10）。
- `region_id` (字符串) **必填**\
    云地域 ID。
- `total_count` (数字) **只读**\
    端点服务的总数。