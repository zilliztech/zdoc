---
title: "zillizcloud_private_endpoints (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_private_endpoints
sidebar_label: "zillizcloud_private_endpoints"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List private link endpoints under a project. | Cloud"
sidebar_position: 38
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_private_endpoints (Data Source)

List private link endpoints under a project.

## Example Usage\{#example-usage}

```terraform
data "zillizcloud_private_endpoints" "mine" {
  project_id = "proj-xxxxxxxxxxxxxxxxxxxxxxxx"
}

output "endpoints" {
  value = data.zillizcloud_private_endpoints.mine.endpoints
}
```

## Schema\{#schema}

- `current_page` (Number)\
    Page number (defaults to 1).
- `endpoints` (Attributes List) **Read-only**\
    List of endpoints.
    - `cloud_id` (String) **Read-only**
    - `endpoint_id` (String) **Read-only**
    - `endpoint_service` (String) **Read-only**
    - `endpoint_service_status` (String) **Read-only**
    - `endpoint_status` (String) **Read-only**
    - `gcp_project_id` (String) **Read-only**
    - `region_id` (String) **Read-only**
- `page_size` (Number)\
    Page size (1-100, defaults to 10).
- `project_id` (String) **Required**\
    Project ID.
- `total_count` (Number) **Read-only**\
    Total count of endpoints.