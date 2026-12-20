---
title: "save() | Python"
slug: /python/python/BM25EmbeddingFunction-save
sidebar_label: "save()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会将 BM25 模型参数保存到指定路径下的 JSON 文件中。 | Python"
type: origin
token: shared-BM25EmbeddingFunction-save
displayed_sidebar: pythonSidebar

---

# save()

此操作会将 BM25 模型参数保存到指定路径下的 JSON 文件中。

## 请求语法\{#request-syntax}

```python
save(path: str)
```

**参数：**

- path (*string*)

    JSON 文件的路径，该文件用于存储 BM25 模型参数。可配置的参数包括：

    - **k1** (*float*)

        BM25 k1 参数，是一个默认值为 **1.5** 的浮点数。此参数控制文档词项归一化。

    - **b** (*float*)

        BM25 b 参数，是一个默认值为 **0.75** 的浮点数。此参数控制字段长度归一化。

    - **epsilon** (*float*)

        这是一个默认值为 **0.25** 的浮点数。此参数用于平滑 idf 值。

    这些参数可在初始化 BM25EmbeddingFunction 类时指定。有关详细信息，请参见 [BM25EmbeddingFunction](./BM25EmbeddingFunction-BM25EmbeddingFunction)。

**返回类型：**

*NoneType*

**返回：**

None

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

# Save BM25 parameters to a file
bm25_ef.save("example.json")
```

