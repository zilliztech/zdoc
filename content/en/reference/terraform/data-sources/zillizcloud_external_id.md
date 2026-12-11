---
title: "zillizcloud_external_id (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_external_id
sidebar_label: "zillizcloud_external_id"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Returns the external ID of the current Zilliz Cloud organization. | Cloud"
sidebar_position: 33
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_external_id (Data Source)

Returns the external ID of the current Zilliz Cloud organization.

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

data "zillizcloud_external_id" "current" {
}

output "external_id" {
  value = data.zillizcloud_external_id.current.external_id
}
```

## Schema\{#schema}

- `external_id` (String) **Read-only**\
    The external ID.
- `id` (String) **Read-only**\
    The ID of the external ID.