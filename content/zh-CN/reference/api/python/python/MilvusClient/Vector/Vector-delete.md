---
title: "delete() | Python"
slug: /python/python/Vector-delete
sidebar_label: "delete()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作通过 Entity ID 或布尔表达式删除 Entity。 | Python"
type: docx
token: DWLXdSCYnoPT4ExktRKceEqLnAd
sidebar_position: 1
keywords: 
  - 低成本向量 Database
  - 托管式向量 Database
  - Pinecone 向量 Database
  - 音频搜索
  - zilliz
  - zilliz cloud
  - 云
  - delete()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# delete()

此操作通过 Entity ID 或布尔表达式删除 Entity。

## 请求语法\{#request-syntax}

```python
delete(
    collection_name: str,
    ids: Optional[Union[list, str, int]] = None,
    timeout: Optional[float] = None,
    filter: Optional[str] = None,
    partition_name: Optional[str] = None,
    **kwargs,
) -> dict
```

**参数：**

- **collection_name** （*str*）

    **[必需]**

    现有 Collection 的名称。

- **ids** （*list* | *str* | *int*）

    **[必需]**

    特定的 Entity ID 或 Entity ID 列表。

    该值默认为 **None**，表示应用标量过滤条件。同时设置 **ids** 和 **filter** 会引发 **ParamError** 异常。

- **timeout** （*float* | *None*）

    此操作的超时时长。

    将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

- **filter** （*str* | *None*）

    用于筛选匹配 Entity 的标量过滤条件。

    该值默认为 **None**，表示不应用任何条件。同时设置 **ids** 和 **filter** 会引发 **ParamError** 异常。

    您可以将此参数设置为空字符串以跳过标量过滤。要构建标量过滤条件，请参见 [布尔表达式规则](https://milvus.io/docs/boolean.md)。

    <Admonition type="info" icon="📘" title="Notes">
    
    使用过滤表达式删除 Entity 时，请确保已加载 Collection。否则，Milvus 将返回错误。

    </Admonition>

- **partition_name** （*str* | *None*）

    要从中删除 Entity 的 Partition 名称。

    该值默认为 **None**。如果指定，将从指定的 Partition 中删除 Entity。

    此参数不适用于 Milvus Lite。有关 Milvus Lite 限制的更多信息，请参见 [运行 Milvus Lite](https://milvus.io/docs/milvus_lite.md)。

**返回类型：**

*dict*

**返回：**

一个包含已删除 Entity 数量的字典。

```python
{
    "delete_count": int
}
```

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    如果此操作期间发生任何错误，将引发此异常。

- **ParamError**

    如果同时指定 **ids** 和 **filter**，将引发此异常。

- **DataTypeNotMatchException**

    如果参数值与所需的数据类型不匹配，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

# 1. Set up a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection
client.create_collection(
    collection_name="test_collection",
    dimension=5
)

# 3. Insert data
client.insert(
    collection_name="test_collection",
    data=[
        {"id": 0, "vector": [0.5, 0.09, 0.2, 0.15, 0.05], "color": "green"},
        {"id": 1, "vector": [0.04, 0.09, 0.33, 0.03, 0.35], "color": "blue"},
        {"id": 2, "vector": [0.1, 0.21, 0.41, 0.36, 0.9], "color": "orange"},
        {"id": 3, "vector": [0.75, 0.24, 0.09, 0.81, 0.41], "color": "red"},
        {"id": 4, "vector": [0.13, 0.27, 0.3, 0.23, 0.17], "color": "yellow"},
        {"id": 5, "vector": [0.17, 0.3, 0.13, 0.9, 0.29], "color": "white"},
        {"id": 6, "vector": [0.33, 0.22, 0.39, 0.17, 0.18], "color": "black"},
        {"id": 7, "vector": [0.16, 0.13, 0.03, 0.13, 0.12], "color": "purple"},
        {"id": 8, "vector": [0.12, 0.16, 0.25, 0.2, 0.16], "color": "pink"},
        {"id": 9, "vector": [0.07, 0.38, 0.36, 0.03, 0.47], "color": "brown"}
    ]
)

# {'insert_count': 10}

# 4. Delete entities
client.delete(
    collection_name="test_collection",
    ids=[3, 6, 7]
)

# {'delete_count': 3}

client.delete(
    collection_name="test_collection",
    filter="id in [1, 8, 9] and color like 'b%'"
)

# {'delete_count': 2}
```

