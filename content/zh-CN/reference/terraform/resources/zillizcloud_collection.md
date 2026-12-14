---
title: "zillizcloud_collection（资源） | Cloud"
slug: /terraform/resources/zillizcloud_collection
sidebar_label: "zillizcloud_collection"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理 Zilliz Cloud 数据库中 Collection 的 Zilliz Cloud Terraform Provider 资源。 schema 块必须内联定义。更改 schema、db_name 或 collection_name 会强制替换资源。 | Cloud"
sidebar_position: 10
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_collection（资源）

用于管理 Zilliz Cloud 数据库中 Collection 的 Zilliz Cloud Terraform Provider 资源。
schema 块必须内联定义。更改 schema、db_name 或 collection_name 会强制替换资源。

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

resource "zillizcloud_cluster" "mycluster" {
  cluster_name = "Cluster-03"                        # The name of the cluster
  region_id    = "aws-us-east-2"                     # The region where the cluster will be deployed
  plan         = "Enterprise"                        # The service plan for the cluster
  cu_size      = "1"                                 # The size of the compute unit
  cu_type      = "Performance-optimized"             # The type of compute unit, optimized for performance
  project_id   = data.zillizcloud_project.default.id # Linking to the project ID fetched earlier
}

resource "zillizcloud_database" "mydb" {
  connect_address = zillizcloud_cluster.mycluster.connect_address
  db_name         = "mydb"
  properties = {
    "database.replica.number"     = "1"
    "database.max.collections"    = "10"
    "database.force.deny.writing" = "false"
    "database.force.deny.reading" = "false"
  }
}

resource "zillizcloud_collection" "mycollection" {
  connect_address = zillizcloud_cluster.mycluster.connect_address
  db_name         = zillizcloud_database.mydb.db_name
  collection_name = "mycollection"
  schema = {
    auto_id               = true
    enabled_dynamic_field = false
    fields = [
      {
        field_name = "id"
        data_type  = "Int64"
        is_primary = true
      },
      {
        field_name = "vector"
        data_type  = "FloatVector"
        element_type_params = {
          dim = "128"
        }
      },
      {
        field_name        = "tags"
        data_type         = "Array"
        element_data_type = "VarChar"
        element_type_params = {
          max_length   = "128"
          max_capacity = "100"
        }
      }
    ]
  }
  params = {
    "mmap_enabled"      = true
    "ttl_seconds"       = 86400
    "consistency_level" = "Bounded"
  }
}
```

## Schema\{#schema}

- `collection_name` (字符串) **必填**\
    Collection 的名称。
- `connect_address` (字符串) **必填**\
    目标 Zilliz Cloud 集群的连接地址。
    您可以从 `zillizcloud_cluster` 资源的输出中获取该值，例如：
    `zillizcloud_cluster.example.connect_address`

    **示例：**
    `https://in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534`

    > **注意：** 地址必须包含协议（例如 `https://`）。
- `db_name` (字符串) **必填**\
    包含该 Collection 的数据库的名称。
- `id` (字符串) **只读**\
    由服务生成的 Collection 资源的唯一标识符。

    **格式：**
    `/connections/{db_name}/collections/{collection_name}`

    **示例：**
    `/connections/mydb/collections/mycollection`

    > **注意：** 该值会自动设置，不应手动指定。
- `params` (属性)\
    JSON 格式的高级参数映射。

    **示例：**

    ``
    ```text

    params = {
    	"mmap_enabled"      = true
    	"ttl_seconds"       = 86400
    	"consistency_level" = "Bounded"
    }

    `````

    > 支持字符串、整数和布尔值。
    - `consistency_level` (字符串)\
        该 Collection 的一致性级别。 可选值为 (Bounded|Strong|Session|Eventually)。 默认为 "Bounded"。
        参考：https://github.com/milvus-io/milvus-proto/blob/2.5/go-api/commonpb/common.pb.go#L1001
    - `mmap_enabled` (布尔值)\
        是否为该 Collection 启用内存映射文件。
    - `ttl_seconds` (数字)\
        该 Collection 的存活时间（TTL，单位为秒）。超过该时间后，Collection 将被自动删除。
- `schema` (属性) **必填**\
    定义该 Collection 的 Schema。更改此块将强制替换资源。
    - `auto_id` (布尔值)\
        是否为该 Collection 启用自动 ID 生成。
    - `enabled_dynamic_field` (布尔值)\
        是否为该 Collection 启用动态字段。
    - `fields` (属性 列表) **必填**\
        Collection Schema 的字段定义列表。每个字段描述 Collection 中的一列。
        - `data_type` (字符串) **必填**\
            该字段的数据类型（例如 "INT64"、"FLOAT"、"STRING" 等）。
        - `element_data_type` (字符串)\
            数组元素的数据类型（当 data_type 为 "Array" 时必填）。例如："VarChar"、"Int64"、"Float"。
        - `element_type_params` (映射 of 字符串)\
            元素类型的附加参数（如适用，例如数组字段）。
        - `field_name` (字符串) **必填**\
            该字段的名称。
        - `is_primary` (布尔值)\
            该字段是否为主键。