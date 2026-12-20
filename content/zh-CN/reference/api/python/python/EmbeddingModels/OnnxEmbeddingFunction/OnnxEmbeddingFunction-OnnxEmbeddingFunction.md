---
title: "OnnxEmbeddingFunction | Python"
slug: /python/python/OnnxEmbeddingFunction-OnnxEmbeddingFunction
sidebar_label: "OnnxEmbeddingFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "OnnxEmbeddingFunction 是 pymilvus 中的一个类，用于使用 Open Neural Network Exchange（ONNX）嵌入模型将文本编码为嵌入，以支持 Milvus 中的嵌入检索。 | Python"
type: docx
token: MVLRdU9nPonUeExs7ogctwZ1n4c
sidebar_position: 3
keywords: 
  - 语义搜索
  - 异常检测
  - 句子转换器
  - 推荐系统
  - Zilliz
  - Zilliz Cloud
  - 云
  - OnnxEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# OnnxEmbeddingFunction

OnnxEmbeddingFunction 是 pymilvus 中的一个类，用于使用 Open Neural Network Exchange（ONNX）嵌入模型将文本编码为嵌入，以支持 Milvus 中的嵌入检索。

```python
pymilvus.model.dense.OnnxEmbeddingFunction
```

## 构造函数\{#constructor}

构造一个用于常见用例的 OnnxEmbeddingFunction。

```python
OnnxEmbeddingFunction(
    model_name: str = "GPTCache/paraphrase-albert-onnx",
    tokenizer_name: str = "GPTCache/paraphrase-albert-small-v2"
)
```

**参数：**

- **model_name** （*string*）

    包含预训练 ONNX 模型文件的 Hugging Face Hub 仓库 ID。例如，在提供的代码中，该参数默认设置为 `GPTCache/paraphrase-albert-onnx`。此仓库应包含适用于所需自然语言处理任务的兼容 ONNX 模型，例如文本分类、Token 分类或特征提取。

- **tokenizer_name** （*string*）

    包含与指定 ONNX 模型兼容的分词器配置的 Hugging Face Hub 仓库 ID。在提供的代码中，该参数默认设置为 `GPTCache/paraphrase-albert-small-v2`。分词器负责文本预处理，例如分词、填充和编码，以确保与 ONNX 模型的输入格式兼容。该分词器应经过预训练，并与 ONNX 模型兼容，适用于同一任务。

## 示例\{#example}

```python
from pymilvus.model.dense import OnnxEmbeddingFunction

onnx_ef = OnnxEmbeddingFunction(
    model_name="GPTCache/paraphrase-albert-onnx", # Defaults to \`GPTCache/paraphrase-albert-onnx\`
    tokenizer_name="GPTCache/paraphrase-albert-small-v2" # Defaults to \`GPTCache/paraphrase-albert-small-v2\`
)
```
