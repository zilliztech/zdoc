---
title: "truncate_collection() | Python"
slug: /python/python/Collections-truncate_collection
sidebar_label: "truncate_collection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会移除所有 Entity，同时保留 Collection 的 Schema、约束和索引。它比删除 Entity 更高效，因为该操作会从搜索和查询中隐藏在当前时间戳之前已刷新的所有 Entity，并在后台将其丢弃。 | Python"
type: docx
token: QsIndHtmXohzARxrQdBcVTJun9g
sidebar_position: 25
keywords: 
  - Zilliz
  - Milvus 向量 Database
  - Milvus Database
  - Milvus 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - truncate_collection()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# truncate_collection()

此操作会移除所有 Entity，同时保留 Collection 的 Schema、约束和索引。它比删除 Entity 更高效，因为该操作会从搜索和查询中隐藏在当前时间戳之前已刷新的所有 Entity，并在后台将其丢弃。

<Admonition type="info" icon="📘" title="Notes">

此操作不适用于外部 Collection。

</Admonition>

## 请求语法\{#request-syntax}

```python
truncate_collection(
    collection_name: str, 
    timeout: Optional[float] = None
)
```

**参数：**

- **collection_name** *（string）* –

    **[必需]**

    目标 Collection 的名称。

- **timeout** *（float）* –

    RPC 请求的超时时间（以秒为单位）。如果为 `None`，则调用将无限期等待。

**返回类型：**

*None*

**返回：**

None

**异常：**

- **CollectionNotExists**

    当指定的 Collection 不存在时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection and insert some data
client.create_collection(
    collection_name="my_collection",
    dimension=5
)
client.insert(
    collection_name="my_collection",
    data=[{"id": i, "vector": [0.1] * 5} for i in range(10)]
)

client.truncate_collection(
    collection_name="my_collection"
)
```
