---
title: "zillizcloud_byoc_i_project_settings (Data Source) | Cloud"
slug: /terraform/data-sources/zillizcloud_byoc_i_project_settings
sidebar_label: "zillizcloud_byoc_i_project_settings"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "BYOC-I Project Settings resource for managing project configurations. | Cloud"
sidebar_position: 25
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_i_project_settings (Data Source)

BYOC-I Project Settings resource for managing project configurations.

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


data "zillizcloud_byoc_i_project_settings" "test" {
  project_id    = "<project_id from zillizcloud console>"
  data_plane_id = "<data_plane_id from zillizcloud console>"
}

output "agent_config" {
  value = data.zillizcloud_byoc_i_project_settings.this.op_config
}

output "node_groups" {
  value = data.zillizcloud_byoc_i_project_settings.this.node_quotas
}
```

## Schema\{#schema}

- `agent_bootstrap_required` (Boolean) **Read-only**\
    Whether the BYOC-I agent bootstrap VM should be created.
- `cloud_provider` (String) **Read-only**\
    Cloud provider
- `data_plane_id` (String) **Required**\
    The ID of the data plane
- `id` (String) **Read-only**\
    Settings identifier
- `node_quotas` (Attributes) **Read-only**
    - `core` (Attributes) **Read-only**\
        Fundamental VM configuration
        - `capacity_type` (String) **Read-only**\
            Capacity type (ON_DEMAND or SPOT)
        - `desired_size` (Number) **Read-only**\
            Desired number of instances
        - `disk_size` (Number) **Read-only**\
            Disk size in GB
        - `instance_types` (String) **Read-only**\
            Instance type
        - `max_size` (Number) **Read-only**\
            Maximum number of instances
        - `min_size` (Number) **Read-only**\
            Minimum number of instances
    - `fundamental` (Attributes) **Read-only**\
        Fundamental VM configuration
        - `capacity_type` (String) **Read-only**\
            Capacity type (ON_DEMAND or SPOT)
        - `desired_size` (Number) **Read-only**\
            Desired number of instances
        - `disk_size` (Number) **Read-only**\
            Disk size in GB
        - `instance_types` (String) **Read-only**\
            Instance type
        - `max_size` (Number) **Read-only**\
            Maximum number of instances
        - `min_size` (Number) **Read-only**\
            Minimum number of instances
    - `index` (Attributes) **Read-only**\
        Fundamental VM configuration
        - `capacity_type` (String) **Read-only**\
            Capacity type (ON_DEMAND or SPOT)
        - `desired_size` (Number) **Read-only**\
            Desired number of instances
        - `disk_size` (Number) **Read-only**\
            Disk size in GB
        - `instance_types` (String) **Read-only**\
            Instance type
        - `max_size` (Number) **Read-only**\
            Maximum number of instances
        - `min_size` (Number) **Read-only**\
            Minimum number of instances
    - `search` (Attributes) **Read-only**\
        Fundamental VM configuration
        - `capacity_type` (String) **Read-only**\
            Capacity type (ON_DEMAND or SPOT)
        - `desired_size` (Number) **Read-only**\
            Desired number of instances
        - `disk_size` (Number) **Read-only**\
            Disk size in GB
        - `instance_types` (String) **Read-only**\
            Instance type
        - `max_size` (Number) **Read-only**\
            Maximum number of instances
        - `min_size` (Number) **Read-only**\
            Minimum number of instances
- `op_config` (Attributes) **Read-only**\
    Operation configuration settings
    - `agent_image_url` (String) **Read-only**\
        Agent image URL
    - `token` (String) **Read-only**\
        Operation token
    - `tunnel_client_image_url` (String) **Read-only**\
        Tunnel client image URL. Empty when the data plane uses the legacy combined agent image.
- `private_link_enabled` (Boolean) **Read-only**\
    Private link enabled
- `project_id` (String) **Required**\
    The ID of the project
- `project_name` (String) **Read-only**\
    The name of the project
- `region` (String) **Read-only**\
    AWS region
- `tiered_node_quota` (Attributes) **Read-only**\
    Tiered storage node group quota. Null when tiered storage is not enabled.
    - `capacity_type` (String) **Read-only**\
        Capacity type (ON_DEMAND or SPOT)
    - `desired_size` (Number) **Read-only**\
        Desired number of instances
    - `disk_size` (Number) **Read-only**\
        Disk size in GB
    - `instance_types` (String) **Read-only**\
        Instance type
    - `max_size` (Number) **Read-only**\
        Maximum number of instances
    - `min_size` (Number) **Read-only**\
        Minimum number of instances