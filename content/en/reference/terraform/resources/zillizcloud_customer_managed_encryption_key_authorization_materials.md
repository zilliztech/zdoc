---
title: "zillizcloud_customer_managed_encryption_key_authorization_materials (Resource) | Cloud"
slug: /terraform/resources/zillizcloud_customer_managed_encryption_key_authorization_materials
sidebar_label: "zillizcloud_customer_managed_encryption_key_authorization_materials"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Prepares CMEK authorization materials at apply time. GCP may create or reuse a shared service account. Plan and refresh preserve the saved materials without calling the preparation API. Configure the returned trust policies, GCP recommended roles or Azure federation in your cloud before registering the key. Destroy only removes Terraform state and does not revoke cloud permissions or delete the shared service account. To regenerate materials after platform identity changes, use terraform apply -replace. Import is unavailable because the API has no materials lookup endpoint. | Cloud"
sidebar_position: 12
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_customer_managed_encryption_key_authorization_materials (Resource)

Prepares CMEK authorization materials at apply time. GCP may create or reuse a shared service account. Plan and refresh preserve the saved materials without calling the preparation API. Configure the returned trust policies, GCP recommended roles or Azure federation in your cloud before registering the key. Destroy only removes Terraform state and does not revoke cloud permissions or delete the shared service account. To regenerate materials after platform identity changes, use terraform apply -replace. Import is unavailable because the API has no materials lookup endpoint.

## Example Usage\{#example-usage}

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

- `credential` (Attributes) **Read-only**\
    Azure workload identity federation settings.
    - `cluster_issuer_url` (String) **Read-only**\
        OIDC issuer URL.
    - `namespace` (String) **Read-only**\
        Kubernetes namespace.
    - `service_account_name` (String) **Read-only**\
        Kubernetes service account name.
- `external_cred` (Attributes)\
    Cloud identity. AWS uses role_arn and optional external_id; GCP uses gcp_project_id and service_account_email; Azure uses client_id and tenant_id. Configure fields for one cloud only.
    - `client_id` (String)\
        Azure application client ID.
    - `external_id` (String)\
        Optional AWS role trust External ID to embed in the generated trust policy.
    - `gcp_project_id` (String)\
        GCP project containing the prepared service account.
    - `role_arn` (String)\
        AWS IAM role ARN.
    - `service_account_email` (String)\
        Prepared GCP service account email returned by authorization materials.
    - `tenant_id` (String)\
        Azure tenant ID.
- `external_id` (String) **Read-only**\
    AWS role trust External ID.
- `gcp_project_id` (String) **Read-only**\
    GCP project containing the prepared service account.
- `google_cloud_service_account` (String) **Read-only**\
    Prepared GCP service account email.
- `iam_policy` (String) **Read-only**\
    AWS IAM policy JSON, returned when key_identifier is supplied.
- `id` (String) **Read-only**\
    Local material scope: project ID / region ID.
- `key_identifier` (String)\
    Optional cloud key identifier (versionless URL for Azure). Supply it on AWS to receive a key-scoped IAM policy.
- `permission` (List of String) **Read-only**\
    Deprecated GCP permission snapshot retained for compatibility. Null for newly prepared materials. Use recommended_roles instead.
- `project_id` (String) **Required**\
    Zilliz Cloud project ID.
- `recommended_roles` (List of String) **Read-only**\
    Recommended GCP IAM roles returned by the API. Grant them to google_cloud_service_account on the target CryptoKey. Null for AWS/Azure and older saved materials; replace the materials resource to retrieve current guidance.
- `region_id` (String) **Required**\
    Zilliz Cloud region ID: aws-..., gcp-... or az-....
- `trust_policy` (String) **Read-only**\
    AWS role trust policy JSON.
- `zilliz_account` (String) **Read-only**\
    AWS Zilliz account ID or IAM principal ARN.