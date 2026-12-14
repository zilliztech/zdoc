---
title: "zillizcloud_service_account（资源） | Cloud"
slug: /terraform/resources/zillizcloud_service_account
sidebar_label: "zillizcloud_service_account"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理组织或项目本地服务账号的 Zilliz Cloud Terraform Provider 资源，包括其所有角色和项目分配。创建组织账号时必须在 org_role_id 和 project_assignments 中恰好指定其一。在已有账号上同时省略两者，以保留其访问权限。项目本地账号使用 project_scope 和可选的 project_role_ids。删除账号前，请先删除其所有关联的 API 密钥。已禁用的账号必须先启用才能编辑元数据或权限；请先通过单独的 apply 将其启用，再创建或更新密钥。 | Cloud"
sidebar_position: 19
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_service_account（资源）

用于管理组织或项目本地服务账号的 Zilliz Cloud Terraform Provider 资源，包括其所有角色和项目分配。创建组织账号时必须在 org_role_id 和 project_assignments 中恰好指定其一。在已有账号上同时省略两者，以保留其访问权限。项目本地账号使用 project_scope 和可选的 project_role_ids。删除账号前，请先删除其所有关联的 API 密钥。已禁用的账号必须先启用才能编辑元数据或权限；请先通过单独的 apply 将其启用，再创建或更新密钥。

## 示例\{#example-usage}

```terraform
# Organization account with project access.
resource "zillizcloud_service_account" "ingestion" {
  name        = "ingestion-service"
  description = "Production ingestion"
  project_assignments = {
    "proj-a" = ["r-project-writer"]
    "proj-b" = []
  }
}

# Organization account with one predefined organization role.
resource "zillizcloud_service_account" "organization" {
  name        = "billing-automation"
  org_role_id = "r-billing-admin"
}

# Project-local account. Its owning project cannot be changed in place.
resource "zillizcloud_service_account" "project" {
  name             = "project-automation"
  project_scope    = "proj-a"
  project_role_ids = ["r-project-writer"]
}
```

## Schema\{#schema}

- `create_time` (字符串) **只读**\
    创建时间，采用 UTC ISO 8601 格式。
- `created_by` (字符串) **只读**\
    创建者的邮箱或 API 密钥 ID。
- `creator_name` (字符串) **只读**\
    创建者的显示名称。
- `description` (字符串)\
    描述。空字符串表示清除该项。
- `id` (字符串) **只读**\
    服务账号 ID。
- `name` (字符串) **必填**\
    唯一的账号名称，1–128 个字符，开头和结尾不能包含空白字符。
- `org_role_id` (字符串)\
    预定义的 Billing Admin 或 Org Owner 角色 ID。与 project_assignments 和 project_scope 互斥。要清除所有访问权限，请省略此字段并设置 project_assignments = \{\}。
- `project_assignments` (映射 of 集合 of 字符串)\
    组织账号下项目 ID 到项目角色 ID 集合的完整映射。使用空集合表示分配项目但不授予角色，使用 \{\} 表示无任何分配。移除映射条目将取消分配该项目。与 org_role_id 和 project_scope 互斥。
- `project_role_ids` (集合 of 字符串)\
    项目级账号在 project_scope 中的完整角色 ID 集合。省略此字段将保留现有角色，或在创建时不授予任何角色。使用 [] 清除角色。
- `project_scope` (字符串)\
    项目级账号所属项目的 ID。组织账号请省略此字段。更改将替换该账号。
- `status` (字符串)\
    账号状态：active 或 disable。新账号必须为 active；如需禁用，请在后续的 apply 中禁用已有账号。禁用会使所有关联密钥不可用。
- `sync_pending` (布尔值) **只读**\
    失败的状态或权限写入是否仍需同步。后续的 apply 会重试待处理的操作。

## 导入\{#import}

可以使用以下语法导入：

```shell
terraform import zillizcloud_service_account.ingestion sa-example
```