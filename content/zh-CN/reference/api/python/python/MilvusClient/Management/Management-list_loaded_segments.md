---
title: "list_loaded_segments() | Python"
slug: /python/python/Management-list_loaded_segments
sidebar_label: "list_loaded_segments()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会列出 Collection 中当前已加载的所有 Segment，包括行数、排序状态、存储层级和内存大小等信息。 | Python"
type: docx
token: QWlfd7SO1ojpdHxM968coTYQnYg
sidebar_position: 24
keywords: 
  - DiskANN
  - 稀疏向量
  - 向量维度
  - ANN 搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - list_loaded_segments()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_loaded_segments()

此操作会列出 Collection 中当前已加载的所有 Segment，包括行数、排序状态、存储层级和内存大小等信息。

## 请求语法\{#request-syntax}

```python
client.list_loaded_segments(
    collection_name: str,
    timeout: float = None
) -> List[LoadedSegmentInfo]
```

**参数：**

- **collection_name** （*str*）

    **[必需]**

    Collection 的名称。

- **timeout** （*float* | *None*）

    此操作的超时时长。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*List[LoadedSegmentInfo]*

**返回：**

已加载的 Segment 信息对象列表，包含 segment_id、collection_id、collection_name、num_rows、is_sorted、state、level、storage_version 和 mem_size。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 1. Create a collection
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="vector", datatype=DataType.FLOAT_VECTOR, dim=5)
client.create_collection(collection_name="my_collection", schema=schema)

# 2. Insert some data
client.insert(collection_name="my_collection", data=[{"id": i, "vector": [0.1] * 5} for i in range(10)])

# 3. Flush the data so that the inserted segments are persisted
client.flush(collection_name="my_collection")

# 4. Create a FLAT index
index_params = client.prepare_index_params()
index_params.add_index(field_name="vector", index_type="FLAT", metric_type="COSINE")
client.create_index(collection_name="my_collection", index_params=index_params)

# 5. Load the collection
client.load_collection(collection_name="my_collection")

# 6. List the loaded segments
segments = client.list_loaded_segments(collection_name="my_collection")
for seg in segments:
    print(f"Segment {seg.segment_id}: {seg.num_rows} rows, mem={seg.mem_size}")
```
