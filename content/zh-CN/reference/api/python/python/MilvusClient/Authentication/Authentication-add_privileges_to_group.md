---
title: "add_privileges_to_group() | Python"
slug: /python/python/Authentication-add_privileges_to_group
sidebar_label: "add_privileges_to_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会向指定的权限组添加权限。 | Python"
type: origin
token: shared-Authentication-add_privileges_to_group
displayed_sidebar: pythonSidebar

---

# add_privileges_to_group()

此操作会向指定的权限组添加权限。

## 请求语法\{#request-syntax}

```python
add_privileges_to_group(
    self,
    group_name: str,
    privileges: List[str],
    timeout: Optional[float] = None,
    **kwargs,
)
```




**参数：**

- **group_name** （*str*）

    目标权限组的名称。

- **privileges** （*List[str]*）

    要以列表形式添加的权限。

- **timeout** （*Optional[float]*）

    此操作的超时持续时间。

    将其设置为 None 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

*None*

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    在此操作期间发生任何错误时，尤其是在指定的别名不存在时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a privilege group
client.create_privilege_group(
    group_name="my_privilege_group"
)

client.add_privileges_to_group(
    group_name="my_privilege_group",
    privileges=["CreateDatabase", "DropDatabase"]
)
```

