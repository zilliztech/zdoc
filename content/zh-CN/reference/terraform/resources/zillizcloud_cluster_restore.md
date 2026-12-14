---
title: "zillizcloud_cluster_restore（资源） | Cloud"
slug: /terraform/resources/zillizcloud_cluster_restore
sidebar_label: "zillizcloud_cluster_restore"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "将已有备份恢复到源集群所在地域中的新 Dedicated 集群。名称、描述和 CU 大小会就地更新。更改源集群、备份、目标项目、Collection 状态或版本选择会替换集群，并可能删除恢复之后新增的数据。跟踪恢复作业需要对目标项目具有可观测性读取权限。作业失败或被取消会导致 apply 失败，并保护已记录的目标集群不被自动删除。如果目标集群消失，后续执行 plan 可以重试恢复。观测超时会以警告方式记录目标集群和作业，以便 refresh 恢复跟踪。在观测到成功之前，读取作业失败会阻塞 refresh 和 apply。 | Cloud"
sidebar_position: 9
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_cluster_restore（资源）

将已有备份恢复到源集群所在地域中的新 Dedicated 集群。名称、描述和 CU 大小会就地更新。更改源集群、备份、目标项目、Collection 状态或版本选择会替换集群，并可能删除恢复之后新增的数据。跟踪恢复作业需要对目标项目具有可观测性读取权限。作业失败或被取消会导致 apply 失败，并保护已记录的目标集群不被自动删除。如果目标集群消失，后续执行 plan 可以重试恢复。观测超时会以警告方式记录目标集群和作业，以便 refresh 恢复跟踪。在观测到成功之前，读取作业失败会阻塞 refresh 和 apply。

## 示例\{#example-usage}

```terraform
resource "zillizcloud_cluster_restore" "from_backup" {
  source_cluster_id = "in01-xxxxxxxxxxxxxxxx"
  backup_id         = "backup-xxxxxxxxxxxxxxxx"
  project_id        = "proj-xxxxxxxxxxxxxxxx"
  cluster_name      = "restored-cluster"
  cu_size           = 1

  # Choose a version returned by the restore candidates query for this backup.
  version = {
    milvus_version = "2.6.x"
    channel        = "ORIGIN"
  }

  timeouts {
    create = "60m"
  }
}

output "restore_status" {
  value = zillizcloud_cluster_restore.from_backup.restore_status
}
```

## Schema\{#schema}

- `backup_id` (字符串) **必填**\
    要恢复的备份 ID。
- `cluster_name` (字符串) **必填**\
    恢复后集群的名称。
- `collection_status` (字符串)\
    恢复后的 Collection 是保留（KEEP）还是释放（RELEASE）。默认为 RELEASE。
- `connect_address` (字符串) **只读**\
    恢复后集群的端点。
- `cu_size` (数字) **必填**\
    恢复后集群的计算单元数量。
- `description` (字符串)\
    恢复后集群的描述。省略时，将跟踪当前描述。
- `id` (字符串) **只读**\
    新集群的 ID。
- `job_id` (字符串) **只读**\
    异步恢复任务的 ID。
- `milvus_version` (字符串) **只读**\
    恢复后集群当前报告的 Milvus 版本系列。
- `password` (字符串) **只读**\
    恢复提交时返回的默认数据库密码。
- `project_id` (字符串) **必填**\
    目标项目的 ID。
- `region_id` (字符串) **只读**\
    已恢复集群所在的地域。
- `restore_status` (字符串) **只读**\
    已知的最新恢复任务状态。如果等待超时，Terraform 会记录已接受的集群和任务，以便 refresh 继续跟踪它们。
- `restore_version_policy` (字符串)\
    使用 LATEST 或 ORIGINAL 策略进行恢复。与 version 冲突。两者都省略时使用 API 默认值。
- `source_cluster_id` (字符串) **必填**\
    拥有该备份的集群 ID。
- `timeouts` (块)
    - `create` (字符串)\
        等待恢复完成的时间。默认为 45 分钟。提交后，超时会产生警告，并将集群 ID 和任务 ID 保留在 state 中。
    - `delete` (字符串)\
        删除请求允许使用的时间。默认为 2 分钟。
    - `update` (字符串)\
        应用集群变更所需的时间。默认为 30 分钟。
- `username` (字符串) **只读**\
    恢复提交时返回的默认数据库用户名。
- `version` (属性)\
    从该备份的候选版本中显式选择的版本。与 restore_version_policy 冲突。
    - `channel` (字符串) **必填**\
        所选 Milvus 版本的发布通道。
    - `milvus_version` (字符串) **必填**\
        Milvus 版本系列，例如 `2.6.x`。

## 导入\{#import}

可以使用以下语法导入：

```shell
# Import an existing restored cluster without starting a new restore.
# Use target_cluster_id,source_cluster_id,backup_id for a configuration using restore defaults.
terraform import zillizcloud_cluster_restore.from_backup 'in01-target,in01-source,backup-abcdefghijklmnop'

# Append job_id,collection_status,version_or_policy when the configuration uses those settings.
# Leave an optional position empty to skip it. The collection status defaults to RELEASE.
# version_or_policy accepts a series and channel separated by a colon, or ORIGINAL or LATEST.
# Use the values from the original restore and verify that the next plan has no replacement.
terraform import zillizcloud_cluster_restore.from_backup 'in01-target,in01-source,backup-abcdefghijklmnop,job-abcdefghijklmnop,RELEASE,2.6.x:ORIGIN'

# Import reads the existing cluster. The credentials from the original restore are unavailable.
# If a restore failed and the target still exists, inspect it before deleting it outside Terraform.
# A later apply can retry after the failed target has been removed.
```