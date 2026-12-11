---
title: "zillizcloud_service_accounts (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_service_accounts
sidebar_label: "zillizcloud_service_accounts"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Lists all matching Service Accounts, including roles and project assignments. Automatically reads all pages. | Cloud"
sidebar_position: 45
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_service_accounts (Data Source)

Lists all matching Service Accounts, including roles and project assignments. Automatically reads all pages.

## Example Usage\{#example-usage}

```terraform
data "zillizcloud_service_accounts" "project" {
  project_id = "proj-a"
  status     = "active"
  name       = "ingestion"
}
```

## Schema\{#schema}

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
    - `id` (String) **Read-only**\
        Service Account ID.
    - `name` (String) **Read-only**\
        Account name.
    - `org_role_id` (String) **Read-only**\
        Organization role ID, or null when no organization role is granted.
    - `project_assignments` (Map of Set of String) **Read-only**\
        Project IDs mapped to granted role ID sets. A null value means the API key cannot view roles in that project.
    - `project_role_ids` (Set of String) **Read-only**\
        Roles in the owning project for a project-local account, or null if the API key cannot view them.
    - `project_scope` (String) **Read-only**\
        Owning project ID, or null for an organization account.
    - `status` (String) **Read-only**\
        Account status.
- `name` (String)\
    Substring filter for the name.
- `project_id` (String)\
    Assigned project ID filter.
- `service_account_id` (String)\
    Substring filter for the Service Account ID.
- `status` (String)\
    Filter by active or disable status.
- `total_count` (Number) **Read-only**\
    Number of returned items.