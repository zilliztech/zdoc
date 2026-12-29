---
title: "Snapshot | Cloud"
slug: /snapshots
sidebar_label: "Snapshot"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Snapshot 是 Zilliz Cloud Collection 在某一时间点的镜像。它会捕获 Collection 在指定时间戳的状态，并且只保存 metadata 和 manifest 文件，例如 Schema、Index 以及向量数据文件（binlogs），从而提升存储和恢复效率。 | Cloud"
type: origin
token: zh-snapshots
sidebar_position: 14
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/localized-docs/zh-CN/guides/pages/snapshots/source.md"
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import DocCardList from '@theme/DocCardList';

# Snapshot

Snapshot 是 Zilliz Cloud Collection 在某一时间点的镜像。它会捕获 Collection 在指定时间戳的状态，并且只保存 metadata 和 manifest 文件，例如 Schema、Index 以及向量数据文件（binlogs），从而提升存储和恢复效率。

Snapshot 不能替代 Backup。Snapshot 的创建与恢复速度快，适用于快速回滚、版本管理和测试（数天到数周）等短期场景；而 Backup 是独立、完整、单独存储的数据副本，适用于长期灾难恢复（数周到数年），并能更好地防范对象存储整体故障。

如需创建备份，请参见 [创建备份](./create-backup)。

<Admonition type="info" title="说明">

此功能适用于兼容 Milvus 3.0.x 的 Dedicated 集群，默认可用，无需额外申请开通。全球集群不支持 Snapshot。

</Admonition>

## Snapshot 结构 \{#snapshot-anatomy}

Zilliz Cloud 使用基于 manifest 的 Snapshot 架构，在不复制实际向量数据的情况下，高效完成数据的时间点捕获、存储和恢复。该架构将 metadata 管理与物理数据存储解耦，使轻量级 Snapshot 可以引用对象存储中已有的 Segment 文件。

为 Collection 创建 Snapshot 时，Zilliz Cloud 会收集以下信息：

- **Snapshot metadata**：提供创建 Snapshot 所需的基础信息，包括 Snapshot 名称和描述、目标 Collection ID，以及创建 Snapshot 的时间点。

- **Collection description**：包含目标 Collection 的描述信息，包括 Schema 定义、Partition 信息和属性。

- **Index information**：存储 Index metadata 以及 Index 文件路径。

- **Segment data**：捕获向量数据文件（binlogs）、删除日志（deltalogs）和 Index 文件。

在上述信息中，Zilliz Cloud 会为每个 Segment 生成一个 Apache Avro manifest 文件，并将 Snapshot metadata、Collection description、Index information 以及 manifest 文件路径存储在 JSON 文件中。下面展示了 Snapshot 文件夹结构。

```python
snapshots/{collection_id}/
├── metadata/
│   └── {snapshot_id}.json         # Snapshot metadata（JSON 格式）
│
└── manifests/
    └── {snapshot_id}/             # 每个 Snapshot 对应一个目录
        ├── {segment_id_1}.avro    # 单个 Segment manifest（Avro 格式）
        ├── {segment_id_2}.avro
        └── ...
```

创建 Snapshot 通常只需毫秒级时间；恢复 Snapshot 通常需要数秒到数分钟，具体取决于数据量。

## 存储影响与注意事项 \{#storage-impacts-and-considerations}

一旦 Zilliz Cloud 在 Snapshot 中引用某个 Segment 或 Index 文件，除非你删除该 Snapshot，否则 Zilliz Cloud 不会对这些文件执行垃圾回收。Snapshots 消耗的存储空间与目标 Collection 的规模相关，保留 Snapshot 也会产生对象存储费用。在极端情况下，单个 Snapshot 甚至可能使对象存储成本翻倍。建议你：

- 定期删除旧 Snapshot，以节省存储空间。

- 使用具有描述性的名称和说明，方便后续查找。

- 始终验证 Snapshot 的创建和恢复结果。

- 跟踪 Snapshot 创建时间戳和存储用量。

- 保存恢复任务 ID，便于监控和排查问题。

## 限制与约束 \{#limits-and-restrictions}

<NextChannel action="exclude">

- Snapshot 创建后不可变。
- Snapshot 只能恢复到与原始 Collection 位于同一 Cluster 内的新 Collection。
- 恢复后的 Collection 会保留相同的 Schema、Shard 数量和 Partition 数量。
- 恢复出来的历史数据可能与 TTL 策略冲突。建议您在创建 Snapshot 前禁用 TTL 或调整 TTL 设置。
- 如需在 Zilliz Cloud 上将 Snapshot 用作 `milvus-table` 外部数据源，请将 `external_source` 指向采用 `milvus://` 形式的源 Collection（`milvus://<instance_id>/<db_name>/<collection_name>`）——请参阅 [创建 External Collection](./create-external-collection)。External Collection 的 Snapshot 不能用作数据源。
- Snapshot 在兼容 Milvus 3.0.x 的 Dedicated 集群上可用，并且默认启用，无需申请访问权限。
- Snapshot 在 Global Cluster 上不可用。如果您将 Dedicated 集群转换为 Global Cluster，则转换前创建的任何 Snapshot 都将不可用。

</NextChannel>

<NextChannel action="include">

- Snapshot 创建后不可变。
- Snapshot 只能恢复到尚不存在的新 Collection。在 Cluster 内，Snapshot 只能在源存储上恢复；如需将 Snapshot 迁移到其他存储或另一个 Cluster，请先将其导出，再恢复导出的包（请参阅 [管理 Snapshot](./manage-snapshots)）。
- 恢复后的 Collection 会保留相同的 Schema、Shard 数量和 Partition 数量。
- 恢复出来的历史数据可能与 TTL 策略冲突。建议您在创建 Snapshot 前禁用 TTL 或调整 TTL 设置。
- 如需在 Zilliz Cloud 上将 Snapshot 用作 `milvus-table` 外部数据源，请将 `external_source` 指向采用 `milvus://` 形式（`milvus://<instance_id>/<db_name>/<collection_name>`）的源 Collection——请参阅 [创建 External Collection](./create-external-collection)。External Collection 的 Snapshot 不能用作数据源。
- Snapshot 在兼容 Milvus 3.0.x 的 Dedicated Cluster 上可用。该功能默认启用，无需提交访问申请。
- Snapshot 在 Global Cluster 上不可用。如果将 Dedicated Cluster 转换为 Global Cluster，则转换前创建的任何 Snapshot 都将不可用。

</NextChannel>

## 相关阅读 \{#further-readings}

<DocCardList />
