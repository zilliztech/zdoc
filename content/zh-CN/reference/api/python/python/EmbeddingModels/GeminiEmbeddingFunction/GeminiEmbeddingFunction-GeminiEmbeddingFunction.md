---
title: "GeminiEmbeddingFunction | Python"
slug: /python/python/GeminiEmbeddingFunction-GeminiEmbeddingFunction
sidebar_label: "GeminiEmbeddingFunction"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "Model2VecEmbeddingFunction 是 pymilvus 中的一个类，用于使用 GeminiEmbeddingFunction 模块将文本编码为嵌入，以支持 Milvus 中的嵌入检索。 | Python"
type: docx
token: DhZRdYbfMoYIBtxrudGcwWjrngd
sidebar_position: 3
keywords: 
  - Faiss
  - 视频搜索
  - AI 幻觉
  - AI 智能体
  - zilliz
  - zilliz cloud
  - 云
  - GeminiEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# GeminiEmbeddingFunction

**GeminiEmbeddingFunction** 是 pymilvus 中的一个类，用于使用 GeminiEmbeddingFunction 模块将文本编码为嵌入，以支持 Milvus 中的嵌入检索。

```python
pymilvus.model.dense.GeminiEmbeddingFunction
```

## 构造函数\{#constructor}

构造一个用于常见用例的 GeminiEmbeddingFunction。

```python
GeminiEmbeddingFunction(
    model_name: str = "gemini-embedding-exp-03-07",
    api_key: Optional[str] = None,
    config: Optional['types.EmbedContentConfig']=None,
    **kwargs,
)
```

**参数：**

- **model_name**（*string*） -

    用于编码的 Gemini 模型名称。可选值为 **gemini-embedding-exp-03-07**（默认）、**models/embedding-001**, 以及 **models/text-embedding-004**.

- **api_key**（*string*） -

用于访问 Gemini API 的 API key。

- **config**（*types.EmbedContentConfig*） -

    嵌入模型的可选配置。

    - 可以将 **output_dimensionality** 指定为生成的输出嵌入数量。

        <table>
           <tr>
             <th><p><strong>模型名称</strong></p></th>
             <th><p><strong>维度</strong></p></th>
           </tr>
           <tr>
             <td><p>gemini-embedding-exp-03-07</p></td>
             <td><p>3072（<em>默认</em>）、1536、768</p></td>
           </tr>
           <tr>
             <td><p>models/embedding-001</p></td>
             <td><p>768</p></td>
           </tr>
           <tr>
             <td><p>models/text-embedding-004</p></td>
             <td><p>768</p></td>
           </tr>
        </table>

    - 可以指定 **task_type**，以针对特定任务生成优化的嵌入，从而节省时间和成本并提高性能。仅 **gemini-embedding-exp-03-07** 模型支持。

        <table>
           <tr>
             <th><p>任务类型</p></th>
             <th><p>说明</p></th>
           </tr>
           <tr>
             <td><p>SEMANTIC_SIMILARITY</p></td>
             <td><p>用于生成针对评估文本相似度进行优化的嵌入。</p></td>
           </tr>
           <tr>
             <td><p>CLASSIFICATION</p></td>
             <td><p>用于生成针对按预设标签对文本进行分类进行优化的嵌入。</p></td>
           </tr>
           <tr>
             <td><p>CLUSTERING</p></td>
             <td><p>用于生成针对根据文本相似性对文本进行聚类进行优化的嵌入。</p></td>
           </tr>
           <tr>
             <td><p>RETRIEVAL_DOCUMENT、RETRIEVAL_QUERY、QUESTION_ANSWERING 和 FACT_VERIFICATION</p></td>
             <td><p>用于生成针对文档搜索或信息检索进行优化的嵌入。</p></td>
           </tr>
           <tr>
             <td><p>CODE_RETRIEVAL_QUERY</p></td>
             <td><p>用于根据自然语言查询检索代码块，例如对数组进行排序或反转链表。代码块的嵌入使用 RETRIEVAL_DOCUMENT 计算。</p></td>
           </tr>
        </table>

## 示例\{#example}

```python
from pymilvus import model

gemini_ef = model.dense.GeminiEmbeddingFunction(
    model_name="gemini-embedding-exp-03-07",
    api_key="YOUR_API_KEY",
)
```

