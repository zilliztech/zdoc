---
title: "add() | Python"
slug: /python/python/EmbeddingList-add
sidebar_label: "add()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作向当前 EmbeddingList 实例添加单个向量嵌入。 | Python"
type: docx
token: NP6adseqQoQS2zxaxYhc1kn6n9c
sidebar_position: 1
keywords: 
  - knn
  - 图像搜索
  - 大语言模型
  - 机器学习
  - Zilliz
  - Zilliz Cloud
  - 云
  - add()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# add()

此操作向当前 **[EmbeddingList](./EmbeddingList-EmbeddingList)** 实例添加单个向量嵌入。

## 请求语法\{#request-syntax}

```python
add(
    self,
    embedding: Union[np.ndarray, List[Any]]
)
```

**参数：**

- **embedding** （*np.ndarray, List[Any]*）

    要添加到当前 **[EmbeddingList](./EmbeddingList-EmbeddingList)** 实例的向量嵌入。

**返回类型：**

*[EmbeddingList](./EmbeddingList-EmbeddingList)*

**返回：**

返回当前 **[EmbeddingList](./EmbeddingList-EmbeddingList)** 实例本身，以支持方法链式调用。

**异常：**

- **ValueError**：

    如果提供的向量嵌入与现有向量嵌入的维度不匹配，则会引发此异常。

## 示例\{#example}

```python
from pymilvus.client.embedding_list import EmbeddingList

# create an empty embedding list
embeddingList = EmbeddingList()

# add multiple vector embeddings one after another
embeddingList.add([0.1, 0.2, 0.3, 0.4, 0.5])
embeddingList.add([0.5, 0.4, 0.3, 0.2, 0.1])
```
