---
title: "encode_documents() | Python"
slug: /python/python/BM25EmbeddingFunction-encode_documents
sidebar_label: "encode_documents()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作接收文档并将其编码为向量嵌入。 | Python"
type: origin
token: shared-BM25EmbeddingFunction-encode_documents
displayed_sidebar: pythonSidebar

---

# encode_documents()

此操作接收文档并将其编码为向量嵌入。

使用 **[BM25EmbeddingFunction](./BM25EmbeddingFunction-BM25EmbeddingFunction)** 时，请注意 **encoding_queries()** 和 **encoding_documents()** 操作在数学上不可互换。因此，没有已实现的 **__call__()** 可用。

## 请求语法\{#request-syntax}

```python
encode_documents(
    documents: List[str], 
) -> csr_array
```

**参数：**

- **documents**（*List[str]*）

    由字符串值组成的列表，其中每个字符串表示一个将传递给嵌入模型进行编码的文档。模型将为列表中的每个字符串生成一个嵌入向量。

**返回类型：**

*csr_array*

**返回：**

一种 [scipy.sparse.csr_array](https://docs.scipy.org/doc/scipy/reference/generated/scipy.sparse.csr_array.html) 数据结构，这是一种常用于文档嵌入表示的稀疏矩阵格式。

**异常：**

- **ValueError**

    当尝试在嵌入对象上执行不受支持的操作时，将引发此异常。

## 示例\{#example}

```python
from pymilvus.model.sparse.bm25.tokenizers import build_default_analyzer
from pymilvus.model.sparse import BM25EmbeddingFunction

# there are some built-in analyzers for several languages, now we use 'en' for English.
analyzer = build_default_analyzer(language="en")

docs = [
    "Artificial intelligence was founded as an academic discipline in 1956.",
    "Alan Turing was the first person to conduct substantial research in AI.",
    "Born in Maida Vale, London, Turing was raised in southern England.",
]

bm25_ef = BM25EmbeddingFunction(analyzer)

# Fit the model on the corpus to get the statstics of the docs.
bm25_ef.fit(docs)

# Create embeddings for the documents
docs_embeddings = bm25_ef.encode_documents(docs)

# Print embeddings
print("Embeddings:", docs_embeddings)
# Since the output embeddings are in a 2D csr_array format, we convert them to a list for easier manipulation.
print("Sparse dim:", bm25_ef.dim, list(docs_embeddings)[0].shape)

# Embeddings:   (0, 0)  1.0208816705336425
#   (0, 1)  1.0208816705336425
#   (0, 3)  1.0208816705336425
#   (0, 5)  1.0208816705336425
#   (1, 0)  0.9606986899563318
#   (1, 1)  0.9606986899563318
#   (1, 6)  0.9606986899563318
#   (1, 7)  0.9606986899563318
#   (1, 10) 0.9606986899563318
#   (1, 12) 0.9606986899563318
#   (2, 7)  0.9072164948453608
#   (2, 15) 0.9072164948453608
#   (2, 16) 0.9072164948453608
#   (2, 17) 0.9072164948453608
#   (2, 19) 0.9072164948453608
#   (2, 20) 0.9072164948453608
#   (3, 0)  1.0891089108910892
#   (3, 1)  1.0891089108910892
#   (3, 5)  1.0891089108910892
#   (4, 7)  0.9606986899563318
#   (4, 15) 0.9606986899563318
#   (4, 16) 0.9606986899563318
#   (4, 17) 0.9606986899563318
#   (4, 20) 0.9606986899563318
# Sparse dim: 21 (1, 21)
```
