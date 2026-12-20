---
title: "JinaEmbeddingFunction | Python"
slug: /python/python/JinaEmbeddingFunction-JinaEmbeddingFunction
sidebar_label: "JinaEmbeddingFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "JinaEmbeddingFunction 是 pymilvus 中的一个类，使用 Jina AI 嵌入模型将文本编码为嵌入，以支持 Milvus 中的嵌入检索。 | Python"
type: docx
token: U7NJd5eKAo0c1TxYZndcgPj2nlc
sidebar_position: 3
keywords: 
  - 非结构化数据
  - 向量 Database
  - IVF
  - knn
  - Zilliz
  - Zilliz Cloud
  - 云
  - JinaEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# JinaEmbeddingFunction

JinaEmbeddingFunction 是 pymilvus 中的一个类，使用 Jina AI 嵌入模型将文本编码为嵌入，以支持 Milvus 中的嵌入检索。

```python
pymilvus.model.dense.JinaEmbeddingFunction
```

## 构造函数\{#constructor}

构造一个适用于常见用例的 JinaEmbeddingFunction。

```python
JinaEmbeddingFunction(
    model_name: str = "jina-embeddings-v3",
    api_key: Optional[str] = None,
    task: str = "retrieval.passage",
    dimensions: Optional[int] = None,
    late_chunking: Optional[bool] = False,
    **kwargs
)
```

**参数：**

- **model_name**（*string*）

    用于编码的 Jina AI 嵌入模型名称。您可以指定任意可用的 Jina AI 嵌入模型名称，例如 `jina-embeddings-v3`、`jina-embeddings-v2-base-en` 等。如果未指定此参数，则将使用 `jina-embeddings-v3`。有关可用模型列表，请参见 [Jina 嵌入](https://jina.ai/embeddings/)。

- **api_key**（*string*）

    用于访问 Jina AI API 的 API key。

- **task**（*string*）

    模型用于执行的任务类型。该值默认为 `retrieval.passage`。可选值为 `retrieval.passage`、`retrieval.query`、`separation`、`classification` 和 `text-matching`。

- **dimensions**（*int*）

    输出嵌入应具有的维度数。

- **late_chunking**（*bool*）

    是否使用延迟分块。该值默认为 `False`。

- **kwargs**

    允许将其他关键字参数传递给模型初始化。有关更多信息，请参见 [嵌入 API](https://jina.ai/embeddings/)。

## 示例\{#example}

```python
from pymilvus.model.dense import JinaEmbeddingFunction

jina_ef = JinaEmbeddingFunction(
    model_name="jina-embeddings-v3", # Specify the model name
    api_key="YOUR_JINAAI_API_KEY" # Provide your Jina AI API key
)
```
