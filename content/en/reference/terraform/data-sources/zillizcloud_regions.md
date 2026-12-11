---
title: "zillizcloud_regions (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_regions
sidebar_label: "zillizcloud_regions"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Cloud Regions data source | Cloud"
sidebar_position: 40
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_regions (Data Source)

Cloud Regions data source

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

data "zillizcloud_regions" "all_regions" {
}

data "zillizcloud_regions" "aws_region" {
  cloud_id = "aws"
}

data "zillizcloud_regions" "gcp_region" {
  cloud_id = "gcp"
}

data "zillizcloud_regions" "azure_region" {
  cloud_id = "azure"
}

output "all_output" {
  value = data.zillizcloud_regions.all_regions.items
}

output "aws_output" {
  value = data.zillizcloud_regions.aws_region.items
}

output "gcp_output" {
  value = data.zillizcloud_regions.gcp_region.items
}

output "azure_output" {
  value = data.zillizcloud_regions.azure_region.items
}
```

## Schema\{#schema}

- `cloud_id` (String)\
    Cloud ID
- `items` (Attributes List) **Read-only**\
    List of Cloud Regions
    - `api_base_url` (String) **Read-only**\
        Cloud Region API Base URL. Deprecated: use `domain` instead.
    - `cloud_id` (String) **Read-only**\
        Cloud Region Identifier
    - `domain` (String) **Read-only**\
        Cloud Region control API domain
    - `region_id` (String) **Read-only**\
        Cloud Region Id
    - `supported_cluster_types` (List of String) **Read-only**\
        Supported cluster types in this region