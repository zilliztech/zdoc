---
title: "zillizcloud_cluster_load_balancer_security_groups（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_cluster_load_balancer_security_groups
sidebar_label: "zillizcloud_cluster_load_balancer_security_groups"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Zilliz Cloud クラスターのロードバランサーセキュリティグループを管理します。 このリソースを使用すると、特定のクラスターのロードバランサーにセキュリティグループを関連付けられます。これにより、クラスターアクセスに対するネットワークレベルのセキュリティ制御が提供されます。 一般的なユースケース: クラウド環境でクラスターのロードバランサーのネットワークアクセス制御とセキュリティ境界を構成します。 | Cloud"
sidebar_position: 8
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_cluster_load_balancer_security_groups（リソース）

Zilliz Cloud クラスターのロードバランサーセキュリティグループを管理します。
このリソースを使用すると、特定のクラスターのロードバランサーにセキュリティグループを関連付けられます。これにより、クラスターアクセスに対するネットワークレベルのセキュリティ制御が提供されます。
一般的なユースケース: クラウド環境でクラスターのロードバランサーのネットワークアクセス制御とセキュリティ境界を構成します。

## 使用例\{#example-usage}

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

- `cluster_id` (文字列) **必須**\
    セキュリティグループを関連付けるクラスターの ID。

    この値は、`zillizcloud_cluster` リソースの出力から取得できます。例:
    `zillizcloud_cluster.example.id`

    **Example:**
    `in01-1234567890abcdef`

    :::note
    この値を変更すると、リソースの再作成が強制されます。
    :::
- `id` (文字列) **読み取り専用**\
    クラスターロードバランサーのセキュリティグループの ID。
- `security_group_ids` (セット of 文字列) **必須**\
    クラスタのロードバランサに関連付けるセキュリティグループ ID のセット。

    **例:**
    `["sg-1234567890abcdef0"]`

    > **注:** セキュリティグループはクラスタと同じ VPC 内に存在し、Zilliz Cloud サービスからアクセス可能である必要があります。