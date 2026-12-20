---
title: "add_field() | Python"
slug: /python/python/StructFieldSchema-add_field
sidebar_label: "add_field()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、構造体配列フィールド内の構造体要素のスキーマにフィールドを追加します。 | Python"
type: docx
token: ACHhd1AsKoJaHIxqnNfcV8ljnpd
sidebar_position: 1
keywords: 
  - Milvus とは
  - Milvus データベース
  - Milvus Lite
  - Milvus ベンチマーク
  - zilliz
  - zilliz cloud
  - クラウド
  - add_field()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# add_field()

この操作は、構造体配列フィールド内の構造体要素のスキーマにフィールドを追加します。

## リクエスト構文\{#request-syntax}

```python
add_field(
    field_name: str,
    datatype: DataType
)
```

**パラメーター：**

- **field_name** (*string*)

    **[必須]**

    フィールドの名前です。

- **[datatype](./Collections-DataType)** (*[DataType](./Collections-DataType)*)

    **[必須]**

    フィールドのデータ型です。

    フィールドごとにデータ型を選択する場合は、次のオプションから選択できます。詳細については、[Array of Structs](https://milvus.io/docs/array-of-structs.md) を参照してください。

    `DataType.ARRAY` サブフィールドには、スカラー型の `element_type` と `max_capacity` が必要です。PyMilvus v3.0.3 以降で使用できます。

- **max_length** (*int*)

    挿入できる文字列の最大バイト長です。マルチバイト文字（例：Unicode 文字）は 1 文字あたり複数バイトを占める場合があるため、挿入する文字列のバイト長が指定した上限を超えないようにしてください。値の範囲：[1, 65,535]。

    **DataType.VARCHAR** フィールドでは必須です。

- **element_type** (*[DataType](./Collections-DataType)*)

    `DataType.ARRAY` サブフィールド内の要素のデータ型です。値はスカラー型である必要があります。PyMilvus v3.0.3 以降で使用できます。

- **element_nullable** (*bool*)

    `DataType.ARRAY` サブフィールドのスカラーリーフを null にできるかどうかを指定します。PyMilvus v3.0.3 以降で使用できます。

- **max_capacity** (*int*)

    `DataType.ARRAY` サブフィールド内の要素の最大数です。PyMilvus v3.0.3 以降で使用できます。

- **dim** (*int*)

    ベクトル埋め込みの次元です。値は 1 より大きい整数である必要があります。

- **mmap_enabled** (*bool*)

    Milvus がフィールドデータを完全に読み込む代わりにメモリにマッピングするかどうかを指定します。設定の詳細については、MMap-enabled Data Storage を参照してください。

**戻り値の型：**

*[StructFieldSchema](./StructFieldSchema-StructFieldSchema)*

**戻り値：**

スキーマに追加されたフィールドを含む **[StructFieldSchema](./StructFieldSchema-StructFieldSchema)** オブジェクトです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import DataType, FieldSchema, StructFieldSchema

schema = StructFieldSchema()

# Add the vector field
schema.add_field(
    field_name="vector_02",
    datatype=DataType.FLOAT_VECTOR,
    dim=768
)

# Add a scalar field to the schema
schema.add_field(
    field_name="scalar_01",
    datatype=DataType.INT32
)
```
