---
title: "list_collections() | Python"
slug: /python/python/Collections-list_collections
sidebar_label: "list_collections()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会列出所有现有 Collection。 | Python"
type: docx
token: BHyidrVcyoPwxexHLrnceOSAnRe
sidebar_position: 17
keywords: 
  - AI 聊天机器人
  - 余弦距离
  - 什么是向量 Database
  - 向量数据库
  - Zilliz
  - Zilliz Cloud
  - 云
  - list_collections()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_collections()

此操作会列出所有现有 Collection。

## 请求语法\{#request-syntax}

```python
list_collections(**kwargs) -> Name
```

**参数：**

- **kwargs**

    - **timeout** （*float* | *None*）

        此操作的超时持续时间。 

        将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*list*

**返回：**

Collection 名称列表。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection
client.create_collection(collection_name="test_collection", dimension=5)

# 3. List collections
client.list_collections() 

# ['test_collection']
```

