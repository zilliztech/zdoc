---
title: "grant_privilege() | Python"
slug: /python/python/Authentication-grant_privilege
sidebar_label: "grant_privilege()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会向角色分配权限。 | Python"
type: origin
token: shared-Authentication-grant_privilege
displayed_sidebar: pythonSidebar

---

# grant_privilege()

此操作会向角色分配权限。

## 请求语法\{#request-syntax}

```python
grant_privilege(
    role_name: str,
    object_type: str,
    privilege: str,
    object_name: str,
    db_name: Optional[str] = "",
    timeout: Optional[float] = None
) -> None
```

**参数：**

- **role_name**（*str*）

    **[必填]**

    要向其分配权限的角色的名称。

- **object_type**（*str*）

    **[必填]**

    要为其分配权限的对象的类型。

    可选值：

    - **Global**：系统级对象，允许用户执行会影响所有 Collection、用户或系统级设置的操作。当 **object_type** 设置为 **Global** 时，将 **object_name** 设置为通配符（**&ast;**），表示指定类型的所有对象。

    - **Collection**：特定于 Collection 的对象，允许用户在特定 Collection 内执行创建索引、加载数据、插入或删除数据以及查询数据等操作。

    - **User**：与用户管理相关的对象，允许用户管理 Database 用户的凭据和角色，例如更新用户凭据或查看用户详细信息。

- **privilege**（*str*）

    **[必填]**

    要分配的权限的名称。

    有关详细信息，请参见 [用户和角色](https://milvus.io/docs/users_and_roles.md) 页面表格中的 **权限名称** 列。

- **object_name**（*str*）

    **[必填]**

    要控制访问的对象的名称。例如，如果对象类型为 **Collection**，则对象名称为 Collection 的名称。如果对象类型为 **User**，则对象名称为 Database 用户的名称。

    当 **object_type** 设置为 **Global** 时，将 **object_name** 设置为通配符（**&ast;**），表示指定类型的所有对象。有关详细信息，请参见 [用户和角色](https://milvus.io/docs/users_and_roles.md) 页面表格中的 Relevant API 列。

- **db_name**（*str*）

    Database 的名称。

    此参数为可选参数。设置此参数会将权限分配限制在指定的 Database 内。

- **timeout**（*float* | *None*）  

    此操作的超时持续时间。

    将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回值：**

None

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

read_only_privileges = [
  # DescribeCollection permission on all collections
  {"object_type": "Global", "object_name": "*", "privilege": "DescribeCollection"},
  # ShowCollections permission on all collections
  {"object_type": "Global", "object_name": "*", "privilege": "ShowCollections"},
  # Search permission on the specified \`quick_setup\` collection
  {"object_type": "Collection", "object_name": "quick_setup", "privilege": "Search"},
  # Query permission on all collections
  {"object_type": "Collection", "object_name": "*", "privilege": "Query"}
]  

# 2. Create a role
client.create_role(role_name="read_only")

# 3. Grant privileges
for item in read_only_privileges:
    client.grant_privilege(
        role_name="read_only",
        object_type=item["object_type"],
        privilege=item["privilege"],
        object_name=item["object_name"]
    )
```
