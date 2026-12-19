---
title: "zillizcloud_service_account_api_key（资源） | Cloud"
slug: /terraform/resources/zillizcloud_service_account_api_key
sidebar_label: "zillizcloud_service_account_api_key"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理服务账号 API 密钥的 Zilliz Cloud Terraform Provider 资源。该密钥继承所属账号的所有权限。Secret 仅在创建时返回，并存储在 Terraform 状态中；请保护好您的状态后端。导入无法恢复 Secret。创建或编辑密钥时，所属账号必须处于活跃状态。更改 expire_days 会替换该密钥；轮换凭证时请使用 create_before_destroy。 | Cloud"
sidebar_position: 22
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_service_account_api_key（资源）

用于管理服务账号 API 密钥的 Zilliz Cloud Terraform Provider 资源。该密钥继承所属账号的所有权限。Secret 仅在创建时返回，并存储在 Terraform 状态中；请保护好您的状态后端。导入无法恢复 Secret。创建或编辑密钥时，所属账号必须处于活跃状态。更改 expire_days 会替换该密钥；轮换凭证时请使用 create_before_destroy。

## 示例\{#example-usage}

```terraform
resource "zillizcloud_service_account" "ingestion" {
  name = "ingestion-service"
  project_assignments = {
    "proj-a" = ["r-project-writer"]
  }
}

resource "zillizcloud_service_account_api_key" "ingestion" {
  service_account_id = zillizcloud_service_account.ingestion.id
  name               = "ingestion-key"
  description        = "Primary credential"
  expire_days        = 90

  lifecycle {
    create_before_destroy = true
  }
}

output "ingestion_secret" {
  value     = zillizcloud_service_account_api_key.ingestion.secret
  sensitive = true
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
    描述，最多 255 个字符。空字符串表示清除该项。
- `expire_days` (数字) **必填**\
    自创建起的有效期（以 24 小时为一天计），范围为 1 到 730。更改将替换该密钥。有效期为非整数天或无限期的已导入密钥需要替换。
- `expire_time` (字符串) **只读**\
    过期时间，采用 UTC ISO 8601 格式；没有过期时间的旧版密钥为 null。
- `id` (字符串) **只读**\
    API 密钥 ID。
- `name` (字符串) **必填**\
    密钥名称，1–128 个字符，首尾不能包含空白字符。
- `secret` (字符串) **只读**\
    Secret 仅在创建密钥时返回。导入的密钥不提供该值。
- `service_account_id` (字符串) **必填**\
    所属服务账号 ID。更改将替换该密钥。

## 导入\{#import}

可以使用以下语法导入：

```shell
terraform import zillizcloud_service_account_api_key.ingestion sa-example/key-example
```