---
title: "to_dict() | Python"
slug: /python/python/StructFieldSchema-to_dict
sidebar_label: "to_dict()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、StructFieldSchema オブジェクトを辞書表現に変換します。 | Python"
type: docx
token: Q2ArdGwoDoZcAxxsVTRcqrudnvg
sidebar_position: 4
keywords: 
  - 非構造化データとは
  - ベクトル埋め込み
  - ベクトルストア
  - オープンソースベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - to_dict()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# to_dict()

この操作は、**[StructFieldSchema](./StructFieldSchema-StructFieldSchema)** オブジェクトを辞書表現に変換します。

## リクエスト構文\{#request-syntax}

```python
to_dict()
```

**パラメーター：**

なし

**戻り値の型：**

*dict*

**戻り値：**

コレクションスキーマの辞書表現です。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import StructFieldSchema, FieldSchema, DataType  

vector = FieldSchema(
    name="vector",
    dtype=DataType.FLOAT_VECTOR,
    dim=768,
)

varchar = FieldSchema(
    name="varchar",
    dtype=DataType.VARCHAR,
    max_length=512
)

# Create a StructFieldSchema with field schemas

schema = StructFieldSchema()
schema.add_field(
    field_name="vector",
    datatype=DataType.FLOAT_VECTOR,
    dim=768,
)
schema.add_field(
    field_name="varchar",
    datatype=DataType.VARCHAR,
    max_length=512
)

# Call to_dict() to get a dictionary representation of the schema 

schema_dict = schema.to_dict()  
```
