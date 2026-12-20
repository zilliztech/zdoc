---
title: "list_rls_principals() | Python"
slug: /python/python/Authentication-list_rls_principals
sidebar_label: "list_rls_principals()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "列出在指定 Collection 中存储了行级安全（RLS）标签的应用程序主体名称。 | Python"
type: origin
token: shared-Authentication-list_rls_principals
displayed_sidebar: pythonSidebar

---

# list_rls_principals()

列出在指定 Collection 中存储了行级安全（RLS）标签的应用程序主体名称。

## 请求语法\{#request-syntax}

```python
list_rls_principals(
    collection_name: str,
    db_name: Optional[str] = None,
    timeout: Optional[float] = None,
    **kwargs,
) -> List[str]
```

**参数：**

- **collection_name** （*str*）
**[必需]**
用于存储标签的 Collection 名称。

- **db_name** （*str* | *None*）
该值默认为 `None`。
承载目标 Collection 的 Database 的名称。如果省略，则使用客户端当前的 Database。

- **timeout** （*Optional[float]*）
该值默认为 `None`。
等待 RPC 完成的最长时间，单位为秒。

- **kwargs** （*Any*）
额外的请求上下文选项。

**返回类型：**

*list*

**返回：**

在指定 Collection 中存储了标签的应用程序主体名称列表。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**
当服务器拒绝请求或 RPC 失败时引发。请检查服务器错误消息，以获取确切的失败详情。

## 示例\{#example}

演示如何列出主体。

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

res = client.list_rls_principals(
    collection_name="my_collection",
)
print(res)
```
