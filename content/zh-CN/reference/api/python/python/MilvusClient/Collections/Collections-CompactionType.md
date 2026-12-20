---
title: "CompactionType | Python"
slug: /python/python/Collections-CompactionType
sidebar_label: "CompactionType"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "这是一个提供以下常量的枚举。它描述由 `get_compaction_plans()` 返回的 Compaction 计划的类型。 | Python"
type: origin
token: shared-Collections-CompactionType
displayed_sidebar: pythonSidebar

---

# CompactionType

这是一个提供以下常量的枚举。它描述由 `get_compaction_plans()` 返回的 Compaction 计划的类型。

适用于 PyMilvus v3.0.2 及更高版本。

```python
class CompactionType(IntEnum):
    UndefinedCompaction = 0
    MergeCompaction = 2
    MixCompaction = 3
    SingleCompaction = 4
    MinorCompaction = 5
    MajorCompaction = 6
    Level0DeleteCompaction = 7
    ClusteringCompaction = 8
    SortCompaction = 9
    PartitionKeySortCompaction = 10
    ClusteringPartitionKeySortCompaction = 11
    BumpSchemaVersionCompaction = 12
```

**常量：**

- **UndefinedCompaction** (0)

    表示未设置 Compaction 类型。

- **MergeCompaction** (2)

    表示一种合并 Compaction，用于将较小的 Segment 合并为较大的 Segment。

- **MixCompaction** (3)

    表示一种混合 Compaction，用于合并 Segment 并同时对其数据进行 Compaction。

- **SingleCompaction** (4)

    表示一种单个 Compaction，用于对单个 Segment 内的数据执行 Compaction。

- **MinorCompaction** (5)

    表示一种次要 Compaction，用于合并较小的 Segment。

- **MajorCompaction** (6)

    表示一种主要 Compaction，用于合并 Segment 并对其数据进行 Compaction。

- **Level0DeleteCompaction** (7)

    表示一种 L0 Compaction，用于将 L0 Segment 中的删除操作合并到现有数据 Segment 中。

- **ClusteringCompaction** (8)

    表示一种聚类 Compaction，用于重新组织 Segment 以提高查询性能。

- **SortCompaction** (9)

    表示一种排序 Compaction，用于对 Segment 内的数据进行排序。

- **PartitionKeySortCompaction** (10)

    表示一种按 Partition 键对 Segment 进行排序的 Compaction。

- **ClusteringPartitionKeySortCompaction** (11)

    表示一种对 Segment 进行聚类并按 Partition 键排序的 Compaction。

- **BumpSchemaVersionCompaction** (12)

    表示一种提升 Segment Schema 版本的 Compaction。

## 示例\{#example}

```python
from pymilvus import MilvusClient, CompactionType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Retrieve the compaction plans of a compaction job
plans = client.get_compaction_plans(job_id=123456789)

# Check the type of each plan against CompactionType constants
for plan in plans.plans:
    if plan.compaction_type == CompactionType.MergeCompaction:
        print(f"Plan {plan.plan_id} merges small segments")
```
