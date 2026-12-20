---
title: "array_append() | Python"
slug: /python/python/FieldOp-array_append
sidebar_label: "array_append()"
beta: PUBLIC
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "创建一个操作，用于在 upsert 期间将传入的数组元素追加到现有字段值。 | Python"
type: docx
token: S7Otdiukfo0a4GxNUWpcQca3nSb
sidebar_position: 1
keywords: 
  - 大语言模型
  - 机器学习
  - 检索增强生成
  - 自然语言处理
  - Zilliz
  - Zilliz Cloud
  - 云
  - array_append()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# array_append()

创建一个操作，用于在 upsert 期间将传入的数组元素追加到现有字段值。

## 请求语法\{#request-syntax}

```python
FieldOp.array_append() -> FieldPartialUpdateOp
```

**返回类型：**

*FieldPartialUpdateOp*

**返回：**

选择 ARRAY_APPEND 行为的操作消息。

## 示例\{#example}

对 tags 字段应用 ARRAY_APPEND。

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
