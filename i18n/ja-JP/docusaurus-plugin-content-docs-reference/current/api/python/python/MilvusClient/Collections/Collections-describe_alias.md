---
title: "describe_alias() | Python"
slug: /python/python/Collections-describe_alias
sidebar_label: "describe_alias()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作では、エイリアスの詳細を表示します。 | Python"
type: docx
token: HN7nddgueo3scIxmPXAcpjkFnDf
sidebar_position: 8
keywords: 
  - ハイブリッド検索
  - レキシカル検索
  - 最近傍探索
  - エージェント型 RAG
  - zilliz
  - zilliz cloud
  - クラウド
  - describe_alias()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# describe_alias()

この操作では、エイリアスの詳細を表示します。

## リクエスト構文\{#request-syntax}

```python
describe_alias(
    alias: str,
    timeout: Optional[float] = None
) -> dict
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

*Dict*

**戻り値：**

エイリアスの詳細を含む辞書です。

```python
{
    'alias': 'string',
    'collection_name': 'string',
    'db_name': 'default'
}
```

**パラメーター：**

- **alias** (*str*)

    指定されたエイリアスです。 

- **collection_name** (*str*)

    バインドされたコレクションの名前です。 

- **db_name** (*str*)

    バインドされたコレクションが属するデータベースです。 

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

# 4. Describe the alias
client.describe_alias(alias="test")

# {
#     'alias': 'test', 
#     'collection_name': 'test_collection', 
#     'db_name': 'default'
# }
```

## 関連メソッド\{#related-methods}

- [alter_alias()](./Collections-alter_alias)

- [create_alias()](./Collections-create_alias)

- [drop_alias()](./Collections-drop_alias)

- [list_aliases()](./Collections-list_aliases)
