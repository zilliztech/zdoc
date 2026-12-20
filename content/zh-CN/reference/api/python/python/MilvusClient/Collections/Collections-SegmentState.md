---
title: "SegmentState | Python"
slug: /python/python/Collections-SegmentState
sidebar_label: "SegmentState"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此枚举提供以下常量。它用于按生命周期状态过滤 Segment，例如在 `list_persistent_segments()` 或 `list_segments()` 中。 | Python"
type: origin
token: shared-Collections-SegmentState
displayed_sidebar: pythonSidebar

---

# SegmentState

此枚举提供以下常量。它用于按生命周期状态过滤 Segment，例如在 `list_persistent_segments()` 或 `list_segments()` 中。

在 PyMilvus v3.0.2 或更高版本中可用。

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

**常量：**

- **SegmentStateNone** (0)

    指示 Segment 状态未设置。

- **NotExist** (1)

    指示 Segment 不存在。

- **Growing** (2)

    指示 Segment 正在增长。增长中的 Segment 会接收传入的数据，直到其被封存。

- **Sealed** (3)

    指示 Segment 已封存。已封存的 Segment 不再接收传入的数据，并且是 Compaction 的候选对象。

- **Flushed** (4)

    指示 Segment 已 flush。已 flush 的 Segment 已持久化到对象存储。

- **Flushing** (5)

    指示 Segment 正在 flush。

- **Dropped** (6)

    指示 Segment 已丢弃。已丢弃 Segment 的元数据会受到服务器端垃圾回收（Garbage Collection）的影响。

- **Importing** (7)

    指示 Segment 正在通过批量导入任务导入。

## 示例\{#example}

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
