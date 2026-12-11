---
title: "zillizcloud_private_endpoint (Resource) | Cloud"
slug: /terraform/resources/zillizcloud_private_endpoint
sidebar_label: "zillizcloud_private_endpoint"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Manages a private link endpoint for a Zilliz Cloud project. | Cloud"
sidebar_position: 16
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_private_endpoint (Resource)

Manages a private link endpoint for a Zilliz Cloud project.

## Example Usage\{#example-usage}

```terraform
resource "zillizcloud_private_endpoint" "aws" {
  project_id  = "proj-xxxxxxxxxxxxxxxxxxxxxxxx"
  region_id   = "aws-us-west-2"
  endpoint_id = "vpce-072eaf2b4a747c24f"
}

# GCP example — gcp_project_id is required
resource "zillizcloud_private_endpoint" "gcp" {
  project_id     = "proj-xxxxxxxxxxxxxxxxxxxxxxxx"
  region_id      = "gcp-us-west1"
  endpoint_id    = "my-psc-endpoint"
  gcp_project_id = "my-gcp-project"
}
```

## Schema\{#schema}

- `cloud_id` (String) **Read-only**
- `endpoint_id` (String) **Required**\
    VPC endpoint ID.
- `endpoint_service` (String) **Read-only**
- `endpoint_service_status` (String) **Read-only**
- `endpoint_status` (String) **Read-only**
- `gcp_project_id` (String)\
    GCP project ID (required for GCP regions).
- `id` (String) **Read-only**
- `project_id` (String) **Required**\
    Project ID.
- `region_id` (String) **Required**\
    Cloud region ID.