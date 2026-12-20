---
title: "list_aliases() | Python"
slug: /python/python/Collections-list_aliases
sidebar_label: "list_aliases()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、特定のコレクションの既存のエイリアスをすべて一覧表示します。 | Python"
type: docx
token: Cpynd2OFJoIXhLx3dQNct7Wgn6f
sidebar_position: 16
keywords: 
  - ベクトル類似検索
  - 近似最近傍検索
  - DiskANN
  - スパースベクトル
  - zilliz
  - zilliz cloud
  - クラウド
  - list_aliases()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_aliases()

この操作は、特定のコレクションの既存のエイリアスをすべて一覧表示します。

## リクエスト構文\{#request-syntax}

```python
list_aliases(
    collection_name: str,
    timeout: Optional[float] = None
)
```

**パラメーター:**

- **collection_name** (*str*)

    **[必須]**

    エイリアスを一覧表示する対象コレクションの名前です。

- **timeout** (*float* | *None*)  

    この操作のタイムアウト時間です。

    **None** に設定すると、何らかの応答が到着するか、何らかのエラーが発生すると、この操作がタイムアウトすることを示します。

**戻り値の型:**

*dict*

**戻り値:**

指定したコレクションに割り当てられたエイリアスのリストを含む辞書です。

```python
{
    'aliases': [
        'test'
    ], 
    'collection_name': 'test_collection', 
    'db_name': 'default'
}
```

**パラメーター:**

- **aliases** (*list*)

    指定したコレクションに割り当てられたエイリアスのリストです。

- **collection_name** (*str*)

    指定したコレクションの名前です。

- **db_name** (*str*)

    指定したコレクションが属するデータベースの名前です。

**例外:**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合に、この例外がスローされます。

- **BaseException**

    この操作が失敗した場合に、この例外がスローされます。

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

# 4. List aliases of the collection
client.list_aliases(collection_name="test_collection")

# {'aliases': ['test'], 'collection_name': 'test_collection', 'db_name': 'default'}
```

## 関連メソッド\{#related-methods}

- [alter_alias()](./Collections-alter_alias)

- [create_alias()](./Collections-create_alias)

- [describe_alias()](./Collections-describe_alias)

- [drop_alias()](./Collections-drop_alias)

