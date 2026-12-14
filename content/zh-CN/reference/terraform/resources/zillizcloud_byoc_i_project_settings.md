---
title: "zillizcloud_byoc_i_project_settings（资源） | Cloud"
slug: /terraform/resources/zillizcloud_byoc_i_project_settings
sidebar_label: "zillizcloud_byoc_i_project_settings"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理项目配置的 BYOC-I Project Settings 资源。 | Cloud"
sidebar_position: 5
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_i_project_settings（资源）

用于管理项目配置的 BYOC-I Project Settings 资源。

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

- `agent_bootstrap_required` (布尔值) **只读**\
    是否应创建 BYOC-I Agent 引导虚拟机。
- `cloud_provider` (字符串) **必填**\
    云服务商
- `data_plane_id` (字符串) **只读**\
    数据平面的 ID
- `id` (字符串) **只读**\
    设置标识符
- `instances` (属性) **必填**\
    实例类型配置
    - `arch` (字符串)\
        架构类型（X86 或 ARM）
    - `auto_scaling` (布尔值)\
        为实例启用自动扩展
    - `core` (属性) **必填**\
        核心 VM 配置
        - `count` (数字) **必填**\
            核心 VM 实例数量
        - `vm` (字符串) **必填**\
            核心虚拟机的实例类型
    - `fundamental` (属性) **必填**\
        基础 VM 配置
        - `max_count` (数字) **必填**\
            基础 VM 最大实例数量
        - `min_count` (数字) **必填**\
            基础 VM 最小实例数量
        - `vm` (字符串) **必填**\
            基础虚拟机的实例类型
    - `index` (属性) **必填**\
        索引 VM 配置
        - `max_count` (数字) **必填**\
            索引 VM 最大实例数量
        - `min_count` (数字) **必填**\
            索引 VM 最小实例数量
        - `vm` (字符串) **必填**\
            索引虚拟机的实例类型
    - `search` (属性) **必填**\
        搜索 VM 配置
        - `max_count` (数字) **必填**\
            搜索 VM 最大实例数量
        - `min_count` (数字) **必填**\
            搜索 VM 最小实例数量
        - `vm` (字符串) **必填**\
            搜索虚拟机的实例类型
- `node_quotas` (属性) **只读**
    - `core` (属性) **只读**\
        VM 配置
        - `capacity_type` (字符串) **只读**\
            容量类型（ON_DEMAND 或 SPOT）
        - `desired_size` (数字) **只读**\
            期望实例数量
        - `disk_size` (数字) **只读**\
            磁盘大小（GB）
        - `instance_types` (字符串) **只读**\
            实例类型
        - `max_size` (数字) **只读**\
            最大实例数量
        - `min_size` (数字) **只读**\
            最小实例数量
    - `fundamental` (属性) **只读**\
        VM 配置
        - `capacity_type` (字符串) **只读**\
            容量类型（ON_DEMAND 或 SPOT）
        - `desired_size` (数字) **只读**\
            期望实例数量
        - `disk_size` (数字) **只读**\
            磁盘大小（GB）
        - `instance_types` (字符串) **只读**\
            实例类型
        - `max_size` (数字) **只读**\
            最大实例数量
        - `min_size` (数字) **只读**\
            最小实例数量
    - `index` (属性) **只读**\
        VM 配置
        - `capacity_type` (字符串) **只读**\
            容量类型（ON_DEMAND 或 SPOT）
        - `desired_size` (数字) **只读**\
            期望实例数量
        - `disk_size` (数字) **只读**\
            磁盘大小（GB）
        - `instance_types` (字符串) **只读**\
            实例类型
        - `max_size` (数字) **只读**\
            最大实例数量
        - `min_size` (数字) **只读**\
            最小实例数量
    - `search` (属性) **只读**\
        VM 配置
        - `capacity_type` (字符串) **只读**\
            容量类型（ON_DEMAND 或 SPOT）
        - `desired_size` (数字) **只读**\
            期望实例数量
        - `disk_size` (数字) **只读**\
            磁盘大小（GB）
        - `instance_types` (字符串) **只读**\
            实例类型
        - `max_size` (数字) **只读**\
            最大实例数量
        - `min_size` (数字) **只读**\
            最小实例数量
- `op_config` (属性) **只读**\
    操作配置设置
    - `agent_image_url` (字符串) **只读**\
        Agent 镜像 URL
    - `token` (字符串) **只读**\
        操作令牌
    - `tunnel_client_image_url` (字符串) **只读**\
        隧道客户端镜像 URL。当数据平面使用旧版组合 Agent 镜像时为空。
- `private_link_enabled` (布尔值)\
    是否启用 PrivateLink
- `project_id` (字符串) **只读**\
    项目的 ID
- `project_name` (字符串) **必填**\
    项目名称
- `region` (字符串) **必填**\
    AWS 地域
- `tiered_node_quota` (属性) **只读**\
    分层存储节点组配额。未启用分层存储时为 null。
    - `capacity_type` (字符串) **只读**\
        容量类型（ON_DEMAND 或 SPOT）
    - `desired_size` (数字) **只读**\
        期望实例数量
    - `disk_size` (数字) **只读**\
        磁盘大小（GB）
    - `instance_types` (字符串) **只读**\
        实例类型
    - `max_size` (数字) **只读**\
        最大实例数量
    - `min_size` (数字) **只读**\
        最小实例数量