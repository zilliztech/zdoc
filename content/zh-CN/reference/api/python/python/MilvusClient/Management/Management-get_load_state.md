---
title: "get_load_state() | Python"
slug: /python/python/Management-get_load_state
sidebar_label: "get_load_state()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作显示指定 Collection 或 Partition 是否已加载。 | Python"
type: docx
token: KEPYdKup1o3nHdxKbjvcQUzwnnd
sidebar_position: 8
keywords: 
  - 音频相似度搜索
  - 弹性向量 Database
  - Pinecone 与 Milvus
  - Chroma 与 Milvus
  - zilliz
  - zilliz cloud
  - 云
  - get_load_state()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# get_load_state()

此操作显示指定 Collection 或 Partition 是否已加载。

## 请求语法\{#request-syntax}

```python
get_load_state(
    collection_name: str,
    partition_name: Optional[str] = "",
    timeout: Optional[float] = None
) -> Dict
```

**参数：**

- **collection_name** （*str*）

    **[必需]**

    Collection 的名称。

- **partition_name** （*str*）

    Partition 的名称。

- **timeout** （*float* | *None*）

    此操作的超时时间。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*dict*

**返回：**

返回一个字典，其中包含指定 Collection 或 Partition 的状态。 

<Admonition type="info" icon="📘" title="Notes">

如果 Collection 的任意或全部 Partition 已加载，则该 Collection 处于已加载状态。

</Admonition>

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
client.create_collection(collection_name="quick_setup", dimension=5)

# 3. Check the load status of the collection
client.get_load_state(collection_name="quick_setup") 

# {'state': <LoadState: Loaded>}

# 4. Release the collection
client.release_collection(collection_name="quick_setup")
client.get_load_state(collection_name="quick_setup") 

# {'state': <LoadState: NotLoad>}

# 5. Create a partition
client.create_partition(
    collection_name="quick_setup", 
    partition_name="partition_A"
)

# 6. Load a partition
client.load_partitions(
    collection_name="quick_setup",
    partition_names=["partition_A"]
)

client.get_load_state(collection_name="quick_setup") 

# {'state': <LoadState: Loaded>}

client.get_load_state(
    collection_name="quick_setup",
    partition_name="partition_A"
) 

# {'state': <LoadState: Loaded>}
```

## 相关方法\{#related-methods}

- [load_collection()](./Management-load_collection)

- [refresh_load()](./Management-refresh_load)

- [release_collection()](./Management-release_collection)

