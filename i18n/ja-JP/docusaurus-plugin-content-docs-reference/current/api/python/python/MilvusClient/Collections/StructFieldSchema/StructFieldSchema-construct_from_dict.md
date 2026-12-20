---
title: "construct_from_dict() | Python"
slug: /python/python/StructFieldSchema-construct_from_dict
sidebar_label: "construct_from_dict()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作では、辞書表現から StructFieldSchema オブジェクトを構築します。 | Python"
type: docx
token: WYu2duq4QoTr0YxGWnIcAmornge
sidebar_position: 2
keywords: 
  - milvus
  - Zilliz
  - milvus ベクトルデータベース
  - milvus データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - construct_from_dict()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# construct_from_dict()

この操作では、辞書表現から **[StructFieldSchema](./StructFieldSchema-StructFieldSchema)** オブジェクトを構築します。

## リクエスト構文\{#request-syntax}

```python
construct_from_dict(
    raw: dict
)
```

**パラメーター：**

- **raw** (*dict*)

    構造体配列フィールド内の構造体要素のスキーマを構築するための生データを含む辞書です。

**戻り値の型：**

*[StructFieldSchema](./StructFieldSchema-StructFieldSchema)*

**戻り値：**

**[StructFieldSchema](./StructFieldSchema-StructFieldSchema)** オブジェクトです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import DataType, FieldSchema, StructFieldSchema

vector = FieldSchema(
    name="vector_02",
    dtype=DataType.FLOAT_VECTOR,
    dim=768,
)

varchar = FieldSchema(
    name="varchar_02",
    dtype=DataType.VARCHAR,
    max_length=512
)

# Create dictionary representation 
schema_dict = {
    "fields": [     
        vector.to_dict(),
        varchar.to_dict()                
    ]
}  

# Reconstruct schema from dictionary 
schema = StructFieldSchema().construct_from_dict(schema_dict)  

print(schema)

# Output
# {'auto_id': False, 'description': '', 'fields': [{'name': 'id', 'description': '', 'type': <DataType.INT64: 5>, 'is_primary': True, 'auto_id': False}, {'name': 'vector', 'description': '', 'type': <DataType.FLOAT_VECTOR: 101>, 'params': {'dim': 768}}]}
```
