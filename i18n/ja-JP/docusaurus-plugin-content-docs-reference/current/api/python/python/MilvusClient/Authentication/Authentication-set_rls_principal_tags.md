---
title: "set_rls_principal_tags() | Python"
slug: /python/python/Authentication-set_rls_principal_tags
sidebar_label: "set_rls_principal_tags()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "指定されたコレクションに対して、行レベルのセキュリティ（RLS）プリンシパルタグの空でないマッピングを増分アップサートします。 | Python"
type: origin
token: shared-Authentication-set_rls_principal_tags
displayed_sidebar: pythonSidebar

---

# set_rls_principal_tags()

指定されたコレクションに対して、行レベルのセキュリティ（RLS）プリンシパルタグの空でないマッピングを増分アップサートします。

## リクエスト構文\{#request-syntax}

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

**パラメーター：**

- **collection_name** (*str*)
**[必須]**
タグが保存されるコレクションの名前です。

- **principal_name** (*str*)
**[必須]**
タグが適用されるアプリケーションプリンシパルの名前です。

- **tags** (*Mapping[str, Any]*)
**[必須]**
プリンシパルタグの空でないマッピングです。値には、文字列、有限数値、または文字列もしくは数値の 1 次元配列を指定できます。Milvus は均一性と数値精度をチェックします。この呼び出しで省略されたキーは、以前の値を保持します。

- **db_name** (*str* | *None*)
デフォルト：`None`
対象コレクションをホストするデータベースの名前です。省略すると、クライアントの現在のデータベースが使用されます。

- **timeout** (*Optional[float]*)
デフォルト：`None`
RPC が完了するまで待機する最大時間（秒単位）です。

- **kwargs** (*Any*)
追加のリクエストコンテキストオプションです。

**戻り値の型：**

*None*

**戻り値：**

タグが設定された後、値は返されません。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細を確認するには、サーバーのエラーメッセージを確認してください。

## 例\{#example}

プリンシパルタグの設定方法を示します。

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

client.set_rls_principal_tags(
    collection_name="my_collection",
    principal_name="u_1",
    tags={"user_id": "u_1"},
)
```
