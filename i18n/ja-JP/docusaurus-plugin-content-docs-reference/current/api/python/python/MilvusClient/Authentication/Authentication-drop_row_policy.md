---
title: "drop_row_policy() | Python"
slug: /python/python/Authentication-drop_row_policy
sidebar_label: "drop_row_policy()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "名前を指定して行レベルセキュリティ（RLS）ポリシーを削除します。存在しないポリシーを削除した場合でも、エラーを発生させずに成功します。 | Python"
type: origin
token: shared-Authentication-drop_row_policy
displayed_sidebar: pythonSidebar

---

# drop_row_policy()

名前を指定して行レベルセキュリティ（RLS）ポリシーを削除します。存在しないポリシーを削除した場合でも、エラーを発生させずに成功します。

## リクエスト構文\{#request-syntax}

```python
drop_row_policy(
    collection_name: str,
    policy_name: str,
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
削除するポリシーの名前です。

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

ポリシーが削除された後、値は返されません。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細については、サーバーのエラーメッセージを確認してください。

## 例\{#example}

行ポリシーの削除方法を示します。

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

client.drop_row_policy(
    collection_name="my_collection",
    policy_name="p_1",
)
```
