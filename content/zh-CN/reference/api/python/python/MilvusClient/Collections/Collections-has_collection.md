---
title: "has_collection() | Python"
slug: /python/python/Collections-has_collection
sidebar_label: "has_collection()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作检查指定 Collection 是否存在。 | Python"
type: docx
token: SSQ6dFGdxouy7hxRwCOcatnEn0e
sidebar_position: 14
keywords: 
  - Pinecone 向量 Database
  - 音频搜索
  - 什么是语义搜索
  - 嵌入模型
  - zilliz
  - zilliz cloud
  - 云
  - has_collection()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# has_collection()

此操作检查指定 Collection 是否存在。

## 请求语法\{#request-syntax}

```python
has_collection(
    collection_name: str,
    timeout: Optional[float] = None
) -> Bool
```

**参数：**

- **collection_name** （*str*）

    **[必需]**

    Collection 的名称。

- **timeout** （*float* | *None*）

    此操作的超时时间。 

    将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*bool*

**返回：**

一个布尔值，指示指定 Collection 是否存在。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

# 1. Set up a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection
client.create_collection(collection_name="test_collection", dimension=5)

# 3. Check whether a collection named \`test_collection\` exists
client.has_collection(collection_name="test_collection") 

# True

# 4. Check whether a collection named \`test_collection_2\` exists
client.has_collection(collection_name="test_collection_2") 

# False
```

