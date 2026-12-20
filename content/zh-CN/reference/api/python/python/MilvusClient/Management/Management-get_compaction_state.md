---
title: "get_compaction_state() | Python"
slug: /python/python/Management-get_compaction_state
sidebar_label: "get_compaction_state()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此操作返回 Compaction 作业的当前状态。请在调用 `compact()` 后使用此操作，以确认 Compaction 已完成。 | Python"
type: docx
token: MSDVdu103obklexX8GvcW5cWnCf
sidebar_position: 19
keywords: 
  - 混合向量搜索
  - 视频去重
  - 视频相似度搜索
  - 向量检索
  - zilliz
  - zilliz cloud
  - 云
  - get_compaction_state()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# get_compaction_state()

此操作返回 Compaction 作业的当前状态。请在调用 `compact()` 后使用此操作，以确认 Compaction 已完成。

<Admonition type="info" icon="📘" title="Notes">

此方法之前名为 `get_compact_state()`。其行为完全相同。

</Admonition>

## 请求语法\{#request-syntax}

```python
client.get_compaction_state(
    job_id: int,
    timeout: float = None
) -> str
```

**参数：**

- **job_id** (*int*)

    **[必需]**

    由 `compact()` 返回的 Compaction 作业 ID。

- **timeout** (*float* | *None*)

    此操作的超时时间。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*str*

**返回：**

Compaction 作业的状态名称。可能的值包括 `"UndefiedState"`、`"Executing"` 和 `"Completed"`。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当作业 ID 无效或服务器遇到错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection and insert some data
client.create_collection(collection_name="my_collection", dimension=4)
client.insert(collection_name="my_collection", data=[{"id": i, "vector": [0.1] * 4} for i in range(10)])

# Flush the data so that the inserted segments are sealed and become compactable
client.flush(collection_name="my_collection")

# Start compaction and check its state
job_id = client.compact(collection_name="my_collection")
state = client.get_compaction_state(job_id=job_id)
print(state)  # "Executing" or "Completed"
```

