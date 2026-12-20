---
title: "get_compaction_plans() | Python"
slug: /python/python/Management-get_compaction_plans
sidebar_label: "get_compaction_plans()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作返回特定 Compaction 任务的 Compaction 计划，包括说明将合并哪些 Segment 的合并计划。 | Python"
type: docx
token: XnCrdUF2MoACxExami4c5B5Hnph
sidebar_position: 18
keywords: 
  - HNSW
  - 什么是非结构化数据
  - 向量嵌入
  - 向量存储
  - Zilliz
  - Zilliz Cloud
  - 云
  - get_compaction_plans()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# get_compaction_plans()

此操作返回特定 Compaction 任务的 Compaction 计划，包括说明将合并哪些 Segment 的合并计划。

## 请求语法\{#request-syntax}

```python
client.get_compaction_plans(
    job_id: int,
    timeout: float = None
) -> CompactionPlans
```

**参数：**

- **job_id** (*int*)

    **[必需]**

    由 `compact()` 返回的 Compaction 任务 ID。

- **timeout** (*float* | *None*)

    此操作的超时持续时间。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*CompactionPlans*

**返回：**

具有以下成员的 `CompactionPlans` 对象：

- **compaction_id** (*int*)

    Compaction 任务的 ID。

- **collection_name** (*str*)

    Compaction 任务所运行的 Collection 名称。在 PyMilvus v3.0.2 或更高版本中可用。通过 `get_compaction_plans()` 获取时，此成员为空；请使用 `list_compaction_tasks()` 获取该值。

- **state** (*State*)

    Compaction 任务的总体状态。可能的值包括 **UndefiedState**、**Executing** 和 **Completed**。

- **plans** (*List[Plan]*)

    Compaction 任务的合并计划。每个 `Plan` 对象具有以下成员：

    - **plan_id** (*int*)

        此 Compaction 计划的 ID。

    - **task_id** (*int*)

        **plan_id** 的别名。

    - **trigger_id** (*int*)

        Compaction 触发器的 ID。

    - **collection_id** (*int*)

        正在执行 Compaction 的 Collection 的 ID。

    - **partition_id** (*int*)

        正在执行 Compaction 的 Partition 的 ID。

    - **channel** (*str*)

        Segment 所属的插入通道。

    - **compaction_type** (*[CompactionType](./Collections-CompactionType)*)

        此 Compaction 的类型。

    - **state** (*[CompactionTaskState](./Collections-CompactionTaskState)*)

        此 Compaction 计划的状态。

    - **failure_reason** (*str*)

        此计划失败的原因，或空字符串。

    - **sources** (*list*)

        要合并的源 Segment 的 ID。

    - **target** (*int*)

        目标 Segment 的 ID。

    - **targets** (*List[int]*)

        目标 Segment 的 ID。当服务器未返回多个目标时，会回退到 **target**。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection and insert some data
client.create_collection(collection_name="my_collection", dimension=5)
client.insert(collection_name="my_collection", data=[{"id": i, "vector": [0.1] * 5} for i in range(10)])

# Flush the data so that the inserted segments are sealed and become compactable
client.flush(collection_name="my_collection")

job_id = client.compact(collection_name="my_collection")
plans = client.get_compaction_plans(job_id=job_id)
print(plans)
```
