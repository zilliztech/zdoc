---
title: "MistralAIEmbeddingFunction | Python"
slug: /python/python/MistralAIEmbeddingFunction-MistralAIEmbeddingFunction
sidebar_label: "MistralAIEmbeddingFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "MistralAIEmbeddingFunction 是 pymilvus 中的一个类，使用 Mistral AI 嵌入模型将文本编码为嵌入，以支持在 Milvus 中进行嵌入检索。 | Python"
type: docx
token: CvxodXz8OoWXrlxD7OVcqqJLn8e
sidebar_position: 3
keywords: 
  - ANNS
  - 向量搜索
  - KNN 算法
  - HNSW
  - Zilliz
  - Zilliz Cloud
  - 云
  - MistralAIEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# MistralAIEmbeddingFunction

MistralAIEmbeddingFunction 是 pymilvus 中的一个类，使用 Mistral AI 嵌入模型将文本编码为嵌入，以支持在 Milvus 中进行嵌入检索。

```python
pymilvus.model.dense.MistralAIEmbeddingFunction
```

## 构造函数\{#constructor}

构造用于常见用例的 MistralAIEmbeddingFunction。

```python
MistralAIEmbeddingFunction(
    api_key: str,
    model_name: str = "mistral-embed",
    **kwargs
)
```

**参数：**

- **api_key**（*string*）

    用于访问 Mistral AI API 的 API key。

- **model_name**（*string*）

    用于编码的 Mistral AI 嵌入模型名称。该值默认为 `mistral-embed`。有关更多信息，请参见 [嵌入](https://docs.mistral.ai/capabilities/embeddings/)。

- **kwargs**

    允许将额外的关键字参数传递给模型初始化。有关更多信息，请参见 [嵌入 API](https://docs.mistral.ai/api/#tag/embeddings/operation/embeddings_v1_embeddings_post)。

## 示例\{#example}

```python
from pymilvus.model.dense import MistralAIEmbeddingFunction

ef = MistralAIEmbeddingFunction(
    model_name="mistral-embed", # Defaults to \`mistral-embed\`
    api_key="MISTRAL_API_KEY" # Provide your Mistral AI API key
)
```
