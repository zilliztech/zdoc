---
title: "drop_database() | Python"
slug: /python/python/Database-drop_database
sidebar_label: "drop_database()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会删除指定的 Database。 | Python"
type: docx
token: Vjd7dE5OyoGvYaxd7OCcubBWnLd
sidebar_position: 4
keywords: 
  - 向量搜索
  - kNN 算法
  - HNSW
  - 什么是非结构化数据
  - Zilliz
  - Zilliz Cloud
  - 云
  - drop_database()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# drop_database()

此操作会删除指定的 Database。

## 请求语法\{#request-syntax}

```python
drop_database(
    db_name: str, 
    timeout: Optional[float] = None,
    **kwargs,
)
```

**参数：**

- **db_name** （*string*）

    **[必需]**

    要删除的 Database 名称。

- **timeout** （*float* | *None*）

    此操作的超时时长。将其设置为 *None* 表示当收到响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

*None*

**异常：**

- `MilvusException`

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN") # db = "default" 

# Create the database
client.create_database("my_db")

client.drop_database("my_db")
```
