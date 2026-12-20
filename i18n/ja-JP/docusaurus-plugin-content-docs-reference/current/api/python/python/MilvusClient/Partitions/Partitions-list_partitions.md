---
title: "list_partitions() | Python"
slug: /python/python/Partitions-list_partitions
sidebar_label: "list_partitions()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、指定したコレクション内のパーティションを一覧表示します。 | Python"
type: docx
token: Dxgqdvlk5o2VScxqmL1ctc1Inqb
sidebar_position: 5
keywords: 
  - AI チャットボット
  - コサイン距離
  - ベクトルデータベースとは
  - vectordb
  - zilliz
  - zilliz cloud
  - クラウド
  - list_partitions()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_partitions()

この操作は、指定したコレクション内のパーティションを一覧表示します。

## リクエスト構文\{#request-syntax}

```python
list_partitions(
    collection_name: str,
    timeout: Optional[float] = None
) -> list
```

**パラメーター：**

- **collection_name** (*str*)

    **[必須]**

    既存のコレクションの名前です。

- **timeout** (*float* | *None*)  

    この操作のタイムアウト時間です。これを **None** に設定すると、応答が到着するかエラーが発生したときにこの操作がタイムアウトすることを示します。

**戻り値の型：**

*list*

**戻り値：**

パーティション名のリストです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection
client.create_collection(collection_name="test_collection", dimension=5)

# 3. Create a partition
client.create_partition(
    collection_name="test_collection", 
    partition_name="partition_A"
)

# 4. List the names of all existing partitions
client.list_partitions(
    collection_name="test_collection", 
)

# ['_default', 'partition_A']
```

## 関連メソッド\{#related-methods}

- [create_partition()](./Partitions-create_partition)

- [drop_partition()](./Partitions-drop_partition)

- [get_partition_stats()](./Partitions-get_partition_stats)

- [has_partition()](./Partitions-has_partition)

- [load_partitions()](./Partitions-load_partitions)

- [release_partitions()](./Partitions-release_partitions)
