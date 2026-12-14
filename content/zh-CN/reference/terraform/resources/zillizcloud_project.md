---
title: "zillizcloud_project（资源） | Cloud"
slug: /terraform/resources/zillizcloud_project
sidebar_label: "zillizcloud_project"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理 Zilliz Cloud 项目的 Zilliz Cloud Terraform Provider 资源。 该资源支持创建和管理项目。 典型用例：创建具有特定套餐类型和地域绑定的项目。 项目地域绑定只能追加。项目 API 可以为项目添加地域但无法移除，因此从 region_ids 中移除值会返回 Terraform 错误，而不是静默忽略该更改。 | Cloud"
sidebar_position: 18
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_project（资源）

用于管理 Zilliz Cloud 项目的 Zilliz Cloud Terraform Provider 资源。
该资源支持创建和管理项目。
典型用例：创建具有特定套餐类型和地域绑定的项目。
项目地域绑定只能追加。项目 API 可以为项目添加地域但无法移除，因此从 region_ids 中移除值会返回 Terraform 错误，而不是静默忽略该更改。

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

# Create a new project with an Enterprise plan and an initial region binding
resource "zillizcloud_project" "example" {
  project_name = "project-099"
  plan         = "Enterprise"
  region_ids   = ["aws-us-west-2"]
}

# You can reference the project ID in other resources
output "project_id" {
  value = zillizcloud_project.example.id
}
```

## Schema\{#schema}

- `id` (字符串) **只读**\
    由服务自动生成的项目的唯一标识符。
- `plan` (字符串)\
    项目的套餐类型。有效值为 "Standard"、"Enterprise" 和 "BusinessCritical"。默认为 "Enterprise"。
- `project_name` (字符串) **必填**\
    要创建的项目的名称。在您的账号内必须唯一。
- `region_ids` (集合 of 字符串)\
    要绑定到项目的地域 ID。地域 ID 仅能追加，因为项目 API 只能添加地域，无法移除地域。