---
title: "fit() | Python"
slug: /python/python/BM25EmbeddingFunction-fit
sidebar_label: "fit()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作使用给定的语料拟合计算 BM25 排名分数所需的各种统计信息。 | Python"
type: origin
token: shared-BM25EmbeddingFunction-fit
displayed_sidebar: pythonSidebar

---

# fit()

此操作使用给定的语料拟合计算 BM25 排名分数所需的各种统计信息。

## 请求语法\{#request-syntax}

```python
fit(
    corpus: List[str], 
)
```

**参数：**

- **corpus**（*string*）

    表示用于拟合模型的文档的字符串列表。

**返回类型：**

*NoneType*

**返回：**

None

**异常：**

- **ValueError**

    当尝试对嵌入对象执行不支持的操作时，将引发此异常。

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

# Fit the model on the corpus to get the statstics of the corpus.
bm25_ef.fit(corpus)
```
