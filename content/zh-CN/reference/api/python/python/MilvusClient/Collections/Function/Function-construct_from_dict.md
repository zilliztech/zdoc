---
title: "construct_from_dict() | Python"
slug: /python/python/Function-construct_from_dict
sidebar_label: "construct_from_dict()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作根据字典表示构造一个 `Function` 对象。 | Python"
type: docx
token: I0EbdzommoeSo7xQSeXcRXeanfg
sidebar_position: 2
keywords: 
  - 什么是向量数据库
  - 向量数据库对比
  - Faiss
  - 视频搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - construct_from_dict()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# construct_from_dict()

此操作根据字典表示构造一个 `Function` 对象。

## 请求语法\{#request-syntax}

```python
construct_from_dict(
    raw: dict
)
```

**参数：**

- `raw` （*dict*）

    包含用于构造 Collection Schema 的原始数据的字典。

**返回类型：**

*[Function](./Function-Function)*

**返回：**

一个 `Function` 对象。

**异常：**

- `MilvusException`

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import Function, FunctionType

function_dict = {  
    "name": "bm25",  
    "type": FunctionType.BM25,  
    "input_field_names": ["text"],  
    "output_field_names": ["score"],  
    "description": "BM25 text search function",  
    "params": {},  
}  

function = Function.construct_from_dict(function_dict)  

print(function)
```

