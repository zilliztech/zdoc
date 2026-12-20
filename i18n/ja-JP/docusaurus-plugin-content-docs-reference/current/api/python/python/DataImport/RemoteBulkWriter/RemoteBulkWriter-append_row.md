---
title: "append_row() | Python"
slug: /python/python/RemoteBulkWriter-append_row
sidebar_label: "append_row()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、ライターにレコードを追加します。 | Python\" | Python"
type: docx
token: F1MFdP8VvoMu17x4Vg9cH6ztnqb
sidebar_position: 1
keywords: 
  - 音声類似検索
  - Elastic ベクトルデータベース
  - Pinecone と Milvus の比較
  - Chroma と Milvus の比較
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
from pymilvus.bulk_writer import RemoteBulkWriter, BulkFileType

# Set up a schema
schema = CollectionSchema(fields=[
    FieldSchema(name="id", dtype=DataType.INT64, is_primary=True),
    FieldSchema(name="vector", dtype=DataType.FLOAT_VECTOR, dim=5),
    ]
)

# Set up bucket connection parameters
connect_param = RemoteBulkWriter.ConnectParam(
    endpoint="storage.googleapis.com", # use 's3.amazonaws.com' for AWS
    access_key="ACCESS_KEY",
    secret_key="SECRET_KEY",
    bucket_name="BUCKET_NAME",
    secure=True,
)

# Set up a remote bulk writer
writer = RemoteBulkWriter(
    schema=schema,
    remote_path="/path/to/bucket/prefix", # Set the object path in the bucket
    connect_param=connect_param,
    local_path="/tmp/output",
)

# Append a row to the writer
writer.append_row(
    {"id": 0, "vector": [0.1, 0.4, -0.8, -0.2, 0.4]}
)
```

## 関連するクラスとメソッド\{#related-classes-and-methods}

- [commit()](./RemoteBulkWriter-commit)

- [AzureConnectParam](./RemoteBulkWriter-AzureConnectParam)

- [S3ConnectParam](./RemoteBulkWriter-S3ConnectParam)

