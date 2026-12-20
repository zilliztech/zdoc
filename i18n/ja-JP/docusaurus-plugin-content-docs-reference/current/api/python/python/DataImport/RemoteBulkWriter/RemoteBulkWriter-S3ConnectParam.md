---
title: "S3ConnectParam | Python"
slug: /python/python/RemoteBulkWriter-S3ConnectParam
sidebar_label: "S3ConnectParam"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"S3ConnectParam インスタンスは、RemoteBulkWriter インスタンスの接続パラメーターを設定します。 | Python\" | Python"
type: docx
token: CSpOd0XgWoVAhzx5xbVcpCVfnPg
sidebar_position: 5
keywords: 
  - 情報検索
  - 次元削減
  - HNSW アルゴリズム
  - ベクトル類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - S3ConnectParam
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# S3ConnectParam

**S3ConnectParam** インスタンスは、**[RemoteBulkWriter](./RemoteBulkWriter-RemoteBulkWriter)** インスタンスの接続パラメーターを設定します。

```python
class pymilvus.RemoteBulkWriter.S3ConnectParam
```

## コンストラクター\{#constructor}

**bucket_name**、**access_key**、**secret_key** などのパラメーターを使用して、**S3ConnectParam** オブジェクトを構築します。

<Admonition type="info" icon="📘" title="Notes">

**S3ConnectParam** オブジェクトは、Milvus が AWS S3 互換バケットに接続するために必要なパラメーターを定義します。

**[RemoteBulkWriter](./RemoteBulkWriter-RemoteBulkWriter)** オブジェクトを初期化する前に、このオブジェクトを作成する必要があります。

</Admonition>

```python
from urllib3.poolmanager import PoolManager
from minio.credentials import Provider
from pymilvus.bulk_writer import RemoteBulkWriter

connect_param = RemoteBulkWriter.S3ConnectParam(
    bucket_name="string",
    endpoint="string",
    access_key="string",
    secret_key="string",
    secure=False,
    enable_virtual_style_endpoint=False,
    session_token="string",
    region="string",
    http_client=PoolManager(),
    credentials=Provider()
)
```

**パラメーター：**

- **bucket_name**（*str*）

    接続先のリモートバケットの名前です。

- **endpoint**（*str*）

    AWS S3 互換サービスの URL です。

    値には、MinIO サービスの URL または AWS S3 互換の任意のパブリックサービスの URL を指定できます。

    <table>
       <tr>
         <th><p><strong>サービス名</strong></p></th>
         <th><p><strong>エンドポイント</strong></p></th>
       </tr>
       <tr>
         <td><p><strong>AWS S3</strong></p></td>
         <td><p>s3.amazonaws.com</p></td>
       </tr>
       <tr>
         <td><p><strong>GCS</strong></p></td>
         <td><p>storage.googleapis.com</p></td>
       </tr>
    </table>

- **access_key**（*str*）

    指定したバケットへのアクセスを認証するために使用するアクセスキー（ユーザー ID）です。

- **secret_key**（*str*）

    指定したバケットへのアクセスを認証するために使用する secret_key（パスワード）です。

- **secure**（*bool*）

    AWS S3 互換サービスへのセキュアな（TLS）接続を使用するかどうかを指定します。

- **enable_virtual_style_endpoint**（*bool*）

    AWS S3 互換サービスで仮想スタイルエンドポイントを有効にするかどうかを指定します。

- **session_token**（*str*）

    AWS S3 互換サービスでのアカウントのセッショントークンです。

- **region**（*str*）

    バケットが存在するリージョンの名前または ID です。

- **http_client**（*urllib3.poolmanager.PoolManager*）

    カスタマイズされた HTTP クライアントです。

- **credentials**（*minio.credentials.Provider*）

    AWS S3 互換サービスでのアカウントの認証情報プロバイダーです。

**戻り値の型：**

*S3ConnectParam*

**戻り値：**

**S3ConnectParam** オブジェクトです。

**例外：**

- **Exception**

    接続に失敗した場合、この例外が発生します。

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

# Set up AWS-S3-compatible connection parameters
connect_param = RemoteBulkWriter.S3ConnectParam(
    bucket_name="my-bucket",
    endpoint="s3.amazonaws.com",
    access_key="ACCESS_KEY",
    secret_key="SECRET_KEY",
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

