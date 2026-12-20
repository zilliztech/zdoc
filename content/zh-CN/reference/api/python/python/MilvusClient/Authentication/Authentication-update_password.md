---
title: "update_password() | Python"
slug: /python/python/Authentication-update_password
sidebar_label: "update_password()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会更新特定用户的密码。 | Python"
type: docx
token: ZbGcdPeOZoyFpPxfKwnclTv5ncf
sidebar_position: 20
keywords: 
  - Agentic RAG
  - RAG LLM 架构
  - 私有 LLM
  - 最近邻搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - update_password()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# update_password()

此操作会更新特定用户的密码。

## 请求语法\{#request-syntax}

```python
update_password(
    user_name: str,
    old_password: str,
    new_password: str,
    reset_connection: Optional[bool] = False,
    timeout: Optional[float] = None,
    description: Optional[str] = None,
    **kwargs,
)
```

**参数：**

- **user_name** （*str*）

    **[必需]**

    现有用户的名称。

- **old_password** （*str*）

    **[必需]**

    用户的原始密码。

- **new_password** （*str*）

    **[必需]**

    用户的新密码。

- **reset_connection** （*bool*）

    是否使用新凭据重置连接。

- **description** （*Optional[str]*）

    用户的新描述。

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

# 3. Change the password
client.update_password(
    user_name="user_1",
    old_password="P@ssw0rd",
    new_password="NewP@ssw0rd"
)
```

## 相关方法\{#related-methods}

- [create_user()](./Authentication-create_user)

- [describe_user()](./Authentication-describe_user)

- [drop_user()](./Authentication-drop_user)

- [list_users()](./Authentication-list_users)

