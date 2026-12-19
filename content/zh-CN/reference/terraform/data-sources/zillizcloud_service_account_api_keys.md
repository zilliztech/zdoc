---
title: "zillizcloud_service_account_api_keys（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_service_account_api_keys
sidebar_label: "zillizcloud_service_account_api_keys"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于查询所有匹配的服务账号 API 密钥元数据的 Zilliz Cloud Terraform Provider 数据源。永不返回 Secret。自动读取所有分页。 | Cloud"
sidebar_position: 49
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_service_account_api_keys（数据源）

用于查询所有匹配的服务账号 API 密钥元数据的 Zilliz Cloud Terraform Provider 数据源。永不返回 Secret。自动读取所有分页。

## 示例\{#example-usage}

```terraform
data "zillizcloud_service_account_api_keys" "existing" {
  service_account_id = "sa-example"
  name               = "ingestion"
}
```

## Schema\{#schema}

- `api_key_id` (字符串)\
    API 密钥 ID 的子串过滤器。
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
    - `expire_time` (字符串) **只读**\
        过期时间，采用 UTC ISO 8601 格式，或为 null。
    - `id` (字符串) **只读**\
        API 密钥 ID。
    - `name` (字符串) **只读**\
        密钥名称。
    - `service_account_id` (字符串) **只读**\
        所属服务账号 ID。
- `name` (字符串)\
    名称的子串过滤器。
- `service_account_id` (字符串) **必填**\
    所属服务账号 ID。
- `total_count` (数字) **只读**\
    返回条目的数量。