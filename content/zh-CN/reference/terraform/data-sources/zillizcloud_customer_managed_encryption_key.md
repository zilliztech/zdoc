---
title: "zillizcloud_customer_managed_encryption_key（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_customer_managed_encryption_key
sidebar_label: "zillizcloud_customer_managed_encryption_key"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于按集成 ID 查询客户管理的加密密钥注册（包括不可用的密钥）的 Zilliz Cloud Terraform Provider 数据源。 | Cloud"
sidebar_position: 34
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_customer_managed_encryption_key（数据源）

用于按集成 ID 查询客户管理的加密密钥注册（包括不可用的密钥）的 Zilliz Cloud Terraform Provider 数据源。

## 示例\{#example-usage}

```terraform
data "zillizcloud_customer_managed_encryption_key" "example" {
  id = "kms-example"
}

output "key_status" {
  value = data.zillizcloud_customer_managed_encryption_key.example.status
}
output "associated_clusters" {
  value = data.zillizcloud_customer_managed_encryption_key.example.related_clusters
}
```

## Schema\{#schema}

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
- `id` (字符串) **必填**\
    CMEK 集成 ID。
- `key_identifier` (字符串) **只读**\
    云 KMS 密钥标识符。
- `message` (字符串) **只读**\
    可用性说明；可用时为空。
- `project_id` (字符串) **只读**\
    所属 Zilliz Cloud 项目 ID。
- `region_id` (字符串) **只读**\
    Zilliz Cloud 地域 ID。
- `related_clusters` (属性 列表) **只读**\
    关联的集群。
    - `cluster_id` (字符串) **只读**\
        集群 ID。
    - `cluster_name` (字符串) **只读**\
        集群名称。
- `status` (字符串) **只读**\
    密钥可用性：AVAILABLE、UNAVAILABLE 或 UNKNOWN。