---
title: "CompactionTaskState | Python"
slug: /python/python/Collections-CompactionTaskState
sidebar_label: "CompactionTaskState"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "这是一个提供以下常量的枚举。它描述由 `get_compaction_plans()` 返回的 Compaction 计划的状态。 | Python"
type: origin
token: shared-Collections-CompactionTaskState
displayed_sidebar: pythonSidebar

---

# CompactionTaskState

这是一个提供以下常量的枚举。它描述由 `get_compaction_plans()` 返回的 Compaction 计划的状态。

适用于 PyMilvus v3.0.2 或更高版本。

```python
class CompactionTaskState(IntEnum):
    Unknown = 0
    Executing = 1
    Pipelining = 2
    Completed = 3
    Failed = 4
    Timeout = 5
    Analyzing = 6
    Indexing = 7
    Cleaned = 8
    MetaSaved = 9
    Statistic = 10
```

**常量：**

- **Unknown**（0）

    表示未设置 Compaction 任务状态。

- **Executing**（1）

    表示 Compaction 任务正在执行。

- **Pipelining**（2）

    表示 Compaction 任务正在流水线中等待。

- **Completed**（3）

    表示 Compaction 任务已完成。

- **Failed**（4）

    表示 Compaction 任务已失败。

- **Timeout**（5）

    表示 Compaction 任务已超时。

- **Analyzing**（6）

    表示 Compaction 任务正在分析 Segment。

- **Indexing**（7）

    表示 Compaction 任务正在构建索引。

- **Cleaned**（8）

    表示 Compaction 任务已清理。

- **MetaSaved**（9）

    表示 Compaction 任务的元数据已保存。

- **Statistic**（10）

    表示 Compaction 任务正在收集统计信息。

## 示例\{#example}

```python
from pymilvus import MilvusClient, CompactionTaskState

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Retrieve the compaction plans of a compaction job
plans = client.get_compaction_plans(job_id=123456789)

# Check the state of each plan against CompactionTaskState constants
for plan in plans.plans:
    if plan.state == CompactionTaskState.Completed:
        print(f"Plan {plan.plan_id} completed")
```
