---
title: "update_row_policy() | Python"
slug: /python/python/Authentication-update_row_policy
sidebar_label: "update_row_policy()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "替换指定名称的行级安全（RLS）策略定义，并保留其服务端身份。该策略必须已经存在。 | Python"
type: origin
token: shared-Authentication-update_row_policy
displayed_sidebar: pythonSidebar

---

# update_row_policy()

替换指定名称的行级安全（RLS）策略定义，并保留其服务端身份。该策略必须已经存在。

## 请求语法\{#request-syntax}

```python
update_row_policy(
    collection_name: str,
    policy_name: str,
    policy_type: Union[str, int],
    actions: Union[str, int, List[Union[str, int]]],
    using_expr: str = "",
    check_expr: str = "",
    description: str = "",
    db_name: Optional[str] = None,
    timeout: Optional[float] = None,
    **kwargs,
) -> None
```

**参数：**

- **collection_name** （*str*）
**[必需]**
该策略适用的 Collection 名称。

- **policy_name** （*str*）
**[必需]**
要更新的策略名称。

- **policy_type** （*str* | *int*）
**[必需]**
策略的类型。接受 `permissive` 或 `restrictive`。

- **actions** （*str* | *int* | *list[str* | *int]*）
**[必需]**
该策略涵盖的操作。可选值为 `query`、`query_iterator`、`search`、`search_iterator`、`hybrid_search`、`delete`、`insert` 和 `upsert`。注意，`get` 使用 `query` 操作。

- **using_expr** （*str*）
该值默认为 `""`。
用于筛选主体可见行的表达式。

- **check_expr** （*str*）
该值默认为 `""`。
用于验证主体写入行的表达式。

- **description** （*str*）
该值默认为 `""`。
策略的可选描述。

- **db_name** （*str* | *None*）
该值默认为 `None`。
承载目标 Collection 的 Database 名称。如果省略，则使用客户端的当前 Database。

- **timeout** （*Optional[float]*）
该值默认为 `None`。
等待 RPC 完成的最长时间（以秒为单位）。

- **kwargs** （*Any*）
附加请求上下文选项。

**返回类型：**

*None*

**返回：**

策略成功更新后不返回任何值。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**
当服务器拒绝请求或 RPC 失败时抛出。请检查服务器错误消息以获取确切的失败详情。

## 示例\{#example}

演示如何更新行策略。

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

client.update_row_policy(
    collection_name="my_collection",
    policy_name="p_1",
    policy_type="permissive",
    actions=["query", "search"],
    using_expr="user_id == 'u_2'",
    description="Allow u_2 to read their own rows",
)
```
