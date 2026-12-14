---
title: "zillizcloud_service_accounts（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_service_accounts
sidebar_label: "zillizcloud_service_accounts"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于查询所有匹配的服务账号（包括角色和项目分配）的 Zilliz Cloud Terraform Provider 数据源。自动读取所有分页。 | Cloud"
sidebar_position: 45
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_service_accounts（数据源）

用于查询所有匹配的服务账号（包括角色和项目分配）的 Zilliz Cloud Terraform Provider 数据源。自动读取所有分页。

## 示例\{#example-usage}

```terraform
data "zillizcloud_service_accounts" "project" {
  project_id = "proj-a"
  status     = "active"
  name       = "ingestion"
}
```

## Schema\{#schema}

- `items` (属性 列表) **只读**\
    匹配的记录。
    - `create_time` (字符串) **只读**\
        创建时间，采用 UTC ISO 8601 格式。
    - `created_by` (字符串) **只读**\
        创建者标识符。
    - `creator_name` (字符串) **只读**\
        创建者的显示名称。
    - `description` (字符串) **只读**\
        描述。
    - `id` (字符串) **只读**\
        服务账号 ID。
    - `name` (字符串) **只读**\
        账号名称。
    - `org_role_id` (字符串) **只读**\
        组织角色 ID；未授予组织角色时为 null。
    - `project_assignments` (映射 of 集合 of 字符串) **只读**\
        项目 ID 到已授予角色 ID 集合的映射。值为 null 表示该 API 密钥无法查看该项目中的角色。
    - `project_role_ids` (集合 of 字符串) **只读**\
        项目本地账号在所属项目中的角色；如果该 API 密钥无法查看这些角色，则为 null。
    - `project_scope` (字符串) **只读**\
        所属项目 ID；组织账号为 null。
    - `status` (字符串) **只读**\
        账号状态。
- `name` (字符串)\
    名称的子串过滤器。
- `project_id` (字符串)\
    已分配项目 ID 的过滤器。
- `service_account_id` (字符串)\
    服务账号 ID 的子串过滤器。
- `status` (字符串)\
    按启用或禁用状态过滤。
- `total_count` (数字) **只读**\
    返回条目的数量。