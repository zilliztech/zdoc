---
title: "alter_index_properties() | Python"
slug: /python/python/Management-alter_index_properties
sidebar_label: "alter_index_properties()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会更改指定的索引属性。 | Python"
type: docx
token: GzNUdJIhVoWjgLxEimrctGvUnJg
sidebar_position: 14
keywords: 
  - 开源向量 Database
  - 向量索引
  - 开源向量 Database
  - 开源向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - alter_index_properties()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# alter_index_properties()

此操作会更改指定的索引属性。

## 请求语法\{#request-syntax}

```python
alter_index_properties(
    self,
    collection_name: str,
    index_name: str,
    properties: dict,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**参数：**

- **collection_name**（*str*）

    目标 Collection 的名称。

- **index_name**（*str*）

    要更改的索引文件的名称。

- **properties**（*dict*）

    此操作后的属性及其值。可更改的属性包括：

    - **mmap.enabled**（*bool*）

        是否为指定索引启用 mmap。将其设置为 `true` 会将指定索引卸载到磁盘。有关详细信息，请参见 [支持 Mmap 的数据存储](https://milvus.io/docs/mmap.md)。

- **timeout**（*Optional[float]*）

    此操作的超时持续时间。

    将其设置为 None 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

None

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    如果在此操作期间发生任何错误，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="https://inxx-xxxxxxxxxxxx.api.gcp-us-west1.zillizcloud.com:19530",
    token="user:password"
)

# update properties
properties = {"mmap.enabled": True}

client.alter_index_properties(
    collection_name="collection_name",
    index_name="my_vector", 
    properties = properties
)
```

