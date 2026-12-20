---
title: "list_restore_snapshot_jobs() | Python"
slug: /python/python/Snapshot-list_restore_snapshot_jobs
sidebar_label: "list_restore_snapshot_jobs()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、すべてのスナップショット復元ジョブを一覧表示します。特定のコレクションを対象とする復元ジョブを表示するには、必要に応じてコレクション名でフィルタリングできます。 | Python"
type: docx
token: PtHQdGNfaoI4Mux05rbcRWTVnMp
sidebar_position: 5
keywords: 
  - knn アルゴリズム
  - HNSW
  - 非構造化データとは
  - ベクトル埋め込み
  - zilliz
  - zilliz cloud
  - クラウド
  - list_restore_snapshot_jobs()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_restore_snapshot_jobs()

この操作は、すべてのスナップショット復元ジョブを一覧表示します。特定のコレクションを対象とする復元ジョブを表示するには、必要に応じてコレクション名でフィルタリングできます。

## リクエスト構文\{#request-syntax}

```python
list_restore_snapshot_jobs(
    collection_name: str = "",
    db_name: str = "",
    timeout: Optional[float] = None,
    **kwargs
) -> List[RestoreSnapshotJobInfo]
```

**パラメーター：**

- **collection_name**（*str*）
復元ジョブをフィルターするための任意のコレクション名です。空の場合は、すべての復元ジョブが一覧表示されます。

- **db_name**（*str*）
復元ジョブをフィルターするための任意のデータベース名です。空の場合は、デフォルトのデータベースが使用されます。

- **timeout**（*Optional[float]*）
RPC に許可する時間を秒単位で指定する任意の値です。

**戻り値の型：**

*List[RestoreSnapshotJobInfo]*

**戻り値：**

RestoreSnapshotJobInfo オブジェクトのリストです。各オブジェクトには、以下のフィールドを持つ復元ジョブ情報が含まれています。

```python
{
    'job_id': int,
    'snapshot_name': str,
    'db_name': str,
    'collection_name': str,
    'state': str,
    'progress': int,
    'reason': str,
    'start_time': int,
    'time_cost': int
}
```

**パラメーター：**

- **job_id**（*int*）

    復元ジョブの ID です。

- **snapshot_name**（*str*）

    復元対象のスナップショット名です。

- **db_name**（*str*）

    対象のデータベース名です。

- **collection_name**（*str*）

    対象のコレクション名です。

- **state**（*str*）

    現在の状態です。有効な値は、*RestoreSnapshotNone*、*RestoreSnapshotPending*、*RestoreSnapshotExecuting*、*RestoreSnapshotCompleted*、*RestoreSnapshotFailed* です。

- **progress**（*int*）

    進捗の割合（0-100）です。

- **reason**（*str*）

    ジョブが失敗した場合のエラー理由です。

- **start_time**（*int*）

    ミリ秒単位の開始タイムスタンプです。

- **time_cost**（*int*）

    ミリ秒単位の所要時間です。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作が失敗した場合に発生します。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# List all restore jobs
jobs = client.list_restore_snapshot_jobs()
for job in jobs:
    print(f"Job {job.job_id}: {job.snapshot_name} -> {job.collection_name} ({job.state})")

# Filter by target collection
jobs = client.list_restore_snapshot_jobs(collection_name="my_collection")
```
