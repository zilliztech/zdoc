---
title: "zillizcloud_on_demand_cluster (Resource) | Cloud"
slug: /terraform/resources/zillizcloud_on_demand_cluster
sidebar_label: "zillizcloud_on_demand_cluster"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "On-demand Query Cluster resource. Configurable fields are replacement-only because the public API does not expose an update endpoint. | Cloud"
sidebar_position: 14
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_on_demand_cluster (Resource)

On-demand Query Cluster resource. Configurable fields are replacement-only because the public API does not expose an update endpoint.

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

# The project must have the on-demand cluster feature enabled before creating an on-demand cluster.
data "zillizcloud_project" "default" {
  id = "proj-xxxxxxxxxxxxxxxxxxxxxxx"
}

resource "zillizcloud_on_demand_cluster" "example" {
  cluster_name = "query-cluster-dev"
  project_id   = data.zillizcloud_project.default.id
  region_id    = "aws-us-west-2"
  cu_size      = 8
  auto_suspend = 1800
}
```

## Schema\{#schema}

- `auto_suspend` (Number)\
    Auto-suspend duration in seconds for the on-demand Query Cluster. Defaults to 1800 seconds.
- `cluster_name` (String) **Required**\
    The name of the on-demand Query Cluster.
- `create_time` (Number) **Read-only**\
    Creation time in milliseconds since epoch.
- `created_by` (String) **Read-only**\
    Identity that created the on-demand Query Cluster.
- `cu_size` (Number) **Required**\
    The initial CU size. The value must be at least 8.
- `endpoint` (String) **Read-only**\
    Public endpoint inherited from the parent VectorLake.
- `id` (String) **Read-only**\
    On-demand Query Cluster identifier.
- `max_query_node_cu` (Number)\
    Maximum query node CU when set.
- `max_query_node_replicas` (Number)\
    Maximum query node replicas when set.
- `private_link` (String) **Read-only**\
    Private link endpoint inherited from the parent VectorLake, when available.
- `project_id` (String) **Required**\
    The ID of the project where the on-demand Query Cluster is created.
- `prompt` (String) **Read-only**\
    The statement indicating that the latest create or delete operation succeeded.
- `ready_replicas` (Number) **Read-only**\
    Current ready replica count.
- `region_id` (String) **Required**\
    The ID of the cloud region where the on-demand Query Cluster is created.
- `replicas` (Number) **Read-only**\
    Current replica count.
- `status` (String) **Read-only**\
    Current on-demand Query Cluster status.
- `timeouts` (Block)
    - `create` (String)\
        Timeout defaults to 45 mins. Accepts a string that can be parsed as a duration such as "30s", "45m", or "1h".
    - `delete` (String)\
        Timeout accepts a string that can be parsed as a duration. Delete returns after the API accepts the request.
- `ttl_seconds` (Number) **Read-only**\
    Session TTL in seconds as reported by the API.