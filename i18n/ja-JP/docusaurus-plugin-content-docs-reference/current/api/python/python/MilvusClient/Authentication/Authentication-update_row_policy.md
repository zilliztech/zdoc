---
title: "update_row_policy() | Python"
slug: /python/python/Authentication-update_row_policy
sidebar_label: "update_row_policy()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "名前付き行レベルセキュリティ（RLS）ポリシー定義を置き換え、サーバー側の ID を保持します。ポリシーはすでに存在している必要があります。 | Python"
type: origin
token: shared-Authentication-update_row_policy
displayed_sidebar: pythonSidebar

---

# update_row_policy()

名前付き行レベルセキュリティ（RLS）ポリシー定義を置き換え、サーバー側の ID を保持します。ポリシーはすでに存在している必要があります。

## リクエスト構文\{#request-syntax}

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

**パラメーター：**

- **collection_name** (*str*)
**[必須]**
ポリシーが適用されるコレクションの名前です。

- **policy_name** (*str*)
**[必須]**
更新するポリシーの名前です。

- **policy_type** (*str* | *int*)
**[必須]**
ポリシーの種類です。`permissive` または `restrictive` のいずれかを受け入れます。

- **actions** (*str* | *int* | *list[str* | *int]*)
**[必須]**
ポリシーが対象とするアクションです。指定可能な値は `query`、`query_iterator`、`search`、`search_iterator`、`hybrid_search`、`delete`、`insert`、`upsert` です。`get` は `query` アクションを使用することに注意してください。

- **using_expr** (*str*)
デフォルト：`""`
プリンシパルから参照可能な行をフィルタリングするために使用する式です。

- **check_expr** (*str*)
デフォルト：`""`
プリンシパルが書き込んだ行を検証するために使用する式です。

- **description** (*str*)
デフォルト：`""`
ポリシーのオプションの説明です。

- **db_name** (*str* | *None*)
デフォルト：`None`
対象のコレクションをホストするデータベースの名前です。省略した場合、クライアントの現在のデータベースが使用されます。

- **timeout** (*Optional[float]*)
デフォルト：`None`
RPC が完了するまでの最大待機時間（秒）です。

- **kwargs** (*Any*)
追加のリクエストコンテキストオプションです。

**戻り値の型：**

*None*

**戻り値：**

ポリシーが正常に更新された後は、値を返しません。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細については、サーバーのエラーメッセージを確認してください。

## 例\{#example}

行ポリシーの更新例を示します。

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
