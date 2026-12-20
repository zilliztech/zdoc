---
title: "create_user() | Python"
slug: /python/python/Authentication-create_user
sidebar_label: "create_user()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会创建一个用户。 | Python"
type: docx
token: EglSdm1jkozDSlxq6SEc4CRonVe
sidebar_position: 4
keywords: 
  - 句子转换器
  - 推荐系统
  - 信息检索
  - 降维
  - Zilliz
  - Zilliz Cloud
  - 云
  - create_user()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# create_user()

此操作会创建一个用户。

## 请求语法\{#request-syntax}

```python
create_user(
    user_name: str,
    password: str,
    timeout: Optional[float] = None,
    description: Optional[str] = None,
    **kwargs
)
```

**参数：**

- **user_name** （*str*）

    **[必需]**

    要创建的用户的名称。

- **password** （*str*）

    **[必需]**

    要创建的用户的密码。

- **description** （*Optional[str]*）

    要创建的用户的描述。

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
```

