---
title: "VoyageEmbeddingFunction | Python"
slug: /python/python/VoyageEmbeddingFunction-VoyageEmbeddingFunction
sidebar_label: "VoyageEmbeddingFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "VoyageEmbeddingFunction 是 pymilvus 中的一个类，用于使用 Voyage 模型将文本编码为向量嵌入，以支持 Milvus 中的嵌入检索。 | Python"
type: docx
token: HEyLd2lxzo3bl4xqVBOco8vWn1c
sidebar_position: 3
keywords: 
  - 托管向量 Database
  - Pinecone 向量 Database
  - 音频搜索
  - 什么是语义搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - VoyageEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# VoyageEmbeddingFunction

**VoyageEmbeddingFunction** 是 pymilvus 中的一个类，用于使用 Voyage 模型将文本编码为向量嵌入，以支持 Milvus 中的嵌入检索。

```python
pymilvus.model.dense.VoyageEmbeddingFunction
```

## 构造函数\{#constructor}

构造一个用于常见用例的 VoyageEmbeddingFunction。

```python
VoyageEmbeddingFunction(
    model_name: str = "voyage-3-large",
    api_key: Optional[str] = None,
    embedding_type: Optional[str] = None,
    truncate: Optional[bool] = None,
    dimension: Optional[int] = None,
    **kwargs
)
```

**参数：**

- **model_name** （*string*）

    用于编码的 Voyage 模型名称。您可以指定任意可用的 Voyage 模型名称，例如 `voyage-3-large`、`voyage-code-3` 和 `voyage-2` 等。如果未指定此参数，将使用 `voyage-3-large`。有关可用模型的列表，请参见 [Voyage 官方文档](https://docs.voyageai.com/docs/embeddings)。

- **api_key** （*string*）

    用于访问 Voyage API 的 API key。有关如何创建 API key 的信息，请参见 [API Key 和 Python 客户端](https://docs.voyageai.com/docs/api-key-and-installation)。

- **embedding_type** （*string*）

    要返回的嵌入类型。可选值为 `float`、`binary` 或 `ubinary`。该值默认为 `None`，此时返回默认的 `float` 嵌入。

- **truncate** （*bool*）

    如果输入文本超过模型的最大 token 长度，是否对其进行截断。该值默认为 `None`。

- **dimension** （*int*）

    输出嵌入的维度。该值默认为 `None`，此时使用所选模型的默认维度。

- **kwargs**

    允许将其他关键字参数传递给模型初始化。有关更多信息，请参见 [Python API](https://docs.voyageai.com/docs/embeddings#python-api)。

## 示例\{#example}

```python
from pymilvus.model.dense import VoyageEmbeddingFunction

voyage_ef = VoyageEmbeddingFunction(
    model_name="voyage-3-large", # Specify the model name
    api_key='YOUR_API_KEY' # Replace with your own Voyage API key
)
```
