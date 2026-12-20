---
title: "has_collection() | Python"
slug: /python/python/Collections-has_collection
sidebar_label: "has_collection()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、特定のコレクションが存在するかどうかを確認します。 | Python"
type: docx
token: SSQ6dFGdxouy7hxRwCOcatnEn0e
sidebar_position: 14
keywords: 
  - Pinecone ベクトルデータベース
  - 音声検索
  - セマンティック検索とは
  - 埋め込みモデル
  - zilliz
  - zilliz cloud
  - クラウド
  - has_collection()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# has_collection()

この操作は、特定のコレクションが存在するかどうかを確認します。

## リクエスト構文\{#request-syntax}

```python
has_collection(
    collection_name: str,
    timeout: Optional[float] = None
) -> Bool
```

**パラメーター：**

- **collection_name** (*str*)

    **[必須]**

    コレクションの名前です。

- **timeout** (*float* | *None*)

    この操作のタイムアウト期間です。

    これを **None** に設定すると、何らかの応答が到着した場合、または何らかのエラーが発生した場合に、この操作がタイムアウトすることを示します。

**戻り値の型：**

*bool*

**戻り値：**

指定したコレクションが存在するかどうかを示すブール値です。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この例外は、この操作中に何らかのエラーが発生した場合にスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Set up a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection
client.create_collection(collection_name="test_collection", dimension=5)

# 3. Check whether a collection named \`test_collection\` exists
client.has_collection(collection_name="test_collection") 

# True

# 4. Check whether a collection named \`test_collection_2\` exists
client.has_collection(collection_name="test_collection_2") 

# False
```

