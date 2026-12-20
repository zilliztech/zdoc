---
title: "StructFieldSchema | Python"
slug: /python/python/StructFieldSchema-StructFieldSchema
sidebar_label: "StructFieldSchema"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "构造函数行为已变更。新的 nullable 属性已在现有类页面中记录。 | Python"
type: docx
token: R4vxd8dReoaZ85xZ23qctjfLnDh
sidebar_position: 3
keywords: 
  - Elastic 向量 Database
  - Pinecone 与 Milvus
  - Chroma 与 Milvus
  - Annoy 向量搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - StructFieldSchema
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# StructFieldSchema


## 请求语法\{#request-syntax}

```python
StructFieldSchema(
    nullable: bool = False,
    description: str = "",
)
```

**参数：**

- **nullable** (*bool*)
该值默认为 `False`。
该标志用于允许结构体字段包含 null 值。

- **description** (*str*)
该值默认为 `""`。
结构体字段的描述。

**返回类型：**

*StructFieldSchema*

**返回：**

包含嵌套字段以及 nullable/default 元数据的结构体字段 Schema 实例。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**
当服务器拒绝请求或 RPC 失败时会引发此异常。请检查服务器错误消息以了解确切的失败详情。

## 示例\{#example}

演示 StructFieldSchema 的用法。

```python
from pymilvus import CollectionSchema, DataType, FieldSchema, StructFieldSchema

chunk = StructFieldSchema(nullable=True, description="Optional chunk metadata")
chunk.add_field("source", DataType.VARCHAR, max_length=128)

schema = CollectionSchema(fields=[
    FieldSchema(name="id", dtype=DataType.INT64, is_primary=True),
    FieldSchema(name="vector", dtype=DataType.FLOAT_VECTOR, dim=3),
])
print(schema)
```
