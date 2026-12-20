---
title: "delete_rls_principal_tags() | Python"
slug: /python/python/Authentication-delete_rls_principal_tags
sidebar_label: "delete_rls_principal_tags()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "删除选定的行级安全（RLS）主体标签键；如果未指定标签键，则删除所有标签。 | Python"
type: origin
token: shared-Authentication-delete_rls_principal_tags
displayed_sidebar: pythonSidebar

---

# delete_rls_principal_tags()

删除选定的行级安全（RLS）主体标签键；如果未指定标签键，则删除所有标签。

## 请求语法\{#request-syntax}

```python
delete_rls_principal_tags(
    collection_name: str,
    principal_name: str,
    tag_keys: Optional[List[str]] = None,
    db_name: Optional[str] = None,
    timeout: Optional[float] = None,
    **kwargs,
) -> None
```

**参数：**

- **collection_name** （*str*）
**[必需]**
用于存储标签的 Collection 名称。

- **principal_name** （*str*）
**[必需]**
要删除其标签的应用程序主体名称。

- **tag_keys** （*list[str]* | *None*）
该值默认为 `None`。
要删除的标签键。如果为 `None` 或为空，则删除该主体的所有标签。

- **db_name** （*str* | *None*）
该值默认为 `None`。
承载目标 Collection 的 Database 的名称。如果省略，则使用客户端当前的 Database。

- **timeout** （*Optional[float]*）
该值默认为 `None`。
等待 RPC 完成的最长时间，单位为秒。

- **kwargs** （*Any*）
额外的请求上下文选项。

**返回类型：**

*None*

**返回：**

删除标签后不返回任何值。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**
当服务器拒绝请求或 RPC 失败时引发。请检查服务器错误消息，以获取确切的失败详情。

## 示例\{#example}

演示如何删除主体标签。

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

client.delete_rls_principal_tags(
    collection_name="my_collection",
    principal_name="u_1",
    tag_keys=["user_id"],
)
```
