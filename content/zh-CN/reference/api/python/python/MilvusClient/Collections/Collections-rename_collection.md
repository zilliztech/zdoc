---
title: "rename_collection() | Python"
slug: /python/python/Collections-rename_collection
sidebar_label: "rename_collection()"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此操作会重命名现有 Collection。 | Python"
type: docx
token: WR4qdjFUXog2JHxuJpMcWcVlnEf
sidebar_position: 18
keywords: 
  - 向量 Database 示例
  - RAG 向量 Database
  - 什么是向量 Database
  - 什么是向量 Database
  - zilliz
  - zilliz cloud
  - 云
  - rename_collection()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# rename_collection()

此操作会重命名现有 Collection。

## 请求语法\{#request-syntax}

```python
rename_collection(
    old_name: str,
    new_name: str,
    target_db: Optional[str] = "",
    timeout: Optional[float] = None,
    **kwargs,
) -> None
```

**参数：**

- **old_name** （*str*） -

    **[必需]**

    现有 Collection 的名称。

    将其设置为不存在的 Collection 会引发 **[MilvusException](./Exceptions-MilvusException)**。

- **new_name** （*str*） -

    **[必需]**

    此操作后目标 Collection 的名称。

    将其设置为 **old_name** 的值会引发 **[MilvusException](./Exceptions-MilvusException)**。

- **target_db** （*Optional[str]*） -

    Collection 将移动到的目标 Database 的名称。该值默认为空字符串，表示 Collection 仍保留在当前 Database 中。

- **timeout** （*float* | *None*） -

    此操作的超时持续时间。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

无

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection
client.create_collection(
    collection_name="test_collection",
    dimension=5
)

# Create the target database if it does not exist
if "my_database" not in client.list_databases():
    client.create_database(db_name="my_database")

# Rename the collection
client.rename_collection(
    old_name="test_collection",
    new_name="test_collection_renamed"
)

# Move collection to another database
client.rename_collection(
    old_name="test_collection_renamed",
    new_name="test_collection",
    target_db="my_database"
)
```
