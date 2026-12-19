---
title: "zillizcloud_customer_managed_encryption_keys（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_customer_managed_encryption_keys
sidebar_label: "zillizcloud_customer_managed_encryption_keys"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于列出可访问的客户管理的加密密钥注册（包括不可用的密钥）的 Zilliz Cloud Terraform Provider 数据源。内部自动读取所有分页。已删除的注册会被排除。 | Cloud"
sidebar_position: 36
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_customer_managed_encryption_keys（数据源）

用于列出可访问的客户管理的加密密钥注册（包括不可用的密钥）的 Zilliz Cloud Terraform Provider 数据源。内部自动读取所有分页。已删除的注册会被排除。

## 示例\{#example-usage}

```terraform
data "zillizcloud_customer_managed_encryption_keys" "example" {
  project_id = "proj-example"
  # Omit region_id to list all accessible regions in this project.
  region_id = "aws-us-west-2"
}

output "registrations" {
  value = data.zillizcloud_customer_managed_encryption_keys.example.customer_managed_encryption_keys
}
output "total" {
  value = data.zillizcloud_customer_managed_encryption_keys.example.total
}
```

## Schema\{#schema}

- `customer_managed_encryption_keys` (属性 列表) **只读**\
    所有分页中匹配的注册。
    - `create_time` (字符串) **只读**\
        创建时间，采用 UTC ISO 8601 格式（以 API 返回值为准）。
    - `external_cred` (属性) **只读**\
        云身份。AWS 使用 role_arn 和可选的 external_id；GCP 使用 gcp_project_id 和 service_account_email；Azure 使用 client_id 和 tenant_id。
        - `client_id` (字符串) **只读**\
            Azure 应用程序的客户端 ID。
        - `external_id` (字符串) **只读**\
            AWS 角色信任 External ID。
        - `gcp_project_id` (字符串) **只读**\
            包含已准备的服务账号的 GCP 项目。
        - `role_arn` (字符串) **只读**\
            AWS IAM 角色 ARN。
        - `service_account_email` (字符串) **只读**\
            已准备好的 GCP 服务账号电子邮件。
        - `tenant_id` (字符串) **只读**\
            Azure 租户 ID。
    - `integration_id` (字符串) **只读**\
        CMEK 集成 ID。
    - `key_identifier` (字符串) **只读**\
        云 KMS 密钥标识符。
    - `message` (字符串) **只读**\
        可用性说明；可用时为空。
    - `region_id` (字符串) **只读**\
        Zilliz Cloud 地域 ID。
    - `status` (字符串) **只读**\
        密钥可用性：AVAILABLE、UNAVAILABLE 或 UNKNOWN。
- `project_id` (字符串) **必填**\
    Zilliz Cloud 项目 ID。
- `region_id` (字符串)\
    可选的 Zilliz Cloud 地域过滤器。
- `total` (数字) **只读**\
    匹配注册的数量（REST 计数）。