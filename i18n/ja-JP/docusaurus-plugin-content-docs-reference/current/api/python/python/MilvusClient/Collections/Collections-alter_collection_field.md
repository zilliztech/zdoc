---
title: "alter_collection_field() | Python"
slug: /python/python/Collections-alter_collection_field
sidebar_label: "alter_collection_field()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、指定されたコレクションのフィールドパラメーターを変更します。 | Python"
type: docx
token: JdR3dVpCaoq6s2xSFmsc0e13nnh
sidebar_position: 2
keywords: 
  - ベクトル埋め込みとは何か
  - ベクトルデータベースのチュートリアル
  - ベクトルデータベースの仕組み
  - ベクトルデータベースの比較
  - zilliz
  - zilliz cloud
  - クラウド
  - alter_collection_field()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# alter_collection_field()

この操作は、指定されたコレクションのフィールドパラメーターを変更します。

<Admonition type="info" icon="📘" title="Notes">

これは外部コレクションには適用されません。

</Admonition>

## リクエスト構文\{#request-syntax}

```python
alter_collection_field(
    collection_name: str, 
    field_name: str, 
    field_params: Dict,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**パラメーター：**

- **collection_name** (*str*)

    対象コレクションの名前です。

- **field_name** (*str*)

    対象フィールドの名前です。

- **field_params** (*dict*)

    変更するフィールドパラメーターです。言及されていないプロパティは変更されません。指定可能なパラメーターはフィールドタイプによって異なります。

    - **mmap_enabled** (*bool*)

        Milvus がフィールドデータを完全に読み込む代わりにメモリにマップするかどうかです。詳細については、MMap 対応のデータストレージを参照してください。

- **timeout** (*Optional[float]*)

    この操作のタイムアウト期間です。

    これを None に設定すると、何らかの応答が到着するか、エラーが発生したときにこの操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

*None*

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この例外は、この操作中に何らかのエラーが発生した場合、特に指定されたエイリアスが存在しない場合にスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient, DataType

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection with a VARCHAR field
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="my_varchar", datatype=DataType.VARCHAR, max_length=1000)
schema.add_field(field_name="my_vector", datatype=DataType.FLOAT_VECTOR, dim=5)
client.create_collection(collection_name="my_collection", schema=schema)

# 3. Alter the field parameters
field_params = {"max_length": 1500}

client.alter_collection_field(
    collection_name="my_collection", 
    field_name="my_varchar",
    field_params=field_params
)
```

