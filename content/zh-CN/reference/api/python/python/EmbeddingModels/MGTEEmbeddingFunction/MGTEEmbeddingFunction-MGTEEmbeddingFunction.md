---
title: "MGTEEmbeddingFunction | Python"
slug: /python/python/MGTEEmbeddingFunction-MGTEEmbeddingFunction
sidebar_label: "MGTEEmbeddingFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "MGTEEmbeddingFunction 是 pymilvus 中的一个类，用于通过 MGTE 嵌入模型将文本编码为嵌入，以支持在 Milvus 中进行嵌入检索。 | Python"
type: docx
token: OF1mdh4tSo8ZQQxxVgEcdITRndb
sidebar_position: 3
keywords: 
  - Elastic 向量 Database
  - Pinecone 与 Milvus
  - Chroma 与 Milvus
  - Annoy 向量搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - MGTEEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# MGTEEmbeddingFunction

MGTEEmbeddingFunction 是 pymilvus 中的一个类，用于通过 MGTE 嵌入模型将文本编码为嵌入，以支持在 Milvus 中进行嵌入检索。

```python
pymilvus.model.hybrid.MGTEEmbeddingFunction
```

## 构造函数\{#constructor}

为常见用例构造 MGTEEmbeddingFunction。

```python
MGTEEmbeddingFunction(
    model_name: str = "Alibaba-NLP/gte-multilingual-base",
    batch_size: int = 16,
    device: str = "",
    normalize_embeddings: bool = True,
    dimensions: Optional[int] = None,
    use_fp16: bool = False,
    return_dense: bool = True,
    return_sparse: bool = True,
    **kwargs
)
```

**参数：**

- **model_name** （*string*）

    用于编码的 GTE 嵌入模型的名称。该值默认为 `Alibaba-NLP/gte-multilingual-base`。有关详细信息，请参见 [模型](https://huggingface.co/Alibaba-NLP)。

- **batch_size** （*int*）

    用于编码的批大小。

- **device** （*string*）

    用于模型的设备。

- **normalize_embeddings** （*bool*）

    是否对稠密嵌入进行归一化。

- **dimensions** （*int*）

    稠密嵌入的维度数。如果未提供，则将使用模型的默认隐藏大小。

- **use_fp16** （*bool*）

    是否使用 16 位浮点精度。

- **return_dense** （*bool*）

    是否返回稠密嵌入。

- **return_sparse** （*bool*）

    是否返回稀疏嵌入。

- **kwargs**

    允许将其他关键字参数传递给模型初始化。

## 示例\{#example}

```python
from pymilvus.model.hybrid import MGTEEmbeddingFunction

ef = MGTEEmbeddingFunction(
    model_name="Alibaba-NLP/gte-multilingual-base",
)
```
