---
title: "zillizcloud_customer_managed_encryption_key_authorization_materials（资源） | Cloud"
slug: /terraform/resources/zillizcloud_customer_managed_encryption_key_authorization_materials
sidebar_label: "zillizcloud_customer_managed_encryption_key_authorization_materials"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "在 apply 时准备 CMEK 授权材料。GCP 可能会创建或复用共享服务账号。Plan 和 refresh 会保留已保存的授权材料，而不会调用准备 API。注册密钥之前，请在您的云中配置返回的信任策略、GCP 推荐角色或 Azure 联合设置。Destroy 仅移除 Terraform state，不会撤销云权限，也不会删除共享服务账号。平台身份变更后，如需重新生成授权材料，请使用 terraform apply -replace。API 没有授权材料查询端点，因此无法导入。 | Cloud"
sidebar_position: 12
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_customer_managed_encryption_key_authorization_materials（资源）

在 apply 时准备 CMEK 授权材料。GCP 可能会创建或复用共享服务账号。Plan 和 refresh 会保留已保存的授权材料，而不会调用准备 API。注册密钥之前，请在您的云中配置返回的信任策略、GCP 推荐角色或 Azure 联合设置。Destroy 仅移除 Terraform state，不会撤销云权限，也不会删除共享服务账号。平台身份变更后，如需重新生成授权材料，请使用 terraform apply -replace。API 没有授权材料查询端点，因此无法导入。

## 示例\{#example-usage}

```terraform
# Choose the preparation resource for your cloud. Materials are generated at apply.
resource "zillizcloud_customer_managed_encryption_key_authorization_materials" "aws" {
  project_id     = "proj-example"
  region_id      = "aws-us-west-2"
  key_identifier = "arn:aws:kms:us-west-2:123456789012:key/12345678-1234-1234-1234-123456789012"
}

output "aws_trust_policy" {
  value = zillizcloud_customer_managed_encryption_key_authorization_materials.aws.trust_policy
}
output "aws_iam_policy" {
  value = zillizcloud_customer_managed_encryption_key_authorization_materials.aws.iam_policy
}
output "aws_external_id" {
  value = zillizcloud_customer_managed_encryption_key_authorization_materials.aws.external_id
}

resource "zillizcloud_customer_managed_encryption_key_authorization_materials" "gcp" {
  project_id = "proj-example"
  region_id  = "gcp-us-west1"
}

output "gcp_service_account" {
  value = zillizcloud_customer_managed_encryption_key_authorization_materials.gcp.google_cloud_service_account
}
output "gcp_identity_project" {
  value = zillizcloud_customer_managed_encryption_key_authorization_materials.gcp.gcp_project_id
}
# Grant the backend-recommended roles to this service account on the CryptoKey.
# Older snapshots have null recommended_roles; create or explicitly replace the
# materials resource to retrieve current guidance. Plan/refresh never prepare it.
output "gcp_recommended_roles" {
  value = zillizcloud_customer_managed_encryption_key_authorization_materials.gcp.recommended_roles
}

resource "zillizcloud_customer_managed_encryption_key_authorization_materials" "azure" {
  project_id = "proj-example"
  region_id  = "az-eastus"
}

output "azure_federation" {
  value = zillizcloud_customer_managed_encryption_key_authorization_materials.azure.credential
}
```

## Schema\{#schema}

- `credential` (属性) **只读**\
    Azure 工作负载标识联合设置。
    - `cluster_issuer_url` (字符串) **只读**\
        OIDC 签发者 URL。
    - `namespace` (字符串) **只读**\
        Kubernetes 命名空间。
    - `service_account_name` (字符串) **只读**\
        Kubernetes 服务账号名称。
- `external_cred` (属性)\
    云身份。AWS 使用 role_arn 和可选的 external_id；GCP 使用 gcp_project_id 和 service_account_email；Azure 使用 client_id 和 tenant_id。只能配置其中一个云的字段。
    - `client_id` (字符串)\
        Azure 应用程序的客户端 ID。
    - `external_id` (字符串)\
        可选的 AWS 角色信任 External ID，将嵌入到生成的信任策略中。
    - `gcp_project_id` (字符串)\
        包含已准备的服务账号的 GCP 项目。
    - `role_arn` (字符串)\
        AWS IAM 角色 ARN。
    - `service_account_email` (字符串)\
        授权材料返回的已准备好的 GCP 服务账号电子邮件。
    - `tenant_id` (字符串)\
        Azure 租户 ID。
- `external_id` (字符串) **只读**\
    AWS 角色信任 External ID。
- `gcp_project_id` (字符串) **只读**\
    包含已准备的服务账号的 GCP 项目。
- `google_cloud_service_account` (字符串) **只读**\
    已准备好的 GCP 服务账号电子邮件。
- `iam_policy` (字符串) **只读**\
    AWS IAM 策略 JSON，提供 key_identifier 时返回。
- `id` (字符串) **只读**\
    本地授权材料范围：项目 ID / 地域 ID。
- `key_identifier` (字符串)\
    可选的云密钥标识符（Azure 为无版本 URL）。在 AWS 上提供此项即可获得限定该密钥的 IAM 策略。
- `permission` (列表 of 字符串) **只读**\
    为兼容性保留的已废弃 GCP 权限快照。新准备的授权材料中为 null。请改用 recommended_roles。
- `project_id` (字符串) **必填**\
    Zilliz Cloud 项目 ID。
- `recommended_roles` (列表 of 字符串) **只读**\
    API 返回的推荐 GCP IAM 角色。请在目标 CryptoKey 上将这些角色授予 google_cloud_service_account。AWS/Azure 和较旧的已保存授权材料为 null；请替换授权材料资源以获取最新的指导。
- `region_id` (字符串) **必填**\
    Zilliz Cloud 地域 ID：aws-...、gcp-... 或 az-...。
- `trust_policy` (字符串) **只读**\
    AWS 角色信任策略 JSON。
- `zilliz_account` (字符串) **只读**\
    AWS Zilliz 账号 ID 或 IAM 主体 ARN。