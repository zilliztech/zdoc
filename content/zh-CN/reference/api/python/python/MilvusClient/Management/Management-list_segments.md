---
title: "list_segments() | Python"
slug: /python/python/Management-list_segments
sidebar_label: "list_segments()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会列出仍保留在所请求生命周期状态中的 Collection Segment。 | Python"
type: docx
token: XQaYdrunfo03uZxNvv9csRTGnYc
sidebar_position: 28
keywords: 
  - 开源向量 Database
  - 开源向量 Database
  - 向量 Database 示例
  - RAG 向量 Database
  - zilliz
  - zilliz cloud
  - 云
  - list_segments()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# list_segments()

此操作会列出仍保留在所请求生命周期状态中的 Collection Segment。

<Admonition type="info" icon="📘" title="Notes">

已丢弃 Segment 的元数据会受到服务器端垃圾回收（Garbage Collection）的影响。需要血缘历史的调用方必须在保留窗口期内轮询并缓存这些元数据。

</Admonition>

## 请求语法\{#request-syntax}

```python
client.list_segments(
    collection_name: str,
    states: Optional[Sequence[SegmentState]] = None,
    timeout: Optional[float] = None
) -> List[SegmentInfo]
```

**参数：**

- **collection_name** （*str*）

    **[必需]**

    Collection 的名称。

- **states** （*Optional[Sequence[[SegmentState](./Collections-SegmentState)]]*）

    要包含在结果中的 Segment 状态。省略时，将使用默认保留状态：**Growing**、**Sealed**、**Flushing**、**Flushed**、**Importing** 和 **Dropped**。

- **timeout** （*float* | *None*）

    此操作的超时持续时间。将其设置为 **None** 表示当收到任意响应或发生任何错误时，此操作即超时。

**返回类型：**

*List[SegmentInfo]*

**返回：**

包含以下成员的 Segment 信息对象列表：

- **segment_id** （*int*）

    Segment 的 ID。

- **collection_id** （*int*）

    Segment 所属 Collection 的 ID。

- **collection_name** （*str*）

    Segment 所属 Collection 的名称。

- **num_rows** （*int*）

    Segment 中的行数。

- **is_sorted** （*bool*）

    Segment 中的数据是否已排序。

- **state** （*[SegmentState](./Collections-SegmentState)*）

    Segment 的生命周期状态。

- **level** （*SegmentLevel*）

    Segment 的存储级别。

- **storage_version** （*int*）

    Segment 的存储版本。

- **partition_id** （*int*）

    Segment 所属 Partition 的 ID。

- **insert_channel** （*str*）

    Segment 数据写入的插入通道。

- **compaction_from** （*List[int]*）

    通过 Compaction 合并生成此 Segment 的源 Segment ID。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    在此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient, DataType, SegmentState

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection and insert data so that segments are created
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="vector", datatype=DataType.FLOAT_VECTOR, dim=3)
client.create_collection(collection_name="my_collection", schema=schema)
client.insert(collection_name="my_collection", data=[{"id": 1, "vector": [0.1, 0.2, 0.3]}])
client.flush(collection_name="my_collection")

segments = client.list_segments(collection_name="my_collection")
for seg in segments:
    print(f"Segment {seg.segment_id}: state={seg.state}")

# List only sealed and flushed segments
segments = client.list_segments(
    collection_name="my_collection",
    states=[SegmentState.Sealed, SegmentState.Flushed],
)
```

## 相关方法\{#related-methods}

- [list_persistent_segments()](./Management-list_persistent_segments)

- [list_loaded_segments()](./Management-list_loaded_segments)

- [compact()](./Management-compact)

- [get_compaction_plans()](./Management-get_compaction_plans)
