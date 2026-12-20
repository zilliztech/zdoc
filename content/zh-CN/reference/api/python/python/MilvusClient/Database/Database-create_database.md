---
title: "create_database() | Python"
slug: /python/python/Database-create_database
sidebar_label: "create_database()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会创建 Database。 | Python"
type: docx
token: S278drWUVoRZ5fx8XkfcWaZfnwh
sidebar_position: 2
keywords: 
  - 神经网络
  - 深度学习
  - 知识库
  - 自然语言处理
  - zilliz
  - zilliz cloud
  - 云
  - create_database()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# create_database()

此操作会创建 Database。

## 请求语法\{#request-syntax}

```python
create_database(
    db_name: str, 
    properties: Optional[dict] = None,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**参数：**

- **db_name**（*string*）

    **[必需]**

    要创建的 Database 的名称。

- **properties**（*dict* | *None*）

    要创建的 Database 的属性。可能的 Database 属性如下：

    - **database.replica.number**（*int*）

        该 Database 属性用于指定 Database 的副本数。

    - **database.resource_groups**（*[]str*）

        该 Database 属性用于指定专用于 Database 的资源组。

    - **database.diskQuota.mb**（*int*）

        该 Database 属性用于指定分配给 Database 的磁盘配额，单位为兆字节（**MB**）。

    - **database.max.collections**（*int*）

        该 Database 属性用于指定 Database 中允许的最大 Collection 数量。

    - **database.force.deny.writing**（*bool*）

        该 Database 属性用于指定是否拒绝 Database 中的所有写入操作。

    - **database.force.deny.reading**（*bool*）

        该 Database 属性用于指定是否拒绝 Database 中的所有读取操作。

- **timeout**（*float* | *None*）

    此操作的超时持续时间。将其设置为 *None* 表示当收到响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

*None*

**异常：**

- `MilvusException`

    如果此操作期间发生任何错误，则会引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN") # db = "default" 

client.create_database(
    db_name="my_db"
)
```

