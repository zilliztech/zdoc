---
title: "get_compaction_plans() | Python"
slug: /python/python/Management-get_compaction_plans
sidebar_label: "get_compaction_plans()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、特定の Compaction ジョブの Compaction プランを返します。これには、どのセグメントが結合されるかを示すマージプランが含まれます。 | Python"
type: docx
token: XnCrdUF2MoACxExami4c5B5Hnph
sidebar_position: 18
keywords: 
  - HNSW
  - 非構造化データとは
  - ベクトル埋め込み
  - ベクトルストア
  - zilliz
  - zilliz cloud
  - クラウド
  - get_compaction_plans()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# get_compaction_plans()

この操作は、特定の Compaction ジョブの Compaction プランを返します。これには、どのセグメントが結合されるかを示すマージプランが含まれます。

## リクエスト構文\{#request-syntax}

```python
client.get_compaction_plans(
    job_id: int,
    timeout: float = None
) -> CompactionPlans
```

**パラメーター：**

- **job_id** (*int*)

    **[必須]**

    `compact()` によって返される Compaction ジョブの ID です。

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。**None** に設定すると、何らかのレスポンスが到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*CompactionPlans*

**戻り値：**

以下のメンバーを持つ `CompactionPlans` オブジェクトです。

- **compaction_id** (*int*)

    Compaction ジョブの ID です。

- **collection_name** (*str*)

    Compaction ジョブが実行されるコレクションの名前です。PyMilvus v3.0.2 以降で使用できます。`get_compaction_plans()` で取得した場合、このメンバーは空です。取得するには、`list_compaction_tasks()` を使用してください。

- **state** (*State*)

    Compaction ジョブ全体の状態です。指定できる値は **UndefiedState**、**Executing**、**Completed** です。

- **plans** (*List[Plan]*)

    Compaction ジョブのマージプランです。各 `Plan` オブジェクトには、以下のメンバーがあります。

    - **plan_id** (*int*)

        この Compaction プランの ID です。

    - **task_id** (*int*)

        **plan_id** のエイリアスです。

    - **trigger_id** (*int*)

        Compaction トリガーの ID です。

    - **collection_id** (*int*)

        Compaction 対象のコレクションの ID です。

    - **partition_id** (*int*)

        Compaction 対象のパーティションの ID です。

    - **channel** (*str*)

        セグメントが属する挿入チャネルです。

    - **compaction_type** (*[CompactionType](./Collections-CompactionType)*)

        この Compaction のタイプです。

    - **state** (*[CompactionTaskState](./Collections-CompactionTaskState)*)

        この Compaction プランの状態です。

    - **failure_reason** (*str*)

        このプランが失敗した理由、または空の文字列です。

    - **sources** (*list*)

        マージ対象のソースセグメントの ID です。

    - **target** (*int*)

        ターゲットセグメントの ID です。

    - **targets** (*List[int]*)

        ターゲットセグメントの ID です。サーバーが複数のターゲットを返さない場合は、**target** にフォールバックします。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection and insert some data
client.create_collection(collection_name="my_collection", dimension=5)
client.insert(collection_name="my_collection", data=[{"id": i, "vector": [0.1] * 5} for i in range(10)])

# Flush the data so that the inserted segments are sealed and become compactable
client.flush(collection_name="my_collection")

job_id = client.compact(collection_name="my_collection")
plans = client.get_compaction_plans(job_id=job_id)
print(plans)
```
