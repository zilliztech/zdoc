---
title: "zillizcloud_global_cluster（资源） | Cloud"
slug: /terraform/resources/zillizcloud_global_cluster
sidebar_label: "zillizcloud_global_cluster"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理 Zilliz Cloud Global Cluster 的 Zilliz Cloud Terraform Provider 资源。第一个集群条目会创建为主集群，后续每个条目都会创建为从集群。 | Cloud"
sidebar_position: 14
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_global_cluster（资源）

用于管理 Zilliz Cloud Global Cluster 的 Zilliz Cloud Terraform Provider 资源。第一个集群条目会创建为主集群，后续每个条目都会创建为从集群。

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

resource "zillizcloud_global_cluster" "example" {
  global_cluster_name = "example-global-cluster"
  project_id          = "proj-ebc5ac7f430702aec8c57b"
  cu_type             = "Performance-optimized"
  cu_size             = 1

  cluster = [
    {
      cluster_name = "example-primary"
      region_id    = "aws-us-west-2"
    },
    {
      cluster_name = "example-secondary-eu"
      region_id    = "aws-eu-west-1"
    }
  ]
}
```

## Schema\{#schema}

- `cluster` (属性 列表) **必填**\
    有序的成员集群参数。第一项是主集群；其余项均为从集群。更新可以添加或移除从集群，但现有成员无法就地修改。
    - `cluster_id` (字符串) **只读**\
        由全球集群 API 分配的成员集群标识符。
    - `cluster_name` (字符串) **必填**\
        成员集群名称。
    - `region_id` (字符串) **必填**\
        成员集群的地域 ID。
    - `role` (字符串) **只读**\
        成员角色。取值为 PRIMARY 和 SECONDARY。
    - `status` (字符串) **只读**\
        当前成员集群状态。
- `connect_address` (字符串) **只读**\
    全球端点地址。
- `create_job_id` (字符串) **只读**\
    由全球集群 API 返回的创建操作任务标识符。
- `create_time` (字符串) **只读**\
    创建时间。
- `cu_size` (数字) **必填**\
    主集群和从集群共享的 CU 大小。
- `cu_type` (字符串)\
    主集群和从集群共享的 CU 类型。
- `global_cluster_name` (字符串) **必填**\
    全球集群显示名称。
- `id` (字符串) **只读**\
    全球集群标识符。
- `password` (字符串) **只读**\
    创建时返回的初始数据库密码。
- `project_id` (字符串) **必填**\
    创建全球集群的项目 ID。
- `region_ids` (列表 of 字符串) **只读**\
    按 API 成员顺序排列的成员集群地域 ID。
- `username` (字符串) **只读**\
    创建时返回的初始数据库用户名。