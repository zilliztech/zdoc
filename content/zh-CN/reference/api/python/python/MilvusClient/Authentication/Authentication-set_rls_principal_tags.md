---
title: "set_rls_principal_tags() | Python"
slug: /python/python/Authentication-set_rls_principal_tags
sidebar_label: "set_rls_principal_tags()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "以增量方式 upsert 指定 Collection 上的非空行级安全（RLS）主体标签映射。 | Python"
type: origin
token: shared-Authentication-set_rls_principal_tags
displayed_sidebar: pythonSidebar

---

# set_rls_principal_tags()

以增量方式 upsert 指定 Collection 上的非空行级安全（RLS）主体标签映射。

## 请求语法\{#request-syntax}

```python
set_rls_principal_tags(
    collection_name: str,
    principal_name: str,
    tags: Mapping[str, Any],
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
标签所适用的应用程序主体名称。

- **tags** （*Mapping[str, Any]*）
**[必需]**
非空的主体标签映射。值可以是字符串、有限数值，或由字符串或数值组成的一维数组。Milvus 会检查同质性和数值精度。此调用中省略的键将保留其先前的值。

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

设置标签后不返回任何值。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**
当服务器拒绝请求或 RPC 失败时引发。请检查服务器错误消息，以获取确切的失败详情。

## 示例\{#example}

演示如何设置主体标签。

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

client.set_rls_principal_tags(
    collection_name="my_collection",
    principal_name="u_1",
    tags={"user_id": "u_1"},
)
```
