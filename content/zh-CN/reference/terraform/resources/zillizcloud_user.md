---
title: "zillizcloud_user（资源） | Cloud"
slug: /terraform/resources/zillizcloud_user
sidebar_label: "zillizcloud_user"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理 Zilliz Cloud 集群中用户的 Zilliz Cloud Terraform Provider 资源。 该资源支持通过集群的连接地址为特定集群创建、更新和删除用户。 典型用例：管理用于访问控制和租户隔离的数据库用户。 | Cloud"
sidebar_position: 21
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_user（资源）

用于管理 Zilliz Cloud 集群中用户的 Zilliz Cloud Terraform Provider 资源。
该资源支持通过集群的连接地址为特定集群创建、更新和删除用户。
典型用例：管理用于访问控制和租户隔离的数据库用户。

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

data "zillizcloud_project" "default" {
  # Fetching the default project information to be used in cluster provisioning
}

resource "zillizcloud_cluster" "cluster" {
  cluster_name = "Cluster-03"                        # The name of the cluster
  region_id    = "aws-us-east-2"                     # The region where the cluster will be deployed
  plan         = "Enterprise"                        # The service plan for the cluster
  cu_size      = "1"                                 # The size of the compute unit
  cu_type      = "Performance-optimized"             # The type of compute unit, optimized for performance
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}

resource "random_password" "password" {
  length           = 16
  special          = true
  override_special = "!#$%&*()-_=+[]{}<>:?"
}

resource "zillizcloud_user" "myuser" {
  connect_address = zillizcloud_cluster.cluster.connect_address
  username        = "test111"
  password        = random_password.password.result
}
```

## Schema\{#schema}

- `connect_address` (字符串) **必填**\
    目标 Zilliz Cloud 集群的连接地址。
    您可以从 `zillizcloud_cluster` 资源的输出中获取该值，例如：
    `zillizcloud_cluster.example.connect_address`

    **示例：**
    `https://in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534`

    > **注意：** 地址必须包含协议（例如 `https://`）。
- `id` (字符串) **只读**\
    由服务生成的用户资源的唯一标识符。

    **格式：**

    `/connections/{connect_address}/users/{username}`

    **字段：**
    - `connect_address` — 用于连接集群的地址。
    - `username` — 用户名。

    **示例：**

    `/connections/in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534/users/alias`

    > **注意：** 该值会自动设置，不应手动指定。
- `password` (字符串) **必填**\
    用户的密码。

    **最佳实践：** 使用 `random_password` 资源生成强密码。

    > **敏感信息：** 该值不会显示在日志或 Terraform 状态文件中。
- `username` (字符串) **必填**\
    数据库用户的用户名。

    **约束：**
    - 必须在集群内唯一。
    - 应遵循您所在组织的命名规范。