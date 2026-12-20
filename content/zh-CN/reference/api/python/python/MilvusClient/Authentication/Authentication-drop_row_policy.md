---
title: "drop_row_policy() | Python"
slug: /python/python/Authentication-drop_row_policy
sidebar_label: "drop_row_policy()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "按名称删除行级安全（RLS）策略。删除不存在的策略会成功，且不会引发错误。 | Python"
type: origin
token: shared-Authentication-drop_row_policy
displayed_sidebar: pythonSidebar

---

# drop_row_policy()

按名称删除行级安全（RLS）策略。删除不存在的策略会成功，且不会引发错误。

## 请求语法\{#request-syntax}

```python
drop_row_policy(
    collection_name: str,
    policy_name: str,
    db_name: Optional[str] = None,
    timeout: Optional[float] = None,
    **kwargs,
) -> None
```

**参数：**

- **collection_name** （*str*）
**[必需]**
该策略适用的 Collection 的名称。

- **policy_name** （*str*）
**[必需]**
要删除的策略的名称。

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

策略删除后不返回任何值。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**
当服务器拒绝请求或 RPC 失败时引发。请检查服务器错误消息，以获取确切的失败详情。

## 示例\{#example}

演示如何删除行策略。

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

client.drop_row_policy(
    collection_name="my_collection",
    policy_name="p_1",
)
```
