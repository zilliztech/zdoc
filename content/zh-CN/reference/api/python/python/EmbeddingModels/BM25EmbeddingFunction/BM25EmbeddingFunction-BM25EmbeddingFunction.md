---
title: "BM25EmbeddingFunction | Python"
slug: /python/python/BM25EmbeddingFunction-BM25EmbeddingFunction
sidebar_label: "BM25EmbeddingFunction"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "BM25EmbeddingFunction 是 pymilvus 中的一个类，负责使用 BM25 模型将文本编码为嵌入，以支持 Milvus 中的嵌入检索。 | Python"
type: origin
token: shared-BM25EmbeddingFunction-BM25EmbeddingFunction
displayed_sidebar: pythonSidebar

---

# BM25EmbeddingFunction

BM25EmbeddingFunction 是 pymilvus 中的一个类，负责使用 BM25 模型将文本编码为嵌入，以支持 Milvus 中的嵌入检索。

```python
pymilvus.model.sparse.bm25.BM25EmbeddingFunction
```

## 构造函数\{#constructor}

为常见用例构造一个 BM25EmbeddingFunction。

```python
BM25EmbeddingFunction(
    analyzer: Analyzer = None,
    corpus: Optional[List] = None,
    k1: float = 1.5,
    b: float = 0.75,
    epsilon: float = 0.25,
    num_workers: int = 1,
)
```

**参数：**

- **analyzer** （*object*）

    用于对文本进行分词的 Analyzer 对象。如果未指定，则该 Analyzer 默认为内置的英语 Analyzer。有关更多信息，请参见

- **corpus** （*list*）

    表示用于拟合模型的文档语料库的字符串列表。

- **k1** （*float*）

    BM25 k1 参数是一个浮点数，该值默认为 **1.5**。此参数控制文档词项归一化。

- **b** （*float*）

    BM25 b 参数是一个浮点数，该值默认为 **0.75**。此参数控制字段长度归一化。

- **epsilon** （*float*）

    一个浮点数，该值默认为 **0.25**。此参数用于平滑 idf 值。

- **num_workers** （*int*）

    用于并行化的工作进程数。该值默认为 **1**。

## 示例\{#example}

```python
from pymilvus.model.sparse.bm25.tokenizers import build_default_analyzer
from pymilvus.model.sparse import BM25EmbeddingFunction

# there are some built-in analyzers for several languages, now we use 'en' for English.
analyzer = build_default_analyzer(language="en")

corpus = [
    "Artificial intelligence was founded as an academic discipline in 1956.",
    "Alan Turing was the first person to conduct substantial research in AI.",
    "Born in Maida Vale, London, Turing was raised in southern England.",
]

bm25_ef = BM25EmbeddingFunction(analyzer)
```
