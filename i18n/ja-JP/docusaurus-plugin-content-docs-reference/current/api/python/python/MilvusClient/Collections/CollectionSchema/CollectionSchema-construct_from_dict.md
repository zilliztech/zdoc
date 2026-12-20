---
title: "construct_from_dict() | Python"
slug: /python/python/CollectionSchema-construct_from_dict
sidebar_label: "construct_from_dict()"
beta: NEAR DEPRECATE
added_since: Inherit
last_modified: false
deprecate_since: false
notebook: false
description: "この操作は、辞書表現から CollectionSchema オブジェクトを構築します。 | Python"
type: docx
token: Ld10d5YWJofvgGxtwYscGlWunDg
sidebar_position: 3
keywords: 
  - 安価なベクトルデータベース
  - マネージドベクトルデータベース
  - Pinecone ベクトルデータベース
  - 音声検索
  - zilliz
  - zilliz cloud
  - クラウド
  - construct_from_dict()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# construct_from_dict()

この操作は、辞書表現から **[CollectionSchema](./CollectionSchema-CollectionSchema)** オブジェクトを構築します。

## リクエスト構文\{#request-syntax}

```python
construct_from_dict(
    raw: dict
)
```

**パラメーター：**

- **raw** (*dict*)

    コレクションスキーマを構築するための生データを含む辞書です。

**戻り値の型：**

*[CollectionSchema](./CollectionSchema-CollectionSchema)*

**戻り値：**

**[CollectionSchema](./CollectionSchema-CollectionSchema)** オブジェクトです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import DataType, FieldSchema, CollectionSchema

# Define fields and create a schema
primary_key = FieldSchema(
    name="id",
    dtype=DataType.INT64,
    is_primary=True,
)

vector = FieldSchema(
    name="vector",
    dtype=DataType.FLOAT_VECTOR,
    dim=768,
)

# Create dictionary representation 
schema_dict = {
    "fields": [     
        primary_key.to_dict(),
        vector.to_dict()                
    ]
}  

# Reconstruct schema from dictionary 
schema = CollectionSchema.construct_from_dict(schema_dict)  
# schema is now a CollectionSchema instance reconstructed from the dictionary 
print(schema)

# Output
# {'auto_id': False, 'description': '', 'fields': [{'name': 'id', 'description': '', 'type': <DataType.INT64: 5>, 'is_primary': True, 'auto_id': False}, {'name': 'vector', 'description': '', 'type': <DataType.FLOAT_VECTOR: 101>, 'params': {'dim': 768}}]}
```

