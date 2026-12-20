---
title: "delete() | Python"
slug: /python/python/Vector-delete
sidebar_label: "delete()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作では、ID またはブール式を使用してエンティティを削除します。 | Python"
type: docx
token: DWLXdSCYnoPT4ExktRKceEqLnAd
sidebar_position: 1
keywords: 
  - 安価なベクトルデータベース
  - マネージドベクトルデータベース
  - Pinecone ベクトルデータベース
  - 音声検索
  - zilliz
  - zilliz cloud
  - クラウド
  - delete()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# delete()

この操作では、ID またはブール式を使用してエンティティを削除します。

## リクエスト構文\{#request-syntax}

```python
delete(
    collection_name: str,
    ids: Optional[Union[list, str, int]] = None,
    timeout: Optional[float] = None,
    filter: Optional[str] = None,
    partition_name: Optional[str] = None,
    **kwargs,
) -> dict
```

**パラメーター：**

- **collection_name** (*str*)

    **[必須]**

    既存のコレクションの名前です。

- **ids** (*list* | *str* | *int*)

    **[必須]**

    特定のエンティティ ID、またはエンティティ ID のリストです。

    既定値は **None** で、スカラーフィルタリング条件が適用されることを示します。**ids** と **filter** の両方を設定すると、**ParamError** 例外が発生します。

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。

    これを **None** に設定すると、何らかの応答が返るか、何らかのエラーが発生した時点でこの操作がタイムアウトすることを示します。

- **filter** (*str* | *None*)

    一致するエンティティをフィルタリングするためのスカラーフィルタリング条件です。

    既定値は **None** で、条件が適用されないことを示します。**ids** と **filter** の両方を設定すると、**ParamError** 例外が発生します。

    このパラメーターを空の文字列に設定すると、スカラーフィルタリングをスキップできます。スカラーフィルタリング条件を作成するには、[Boolean Expression Rules](https://milvus.io/docs/boolean.md) を参照してください。

    <Admonition type="info" icon="📘" title="Notes">
    
    フィルター式を使用してエンティティを削除する場合は、コレクションがロードされていることを確認してください。そうでない場合、Milvus はエラーを返します。

    </Admonition>

- **partition_name** (*str* | *None*)

    エンティティの削除元となるパーティションの名前です。

    既定値は **None** です。指定した場合、エンティティは指定したパーティションから削除されます。

    このパラメーターは Milvus Lite には適用されません。Milvus Lite の制限の詳細については、[Run Milvus Lite](https://milvus.io/docs/milvus_lite.md) を参照してください。

**戻り値の型：**

*dict*

**戻り値：**

削除されたエンティティの数を含む辞書です。

```python
{
    "delete_count": int
}
```

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

- **ParamError**

    **ids** と **filter** の両方を指定した場合、この例外がスローされます。

- **DataTypeNotMatchException**

    パラメーター値が必要なデータ型と一致しない場合、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Set up a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection
client.create_collection(
    collection_name="test_collection",
    dimension=5
)

# 3. Insert data
client.insert(
    collection_name="test_collection",
    data=[
        {"id": 0, "vector": [0.5, 0.09, 0.2, 0.15, 0.05], "color": "green"},
        {"id": 1, "vector": [0.04, 0.09, 0.33, 0.03, 0.35], "color": "blue"},
        {"id": 2, "vector": [0.1, 0.21, 0.41, 0.36, 0.9], "color": "orange"},
        {"id": 3, "vector": [0.75, 0.24, 0.09, 0.81, 0.41], "color": "red"},
        {"id": 4, "vector": [0.13, 0.27, 0.3, 0.23, 0.17], "color": "yellow"},
        {"id": 5, "vector": [0.17, 0.3, 0.13, 0.9, 0.29], "color": "white"},
        {"id": 6, "vector": [0.33, 0.22, 0.39, 0.17, 0.18], "color": "black"},
        {"id": 7, "vector": [0.16, 0.13, 0.03, 0.13, 0.12], "color": "purple"},
        {"id": 8, "vector": [0.12, 0.16, 0.25, 0.2, 0.16], "color": "pink"},
        {"id": 9, "vector": [0.07, 0.38, 0.36, 0.03, 0.47], "color": "brown"}
    ]
)

# {'insert_count': 10}

# 4. Delete entities
client.delete(
    collection_name="test_collection",
    ids=[3, 6, 7]
)

# {'delete_count': 3}

client.delete(
    collection_name="test_collection",
    filter="id in [1, 8, 9] and color like 'b%'"
)

# {'delete_count': 2}
```

