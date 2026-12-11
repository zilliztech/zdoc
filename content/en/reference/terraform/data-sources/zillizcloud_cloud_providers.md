---
title: "zillizcloud_cloud_providers (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_cloud_providers
sidebar_label: "zillizcloud_cloud_providers"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Cloud Providers data source | Cloud"
sidebar_position: 27
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_cloud_providers (Data Source)

Cloud Providers data source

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

data "zillizcloud_cloud_providers" "example" {}

output "ouput" {
  value = data.zillizcloud_cloud_providers.example.cloud_providers
}
```

## Schema\{#schema}

- `cloud_providers` (Attributes List) **Read-only**\
    List of Cloud Providers
    - `cloud_id` (String) **Read-only**\
        Cloud Provider Identifier
    - `description` (String) **Read-only**\
        Cloud Provider Description