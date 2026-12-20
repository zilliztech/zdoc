---
title: "AzureConnectParam | Python"
slug: /python/python/RemoteBulkWriter-AzureConnectParam
sidebar_label: "AzureConnectParam"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"AzureConnectParam インスタンスは、RemoteBulkWriter インスタンスの接続パラメーターを設定します。 | Python\" | Python"
type: docx
token: C2YSddNqZoDNmNxWqqEcuzhKn4f
sidebar_position: 2
keywords: 
  - ベクトルストア
  - オープンソースのベクトルデータベース
  - ベクトルインデックス
  - オープンソースのベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - AzureConnectParam
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# AzureConnectParam

**AzureConnectParam** インスタンスは、**[RemoteBulkWriter](./RemoteBulkWriter-RemoteBulkWriter)** インスタンスの接続パラメーターを設定します。

```python
class pymilvus.RemoteBulkWriter.AzureConnectParam
```

## コンストラクター\{#constructor}

**container_name**、**account_url**、**credential** などの一連のパラメーターを使用して、**AzureConnectParam** オブジェクトを構築します。

<Admonition type="info" icon="📘" title="Notes">

**AzureConnectParam** オブジェクトは、Milvus が Azure Blob Storage バケットに接続するために必要なパラメーターを定義します。

**[RemoteBulkWriter](./RemoteBulkWriter-RemoteBulkWriter)** オブジェクトを初期化する前に、このオブジェクトを作成する必要があります。

</Admonition>

```python
from pymilvus.bulk_writer import RemoteBulkWriter

connect_param = RemoteBulkWriter.AzureConnectParam(
    container_name="string",
    conn_str="string",
    account_url="string",
    credential="string",
    upload_chunk_size=8 * 1024 * 1024,
    upload_concurrency=4,
)
```

**パラメーター：**

- **container_name** (*str*)

    **[必須]**

    接続先のリモート Azure Blob Storage コンテナーの名前です。

- **conn_str** (*str*)

    **[必須]**

    Azure Storage アカウントへの接続文字列で、**account_url** と **credential** に解析できます。接続文字列を生成するには、[このリンク](https://learn.microsoft.com/en-us/azure/storage/common/storage-configure-connection-string) を参照してください。

- **account_url** (*str*)

    `https://<storage-account>.blob.core.windows.net` のような形式の文字列です。

    詳細については、[このリンク](https://learn.microsoft.com/en-us/azure/storage/common/storage-account-overview) を参照してください。

    デフォルト値は **None** です。

- **credential** (*Optional[Union[str, Dict[str, str]]]*)

    アカウントのアクセスキーです。詳細については、[このリンク](https://learn.microsoft.com/en-us/azure/storage/common/storage-account-keys-manage?tabs=azure-portal#view-account-access-keys) を参照してください。

    デフォルト値は **None** です。

- **upload_chunk_size** (*int*)

    blob のサイズがこの値より大きい場合、または不明な場合は、blob が並列接続を使用してチャンク単位でアップロードされます。このパラメーターは Azure の **max_single_put_size** に渡されます。詳細については、[このリンク](https://learn.microsoft.com/en-us/azure/storage/blobs/storage-blob-upload-python#specify-data-transfer-options-for-upload) を参照してください。

    デフォルト値は **8,388,608** バイト（**8** MB）です。

- **upload_concurrency** (*int*)

    チャンク単位でアップロードする際に使用する並列接続の最大数です。

    デフォルト値は **4** です。

    このパラメーターは Azure の **max_concurrency** に渡されます。詳細については、[このリンク](https://learn.microsoft.com/en-us/azure/storage/blobs/storage-blob-upload-python#specify-data-transfer-options-for-upload) を参照してください。

**戻り値の型：**

*AzureConnectParam*

**戻り値：**

**AzureConnectParam** オブジェクトです。

**例外：**

- **Exception**

    接続に失敗した場合、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import CollectionSchema, FieldSchema, DataType
from pymilvus.bulk_writer import RemoteBulkWriter

# Set up a schema
schema = CollectionSchema(fields=[
    FieldSchema(name="id", dtype=DataType.INT64, is_primary=True),
    FieldSchema(name="vector", dtype=DataType.FLOAT_VECTOR, dim=5),
    ]
)

# Set up Azure blob storage connection parameters
connect_param = RemoteBulkWriter.AzureConnectParam(
    container_name="my-container",
    conn_str="<your-connection-string>",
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

