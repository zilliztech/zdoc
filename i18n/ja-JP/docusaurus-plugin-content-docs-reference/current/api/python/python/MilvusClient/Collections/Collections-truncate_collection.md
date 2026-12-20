---
title: "truncate_collection() | Python"
slug: /python/python/Collections-truncate_collection
sidebar_label: "truncate_collection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、コレクションのスキーマ、制約、インデックスを保持したまま、すべてのエンティティを削除します。現在のタイムスタンプより前にフラッシュされたすべてのエンティティを検索およびクエリから非表示にし、バックグラウンドで削除するため、エンティティを削除するよりも効率的です。 | Python"
type: docx
token: QsIndHtmXohzARxrQdBcVTJun9g
sidebar_position: 25
keywords: 
  - Zilliz
  - milvus ベクトルデータベース
  - milvus データベース
  - milvus ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - truncate_collection()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# truncate_collection()

この操作は、コレクションのスキーマ、制約、インデックスを保持したまま、すべてのエンティティを削除します。現在のタイムスタンプより前にフラッシュされたすべてのエンティティを検索およびクエリから非表示にし、バックグラウンドで削除するため、エンティティを削除するよりも効率的です。

<Admonition type="info" icon="📘" title="Notes">

外部コレクションには適用されません。

</Admonition>

## リクエスト構文\{#request-syntax}

```python
truncate_collection(
    collection_name: str, 
    timeout: Optional[float] = None
)
```

**パラメーター：**

- **collection_name** *（string）* –

    **[必須]**

    対象コレクションの名前です。

- **timeout** *（float）* –

    RPC リクエストのタイムアウト時間（秒）です。`None` の場合、呼び出しは無期限に待機します。

**戻り値の型：**

*None*

**戻り値：**

None

**例外：**

- **CollectionNotExists**

    指定されたコレクションが存在しない場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection and insert some data
client.create_collection(
    collection_name="my_collection",
    dimension=5
)
client.insert(
    collection_name="my_collection",
    data=[{"id": i, "vector": [0.1] * 5} for i in range(10)]
)

client.truncate_collection(
    collection_name="my_collection"
)
```
