---
title: "zillizcloud_on_demand_cluster（资源） | Cloud"
slug: /terraform/resources/zillizcloud_on_demand_cluster
sidebar_label: "zillizcloud_on_demand_cluster"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理 On-demand Query Cluster 的 Zilliz Cloud Terraform Provider 资源。由于公开 API 不提供更新端点，可配置字段仅支持通过替换进行更改。 | Cloud"
sidebar_position: 16
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_on_demand_cluster（资源）

用于管理 On-demand Query Cluster 的 Zilliz Cloud Terraform Provider 资源。由于公开 API 不提供更新端点，可配置字段仅支持通过替换进行更改。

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

# The project must have the on-demand cluster feature enabled before creating an on-demand cluster.
data "zillizcloud_project" "default" {
  id = "proj-xxxxxxxxxxxxxxxxxxxxxxx"
}

resource "zillizcloud_on_demand_cluster" "example" {
  cluster_name = "query-cluster-dev"
  project_id   = data.zillizcloud_project.default.id
  region_id    = "aws-us-west-2"
  cu_size      = 8
  auto_suspend = 1800
}
```

## Schema\{#schema}

- `auto_suspend` (数字)\
    按需查询集群的自动挂起时长（单位为秒）。默认为 1800 秒。
- `cluster_name` (字符串) **必填**\
    按需查询集群的名称。
- `create_time` (数字) **只读**\
    创建时间，以 epoch 以来的毫秒数表示。
- `created_by` (字符串) **只读**\
    创建该按需查询集群的身份。
- `cu_size` (数字) **必填**\
    初始 CU 大小。该值必须至少为 8。
- `endpoint` (字符串) **只读**\
    从父 VectorLake 继承的公网端点。
- `id` (字符串) **只读**\
    按需查询集群标识符。
- `max_query_node_cu` (数字)\
    设置后的查询节点 CU 上限。
- `max_query_node_replicas` (数字)\
    设置后的查询节点副本数上限。
- `private_link` (字符串) **只读**\
    可用时，从父 VectorLake 继承的 PrivateLink 端点。
- `project_id` (字符串) **必填**\
    创建该按需查询集群的项目 ID。
- `prompt` (字符串) **只读**\
    指示最近一次创建或删除操作已成功的语句。
- `ready_replicas` (数字) **只读**\
    当前就绪的副本数。
- `region_id` (字符串) **必填**\
    创建该按需查询集群的云地域 ID。
- `replicas` (数字) **只读**\
    当前副本数。
- `status` (字符串) **只读**\
    当前按需查询集群状态。
- `timeouts` (块)
    - `create` (字符串)\
        超时时间默认为 45 分钟。接受可解析为时长的字符串，例如 "30s"、"45m" 或 "1h"。
    - `delete` (字符串)\
        超时时间接受可解析为时长的字符串。API 接受请求后，删除操作即返回。
- `ttl_seconds` (数字) **只读**\
    API 报告的会话 TTL（单位为秒）。