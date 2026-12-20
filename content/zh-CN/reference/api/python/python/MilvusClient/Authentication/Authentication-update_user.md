---
title: "update_user() | Python"
slug: /python/python/Authentication-update_user
sidebar_label: "update_user()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会更新现有用户的描述。 | Python"
type: docx
token: ScbQdPbi5obs0ex85uucaO2Mnzd
sidebar_position: 23
keywords: 
  - 稀疏向量
  - 向量维度
  - ANN 搜索
  - 什么是向量嵌入
  - Zilliz
  - Zilliz Cloud
  - 云
  - update_user()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# update_user()

此操作会更新现有用户的描述。

## 请求语法\{#request-syntax}

```python
client.update_user(
    user_name: str,
    description: str,
    timeout: Optional[float] = None
) -> None
```

**参数：**

- **user_name** （*str*）

    **[必需]**

    现有用户的名称。

- **description** （*str*）

    **[必需]**

    用户的新描述。

- **timeout** （*float* | *None*）

    此操作的超时时长。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

None。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    在此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a user
client.create_user(
    user_name="user_1",
    password="password"
)

client.update_user(
    user_name="user_1",
    description="Data engineer with full access",
)
```

## 相关方法\{#related-methods}

- [create_user()](./Authentication-create_user)

- [describe_user()](./Authentication-describe_user)

- [drop_user()](./Authentication-drop_user)

- [list_users()](./Authentication-list_users)
