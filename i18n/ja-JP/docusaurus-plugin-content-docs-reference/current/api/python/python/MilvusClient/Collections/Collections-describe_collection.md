---
title: "describe_collection() | Python"
slug: /python/python/Collections-describe_collection
sidebar_label: "describe_collection()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、特定のコレクションに関する詳細情報を一覧表示します。 | Python"
type: docx
token: OdEsdo0lHom3YlxHHVMcerhdnWe
sidebar_position: 9
keywords: 
  - ニューラルネットワーク
  - ディープラーニング
  - ナレッジベース
  - 自然言語処理
  - zilliz
  - zilliz cloud
  - クラウド
  - describe_collection()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# describe_collection()

この操作は、特定のコレクションに関する詳細情報を一覧表示します。

## リクエスト構文\{#request-syntax}

```python
describe_collection(
    collection_name: str,
    timeout: Optional[float] = None,
    **kwargs
) -> dict
```

**パラメーター：**

- **collection_name** (*str*)

    **[必須]**

    既存のコレクションの名前です。

    存在しないコレクションを指定すると、**[MilvusException](./Exceptions-MilvusException)** が発生します。

- **timeout** (*float* | *None*)

    この操作のタイムアウト期間です。

    これを **None** に設定すると、何らかの応答が到着した場合、または何らかのエラーが発生した場合に、この操作がタイムアウトすることを示します。

**戻り値の型：**

*dict*

**戻り値：**

指定されたコレクションに関する詳細情報を含む辞書です。

```python
{
    'collection_name': 'test_01',
    'auto_id': False,
    'num_shards': 1,
    'description': '',
    'fields': [
          {
              'field_id': 100,
              'name': 'id',
              'description': '',
              'type': 5,
              'params': {},
              'element_type': 0,
              'is_primary': True
          },
          {
              'field_id': 101,
              'name': 'vector',
              'description': '',
              'type': 101,
              'params': {
                  'dim': 768
              },
              'element_type': 0
          }
     ],
     'externalSource': '',
     'externalSpecs': '',
     'functions': [],
     'aliases': [],
     'collection_id': 446738261026541332,
     'consistency_level': 2,
     'properties': {},
     'num_partitions': 1,
     'enable_dynamic_field': True,
     'created_timestamp': 461643298319106049,
     'update_timestamp': 461643298319106049
}
```

**パラメーター：**

- **collection_name** (*str*)

    現在のコレクションの名前です。

- **auto_id** (*bool*)

    Milvus がコレクションの主キーを自動的に生成するかどうかです。

- **num_shards** (*int*)

    現在のコレクションが持つシャードの数です。

- **description** (*str*)

    現在のコレクションの説明です。

- **external_source** (*str*)

    コレクションの外部ソースです。これは外部コレクションにのみ適用されます。

- **external_specs** (*str*)

    コレクションの外部仕様です。これは外部コレクションにのみ適用されます。

- **fields** (*list*)

    現在のコレクション内のフィールドのリストです。

    - **field_id** (*int*)

        現在のフィールドの ID です。

    - **name** (*str*)

        現在のフィールドの名前です。

    - **description** (*str*)

        現在のフィールドの説明です。

    - **type** (*int*)

        現在のフィールドの型です。詳細については、[DataType](./Collections-DataType) を参照してください。

    - **params** (*dict*)

        現在のフィールドの追加属性です。

        - **VARCHAR** フィールドの場合、**max_length** (*int*) は指定可能な属性であり、現在のフィールドの値に含まれる文字数を決定します。

        - ベクトルフィールドの場合、**dim** (*int*) は指定可能な属性であり、現在のフィールドの値に含まれるベクトル埋め込みの数を決定します。

        - **ARRAY** フィールドの場合、**max_capacity** (*int*) は指定可能な属性であり、エンティティのフィールドに含まれる要素の最大数を決定します。

        - mmap が設定されているフィールドの場合、**mmap_enabled** (*bool*) は指定可能な属性であり、現在のフィールドで mmap が有効か無効かを指定します。

    - **element_type** (*int*)

        フィールド値内の要素のデータ型です。これは、現在のフィールドが ARRAY フィールドの場合に表示されます。

    - **struct_fields** (*List[Field]*)

        Array of Structs フィールド内の構造体要素に追加されたフィールドのリストです。指定可能なフィールド型の詳細については、[Array of Structs](https://milvus.io/docs/array-of-structs.md) を参照してください。

    - **is_primary** (*bool*)

        現在のフィールドがコレクションの主キーとして機能するかどうかです。

- **functions** (*list[[Function](./Function-Function)]*)

    スキーマで定義されている関数です。

- **aliases** (*list[str]*)

    コレクションエイリアスのリストです。現在のコレクションを利用するには、リスト内の任意のエイリアスを使用できます。

- **collection_id** (*int*)

    現在のコレクションの ID です。Milvus は、コレクションの作成時にコレクションごとに ID を割り当てます。

- **consistency_level** (*int*)

    現在のコレクションの整合性レベルです。詳細については、ConsistencyLevel を参照してください。

- **properties** (*dict*)

    現在のコレクションの追加プロパティです。辞書に含まれる可能性があるキーは以下の通りです。

    - **コレクション.ttl.seconds** (*int*)

        コレクションの有効期間（TTL）を秒単位で指定します。

    - **collection.timezone** (*str*)

        コレクションに設定されているタイムゾーンです。デフォルト値は UTC です。

- **num_partitions** (*int*)

    現在のコレクション内のパーティション数です。

    - 現在のコレクションでパーティションキーが有効になっている場合、Milvus はコレクション用に作成されたすべてのパーティションを管理します。管理されるパーティション数は、コレクションの作成時に指定された数と一致する必要があります。

    - 現在のコレクションでパーティションキーが有効になっていない場合、この数は、このコレクションにすでに作成されているパーティション数と一致する必要があります。

- **enable_dynamic_field** (*bool*)

    予約済みの JSON フィールド **&#36;meta** を使用して、スキーマで定義されていないフィールドとその値をキーと値のペアとして保存するかどうかです。

- **created_timestamp** (*int*)

    コレクションが作成されたタイムスタンプです。タイムスタンプは、Milvus のタイムスタンプオラクルサービス（TSO）によって生成されます。

- **update_timestamp** (*int*)

    コレクションが更新されたタイムスタンプです。タイムスタンプは、Milvus のタイムスタンプオラクルサービス（TSO）によって生成されます。

**例外：**

- **DescribeCollectionException**

    この例外は、この操作中に何らかのエラーが発生した場合に発生します。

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

# 3. Describe the collection
client.describe_collection(collection_name="test_collection")

# Output
# {
#     'collection_name': 'test_collection',
#     'auto_id': False,
#     'num_shards': 1,
#     'description': '',
#     'fields': [
#           {
#               'field_id': 100,
#               'name': 'id',
#               'description': '',
#               'type': 5,
#               'params': {},
#               'element_type': 0,
#               'is_primary': True
#           },
#           {
#               'field_id': 101,
#               'name': 'vector',
#               'description': '',
#               'type': 101,
#               'params': {
#                   'dim': 5
#               },
#               'element_type': 0
#           }
#      ],
#      'functions': [],
#      'aliases': [],
#      'collection_id': 461639391399348915,
#      'consistency_level': 2,
#      'properties': {},
#      'num_partitions': 1,
#      'enable_dynamic_field': True,
#      'created_timestamp': 461643298319106049,
#      'update_timestamp': 461643298319106049
# }
```

