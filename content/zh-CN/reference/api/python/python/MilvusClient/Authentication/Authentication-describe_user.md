---
title: "describe_user() | Python"
slug: /python/python/Authentication-describe_user
sidebar_label: "describe_user()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会描述特定用户。 | Python"
type: docx
token: M1KhdfoEDokSUIxwB8fcKBeMn2b
sidebar_position: 6
keywords: 
  - 什么是 Milvus
  - Milvus Database
  - Milvus Lite
  - Milvus 基准测试
  - Zilliz
  - Zilliz Cloud
  - 云
  - describe_user()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# describe_user()

此操作会描述特定用户。

## 请求语法\{#request-syntax}

```python
describe_user(
    user_name: str,
    timeout: Optional[float] = None
) -> Dict
```

**参数：**

- **user_name** （*str*）

    **[必需]**

    要描述的用户的名称。

- **timeout** （*float* | *None*）  

    此操作的超时时长。 

    将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*dict*

**返回：**

包含指定用户详细信息的字典。

```python
# {
#       'user_name': str, 
#       'roles': tuple
# }
```

- **user_name** （*str*）

    指定用户的名称。

- **roles** （*tuple*）

    授予指定用户的角色。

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

# 3. Create a user
client.create_user(user_name="user_1", password="P@ssw0rd")

# 4. Grant the role to the user
client.grant_role(user_name="user_1", role_name="read_only")

# 5. Describe the user
client.describe_user(user_name="user_1")

# {'user_name': 'user_1', 'roles': ('read_only',)}
```

## 相关方法\{#related-methods}

- [create_user()](./Authentication-create_user)

- [drop_user()](./Authentication-drop_user)

- [list_users()](./Authentication-list_users)

- [update_password()](./Authentication-update_password)

