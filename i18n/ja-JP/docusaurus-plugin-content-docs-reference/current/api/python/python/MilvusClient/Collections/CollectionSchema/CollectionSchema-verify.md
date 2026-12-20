---
title: "verify() | Python"
slug: /python/python/CollectionSchema-verify
sidebar_label: "verify()"
beta: NEAR DEPRECATE
added_since: Inherit
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、CollectionSchema に対して最終検証チェックを実行し、明らかな問題を検出します。 | Python"
type: docx
token: TfV3dOYPyoKVSMxShrTc9SZ2nqh
sidebar_position: 5
keywords: 
  - AI エージェント
  - セマンティック検索
  - 異常検知
  - sentence transformers
  - zilliz
  - zilliz cloud
  - クラウド
  - verify()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# verify()

この操作は、[CollectionSchema](./CollectionSchema-CollectionSchema) に対して最終検証チェックを実行し、明らかな問題を検出します。

## リクエスト構文\{#request-syntax}

```python
verify()
```

**パラメーター：**

なし

**戻り値の型：**

なし

**戻り値：**

なし

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import CollectionSchema, FieldSchema, DataType  

# Create field schemas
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

# Create a CollectionSchema with field schemas

schema = CollectionSchema(
    fields = [primary_key, vector]
)

# Call verify() to validate the schema 
schema.verify()
```

