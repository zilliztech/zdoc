---
title: "list_users() | Python"
slug: /python/python/Authentication-list_users
sidebar_label: "list_users()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会列出所有现有用户的名称。 | Python"
type: docx
token: EZ2YdBHoDoRTlxx91tscffm1nSb
sidebar_position: 15
keywords: 
  - Milvus 向量 Database
  - Zilliz Cloud
  - 什么是 Milvus
  - Milvus Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - list_users()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_users()

此操作会列出所有现有用户的名称。

## 请求语法\{#request-syntax}

```python
list_users(
    timeout: Optional[float] = None
) -> List
```

**参数：**

- **timeout** （*float* | *None*）  

    此操作的超时时长。

    将其设置为 **None** 表示当收到任意响应或发生任何错误时，此操作即超时。

**返回类型：**

*list*

**返回：**

用户名列表。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当此操作过程中发生任何错误时，将引发此异常。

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

# 2. Create a user
client.create_user(user_name="user_1", password="P@ssw0rd")

# 3. List all users
client.list_users()

# ['root', 'user_1']
```

## 相关方法\{#related-methods}

- [create_user()](./Authentication-create_user)

- [describe_user()](./Authentication-describe_user)

- [drop_user()](./Authentication-drop_user)

- [update_password()](./Authentication-update_password)
