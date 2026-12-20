---
title: "list_compaction_tasks() | Python"
slug: /python/python/Management-list_compaction_tasks
sidebar_label: "list_compaction_tasks()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、コレクションにまだ保持されているすべての Compaction タスクを一覧表示します。 | Python"
type: docx
token: G3gAdImCAoH7wCxiur7co8JTnz8
sidebar_position: 27
keywords: 
  - ベクトルデータベース
  - IVF
  - knn
  - 画像検索
  - zilliz
  - zilliz cloud
  - クラウド
  - list_compaction_tasks()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# list_compaction_tasks()

この操作は、コレクションにまだ保持されているすべての Compaction タスクを一覧表示します。

<Admonition type="info" icon="📘" title="Notes">

終了状態のタスクは、サーバー側のガベージコレクションの対象となり、監査ログではありません。

</Admonition>

## リクエスト構文\{#request-syntax}

```python
client.list_compaction_tasks(
    collection_name: str,
    timeout: Optional[float] = None
) -> CompactionPlans
```

**パラメーター：**

- **collection_name** (*str*)

    **[必須]**

    コレクションの名前です。

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。**None** に設定すると、何らかのレスポンスが到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*CompactionPlans*

**戻り値：**

以下のメンバーを持つ `CompactionPlans` オブジェクトです。

- **compaction_id** (*int*)

    Compaction ジョブの ID です。

- **collection_name** (*str*)

    Compaction タスクが実行されるコレクションの名前です。

- **state** (*State*)

    Compaction ジョブ全体の状態です。指定できる値は **UndefiedState**、**Executing**、**Completed** です。

- **plans** (*List[Plan]*)

    Compaction タスクのマージプランです。各 `Plan` オブジェクトには、以下のメンバーがあります。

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

plans = client.list_compaction_tasks(collection_name="my_collection")
print(plans)
```

## 関連メソッド\{#related-methods}

- [compact()](./Management-compact)

- [get_compaction_plans()](./Management-get_compaction_plans)

- [get_compaction_state()](./Management-get_compaction_state)
