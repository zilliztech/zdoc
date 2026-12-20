---
title: "list_collections() | Python"
slug: /python/python/Collections-list_collections
sidebar_label: "list_collections()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、既存のすべてのコレクションを一覧表示します。 | Python"
type: docx
token: BHyidrVcyoPwxexHLrnceOSAnRe
sidebar_position: 17
keywords: 
  - AI チャットボット
  - コサイン距離
  - ベクトルデータベースとは
  - ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - list_collections()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_collections()

この操作は、既存のすべてのコレクションを一覧表示します。

## リクエスト構文\{#request-syntax}

```python
list_collections(**kwargs) -> Name
```

**パラメーター：**

- **kwargs**

    - **timeout** (*float* | *None*)

        この操作のタイムアウト期間です。

        **None** に設定すると、いずれかの応答が返されるかエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*list*

**戻り値：**

コレクション名のリストです。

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

# 3. List collections
client.list_collections() 

# ['test_collection']
```

