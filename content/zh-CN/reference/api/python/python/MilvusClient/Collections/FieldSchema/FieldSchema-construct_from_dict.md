---
title: "construct_from_dict() | Python"
slug: /python/python/FieldSchema-construct_from_dict
sidebar_label: "construct_from_dict()"
beta: false
added_since: Inherit
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作根据字典表示构造一个 FieldSchema 对象。 | Python"
type: docx
token: ASRmddh2eo3Q4axtV3RcLfvmnYU
sidebar_position: 2
keywords: 
  - 图像相似性搜索
  - 上下文窗口
  - 自然语言搜索
  - 相似性搜索
  - zilliz
  - zilliz cloud
  - 云
  - construct_from_dict()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# construct_from_dict()

此操作根据字典表示构造一个 [FieldSchema](./FieldSchema-FieldSchema) 对象。

## 请求语法\{#request-syntax}

```python
construct_from_dict(
    raw: dict
)
```

<Admonition type="info" icon="📘" title="Notes">

这是一个类方法。您应通过类而不是类的实例调用它，如下所示：

`FieldSchema.construct_from_dict()`

</Admonition>

**参数：**

- **raw** (*dict*)

    包含用于构造字段 Schema 的原始数据的字典。

**返回类型：**

*[FieldSchema](./FieldSchema-FieldSchema)*

**返回：**

一个 [FieldSchema](./FieldSchema-FieldSchema) 对象。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import FieldSchema, DataType  

# Create a dictionary to pass to construct_from_dict 
field_dict = {   
    "name": "primary_key",    
    "type": DataType.INT64,   
    "description": "test_field_schema"
}  

# Construct a FieldSchema object from the dictionary
field = FieldSchema.construct_from_dict(field_dict)  

print(field)

# Output
# {'name': 'primary_key', 'description': 'test_field_schema', 'type': <DataType.INT64: 5>}
```

