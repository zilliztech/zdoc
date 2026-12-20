---
title: "drop_user() | Python"
slug: /python/python/Authentication-drop_user
sidebar_label: "drop_user()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会删除用户。 | Python"
type: docx
token: WtyZdeFKMoSv5exaYRxcPLCSndg
sidebar_position: 9
keywords: 
  - AI 幻觉
  - AI Agent
  - 语义搜索
  - 异常检测
  - Zilliz
  - Zilliz Cloud
  - 云
  - drop_user()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# drop_user()

此操作会删除用户。

## 请求语法\{#request-syntax}

```python
drop_user(
    user_name: str,
    timeout: Optional[float] = None
)
```

**参数：**

- **user_name** （*str*）

    **[必需]**

    要删除的用户的名称。

- **timeout** （*float* | *None*）  

    此操作的超时时长。

    将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

None。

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

# 2. Create a user
client.create_user(user_name="user_1", password="P@ssw0rd")

# 3. Drop the user
client.drop_user(user_name="user_1")
```

## 相关方法\{#related-methods}

- [create_user()](./Authentication-create_user)

- [describe_user()](./Authentication-describe_user)

- [list_users()](./Authentication-list_users)

- [update_password()](./Authentication-update_password)
