---
title: "delete_rls_principal_tags() | Python"
slug: /python/python/Authentication-delete_rls_principal_tags
sidebar_label: "delete_rls_principal_tags()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "選択した行レベルセキュリティ（RLS）プリンシパルのタグキーを削除します。タグキーを指定しない場合は、すべてのタグを削除します。 | Python"
type: origin
token: shared-Authentication-delete_rls_principal_tags
displayed_sidebar: pythonSidebar

---

# delete_rls_principal_tags()

選択した行レベルセキュリティ（RLS）プリンシパルのタグキーを削除します。タグキーを指定しない場合は、すべてのタグを削除します。

## リクエスト構文\{#request-syntax}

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

**パラメーター：**

- **collection_name** (*str*)
**[必須]**
タグが保存されているコレクションの名前です。

- **principal_name** (*str*)
**[必須]**
タグを削除するアプリケーションプリンシパルの名前です。

- **tag_keys** (*list[str]* | *None*)
デフォルト：`None`
削除するタグキーです。`None` または空の場合、プリンシパルのすべてのタグが削除されます。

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

タグが削除された後、値は返されません。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細については、サーバーのエラーメッセージを確認してください。

## 例\{#example}

プリンシパルタグの削除方法を示します。

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

client.delete_rls_principal_tags(
    collection_name="my_collection",
    principal_name="u_1",
    tag_keys=["user_id"],
)
```
