---
title: "CohereEmbeddingFunction | Python"
slug: /python/python/CohereEmbeddingFunction-CohereEmbeddingFunction
sidebar_label: "CohereEmbeddingFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "CohereEmbeddingFunction 是 pymilvus 中的一个类，使用 Cohere 嵌入模型将文本编码为嵌入，以支持在 Milvus 中进行嵌入检索。 | Python"
type: docx
token: JzDLdkv3QoCY8OxKpBjc5zsmnId
sidebar_position: 1
keywords: 
  - 什么是 Milvus
  - Milvus Database
  - Milvus Lite
  - Milvus 基准测试
  - Zilliz
  - Zilliz Cloud
  - 云
  - CohereEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# CohereEmbeddingFunction

CohereEmbeddingFunction 是 pymilvus 中的一个类，使用 Cohere 嵌入模型将文本编码为嵌入，以支持在 Milvus 中进行嵌入检索。

```python
pymilvus.model.dense.CohereEmbeddingFunction
```

## 构造函数\{#constructor}

构造一个适用于常见用例的 CohereEmbeddingFunction。

```python
CohereEmbeddingFunction(
    model_name: str = "embed-english-light-v3.0",
    api_key: Optional[str] = None,
    input_type: str = "search_document",
    embedding_types: Optional[List[str]] = None,
    truncate: Optional[str] = None,
    **kwargs
)
```

**参数：**

- **model_name**（*string*）

    用于编码的 Cohere 嵌入模型名称。您可以指定任意可用的 Cohere 嵌入模型名称，例如 `embed-english-v3.0`、`embed-multilingual-v3.0` 等。如果未指定此参数，则将使用 `embed-english-light-v3.0`。有关可用模型列表，请参见 [嵌入](https://docs.cohere.com/docs/models#embed)。

- **api_key**（*string*）

    用于访问 Cohere API 的 API key。

- **input_type**（*string*）

    传递给模型的输入类型。对于 v3 及更高版本的嵌入模型，此参数为必需。

    - `"search_document"`：用于存储在向量 Database 中、供搜索场景使用的嵌入。

    - `"search_query"`：用于针对向量 Database 执行搜索查询以查找相关文档时所用的嵌入。

    - `"classification"`：用于传递给文本分类器的嵌入。

    - `"clustering"`：用于通过聚类算法处理的嵌入。

- **embedding_types**（*List[str]*）

    您希望获取的嵌入类型。此参数非必需，默认值为 None，此时会返回 Embed Floats 响应类型。目前，此参数只能指定一个值。可选值如下：

    - `"float"`：当您希望获取默认浮点嵌入时使用。适用于所有模型。

    - `"binary"`：当您希望获取有符号二进制嵌入时使用。仅适用于 v3 模型。

    - `"ubinary"`：当您希望获取无符号二进制嵌入时使用。仅适用于 v3 模型。

- **truncate**（*string*）

    取值为 `NONE`|`START`|`END` 之一，用于指定 API 如何处理长度超过最大 token 长度的输入。

    传入 `START` 会丢弃输入的开头。`END` 会丢弃输入的末尾。在这两种情况下，都会持续丢弃输入，直到剩余输入正好达到模型的最大输入 token 长度。

    如果选择 `NONE`，当输入超过最大输入 token 长度时，将返回错误。

    该值默认为 `None`，此时 API 会采用其自身的默认行为。

- **kwargs**

    允许将其他关键字参数传递给模型初始化。有关更多信息，请参见 [嵌入](https://docs.cohere.com/reference/embed)。

## 示例\{#example}

```python
from pymilvus.model.dense import CohereEmbeddingFunction

cohere_ef = CohereEmbeddingFunction(
    model_name="embed-english-light-v3.0",
    api_key="YOUR_COHERE_API_KEY",
    input_type="search_document",
    embedding_types=["float"]
)
```
