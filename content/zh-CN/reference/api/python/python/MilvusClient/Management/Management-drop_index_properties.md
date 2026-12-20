---
title: "drop_index_properties() | Python"
slug: /python/python/Management-drop_index_properties
sidebar_label: "drop_index_properties()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会删除指定的索引属性。 | Python"
type: docx
token: M2kXd5zWSoMIOnxXWamcgCkznih
sidebar_position: 15
keywords: 
  - Milvus 基准测试
  - 托管 Milvus
  - Serverless 向量 Database
  - Milvus 开源
  - Zilliz
  - Zilliz Cloud
  - 云
  - drop_index_properties()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# drop_index_properties()

此操作会删除指定的索引属性。

## 请求语法\{#request-syntax}

```python
drop_index_properties(
    self,
    collection_name: str,
    index_name: str,
    property_keys: List[str],
    timeout: Optional[float] = None,
    **kwargs,
)
```

**参数：**

- **collection_name**（*str*）

    目标 Collection 的名称。

- **index_name**（*str*）

    要删除的索引文件的名称。

- **property_keys**（*List[str]*）

    要删除的属性名称列表。可能的属性如下：

    - `mmap.enabled`

- **timeout**（*Optional[float]*）

    此操作的超时持续时间。

    将其设置为 None 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

None

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    在此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="https://inxx-xxxxxxxxxxxx.api.gcp-us-west1.zillizcloud.com:19530",
    token="user:password"
)

client.drop_index_properties(
    collection_name="collection_name",
    index_name="my_vector", 
    property_keys = ["mmap.enabled"]
)
```

