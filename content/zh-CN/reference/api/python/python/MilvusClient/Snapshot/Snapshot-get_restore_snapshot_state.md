---
title: "get_restore_snapshot_state() | Python"
slug: /python/python/Snapshot-get_restore_snapshot_state
sidebar_label: "get_restore_snapshot_state()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会查询异步恢复快照任务的状态和进度。 | Python"
type: docx
token: Ky0pdpA6WorUvbxwN3ucwUjgnec
sidebar_position: 4
keywords: 
  - 托管 Milvus
  - Serverless 向量 Database
  - Milvus 开源
  - Milvus 如何工作
  - Zilliz
  - Zilliz Cloud
  - 云
  - get_restore_snapshot_state()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# get_restore_snapshot_state()

此操作会查询异步恢复快照任务的状态和进度。

## 请求语法\{#request-syntax}

```python
get_restore_snapshot_state(
    job_id: int,
    timeout: Optional[float] = None,
    **kwargs
) -> RestoreSnapshotJobInfo
```

**参数：**

- **job_id** （*int*）
**[必需]**
`restore_snapshot()` 返回的恢复任务 ID。

- **timeout** （*Optional[float]*）
允许 RPC 执行的可选时长，单位为秒。

**返回类型：**

*RestoreSnapshotJobInfo*

**返回：**

一个包含恢复任务信息的数据类，其字段如下：

```python
{
    'job_id': int,
    'snapshot_name': str,
    'db_name': str,
    'collection_name': str,
    'state': str,
    'progress': int,
    'reason': str,
    'start_time': int,
    'time_cost': int
}
```

**参数：**

- **job_id** （*int*）

    恢复任务 ID。

- **snapshot_name** （*str*）

    正在恢复的快照名称。

- **db_name** （*str*）

    目标 Database 名称。

- **collection_name** （*str*）

    目标 Collection 名称。

- **state** （*str*）

    当前状态。可选值：*RestoreSnapshotNone*、*RestoreSnapshotPending*、*RestoreSnapshotExecuting*、*RestoreSnapshotCompleted* 和 *RestoreSnapshotFailed*。

- **progress** （*int*）

    进度百分比（0 到 100）。

- **reason** （*str*）

    如果任务失败，则为错误原因。

- **start_time** （*int*）

    开始时间戳，单位为毫秒。

- **time_cost** （*int*）

    时间开销，单位为毫秒。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    如果任务 ID 无效或操作失败。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

state = client.get_restore_snapshot_state(job_id=12345)
print(f"State: {state.state}")
print(f"Progress: {state.progress}%")

if state.state == "RestoreSnapshotFailed":
    print(f"Error: {state.reason}")
```
