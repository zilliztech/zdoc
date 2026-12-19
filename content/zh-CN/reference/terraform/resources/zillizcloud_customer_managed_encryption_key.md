---
title: "zillizcloud_customer_managed_encryption_key（资源） | Cloud"
slug: /terraform/resources/zillizcloud_customer_managed_encryption_key
sidebar_label: "zillizcloud_customer_managed_encryption_key"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "使用 customerManagedEncryptionKeys REST API 注册客户管理的加密密钥。对项目、地域、密钥或身份的更改会替换该注册资源。此资源不会创建或删除云 KMS 密钥、IAM 角色或应用程序。销毁注册前，请先移除集群关联。导入使用集成 ID。 | Cloud"
sidebar_position: 11
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_customer_managed_encryption_key（资源）

使用 customerManagedEncryptionKeys REST API 注册客户管理的加密密钥。对项目、地域、密钥或身份的更改会替换该注册资源。此资源不会创建或删除云 KMS 密钥、IAM 角色或应用程序。销毁注册前，请先移除集群关联。导入使用集成 ID。

## 示例\{#example-usage}

```terraform
# Choose the registration for your cloud. Configure cloud-side permissions first.
resource "zillizcloud_customer_managed_encryption_key" "aws" {
  project_id     = "proj-example"
  region_id      = "aws-us-west-2"
  key_identifier = "arn:aws:kms:us-west-2:123456789012:key/12345678-1234-1234-1234-123456789012"
  external_cred = {
    role_arn = "arn:aws:iam::123456789012:role/zilliz-cmek"
    # Omit external_id to use the project's External ID, or set an owned value.
  }
}

resource "zillizcloud_customer_managed_encryption_key" "gcp" {
  project_id     = "proj-example"
  region_id      = "gcp-us-west1"
  key_identifier = "projects/key-project/locations/us-west1/keyRings/example/cryptoKeys/example"
  external_cred = {
    # Use the identity returned by the authorization materials resource.
    gcp_project_id        = "identity-project"
    service_account_email = "cmek@identity-project.iam.gserviceaccount.com"
  }
}

resource "zillizcloud_customer_managed_encryption_key" "azure" {
  project_id     = "proj-example"
  region_id      = "az-eastus"
  key_identifier = "https://example.vault.azure.net/keys/example"
  external_cred = {
    client_id = "11111111-1111-1111-1111-111111111111"
    tenant_id = "22222222-2222-2222-2222-222222222222"
  }
}
```

## Schema\{#schema}

- `create_time` (字符串) **只读**\
    创建时间，采用 UTC ISO 8601 格式（以 API 返回值为准）。
- `external_cred` (属性) **必填**\
    云身份。AWS 使用 role_arn 和可选的 external_id；GCP 使用 gcp_project_id 和 service_account_email；Azure 使用 client_id 和 tenant_id。只能配置其中一个云的字段。
    - `client_id` (字符串)\
        Azure 应用程序的客户端 ID。
    - `external_id` (字符串)\
        AWS 角色信任 External ID。注册时若省略该值，API 将使用项目的 External ID。除非该资源被替换，否则移除先前配置的值会保留 state 中的现有值。
    - `gcp_project_id` (字符串)\
        包含已准备的服务账号的 GCP 项目。
    - `role_arn` (字符串)\
        AWS IAM 角色 ARN。
    - `service_account_email` (字符串)\
        授权材料返回的已准备好的 GCP 服务账号电子邮件。
    - `tenant_id` (字符串)\
        Azure 租户 ID。
- `id` (字符串) **只读**\
    CMEK 集成 ID。
- `key_identifier` (字符串) **必填**\
    AWS KMS 密钥 ARN、GCP CryptoKey 资源名称或无版本的 Azure Key Vault 密钥 URL（https://\<vault-name>.vault.azure.net/keys/\<key-name>）。
- `message` (字符串) **只读**\
    可用性说明；可用时为空。
- `project_id` (字符串) **必填**\
    所属 Zilliz Cloud 项目 ID。
- `region_id` (字符串) **必填**\
    Zilliz Cloud 地域 ID：aws-...、gcp-... 或 az-...。在满足服务端可用性和权限的前提下，同一 API 支持 SaaS 和 BYOC 项目。
- `related_clusters` (属性 列表) **只读**\
    与该注册关联的集群。
    - `cluster_id` (字符串) **只读**\
        集群 ID。
    - `cluster_name` (字符串) **只读**\
        集群名称。
- `status` (字符串) **只读**\
    密钥可用性：AVAILABLE、UNAVAILABLE 或 UNKNOWN。不可用的密钥仍处于受管状态。

## 导入\{#import}

可以使用以下语法导入：

```shell
terraform import zillizcloud_customer_managed_encryption_key.example kms-example
```