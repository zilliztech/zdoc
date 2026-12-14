---
title: "zillizcloud_user_role（资源） | Cloud"
slug: /terraform/resources/zillizcloud_user_role
sidebar_label: "zillizcloud_user_role"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理 Zilliz Cloud 集群中用户所分配角色的 Zilliz Cloud Terraform Provider 资源。 该资源支持通过集群的连接地址为集群内的特定用户授予或撤销一个或多个角色。 典型用例：为数据库安全和多租户环境管理用户权限和访问控制。 | Cloud"
sidebar_position: 22
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_user_role（资源）

用于管理 Zilliz Cloud 集群中用户所分配角色的 Zilliz Cloud Terraform Provider 资源。
该资源支持通过集群的连接地址为集群内的特定用户授予或撤销一个或多个角色。
典型用例：为数据库安全和多租户环境管理用户权限和访问控制。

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

resource "zillizcloud_user_role" "myuser_role" {
  connect_address = zillizcloud_cluster.standard_plan_cluster.connect_address
  username        = zillizcloud_user.myuser.username
  roles           = ["db_rw"]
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
    由服务生成的用户角色分配的唯一标识符。

    **格式：**  
    `/connections/{connect_address}/users/{username}/roles`

    - `connect_address`：用于连接集群的地址  
    - `username`：用户名

    **示例：**  
    `/connections/in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534/users/alias/roles`

    > **注意：** 该值会自动设置，不应手动指定。
- `roles` (列表 of 字符串) **必填**\
    要分配给用户的角色列表。

    **示例：**  
    `["db_admin", "read_only"]`

    > **注意：** 只能分配集群支持的有效角色。
- `username` (字符串) **必填**\
    要为其分配角色的数据库用户的用户名。

    **约束：**
    - 必须是集群中已有的用户。
    - 应遵循您所在组织的命名规范。