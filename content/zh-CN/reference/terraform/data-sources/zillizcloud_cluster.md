---
title: "zillizcloud_cluster（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_cluster
sidebar_label: "zillizcloud_cluster"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于查询集群的 Zilliz Cloud Terraform Provider 数据源。 | Cloud"
sidebar_position: 30
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_cluster（数据源）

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
  region_id = "gcp-us-west1"
}


data "zillizcloud_cluster" "test" {
  id = "in03-bd4013ae76exxx"
}

output "output" {
  value = data.zillizcloud_cluster.test
}
```

## Schema\{#schema}

- `cluster_name` (字符串) **只读**\
    集群名称。
- `cluster_type` (字符串) **只读**\
    集群关联的 CU 类型。可能取值为 Performance-optimized 和 Capacity-optimized。
- `connect_address` (字符串) **只读**\
    用于连接集群的端点。对于 Free、Serverless 和 Dedicated 集群，这是可从互联网访问的公网端点；对于 BYOC 集群，这是您的 VPC 内的内部地址。
- `create_time` (字符串) **只读**\
    集群的创建时间。
- `cu_size` (数字) **只读**\
    集群关联的 CU 大小。
- `description` (字符串) **只读**\
    集群的可选描述。
- `id` (字符串) **必填**\
    集群 ID。
- `milvus_version` (字符串) **只读**\
    集群当前报告的 Milvus 版本系列。
- `private_link_address` (字符串) **只读**\
    集群的私有端点。您可以设置 PrivateLink，以允许同一云地域中的 VPS 访问您的集群。
- `public_address_enabled` (布尔值) **只读**\
    集群的公网地址是否启用。不适用于 BYOC 集群（它们没有公网地址），此类集群的该值为 null。
- `region_id` (字符串) **只读**\
    集群所在地域的 ID。
- `status` (字符串) **只读**\
    集群的当前状态。可能取值为 INITIALIZING、RUNNING、SUSPENDING 和 RESUMING。