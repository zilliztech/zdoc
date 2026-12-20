---
title: "restore_snapshot() | Python"
slug: /python/python/Snapshot-restore_snapshot
sidebar_label: "restore_snapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、スナップショットを新しいターゲットコレクションに復元します。必要に応じて、データベースをまたいで復元することもできます。復元は非同期で実行されます。進捗状況を監視するには、`getrestoresnapshotstate()` を使用します。 | Python"
type: docx
token: I2OZdk40IomugOx9MTqcooVcnEf
sidebar_position: 8
keywords: 
  - ディープラーニング
  - ナレッジベース
  - 自然言語処理
  - AI チャットボット
  - zilliz
  - zilliz cloud
  - クラウド
  - restore_snapshot()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# restore_snapshot()

この操作は、スナップショットを新しいターゲットコレクションに復元します。必要に応じて、データベースをまたいで復元することもできます。復元は非同期で実行されます。進捗状況を監視するには、`get_restore_snapshot_state()` を使用します。

<Admonition type="info" icon="📘" title="Notes">

ターゲットコレクションはまだ存在してはいけません。すでにコレクションが存在する場合、復元ジョブは失敗します。**source_collection_name** は、スナップショット名がコレクション内でのみ一意であるため、スナップショットを一意に識別するために必要です。

</Admonition>

## リクエスト構文\{#request-syntax}

```python
client.restore_snapshot(
    snapshot_name: str,
    source_collection_name: str,
    target_collection_name: str,
    source_db_name: str = "",
    target_db_name: str = "",
    timeout: Optional[float] = None
) -> int
```

**パラメーター：**

- **snapshot_name** (*str*)

    **[必須]**

    復元するスナップショットの名前です。

- **source_collection_name** (*str*)

    **[必須]**

    スナップショットが属するコレクションです。スナップショットを一意に識別するために必要です。

- **target_collection_name** (*str*)

    **[必須]**

    スナップショットの復元先となるコレクションです。まだ存在してはいけません。

- **source_db_name** (*str*)

    ソースデータベースの名前です。デフォルトはアクティブなデータベースです。

- **target_db_name** (*str*)

    ターゲットデータベースの名前です。デフォルトはアクティブなデータベースです。

- **timeout** (*Optional[float]*)

    RPC に許可する秒単位の任意の時間です。

**戻り値の型：**

*int*

**戻り値：**

復元ジョブ ID です。復元の進捗状況を追跡するには、この ID を `get_restore_snapshot_state()` で使用します。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この例外は、スナップショットが存在しない場合、ターゲットコレクションがすでに存在する場合、または操作が失敗した場合にスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient
import time

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Start restore and get the job ID
job_id = client.restore_snapshot(
    snapshot_name="backup_20260418",
    source_collection_name="my_collection",
    target_collection_name="restored_collection",
)

# Poll for completion
while True:
    state = client.get_restore_snapshot_state(job_id=job_id)
    if state.state == "RestoreSnapshotCompleted":
        print(f"Restore complete: {state.progress}%")
        break
    elif state.state == "RestoreSnapshotFailed":
        print(f"Restore failed: {state.reason}")
        break
    print(f"In progress: {state.progress}%")
    time.sleep(2)
```

## 関連メソッド\{#related-methods}

- [create_snapshot()](./Snapshot-create_snapshot)

- [describe_snapshot()](./Snapshot-describe_snapshot)

- [drop_snapshot()](./Snapshot-drop_snapshot)

- [list_snapshots()](./Snapshot-list_snapshots)

- [get_restore_snapshot_state()](./Snapshot-get_restore_snapshot_state)

- [list_restore_snapshot_jobs()](./Snapshot-list_restore_snapshot_jobs)
