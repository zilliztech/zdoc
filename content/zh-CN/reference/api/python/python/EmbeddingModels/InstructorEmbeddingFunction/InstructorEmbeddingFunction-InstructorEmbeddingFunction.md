---
title: "InstructorEmbeddingFunction | Python"
slug: /python/python/InstructorEmbeddingFunction-InstructorEmbeddingFunction
sidebar_label: "InstructorEmbeddingFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "InstructorEmbeddingFunction 是 pymilvus 中的一个类，使用 Instructor 嵌入模型将文本编码为嵌入，以支持在 Milvus 中进行嵌入检索。 | Python"
type: docx
token: YmnmdEeHFoctZexccqNcr8xXn8c
sidebar_position: 3
keywords: 
  - 音频搜索
  - 什么是语义搜索
  - 嵌入模型
  - 图像相似度搜索
  - zilliz
  - Zilliz Cloud
  - 云
  - InstructorEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# InstructorEmbeddingFunction

InstructorEmbeddingFunction 是 pymilvus 中的一个类，使用 Instructor 嵌入模型将文本编码为嵌入，以支持在 Milvus 中进行嵌入检索。

```python
pymilvus.model.dense.InstructorEmbeddingFunction
```

## 构造函数\{#constructor}

构造一个适用于常见用例的 InstructorEmbeddingFunction。

```python
InstructorEmbeddingFunction(
    model_name: str = "hkunlp/instructor-xl",
    batch_size: int = 32,
    query_instruction: str = "Represent the question for retrieval:",
    doc_instruction: str = "Represent the document for retrieval:",
    device: str = "cpu",
    normalize_embeddings: bool = True,
    **kwargs
)
```

**参数：**

- **model_name**（*string*）

    用于编码的 Instructor 嵌入模型名称。该值默认为 `hkunlp/instructor-xl`。有关更多信息，请参见 [模型列表](https://github.com/xlang-ai/instructor-embedding?tab=readme-ov-file#model-list)。

- **batch_size**（*int*）

    用于计算的批大小。它决定了每批一起处理的句子数量。

- **query_instruction**（*string*）

    任务特定的指令，用于指导模型如何为查询或问题生成嵌入。

- **doc_instruction**（*string*）

    任务特定的指令，用于指导模型为文档生成嵌入。

- **device**（*string*）

    指定用于计算的 torch.device。如果未指定，则该函数会使用默认设备。

- **normalize_embeddings**（*bool*）

    如果设置为 `True`，则返回的向量长度将为 1，表示这些向量已归一化。在这种情况下，相似度搜索将使用更快的点积（`util.dot_score`），而不是余弦相似度。

- **kwargs**

    允许将其他关键字参数传递给模型初始化。有关更多信息，请参见 [instructor-embedding](https://github.com/xlang-ai/instructor-embedding?tab=readme-ov-file#the-encode-function)。

## 示例\{#example}

```python
from pymilvus.model.dense import InstructorEmbeddingFunction

ef = InstructorEmbeddingFunction(
    model_name="hkunlp/instructor-xl", # Defaults to \`hkunlp/instructor-xl\`
    query_instruction="Represent the question for retrieval:",
    doc_instruction="Represent the document for retrieval:"
)
```
