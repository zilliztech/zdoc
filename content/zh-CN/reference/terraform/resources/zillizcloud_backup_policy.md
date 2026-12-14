---
title: "zillizcloud_backup_policy（资源） | Cloud"
slug: /terraform/resources/zillizcloud_backup_policy
sidebar_label: "zillizcloud_backup_policy"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理 Zilliz Cloud 集群自动备份的 Zilliz Cloud Terraform Provider 资源，包括备份频率、保留期和可选的跨地域备份副本。 | Cloud"
sidebar_position: 2
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_backup_policy（资源）

用于管理 Zilliz Cloud 集群自动备份的 Zilliz Cloud Terraform Provider 资源，包括备份频率、保留期和可选的跨地域备份副本。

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


# Basic backup policy - backup on weekdays
resource "zillizcloud_backup_policy" "basic" {
  cluster_id     = "in01-your-cluster-id"
  region_id      = "aws-us-east-2"
  frequency      = "1,2,3,4,5" # Monday through Friday
  start_time     = "02:00-04:00"
  retention_days = 7
  enabled        = true
}

# Advanced backup policy with cross-region copies
resource "zillizcloud_backup_policy" "with_cross_region" {
  cluster_id     = "in01-your-cluster-id"
  region_id      = "aws-us-east-2"
  frequency      = "1,3,5,7" # Monday, Wednesday, Friday, Sunday
  start_time     = "03:00-05:00"
  retention_days = 14
  enabled        = true
  cross_region_copies = [
    {
      region_id      = "aws-us-west-2"
      retention_days = 7
    },
    {
      region_id      = "aws-eu-west-1"
      retention_days = 5
    }
  ]
}
```

## Schema\{#schema}

- `cluster_id` (字符串) **必填**\
    要配置备份策略的集群的 ID。

    您可以从 `zillizcloud_cluster` 资源的输出中获取该值。
- `cross_region_copies` (属性 列表)\
    跨地域备份副本的配置。

    这允许您将备份复制到其他地域，以实现灾难恢复。
    - `region_id` (字符串) **必填**\
        跨地域备份副本的目标地域 ID。

        示例：`aws-us-west-2`
    - `retention_days` (数字) **必填**\
        跨地域备份副本的保留天数。

        **有效范围：** 1-30 天
- `enabled` (布尔值)\
    备份策略是否启用。

    默认为 `true`。
- `frequency` (字符串) **必填**\
    以一周中的星期几指定的备份频率。

    使用以逗号分隔的数字列表，其中 1=星期一至 7=星期日。

    **示例：**
    - `"1,2,3,4,5"` - 在工作日备份
    - `"1,3,5"` - 在星期一、星期三、星期五备份
    - `"7"` - 仅在星期日备份
- `id` (字符串) **只读**\
    备份策略资源的唯一标识符。

    **格式：** `/clusters/{cluster_id}/backups/policy`
- `region_id` (字符串) **必填**\
    集群所在的地域 ID。

    示例：`aws-us-east-1`, `gcp-us-west1`
- `retention_days` (数字) **必填**\
    备份的保留天数。

    **有效范围：** 1-30 天
- `start_time` (字符串) **必填**\
    备份可以开始的时间窗口。

    **格式：** `HH:MM-HH:MM`（24 小时制，UTC）

    **示例：** `"02:00-04:00"` - 备份可在 UTC 凌晨 2:00 至 4:00 之间开始