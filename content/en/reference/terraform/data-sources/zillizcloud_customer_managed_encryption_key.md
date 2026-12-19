---
title: "zillizcloud_customer_managed_encryption_key (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_customer_managed_encryption_key
sidebar_label: "zillizcloud_customer_managed_encryption_key"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Reads a customer-managed encryption key registration by integration ID, including unavailable keys. | Cloud"
sidebar_position: 34
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_customer_managed_encryption_key (Data Source)

Reads a customer-managed encryption key registration by integration ID, including unavailable keys.

## Example Usage\{#example-usage}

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
- `id` (String) **Required**\
    CMEK integration ID.
- `key_identifier` (String) **Read-only**\
    Cloud KMS key identifier.
- `message` (String) **Read-only**\
    Availability explanation; empty when available.
- `project_id` (String) **Read-only**\
    Owning Zilliz Cloud project ID.
- `region_id` (String) **Read-only**\
    Zilliz Cloud region ID.
- `related_clusters` (Attributes List) **Read-only**\
    Associated clusters.
    - `cluster_id` (String) **Read-only**\
        Cluster ID.
    - `cluster_name` (String) **Read-only**\
        Cluster name.
- `status` (String) **Read-only**\
    Key availability: AVAILABLE, UNAVAILABLE or UNKNOWN.