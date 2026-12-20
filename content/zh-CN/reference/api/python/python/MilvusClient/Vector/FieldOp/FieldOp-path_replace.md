---
title: "path_replace() | Python"
slug: /python/python/FieldOp-path_replace
sidebar_label: "path_replace()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "创建一个操作，用于在 upsert 期间替换由相对于父字段的路径选定的值。 | Python"
type: origin
token: shared-FieldOp-path_replace
displayed_sidebar: pythonSidebar

---

# path_replace()

创建一个操作，用于在 upsert 期间替换由相对于父字段的路径选定的值。

## 请求语法\{#request-syntax}

```python
FieldOp.path_replace(path: str) -> FieldPartialUpdateOp
```

**参数：**

- **path**（*str*）

    **[必需]**

    要替换的值的路径，相对于父字段。对于结构体，使用 `[index]` 替换一个完整元素，或使用 `[index][child]` 替换一个子项。每个操作数行包含一个结构体元素；对于子路径，仅包含选定的子项。

**返回类型：**

*FieldPartialUpdateOp*

**返回：**

选择 PATH_REPLACE 行为的操作消息。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当 **path** 不是非空字符串时引发。

## 示例\{#example}

使用路径替换结构体字段的一个子项。

```python
from pymilvus import FieldOp, MilvusClient, DataType

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection with a STRUCT field and load it
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="vector", datatype=DataType.FLOAT_VECTOR, dim=3)
schema.add_field(field_name="meta", datatype=DataType.STRUCT, nullable=True)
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
            "vector": [0.1, 0.2, 0.3],
            "meta": [{"tags": ["science"]}],
        }
    ],
    field_ops={"meta": FieldOp.path_replace("[1][tags]")},
)
```
