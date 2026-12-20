---
title: "DataType | Python"
slug: /python/python/Collections-DataType
sidebar_label: "DataType"
beta: false
added_since: Inherit
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"これは、以下の定数を提供する列挙型です。 | Python"
type: docx
token: MKrAdumLvohQfDxgpMwcEB8dnqb
sidebar_position: 7
keywords: 
  - 検索拡張生成
  - 大規模言語モデル
  - ベクトル化
  - k 最近傍アルゴリズム
  - zilliz
  - zilliz cloud
  - クラウド
  - DataType
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# DataType

これは、以下の定数を提供する列挙型です。

```python
class DataType(IntEnum):
    BOOL = 1
    INT8 = 2
    INT16 = 3
    INT32 = 4
    INT64 = 5
    FLOAT = 10
    DOUBLE = 11
    VARCHAR = 21
    TEXT = 25
    ARRAY = 22
    JSON = 23
    GEOMETRY = 24
    TIMESTAMPTZ = 26
    STRUCT = 201
    BINARY_VECTOR = 100
    FLOAT_VECTOR = 101
    FLOAT16_VECTOR = 102
    BFLOAT16_VECTOR = 103
    INT8_VECTOR = 105
    SPARSE_FLOAT_VECTOR = 104
```

**定数：**

- **BOOL** (1)

    データ型を **Boolean** に設定します。

- **INT8** (2)

    データ型を **Int8** に設定します。

- **INT16** (3)

    データ型を **Int16** に設定します。

- **INT32** (4)

    データ型を **Int32** に設定します。

- **INT64** (5)

    データ型を **Int64** に設定します。

- **FLOAT** (10)

    データ型を **Float** に設定します。

- **DOUBLE** (11)

    データ型を **Double** に設定します。

- **VARCHAR** (21)

    データ型を **Varchar** に設定します。

- **TEXT** (25)

    データ型を **TEXT** に設定します。このスカラー型は、ドキュメント、パッセージ、チケット、ログなどの長いテキストコンテンツを保存するために使用します。**VARCHAR** とは異なり、TEXT には `max_length` は不要です。

- **ARRAY** (22)

    データ型を **Array** に設定します。

- **JSON** (23)

    データ型を **JSON** に設定します。

- **GEOMETRY** (24)

    データ型を **Geometry** に設定します。

- **TIMESTAMPTZ** (26)

    データ型を **TIMESTAMPTZ** に設定します。

- **STRUCT** (201)

    Array フィールド内の要素のデータ型を **Struct** に設定します。

- **BINARY_VECTOR** (100)

    データ型を **Binary ベクトル** に設定します。

- **FLOAT_VECTOR** (101)

    データ型を **Float ベクトル** に設定します。

- **FLOAT16_VECTOR** (102)

    データ型を **Float16 ベクトル** に設定します。

- **BFLOAT16_VECTOR** (103)

    データ型を **BFloat16 ベクトル** に設定します。

- **INT8_VECTOR** (105)

    データ型を **Int8 ベクトル** に設定します。このデータ型は、量子化された深層学習モデル（例：ResNet、EfficientNet）向けに設計されており、モデルサイズを削減し、精度の低下を最小限に抑えながら推論を高速化します。

- **SPARSE_FLOAT_VECTOR** (104)

    データ型を **Sparse ベクトル** に設定します。

## 例\{#example}

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Set up a schema using DataType constants
schema = client.create_schema(auto_id=False, enable_dynamic_field=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="title", datatype=DataType.VARCHAR, max_length=512)
schema.add_field(field_name="vector", datatype=DataType.FLOAT_VECTOR, dim=5)

client.create_collection(
    collection_name="my_collection",
    schema=schema,
)
```
