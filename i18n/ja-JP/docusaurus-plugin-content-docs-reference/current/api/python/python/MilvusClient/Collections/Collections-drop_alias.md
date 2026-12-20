---
title: "drop_alias() | Python"
slug: /python/python/Collections-drop_alias
sidebar_label: "drop_alias()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、指定したコレクションのエイリアスを削除します。 | Python"
type: docx
token: FpWXdmIuforYz9xUCsqclyCXnLe
sidebar_position: 10
keywords: 
  - 自然言語検索
  - 類似検索
  - マルチモーダル RAG
  - LLM ハルシネーション
  - zilliz
  - zilliz cloud
  - クラウド
  - drop_alias()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# drop_alias()

この操作は、指定したコレクションのエイリアスを削除します。

## リクエスト構文\{#request-syntax}

```python
drop_alias(
    alias: str,
    timeout: float | None
) -> None
```

**パラメーター：**

- **alias** (*str*)

    **[必須]**

    コレクションのエイリアスです。 

    この操作を実行する前に、エイリアスが存在することを確認してください。存在しない場合、例外が発生します。

- **timeout** (*float* | *None*)  

    この操作のタイムアウト時間です。 

    これを **None** に設定すると、何らかのレスポンスが到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この例外は、この操作中に何らかのエラーが発生した場合、特に `alias` を存在しないエイリアスに設定した場合にスローされます。

- **BaseException**

    この例外は、この操作が失敗した場合にスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection
client.create_collection(collection_name="test_collection", dimension=5)

# 3. Create an alias for the collection
client.create_alias(collection_name="test_collection", alias="test")

# 4. Drop the alias
client.drop_alias(alias="test")
```

## 関連メソッド\{#related-methods}

- [alter_alias()](./Collections-alter_alias)

- [create_alias()](./Collections-create_alias)

- [describe_alias()](./Collections-describe_alias)

- [list_aliases()](./Collections-list_aliases)

