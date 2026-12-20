---
title: "CompactionType | Python"
slug: /python/python/Collections-CompactionType
sidebar_label: "CompactionType"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "以下の定数を提供する列挙型です。`get_compaction_plans()` から返される Compaction プランの種類を表します。 | Python"
type: origin
token: shared-Collections-CompactionType
displayed_sidebar: pythonSidebar

---

# CompactionType

以下の定数を提供する列挙型です。`get_compaction_plans()` から返される Compaction プランの種類を表します。

PyMilvus v3.0.2 以降で使用できます。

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

**定数：**

- **UndefinedCompaction** (0)

    Compaction の種類が設定されていないことを示します。

- **MergeCompaction** (2)

    小さなセグメントをより大きなセグメントにマージするマージ Compaction であることを示します。

- **MixCompaction** (3)

    セグメントをマージし、同時にそのデータを Compaction するミックス Compaction であることを示します。

- **SingleCompaction** (4)

    1 つのセグメント内のデータを Compaction するシングル Compaction であることを示します。

- **MinorCompaction** (5)

    小さなセグメントをマージするマイナー Compaction であることを示します。

- **MajorCompaction** (6)

    セグメントをマージし、そのデータを Compaction するメジャー Compaction であることを示します。

- **Level0DeleteCompaction** (7)

    L0 セグメント内の削除操作を既存のデータセグメントにマージする L0 Compaction であることを示します。

- **ClusteringCompaction** (8)

    クエリパフォーマンスを向上させるためにセグメントを再編成するクラスタリング Compaction であることを示します。

- **SortCompaction** (9)

    セグメント内のデータをソートするソート Compaction であることを示します。

- **PartitionKeySortCompaction** (10)

    パーティションキーでセグメントをソートする Compaction であることを示します。

- **ClusteringPartitionKeySortCompaction** (11)

    セグメントをクラスタリングし、パーティションキーでソートする Compaction であることを示します。

- **BumpSchemaVersionCompaction** (12)

    セグメントのスキーマバージョンを引き上げる Compaction であることを示します。

## 例\{#example}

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
