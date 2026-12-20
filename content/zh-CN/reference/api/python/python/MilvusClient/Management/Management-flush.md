---
title: "flush() | Python"
slug: /python/python/Management-flush
sidebar_label: "flush()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会刷新流式数据并封存 Segment。为避免产生可能降低搜索性能的小 Segment，不建议在将所有数据插入 Collection 后调用此操作。 | Python"
type: docx
token: JnPrdOiPyo2e5gxzzFycbnvwnSd
sidebar_position: 6
keywords: 
  - HNSW
  - 什么是非结构化数据
  - 向量嵌入
  - 向量存储
  - Zilliz
  - Zilliz Cloud
  - 云
  - flush()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# flush()

此操作会刷新流式数据并封存 Segment。为避免产生可能降低搜索性能的小 Segment，不建议在将所有数据插入 Collection 后调用此操作。

## 请求语法\{#request-syntax}

```python
flush(
    self,
    collection_name: str,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**参数：**

- **collection_name**（*str*）

    目标 Collection 的名称。

- **timeout**（*Optional[float]*）

    此操作的超时时间。

    将其设置为 None 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

*None*

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时都会引发此异常，尤其是当指定的别名不存在时。

## 示例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection
client.create_collection(
    collection_name="my_collection",
    dimension=5
)

client.flush(
    collection_name="my_collection"
)
```

