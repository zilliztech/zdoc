---
title: "array_remove() | Python"
slug: /python/python/FieldOp-array_remove
sidebar_label: "array_remove()"
beta: PUBLIC
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "创建一种在执行 upsert 时从现有字段值中移除匹配数组元素的操作。 | Python"
type: docx
token: Ki33dZaE6oZq0fxDSHcc9cKzn5d
sidebar_position: 2
keywords: 
  - 什么是向量 Database
  - 向量数据库
  - 多模态向量 Database 检索
  - 检索增强生成
  - Zilliz
  - Zilliz Cloud
  - 云
  - array_remove()
  - PyMilvus 3.0
displayed_sidebar: pythonSidebar

---

# array_remove()

创建一种在执行 upsert 时从现有字段值中移除匹配数组元素的操作。

## 请求语法\{#request-syntax}

```python
FieldOp.array_remove() -> FieldPartialUpdateOp
```

**返回类型：**

*FieldPartialUpdateOp*

**返回：**

选择 ARRAY_REMOVE 行为的操作消息。

## 示例\{#example}

将 ARRAY_REMOVE 应用于 tags 字段。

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
            "tags": ["obsolete"],
        }
    ],
    field_ops={"tags": FieldOp.array_remove()},
)
```
