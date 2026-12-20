---
title: "SegmentState | Python"
slug: /python/python/Collections-SegmentState
sidebar_label: "SegmentState"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "これは、次の定数を提供する列挙型です。セグメントをライフサイクル状態でフィルタリングするために使用されます（例：`list_persistent_segments()` または `list_segments()`）。 | Python"
type: origin
token: shared-Collections-SegmentState
displayed_sidebar: pythonSidebar

---

# SegmentState

これは、次の定数を提供する列挙型です。セグメントをライフサイクル状態でフィルタリングするために使用されます（例：`list_persistent_segments()` または `list_segments()`）。

PyMilvus v3.0.2 以降で使用できます。

```python
class SegmentState(IntEnum):
    SegmentStateNone = 0
    NotExist = 1
    Growing = 2
    Sealed = 3
    Flushed = 4
    Flushing = 5
    Dropped = 6
    Importing = 7
```

**定数：**

- **SegmentStateNone**（0）

    セグメントの状態が未設定であることを示します。

- **NotExist**（1）

    セグメントが存在しないことを示します。

- **Growing**（2）

    セグメントが Growing 状態であることを示します。Growing セグメントは、シールされるまで受信データを受け入れます。

- **Sealed**（3）

    セグメントがシールされていることを示します。シールされたセグメントは受信データを受け入れなくなり、Compaction の候補となります。

- **Flushed**（4）

    セグメントがフラッシュされていることを示します。フラッシュされたセグメントはオブジェクトストレージに永続化されています。

- **Flushing**（5）

    セグメントがフラッシュされている最中であることを示します。

- **Dropped**（6）

    セグメントがドロップされていることを示します。ドロップされたセグメントのメタデータは、サーバー側のガベージコレクションの対象となります。

- **Importing**（7）

    セグメントが一括インポートジョブを通じてインポートされている最中であることを示します。

## 例\{#example}

```python
from pymilvus import MilvusClient, SegmentState

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# List only sealed and flushed segments
segments = client.list_segments(
    collection_name="my_collection",
    states=[SegmentState.Sealed, SegmentState.Flushed],
)
for seg in segments:
    print(f"Segment {seg.segment_id}: state={seg.state}")
```
