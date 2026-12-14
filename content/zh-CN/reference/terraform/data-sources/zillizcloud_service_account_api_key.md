---
title: "zillizcloud_service_account_api_key（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_service_account_api_key
sidebar_label: "zillizcloud_service_account_api_key"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于查询单个服务账号 API 密钥元数据的 Zilliz Cloud Terraform Provider 数据源。永不返回 Secret。 | Cloud"
sidebar_position: 43
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_service_account_api_key（数据源）

用于查询单个服务账号 API 密钥元数据的 Zilliz Cloud Terraform Provider 数据源。永不返回 Secret。

## 示例\{#example-usage}

```terraform
data "zillizcloud_service_account_api_key" "existing" {
  service_account_id = "sa-example"
  id                 = "key-example"
}
```

## Schema\{#schema}

- `create_time` (字符串) **只读**\
    创建时间，采用 UTC ISO 8601 格式。
- `created_by` (字符串) **只读**\
    创建者标识符。
- `creator_name` (字符串) **只读**\
    创建者的显示名称。
- `description` (字符串) **只读**\
    描述。
- `expire_time` (字符串) **只读**\
    过期时间，采用 UTC ISO 8601 格式，或为 null。
- `id` (字符串) **必填**\
    API 密钥 ID。
- `name` (字符串) **只读**\
    密钥名称。
- `service_account_id` (字符串) **必填**\
    所属服务账号 ID。