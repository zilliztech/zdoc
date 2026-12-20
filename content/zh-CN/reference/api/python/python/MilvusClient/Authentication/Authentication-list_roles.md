---
title: "list_roles() | Python"
slug: /python/python/Authentication-list_roles
sidebar_label: "list_roles()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会列出所有自定义角色。 | Python"
type: docx
token: MApVdDl17oU8OixzbMPcgceKnOh
sidebar_position: 14
keywords: 
  - 自然语言处理
  - AI 聊天机器人
  - 余弦距离
  - 什么是向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - list_roles()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_roles()

此操作会列出所有自定义角色。

## 请求语法\{#request-syntax}

```python
list_roles(
    timeout: Optional[float] = None
) -> dict
```

**参数：**

- **timeout** （*float* | *None*）  

    此操作的超时持续时间。 

    将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*list*

**返回：**

角色名称列表。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当此操作期间发生任何错误时，将引发此异常。

- **BaseException**

    当此操作失败时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a role
client.create_role(role_name="read_only")

# 3. List all roles
client.list_roles()

# ['admin', 'public', 'read_only']
```

