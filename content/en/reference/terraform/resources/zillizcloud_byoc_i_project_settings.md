---
title: "zillizcloud_byoc_i_project_settings (Resource) | Cloud"
slug: /terraform/resources/zillizcloud_byoc_i_project_settings
sidebar_label: "zillizcloud_byoc_i_project_settings"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "BYOC-I Project Settings resource for managing project configurations. | Cloud"
sidebar_position: 5
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_i_project_settings (Resource)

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

resource "zillizcloud_byoc_i_project_settings" "this" {

  cloud_provider = "aws"
  region         = "aws-us-west-2"
  project_name   = "byoc-zilliz-test"

  instances = {
    core = {
      vm    = "m6i.2xlarge"
      count = 3
    }

    fundamental = {
      vm        = "m6i.2xlarge"
      min_count = 1
      max_count = 1
    }

    search = {
      vm        = "m6id.4xlarge"
      min_count = 1
      max_count = 1
    }

    index = {
      vm        = "m6i.2xlarge"
      min_count = 2
      max_count = 2
    }

    auto_scaling = true
    arch         = "X86"
  }

  private_link_enabled = true

}
```

## Schema\{#schema}

- `agent_bootstrap_required` (Boolean) **Read-only**\
    Whether the BYOC-I agent bootstrap VM should be created.
- `cloud_provider` (String) **Required**\
    Cloud provider
- `data_plane_id` (String) **Read-only**\
    The ID of the data plane
- `id` (String) **Read-only**\
    Settings identifier
- `instances` (Attributes) **Required**\
    Instance type configuration
    - `arch` (String)\
        Architecture type (X86 or ARM)
    - `auto_scaling` (Boolean)\
        Enable auto scaling for instances
    - `core` (Attributes) **Required**\
        core VM configuration
        - `count` (Number) **Required**\
            core VM instance count
        - `vm` (String) **Required**\
            Instance type for core virtual machine
    - `fundamental` (Attributes) **Required**\
        fundamental VM configuration
        - `max_count` (Number) **Required**\
            fundamental VM maximum instance count
        - `min_count` (Number) **Required**\
            fundamental VM minimum instance count
        - `vm` (String) **Required**\
            Instance type for fundamental virtual machine
    - `index` (Attributes) **Required**\
        index VM configuration
        - `max_count` (Number) **Required**\
            index VM maximum instance count
        - `min_count` (Number) **Required**\
            index VM minimum instance count
        - `vm` (String) **Required**\
            Instance type for index virtual machine
    - `search` (Attributes) **Required**\
        search VM configuration
        - `max_count` (Number) **Required**\
            search VM maximum instance count
        - `min_count` (Number) **Required**\
            search VM minimum instance count
        - `vm` (String) **Required**\
            Instance type for search virtual machine
- `node_quotas` (Attributes) **Read-only**
    - `core` (Attributes) **Read-only**\
        VM configuration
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
        VM configuration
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
        VM configuration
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
        VM configuration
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
- `private_link_enabled` (Boolean)\
    Private link enabled
- `project_id` (String) **Read-only**\
    The ID of the project
- `project_name` (String) **Required**\
    The name of the project
- `region` (String) **Required**\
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