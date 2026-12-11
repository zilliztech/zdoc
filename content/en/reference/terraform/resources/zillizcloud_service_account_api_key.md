---
title: "zillizcloud_service_account_api_key (Resource) | Cloud"
slug: /terraform/resources/zillizcloud_service_account_api_key
sidebar_label: "zillizcloud_service_account_api_key"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Manages an API key belonging to a Service Account. The key inherits all account permissions. The secret is returned only on creation and stored in Terraform state; protect your state backend. Import cannot recover the secret. The owning account must be active when creating or editing keys. Changing expire_days replaces the key; use create_before_destroy when rotating credentials. | Cloud"
sidebar_position: 20
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_service_account_api_key (Resource)

Manages an API key belonging to a Service Account. The key inherits all account permissions. The secret is returned only on creation and stored in Terraform state; protect your state backend. Import cannot recover the secret. The owning account must be active when creating or editing keys. Changing expire_days replaces the key; use create_before_destroy when rotating credentials.

## Example Usage\{#example-usage}

```terraform
resource "zillizcloud_service_account" "ingestion" {
  name = "ingestion-service"
  project_assignments = {
    "proj-a" = ["r-project-writer"]
  }
}

resource "zillizcloud_service_account_api_key" "ingestion" {
  service_account_id = zillizcloud_service_account.ingestion.id
  name               = "ingestion-key"
  description        = "Primary credential"
  expire_days        = 90

  lifecycle {
    create_before_destroy = true
  }
}

output "ingestion_secret" {
  value     = zillizcloud_service_account_api_key.ingestion.secret
  sensitive = true
}
```

## Schema\{#schema}

- `create_time` (String) **Read-only**\
    Creation time in UTC ISO 8601 format.
- `created_by` (String) **Read-only**\
    Creator email or API key ID.
- `creator_name` (String) **Read-only**\
    Creator display name.
- `description` (String)\
    Description, up to 255 characters. An empty string clears it.
- `expire_days` (Number) **Required**\
    Validity in 24-hour days from creation, from 1 to 730. Changes replace the key. Imported keys with a non-integer-day or unlimited lifetime require replacement.
- `expire_time` (String) **Read-only**\
    Expiration time in UTC ISO 8601 format; null for a legacy key without expiration.
- `id` (String) **Read-only**\
    API key ID.
- `name` (String) **Required**\
    Key name, 1–128 characters, without leading or trailing whitespace.
- `secret` (String) **Read-only**\
    Secret returned only when creating the key. Unavailable for imported keys.
- `service_account_id` (String) **Required**\
    Owning Service Account ID. Changes replace the key.

## Import\{#import}

Import is supported using the following syntax:

```shell
terraform import zillizcloud_service_account_api_key.ingestion sa-example/key-example
```