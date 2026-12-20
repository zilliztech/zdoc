---
title: "create_snapshot() | Python"
slug: /python/python/Snapshot-create_snapshot
sidebar_label: "create_snapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会创建 Collection 的时间点快照。您可以使用快照备份 Collection 数据和元数据，以便进行灾难恢复或迁移。 | Python"
type: docx
token: C8vld732kopQNMxbHyLcrORNnze
sidebar_position: 1
keywords: 
  - Faiss
  - 视频搜索
  - AI 幻觉
  - AI Agent
  - Zilliz
  - Zilliz Cloud
  - 云
  - create_snapshot()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# create_snapshot()

此操作会创建 Collection 的时间点快照。您可以使用快照备份 Collection 数据和元数据，以便进行灾难恢复或迁移。

## 请求语法\{#request-syntax}

```python
client.create_snapshot(
    snapshot_name: str,
    collection_name: str,
    db_name: str = "",
    description: str = "",
    compaction_protection_seconds: int = 0,
    timeout: Optional[float] = None
) -> None
```

**参数：**

- **snapshot_name** （*str*）

    **[必需]**

    快照的唯一名称。不得与现有快照名称冲突。

- **collection_name** （*str*）

    **[必需]**

    要创建快照的 Collection 的名称。

- **db_name** （*str*）

    包含该 Collection 的 Database 的名称。该值默认为当前活跃的 Database。

- **description** （*str*）

    快照的可选人类可读描述。

- **compaction_protection_seconds** （*int*）

    此快照引用的 Segment 免受 Compaction 影响的持续时间，单位为秒。值 **0** 表示不提供保护。该值默认为 **0**。

- **timeout** （*Optional[float]*）

    允许 RPC 执行的持续时间，单位为秒，此参数为可选。如果未提供，则使用默认的客户端超时时间。

**返回类型：**

*NoneType*

**返回：**

None

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    如果 Collection 不存在、快照名称已被使用，或操作因任何其他原因失败，则会引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Recommended: flush before creating snapshot to persist in-memory data
client.flush(collection_name="my_collection")

client.create_snapshot(
    snapshot_name="backup_20260418",
    collection_name="my_collection",
    description="Daily backup before schema change",
    compaction_protection_seconds=3600,
)
```

## 相关方法\{#related-methods}

- [describe_snapshot()](./Snapshot-describe_snapshot)

- [drop_snapshot()](./Snapshot-drop_snapshot)

- [list_snapshots()](./Snapshot-list_snapshots)

- [restore_snapshot()](./Snapshot-restore_snapshot)

- [pin_snapshot_data()](./Snapshot-pin_snapshot_data)
