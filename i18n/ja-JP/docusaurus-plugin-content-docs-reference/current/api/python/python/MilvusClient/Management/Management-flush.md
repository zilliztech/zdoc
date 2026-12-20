---
title: "flush() | Python"
slug: /python/python/Management-flush
sidebar_label: "flush()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、ストリーミングデータをフラッシュし、セグメントをシールします。小さなセグメントが作成されて検索パフォーマンスが低下する可能性があるため、コレクションにすべてのデータを挿入した後は、この操作を呼び出さないことをお勧めします。 | Python"
type: docx
token: JnPrdOiPyo2e5gxzzFycbnvwnSd
sidebar_position: 6
keywords: 
  - HNSW
  - 非構造化データとは
  - ベクトル埋め込み
  - ベクトルストア
  - zilliz
  - zilliz cloud
  - クラウド
  - flush()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# flush()

この操作は、ストリーミングデータをフラッシュし、セグメントをシールします。小さなセグメントが作成されて検索パフォーマンスが低下する可能性があるため、コレクションにすべてのデータを挿入した後は、この操作を呼び出さないことをお勧めします。

## リクエスト構文\{#request-syntax}

```python
flush(
    self,
    collection_name: str,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**パラメーター：**

- **collection_name** (*str*)

    対象のコレクションの名前です。

- **timeout** (*Optional[float]*)

    この操作のタイムアウト時間です。

    これを None に設定すると、何らかの応答が到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

*None*

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、特に指定されたエイリアスが存在しない場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection
client.create_collection(
    collection_name="my_collection",
    dimension=5
)

client.flush(
    collection_name="my_collection"
)
```

