---
title: "list_refresh_external_collection_jobs() | Python"
slug: /python/python/Collections-list_refresh_external_collection_jobs
sidebar_label: "list_refresh_external_collection_jobs()"
beta: PUBLIC
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、すべてのコレクションまたは指定したコレクションの外部コレクションリフレッシュジョブを一覧表示します。 | Python"
type: docx
token: VkBFdLHwao9hVMxzRurcBYIynFh
sidebar_position: 29
keywords: 
  - 大規模言語モデル
  - ベクトル化
  - k 近傍アルゴリズム
  - ANNS
  - zilliz
  - zilliz cloud
  - クラウド
  - list_refresh_external_collection_jobs()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_refresh_external_collection_jobs()

この操作は、すべてのコレクションまたは指定したコレクションの外部コレクションリフレッシュジョブを一覧表示します。

## リクエスト構文\{#request-syntax}

```python
def list_refresh_external_collection_jobs(
    collection_name: str = "",
    timeout: Optional[float] = None,
    **kwargs,
) -> List
```

**パラメーター：**

- **collection_name** (*string*)

    対象コレクションの名前です。このパラメーターを指定しない場合、すべての外部コレクションのリフレッシュジョブが返されます。

- **timeout** (*float*)

    この操作のタイムアウト時間です。

    これを **None** に設定すると、何らかの応答が到着するか、何らかのエラーが発生すると、この操作がタイムアウトすることを示します。

**戻り値の型：**

*List*

**戻り値：**

**RefreshExternalCollectionJobInfo** オブジェクトのリストです。各オブジェクトには、外部コレクションリフレッシュジョブの詳細が記録されています。

```python
{
    'job_id': 4325693842392,
    'collection_name': 'test_collection',
    'state': 'RefreshInProgress',
    'progress': 67,
    'reason': ''
    'external_source': 's3://s3.<region-id>.amazonaws.com/<bucket>/' 
    'start_time': 1776470400000
    'end_time': 1776470434567    
}
```

**パラメーター：**

- **job_id** (*int*)

    現在のリクエストで指定されたジョブ ID です。

- **collection_name** (*string*)

    `refresh_external_collection()` で指定された外部コレクションの名前です。

- **state** (*string*)

    指定したジョブの現在の状態です。リフレッシュジョブは `RefreshInProgress` から `RefreshCompleted` または `RefreshFailed` に遷移します。指定できる値は次のとおりです。

    - RefreshPending

    - RefreshInProgress

    - RefreshFailed

    - RefreshCompleted

- **progress** (*int*)

    指定したジョブの現在の進行状況です。値は 0 から 100 までの整数です。

- **external_source** (*str*)

    `refresh_external_collection()` で指定された外部ソース URI です。

- **external_specs** (*str*)

    `refresh_external_collection()` で指定された外部仕様です。

- **reason** (*str*)

    リフレッシュ操作が失敗した場合のエラーメッセージです。通常の場合は空の文字列です。

- **start_time** (*int*)

    指定したジョブが開始されるミリ秒単位のタイムスタンプです。

- **end_time** (*int*)

    指定したジョブが終了するミリ秒単位のタイムスタンプです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Set up a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. List the refresh jobs of all external collections
jobs = client.list_refresh_external_collection_jobs()
print(jobs)

# 3. List the refresh jobs of a specific external collection
jobs = client.list_refresh_external_collection_jobs(
    collection_name="test_collection"
)
for job in jobs:
    print(job)
```

