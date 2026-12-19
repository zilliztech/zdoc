---
title: "zillizcloud_database（资源） | Cloud"
slug: /terraform/resources/zillizcloud_database
sidebar_label: "zillizcloud_database"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理 Zilliz Cloud 集群中数据库的 Zilliz Cloud Terraform Provider 资源。 该资源支持通过集群的连接地址为特定集群创建、查询和删除数据库。 典型用例：管理用于多租户、隔离和数据组织的逻辑数据库。 | Cloud"
sidebar_position: 13
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_database（资源）

用于管理 Zilliz Cloud 集群中数据库的 Zilliz Cloud Terraform Provider 资源。
该资源支持通过集群的连接地址为特定集群创建、查询和删除数据库。
典型用例：管理用于多租户、隔离和数据组织的逻辑数据库。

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

resource "zillizcloud_database" "db" {
  connect_address = zillizcloud_cluster.cluster.connect_address
  db_name         = "db"
  properties = {
    "database.replica.number"     = "1"
    "database.max.collections"    = "10"
    "database.force.deny.writing" = "false"
    "database.force.deny.reading" = "false"
  }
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
- `db_name` (字符串) **必填**\
    要管理的数据库的名称。在集群内必须唯一。
- `id` (字符串) **只读**\
    由服务生成的数据库资源的唯一标识符。

    **格式：**
    `/connections/{connect_address}/databases/{db_name}`
    **字段：**
    - `connect_address` — 用于连接集群的地址。
    - `db_name` — 数据库的名称。

    **示例：**
    `/connections/in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534/databases/mydb`

    > **注意：** 该值会自动设置，不应手动指定。
- `properties` (映射 of 字符串)\
    数据库属性映射。

    **示例：**

    ```text
    {
      "database.replica.number": "3",
      "database.max.collections": "1000",
      "database.force.deny.writing": "true"
    }
    ```

    > 所有值都应以字符串形式提供，内部会转换为相应的类型。 支持的属性可在[此处](https://docs.zilliz.com/reference/restful/create-database-v2)查看

    **参考：** https://github.com/milvus-io/milvus/blob/v2.5.12/pkg/common/common.go#L186
