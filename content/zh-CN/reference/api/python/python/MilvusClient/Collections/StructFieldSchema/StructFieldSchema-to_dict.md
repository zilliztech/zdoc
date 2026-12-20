---
title: "to_dict() | Python"
slug: /python/python/StructFieldSchema-to_dict
sidebar_label: "to_dict()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作将 StructFieldSchema 对象转换为字典表示形式。 | Python"
type: docx
token: Q2ArdGwoDoZcAxxsVTRcqrudnvg
sidebar_position: 4
keywords: 
  - 什么是非结构化数据
  - 向量嵌入
  - 向量存储
  - 开源向量 Database
  - zilliz
  - zilliz cloud
  - 云
  - to_dict()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# to_dict()

此操作将 **[StructFieldSchema](./StructFieldSchema-StructFieldSchema)** 对象转换为字典表示形式。

## 请求语法\{#request-syntax}

```python
to_dict()
```

**参数：**

无

**返回类型：**

*dict*

**返回：**

Collection Schema 的字典表示形式。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import StructFieldSchema, FieldSchema, DataType  

vector = FieldSchema(
    name="vector",
    dtype=DataType.FLOAT_VECTOR,
    dim=768,
)

varchar = FieldSchema(
    name="varchar",
    dtype=DataType.VARCHAR,
    max_length=512
)

# Create a StructFieldSchema with field schemas

schema = StructFieldSchema()
schema.add_field(
    field_name="vector",
    datatype=DataType.FLOAT_VECTOR,
    dim=768,
)
schema.add_field(
    field_name="varchar",
    datatype=DataType.VARCHAR,
    max_length=512
)

# Call to_dict() to get a dictionary representation of the schema 

schema_dict = schema.to_dict()  
```
