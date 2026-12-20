---
title: "encode_queries() | Python"
slug: /python/python/BM25EmbeddingFunction-encode_queries
sidebar_label: "encode_queries()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作接收查询字符串列表，并将每个查询编码为向量嵌入。 | Python"
type: origin
token: shared-BM25EmbeddingFunction-encode_queries
displayed_sidebar: pythonSidebar

---

# encode_queries()

此操作接收查询字符串列表，并将每个查询编码为向量嵌入。

使用 **[BM25EmbeddingFunction](./BM25EmbeddingFunction-BM25EmbeddingFunction)** 时，请注意，**encoding_queries()** 和 **encoding_documents()** 操作在数学上不能互换。因此，没有可用的 **__call__()** 实现。

## 请求语法\{#request-syntax}

```python
encode_queries(
    queries: List[str], 
) -> csr_array
```

**参数：**

- **queries** (*List[str]*)

    字符串值列表，其中每个字符串表示一个将传递给嵌入模型进行编码的查询。模型将为列表中的每个字符串生成一个嵌入向量。

**返回类型：**

*csr_array*

**返回：**

[scipy.sparse.csr_array](https://docs.scipy.org/doc/scipy/reference/generated/scipy.sparse.csr_array.html) 数据结构，这是一种通常用于查询嵌入表示的稀疏矩阵格式。

**异常：**

- **ValueError**

    当尝试对嵌入对象执行不受支持的操作时，将引发此异常。

**异常：**

- **ValueError**

    当尝试对嵌入对象执行不受支持的操作时，将引发此异常。

## 示例\{#example}

```python
from pymilvus.model.sparse.bm25.tokenizers import build_default_analyzer
from pymilvus.model.sparse import BM25EmbeddingFunction

# there are some built-in analyzers for several languages, now we use 'en' for English.
analyzer = build_default_analyzer(language="en")

bm25_ef = BM25EmbeddingFunction(analyzer)

queries = ["When was artificial intelligence founded", 
           "Where was Alan Turing born?"]

# Fit the model on the queries to get the statstics of the queries.
bm25_ef.fit(queries)

query_embeddings = bm25_ef.encode_queries(queries)

# Print embeddings
print("Embeddings:", query_embeddings)
# Since the output embeddings are in a 2D csr_array format, we convert them to a list for easier manipulation.
print("Sparse dim:", bm25_ef.dim, list(query_embeddings)[0].shape)

# Embeddings:   (0, 0)  0.5108256237659907
#   (0, 1)  0.5108256237659907
#   (0, 2)  0.5108256237659907
#   (1, 6)  0.5108256237659907
#   (1, 7)  0.11554389108992644
#   (1, 14) 0.5108256237659907
# Sparse dim: 21 (1, 21)
```
