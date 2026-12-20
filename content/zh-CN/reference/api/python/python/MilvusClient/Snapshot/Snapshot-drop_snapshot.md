---
title: "drop_snapshot() | Python"
slug: /python/python/Snapshot-drop_snapshot
sidebar_label: "drop_snapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会永久删除快照。快照一旦删除，其数据将无法恢复。 | Python"
type: docx
token: UknCdYmtRoVIZ9xWcLnc02b0ndZ
sidebar_position: 3
keywords: 
  - 信息检索
  - 降维
  - HNSW 算法
  - 向量相似度搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - drop_snapshot()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# drop_snapshot()

此操作会永久删除快照。快照一旦删除，其数据将无法恢复。

## 请求语法\{#request-syntax}

```python
drop_snapshot(
    snapshot_name: str,
    collection_name: str,
    db_name: str = "",
    timeout: Optional[float] = None,
    **kwargs
) -> None
```

**参数：**

- **snapshot_name** （*str*）
**[必需]**
要删除的快照的名称。

- **collection_name** （*str*）
**[必需]**
该快照所属的 Collection 的名称。

- **db_name** （*str*）
该 Collection 所在 Database 的名称。如果此参数留空，则使用默认 Database。

- **timeout** （*Optional[float]*）
RPC 的可选允许时长（以秒为单位）。

**返回类型：**

*None*

**返回：**

None

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    如果快照不存在或操作失败。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

client.drop_snapshot(snapshot_name="backup_20260401", collection_name="my_collection")
```
