---
title: "创建备份 | Cloud"
slug: /create-backup
sidebar_label: "创建备份"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "在 Zilliz Cloud 中，备份指的是数据副本，用于在发生数据丢失或系统故障时恢复整个集群或集群中的部分 Collection。 | Cloud"
type: origin
token: zh-create-backup
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/create-backup/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 创建备份

在 Zilliz Cloud 中，备份指的是数据副本，用于在发生数据丢失或系统故障时恢复整个集群或集群中的部分 Collection。

创建备份会产生额外[费用](./storage-cost)，按备份存储所在的云地域计费。所有备份文件均存储在与源集群相同的云地域。例如，部署在`阿里云华东1（杭州）`的集群，其备份也将保存在`阿里云华东1（杭州）`。

<NextChannel action="include">

对于使用 Milvus 3.0.x 的集群，备份会包含已构建的索引文件。创建备份时无法排除这些文件。计算备份存储费用时，系统会计入这些文件的大小。

</NextChannel>

本文将介绍如何**手动创建备份**。如需自动创建备份，请参见[创建自动备份](./schedule-automatic-backups)。

<Admonition type="info" title="说明">

此功能仅限 **Dedicated** 集群使用。

</Admonition>

## 限制说明\{#limits}

- **访问控制**：仅项目管理员、组织管理员或拥有备份权限的自定义角色可执行备份操作。

- **不包含在备份中的内容**：

    - Collection 的 TTL 设置

    - Collection 和字段级别的 `mmap` 配置

    - 默认用户 `db_admin` 的密码（恢复时将重新生成新密码）

- **集群 Shard 设置**：集群的 Shard 信息会被备份，但如果在恢复集群过程中，您选择了减少集群 CU 规格，Shard 数量可能会根据 CU 规格有所调整，详见[使用限制](./limits#shards)。

- **备份任务限制**：

    - 在所有手动备份任务中，只有一个任务可以处于激活或挂起状态。

    - 如果开启了自动备份：

        - 若当前有自动备份正在运行，无法启动手动备份任务。

        - 若当前有手动备份正在进行，自动备份仍将按计划执行。

- 如果组织因欠费被冻结，所有备份文件将在 60 天后自动删除。

## 创建集群备份\{#create-cluster-backup}

您可以备份整个集群，并在需要时恢复整个集群或集群中的部分 Collection。如果您需要进行跨地域备份以实现容灾，请参见[跨地域备份](./backup-to-other-regions)。

### 通过 Web 控制台\{#via-web-console}

以下 Demo 展示如何通过 Zilliz Cloud 控制台创建集群备份。

<Supademo id="cmcsuck620is09st88znq9ysd" title=""  />

<Procedures>

1. 进入目标项目，在左侧导航栏中点击 **备份**。

1. 点击 **+ 手动备份**。

1. 在弹出的对话框中，选择 **集群** 作为 **备份类型**，然后选择需要备份的集群。

1. （可选）设置跨地域备份。

1. 点击 **创建**，提交备份任务。

1. 页面右上角出现任务已提交的提示后，可前往 **任务中心** 查看进度和详情。

</Procedures>

### 通过 RESTful API\{#via-restful-api}

以下示例展示如何为集群 `in01-xxxxxxxxxxxxxx` 创建集群备份。更多 API 参数细节，请参见[创建备份](/reference/restful/create-backup-v2)。

```bash
curl --request POST \
     --url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/create" \
     --header "Authorization: Bearer ${TOKEN}" \
     --header "Content-Type: application/json" \
     --data-raw '{
            "backupType": "CLUSTER"
      }'
```

示例返回结果如下。系统会生成一个备份任务，您可在项目下的[任务中心](./job-center)查看进度：

```bash
{
  "code": 0,
  "data": {
    "backupId": "backup0_c7b18539b97xxxx",
    "backupName": "Dedicated-01_backup2",
    "jobId": "job-031a8e3587ba7zqkadxxxx"
  }
}
```

## 创建 Collection 备份\{#create-collection-backup}

如需备份某个特定 Collection 或集群中的部分 Collection，请创建 Collection 级别的备份。如果您需要进行跨地域备份以实现容灾，请参见[跨地域备份](./backup-to-other-regions)。

### 通过 Web 控制台\{#via-web-console-1}

以下 Demo 展示如何通过控制台创建 Collection 备份。

<Supademo id="cmcsuwoo20jn49st8cbnydkj0" title=""  />

<Procedures>

1. 进入目标项目，在左侧导航栏中点击 **备份**。

1. 点击 **+ 手动备份**。

1. 在弹出的对话框中，选择 **Collection** 作为 **备份类型**。

1. 选择需要备份的集群、Database 和 Collection。

1. （可选）设置跨地域备份。

1. 点击 **创建**，提交备份任务。

1. 页面右上角出现任务已提交的提示后，可前往 **任务中心** 查看进度和详情。

</Procedures>

### 通过 RESTful API\{#via-restful-api-1}

以下示例展示如何为集群 `in01-xxxxxxxxxxxxxx` 中的 `medium_articles` Collection 创建备份。更多 API 参数细节，请参见[创建备份](/reference/restful/create-backup-v2)。

```bash
curl --request POST \
--url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "backupType": "COLLECTION",
    "dbCollections": [
        {
            "collectionNames": [
                "medium_articles"
            ]
        }
    ]
}'
```

示例返回结果如下。系统会生成一个备份任务，您可在项目下的[任务中心](./job-center)查看进度：

```bash
curl --request POST \
--url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "backupType": "COLLECTION",
    "dbCollections": [
        {
            "collectionNames": [
                "medium_articles"
            ]
        }
    ]
}'
```

## 常见问题\{#faqs}

**备份任务一般需要多久？**
备份所需时间取决于数据大小。备份 700 MB 数据大约需要 1 秒。如果集中包含超过 1,000 个 Collection，备份所需时间可能略有延长。

**备份过程中可以执行 DDL 操作吗？**
建议在备份任务进行时避免频繁执行 DDL 操作（如创建或删除 Collection），否则可能导致备份数据不一致。

**删除集群后，手动创建的集群备份文件会被删除吗？**
不会。手动创建的集群备份会被永久保留，即使原集群被删除也不会影响手动创建的备份。您可以按序进行手动删除。
