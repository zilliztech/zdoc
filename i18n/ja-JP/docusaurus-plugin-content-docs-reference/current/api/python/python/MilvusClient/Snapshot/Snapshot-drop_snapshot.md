---
title: "drop_snapshot() | Python"
slug: /python/python/Snapshot-drop_snapshot
sidebar_label: "drop_snapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作では、スナップショットを完全に削除します。一度削除すると、スナップショットのデータは復元できません。 | Python"
type: docx
token: UknCdYmtRoVIZ9xWcLnc02b0ndZ
sidebar_position: 3
keywords: 
  - 情報検索
  - 次元削減
  - HNSW アルゴリズム
  - ベクトル類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - drop_snapshot()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# drop_snapshot()

この操作では、スナップショットを完全に削除します。一度削除すると、スナップショットのデータは復元できません。

## リクエスト構文\{#request-syntax}

```python
drop_snapshot(
    snapshot_name: str,
    collection_name: str,
    db_name: str = "",
    timeout: Optional[float] = None,
    **kwargs
) -> None
```

**パラメーター：**

- **snapshot_name** (*str*)
**[必須]**
削除するスナップショットの名前です。

- **collection_name** (*str*)
**[必須]**
スナップショットが属するコレクションの名前です。

- **db_name** (*str*)
コレクションを格納するデータベースの名前です。このパラメーターを空のままにすると、デフォルトのデータベースが使用されます。

- **timeout** (*Optional[float]*)
RPC に許可する時間を秒単位で指定する任意の値です。

**戻り値の型：**

*None*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    スナップショットが存在しない場合、または操作が失敗した場合に発生します。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

client.drop_snapshot(snapshot_name="backup_20260401", collection_name="my_collection")
```
