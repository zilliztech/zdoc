---
title: "zillizcloud_customer_managed_encryption_key_validation（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_customer_managed_encryption_key_validation
sidebar_label: "zillizcloud_customer_managed_encryption_key_validation"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于在不注册的情况下验证现有云密钥和身份的 Zilliz Cloud Terraform Provider 数据源。验证完成且结果为否定时，会返回 success=false 和一条消息。API 请求失败会产生 Terraform 诊断信息。请使用 lifecycle postcondition 要求验证结果必须成功。 | Cloud"
sidebar_position: 35
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_customer_managed_encryption_key_validation（数据源）

用于在不注册的情况下验证现有云密钥和身份的 Zilliz Cloud Terraform Provider 数据源。验证完成且结果为否定时，会返回 success=false 和一条消息。API 请求失败会产生 Terraform 诊断信息。请使用 lifecycle postcondition 要求验证结果必须成功。

## 示例\{#example-usage}

```terraform
data "zillizcloud_customer_managed_encryption_key_validation" "example" {
  project_id     = "proj-example"
  region_id      = "aws-us-west-2"
  key_identifier = "arn:aws:kms:us-west-2:123456789012:key/12345678-1234-1234-1234-123456789012"
  external_cred = {
    role_arn = "arn:aws:iam::123456789012:role/zilliz-cmek"
  }

  lifecycle {
    postcondition {
      condition     = self.success
      error_message = self.message
    }
  }
}
```

## Schema\{#schema}

- `external_cred` (属性) **必填**\
    云身份。AWS 使用 role_arn 和可选的 external_id；GCP 使用 gcp_project_id 和 service_account_email；Azure 使用 client_id 和 tenant_id。
    - `client_id` (字符串)\
        Azure 应用程序的客户端 ID。
    - `external_id` (字符串)\
        AWS 角色信任 External ID；验证时可选。
    - `gcp_project_id` (字符串)\
        包含已准备的服务账号的 GCP 项目。
    - `role_arn` (字符串)\
        AWS IAM 角色 ARN。
    - `service_account_email` (字符串)\
        已准备好的 GCP 服务账号电子邮件。
    - `tenant_id` (字符串)\
        Azure 租户 ID。
- `key_identifier` (字符串) **必填**\
    AWS KMS 密钥 ARN、GCP CryptoKey 资源名称或无版本的 Azure Key Vault 密钥 URL（https://\<vault-name>.vault.azure.net/keys/\<key-name>）。
- `message` (字符串) **只读**\
    验证说明；成功时为空。
- `project_id` (字符串) **必填**\
    Zilliz Cloud 项目 ID。
- `region_id` (字符串) **必填**\
    Zilliz Cloud 地域 ID：aws-...、gcp-... 或 az-...。
- `success` (布尔值) **只读**\
    验证是否成功。