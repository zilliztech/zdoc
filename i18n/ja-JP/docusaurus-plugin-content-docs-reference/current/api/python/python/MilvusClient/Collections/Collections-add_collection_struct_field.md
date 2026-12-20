---
title: "add_collection_struct_field() | Python"
slug: /python/python/Collections-add_collection_struct_field
sidebar_label: "add_collection_struct_field()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、既存のコレクションに新しい null 許容の構造体フィールドを追加します。 | Python"
type: docx
token: M97RdhP3Co4QadxrDFGcpV8EnYe
sidebar_position: 26
keywords: 
  - ベクトル埋め込み
  - ベクトルストア
  - オープンソースのベクトルデータベース
  - ベクトルインデックス
  - zilliz
  - zilliz cloud
  - クラウド
  - add_collection_struct_field()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# add_collection_struct_field()

この操作は、既存のコレクションに新しい null 許容の構造体フィールドを追加します。

<Admonition type="info" icon="📘" title="Notes">

既存のエンティティには新しいフィールドの値がないため、既存のコレクションに構造体フィールドを追加するには、**nullable** を **True** に設定する必要があります。

</Admonition>

## リクエスト構文\{#request-syntax}

```python
client.add_collection_struct_field(
    collection_name: str,
    field_name: str,
    struct_schema: StructFieldSchema,
    max_capacity: int,
    desc: Optional[str] = None,
    timeout: Optional[float] = None
)
```

**パラメーター：**

- **collection_name** (*str*)

    **[必須]**

    コレクションの名前です。

- **field_name** (*str*)

    **[必須]**

    新しい構造体フィールドの名前です。

- **struct_schema** (*[StructFieldSchema](./StructFieldSchema-StructFieldSchema)*)

    **[必須]**

    追加する構造体フィールドのスキーマです。**name** は **field_name** によって上書きされます。

- **max_capacity** (*int*)

    **[必須]**

    構造体フィールドが保持できる要素の最大数です。

- **desc** (*Optional[str]*)

    フィールドの簡単な説明です。

- **timeout** (*float* | *None*)

    この操作のタイムアウト期間です。**None** に設定すると、何らかの応答が到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **ParamError**

    **struct_schema** が `StructFieldSchema` のインスタンスでない場合、または **nullable** が **True** に設定されていない場合にスローされます。

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient, DataType, StructFieldSchema

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# The target collection must exist first
client.create_collection(
    collection_name="my_collection",
    dimension=5,
)

# Build the struct field schema
struct_schema = StructFieldSchema(nullable=True)
struct_schema.add_field("name", DataType.VARCHAR, max_length=64)
struct_schema.add_field("age", DataType.INT32)

client.add_collection_struct_field(
    collection_name="my_collection",
    field_name="profile",
    struct_schema=struct_schema,
    max_capacity=10,
)
```

## 関連メソッド\{#related-methods}

- [add_collection_field()](./Collections-add_collection_field)

- [drop_collection_field()](./Collections-drop_collection_field)

- [create_schema()](./Collections-create_schema)
