---
title: "zillizcloud_volume（资源） | Cloud"
slug: /terraform/resources/zillizcloud_volume
sidebar_label: "zillizcloud_volume"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理 Zilliz Cloud 项目中存储卷的 Zilliz Cloud Terraform Provider 资源。 | Cloud"
sidebar_position: 25
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_volume（资源）

用于管理 Zilliz Cloud 项目中存储卷的 Zilliz Cloud Terraform Provider 资源。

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

resource "zillizcloud_volume" "managed" {
  project_id  = "proj-example"
  region_id   = "aws-us-west-2"
  volume_name = "terraform-managed-volume"
}

resource "zillizcloud_volume" "external" {
  project_id             = "proj-example"
  region_id              = "aws-us-west-2"
  volume_name            = "terraform-external-volume"
  type                   = "EXTERNAL"
  storage_integration_id = "storage-integration-example"
  path                   = "terraform/external-volume/"
}
```

## Schema\{#schema}

- `create_time` (字符串) **只读**\
    卷创建时间。
- `id` (字符串) **只读**\
    用作 Terraform 资源 ID 的卷名称。
- `path` (字符串)\
    存储路径。如果指定，则必须为空或以 '/' 结尾。
- `project_id` (字符串) **必填**\
    项目 ID。
- `region_id` (字符串) **必填**\
    云地域 ID。
- `status` (字符串) **只读**\
    当前卷状态。
- `storage_integration_id` (字符串)\
    外部卷的存储集成 ID。
- `type` (字符串)\
    卷类型。有效值为 MANAGED 和 EXTERNAL。
- `volume_name` (字符串) **必填**\
    卷名称。