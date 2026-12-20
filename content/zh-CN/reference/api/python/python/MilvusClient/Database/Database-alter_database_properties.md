---
title: "alter_database_properties() | Python"
slug: /python/python/Database-alter_database_properties
sidebar_label: "alter_database_properties()"
beta: false
added_since: v2.5.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此操作会修改指定 Database 的属性。 | Python"
type: docx
token: HCWBdorQdoONw2xaawacJWQkn1e
sidebar_position: 1
keywords: 
  - 最近邻搜索
  - 智能体 RAG
  - RAG LLM 架构
  - 私有 LLM
  - zilliz
  - Zilliz Cloud
  - 云
  - alter_database_properties()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# alter_database_properties()

此操作会修改指定 Database 的属性。

## 请求语法\{#request-syntax}

```python
alter_database_properties(
    db_name: str, 
    properties: Dict,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**参数：**

- **db_name**（*string*）

    **[必需]**

    要修改其属性的 Database 名称。

- **properties**（*dict* | *None*）

    要修改的属性及其修改后的值。可能的 Database 属性如下：

    - **database.replica.number**（*int*）

        Database 的副本数量，由 Database 属性 **database.replica.number** 指定。

    - **database.resource_groups**（*[]str*）

        专用于 Database 的资源组，由 Database 属性 **database.resource_groups** 指定。

    - **database.diskQuota.mb**（*int*）

        分配给 Database 的磁盘配额，单位为兆字节（**MB**），由 Database 属性 **database.diskQuota.mb** 指定。

    - **database.max.collections**（*int*）

        Database 中允许的最大 Collection 数量，由 Database 属性 **database.max.collections** 指定。

    - **database.force.deny.writing**（*bool*）

        是否拒绝 Database 中的所有写入操作，由 Database 属性 **database.force.deny.writing** 指定。

    - **database.force.deny.reading**（*bool*）

        是否拒绝 Database 中的所有读取操作，由 Database 属性 **database.force.deny.reading** 指定。

    - **timezone**（*str*）

        为您的 Database 设置默认时区。该值必须是有效的 [IANA 时区标识符](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones)（例如，**Asia/Shanghai**, **America/Chicago**, 或 **UTC**）。有关详细信息，请参见 TIMESTAMPZ 字段。

- **timeout**（*float* | *None*）

    此操作的超时持续时间。将其设置为 *None* 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

*None*

**异常：**

- `MilvusException`

    如果在此操作期间发生任何错误，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN") # db = "default" 

# Create the database
client.create_database("my_db")

client.alter_database_properties(
    db_name="my_db",
    properties={"a": "f", "b": "g"}
)
```
