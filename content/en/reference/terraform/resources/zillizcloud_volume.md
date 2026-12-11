---
title: "zillizcloud_volume (Resource) | Cloud"
slug: /terraform/resources/zillizcloud_volume
sidebar_label: "zillizcloud_volume"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Manages a volume in a Zilliz Cloud project. | Cloud"
sidebar_position: 23
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_volume (Resource)

Manages a volume in a Zilliz Cloud project.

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

resource "zillizcloud_volume" "managed" {
  project_id  = "proj-example"
  region_id   = "aws-us-west-2"
  volume_name = "terraform-managed-volume"
}

resource "zillizcloud_volume" "external" {
  project_id             = "proj-example"
  region_id              = "aws-us-west-2"
  volume_name            = "terraform-external-volume"
  type                   = "EXTERNAL"
  storage_integration_id = "storage-integration-example"
  path                   = "terraform/external-volume/"
}
```

## Schema\{#schema}

- `create_time` (String) **Read-only**\
    Volume creation time.
- `id` (String) **Read-only**\
    Volume name used as the Terraform resource ID.
- `path` (String)\
    Storage path. If specified, it must be empty or end with '/'.
- `project_id` (String) **Required**\
    Project ID.
- `region_id` (String) **Required**\
    Cloud region ID.
- `status` (String) **Read-only**\
    Current volume status.
- `storage_integration_id` (String)\
    Storage integration ID for external volumes.
- `type` (String)\
    Volume type. Valid values are MANAGED and EXTERNAL.
- `volume_name` (String) **Required**\
    Volume name.