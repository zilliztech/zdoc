---
title: "CohereRerankFunction | Python"
slug: /python/python/CohereRerankFunction-CohereRerankFunction
sidebar_label: "CohereRerankFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "CohereRerankFunction 是 milvusmodel 中的一个类，它接受查询和文档作为输入，并直接返回相似度分数，而不是向量嵌入。此功能使用底层 Cohere 重排序模型。 | Python"
type: docx
token: GAWOdft83oZPvHxtxzZcjrQunGg
sidebar_position: 1
keywords: 
  - RAG 向量 Database
  - 什么是向量 Database
  - 向量 Database 有哪些
  - 向量 Database 对比
  - Zilliz
  - Zilliz Cloud
  - 云
  - CohereRerankFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# CohereRerankFunction

**CohereRerankFunction** 是 [milvus_model](https://github.com/milvus-io/milvus-model) 中的一个类，它接受查询和文档作为输入，并直接返回相似度分数，而不是向量嵌入。此功能使用底层 Cohere 重排序模型。

```python
pymilvus.model.reranker.CohereRerankFunction
```

## 构造函数\{#constructor}

为常见用例构造 CohereRerankFunction。

```python
CohereRerankFunction(
    model_name: str = "rerank-english-v3.0",
    api_key: Optional[str] = None,
    return_documents: bool = True,
    **kwargs
)
```

**参数：**

- **model_name**（*string*）

    要使用的模型名称。您可以指定任何可用的 Cohere 重排序模型名称，例如 `rerank-english-v3.0`、`rerank-multilingual-v3.0` 等。如果未指定此参数，将使用 `rerank-english-v3.0`。有关可用模型列表，请参见 [Rerank](https://docs.cohere.com/docs/rerank-2)。

- **api_key**（*string*）

    用于访问 Cohere API 的 API key。有关如何创建 API key 的信息，请参见 [Cohere 控制台](https://dashboard.cohere.com/api-keys)。

- **return_documents**（*bool*）

    是否在每个返回的 `RerankResult` 中包含原始文档文本。该值默认为 **True**。

- **kwargs**

    允许将额外的关键字参数传递给重排序 API。有关更多信息，请参见 [Rerank](https://docs.cohere.com/reference/rerank)。

## 示例\{#example}

```python
from pymilvus.model.reranker import CohereRerankFunction

# Define the rerank function
cohere_rf = CohereRerankFunction(
    model_name="rerank-english-v3.0",  # Specify the model name. Defaults to \`rerank-english-v3.0\`.
    api_key=COHERE_API_KEY # Replace with your Cohere API key
)
```
