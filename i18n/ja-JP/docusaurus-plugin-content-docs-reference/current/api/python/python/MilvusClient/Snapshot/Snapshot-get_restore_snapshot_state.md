---
title: "get_restore_snapshot_state() | Python"
slug: /python/python/Snapshot-get_restore_snapshot_state
sidebar_label: "get_restore_snapshot_state()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、非同期のスナップショット復元ジョブの状態と進捗を照会します。 | Python"
type: docx
token: Ky0pdpA6WorUvbxwN3ucwUjgnec
sidebar_position: 4
keywords: 
  - マネージド Milvus
  - Serverless ベクトルデータベース
  - Milvus オープンソース
  - Milvus の仕組み
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - get_restore_snapshot_state()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# get_restore_snapshot_state()

この操作は、非同期のスナップショット復元ジョブの状態と進捗を照会します。

## リクエスト構文\{#request-syntax}

```python
get_restore_snapshot_state(
    job_id: int,
    timeout: Optional[float] = None,
    **kwargs
) -> RestoreSnapshotJobInfo
```

**パラメーター:**

- **job_id** (*int*)
**[必須]**
`restore_snapshot()` によって返される復元ジョブ ID です。

- **timeout** (*Optional[float]*)
RPC を実行するために許可される任意の時間（秒）です。

**戻り値の型:**

*RestoreSnapshotJobInfo*

**戻り値:**

復元ジョブ情報を格納し、以下のフィールドを持つデータクラスです。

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

**パラメーター:**

- **job_id** (*int*)

    復元ジョブ ID です。

- **snapshot_name** (*str*)

    復元対象のスナップショットの名前です。

- **db_name** (*str*)

    対象データベースの名前です。

- **collection_name** (*str*)

    対象コレクションの名前です。

- **state** (*str*)

    現在の状態です。指定可能な値は、*RestoreSnapshotNone*、*RestoreSnapshotPending*、*RestoreSnapshotExecuting*、*RestoreSnapshotCompleted*、*RestoreSnapshotFailed* です。

- **progress** (*int*)

    進捗率（0-100）です。

- **reason** (*str*)

    ジョブが失敗した場合のエラー理由です。

- **start_time** (*int*)

    開始タイムスタンプ（ミリ秒）です。

- **time_cost** (*int*)

    時間コスト（ミリ秒）です。

**例外:**

- **[MilvusException](./Exceptions-MilvusException)**

    ジョブ ID が無効である場合、または操作が失敗した場合に、この例外が発生します。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

state = client.get_restore_snapshot_state(job_id=12345)
print(f"State: {state.state}")
print(f"Progress: {state.progress}%")

if state.state == "RestoreSnapshotFailed":
    print(f"Error: {state.reason}")
```
