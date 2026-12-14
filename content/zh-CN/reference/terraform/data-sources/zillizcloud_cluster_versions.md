---
title: "zillizcloud_cluster_versions（数据源） | Cloud"
slug: /terraform/data-sources/zillizcloud_cluster_versions
sidebar_label: "zillizcloud_cluster_versions"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于查询 Dedicated 集群创建或备份恢复时可用的 Milvus 版本系列和通道的 Zilliz Cloud Terraform Provider 数据源。 | Cloud"
sidebar_position: 29
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_cluster_versions（数据源）

用于查询 Dedicated 集群创建或备份恢复时可用的 Milvus 版本系列和通道的 Zilliz Cloud Terraform Provider 数据源。

## 示例\{#example-usage}

```terraform
data "zillizcloud_cluster_versions" "create" {
  region_id = "aws-us-east-2"
}

data "zillizcloud_cluster_versions" "restore" {
  backup_id = "backup-xxxxxxxxxxxxxxxx"
}

output "creation_candidates" {
  value = data.zillizcloud_cluster_versions.create.regions
}

output "restore_candidates" {
  value = data.zillizcloud_cluster_versions.restore.regions
}
```

## Schema\{#schema}

- `backup_id` (字符串)\
    用于查询恢复的备份 ID。省略 region_id 时，API 会解析源地域。
- `region_id` (字符串)\
    要查询的地域。创建时必填。恢复期间，使用备份源地域以外的地域将返回空列表。
- `regions` (属性 列表) **只读**\
    按地域分组的可用版本。API 最多返回一个地域。列表顺序不代表默认选择。
    - `region_id` (字符串) **只读**\
        地域 ID。
    - `versions` (属性 列表) **只读**\
        可用的 Milvus 版本。
        - `channel` (字符串) **只读**\
            版本通道，例如 GA、PUBLIC_PREVIEW 或 ORIGIN。
        - `milvus_version` (字符串) **只读**\
            Milvus 版本系列。