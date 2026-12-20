---
title: "describe_index() | Python"
slug: /python/python/Management-describe_index
sidebar_label: "describe_index()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作では、特定のインデックスの詳細を取得します。 | Python"
type: docx
token: WhsHdyIgyoFlsQxNJt9cFCTxnDe
sidebar_position: 4
keywords: 
  - RAG LLM アーキテクチャ
  - プライベート LLM
  - 最近傍探索
  - LLM 評価
  - zilliz
  - zilliz cloud
  - クラウド
  - describe_index()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# describe_index()

この操作では、特定のインデックスの詳細を取得します。

## リクエスト構文\{#request-syntax}

```python
describe_index(
    collection_name: str,
    index_name: str,
    timeout: Optional[float] = None
) -> Dict
```

**パラメーター：**

- **collection_name** (*str*)

    **[必須]**

    既存のコレクションの名前です。

    存在しないコレクションを指定すると、**[MilvusException](./Exceptions-MilvusException)** が発生します。

- **index_name** (*str*)

    **[必須]**

    詳細を取得するインデックスの名前です。

    存在しないインデックスを指定すると、**[MilvusException](./Exceptions-MilvusException)** が発生します。

- **timeout** (*float* | *None*)  

    この操作のタイムアウト期間です。**None** に設定すると、何らかの応答が到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：** 

*Dict*

**戻り値：**

指定したインデックスの詳細情報を含む辞書です。

```python
{
    'index_type': 'IVF_FLAT',
    'metric_type': 'IP',
    'nlist': 1024,
    'total_rows': 0,
    'indexed_rows': 0,
    'pending_index_rows': 0,
    'state': 'Finished',
    'field_name': 'my_vector',
    'index_name': 'my_vector'
}
```

**パラメーター：**

- **index_type** (*str*)

    インデックスを構築するために使用するアルゴリズムです。 

    詳細については、[インメモリインデックス](https://milvus.io/docs/index.md)、[オンディスクインデックス](https://milvus.io/docs/disk_index.md)、および [スカラーインデックス](https://milvus.io/docs/scalar_index.md) を参照してください。

- **metric_type** (*str*)

    ベクトル間の類似度を測定するために使用するアルゴリズムです。指定可能な値は **IP**、**L2**、および **COSINE** です。

    これは、指定されたフィールドがベクトルフィールドの場合にのみ利用できます。 

- **total_rows** (*int*)

    このインデックスの対象フィールドの行数です。

- **indexed_rows** (*int*)

    このインデックスの対象フィールドでインデックス作成済みの行数です。

- **pending_index_rows** (*int*)

    指定したフィールドでインデックス作成待ちの行数です。

- **state** (*str*)

    インデックス構築プロセスの状態です。

- **field_name** (*str*)

    インデックスが作成されたフィールドの名前です。

- **index_name** (*str*)

    作成されたインデックスの名前です。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 1. Create schema
schema = MilvusClient.create_schema(
    auto_id=False,
    enable_dynamic_field=False,
)

# 2. Add fields to schema
schema.add_field(field_name="my_id", datatype=DataType.INT64, is_primary=True)

# {
#     'auto_id': False, 
#     'description': '', 
#     'fields': [
#         {
#             'name': 'my_id', 
#             'description': '', 
#             'type': <DataType.INT64: 5>, 
#             'is_primary': True, 
#             'auto_id': False
#         }
#     ]
# }

schema.add_field(field_name="my_vector", datatype=DataType.FLOAT_VECTOR, dim=5)

# {
#     'auto_id': False, 
#     'description': '', 
#     'fields': [
#         {
#             'name': 'my_id', 
#             'description': '', 
#             'type': <DataType.INT64: 5>, 
#             'is_primary': True, 
#             'auto_id': False
#         }, 
#         {
#             'name': 'my_vector', 
#             'description': '', 
#             'type': <DataType.FLOAT_VECTOR: 101>, 
#             'params': {
#                 'dim': 5
#             }
#         }        
#     ]
# }

# 3. Create index parameters
index_params = client.prepare_index_params()

# 4. Add indexes
# - For a scalar field
index_params.add_index(
    field_name="my_id",
    index_type="STL_SORT"
)

# - For a vector field
index_params.add_index(
    field_name="my_vector", 
    index_type="IVF_FLAT",
    metric_type="L2",
    params={"nlist": 1024}
)

# 5. Create a collection
client.create_collection(
    collection_name="customized_setup",
    schema=schema
)

# 6. Create indexes
client.create_index(
    collection_name="customized_setup",
    index_params=index_params
)

# 6. List indexes
client.list_indexes(collection_name="customized_setup")

# ['my_id', 'my_vector']

# 7. Describe the indexes
client.describe_index(
    collection_name="customized_setup",
    index_name="my_vector"
)

# {
#     'nlist': '1024',
#     'index_type': 'IVF_FLAT',
#     'metric_type': 'L2',
#     'field_name': 'my_vector',
#     'index_name': 'my_vector'
# }

client.describe_index(
    collection_name="customized_setup",
    index_name="my_id"    
)

# {
#     'index_type': 'STL_SORT',
#     'field_name': 'my_id', 
#     'index_name': 'my_id'
# }
```

## 関連メソッド\{#related-methods}

- [add_index()](./Management-add_index)

- [create_index()](./Management-create_index)

- [drop_index()](./Management-drop_index)

- [list_indexes()](./Management-list_indexes)

- [prepare_index_params()](./Management-prepare_index_params)
