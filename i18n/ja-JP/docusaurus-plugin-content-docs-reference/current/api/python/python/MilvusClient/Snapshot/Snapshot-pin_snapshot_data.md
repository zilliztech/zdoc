---
title: "pin_snapshot_data() | Python"
slug: /python/python/Snapshot-pin_snapshot_data
sidebar_label: "pin_snapshot_data()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、ファイルのエクスポートまたはバックアップ中にガベージコレクションによって削除されないよう、スナップショットデータを一定期間ピン留めします。 | Python"
type: docx
token: NqWDdRxKYoi6uTxHaYEcafx9nGc
sidebar_position: 7
keywords: 
  - milvus
  - Zilliz
  - milvus ベクトルデータベース
  - milvus データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - pin_snapshot_data()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# pin_snapshot_data()

この操作は、ファイルのエクスポートまたはバックアップ中にガベージコレクションによって削除されないよう、スナップショットデータを一定期間ピン留めします。

## リクエスト構文\{#request-syntax}

```python
pin_snapshot_data(
    self,
    snapshot_name: str,
    collection_name: str,
    db_name: str = "",
    ttl_seconds: int = 0,
    timeout: Optional[float] = None,
    **kwargs,
) -> int
```

**パラメーター：**

- **snapshot_name** (*str*)

    ピン留めするスナップショット名です。

- **collection_name** (*str*)

    スナップショットを所有するコレクションです。

- **db_name** (*str*)

    データベース名です。空のままにすると、アクティブなデータベースが使用されます。

- **ttl_seconds** (*int*)

    ピンの有効期間（秒）です。`0` の場合は、サーバーのデフォルト TTL が使用されます。

- **timeout** (*Optional[float]*)

    この操作のタイムアウト（秒）です。

- **kwargs** (*dict*)

    基盤となる RPC に渡される追加のリクエストオプションです。

**戻り値の型：**

*int*

**戻り値：**

`unpin_snapshot_data()` を使用してこのピンを解放するための `pin_id` です。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    スナップショットをピン留めできない場合、またはリクエストが失敗した場合に発生します。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

pin_id = client.pin_snapshot_data(
    snapshot_name="backup_20260509",
    collection_name="products",
    ttl_seconds=3600,
)

# Copy snapshot data to external storage here.

client.unpin_snapshot_data(pin_id=pin_id)
```
