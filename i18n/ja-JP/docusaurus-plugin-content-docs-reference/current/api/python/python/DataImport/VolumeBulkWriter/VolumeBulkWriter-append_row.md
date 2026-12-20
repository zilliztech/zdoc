---
title: "append_row() | Python"
slug: /python/python/VolumeBulkWriter-append_row
sidebar_label: "append_row()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、1 行のデータを内部バッファーに追加します。バッファーサイズが設定されたチャンクサイズを超えると、バッファーはローカルファイルに自動的にフラッシュされ、リモートボリュームにアップロードされます。 | Python\" | Python"
type: docx
token: Wlw2dkci9oDVsmx8hkDcf85qndf
sidebar_position: 1
keywords: 
  - 大規模言語モデル
  - 機械学習
  - 検索拡張生成
  - 自然言語処理
  - zilliz
  - zilliz cloud
  - クラウド
  - append_row()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# append_row()

この操作は、1 行のデータを内部バッファーに追加します。バッファーサイズが設定されたチャンクサイズを超えると、バッファーはローカルファイルに自動的にフラッシュされ、リモートボリュームにアップロードされます。

## リクエスト構文\{#request-syntax}

```python
VolumeBulkWriter.append_row(
    row: Dict[str, Any],
    **kwargs
)
```

**パラメーター：**

- **row** (*Dict[str, Any]*)

    **[必須]**

    1 行のデータを表す辞書です。キーは、コレクションスキーマで定義されたフィールド名と一致する必要があり、値は、対応するフィールド型に準拠する必要があります。

**戻り値の型：**

*None*

このメソッドは値を返しません。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    行データがコレクションスキーマに対する検証に失敗した場合にスローされます（例：型の不一致、必須フィールドの欠落、ベクトル次元の不一致）。

## 例\{#example}

```python
from pymilvus.bulk_writer.volume_bulk_writer import VolumeBulkWriter
from pymilvus import CollectionSchema, FieldSchema, DataType

fields = [
    FieldSchema(name="id", dtype=DataType.INT64, is_primary=True, auto_id=False),
    FieldSchema(name="vector", dtype=DataType.FLOAT_VECTOR, dim=128),
]
schema = CollectionSchema(fields, "example_collection")

writer = VolumeBulkWriter(
    schema=schema,
    remote_path="/data/bulk_import",
    cloud_endpoint="https://your-cloud-endpoint.zillizcloud.com",
    api_key="your-api-key",
    volume_name="my-volume",
)

# Append a single row
writer.append_row({
    "id": 1,
    "vector": [0.1] * 128,
})

# Append multiple rows
for i in range(1000):
    writer.append_row({
        "id": i,
        "vector": [0.1] * 128,
    })
```
