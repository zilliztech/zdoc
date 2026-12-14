---
title: "zillizcloud_private_endpoint（资源） | Cloud"
slug: /terraform/resources/zillizcloud_private_endpoint
sidebar_label: "zillizcloud_private_endpoint"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理 Zilliz Cloud 项目私有端点的 Zilliz Cloud Terraform Provider 资源。 | Cloud"
sidebar_position: 16
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_private_endpoint（资源）

用于管理 Zilliz Cloud 项目私有端点的 Zilliz Cloud Terraform Provider 资源。

## 示例\{#example-usage}

```terraform
resource "zillizcloud_private_endpoint" "aws" {
  project_id  = "proj-xxxxxxxxxxxxxxxxxxxxxxxx"
  region_id   = "aws-us-west-2"
  endpoint_id = "vpce-072eaf2b4a747c24f"
}

# GCP example — gcp_project_id is required
resource "zillizcloud_private_endpoint" "gcp" {
  project_id     = "proj-xxxxxxxxxxxxxxxxxxxxxxxx"
  region_id      = "gcp-us-west1"
  endpoint_id    = "my-psc-endpoint"
  gcp_project_id = "my-gcp-project"
}
```

## Schema\{#schema}

- `cloud_id` (字符串) **只读**
- `endpoint_id` (字符串) **必填**\
    VPC 端点 ID。
- `endpoint_service` (字符串) **只读**
- `endpoint_service_status` (字符串) **只读**
- `endpoint_status` (字符串) **只读**
- `gcp_project_id` (字符串)\
    GCP 项目 ID（GCP 地域必填）。
- `id` (字符串) **只读**
- `project_id` (字符串) **必填**\
    项目 ID。
- `region_id` (字符串) **必填**\
    云地域 ID。