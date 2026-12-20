---
title: "add_index() | Python"
slug: /python/python/Management-add_index
sidebar_label: "add_index()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、コレクション内の特定のフィールドにインデックスパラメーターを追加します。 | Python"
type: docx
token: SM7ld0ZsEoYLqaxVMZxcSH82n9f
sidebar_position: 1
keywords: 
  - 画像類似検索
  - コンテキストウィンドウ
  - 自然言語検索
  - 類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - add_index()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# add_index()

この操作は、コレクション内の特定のフィールドにインデックスパラメーターを追加します。

## リクエスト構文\{#request-syntax}

```python
IndexParams.add_index(
    field_name: str,
    index_type: str,
    index_name: str,
    metric_type: str,
    params: dict
) -> None
```

**パラメーター：**

- **field_name**（*str*）

    インデックスを構築するフィールドの名前です。

- **index_name**（*str*）

    このオブジェクトを適用した後に生成されるインデックスファイルの名前です。

- **index_type**（*str*）

    特定のフィールドにデータを配置するために使用するアルゴリズムの名前です。適用可能なアルゴリズムについては、[インメモリインデックス](https://milvus.io/docs/index.md) および [オンディスクインデックス](https://milvus.io/docs/disk_index.md) を参照してください。

- **metric_type**（*str*）

    ベクトル間の類似度を測定するために使用するアルゴリズムです。指定可能な値は `IP`、`L2`、`COSINE`、`HAMMING`、`JACCARD`、`BM25`（全文検索でのみ使用）です。詳細については、[Metric Types](https://milvus.io/docs/metric.md) を参照してください。

    これは、指定されたフィールドがベクトルフィールドの場合にのみ利用できます。

- **params**（*dict*）

    指定したインデックスタイプの微調整パラメーターです。使用可能なキーと値の範囲の詳細については、[インメモリインデックス](https://milvus.io/docs/index.md) を参照してください。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient, DataType

# 1. Create a client
client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# 2. Create schema
schema = client.create_schema(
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
```

## 関連メソッド\{#related-methods}

- [create_index()](./Management-create_index)

- [describe_index()](./Management-describe_index)

- [drop_index()](./Management-drop_index)

- [list_indexes()](./Management-list_indexes)

- [prepare_index_params()](./Management-prepare_index_params)
