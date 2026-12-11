---
title: "zillizcloud_byoc_project (Resource) | Cloud"
slug: /terraform/resources/zillizcloud_byoc_project
sidebar_label: "zillizcloud_byoc_project"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "BYOC Project resource for managing bring-your-own-cloud projects. | Cloud"
sidebar_position: 6
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_project (Resource)

BYOC Project resource for managing bring-your-own-cloud projects.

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

resource "zillizcloud_byoc_project" "this" {
  name   = "MyProject"
  status = "RUNNING"

  aws = {
    region = "aws-us-west-2"

    network = {
      vpc_id = "vpc-0a9a08f81e27c2b69"

      subnet_ids         = ["subnet-0d352e35a68f2f7c7", "subnet-03d0d894d05e0b87b", "subnet-08cf896411a229c8e"]
      security_group_ids = ["sg-02f41431f91303644"]
      vpc_endpoint_id    = "vpce-12345678"
    }
    role_arn = {
      storage       = "arn:aws:iam::999999999999:role/zilliz-stack-17d586-ZillizStorageRole-1jSYHHFWhGkz"
      eks           = "arn:aws:iam::999999999999:role/zilliz-stack-17d586-ZillizEKSRole-D27XZP0XK5do"
      cross_account = "arn:aws:iam::999999999999:role/zilliz-stack-17d586-ZillizBootstrapRole-DAyuQSLZEN9g"
    }
    storage = {
      bucket_id = "zilliz-s3-0af21b"
    }
  }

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

}
```

## Schema\{#schema}

- `aws` (Attributes)\
    AWS configuration for the BYOC project
    - `network` (Attributes) **Required**\
        Network configuration
        - `security_group_ids` (Set of String) **Required**\
            List of security group IDs
        - `subnet_ids` (Set of String) **Required**\
            List of subnet IDs
        - `vpc_endpoint_id` (String)\
            VPC endpoint ID
        - `vpc_id` (String) **Required**\
            VPC ID
    - `region` (String) **Required**\
        AWS region
    - `role_arn` (Attributes) **Required**\
        Role ARN configuration
        - `cross_account` (String) **Required**\
            Cross account role ARN
        - `eks` (String) **Required**\
            EKS role ARN
        - `storage` (String) **Required**\
            Storage role ARN
    - `storage` (Attributes) **Required**\
        Storage configuration
        - `bucket_id` (String) **Required**\
            Storage bucket ID
- `data_plane_id` (String) **Read-only**\
    The ID of the data plane
- `id` (String) **Read-only**\
    Project identifier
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
- `name` (String) **Required**\
    The name of the BYOC project
- `status` (String) **Required**\
    The status of the BYOC project, possible values are RUNNING, STOPPED
- `timeouts` (Block)
    - `create` (String)\
        Timeout defaults to 120 mins. Accepts a string that can be [parsed as a duration](https://pkg.go.dev/time#ParseDuration) consisting of numbers and unit suffixes, such as "30s" or "2h45m". Valid time units are "s" (seconds), "m" (minutes), "h" (hours).
    - `delete` (String)\
        Timeout defaults to 120 mins. Accepts a string that can be [parsed as a duration](https://pkg.go.dev/time#ParseDuration) consisting of numbers and unit suffixes, such as "30s" or "2h45m". Valid time units are "s" (seconds), "m" (minutes), "h" (hours).
    - `update` (String)\
        Timeout defaults to 60 mins. Accepts a string that can be [parsed as a duration](https://pkg.go.dev/time#ParseDuration) consisting of numbers and unit suffixes, such as "30s" or "2h45m". Valid time units are "s" (seconds), "m" (minutes), "h" (hours).