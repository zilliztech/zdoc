---
title: "list_row_policies() | Python"
slug: /python/python/Authentication-list_row_policies
sidebar_label: "list_row_policies()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "指定したコレクションで定義されている行レベルセキュリティ（RLS）ポリシーを一覧表示します。 | Python"
type: origin
token: shared-Authentication-list_row_policies
displayed_sidebar: pythonSidebar

---

# list_row_policies()

指定したコレクションで定義されている行レベルセキュリティ（RLS）ポリシーを一覧表示します。

## リクエスト構文\{#request-syntax}

```python
list_row_policies(
    collection_name: str,
    db_name: Optional[str] = None,
    timeout: Optional[float] = None,
    **kwargs,
) -> List[Dict]
```

**パラメーター：**

- **collection_name** (*str*)
**[必須]**
ポリシーを一覧表示する対象のコレクションの名前です。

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

ポリシー定義を含む辞書のリストです。ポリシーのタイプとアクションには、protobuf の列挙型名が使用されます。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細については、サーバーのエラーメッセージを確認してください。

## 例\{#example}

行ポリシーの一覧表示方法を示します。

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

res = client.list_row_policies(
    collection_name="my_collection",
)
print(res)
```
