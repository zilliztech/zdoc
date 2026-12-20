---
title: "load_collection() | Python"
slug: /python/python/Management-load_collection
sidebar_label: "load_collection()"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "\"この操作は、特定のコレクションのデータをメモリにロードします。 | Python"
type: docx
token: YtiQdxTYzoCaYDxEMZcc8TEenQb
sidebar_position: 10
keywords: 
  - Zilliz Cloud
  - Milvus とは
  - Milvus データベース
  - Milvus Lite
  - zilliz
  - zilliz cloud
  - クラウド
  - load_collection()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# load_collection()

この操作は、特定のコレクションのデータをメモリにロードします。

## リクエスト構文\{#request-syntax}

```python
load_collection(
    collection_name: str, 
    replica_number: int,
    timeout: Optional[float] = None
) -> None
```

**パラメーター：**

- **collection_name**（*str*）

    **[必須]**

    コレクションの名前です。

- **replica_number**（*int*）

    コレクションのロード時にクエリノード上に作成するレプリカの数です。

    - Milvus Standalone のデプロイの場合、最大値は 1 である必要があります。

    - Milvus クラスターのデプロイの場合、最大値は Milvus 構成の `queryNode.replicas` 以下である必要があります。Milvus 構成の変更方法の詳細については、構成ガイドを参照してください。

    <Admonition type="info" icon="📘" title="Notes">
    
    インメモリレプリカは、同じセグメントを複数のクエリノードに複製したものです。いずれかのクエリノードに障害が発生している場合、または別のリクエストが到着したときにそのクエリノードが現在の検索リクエストでビジー状態の場合、システムは、同じセグメントのレプリカを持つアイドル状態のクエリノードに新しいリクエストを送信できます。
    
    詳細については、[インメモリレプリカ](https://milvus.io/docs/replica.md#In-Memory-Replica) を参照してください。

    </Admonition>

- **resource_groups**（*str[]*）

    この操作の対象となるリソースグループです。

- **load_fields**（*str[]*）

    ロードするフィールドの名前です。

    このパラメーターを指定しない場合、Milvus はすべてのベクトルフィールドのインデックスとすべてのスカラーフィールドのデータをメモリにロードします。このパラメーターを設定すると、Milvus は指定したフィールドのデータをメモリにロードし、メモリ使用量を削減して検索パフォーマンスを向上させます。

- **skip_load_dynamic_field**（*bool*）

    このパラメーターを true に設定すると、Milvus は動的フィールドのロードをスキップし、検索およびクエリのフィルター条件と出力フィールドでは動的フィールドを利用できなくなります。

- **priority**（*string*）

    現在のコレクションのロード優先度です。この値は、ロード処理中の CPU 使用率に影響する場合があります。指定可能な値は `low` および `high` です。

- **warmup**（*string*）

    ロードのウォームアップモードです。値 `sync` を指定すると、ロード後にサーバーがディスク上のデータをウォームアップします。PyMilvus v3.0.3 以降で使用できます。

- **timeout**（*float* | *None*）

    この操作のタイムアウト時間です。

    **None** に設定すると、何らかのレスポンスが返された場合または何らかのエラーが発生した場合に、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 1. Create schema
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

# 3. Create a collection
client.create_collection(
    collection_name="customized_setup",
    schema=schema
)

# 4. Prepare index parameters
index_params = client.prepare_index_params()

# 5. Add indexes
index_params.add_index(
    field_name="my_id",
    index_type="STL_SORT"
)

index_params.add_index(
    field_name="my_vector", 
    index_type="IVF_FLAT",
    metric_type="L2",
    params={"nlist": 1024}
)

# 6. Create indexes
client.create_index(
    collection_name="customized_setup",
    index_params=index_params
)

# 7. Load indexes
client.load_collection(
    collection_name="customized_setup",
    replica_number=1
)
```

## 関連メソッド\{#related-methods}

- [get_load_state()](./Management-get_load_state)

- [refresh_load()](./Management-refresh_load)

- [release_collection()](./Management-release_collection)
