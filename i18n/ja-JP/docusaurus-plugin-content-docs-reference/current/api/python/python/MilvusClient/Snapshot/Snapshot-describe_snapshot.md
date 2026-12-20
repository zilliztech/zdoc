---
title: "describe_snapshot() | Python"
slug: /python/python/Snapshot-describe_snapshot
sidebar_label: "describe_snapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、特定のスナップショットに関する詳細なメタデータ（ソースコレクション、パーティション名、作成タイムスタンプ、ストレージの場所）を取得します。 | Python"
type: docx
token: GF0yd9S4RoImivxbIlPcicEynQb
sidebar_position: 2
keywords: 
  - 埋め込みモデル
  - 画像類似検索
  - コンテキストウィンドウ
  - 自然言語検索
  - zilliz
  - zilliz cloud
  - クラウド
  - describe_snapshot()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# describe_snapshot()

この操作は、特定のスナップショットに関する詳細なメタデータ（ソースコレクション、パーティション名、作成タイムスタンプ、ストレージの場所）を取得します。

## リクエスト構文\{#request-syntax}

```python
describe_snapshot(
    snapshot_name: str,
    collection_name: str,
    db_name: str = "",
    timeout: Optional[float] = None,
    **kwargs
) -> SnapshotInfo
```

**パラメーター：**

- **snapshot_name** (*str*)
**[必須]**
説明するスナップショットの名前です。

- **collection_name** (*str*)
**[必須]**
スナップショットが属するコレクションの名前です。

- **db_name** (*str*)
コレクションを格納するデータベースの名前です。このパラメーターを空のままにすると、デフォルトのデータベースが使用されます。

- **timeout** (*Optional[float]*)
RPC に許可する時間を秒単位で指定する任意の値です。

**戻り値の型：**

*SnapshotInfo*

**戻り値：**

スナップショットのメタデータを含むデータクラスで、以下のフィールドを提供します。

```python
{
    'name': str,
    'description': str,
    'collection_name': str,
    'partition_names': List[str],
    'create_ts': int,
    's3_location': str
}
```

**パラメーター：**

- **name** (*str*)

    スナップショットの名前です。

- **description** (*str*)

    スナップショットの説明です。

- **collection_name** (*str*)

    ソースコレクションの名前です。

- **partition_names** (*List[str]*)

    スナップショットに含まれるパーティション名のリストです。

- **create_ts** (*int*)

    ミリ秒単位の作成タイムスタンプです。

- **s3_location** (*str*)

    スナップショットデータの S3 ストレージロケーションです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    スナップショットが存在しない場合、または操作が失敗した場合に発生します。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

info = client.describe_snapshot(snapshot_name="backup_20260418", collection_name="my_collection")
print(f"Snapshot: {info.name}")
print(f"Collection: {info.collection_name}")
print(f"Partitions: {info.partition_names}")
print(f"Created at: {info.create_ts}")
print(f"S3 location: {info.s3_location}")
```
