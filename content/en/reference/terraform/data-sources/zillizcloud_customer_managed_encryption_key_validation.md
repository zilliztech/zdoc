---
title: "zillizcloud_customer_managed_encryption_key_validation (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_customer_managed_encryption_key_validation
sidebar_label: "zillizcloud_customer_managed_encryption_key_validation"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Validates an existing cloud key and identity without registering them. A completed negative validation returns success=false and a message. API request failures produce Terraform diagnostics. Use a lifecycle postcondition to require a successful result. | Cloud"
sidebar_position: 35
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_customer_managed_encryption_key_validation (Data Source)

Validates an existing cloud key and identity without registering them. A completed negative validation returns success=false and a message. API request failures produce Terraform diagnostics. Use a lifecycle postcondition to require a successful result.

## Example Usage\{#example-usage}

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

- `external_cred` (Attributes) **Required**\
    Cloud identity. AWS uses role_arn and optional external_id; GCP uses gcp_project_id and service_account_email; Azure uses client_id and tenant_id.
    - `client_id` (String)\
        Azure application client ID.
    - `external_id` (String)\
        AWS role trust External ID; optional for validation.
    - `gcp_project_id` (String)\
        GCP project containing the prepared service account.
    - `role_arn` (String)\
        AWS IAM role ARN.
    - `service_account_email` (String)\
        Prepared GCP service account email.
    - `tenant_id` (String)\
        Azure tenant ID.
- `key_identifier` (String) **Required**\
    AWS KMS key ARN, GCP CryptoKey resource name or versionless Azure Key Vault key URL (https://\<vault-name>.vault.azure.net/keys/\<key-name>).
- `message` (String) **Read-only**\
    Validation explanation; empty on success.
- `project_id` (String) **Required**\
    Zilliz Cloud project ID.
- `region_id` (String) **Required**\
    Zilliz Cloud region ID: aws-..., gcp-... or az-....
- `success` (Boolean) **Read-only**\
    Whether validation succeeded.