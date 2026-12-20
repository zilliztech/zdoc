---
title: "VoyageRerankFunction | Python"
slug: /python/python/VoyageRerankFunction-VoyageRerankFunction
sidebar_label: "VoyageRerankFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "VoyageRerankFunction 是 milvusmodel 中的一个类，它以查询和文档作为输入，直接返回相似度分数而不是嵌入。此功能使用底层 Voyage 重排序模型。 | Python"
type: docx
token: Smobd2lIho2yQPxtRhLcLcKznCf
sidebar_position: 1
keywords: 
  - LLM 评估
  - 稀疏与稠密
  - 稠密向量
  - 分层可导航小世界
  - Zilliz
  - Zilliz Cloud
  - 云
  - VoyageRerankFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# VoyageRerankFunction

**VoyageRerankFunction** 是 [milvus_model](https://github.com/milvus-io/milvus-model) 中的一个类，它以查询和文档作为输入，直接返回相似度分数而不是嵌入。此功能使用底层 Voyage 重排序模型。

```python
pymilvus.model.reranker.VoyageRerankFunction
```

## 构造函数\{#constructor}

为常见用例构造 VoyageRerankFunction。

```python
VoyageRerankFunction(
    model_name: str = "rerank-2",
    api_key: Optional[str] = None
)
```

**参数：**

- **model_name** （*string*）

    用于排序的 Voyage 重排序模型名称。您可以指定任意可用的 Voyage 重排序模型名称，例如 `rerank-2`、`rerank-lite-1` 等。如果未指定此参数，将使用 `rerank-2`。有关可用模型列表，请参见 [Voyage 官方文档](https://docs.voyageai.com/docs/rerank)。

- **api_key** （*string*）

    用于访问 Voyage API 的 API key。有关如何创建 API key 的信息，请参见 [API key 和 Python 客户端](https://docs.voyageai.com/docs/api-key-and-installation)。

## 示例\{#example}

```python
from pymilvus.model.reranker import VoyageRerankFunction

# Define the rerank function
voyage_rf = VoyageRerankFunction(
    model_name="rerank-2",  # Specify the model name. Defaults to \`rerank-2\`.
    api_key=VOYAGE_API_KEY # Replace with your Voyage API key
)
```
