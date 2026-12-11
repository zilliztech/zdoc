---
title: "zillizcloud_gcp_service_account (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_gcp_service_account
sidebar_label: "zillizcloud_gcp_service_account"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Returns the GCP service account associated with the current Zilliz Cloud organization. | Cloud"
sidebar_position: 34
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_gcp_service_account (Data Source)

Returns the GCP service account associated with the current Zilliz Cloud organization.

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

data "zillizcloud_gcp_service_account" "current" {
}

output "service_account" {
  value = data.zillizcloud_gcp_service_account.current.service_account
}
```

## Schema\{#schema}

- `id` (String) **Read-only**\
    The ID of the GCP service account.
- `service_account` (String) **Read-only**\
    The GCP service account.