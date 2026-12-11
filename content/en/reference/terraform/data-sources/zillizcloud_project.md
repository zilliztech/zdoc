---
title: "zillizcloud_project (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_project
sidebar_label: "zillizcloud_project"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Returns a Zilliz Cloud project by ID or name. Use it to reference the default project or a specific project when creating clusters and other resources. | Cloud"
sidebar_position: 39
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_project (Data Source)

Returns a Zilliz Cloud project by ID or name. Use it to reference the default project or a specific project when creating clusters and other resources.

## Example Usage\{#example-usage}

```terraform
terraform {
  required_providers {
    zillizcloud = {
      source = "zilliztech/zillizcloud"
    }
  }
}

provider "zillizcloud" {
}


// specific project
data "zillizcloud_project" "selected_project" {
  id = "proj-xxxxxxxxxxxxxxx"
}

output "selected_project_details" {
  value = data.zillizcloud_project.selected_project
}
```

## Schema\{#schema}

- `create_time` (String) **Read-only**\
    Project creation time returned by the project API.
- `created_at` (Number) **Read-only**\
    Created At
- `id` (String)\
    Project Identifier
- `instance_count` (Number) **Read-only**\
    Instance Count
- `name` (String)\
    Project Name
- `org_type` (String) **Read-only**\
    Organization type returned by the project API.
- `plan` (String) **Read-only**\
    Project plan.
- `project_name` (String) **Read-only**\
    Project Name
- `region_ids` (Set of String) **Read-only**\
    Region IDs bound to the project.