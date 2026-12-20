---
title: "get_rls_principal_tags() | Python"
slug: /python/python/Authentication-get_rls_principal_tags
sidebar_label: "get_rls_principal_tags()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "返回指定 Collection 上存储的已解码行级安全（RLS）主体标签，并保留整数、浮点数和数组值。 | Python"
type: origin
token: shared-Authentication-get_rls_principal_tags
displayed_sidebar: pythonSidebar

---

# get_rls_principal_tags()

返回指定 Collection 上存储的已解码行级安全（RLS）主体标签，并保留整数、浮点数和数组值。

## 请求语法\{#request-syntax}

```python
get_rls_principal_tags(
    collection_name: str,
    principal_name: str,
    db_name: Optional[str] = None,
    timeout: Optional[float] = None,
    **kwargs,
) -> Dict[str, Any]
```

**参数：**

- **collection_name** （*str*）
**[必需]**
用于存储标签的 Collection 名称。

- **principal_name** （*str*）
**[必需]**
要返回其标签的应用程序主体名称。

- **db_name** （*str* | *None*）
该值默认为 `None`。
承载目标 Collection 的 Database 的名称。如果省略，则使用客户端当前的 Database。

- **timeout** （*Optional[float]*）
该值默认为 `None`。
等待 RPC 完成的最长时间，单位为秒。

- **kwargs** （*Any*）
额外的请求上下文选项。

**返回类型：**

*dict*

**返回：**

包含主体标签的字典，其中保留了整数、浮点数和数组值。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**
当服务器拒绝请求或 RPC 失败时引发。请检查服务器错误消息，以获取确切的失败详情。

## 示例\{#example}

演示如何检索主体标签。

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

res = client.get_rls_principal_tags(
    collection_name="my_collection",
    principal_name="u_1",
)
print(res)
```
