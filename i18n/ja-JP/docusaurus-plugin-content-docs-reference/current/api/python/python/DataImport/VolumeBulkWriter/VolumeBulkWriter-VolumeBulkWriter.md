---
title: "VolumeBulkWriter | Python"
slug: /python/python/VolumeBulkWriter-VolumeBulkWriter
sidebar_label: "VolumeBulkWriter"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"VolumeBulkWriter インスタンスは、一括インポート用にローカルデータをファイルとして Zilliz Cloud ボリュームに書き込みます。 | Python\" | Python"
type: docx
token: KOiCdsfhvoyfgdxbzbFcZOHmnXf
sidebar_position: 3
keywords: 
  - 高密度ベクトル
  - Hierarchical Navigable Small Worlds
  - 密な埋め込み
  - Faiss ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - VolumeBulkWriter
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# VolumeBulkWriter

接続とローカル出力パスの動作を追加します。

## リクエスト構文\{#request-syntax}

```python
# include-start zilliz
VolumeBulkWriter(
    schema: CollectionSchema,
    remote_path: str,
    cloud_endpoint: str,
    api_key: str,
    volume_name: str,
    chunk_size: int = 1024 * MB,
    file_type: BulkFileType = BulkFileType.PARQUET,
    config: Optional[dict] = None,
    connect_type: ConnectType = ConnectType.AUTO,
    **kwargs,
)
# include-end
```

**パラメーター：**

- **スキーマ** (*[CollectionSchema](./CollectionSchema-CollectionSchema)*)

    **[必須]**

    書き換えられたデータをインポートする対象コレクションのスキーマです。

- **remote_path** (*str*)

    **[必須]**

    書き換えられたデータを格納するボリューム内のリモートパスです。

- **cloud_endpoint** (*str*)

    **[必須]**

    対象ボリュームをホストする Zilliz Cloud クラスターのエンドポイントです。

- **api_key** (*str*)

    **[必須]**

    Zilliz Cloud クラスターでの認証に使用する API キーです。

- **volume_name** (*str*)

    **[必須]**

    対象ボリュームの名前です。

- **chunk_size** (*int*)

    ファイルセグメントの最大サイズです。

    生データを書き換える際、Milvus は生データをセグメントに分割します。

    デフォルト値は **1,073,741,824** バイトで、**1,024** MB に相当します。

- **file_type** (*[BulkFileType](./DataImport-BulkFileType)*)

    出力ファイルの種類です。

    デフォルト値は **BulkFileType.PARQUET** です。

    指定可能なオプションは、**BulkFileType.NUMPY**、**BulkFileType.JSON**、**BulkFileType.PARQUET**、**BulkFileType.CSV**、**BulkFileType.JSONL** です。

- **config** (*dict*)

    ライターの追加設定です。

- **connect_type** (*ConnectType*)

    対象ボリュームへのアクセスに使用する接続タイプです。

    デフォルト値は **ConnectType.AUTO** です。

    `ConnectType` 列挙型では、次の値を使用できます：

    - **ConnectType.AUTO**

        クラウドとリージョンに基づいてエンドポイントを自動的に解決します。

    - **ConnectType.INTERNAL**

        クラスターの内部エンドポイント経由で接続します。

    - **ConnectType.PUBLIC**

        クラスターのパブリックエンドポイント経由で接続します。

**戻り値の型：**

*VolumeBulkWriter*

**戻り値：**

バルクファイルをローカルにステージし、コミット済みファイルを設定済みの Zilliz Cloud ボリュームにアップロードするライターです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
リクエストがサーバーによって拒否された場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細については、サーバーのエラーメッセージを確認してください。

## プロパティ\{#properties}

- **data_path** (*str*)

    アップロードされたデータを保持するボリューム内のリモートパスです。

- **batch_files** (*list*)

    ボリュームにアップロードされたリモートファイルのリストです。

## メソッド\{#methods}

- **get_volume_upload_result()**

    対象ボリュームにアップロードされたデータのメタデータを返します。

    **戻り値の型：**

    *dict*

    **戻り値：**

    次のキーを含む辞書です：

    - **volume_name** (*str*)

        対象ボリュームの名前です。

    - **volumeName** (*str*)

        対象ボリュームの名前です。

    - **path** (*str*)

        アップロードされたデータを保持するボリューム内のリモートパスです。

## 例\{#example}

```python
# include-start zilliz
from pymilvus import CollectionSchema, FieldSchema, DataType
from pymilvus.bulk_writer import VolumeBulkWriter

# Set up a schema
schema = CollectionSchema(fields=[
    FieldSchema(name="id", dtype=DataType.INT64, is_primary=True),
    FieldSchema(name="vector", dtype=DataType.FLOAT_VECTOR, dim=5),
    ]
)

# Set up a volume bulk writer
writer = VolumeBulkWriter(
    schema=schema,
    remote_path="/remote/output",
    cloud_endpoint="https://api.cloud.zilliz.com",
    api_key="YOUR_API_KEY",
    volume_name="book-volume",
)

# Append a row to the writer
writer.append_row(
    {"id": 0, "vector": [0.1, 0.4, -0.8, -0.2, 0.4]}
)

# Commit the appended data and upload it to the volume
def callback():
    print("Commit completes")

writer.commit(call_back=callback)
# include-end
```
