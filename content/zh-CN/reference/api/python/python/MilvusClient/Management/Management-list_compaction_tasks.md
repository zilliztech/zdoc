---
title: "list_compaction_tasks() | Python"
slug: /python/python/Management-list_compaction_tasks
sidebar_label: "list_compaction_tasks()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会列出某个 Collection 仍保留的所有 Compaction 任务。 | Python"
type: docx
token: G3gAdImCAoH7wCxiur7co8JTnz8
sidebar_position: 27
keywords: 
  - 向量 Database
  - IVF
  - knn
  - 图像搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - list_compaction_tasks()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# list_compaction_tasks()

此操作会列出某个 Collection 仍保留的所有 Compaction 任务。

<Admonition type="info" icon="📘" title="Notes">

终态任务会受到服务器端垃圾回收的影响，且不构成 Collection 的审计日志。

</Admonition>

## 请求语法\{#request-syntax}

```python
client.list_compaction_tasks(
    collection_name: str,
    timeout: Optional[float] = None
) -> CompactionPlans
```

**参数：**

- **collection_name** （*str*）

    **[必需]**

    Collection 的名称。

- **timeout** （*float* | *None*）

    此操作的超时持续时间。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*CompactionPlans*

**返回：**

具有以下成员的 `CompactionPlans` 对象：

- **compaction_id** （*int*）

    Compaction 任务的 ID。

- **collection_name** （*str*）

    Compaction 任务所运行的 Collection 名称。

- **state** （*State*）

    Compaction 任务的总体状态。可能的值包括 **UndefiedState**、**Executing** 和 **Completed**。

- **plans** （*List[Plan]*）

    Compaction 任务的合并计划。每个 `Plan` 对象具有以下成员：

    - **plan_id** （*int*）

        此 Compaction 计划的 ID。

    - **task_id** （*int*）

        **plan_id** 的别名。

    - **trigger_id** （*int*）

        Compaction 触发器的 ID。

    - **collection_id** （*int*）

        正在执行 Compaction 的 Collection 的 ID。

    - **partition_id** （*int*）

        正在执行 Compaction 的 Partition 的 ID。

    - **channel** （*str*）

        Segment 所属的插入通道。

    - **compaction_type** （*[CompactionType](./Collections-CompactionType)*）

        此 Compaction 的类型。

    - **state** （*[CompactionTaskState](./Collections-CompactionTaskState)*）

        此 Compaction 计划的状态。

    - **failure_reason** （*str*）

        此计划失败的原因，或空字符串。

    - **sources** （*list*）

        要合并的源 Segment 的 ID。

    - **target** （*int*）

        目标 Segment 的 ID。

    - **targets** （*List[int]*）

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

plans = client.list_compaction_tasks(collection_name="my_collection")
print(plans)
```

## 相关方法\{#related-methods}

- [compact()](./Management-compact)

- [get_compaction_plans()](./Management-get_compaction_plans)

- [get_compaction_state()](./Management-get_compaction_state)
