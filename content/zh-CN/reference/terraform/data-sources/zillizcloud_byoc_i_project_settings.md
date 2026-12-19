---
title: "zillizcloud_byoc_i_project_settings（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_byoc_i_project_settings
sidebar_label: "zillizcloud_byoc_i_project_settings"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理项目配置的 BYOC-I Project Settings 资源。 | Cloud"
sidebar_position: 27
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_i_project_settings（数据源）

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

- `agent_bootstrap_required` (布尔值) **只读**\
    是否应创建 BYOC-I Agent 引导虚拟机。
- `cloud_provider` (字符串) **只读**\
    云服务商
- `data_plane_id` (字符串) **必填**\
    数据平面的 ID
- `id` (字符串) **只读**\
    设置标识符
- `node_quotas` (属性) **只读**
    - `core` (属性) **只读**\
        基础 VM 配置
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
        基础 VM 配置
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
        基础 VM 配置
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
        基础 VM 配置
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
- `private_link_enabled` (布尔值) **只读**\
    是否启用 PrivateLink
- `project_id` (字符串) **必填**\
    项目的 ID
- `project_name` (字符串) **只读**\
    项目名称
- `region` (字符串) **只读**\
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