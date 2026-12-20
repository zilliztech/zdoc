---
title: "list_databases() | Python"
slug: /python/python/Database-list_databases
sidebar_label: "list_databases()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会列出所有现有 Database。 | Python"
type: docx
token: FZuddXocNopEufxRFGdcbvkRnnb
sidebar_position: 6
keywords: 
  - DiskANN
  - 稀疏向量
  - 向量维度
  - ANN 搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - list_databases()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_databases()

此操作会列出所有现有 Database。

## 请求语法\{#request-syntax}

```python
list_databases(
    timeout: Optional[float] = None,
    **kwargs,
) -> List[str]
```

**参数：**

- **timeout** （*float* | *None*）

    此操作的超时时长。将其设置为 *None* 表示当收到响应或发生错误时，此操作即超时。

**返回类型：**

*list*

**返回：**

Database 名称列表。

**异常：**

- `MilvusException`

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN") # db = "default" 

db_list = client.list_databases()
print(db_list)
# ["my_database", "default"]
```
