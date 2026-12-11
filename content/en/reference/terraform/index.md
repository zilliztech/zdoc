---
title: "zillizcloud Provider | Cloud"
slug: /terraform
sidebar_label: "zillizcloud"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "The Zilliz Cloud provider manages Zilliz Cloud projects, clusters, databases, collections, indexes, users and access control through Terraform. | Cloud"
sidebar_position: 0
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud Provider

The Zilliz Cloud provider manages Zilliz Cloud projects, clusters, databases, collections, indexes, users and access control through Terraform.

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
```

## Schema\{#schema}

- `api_key` (String)\
    Zilliz Cloud API Key
- `burst` (Number)\
    The maximum burst for throttle. Defaults to 10.
- `host_address` (String)\
    Zilliz Cloud Host Address
- `qps` (Number)\
    The maximum queries per second (QPS) to the Zilliz Cloud API for each resource. Defaults to 10.0.
- `region_id` (String)\
    Zilliz Cloud Region Id