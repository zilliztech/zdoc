---
title: "array_append() | Python"
slug: /python/python/FieldOp-array_append
sidebar_label: "array_append()"
beta: PUBLIC
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"アップサート中に、受信した配列要素を既存のフィールド値に追加する操作を作成します。 | Python"
type: docx
token: S7Otdiukfo0a4GxNUWpcQca3nSb
sidebar_position: 1
keywords: 
  - LLMs
  - 機械学習
  - RAG
  - NLP
  - zilliz
  - zilliz cloud
  - クラウド
  - array_append()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# array_append()

アップサート中に、受信した配列要素を既存のフィールド値に追加する操作を作成します。

## リクエスト構文\{#request-syntax}

```python
FieldOp.array_append() -> FieldPartialUpdateOp
```

**戻り値の型：**

*FieldPartialUpdateOp*

**戻り値：**

ARRAY_APPEND の動作を選択する操作メッセージです。

## 例\{#example}

tags フィールドに ARRAY_APPEND を適用します。

```python
from pymilvus import FieldOp, MilvusClient, DataType

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection with an ARRAY field and load it
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="vector", datatype=DataType.FLOAT_VECTOR, dim=4)
schema.add_field(field_name="tags", datatype=DataType.ARRAY, element_type=DataType.VARCHAR, max_capacity=10, max_length=64)
client.create_collection(collection_name="book_chunks", schema=schema)
index_params = client.prepare_index_params()
index_params.add_index(field_name="vector", index_type="AUTOINDEX", metric_type="COSINE")
client.create_index(collection_name="book_chunks", index_params=index_params)
client.load_collection(collection_name="book_chunks")

client.upsert(
    collection_name="book_chunks",
    data=[
        {
            "id": 1,
            "vector": [0.1, 0.2, 0.3, 0.4],
            "tags": ["science"],
        }
    ],
    field_ops={"tags": FieldOp.array_append()},
)
```
