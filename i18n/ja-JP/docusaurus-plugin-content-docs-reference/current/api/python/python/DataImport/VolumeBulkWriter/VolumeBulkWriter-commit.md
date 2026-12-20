---
title: "commit() | Python"
slug: /python/python/VolumeBulkWriter-commit
sidebar_label: "commit()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、バッファリングされたデータをローカルファイルに永続化し、VolumeBulkWriter インスタンスで構成されたリモートボリュームにアップロードします。 | Python\" | Python"
type: docx
token: FfGddUVeSolWXUxHWLoc8c6JnBd
sidebar_position: 2
keywords: 
  - HNSW
  - 非構造化データとは
  - ベクトル埋め込み
  - ベクトルストア
  - zilliz
  - zilliz cloud
  - クラウド
  - commit()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# commit()

この操作は、バッファリングされたデータをローカルファイルに永続化し、[VolumeBulkWriter](./VolumeBulkWriter-VolumeBulkWriter) インスタンスで構成されたリモートボリュームにアップロードします。

## リクエスト構文\{#request-syntax}

```python
VolumeBulkWriter.commit(
    **kwargs
)
```

**パラメーター：**

- **kwargs**

    - **_async** (*bool*)

        バッファーを非同期でフラッシュするかどうかを指定します。

        `True` に設定すると、フラッシュ操作はバックグラウンドスレッドで実行され、メソッドは直ちに戻ります。`False`（デフォルト）に設定すると、メソッドはフラッシュが完了するまでブロックします。

    - **call_back** (*Callable[[List[str]], List[str]]*)

        ローカルファイルがフラッシュされた後に呼び出される、省略可能なコールバック関数です。[VolumeBulkWriter](./VolumeBulkWriter-VolumeBulkWriter) では、このコールバックはファイルをリモートボリュームにアップロードするために内部的に使用されます。

**戻り値の型：**

*None*

このメソッドは値を返しません。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    フラッシュ操作またはアップロード操作が失敗した場合にスローされます。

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

# Append data
for i in range(1000):
    writer.append_row({"id": i, "vector": [0.1] * 128})

# Commit and upload to remote volume
writer.commit()

print(f"Files uploaded to: {writer.data_path}")
```
