---
title: "zillizcloud_private_endpoints（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_private_endpoints
sidebar_label: "zillizcloud_private_endpoints"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于查询项目下私有端点的 Zilliz Cloud Terraform Provider 数据源。 | Cloud"
sidebar_position: 38
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_private_endpoints（数据源）

用于查询项目下私有端点的 Zilliz Cloud Terraform Provider 数据源。

## 示例\{#example-usage}

```terraform
data "zillizcloud_private_endpoints" "mine" {
  project_id = "proj-xxxxxxxxxxxxxxxxxxxxxxxx"
}

output "endpoints" {
  value = data.zillizcloud_private_endpoints.mine.endpoints
}
```

## Schema\{#schema}

- `current_page` (数字)\
    页码（默认为 1）。
- `endpoints` (属性 列表) **只读**\
    端点列表。
    - `cloud_id` (字符串) **只读**
    - `endpoint_id` (字符串) **只读**
    - `endpoint_service` (字符串) **只读**
    - `endpoint_service_status` (字符串) **只读**
    - `endpoint_status` (字符串) **只读**
    - `gcp_project_id` (字符串) **只读**
    - `region_id` (字符串) **只读**
- `page_size` (数字)\
    每页大小（1-100，默认为 10）。
- `project_id` (字符串) **必填**\
    项目 ID。
- `total_count` (数字) **只读**\
    端点的总数。