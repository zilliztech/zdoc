---
title: "describe_role() | Python"
slug: /python/python/Authentication-describe_role
sidebar_label: "describe_role()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作描述特定角色。 | Python"
type: docx
token: KoC3dcgn8oiJkNx8uZNcHvE4nxe
sidebar_position: 5
keywords: 
  - 稠密向量
  - 分层可导航小世界
  - 稠密嵌入
  - Faiss 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - describe_role()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# describe_role()

此操作描述特定角色。

## 请求语法\{#request-syntax}

```python
describe_role(
    role_name: str,
    timeout: Optional[float] = None
) -> Dict
```

**参数：**

- **role_name** （*str*）

    **[必需]**

    要描述的角色名称。

- **timeout** （*float* | *None*）  

    此操作的超时时长。 

    将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*dict*

**返回：**

一个包含角色名称、角色说明和分配给该角色的权限的字典。该字典的结构如下：

```python
{
    'role': str,
    'description': str,
    'privileges': [
        {
            'object_type': str,
            'object_name': str,
            'db_name': str,
            'role_name': str,
            'privilege': str,
            'grantor_name': str
        }
    ]
}
```

**参数：**

- **object_type** （*str*）

    授予该角色的资源对象类型。 

    可选值为 **Collection**、**Global** 和 **User**。

- **object_name** （*str*）

    授予该角色的资源对象名称。建议您使用星号（*）。

- **db_name** （*str*）

    该角色有权访问的 Database 名称。

- **role_name** （*str*）

    指定角色的名称。

- **privilege** （*str*）

    授予该角色的权限名称。有关详细信息，请参见 [用户和角色](https://milvus.io/docs/users_and_roles.md)。

- **grantor_name** （*str*）

    将上述权限授予指定角色的用户名。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时都会引发此异常。

- **BaseException**

    此操作失败时会引发此异常。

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

# 3. Grant permissions
client.grant_privilege(
    role_name="read_only",
    object_type="Global",
    privilege="DescribeCollection",
    object_name="*"
)

# 3. Describe the role
client.describe_role(role_name="read_only")

# Output
#
# {
#     "role": "read_only",
#     "privileges": [
#         {
#             "object_type": "Global",
#             "object_name": "*",
#             "db_name": "default",
#             "role_name": "read_only",
#             "privilege": "DescribeCollection",
#             "grantor_name": "root"
#         }
#     ]
# }
```

