---
title: "append_row() | Python"
slug: /python/python/LocalBulkWriter-append_row
sidebar_label: "append_row()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、ライターにレコードを追加します。 | Python\" | Python"
type: docx
token: WCxIdVwCpoIaMUxbabWcSRCkn2g
sidebar_position: 1
keywords: 
  - ベクトルデータベースの比較
  - OpenAI ベクトルデータベース
  - 自然言語処理データベース
  - 安価なベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - append_row()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# append_row()

この操作は、ライターにレコードを追加します。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    行データがコレクションスキーマに対する検証に失敗した場合にスローされます（例：型の不一致、必須フィールドの欠落、ベクトル次元の不一致）。

## リクエスト構文\{#request-syntax}

```python
append_row(
    row: dict,
    **kwargs
)
```

**パラメーター：**

- **row** (*dict*)

    追加するエンティティを表す辞書です。

    辞書のキーとその値は、現在の **[LocalBulkWriter](./LocalBulkWriter-LocalBulkWriter)** が参照するスキーマと一致している必要があります。

## 例\{#example}

```python
from pymilvus import CollectionSchema, FieldSchema, DataType
from pymilvus.bulk_writer import LocalBulkWriter, BulkFileType

# Set up a schema
schema = CollectionSchema(fields=[
    FieldSchema(name="id", dtype=DataType.INT64, is_primary=True),
    FieldSchema(name="vector", dtype=DataType.FLOAT_VECTOR, dim=5),
    ]
)

# Set up a local bulk writer
writer = LocalBulkWriter(
    schema=schema,
    local_path="/tmp/output",
)

# Append a row to the writer
writer.append_row(
    {"id": 0, "vector": [0.1, 0.4, -0.8, -0.2, 0.4]}
)
```

## 関連メソッド\{#related-methods}

- [commit()](./LocalBulkWriter-commit)

