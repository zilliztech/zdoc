---
title: "close() | Python"
slug: /python/python/Client-close
sidebar_label: "close()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会关闭当前的 Milvus 客户端。 | Python"
type: docx
token: CWZGd48FJoFHXYx40NMcTd2FnKc
sidebar_position: 1
keywords: 
  - 向量维度
  - ANN 搜索
  - 什么是向量嵌入
  - 向量 Database 教程
  - zilliz
  - zilliz cloud
  - 云
  - close()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# close()

此操作会关闭当前的 Milvus 客户端。

## 请求语法\{#request-syntax}

```python
close() -> None
```

**参数：**

无

**返回类型：**

*NoneType*

**返回：**

无

**异常：**

无

## 示例\{#example}

```python
from pymilvus import MilvusClient

# 1. Set up a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Close the client
client.close()
```

