---
title: "unpin_snapshot_data() | Python"
slug: /python/python/Snapshot-unpin_snapshot_data
sidebar_label: "unpin_snapshot_data()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、`pinsnapshotdata()` で作成されたスナップショットのピンを解放し、通常のスナップショットデータのガベージコレクションを再開できるようにします。 | Python"
type: docx
token: RSOkdriHRoRd8ixyVZOch1l9nDd
sidebar_position: 9
keywords: 
  - AI ハルシネーション
  - AI エージェント
  - セマンティック検索
  - 異常検知
  - zilliz
  - zilliz cloud
  - クラウド
  - unpin_snapshot_data()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# unpin_snapshot_data()

この操作は、`pin_snapshot_data()` で作成されたスナップショットのピンを解放し、通常のスナップショットデータのガベージコレクションを再開できるようにします。

## リクエスト構文\{#request-syntax}

```python
unpin_snapshot_data(
    self,
    pin_id: int,
    timeout: Optional[float] = None,
    **kwargs,
) -> None
```

**パラメーター：**

- **pin_id** (*int*)

    `pin_snapshot_data()` から返されるピン ID です。

- **timeout** (*Optional[float]*)

    この操作のタイムアウト（秒）です。

- **kwargs** (*dict*)

    基盤となる RPC に渡される追加のリクエストオプションです。

**戻り値の型：**

*NoneType*

**戻り値：**

この操作はデータを返しません。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    ピンが存在しない場合、すでに期限切れになっている場合、またはリクエストが失敗した場合に発生します。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

pin_id = client.pin_snapshot_data(
    snapshot_name="backup_20260509",
    collection_name="products",
)

client.unpin_snapshot_data(pin_id=pin_id)
```
