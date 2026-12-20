---
title: "TEIEmbeddingFunction | Python"
slug: /python/python/TEIEmbeddingFunction-TEIEmbeddingFunction
sidebar_label: "TEIEmbeddingFunction"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**TEIEmbeddingFunction** 是 pymilvus 中的一个类，使用 Text Embeddings Inference（TEI）服务将文本编码为嵌入，以支持 Milvus 中的嵌入检索。 | Python"
type: origin
token: shared-TEIEmbeddingFunction-TEIEmbeddingFunction
displayed_sidebar: pythonSidebar

---

# TEIEmbeddingFunction

**TEIEmbeddingFunction** 是 [pymilvus](https://github.com/milvus-io/pymilvus) 中的一个类，使用 Text Embeddings Inference（TEI）服务将文本编码为嵌入，以支持 Milvus 中的嵌入检索。

```python
pymilvus.model.dense.TEIEmbeddingFunction
```

## 构造函数\{#constructor}

构造一个用于常见用例的 TEIEmbeddingFunction。

```python
TEIEmbeddingFunction(
    api_url: str,
    dimensions: Optional[int] = None
)
```

**参数：**

- **api_url**（*string*）

    **[必需]**

    用于编码的 Text Embeddings Inference（TEI）服务 URL。

    该类会将 `/v1/embeddings` 追加到指定的 URL，以构成编码 Endpoint。

- **dimensions**（*int*）

    生成的输出嵌入应具有的维度数。

    该值默认为 **None**，此时该类会通过向 TEI 服务发送测试请求来确定维度。

## 示例\{#example}

```python
from pymilvus.model.dense import TEIEmbeddingFunction

tei_ef = TEIEmbeddingFunction(
    api_url="http://localhost:8080", # Replace with the URL of your TEI service
)
```
