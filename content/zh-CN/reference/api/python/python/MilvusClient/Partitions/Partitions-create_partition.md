---
title: "create_partition() | Python"
slug: /python/python/Partitions-create_partition
sidebar_label: "create_partition()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会在目标 Collection 中创建一个 Partition。 | Python"
type: docx
token: I6hvdlYUuoUaw3xWqSnce4Fin9g
sidebar_position: 1
keywords: 
  - OpenAI 向量 Database
  - 自然语言处理 Database
  - 低成本向量 Database
  - 托管向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - create_partition()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# create_partition()

此操作会在目标 Collection 中创建一个 Partition。

## 请求语法\{#request-syntax}

```python
create_partition(
    collection_name: str,
    partition_name: str,
    timeout: Optional[float] = None
) -> None
```

**参数：**

- **collection_name** （*str*） -

    **[必需]**

    现有 Collection 的名称。

- **partition_name** （*string*） -

    **[必需]**

    要创建的 Partition 的名称。

- **timeout** （*float* | *None*） -

    此操作的超时时长。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*None*

**返回：**

None。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时，将引发此异常。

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

# 3. Create a partition
client.create_partition(
    collection_name="test_collection", 
    partition_name="partition_A"
)
```

## 相关方法\{#related-methods}

- [drop_partition()](./Partitions-drop_partition)

- [get_partition_stats()](./Partitions-get_partition_stats)

- [has_partition()](./Partitions-has_partition)

- [list_partitions()](./Partitions-list_partitions)

- [load_partitions()](./Partitions-load_partitions)

- [release_partitions()](./Partitions-release_partitions)
