---
title: "drop_collection() | Python"
slug: /python/python/Collections-drop_collection
sidebar_label: "drop_collection()"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "\"この操作は、コレクションを削除します。 | Python"
type: docx
token: HZByd7LqQoiorTxCgyrcu3VUnof
sidebar_position: 11
keywords: 
  - Pinecone と Milvus
  - Chroma と Milvus
  - Annoy ベクトル検索
  - milvus
  - zilliz
  - zilliz cloud
  - クラウド
  - drop_collection()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# drop_collection()

この操作は、コレクションを削除します。

## リクエスト構文\{#request-syntax}

```python
drop_collection(
    collection_name: str,
    timeout: Optional[float] = None,
    **kwargs,
) -> None
```

**パラメーター：**

- **collection_name** (*str*)

    **[必須]**

    既存のコレクションの名前です。

- **timeout** (*Optional[float]*)

    この操作のタイムアウト時間です。これを **None** に設定すると、いずれかのレスポンスが到着するか、何らかのエラーが発生した時点で、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この例外は、この操作中に何らかのエラーが発生した場合にスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection
client.create_collection(
    collection_name="test_collection",
    dimension=5
)

# List collections
res = client.list_collections()
# ['test_collection']

# Drop the collection
client.drop_collection(collection_name="test_collection")

# Verify
res = client.list_collections()
# []
```
