---
title: "RemoteBulkWriter | Python"
slug: /python/python/RemoteBulkWriter-RemoteBulkWriter
sidebar_label: "RemoteBulkWriter"
beta: false
added_since: v2.3.x
last_modified: v2.5.x
deprecate_since: false
notebook: false
description: "\"RemoteBulkWriter インスタンスは、Zilliz Cloud が認識できる形式で生データを AWS S3 互換バケットに書き込みます。 | Python\" | Python"
type: docx
token: BDP4dew9to9tQoxNEMPcBR5xnZb
sidebar_position: 4
keywords: 
  - 近似最近傍探索
  - DiskANN
  - スパースベクトル
  - ベクトル次元
  - zilliz
  - zilliz cloud
  - クラウド
  - RemoteBulkWriter
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# RemoteBulkWriter

**RemoteBulkWriter** インスタンスは、Milvus が認識できる形式で生データを AWS S3 互換バケットに書き込みます。

```python
class pymilvus.RemoteBulkWriter
```

## コンストラクター\{#constructor}

**スキーマ**、**remote_path**、**connect_param** などの一連のパラメーターを使用して、**RemoteBulkWriter** オブジェクトを構築します。

<Admonition type="info" icon="📘" title="Notes">

**RemoteBulkWriter** オブジェクトは、生データを Milvus が認識できる形式に書き換えて AWS S3 互換バケットに書き込むためのものです。

</Admonition>

```python
from pymilvus import CollectionSchema
from pymilvus.bulk_writer import RemoteBulkWriter, BulkFileType

writer = RemoteBulkWriter(
    schema=CollectionSchema(),
    remote_path="string",
    connect_param=RemoteBulkWriter.ConnectParam(),
    chunk_size=512*1024*1024,
    file_type=BulkFileType.PARQUET
)
```

**パラメーター：**

- **スキーマ** (*[CollectionSchema](./CollectionSchema-CollectionSchema)*)

    **[必須]**

    書き換えられたデータをインポートする対象コレクションのスキーマです。

- **remote_path** (*str*)

    **[必須]**

    書き換えられたデータを格納するディレクトリのパスです。

- **connect_param** (*[ConnectParam](./RemoteBulkWriter-S3ConnectParam)*)

    **[必須]**

    リモートバケットへの接続に使用するパラメーターです。**S3ConnectParam** オブジェクトまたは **AzureConnectParam** オブジェクトのいずれかです。

- **chunk_size** (*int*)

    ファイルセグメントの最大サイズです。

    生データを書き換える際、Milvus は生データをセグメントに分割します。

    デフォルト値は 1,073,741,824 バイト（1,024 MB）です。

    <Admonition type="info" icon="📘" title="Notes">
    
    **BulkWriter** がデータをセグメント化する方法は、対象のファイルタイプによって異なります。
    
    生成されたファイルが指定されたセグメントサイズを超える場合、**BulkWriter** は複数のファイルを作成し、各ファイルがセグメントサイズを超えないように連番を付けて名前を付けます。

    </Admonition>

- **file_type** (*[BulkFileType](./DataImport-BulkFileType)*)

    出力ファイルの種類です。

    デフォルト値は **BulkFileType.PARQUET** です。

    指定できるオプションは、**BulkFileType.NUMPY**、**BulkFileType.JSON**、**BulkFileType.PARQUET**、**BulkFileType.CSV**、**BulkFileType.JSONL** です。

- **config** (*dict*)

    CSV ファイルを処理するためのオプション設定を指定する辞書です。このパラメーターは、**file_type** が **BulkFileType.CSV** に設定されている場合にのみ使用できます。設定例は以下の通りです。

    ```python
    config={
        "sep": "\t",
        "nullkey": "NULL"
    }
    ```

    - **sep** (*string*)

        CSV ファイルの区切り文字です。値は長さ 1 の文字列である必要があり、デフォルトは `","` です。次の文字列は使用できません：`"\0"`、`"\n"`、`"\r"`、`"""`。

    - **nullkey** (*string*)

        null 値を表す特殊な文字列です。値のデフォルトは空文字列 `""` です。

**戻り値の型：**

*RemoteBulkWriter*

**戻り値：**

**RemoteBulkWriter** オブジェクトです。

**例外：**

- **SchemaNotReadyException**

    指定されたスキーマが無効な場合にスローされます。

## プロパティ\{#properties}

- **data_path** (*pathlib.PosixPath*)

    出力ディレクトリのパスです。

- **batch_files** (*list*)

    生成されたファイル名のリストです。

## クラス\{#classes}

`RemoteBulkWriter` クラスに含まれるクラスは以下の通りです。

- ConnectParam

## メソッド\{#methods}

`RemoteBulkWriter` クラスのメソッドは以下の通りです。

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
    remote_path="/path/to/bucket/prefix",
    connect_param=connect_param,
)

# Append a row to the writer
writer.append_row(
    {"id": 0, "vector": [0.1, 0.4, -0.8, -0.2, 0.4]}
)

# Commit the appended data
writer.commit()
```
