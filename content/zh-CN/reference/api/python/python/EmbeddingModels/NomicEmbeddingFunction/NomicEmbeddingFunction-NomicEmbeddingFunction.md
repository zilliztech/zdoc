---
title: "NomicEmbeddingFunction | Python"
slug: /python/python/NomicEmbeddingFunction-NomicEmbeddingFunction
sidebar_label: "NomicEmbeddingFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "NomicEmbeddingFunction 是 pymilvus 中的一个类，使用 Nomic 嵌入模型将文本编码为嵌入，以支持在 Milvus 中进行嵌入检索。 | Python"
type: docx
token: OOQvdXDqdoqKfmxEkTecfuVMnsb
sidebar_position: 3
keywords: 
  - 向量搜索算法
  - 问答系统
  - LLM 作为评判者
  - 混合向量搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - NomicEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# NomicEmbeddingFunction

NomicEmbeddingFunction 是 pymilvus 中的一个类，使用 Nomic 嵌入模型将文本编码为嵌入，以支持在 Milvus 中进行嵌入检索。

```python
pymilvus.model.dense.NomicEmbeddingFunction
```

## 构造函数\{#constructor}

构造用于常见用例的 NomicEmbeddingFunction。

```python
NomicEmbeddingFunction(
    model_name: str = "nomic-embed-text-v1.5",
    task_type: str = "search_document",
    dimensions: int = 768,
    **kwargs
)
```

**参数：**

- **model_name**（*string*）

    用于编码的 Nomic 嵌入模型名称。该值默认为 `nomic-embed-text-v1.5`。有关更多信息，请参见 [Nomic 官方文档](https://docs.nomic.ai/atlas/models/image-embedding)。

- **task_type**（*string*）

    模型用于执行的任务类型。

- **dimensions**（*int*）

    输出嵌入的维度数。

- **kwargs**

    - **long_text_mode**（*string*）

        如何处理长度超过模型可接受范围的文本。可选值为 `mean` 或 `truncate`。

## 示例\{#example}

```python
from pymilvus.model.dense import NomicEmbeddingFunction

ef = NomicEmbeddingFunction(
    model_name="nomic-embed-text-v1.5", # Specify the model name
)
```
