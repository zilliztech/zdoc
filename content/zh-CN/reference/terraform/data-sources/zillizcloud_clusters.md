---
title: "zillizcloud_clusters（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_clusters
sidebar_label: "zillizcloud_clusters"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于查询集群的 Zilliz Cloud Terraform Provider 数据源。 | Cloud"
sidebar_position: 32
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_clusters（数据源）

用于查询集群的 Zilliz Cloud Terraform Provider 数据源。

## 示例\{#example-usage}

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

data "zillizcloud_clusters" "example" {}

output "clusters" {
  value = data.zillizcloud_clusters.example.clusters
}
```

## Schema\{#schema}

- `clusters` (属性 列表) **只读**\
    集群列表
    - `cluster_name` (字符串) **只读**\
        集群名称。
    - `cluster_type` (字符串) **只读**\
        集群关联的 CU 类型。可能取值为 Performance-optimized 和 Capacity-optimized。
    - `connect_address` (字符串) **只读**\
        集群的公网端点。您可以通过公网使用该端点连接集群。
    - `create_time` (字符串) **只读**\
        集群的创建时间。
    - `cu_size` (数字) **只读**\
        集群关联的 CU 大小。
    - `description` (字符串) **只读**\
        集群的可选描述。
    - `id` (字符串) **只读**\
        集群 ID。
    - `private_link_address` (字符串) **只读**\
        集群的私有端点。您可以设置 PrivateLink，以允许同一云地域中的 VPS 访问您的集群。
    - `region_id` (字符串) **只读**\
        集群所在地域的 ID。
    - `status` (字符串) **只读**\
        集群的当前状态。可能取值为 INITIALIZING、RUNNING、SUSPENDING 和 RESUMING。
- `id` (字符串) **只读**\
    集群标识符