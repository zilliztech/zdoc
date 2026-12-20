---
title: "list_rls_principals() | Python"
slug: /python/python/Authentication-list_rls_principals
sidebar_label: "list_rls_principals()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "指定したコレクションに保存されている行レベルセキュリティ（RLS）タグを持つアプリケーションプリンシパル名を一覧表示します。 | Python"
type: origin
token: shared-Authentication-list_rls_principals
displayed_sidebar: pythonSidebar

---

# list_rls_principals()

指定したコレクションに保存されている行レベルセキュリティ（RLS）タグを持つアプリケーションプリンシパル名を一覧表示します。

## リクエスト構文\{#request-syntax}

```python
list_rls_principals(
    collection_name: str,
    db_name: Optional[str] = None,
    timeout: Optional[float] = None,
    **kwargs,
) -> List[str]
```

**パラメーター：**

- **collection_name** (*str*)
**[必須]**
タグが保存されているコレクションの名前です。

- **db_name** (*str* | *None*)
デフォルト：`None`
対象コレクションをホストするデータベースの名前です。省略すると、クライアントの現在のデータベースが使用されます。

- **timeout** (*Optional[float]*)
デフォルト：`None`
RPC の完了を待機する最大時間（秒）です。

- **kwargs** (*Any*)
追加のリクエストコンテキストオプションです。

**戻り値の型：**

*list*

**戻り値：**

指定したコレクションにタグを保存しているアプリケーションプリンシパル名のリストです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細については、サーバーのエラーメッセージを確認してください。

## 例\{#example}

プリンシパルの一覧表示方法を示します。

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

res = client.list_rls_principals(
    collection_name="my_collection",
)
print(res)
```
