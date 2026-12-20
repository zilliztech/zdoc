---
title: "StructFieldSchema | Python"
slug: /python/python/StructFieldSchema-StructFieldSchema
sidebar_label: "StructFieldSchema"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"コンストラクターの動作が変更されました。既存のクラスページに新しい null 許容プロパティが記載されています。 | Python"
type: docx
token: R4vxd8dReoaZ85xZ23qctjfLnDh
sidebar_position: 3
keywords: 
  - Elastic ベクトルデータベース
  - Pinecone と Milvus の比較
  - Chroma と Milvus の比較
  - Annoy ベクトル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - StructFieldSchema
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# StructFieldSchema


## リクエスト構文\{#request-syntax}

```python
StructFieldSchema(
    nullable: bool = False,
    description: str = "",
)
```

**パラメーター：**

- **nullable** (*bool*)
デフォルト：`False`
構造体フィールドに null 値を含めることを許可するフラグです。

- **description** (*str*)
デフォルト：`""`
構造体フィールドの説明です。

**戻り値の型：**

*StructFieldSchema*

**戻り値：**

ネストされたフィールドと nullable/default のメタデータを含む構造体フィールドスキーマのインスタンスです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細については、サーバーのエラーメッセージを確認してください。

## 例\{#example}

StructFieldSchema の使用例を示します。

```python
from pymilvus import CollectionSchema, DataType, FieldSchema, StructFieldSchema

chunk = StructFieldSchema(nullable=True, description="Optional chunk metadata")
chunk.add_field("source", DataType.VARCHAR, max_length=128)

schema = CollectionSchema(fields=[
    FieldSchema(name="id", dtype=DataType.INT64, is_primary=True),
    FieldSchema(name="vector", dtype=DataType.FLOAT_VECTOR, dim=3),
])
print(schema)
```
