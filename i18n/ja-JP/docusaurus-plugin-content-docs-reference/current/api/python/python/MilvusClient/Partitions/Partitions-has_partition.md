---
title: "has_partition() | Python"
slug: /python/python/Partitions-has_partition
sidebar_label: "has_partition()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、指定したコレクションに指定したパーティションが存在するかどうかを確認します。 | Python"
type: docx
token: MxTAd0haboKnRrxQvoOckGghn1T
sidebar_position: 4
keywords: 
  - ベクトルデータベースの比較
  - Faiss
  - 動画検索
  - AI ハルシネーション
  - zilliz
  - zilliz cloud
  - クラウド
  - has_partition()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# has_partition()

この操作は、指定したコレクションに指定したパーティションが存在するかどうかを確認します。

## リクエスト構文\{#request-syntax}

```python
has_partition(
    collection_name: str,
    partition_name: str,
    timeout: Optional[float] = None
) -> bool
```

**パラメーター：**

- **collection_name**（*str*）

    **[必須]**

    既存のコレクションの名前です。

- **partition_name**（*string*）

    **[必須]**

    確認するパーティションの名前です。

- **timeout**（*float* | *None*）  

    この操作のタイムアウト時間です。 

    この値を **None** に設定すると、何らかのレスポンスが到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*bool*

**戻り値：**

指定したパーティションが存在するかどうかを示すブール値です。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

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

# 4. Check whether the partition exists
client.has_partition(
    collection_name="test_collection", 
    partition_name="partition_A"
) 

# True
```

## 関連メソッド\{#related-methods}

- [create_partition()](./Partitions-create_partition)

- [drop_partition()](./Partitions-drop_partition)

- [get_partition_stats()](./Partitions-get_partition_stats)

- [list_partitions()](./Partitions-list_partitions)

- [load_partitions()](./Partitions-load_partitions)

- [release_partitions()](./Partitions-release_partitions)

