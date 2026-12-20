---
title: "describe_database() | Python"
slug: /python/python/Database-describe_database
sidebar_label: "describe_database()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会列出指定 Database 的详细信息。 | Python"
type: docx
token: LEaYdk179oZn0vxqa0lcn4mnnrg
sidebar_position: 3
keywords: 
  - 什么是语义搜索
  - 嵌入模型
  - 图像相似度搜索
  - 上下文窗口
  - zilliz
  - zilliz cloud
  - 云
  - describe_database()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# describe_database()

此操作会列出指定 Database 的详细信息。

## 请求语法\{#request-syntax}

```python
describe_database(
    db_name: str, 
    timeout: Optional[float] = None,
    **kwargs,
) -> Dict
```

**参数：**

- **db_name** （*string*）

    **[必需]**

    要描述的 Database 的名称。

- **timeout** （*float* | *None*）

    此操作的超时时长。将其设置为 *None* 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*Dict*

**返回：**

包含指定 Database 详细信息的字典。

**异常：**

- `MilvusException`

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN") # db = "default" 

# Create the database
client.create_database("my_db")

client.describe_database(
    db_name="my_db"
)

# {
#   "name": "my_db",
#   "a": "b",
#.  "c": "d",
# }
```
