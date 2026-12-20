---
title: "insert() | Python"
slug: /python/python/Vector-insert
sidebar_label: "insert()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作は、特定のコレクションにデータを挿入します。 | Python"
type: docx
token: QI87dhVnioL9JLxnNKxcM8jWnkh
sidebar_position: 3
keywords: 
  - オーディオ類似検索
  - Elastic ベクトルデータベース
  - Pinecone と Milvus の比較
  - Chroma と Milvus の比較
  - zilliz
  - zilliz cloud
  - クラウド
  - insert()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# insert()

この操作は、特定のコレクションにデータを挿入します。

## リクエスト構文\{#request-syntax}

```python
insert(
    collection_name: str,
    data: Union[Dict, List[Dict]],
    timeout: Optional[float] = None,
    partition_name: Optional[str] = "",
) -> Dict
```

**パラメーター：**

- **collection_name**（*str*）

    **[必須]**

    既存のコレクションの名前です。

- **data**（*dict* | *list[dict]*）

    **[必須]**

    現在のコレクションに挿入するデータです。

    挿入するデータは、現在のコレクションのスキーマに一致する辞書、またはそのような辞書のリストである必要があります。

    次のコードは、現在のコレクションのスキーマに **id** と **ベクトル** という 2つのフィールドがあることを前提としています。前者は主フィールドで、後者は 5 次元のベクトル埋め込みを保持するフィールドです。

    ```python
    # A dictionary, or
    data={
        'id': 0,
        'vector': [
            0.6186516144460161,
            0.5927442462488592,
            0.848608119657156,
            0.9287046808231654,
            -0.42215796530168403
        ]
    }
    
    # A list of dictionaries
    data = [
        {
            'id': 1,
            'vector': [
                0.37417449965222693,
                -0.9401784221711342,
                0.9197526367693833,
                0.49519396415367245,
                -0.558567588166478
            ]
        },
        {
            'id': 2,
            'vector': [
                0.46949086179692356,
                -0.533609076732849,
                -0.8344432775467099,
                0.9797361846081416,
                0.6294256393761057
            ]
        }
    ]
    ```

- **timeout**（*float* | *None*）

    この操作のタイムアウト時間です。

    これを **None** に設定すると、何らかの応答が到着するか、何らかのエラーが発生した時点でこの操作がタイムアウトすることを示します。

- **partition_name**（*string* | *None*）

    現在のコレクション内のパーティションの名前です。

    指定した場合、データは指定されたパーティションに挿入されます。

    このパラメーターは Milvus Lite には適用されません。Milvus Lite の制限の詳細については、[Run Milvus Lite](https://milvus.io/docs/milvus_lite.md) を参照してください。

**戻り値の型：**

*dict*

**戻り値：**

挿入されたエンティティの数に関する情報を含む辞書です。

```python
{'insert_count': 0}
```

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Set up a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection
client.create_collection(collection_name="test_collection", dimension=5)

# 3. Insert a record
res = client.insert(
    collection_name="test_collection",
    data={
        'id': 0,
        'vector': [
            0.6186516144460161,
            0.5927442462488592,
            0.848608119657156,
            0.9287046808231654,
            -0.42215796530168403
        ]
    }
)

# {'insert_count': 1}

# 4. Insert multiple records
res = client.insert(
    collection_name="test_collection",
    data=[
        {
            'id': 1,
             'vector': [
                 0.37417449965222693,
                 -0.9401784221711342,
                 0.9197526367693833,
                 0.49519396415367245,
                 -0.558567588166478
             ]
       },
       {
           'id': 2,
           'vector': [
               0.46949086179692356,
               -0.533609076732849,
               -0.8344432775467099,
               0.9797361846081416,
               0.6294256393761057
           ]
       }
   ]
)

# {'insert_count': 2}
```
 
