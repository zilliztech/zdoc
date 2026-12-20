---
title: "LocalBulkWriter | Python"
slug: /python/python/LocalBulkWriter-LocalBulkWriter
sidebar_label: "LocalBulkWriter"
beta: false
added_since: v2.3.x
last_modified: v2.5.x
deprecate_since: false
notebook: false
description: "LocalBulkWriter インスタンスは、Zilliz Cloud が理解できる形式に、生データをローカルで書き換えます。 | Python"
type: docx
token: RcvXdmCVBog9M8xNyUFcwefnneh
sidebar_position: 3
keywords: 
  - Chroma と Milvus の比較
  - Annoy ベクトル検索
  - milvus
  - Zilliz
  - zilliz
  - zilliz cloud
  - クラウド
  - LocalBulkWriter
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# LocalBulkWriter

LocalBulkWriter インスタンスは、Milvus が理解できる形式に、生データをローカルで書き換えます。

```python
class pymilvus.LocalBulkWriter
```

## コンストラクター\{#constructor}

スキーマ、出力パス、セグメントサイズ、およびファイルタイプを使用して LocalBulkWriter オブジェクトを構築します。

<Admonition type="info" icon="📘" title="Notes">

**LocalBulkWriter** オブジェクトは、Milvus が理解できる形式に、生データをローカルで書き換えることを目的としています。

</Admonition>

```python
from pymilvus import CollectionSchema
from pymilvus.bulk_writer import LocalBulkWriter, BulkFileType

writer = LocalBulkWriter(
    schema=CollectionSchema(),
    local_path="string",
    chunk_size=512*1024*1024,
    file_type=BulkFileType.PARQUET
)
```

**パラメーター：**

- **スキーマ**（*[CollectionSchema](./CollectionSchema-CollectionSchema)*）

    **[必須]**

    書き換えられたデータのインポート先となるターゲットコレクションのスキーマです。

- **local_path**（*str*）

    **[必須]**

    書き換えられたデータを格納するディレクトリのパスです。

- **chunk_size**（*int*）

    ファイルセグメントの最大サイズです。

    生データを書き換える際、Milvus は生データをセグメントに分割します。

    デフォルト値は **134,217,728** バイトで、これは **128** MB です。

    <Admonition type="info" icon="📘" title="Notes">
    
    **BulkWriter** がデータをセグメント化する方法は、対象のファイルタイプによって異なります。
    
    生成されたファイルが指定されたセグメントサイズを超える場合、**BulkWriter** は複数のファイルを作成し、各ファイルがセグメントサイズを超えないように連番で命名します。

    </Admonition>

- **file_type**（*[BulkFileType](./DataImport-BulkFileType)*）

    出力ファイルのタイプです。

    デフォルト値は **BulkFileType.PARQUET** です。

    使用可能なオプションは、**BulkFileType.NUMPY**、**BulkFileType.JSON**、**BulkFileType.PARQUET**、**BulkFileType.CSV**、**BulkFileType.JSONL** です。

- **config**（*dict*）

    CSV ファイルを処理するためのオプション設定を指定する辞書です。このパラメーターは、**file_type** が **BulkFileType.CSV** に設定されている場合にのみ使用できます。設定例：

    ```python
    config={
        "sep": "\t",
        "nullkey": "NULL"
    }
    ```

    - **sep**（*string*）

        CSV ファイルの区切り文字です。値は長さ 1 の文字列である必要があり、デフォルトは `","` です。次の文字列は使用できません：`"\0"`、`"\n"`、`"\r"`、`"""`。

    - **nullkey**（*string*）

        null 値を表す特殊な文字列です。デフォルト値は空文字列 `""` です。

**戻り値の型：**

*LocalBulkWriter*

**戻り値：**

**LocalBulkWriter** オブジェクトです。

**例外：**

- **SchemaNotReadyException**

    指定されたスキーマが無効な場合に、この例外がスローされます。

## プロパティ\{#properties}

- **uuid**（*str*）

    ランダムに生成される UUID で、出力ファイルまたはディレクトリの名前に使用されます。JSON、Parquet、NumPy 形式がサポートされています。

- **data_path**（*pathlib.PosixPath*）

    出力ディレクトリのパスです。

- **batch_files**（*list*）

    生成されたファイル名のリストです。

## メソッド\{#methods}

**LocalBulkWriter** クラスのメソッドは以下の通りです。

## 例\{#example}

```python
from pymilvus import CollectionSchema, FieldSchema, DataType
from pymilvus.bulk_writer import LocalBulkWriter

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

# Commit the appended data
writer.commit()
```

