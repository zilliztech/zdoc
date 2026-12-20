---
title: "list_snapshots() | Python"
slug: /python/python/Snapshot-list_snapshots
sidebar_label: "list_snapshots()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、すべてのスナップショット名を一覧表示します。オプションでコレクション名によるフィルターを適用し、特定のコレクションに属するスナップショットを一覧表示できます。 | Python"
type: docx
token: WgmLdM6nUogd7LxGtmfc5dBKnku
sidebar_position: 6
keywords: 
  - milvus ベクトルデータベース
  - milvus データベース
  - milvus ベクトルデータベース
  - Zilliz Cloud
  - zilliz
  - zilliz cloud
  - クラウド
  - list_snapshots()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_snapshots()

この操作は、すべてのスナップショット名を一覧表示します。オプションでコレクション名によるフィルターを適用し、特定のコレクションに属するスナップショットを一覧表示できます。

## リクエスト構文\{#request-syntax}

```python
list_snapshots(
    collection_name: str = "",
    db_name: str = "",
    timeout: Optional[float] = None,
    **kwargs
) -> List[str]
```

**パラメーター：**

- **collection_name** (*str*)
スナップショットをフィルターするための省略可能なコレクション名です。空の場合は、すべてのスナップショットが一覧表示されます。

- **db_name** (*str*)
スナップショットをフィルターするための省略可能なデータベース名です。空の場合は、デフォルトのデータベースが使用されます。

- **timeout** (*Optional[float]*)
RPC に許可する時間を秒単位で指定する任意の値です。

**戻り値の型：**

*List[str]*

**戻り値：**

スナップショット名のリストです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    操作が失敗した場合に発生します。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# List all snapshots for a specific collection
snapshots = client.list_snapshots(collection_name="my_collection")
print(snapshots)
# ['backup_20260401', 'backup_20260418']

# List snapshots for another collection
all_snapshots = client.list_snapshots(collection_name="my_other_collection")
```
