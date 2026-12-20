---
title: "create_privilege_group() | Python"
slug: /python/python/Authentication-create_privilege_group
sidebar_label: "create_privilege_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会创建权限组。 | Python"
type: origin
token: shared-Authentication-create_privilege_group
displayed_sidebar: pythonSidebar

---

# create_privilege_group()

此操作会创建权限组。

## 请求语法\{#request-syntax}

```python
create_privilege_group(
    self,
    group_name: str,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**参数：**

- **group_name** （*str*）

    目标权限组的名称。

- **timeout** （*Optional[float]*）

    此操作的超时持续时间。

    将其设置为 None 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

*None*

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当此操作期间发生任何错误时，将引发此异常，尤其是当指定的别名不存在时。

## 示例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

client.create_privilege_group(
    group_name="my_privilege_group"
)
```

