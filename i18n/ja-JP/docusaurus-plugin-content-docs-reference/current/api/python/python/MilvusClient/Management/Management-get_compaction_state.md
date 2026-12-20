---
title: "get_compaction_state() | Python"
slug: /python/python/Management-get_compaction_state
sidebar_label: "get_compaction_state()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "\"この操作は、Compaction ジョブの現在の状態を返します。Compaction が完了したことを確認するには、`compact()` を呼び出した後にこの操作を使用します。 | Python"
type: docx
token: MSDVdu103obklexX8GvcW5cWnCf
sidebar_position: 19
keywords: 
  - ハイブリッドベクトル検索
  - 動画の重複排除
  - 動画の類似検索
  - ベクトル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - get_compaction_state()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# get_compaction_state()

この操作は、Compaction ジョブの現在の状態を返します。Compaction が完了したことを確認するには、`compact()` を呼び出した後にこの操作を使用します。

<Admonition type="info" icon="📘" title="Notes">

このメソッドは以前は `get_compact_state()` という名前でした。動作は同じです。

</Admonition>

## リクエスト構文\{#request-syntax}

```python
client.get_compaction_state(
    job_id: int,
    timeout: float = None
) -> str
```

**パラメーター：**

- **job_id** (*int*)

    **[必須]**

    `compact()` から返される Compaction ジョブの ID です。

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。**None** に設定すると、応答が到着した場合、またはエラーが発生した場合に、この操作がタイムアウトすることを示します。

**戻り値の型：**

*str*

**戻り値：**

Compaction ジョブの状態名です。取り得る値は `"UndefiedState"`、`"Executing"`、`"Completed"` です。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    ジョブ ID が無効であるか、サーバーでエラーが発生した場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection and insert some data
client.create_collection(collection_name="my_collection", dimension=4)
client.insert(collection_name="my_collection", data=[{"id": i, "vector": [0.1] * 4} for i in range(10)])

# Flush the data so that the inserted segments are sealed and become compactable
client.flush(collection_name="my_collection")

# Start compaction and check its state
job_id = client.compact(collection_name="my_collection")
state = client.get_compaction_state(job_id=job_id)
print(state)  # "Executing" or "Completed"
```

