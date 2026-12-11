---
title: "zillizcloud_byoc_i_project_agent (Resource) | Cloud"
slug: /terraform/resources/zillizcloud_byoc_i_project_agent
sidebar_label: "zillizcloud_byoc_i_project_agent"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "BYOC-I Project Agent resource for managing project agents. | Cloud"
sidebar_position: 4
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_i_project_agent (Resource)

BYOC-I Project Agent resource for managing project agents.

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


resource "zillizcloud_byoc_i_project_agent" "this" {
  project_id    = "<project_id from zillizcloud_byoc_i_project_settings>"
  data_plane_id = "<data_plane_id from zillizcloud_byoc_i_project_settings>"
}
```

## Schema\{#schema}

- `data_plane_id` (String) **Required**\
    The ID of the data plane
- `id` (String) **Read-only**\
    Agent identifier
- `project_id` (String) **Required**\
    The ID of the project
- `status` (String) **Read-only**\
    The status of the BYOC agent
- `timeouts` (Block)
    - `create` (String)\
        A string that can be [parsed as a duration](https://pkg.go.dev/time#ParseDuration) consisting of numbers and unit suffixes, such as "30s" or "2h45m". Valid time units are "s" (seconds), "m" (minutes), "h" (hours).
- `wait_until_ready` (Boolean)\
    Wait until the BYOC agent is ready