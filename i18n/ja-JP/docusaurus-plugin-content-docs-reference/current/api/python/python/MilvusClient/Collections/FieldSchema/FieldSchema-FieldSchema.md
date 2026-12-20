---
title: "FieldSchema | Python"
slug: /python/python/FieldSchema-FieldSchema
sidebar_label: "FieldSchema"
beta: false
added_since: Inherit
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"フィールドの名前、データ型、説明、および追加のスキーマオプションを定義します。 | Python"
type: docx
token: OD8mdC5aXo0XHbxSthRczioXnaf
sidebar_position: 1
keywords: 
  - ベクトル検索アルゴリズム
  - 質問応答システム
  - llm-as-a-judge
  - ハイブリッドベクトル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - FieldSchema
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# FieldSchema

フィールドの名前、データ型、説明、および追加のスキーマオプションを定義します。

## リクエスト構文\{#request-syntax}

```python
FieldSchema(
    name: str,
    dtype: DataType,
    description: str = "",
    **kwargs
)
```

**パラメーター：**

- **name**（*str*）
**[必須]**
フィールドの名前です。

- **dtype**（[DataType](./Collections-DataType)）
**[必須]**
フィールドのデータ型です。

- **description**（*str*）
デフォルト：`""`
フィールドの説明です。

- **kwargs**（*Any*）
追加のフィールドオプションです。

**戻り値の型：**

*FieldSchema*

**戻り値：**

設定されたデータ型、制約、デフォルト値、および null 許容メタデータを含むフィールドスキーマインスタンスです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
指定されたフィールドオプションが無効な場合にスローされます。無効なデータ型またはフィールド制約については、例外メッセージを確認してください。

## 例\{#example}

コレクションスキーマのフィールド定義を作成します。

```python
from pymilvus import CollectionSchema, DataType, FieldSchema

schema = CollectionSchema(fields=[
    FieldSchema(name="id", dtype=DataType.INT64, is_primary=True),
    FieldSchema(name="vector", dtype=DataType.FLOAT_VECTOR, dim=3),
])
print(schema)
```
