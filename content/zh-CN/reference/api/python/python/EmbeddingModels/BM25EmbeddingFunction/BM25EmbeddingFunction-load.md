---
title: "load() | Python"
slug: /python/python/BM25EmbeddingFunction-load
sidebar_label: "load()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作从 JSON 文件加载 BM25 模型参数。 | Python"
type: origin
token: shared-BM25EmbeddingFunction-load
displayed_sidebar: pythonSidebar

---

# load()

此操作从 JSON 文件加载 BM25 模型参数。

## 请求语法\{#request-syntax}

```python
load(
    path: Optional[str] = None
)
```

**参数：**

- **path** （*string*）

    用于加载 BM25 模型参数的文件路径。该值默认为 **None**，此时代码将使用默认的元数据文件名和 URL 加载默认参数。默认参数是在 [MS MARCO](https://microsoft.github.io/msmarco/) 排序数据集上拟合得到的。

**返回类型：**

*NoneType*

**返回：**

None

**异常：**

- **OSError**

    当文件无法打开时，将引发此异常，例如路径无效或权限不允许打开该文件。

**异常：**

- **ValueError**

    当尝试对嵌入对象执行不支持的操作时，将引发此异常。

## 示例\{#example}

```python
from pymilvus.model.sparse.bm25.tokenizers import build_default_analyzer
from pymilvus.model.sparse import BM25EmbeddingFunction

# there are some built-in analyzers for several languages, now we use 'en' for English.
analyzer = build_default_analyzer(language="en")

bm25_ef = BM25EmbeddingFunction(analyzer)

# Save BM25 parameters to a file
bm25_ef.save("example.json")

# Build a new BM25EmbeddingFunction
new_bm25_ef = BM25EmbeddingFunction(analyzer)

# Load the saved parameters from the file
new_bm25_ef.load("example.json")
```
