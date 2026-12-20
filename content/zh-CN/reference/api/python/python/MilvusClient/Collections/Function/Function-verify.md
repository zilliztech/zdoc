---
title: "verify() | Python"
slug: /python/python/Function-verify
sidebar_label: "verify()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会验证 CollectionSchema 中定义的函数的输入字段和输出字段。 | Python"
type: docx
token: HR2Sd7RpWoy3Jrxt7zCcrUFjnmf
sidebar_position: 5
keywords: 
  - 自然语言处理
  - 神经网络
  - 深度学习
  - 知识库
  - Zilliz
  - Zilliz Cloud
  - 云
  - verify()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# verify()

此操作会验证 [CollectionSchema](./CollectionSchema-CollectionSchema) 中定义的函数的输入字段和输出字段。

## 请求语法\{#request-syntax}

```python
verify(
    schema: CollectionSchema
)
```

**参数：**

无

**返回类型：**

无

**返回：**

无

**异常：**

- `MilvusException`

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient, Function, FunctionType

schema = MilvusClient.create_schema()

bm25_function = Function(
    name="bm25_fn",
    input_field_names=["document_content"],
    output_field_names="sparse_vector",
    function_type=FunctionType.BM25,
)

schema.add_function(bm25_function)

# Verify the function
bm25_function.verify(schema)
```
