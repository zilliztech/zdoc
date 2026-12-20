---
title: "to_dict() | Python"
slug: /python/python/FieldSchema-to_dict
sidebar_label: "to_dict()"
beta: false
added_since: Inherit
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作将 FieldSchema 对象转换为字典表示形式。 | Python"
type: docx
token: DkqSdCSOJo5DI1xZ7z3cTZuUnAc
sidebar_position: 3
keywords: 
  - 大语言模型
  - 向量化
  - k 最近邻算法
  - ANNS
  - Zilliz
  - Zilliz Cloud
  - 云
  - to_dict()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# to_dict()

此操作将 [FieldSchema](./FieldSchema-FieldSchema) 对象转换为字典表示形式。

## 请求语法\{#request-syntax}

```python
to_dict()
```

**参数：**

无

**返回类型：**

*dict*

**返回：**

字段 Schema 的字典表示形式。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import CollectionSchema, FieldSchema, DataType

# Create field schemas  
primary_key = FieldSchema(
    name="id",
    dtype=DataType.INT64,
    is_primary=True,
)
 
vector = FieldSchema(
    name="vector", 
    dtype=DataType.FLOAT_VECTOR,
    dim=768
)

# Get dictionary representation
primary_key_dict = primary_key.to_dict()
vector_dict = vector.to_dict()

print(primary_key_dict)
print(vector_dict)

# Output
# {'name': 'id', 'description': '', 'type': <DataType.INT64: 5>, 'is_primary': True, 'auto_id': False}
# {'name': 'vector', 'description': '', 'type': <DataType.FLOAT_VECTOR: 101>, 'params': {'dim': 768}}
```

