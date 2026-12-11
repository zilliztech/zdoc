---
title: "zillizcloud_private_endpoint_services (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_private_endpoint_services
sidebar_label: "zillizcloud_private_endpoint_services"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List available private link endpoint services for a region. | Cloud"
sidebar_position: 37
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_private_endpoint_services (Data Source)

List available private link endpoint services for a region.

## Example Usage\{#example-usage}

```terraform
data "zillizcloud_private_endpoint_services" "this" {
  region_id = "aws-us-west-2"
}

output "available_services" {
  value = data.zillizcloud_private_endpoint_services.this.endpoint_services[0].endpoint_service
}
```

## Schema\{#schema}

- `current_page` (Number)\
    Page number (defaults to 1).
- `endpoint_services` (Attributes List) **Read-only**\
    List of endpoint services.
    - `cloud_id` (String) **Read-only**
    - `endpoint_service` (String) **Read-only**
    - `region_id` (String) **Read-only**
    - `whitelist_required` (Boolean) **Read-only**
- `page_size` (Number)\
    Page size (1-100, defaults to 10).
- `region_id` (String) **Required**\
    Cloud region ID.
- `total_count` (Number) **Read-only**\
    Total count of endpoint services.