---
title: "encode_documents() | Python"
slug: /python/python/TEIEmbeddingFunction-encode_documents
sidebar_label: "encode_documents()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作接收文档并将其编码为向量嵌入。 | Python"
type: origin
token: shared-TEIEmbeddingFunction-encode_documents
displayed_sidebar: pythonSidebar

---

# encode_documents()

此操作接收文档并将其编码为向量嵌入。

## 请求语法\{#request-syntax}

```python
encode_documents(
    documents: List[str], 
) -> List[np.array]
```

**参数：**

- **documents** （*List[str]*）

    一个字符串值列表，其中每个字符串表示将传递给嵌入模型进行编码的文档。模型会为列表中的每个字符串生成一个嵌入向量。

**返回类型：**

*List[np.array]*

**返回：**

一个列表，其中每个元素都是一个 NumPy 数组。

**异常：**

- **RuntimeError**

    当 TEI 服务的响应不包含 `data` 键时，将引发此异常。

**异常：**

- **ValueError**

    当对嵌入对象尝试不受支持的操作时，将引发此异常。

## 示例\{#example}

```python
from pymilvus.model.dense import TEIEmbeddingFunction

tei_ef = TEIEmbeddingFunction(
    api_url="http://localhost:8080", # Replace with the URL of your TEI service
)

docs = [
    "Artificial intelligence was founded as an academic discipline in 1956.",
    "Alan Turing was the first person to conduct substantial research in AI.",
    "Born in Maida Vale, London, Turing was raised in southern England.",
]

docs_embeddings = tei_ef.encode_documents(docs)

# Print embeddings
print("Embeddings:", docs_embeddings)
# Print dimension and shape of embeddings
print("Dim:", tei_ef.dim, docs_embeddings[0].shape)
```
