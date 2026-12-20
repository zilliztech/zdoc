---
title: "encode_queries() | Python"
slug: /python/python/TEIEmbeddingFunction-encode_queries
sidebar_label: "encode_queries()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作接收查询并将其编码为向量嵌入。 | Python"
type: origin
token: shared-TEIEmbeddingFunction-encode_queries
displayed_sidebar: pythonSidebar

---

# encode_queries()

此操作接收查询并将其编码为向量嵌入。

## 请求语法\{#request-syntax}

```python
encode_queries(
    queries: List[str], 
) -> List[np.array]
```

**参数：**

- **queries** (*List[str]*)

    字符串值列表，其中每个字符串表示将传递给嵌入模型进行编码的查询。模型会为列表中的每个字符串生成一个嵌入向量。

**返回类型：**

*List[np.array]*

**返回：**

列表，其中每个元素都是一个 NumPy 数组。

**异常：**

- **RuntimeError**

    当来自 TEI 服务的响应不包含 `data` 键时，将引发此异常。

**异常：**

- **ValueError**

    当对嵌入对象尝试执行不受支持的操作时，将引发此异常。

## 示例\{#example}

```python
from pymilvus.model.dense import TEIEmbeddingFunction

tei_ef = TEIEmbeddingFunction(
    api_url="http://localhost:8080", # Replace with the URL of your TEI service
)

queries = [
    "What event in 1956 marked the official birth of artificial intelligence as a discipline?",
]

query_embeddings = tei_ef.encode_queries(queries)

# Print embeddings
print("Embeddings:", query_embeddings)
# Print dimension and shape of embeddings
print("Dim:", tei_ef.dim, query_embeddings[0].shape)
```
