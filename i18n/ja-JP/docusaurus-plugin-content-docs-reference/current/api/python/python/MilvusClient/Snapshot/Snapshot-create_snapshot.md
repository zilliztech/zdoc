---
title: "create_snapshot() | Python"
slug: /python/python/Snapshot-create_snapshot
sidebar_label: "create_snapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、コレクションの特定時点のスナップショットを作成します。スナップショットは、災害復旧または移行のために、コレクションデータとメタデータをバックアップする場合に使用します。 | Python"
type: docx
token: C8vld732kopQNMxbHyLcrORNnze
sidebar_position: 1
keywords: 
  - Faiss
  - 動画検索
  - AI ハルシネーション
  - AI エージェント
  - zilliz
  - zilliz cloud
  - クラウド
  - create_snapshot()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# create_snapshot()

この操作は、コレクションの特定時点のスナップショットを作成します。スナップショットは、災害復旧または移行のために、コレクションデータとメタデータをバックアップする場合に使用します。

## リクエスト構文\{#request-syntax}

```python
client.create_snapshot(
    snapshot_name: str,
    collection_name: str,
    db_name: str = "",
    description: str = "",
    compaction_protection_seconds: int = 0,
    timeout: Optional[float] = None
) -> None
```

**パラメーター：**

- **snapshot_name**（*str*）

    **[必須]**

    スナップショットの一意な名前です。既存のスナップショット名と競合してはいけません。

- **collection_name**（*str*）

    **[必須]**

    スナップショットを作成するコレクションの名前です。

- **db_name**（*str*）

    コレクションを含むデータベースの名前です。デフォルトでは、アクティブなデータベースになります。

- **description**（*str*）

    スナップショットの説明です。任意で指定でき、人間が読める形式で記述します。

- **compaction_protection_seconds**（*int*）

    このスナップショットが参照するセグメントが Compaction から保護される期間を秒単位で指定します。値 **0** は保護なしを意味します。デフォルトは **0** です。

- **timeout**（*Optional[float]*）

    RPC に許可する時間を秒単位で指定します。任意で設定できます。指定しない場合は、クライアント側のデフォルトタイムアウトが使用されます。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    コレクションが存在しない場合、スナップショット名がすでに使用されている場合、またはその他の理由で操作が失敗した場合に、この例外が発生します。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Recommended: flush before creating snapshot to persist in-memory data
client.flush(collection_name="my_collection")

client.create_snapshot(
    snapshot_name="backup_20260418",
    collection_name="my_collection",
    description="Daily backup before schema change",
    compaction_protection_seconds=3600,
)
```

## 関連メソッド\{#related-methods}

- [describe_snapshot()](./Snapshot-describe_snapshot)

- [drop_snapshot()](./Snapshot-drop_snapshot)

- [list_snapshots()](./Snapshot-list_snapshots)

- [restore_snapshot()](./Snapshot-restore_snapshot)

- [pin_snapshot_data()](./Snapshot-pin_snapshot_data)
