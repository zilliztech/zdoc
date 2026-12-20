---
title: "FunctionType | Python"
slug: /python/python/Collections-FunctionType
sidebar_label: "FunctionType"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "这是一个提供以下常量的枚举。 | Python"
type: docx
token: IU0idURLBoJNlZxgkiUcQaOYnIf
sidebar_position: 19
keywords: 
  - LLM 评估
  - 稀疏与稠密
  - 稠密向量
  - 分层可导航小世界
  - Zilliz
  - Zilliz Cloud
  - 云
  - FunctionType
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# FunctionType

这是一个提供以下常量的枚举。

```python
class FunctionType(IntEnum):
    UNKNOWN = 0
    BM25 = 1
    TEXTEMBEDDING = 2
    RERANK = 3
    MINHASH = 4
```

**常量：**

- **BM25** (1)

    将函数类型设置为 BM25。这表示 Milvus 将使用 BM25 算法为指定的 VARCHAR 或 TEXT 字段生成稀疏嵌入。

- **TEXTEMBEDDING** (2)

    将函数类型设置为 TEXTEMBEDDING。这表示 Milvus 会通过自动调用外部模型提供商，将 VARCHAR 或 TEXT 字段中的原始文本数据转换为向量嵌入。

- **RERANK** (3)

    将函数类型设置为 **RERANK**。这表示 Milvus 将使用重排器对候选项进行重排，以提高搜索性能。

- **MINHASH** (4)

    将函数类型设置为 **MINHASH**。这表示 Milvus 将使用 MinHash 算法为指定的 VARCHAR 或 TEXT 字段生成二进制向量嵌入。

## 示例\{#example}

```python
from pymilvus import MilvusClient, Function, FunctionType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a BM25 function that generates sparse embeddings from a text field
bm25_function = Function(
    name="bm25",
    function_type=FunctionType.BM25,
    input_field_names=["text"],
    output_field_names=["sparse_vector"],
)
```
