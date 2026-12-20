---
title: "get_rls_principal_tags() | Python"
slug: /python/python/Authentication-get_rls_principal_tags
sidebar_label: "get_rls_principal_tags()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "指定したコレクションに保存されている、デコード済みの行レベルセキュリティ（RLS）プリンシパルタグを返します。整数、浮動小数点数、および配列の値はそのまま保持されます。 | Python"
type: origin
token: shared-Authentication-get_rls_principal_tags
displayed_sidebar: pythonSidebar

---

# get_rls_principal_tags()

指定したコレクションに保存されている、デコード済みの行レベルセキュリティ（RLS）プリンシパルタグを返します。整数、浮動小数点数、および配列の値はそのまま保持されます。

## リクエスト構文\{#request-syntax}

```python
get_rls_principal_tags(
    collection_name: str,
    principal_name: str,
    db_name: Optional[str] = None,
    timeout: Optional[float] = None,
    **kwargs,
) -> Dict[str, Any]
```

**パラメーター：**

- **collection_name** (*str*)
**[必須]**
タグが保存されているコレクションの名前です。

- **principal_name** (*str*)
**[必須]**
タグを返すアプリケーションプリンシパルの名前です。

- **db_name** (*str* | *None*)
デフォルト：`None`
対象コレクションをホストするデータベースの名前です。省略すると、クライアントの現在のデータベースが使用されます。

- **timeout** (*Optional[float]*)
デフォルト：`None`
RPC の完了を待機する最大時間（秒）です。

- **kwargs** (*Any*)
追加のリクエストコンテキストオプションです。

**戻り値の型：**

*dict*

**戻り値：**

プリンシパルタグを含み、整数、浮動小数点数、および配列の値がそのまま保持された辞書です。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細については、サーバーのエラーメッセージを確認してください。

## 例\{#example}

プリンシパルタグの取得方法を示します。

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

res = client.get_rls_principal_tags(
    collection_name="my_collection",
    principal_name="u_1",
)
print(res)
```
