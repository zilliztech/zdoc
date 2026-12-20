---
title: "list_persistent_segments() | Python"
slug: /python/python/Management-list_persistent_segments
sidebar_label: "list_persistent_segments()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会列出 Collection 中所有持久化（已刷写）的 Segment，包括行数、排序状态和存储层级信息。 | Python"
type: docx
token: EvBwdrnRHoExdlxVKcLcZyeQnHg
sidebar_position: 25
keywords: 
  - 向量 Database 对比
  - Faiss
  - 视频搜索
  - AI 幻觉
  - Zilliz
  - Zilliz Cloud
  - 云
  - list_persistent_segments()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_persistent_segments()

此操作会列出 Collection 中所有持久化（已刷写）的 Segment，包括行数、排序状态和存储层级信息。

## 请求语法\{#request-syntax}

```python
client.list_persistent_segments(
    collection_name: str,
    timeout: float = None,
    states: Optional[Sequence[SegmentState]] = None
) -> List[SegmentInfo]
```

**参数：**

- **collection_name** （*str*） -

    **[必需]**

    Collection 的名称。

- **timeout** （*float* | *None*） -

    此操作的超时时间。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

- **states** （*Optional[Sequence[[SegmentState](./Collections-SegmentState)]]*） -

    结果中要包含的 Segment 状态。省略此参数时，服务器会保留旧版持久状态筛选条件（growing、sealed、flushed、flushing、importing 和 dropped Segment）。

    此参数在 PyMilvus v3.0.2 或更高版本中可用。

**返回类型：**

*List[SegmentInfo]*

**返回：**

包含以下成员的持久化 Segment 信息对象列表：

- **segment_id** （*int*） -

    Segment 的 ID。

- **collection_id** （*int*） -

    该 Segment 所属 Collection 的 ID。

- **collection_name** （*str*） -

    该 Segment 所属 Collection 的名称。

- **num_rows** （*int*） -

    Segment 中的行数。

- **is_sorted** （*bool*） -

    指示 Segment 中的数据是否已排序。

- **state** （*[SegmentState](./Collections-SegmentState)*） -

    Segment 的生命周期状态。

- **level** （*SegmentLevel*） -

    Segment 的存储层级。

- **storage_version** （*int*） -

    Segment 的存储版本。

- **partition_id** （*int*） -

    该 Segment 所属 Partition 的 ID。适用于 PyMilvus v3.0.2 或更高版本。

- **insert_channel** （*str*） -

    写入 Segment 数据的插入通道。适用于 PyMilvus v3.0.2 或更高版本。

- **compaction_from** （*List[int]*） -

    此 Segment 由哪些 Segment 经 Compaction 生成，即这些 Segment 的 ID。适用于 PyMilvus v3.0.2 或更高版本。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient, SegmentState

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection and insert some data
client.create_collection(collection_name="my_collection", dimension=5)
client.insert(collection_name="my_collection", data=[{"id": i, "vector": [0.1] * 5} for i in range(10)])

# Flush the data so that the inserted segments are persisted and become listable
client.flush(collection_name="my_collection")

segments = client.list_persistent_segments(collection_name="my_collection")
for seg in segments:
    print(f"Segment {seg.segment_id}: {seg.num_rows} rows, level={seg.level}")

# List only flushed and sealed segments
segments = client.list_persistent_segments(
    collection_name="my_collection",
    states=[SegmentState.Flushed, SegmentState.Sealed],
)
```
