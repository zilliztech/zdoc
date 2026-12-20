---
title: "list_persistent_segments() | Python"
slug: /python/python/Management-list_persistent_segments
sidebar_label: "list_persistent_segments()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、コレクションのすべての永続（フラッシュ済み）セグメントを、行数、ソート状態、およびストレージレベルに関する情報とともに一覧表示します。 | Python"
type: docx
token: EvBwdrnRHoExdlxVKcLcZyeQnHg
sidebar_position: 25
keywords: 
  - ベクトルデータベースの比較
  - Faiss
  - 動画検索
  - AI ハルシネーション
  - zilliz
  - zilliz cloud
  - クラウド
  - list_persistent_segments()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_persistent_segments()

この操作は、コレクションのすべての永続（フラッシュ済み）セグメントを、行数、ソート状態、およびストレージレベルに関する情報とともに一覧表示します。

## リクエスト構文\{#request-syntax}

```python
client.list_persistent_segments(
    collection_name: str,
    timeout: float = None,
    states: Optional[Sequence[SegmentState]] = None
) -> List[SegmentInfo]
```

**パラメーター：**

- **collection_name**（*str*）

    **[必須]**

    コレクションの名前です。

- **timeout**（*float* | *None*）

    この操作のタイムアウト時間です。**None** に設定すると、何らかのレスポンスが到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

- **states**（*Optional[Sequence[[SegmentState](./Collections-SegmentState)]]*）

    結果に含めるセグメントの状態です。省略した場合、サーバーはレガシーの永続状態フィルター（Growing、Sealed、Flushed、Flushing、Importing、Dropped 状態のセグメント）を維持します。

    このパラメーターは、PyMilvus v3.0.2 以降で使用できます。

**戻り値の型：**

*List[SegmentInfo]*

**戻り値：**

以下のメンバーを持つ、永続セグメント情報オブジェクトのリストです。

- **segment_id**（*int*）

    セグメントの ID です。

- **collection_id**（*int*）

    セグメントが属するコレクションの ID です。

- **collection_name**（*str*）

    セグメントが属するコレクションの名前です。

- **num_rows**（*int*）

    セグメント内の行数です。

- **is_sorted**（*bool*）

    セグメント内のデータがソートされているかどうかを示します。

- **state**（*[SegmentState](./Collections-SegmentState)*）

    セグメントのライフサイクル状態です。

- **level**（*SegmentLevel*）

    セグメントのストレージレベルです。

- **storage_version**（*int*）

    セグメントのストレージバージョンです。

- **partition_id**（*int*）

    セグメントが属するパーティションの ID です。PyMilvus v3.0.2 以降で使用できます。

- **insert_channel**（*str*）

    セグメントデータが書き込まれた挿入チャネルです。PyMilvus v3.0.2 以降で使用できます。

- **compaction_from**（*List[int]*）

    このセグメントの Compaction 元となったセグメントの ID です。PyMilvus v3.0.2 以降で使用できます。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient, SegmentState

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection and insert some data
client.create_collection(collection_name="my_collection", dimension=5)
client.insert(collection_name="my_collection", data=[{"id": i, "vector": [0.1] * 5} for i in range(10)])

# Flush the data so that the inserted segments are persisted and become listable
client.flush(collection_name="my_collection")

segments = client.list_persistent_segments(collection_name="my_collection")
for seg in segments:
    print(f"Segment {seg.segment_id}: {seg.num_rows} rows, level={seg.level}")

# List only flushed and sealed segments
segments = client.list_persistent_segments(
    collection_name="my_collection",
    states=[SegmentState.Flushed, SegmentState.Sealed],
)
```
