---
title: "zillizcloud_project（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_project
sidebar_label: "zillizcloud_project"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于按 ID 或名称查询 Zilliz Cloud 项目的 Zilliz Cloud Terraform Provider 数据源。创建集群和其他资源时，可使用它来引用默认项目或特定项目。 | Cloud"
sidebar_position: 44
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_project（数据源）

用于按 ID 或名称查询 Zilliz Cloud 项目的 Zilliz Cloud Terraform Provider 数据源。创建集群和其他资源时，可使用它来引用默认项目或特定项目。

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


// specific project
data "zillizcloud_project" "selected_project" {
  id = "proj-xxxxxxxxxxxxxxx"
}

output "selected_project_details" {
  value = data.zillizcloud_project.selected_project
}
```

## Schema\{#schema}

- `create_time` (字符串) **只读**\
    项目 API 返回的项目创建时间。
- `created_at` (数字) **只读**\
    创建时间
- `id` (字符串)\
    项目标识符
- `instance_count` (数字) **只读**\
    实例数量
- `name` (字符串)\
    项目名称
- `org_type` (字符串) **只读**\
    项目 API 返回的组织类型。
- `plan` (字符串) **只读**\
    项目套餐。
- `project_name` (字符串) **只读**\
    项目名称
- `region_ids` (集合 of 字符串) **只读**\
    绑定到项目的地域 ID。