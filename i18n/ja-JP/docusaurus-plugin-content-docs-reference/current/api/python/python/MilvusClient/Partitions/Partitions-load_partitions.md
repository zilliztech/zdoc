---
title: "load_partitions() | Python"
slug: /python/python/Partitions-load_partitions
sidebar_label: "load_partitions()"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "\"この操作は、指定したコレクション内の特定のパーティションセットをメモリにロードします。 | Python"
type: docx
token: TMq5d6wFmoT8u3xwuruc8k6wnTg
sidebar_position: 6
keywords: 
  - 最近傍探索
  - Agentic RAG
  - RAG LLM アーキテクチャ
  - プライベート LLM
  - zilliz
  - zilliz cloud
  - クラウド
  - load_partitions()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# load_partitions()

この操作は、指定したコレクション内の特定のパーティションセットをメモリにロードします。

## リクエスト構文\{#request-syntax}

```python
load_partitions(
    collection_name: str,
    partition_names: str | List[str],
    timeout: Optional[float] = None
) -> None
```

**パラメーター：**

- **collection_name**（*str*）

    **[必須]**

    既存のコレクションの名前です。

- **partition_names**（*str | list[str]*）

    **[必須]**

    ロードするパーティションの名前のリストです。

- **resource_groups**（*str[]*）

    この操作の対象となるリソースグループです。

- **load_fields**（*str[]*）

    ロードするフィールドの名前です。 

    このパラメーターを指定しない場合、Milvus はすべてのベクトルフィールドのインデックスとすべてのスカラーフィールドのデータをメモリにロードします。このパラメーターを設定すると、Milvus は指定したフィールドのデータをメモリにロードし、メモリ使用量を削減して検索パフォーマンスを向上させます。

- **skip_load_dynamic_field**（*bool*）

    このパラメーターを true に設定すると、Milvus は動的フィールドのロードをスキップし、検索およびクエリのフィルター条件と出力フィールドでは動的フィールドを利用できなくなります。

- **priority**（*string*）

    現在のコレクションのロード優先度です。この値は、ロード処理中の CPU 使用率に影響する場合があります。指定可能な値は `low` および `high` です。

- **timeout**（*float* | *None*）  

    この操作のタイムアウト時間です。**None** に設定すると、何らかのレスポンスが返された場合または何らかのエラーが発生した場合に、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

<Admonition type="info" icon="📘" title="Notes">

コレクションがロード状態になるのは、そのパーティションの一部またはすべてがロードされている場合のみです。

</Admonition>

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

# 4. Release the collection
client.release_collection(collection_name="test_collection")

# 5. Load a partition
client.load_partitions(
    collection_name="test_collection",
    partition_names=["partition_A"]
)

# 6. Check the load status of the collection
client.get_load_state(collection_name="test_collection") 

# {'state': <LoadState: Loaded>}

# 7. Check the load status of the partition
client.get_load_state(
    collection_name="test_collection",
    partition_name="partition_A",
)

# {'state': <LoadState: Loaded>}
```

## 関連メソッド\{#related-methods}

- [create_partition()](./Partitions-create_partition)

- [drop_partition()](./Partitions-drop_partition)

- [get_partition_stats()](./Partitions-get_partition_stats)

- [has_partition()](./Partitions-has_partition)

- [list_partitions()](./Partitions-list_partitions)

- [release_partitions()](./Partitions-release_partitions)

