---
title: "create_row_policy() | Python"
slug: /python/python/Authentication-create_row_policy
sidebar_label: "create_row_policy()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "指定したコレクションの行レベルセキュリティ（RLS）ポリシーを作成します。既存の名前でポリシーを作成すると、エラーが発生します。 | Python"
type: origin
token: shared-Authentication-create_row_policy
displayed_sidebar: pythonSidebar

---

# create_row_policy()

指定したコレクションの行レベルセキュリティ（RLS）ポリシーを作成します。既存の名前でポリシーを作成すると、エラーが発生します。

## リクエスト構文\{#request-syntax}

```python
create_row_policy(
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

**パラメーター：**

- **collection_name** (*str*)
**[必須]**
ポリシーを適用するコレクションの名前です。

- **policy_name** (*str*)
**[必須]**
作成するポリシーの名前です。

- **policy_type** (*str* | *int*)
**[必須]**
ポリシーのタイプです。`permissive` または `restrictive` のいずれかを受け付けます。

- **actions** (*str* | *int* | *list[str* | *int]*)
**[必須]**
ポリシーが対象とするアクションです。指定可能な値は、`query`、`query_iterator`、`search`、`search_iterator`、`hybrid_search`、`delete`、`insert`、`upsert` です。`get` は `query` アクションを使用します。

- **using_expr** (*str*)
デフォルト：`""`
プリンシパルに表示される行をフィルタリングするために使用する式です。

- **check_expr** (*str*)
デフォルト：`""`
プリンシパルが書き込む行を検証するために使用する式です。

- **description** (*str*)
デフォルト：`""`
ポリシーの省略可能な説明です。

- **db_name** (*str* | *None*)
デフォルト：`None`
対象コレクションをホストするデータベースの名前です。省略すると、クライアントの現在のデータベースが使用されます。

- **timeout** (*Optional[float]*)
デフォルト：`None`
RPC の完了を待機する最大時間（秒）です。

- **kwargs** (*Any*)
追加のリクエストコンテキストオプションです。

**戻り値の型：**

*None*

**戻り値：**

ポリシーが正常に作成された後、値は返されません。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細については、サーバーのエラーメッセージを確認してください。

## 例\{#example}

行ポリシーの作成方法を示します。

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

client.create_row_policy(
    collection_name="my_collection",
    policy_name="p_1",
    policy_type="permissive",
    actions=["query", "search"],
    using_expr="user_id == 'u_1'",
    description="Allow u_1 to read their own rows",
)
```
