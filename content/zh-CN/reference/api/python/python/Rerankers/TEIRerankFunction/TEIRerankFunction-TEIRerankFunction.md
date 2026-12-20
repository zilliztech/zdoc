---
title: "TEIRerankFunction | Python"
slug: /python/python/TEIRerankFunction-TEIRerankFunction
sidebar_label: "TEIRerankFunction"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**TEIRerankFunction** 是 milvus_model 中的一个类，它接受查询和文档作为输入，并直接返回相似度分数，而不是向量嵌入。此功能使用底层 Text Embeddings Inference（TEI）重排序模型。 | Python"
type: origin
token: shared-TEIRerankFunction-TEIRerankFunction
displayed_sidebar: pythonSidebar

---

# TEIRerankFunction

**TEIRerankFunction** 是 [milvus_model](https://github.com/milvus-io/milvus-model) 中的一个类，它接受查询和文档作为输入，并直接返回相似度分数，而不是向量嵌入。此功能使用底层 Text Embeddings Inference（TEI）重排序模型。

```python
pymilvus.model.reranker.TEIRerankFunction
```

## 构造函数\{#constructor}

为常见用例构造 TEIRerankFunction。

```python
TEIRerankFunction(
    api_url: str
)
```

**参数：**

- **api_url**（*string*）

    **[必需]**

    用于排序的 Text Embeddings Inference（TEI）重排序服务 URL。

    该类会将 `/rerank` 追加到指定的 URL，以构成重排序 Endpoint。

## 示例\{#example}

```python
from pymilvus.model.reranker import TEIRerankFunction

# Define the rerank function
tei_rf = TEIRerankFunction(
    api_url="http://localhost:8080", # Replace with the URL of your TEI reranking service
)
```
