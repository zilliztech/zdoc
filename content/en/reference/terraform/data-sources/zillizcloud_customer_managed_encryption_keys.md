---
title: "zillizcloud_customer_managed_encryption_keys (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_customer_managed_encryption_keys
sidebar_label: "zillizcloud_customer_managed_encryption_keys"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Lists accessible customer-managed encryption key registrations, including unavailable keys. Fetches all pages internally. Deleted registrations are excluded. | Cloud"
sidebar_position: 36
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_customer_managed_encryption_keys (Data Source)

Lists accessible customer-managed encryption key registrations, including unavailable keys. Fetches all pages internally. Deleted registrations are excluded.

## Example Usage\{#example-usage}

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

- `customer_managed_encryption_keys` (Attributes List) **Read-only**\
    Matching registrations across all pages.
    - `create_time` (String) **Read-only**\
        Creation time in UTC ISO 8601 format, when returned by the API.
    - `external_cred` (Attributes) **Read-only**\
        Cloud identity. AWS uses role_arn and optional external_id; GCP uses gcp_project_id and service_account_email; Azure uses client_id and tenant_id.
        - `client_id` (String) **Read-only**\
            Azure application client ID.
        - `external_id` (String) **Read-only**\
            AWS role trust External ID.
        - `gcp_project_id` (String) **Read-only**\
            GCP project containing the prepared service account.
        - `role_arn` (String) **Read-only**\
            AWS IAM role ARN.
        - `service_account_email` (String) **Read-only**\
            Prepared GCP service account email.
        - `tenant_id` (String) **Read-only**\
            Azure tenant ID.
    - `integration_id` (String) **Read-only**\
        CMEK integration ID.
    - `key_identifier` (String) **Read-only**\
        Cloud KMS key identifier.
    - `message` (String) **Read-only**\
        Availability explanation; empty when available.
    - `region_id` (String) **Read-only**\
        Zilliz Cloud region ID.
    - `status` (String) **Read-only**\
        Key availability: AVAILABLE, UNAVAILABLE or UNKNOWN.
- `project_id` (String) **Required**\
    Zilliz Cloud project ID.
- `region_id` (String)\
    Optional Zilliz Cloud region filter.
- `total` (Number) **Read-only**\
    Number of matching registrations (REST count).