---
title: "zillizcloud_service_account_api_keys (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_service_account_api_keys
sidebar_label: "zillizcloud_service_account_api_keys"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Lists all matching Service Account API key metadata. Secrets are never returned. Automatically reads all pages. | Cloud"
sidebar_position: 44
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_service_account_api_keys (Data Source)

Lists all matching Service Account API key metadata. Secrets are never returned. Automatically reads all pages.

## Example Usage\{#example-usage}

```terraform
data "zillizcloud_service_account_api_keys" "existing" {
  service_account_id = "sa-example"
  name               = "ingestion"
}
```

## Schema\{#schema}

- `api_key_id` (String)\
    Substring filter for the API key ID.
- `items` (Attributes List) **Read-only**\
    Matching records.
    - `create_time` (String) **Read-only**\
        Creation time in UTC ISO 8601 format.
    - `created_by` (String) **Read-only**\
        Creator identifier.
    - `creator_name` (String) **Read-only**\
        Creator display name.
    - `description` (String) **Read-only**\
        Description.
    - `expire_time` (String) **Read-only**\
        Expiration time in UTC ISO 8601 format, or null.
    - `id` (String) **Read-only**\
        API key ID.
    - `name` (String) **Read-only**\
        Key name.
    - `service_account_id` (String) **Read-only**\
        Owning Service Account ID.
- `name` (String)\
    Substring filter for the name.
- `service_account_id` (String) **Required**\
    Owning Service Account ID.
- `total_count` (Number) **Read-only**\
    Number of returned items.