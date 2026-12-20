---
title: "list_segments() | Python"
slug: /python/python/Management-list_segments
sidebar_label: "list_segments()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、要求されたライフサイクル状態にまだ保持されているコレクションのセグメントを一覧表示します。 | Python"
type: docx
token: XQaYdrunfo03uZxNvv9csRTGnYc
sidebar_position: 28
keywords: 
  - オープンソースのベクトルデータベース
  - オープンソースのベクトル DB
  - ベクトルデータベースの例
  - RAG ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - list_segments()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# list_segments()

この操作は、要求されたライフサイクル状態にまだ保持されているコレクションのセグメントを一覧表示します。

<Admonition type="info" icon="📘" title="Notes">

ドロップされたセグメントのメタデータは、サーバー側のガベージコレクションの対象となります。リネージ履歴が必要な呼び出し元は、保持期間中にメタデータをポーリングしてキャッシュする必要があります。

</Admonition>

## リクエスト構文\{#request-syntax}

```python
client.list_segments(
    collection_name: str,
    states: Optional[Sequence[SegmentState]] = None,
    timeout: Optional[float] = None
) -> List[SegmentInfo]
```

**パラメーター：**

- **collection_name**（*str*）

    **[必須]**

    コレクションの名前です。

- **states**（*Optional[Sequence[[SegmentState](./Collections-SegmentState)]]*）

    結果に含めるセグメントの状態です。省略すると、デフォルトで保持される状態（**Growing**、**Sealed**、**Flushing**、**Flushed**、**Importing**、および **Dropped**）が使用されます。

- **timeout**（*float* | *None*）

    この操作のタイムアウト時間です。**None** に設定すると、何らかのレスポンスが到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*List[SegmentInfo]*

**戻り値：**

以下のメンバーを持つセグメント情報オブジェクトのリストです。

- **segment_id**（*int*）

    セグメントの ID です。

- **collection_id**（*int*）

    セグメントが属するコレクションの ID です。

- **collection_name**（*str*）

    セグメントが属するコレクションの名前です。

- **num_rows**（*int*）

    セグメント内の行数です。

- **is_sorted**（*bool*）

    セグメント内のデータがソートされているかどうかです。

- **state**（*[SegmentState](./Collections-SegmentState)*）

    セグメントのライフサイクル状態です。

- **level**（*SegmentLevel*）

    セグメントのストレージレベルです。

- **storage_version**（*int*）

    セグメントのストレージバージョンです。

- **partition_id**（*int*）

    セグメントが属するパーティションの ID です。

- **insert_channel**（*str*）

    セグメントデータが書き込まれた挿入チャネルです。

- **compaction_from**（*List[int]*）

    このセグメントの Compaction 元となったセグメントの ID です。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient, DataType, SegmentState

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection and insert data so that segments are created
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="vector", datatype=DataType.FLOAT_VECTOR, dim=3)
client.create_collection(collection_name="my_collection", schema=schema)
client.insert(collection_name="my_collection", data=[{"id": 1, "vector": [0.1, 0.2, 0.3]}])
client.flush(collection_name="my_collection")

segments = client.list_segments(collection_name="my_collection")
for seg in segments:
    print(f"Segment {seg.segment_id}: state={seg.state}")

# List only sealed and flushed segments
segments = client.list_segments(
    collection_name="my_collection",
    states=[SegmentState.Sealed, SegmentState.Flushed],
)
```

## 関連メソッド\{#related-methods}

- [list_persistent_segments()](./Management-list_persistent_segments)

- [list_loaded_segments()](./Management-list_loaded_segments)

- [compact()](./Management-compact)

- [get_compaction_plans()](./Management-get_compaction_plans)
