---
title: "CompactionTaskState | Python"
slug: /python/python/Collections-CompactionTaskState
sidebar_label: "CompactionTaskState"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "これは、以下の定数を提供する列挙型です。`get_compaction_plans()` から返される Compaction プランの状態を表します。 | Python"
type: origin
token: shared-Collections-CompactionTaskState
displayed_sidebar: pythonSidebar

---

# CompactionTaskState

これは、以下の定数を提供する列挙型です。`get_compaction_plans()` から返される Compaction プランの状態を表します。

PyMilvus v3.0.2 以降で利用できます。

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

**定数：**

- **Unknown**（0）

    Compaction タスクの状態が設定されていないことを示します。

- **Executing**（1）

    Compaction タスクが実行中であることを示します。

- **Pipelining**（2）

    Compaction タスクがパイプラインで待機していることを示します。

- **Completed**（3）

    Compaction タスクが完了したことを示します。

- **Failed**（4）

    Compaction タスクが失敗したことを示します。

- **Timeout**（5）

    Compaction タスクがタイムアウトしたことを示します。

- **Analyzing**（6）

    Compaction タスクがセグメントを分析していることを示します。

- **Indexing**（7）

    Compaction タスクがインデックスを構築していることを示します。

- **Cleaned**（8）

    Compaction タスクがクリーンアップされたことを示します。

- **MetaSaved**（9）

    Compaction タスクのメタデータが保存されたことを示します。

- **Statistic**（10）

    Compaction タスクが統計情報を収集していることを示します。

## 例\{#example}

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
