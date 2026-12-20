---
title: "list_loaded_segments() | Python"
slug: /python/python/Management-list_loaded_segments
sidebar_label: "list_loaded_segments()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、コレクションで現在ロードされているすべてのセグメントを、行数、ソート状態、ストレージレベル、およびメモリサイズに関する情報とともに一覧表示します。 | Python"
type: docx
token: QWlfd7SO1ojpdHxM968coTYQnYg
sidebar_position: 24
keywords: 
  - DiskANN
  - スパースベクトル
  - ベクトル次元
  - ANN 検索
  - zilliz
  - zilliz cloud
  - クラウド
  - list_loaded_segments()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_loaded_segments()

この操作は、コレクションで現在ロードされているすべてのセグメントを、行数、ソート状態、ストレージレベル、およびメモリサイズに関する情報とともに一覧表示します。

## リクエスト構文\{#request-syntax}

```python
client.list_loaded_segments(
    collection_name: str,
    timeout: float = None
) -> List[LoadedSegmentInfo]
```

**パラメーター：**

- **collection_name**（*str*）

    **[必須]**

    コレクションの名前です。

- **timeout**（*float* | *None*）

    この操作のタイムアウト時間です。**None** に設定すると、何らかのレスポンスが返された場合または何らかのエラーが発生した場合に、この操作がタイムアウトすることを示します。

**戻り値の型：**

*List[LoadedSegmentInfo]*

**戻り値：**

segment_id、collection_id、collection_name、num_rows、is_sorted、state、level、storage_version、および mem_size を含む、ロード済みセグメント情報オブジェクトのリストです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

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
