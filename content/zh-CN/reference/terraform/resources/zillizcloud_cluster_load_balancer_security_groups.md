---
title: "zillizcloud_cluster_load_balancer_security_groups（资源） | Cloud"
slug: /terraform/resources/zillizcloud_cluster_load_balancer_security_groups
sidebar_label: "zillizcloud_cluster_load_balancer_security_groups"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理 Zilliz Cloud 集群负载均衡器安全组的 Zilliz Cloud Terraform Provider 资源。 该资源支持将安全组与特定集群的负载均衡器相关联。这为集群访问提供网络级安全控制。 典型用例：在云环境中为集群负载均衡器配置网络访问控制和安全边界。 | Cloud"
sidebar_position: 8
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_cluster_load_balancer_security_groups（资源）

用于管理 Zilliz Cloud 集群负载均衡器安全组的 Zilliz Cloud Terraform Provider 资源。
该资源支持将安全组与特定集群的负载均衡器相关联。这为集群访问提供网络级安全控制。
典型用例：在云环境中为集群负载均衡器配置网络访问控制和安全边界。

## 示例\{#example-usage}

```terraform
terraform {
  required_providers {
    zillizcloud = {
      source = "zilliztech/zillizcloud"
    }
  }
}

# Configure the Zilliz Cloud provider
provider "zillizcloud" {
}

# Fetch project information
data "zillizcloud_project" "default" {
  # Replace with your actual byoc project ID
  # id = "proj-example123456789"
}

# Create a cluster in byoc project
resource "zillizcloud_cluster" "example" {
  cluster_name = "example-cluster"
  project_id   = data.zillizcloud_project.default.id
  cu_size      = 1
  cu_type      = "Performance-optimized"
}

# Associate security groups with the cluster's load balancer
resource "zillizcloud_cluster_load_balancer_security_groups" "example" {
  cluster_id = zillizcloud_cluster.example.id

  security_group_ids = [
    "sg-0123456789abcdef0", # Replace with your actual security group ID
  ]
}

# Output the cluster connection details
output "cluster_endpoint" {
  description = "The cluster connection endpoint"
  value       = zillizcloud_cluster.example.connect_address
}

output "security_groups" {
  description = "The security groups associated with the cluster load balancer"
  value       = zillizcloud_cluster_load_balancer_security_groups.example.security_group_ids
}
```

## Schema\{#schema}

- `cluster_id` (字符串) **必填**\
    要关联安全组的集群 ID。

    您可以从 `zillizcloud_cluster` 资源的输出中获取此值，例如：
    `zillizcloud_cluster.example.id`

    **示例：**
    `in01-1234567890abcdef`

    > **注意：** 更改此值将强制重新创建该资源。
- `id` (字符串) **只读**\
    集群负载均衡器安全组的 ID。
- `security_group_ids` (集合 of 字符串) **必填**\
    要与集群负载均衡器关联的安全组 ID 集合。

    **示例：**
    `["sg-1234567890abcdef0"]`

    > **注意：** 安全组必须与集群位于同一 VPC 中，且可被 Zilliz Cloud 服务访问。