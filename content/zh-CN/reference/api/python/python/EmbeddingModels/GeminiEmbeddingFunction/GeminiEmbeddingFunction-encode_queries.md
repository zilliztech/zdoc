---
title: "encode_queries() | Python"
slug: /python/python/GeminiEmbeddingFunction-encode_queries
sidebar_label: "encode_queries()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作接收查询字符串列表，并将每个查询编码为向量嵌入。 | Python"
type: docx
token: KtyxdkxpSoTvacxJp27cOXwCnhe
sidebar_position: 2
keywords: 
  - 私有 LLM
  - 最近邻搜索
  - LLM 评估
  - 稀疏与稠密
  - Zilliz
  - Zilliz Cloud
  - 云
  - encode_queries()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# encode_queries()

此操作接收查询字符串列表，并将每个查询编码为向量嵌入。

## 请求语法\{#request-syntax}

```python
encode_queries(
    queries: List[str], 
) -> List[np.array]
```

**参数：**

- **queries** （*List[str]*）

    字符串值列表，其中每个字符串表示一个将传递给嵌入模型进行编码的查询。模型将为列表中的每个字符串生成一个嵌入向量。

**返回类型：**

*List[np.array]*

**返回：**

一个列表，其中每个元素均为 NumPy 数组。

**异常：**

- **ImportError**

    当未安装 model2vec 模块时，将引发此异常。

**异常：**

- **ValueError**

    当尝试对嵌入对象执行不受支持的操作时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import model

gemini_ef = model.dense.GeminiEmbeddingFunction(
    model_name="gemini-embedding-exp-03-07",
    api_key="YOUR_API_KEY",
)

queries = ["When was artificial intelligence founded", 
           "Where was Alan Turing born?"]

query_embeddings = gemini_ef.encode_queries(queries)

# Print embeddings
print("Embeddings:", query_embeddings)
# Print dimension and shape of embeddings
print("Dim:", gemini_ef.dim, query_embeddings[0].shape)

# Embeddings: [array([-0.02066572,  0.02459551,  0.00707774, ...,  0.00259341,
#        -0.01797572, -0.00626168], shape=(3072,)), array([ 0.00674969,  0.03023903,  0.01230692, ...,  0.00160009,
#        -0.01710967,  0.00972728], shape=(3072,))]
# Dim 3072 (3072,)
```

