---
title: "zillizcloud_index（资源） | Cloud"
slug: /terraform/resources/zillizcloud_index
sidebar_label: "zillizcloud_index"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于为 Collection 字段定义索引的 Zilliz Cloud Terraform Provider 资源。 该资源可以独立地附加到 Collection 或从 Collection 分离。 您可以更新或删除索引，而不影响 Collection 资源本身。 | Cloud"
sidebar_position: 15
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_index（资源）

用于为 Collection 字段定义索引的 Zilliz Cloud Terraform Provider 资源。
该资源可以独立地附加到 Collection 或从 Collection 分离。
您可以更新或删除索引，而不影响 Collection 资源本身。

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
  properties = jsonencode({
    "database.replica.number"     = "1"
    "database.max.collections"    = "10"
    "database.force.deny.writing" = "false"
    "database.force.deny.reading" = "false"
  })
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
      }
    ]
  }
  params = {
    "mmap_enabled"      = true
    "ttl_seconds"       = 86400
    "consistency_level" = "Bounded"
  }
}

resource "zillizcloud_index" "myindex" {
  connect_address = zillizcloud_cluster.mycluster.connect_address
  db_name         = zillizcloud_database.mydb.db_name
  collection_name = zillizcloud_collection.mycollection.collection_name
  field_name      = "vector"
  metric_type     = "IP"
  index_name      = "testindex"
  index_type      = "HNSW"
}
```

## Schema\{#schema}

- `collection_name` (字符串) **必填**\
    必填。索引所属的 Collection 的名称。
- `connect_address` (字符串) **必填**\
    目标 Zilliz Cloud 集群的连接地址。
    您可以从 `zillizcloud_cluster` 资源的输出中获取该值，例如：
    `zillizcloud_cluster.example.connect_address`

    **示例：**
    `https://in01-295cd02566647b7.aws-us-east-2.vectordb.zillizcloud.com:19534`

    > **注意：** 地址必须包含协议（例如 `https://`）。
- `db_name` (字符串) **必填**\
    必填。包含该 Collection 的数据库的名称。
- `field_name` (字符串) **必填**\
    必填。要建立索引的字段的名称。
- `id` (字符串) **只读**\
    由服务生成的索引资源的唯一标识符。

    **格式：**`/connections/{db_name}/collections/{collection_name}/indexes/{index_name}`

    **示例：**`/connections/mydb/collections/mycollection/indexes/myindex`

    > **注意：** 该值会自动设置，不应手动指定。
- `index_name` (字符串) **必填**\
    必填。索引的名称。
- `index_type` (字符串) **必填**\
    必填。索引的类型（例如 "IVF_FLAT"、"HNSW" 等）。
- `metric_type` (字符串)\
    可选。索引的度量类型（例如 "L2"、"IP" 等）。