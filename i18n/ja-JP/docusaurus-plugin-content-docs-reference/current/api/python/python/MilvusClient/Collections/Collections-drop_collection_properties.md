---
title: "drop_collection_properties() | Python"
slug: /python/python/Collections-drop_collection_properties
sidebar_label: "drop_collection_properties()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、指定されたコレクションのプロパティを削除します。 | Python"
type: docx
token: HTnvdQ8SbodURtxPEv5cURL0n5b
sidebar_position: 12
keywords: 
  - マルチモーダルベクトルデータベース検索
  - 検索拡張生成
  - 大規模言語モデル
  - ベクトル化
  - zilliz
  - zilliz cloud
  - クラウド
  - drop_collection_properties()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# drop_collection_properties()

この操作は、指定されたコレクションのプロパティを削除します。

<Admonition type="info" icon="📘" title="Notes">

これは外部コレクションには適用されません。

</Admonition>

## リクエスト構文\{#request-syntax}

```python
drop_collection_properties(
    self,
    collection_name: str,
    property_keys: List[str],
    timeout: Optional[float] = None,
    **kwargs,
)
```

**パラメーター：**

- **collection_name**（*str*）

    対象のコレクションの名前です。

- **property_keys**（*List[str]*）

    削除するプロパティ名のリストです。指定できる値は以下の通りです。

    - `collection.ttl.seconds`

    - `ttl_field`

    - `mmap.enabled`

    - `partitionkey.isolation`

- **timeout**（*Optional[float]*）

    この操作のタイムアウト時間です。

    これを None に設定すると、何らかの応答が到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

*None*

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この例外は、この操作中に何らかのエラーが発生した場合、特に指定されたエイリアスが存在しない場合にスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection and set its properties
client.create_collection(
    collection_name="my_collection",
    dimension=5
)
client.release_collection(collection_name="my_collection")
client.alter_collection_properties(
    collection_name="my_collection",
    properties={"mmap.enabled": True, "collection.ttl.seconds": 500}
)

# Drop the properties
property_keys = ["mmap.enabled", "collection.ttl.seconds"]

client.drop_collection_properties(
    collection_name="my_collection", 
    property_keys=property_keys
)
```

