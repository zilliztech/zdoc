---
title: "alter_role() | Python"
slug: /python/python/Authentication-alter_role
sidebar_label: "alter_role()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会更改现有角色的描述。 | Python"
type: docx
token: Nz26dTDqnoSqmhxRRK5cUNVunQd
sidebar_position: 21
keywords: 
  - 深度学习
  - 知识库
  - 自然语言处理
  - AI 聊天机器人
  - zilliz
  - zilliz cloud
  - 云
  - alter_role()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# alter_role()

此操作会更新现有角色的描述。

## 请求语法\{#request-syntax}

```python
client.alter_role(
    role_name: str,
    description: str,
    timeout: Optional[float] = None
) -> None
```

**参数：**

- **role_name** （*str*） -

    **[必需]**

    要更改的角色名称。

- **description** （*str*） -

    **[必需]**

    角色的新描述。

- **timeout** （*float* | *None*） -

    此操作的超时时间。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

None。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当此操作过程中发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a role
client.create_role(role_name="analytics_reader")

client.alter_role(
    role_name="analytics_reader",
    description="Read-only access for the analytics team",
)
```

## 相关方法\{#related-methods}

- [create_role()](./Authentication-create_role)

- [describe_role()](./Authentication-describe_role)

- [drop_role()](./Authentication-drop_role)

- [list_roles()](./Authentication-list_roles)
